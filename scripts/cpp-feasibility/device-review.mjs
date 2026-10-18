// Stage 7F: real-device review server for the C++ (YoWASP Clang) probe. Not
// production code and not part of the app. Prepares the pinned toolchain (as
// run.mjs does; nothing is vendored), then serves a review page that a phone
// or tablet opens in its own browser. The page runs a fixed, bounded sequence
// (load, compile and run, Stop in every phase, limits, recovery) and posts its
// report back here; reports are written to --out.
//
//   node scripts/cpp-feasibility/device-review.mjs [--host 127.0.0.1]
//        [--port 8787] [--base /ISeeCode-VI/] [--out DIR] [--no-gzip]
//
// --host 0.0.0.0 makes the page reachable from other devices on the local
// network while this runs; the default, 127.0.0.1, is for adb reverse (USB)
// or a quick check on this computer. See README.md for the device steps.

import { createServer } from "node:http";
import { readFile, mkdir, writeFile, stat } from "node:fs/promises";
import { join, dirname, extname } from "node:path";
import { tmpdir, networkInterfaces } from "node:os";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { PACKAGE, VERSION, PROGRAM_MAX_PAGES, COMPILE_ARGS, ALLOWED_IMPORTS, SUPPORT, LIMITS, ensurePackage, prepare } from "./toolchain.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const HOST = arg("host", "127.0.0.1");
const PORT = Number(arg("port", 8787));
const BASE = arg("base", "/ISeeCode-VI/").replace(/\/?$/, "/");
const OUT = arg("out", join(tmpdir(), "iseecode-cpp-device-reports"));
// GitHub Pages was measured serving .wasm with gzip (not Brotli); serving the
// same way here makes the phone's transfer and decompression comparable.
const GZIP = !args.includes("--no-gzip");
const CAPS = [4096, 8192]; // compiler memory maximum: 256 MiB (default on the page), 512 MiB

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".wasm": "application/wasm", ".tar": "application/x-tar", ".json": "application/json" };

// Programs the page compiles, with GCC's output as the reference when g++ is
// installed here (otherwise the page reports "no reference").
async function programs() {
  const { getLesson } = await import(join(ROOT, "ui/js/content/lessons/index.js"));
  const list = {
    "variables (no <iostream>)": getLesson("cpp", "variables").tryCode,
    "functions (lesson, <iostream>)": getLesson("cpp", "functions").tryCode,
    "string, vector, algorithm": '#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\nint main() {\n    vector<int> v = {5, 3, 8, 1};\n    sort(v.begin(), v.end());\n    string s = "hello";\n    s += " world";\n    for (int x : v) cout << x << ",";\n    cout << " " << s << " " << s.size() << endl;\n    return 0;\n}\n',
  };
  const out = {};
  for (const [name, source] of Object.entries(list)) {
    const dir = join(tmpdir(), `iseecode-cpp-device-ref-${process.pid}`);
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, "main.cpp"), source);
    const c = spawnSync("g++", ["-std=c++17", "-O1", "-o", join(dir, "main"), join(dir, "main.cpp")], { encoding: "utf8", timeout: 60000 });
    const r = c.status === 0 ? spawnSync(join(dir, "main"), [], { encoding: "utf8", timeout: 5000 }) : null;
    out[name] = { source, expected: r && r.status === 0 ? r.stdout : null };
  }
  return out;
}

const pkg = await ensurePackage();
const prepared = {};
for (const cap of CAPS) {
  prepared[cap] = await prepare(pkg, cap, { gzip: GZIP });
  for (const f of Object.values(prepared[cap].manifest.files)) f.path = f.path.replace(/^clang\//, `clang-${cap}/`);
}
const manifest = {
  package: `${PACKAGE}@${VERSION}`,
  gzip: GZIP,
  caps: Object.fromEntries(CAPS.map((cap) => [cap, { mib: (cap * 65536) / 1048576, manifest: prepared[cap].manifest }])),
  sizes: prepared[CAPS[0]].sizes,
  config: { programMaxPages: PROGRAM_MAX_PAGES, compileArgs: COMPILE_ARGS, allowedImports: ALLOWED_IMPORTS, support: SUPPORT },
  limits: LIMITS,
  programs: await programs(),
};
await mkdir(OUT, { recursive: true });

const PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>C++ device review</title><link rel="stylesheet" href="page/device.css"><body><main id="app"></main><script type="module" src="page/device.js"></script></body></html>`;

let sent = 0;
const server = createServer(async (req, res) => {
  const url = new URL(req.url, "http://x");
  if (!url.pathname.startsWith(BASE)) {
    res.writeHead(404);
    return res.end();
  }
  const path = url.pathname.slice(BASE.length);
  try {
    if (req.method === "POST" && path === "report") {
      let body = "";
      for await (const chunk of req) {
        body += chunk;
        if (body.length > 2 * 1024 * 1024) throw new Error("report too large");
      }
      const report = JSON.parse(body);
      const name = `cpp-device-${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
      await writeFile(join(OUT, name), JSON.stringify(report, null, 2));
      console.log(`report saved: ${join(OUT, name)}`);
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ saved: name }));
    }
    if (path === "" || path === "index.html") {
      res.writeHead(200, { "Content-Type": TYPES[".html"], "Cache-Control": "no-store" });
      return res.end(PAGE);
    }
    if (path === "manifest.json") {
      res.writeHead(200, { "Content-Type": TYPES[".json"], "Cache-Control": "no-store" });
      return res.end(JSON.stringify(manifest));
    }
    let file;
    let cache = "no-store";
    const m = /^clang-(\d+)\/([A-Za-z0-9.-]+)$/.exec(path);
    if (m && CAPS.includes(Number(m[1]))) {
      file = join(prepared[m[1]].dir, m[2]);
      cache = "max-age=600"; // what GitHub Pages sent in the measurements
    } else if (/^page\/[A-Za-z-]+\.(js|css)$/.test(path)) file = join(HERE, path);
    // Read-only reuse of the app's sandbox policy and WebAssembly memory check.
    else if (/^app\/ui\/js\/run\/[A-Za-z]+\.js$/.test(path)) file = join(ROOT, path.slice(4));
    else {
      res.writeHead(404);
      return res.end();
    }
    const type = m ? TYPES[extname(m[2])] || "application/octet-stream" : extname(file) === ".css" ? "text/css" : TYPES[extname(file)];
    const gz = m && GZIP && /\bgzip\b/.test(req.headers["accept-encoding"] || "");
    const source = gz ? `${file}.gz` : file;
    const size = (await stat(source)).size;
    res.writeHead(200, { "Content-Type": type, "Content-Length": size, "Cache-Control": cache, ...(gz ? { "Content-Encoding": "gzip", Vary: "Accept-Encoding" } : {}) });
    res.end(await readFile(source));
    if (m) {
      sent += size;
      console.log(`sent ${path} (${gz ? "gzip" : "raw"}, ${size.toLocaleString("en")} B; ${Math.round(sent / 1048576)} MiB this session)`);
    }
  } catch (error) {
    res.writeHead(400);
    res.end(String(error.message || error));
  }
});

server.listen(PORT, HOST, () => {
  const urls = [];
  if (HOST === "0.0.0.0") {
    for (const list of Object.values(networkInterfaces())) for (const a of list || []) if (a.family === "IPv4" && !a.internal) urls.push(`http://${a.address}:${PORT}${BASE}`);
  } else urls.push(`http://${HOST}:${PORT}${BASE}`);
  console.log(`C++ device review (${PACKAGE}@${VERSION}, gzip ${GZIP ? "on" : "off"})`);
  for (const u of urls) console.log(`  open ${u}`);
  console.log(`reports go to ${OUT}; Ctrl+C stops the server`);
});
