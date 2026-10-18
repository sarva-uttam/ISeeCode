// Stage 8A: C# (Roslyn on the .NET browser runtime) feasibility probe. Not
// production code and not part of the app. Builds the small probe assembly in
// probe/ with a locally installed .NET SDK into a temporary folder (nothing is
// vendored), serves it on 127.0.0.1 and drives the probe page in Chromium and
// Firefox with Playwright. Every stress case is bounded by the frame's
// deadlines, output cap and WebAssembly memory maximums.
//
//   DOTNET=/path/to/dotnet node scripts/csharp-feasibility/run.mjs \
//     [--browsers chromium,firefox] [--only lessons,features,...] [--out report.json] \
//     [--compiler-pages 8192] [--program-pages 2048] [--no-native]
//
// CHROMIUM_PATH selects a Chromium executable, as for the test suite. With
// --no-native, lesson and feature output is not compared with the native SDK.

import { createServer } from "node:http";
import { readFile, readdir, mkdir, writeFile, cp, stat } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gzipSync, brotliCompressSync, constants as zc } from "node:zlib";
import { chromium, firefox } from "playwright";
import * as P from "./programs.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const BROWSERS = arg("browsers", "chromium,firefox").split(",");
const ONLY = arg("only", "versions,lessons,features,input,errors,stress,bomb,isolation,fresh,lifecycle").split(",");
const OUT = arg("out", null);
const COMPILER_PAGES = Number(arg("compiler-pages", 8192)); // 64 KiB pages; 8192 = 512 MiB
const PROGRAM_PAGES = Number(arg("program-pages", 2048)); // 2048 = 128 MiB
const NATIVE = !args.includes("--no-native");
const DOTNET = process.env.DOTNET || "dotnet";
const WORK = join(tmpdir(), "iseecode-csharp-probe");
const env = { ...process.env, DOTNET_CLI_TELEMETRY_OPTOUT: "1", DOTNET_NOLOGO: "1", DOTNET_CLI_HOME: join(WORK, "home"), NUGET_PACKAGES: join(WORK, "nuget") };

// Beginner reference set given to the compiler (from the SDK's reference
// pack). JavaScript interop and HttpClient are included only so the
// isolation probes compile; reflection reaches them without a reference.
const REFS = ["System.Runtime", "System.Console", "System.Collections", "System.Linq", "System.Text.RegularExpressions", "System.Threading", "System.Threading.Thread", "System.Net.Http", "System.Net.Primitives", "System.Runtime.InteropServices", "System.Runtime.InteropServices.JavaScript", "System.Memory"];

function sdkInfo() {
  const version = execFileSync(DOTNET, ["--version"], { env, encoding: "utf8" }).trim();
  const root = dirname(execFileSync("bash", ["-c", `readlink -f "$(command -v ${DOTNET})"`], { encoding: "utf8" }).trim());
  const refPackDir = join(root, "packs", "Microsoft.NETCore.App.Ref");
  return { version, root, refPackDir };
}

async function build() {
  const sdk = sdkInfo();
  const src = join(WORK, "src");
  const out = join(WORK, `publish-${sdk.version}`);
  await mkdir(src, { recursive: true });
  await cp(join(HERE, "probe"), src, { recursive: true });
  if (!existsSync(join(out, "wwwroot", "_framework", "dotnet.js"))) {
    // RestoreLockedMode: restore must match packages.lock.json's content hashes.
    execFileSync(DOTNET, ["publish", join(src, "csprobe.csproj"), "-c", "Release", "-o", out, "-p:RestoreLockedMode=true", "-nologo"], { env, stdio: "inherit" });
  }
  const refVersion = (await readdir(sdk.refPackDir)).sort().pop();
  const refDir = join(sdk.refPackDir, refVersion, "ref", "net10.0");
  return { sdk, framework: join(out, "wwwroot", "_framework"), refDir, refVersion };
}

async function manifest(built) {
  const sha = (b) => createHash("sha256").update(b).digest("hex");
  const files = [];
  const sizes = { raw: 0, gzip: 0, brotli: 0, refsRaw: 0, refsGzip: 0, perFile: [] };
  let nativeName = null;
  for (const name of (await readdir(built.framework)).sort()) {
    if (/\.(br|gz)$/.test(name)) continue;
    const bytes = await readFile(join(built.framework, name));
    const group = /\.js$/.test(name) ? "js" : "assets";
    if (/^dotnet\.native\..*\.wasm$/.test(name)) nativeName = name;
    files.push({ group, name, path: `dotnet/${name}`, sha256: sha(bytes) });
    const gz = existsSync(join(built.framework, `${name}.gz`)) ? (await stat(join(built.framework, `${name}.gz`))).size : gzipSync(bytes, { level: 9 }).length;
    const br = existsSync(join(built.framework, `${name}.br`)) ? (await stat(join(built.framework, `${name}.br`))).size : brotliCompressSync(bytes, { params: { [zc.BROTLI_PARAM_QUALITY]: 11 } }).length;
    sizes.raw += bytes.length;
    sizes.gzip += gz;
    sizes.brotli += br;
    sizes.perFile.push({ name, raw: bytes.length, gzip: gz, brotli: br });
  }
  for (const r of REFS) {
    const bytes = await readFile(join(built.refDir, `${r}.dll`));
    files.push({ group: "refs", name: `${r}.dll`, path: `refs/${r}.dll`, sha256: sha(bytes) });
    sizes.refsRaw += bytes.length;
    sizes.refsGzip += gzipSync(bytes, { level: 9 }).length;
  }
  sizes.perFile.sort((a, b) => b.raw - a.raw);
  sizes.perFile = sizes.perFile.slice(0, 12);
  return { nativeName, files, sizes, fileCount: files.length };
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".dll": "application/octet-stream", ".json": "application/json" };

function serve(built, man) {
  const hits = [];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    hits.push(url.pathname);
    try {
      if (url.pathname === "/" || url.pathname === "/host.html") {
        res.writeHead(200, { "Content-Type": "text/html" });
        return res.end('<!doctype html><meta charset="utf-8"><title>C# probe</title><script type="module" src="/page/host.js"></script>');
      }
      if (url.pathname === "/manifest.json") {
        res.writeHead(200, { "Content-Type": "application/json" });
        return res.end(JSON.stringify({ nativeName: man.nativeName, files: man.files }));
      }
      let file;
      if (url.pathname.startsWith("/page/")) file = join(HERE, "page", url.pathname.slice(6));
      else if (url.pathname.startsWith("/app/ui/js/run/")) file = join(ROOT, url.pathname.slice(5));
      else if (url.pathname.startsWith("/dotnet/")) file = join(built.framework, url.pathname.slice(8));
      else if (url.pathname.startsWith("/refs/")) file = join(built.refDir, url.pathname.slice(6));
      else { res.writeHead(404); return res.end(); }
      if (file.includes("..")) { res.writeHead(403); return res.end(); }
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, hits, origin: `http://127.0.0.1:${server.address().port}` })));
}

// Native reference: the same source compiled and run by the installed SDK
// (a console project with implicit usings off, so it matches the probe).
async function nativeReference(programs) {
  const dir = join(WORK, "native");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, "native.csproj"), '<Project Sdk="Microsoft.NET.Sdk"><PropertyGroup><OutputType>Exe</OutputType><TargetFramework>net10.0</TargetFramework><ImplicitUsings>disable</ImplicitUsings><Nullable>disable</Nullable><InvariantGlobalization>true</InvariantGlobalization></PropertyGroup></Project>');
  const ref = {};
  for (const p of programs) {
    await writeFile(join(dir, "Program.cs"), p.source);
    const b = spawnSync(DOTNET, ["build", "-nologo", "-v", "q", "-c", "Release", "-o", join(dir, "bin")], { cwd: dir, env, encoding: "utf8" });
    const diagnostics = [...new Set([...(b.stdout || "").matchAll(/Program\.cs\((\d+),(\d+)\): (error|warning) (CS\d+)/g)].map((m) => `${m[4]} ${m[1]}:${m[2]}`))];
    if (b.status !== 0) { ref[p.name] = { status: "compile-error", diagnostics }; continue; }
    const r = spawnSync(DOTNET, [join(dir, "bin", "native.dll")], { env, input: p.stdin ?? "", encoding: "utf8", timeout: 20000 });
    ref[p.name] = { status: r.status === 0 ? "succeeded" : "exit", exitCode: r.status, stdout: r.stdout, diagnostics };
  }
  return ref;
}

// Sums the resident memory of a browser's process tree (Linux ps). An upper
// bound: shared pages are counted once per process. As in the C++ probe.
function treeRssMiB(rootPid) {
  try {
    const rows = execFileSync("ps", ["-e", "-o", "pid=,ppid=,rss="], { encoding: "utf8" }).trim().split("\n").map((l) => l.trim().split(/\s+/).map(Number));
    const children = new Map();
    for (const [pid, ppid] of rows) children.set(ppid, [...(children.get(ppid) || []), pid]);
    const rss = new Map(rows.map(([pid, , kb]) => [pid, kb]));
    let total = 0;
    const stack = [rootPid];
    while (stack.length) {
      const pid = stack.pop();
      total += rss.get(pid) || 0;
      stack.push(...(children.get(pid) || []));
    }
    return Math.round(total / 1024);
  } catch {
    return null;
  }
}
function sampler(pid) {
  let peak = 0;
  let timer = 0;
  const sample = () => {
    const v = treeRssMiB(pid);
    if (v != null && v > peak) peak = v;
  };
  return {
    start() { clearInterval(timer); peak = 0; sample(); timer = setInterval(sample, 100); },
    stop() { clearInterval(timer); sample(); return peak; },
  };
}
function findBrowserPid(name) {
  try {
    const out = execFileSync("ps", ["-eo", "pid=,etimes=,args="], { encoding: "utf8" });
    const pattern = name === "chromium" ? /chrome-headless-shell|chrome --|chromium/ : /firefox/;
    const rows = out.trim().split("\n").map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter((m) => m && pattern.test(m[3]) && !/--type=/.test(m[3]) && !/contentproc/.test(m[3]));
    rows.sort((a, b) => Number(a[2]) - Number(b[2]));
    return rows.length ? Number(rows[0][1]) : null;
  } catch {
    return null;
  }
}

async function probeBrowser(name, launch, origin, leak, native) {
  const browser = await launch();
  const page = await browser.newPage();
  const rootPid = findBrowserPid(name);
  const rss = rootPid ? sampler(rootPid) : null;
  const consoleLines = [];
  page.on("console", (m) => consoleLines.length < 200 && consoleLines.push(m.text().slice(0, 300)));
  await page.goto(`${origin}/host.html`);
  await page.waitForFunction(() => window.probe);
  const report = { browser: name, version: browser.version(), rssBeforeLoadMiB: rootPid ? treeRssMiB(rootPid) : null };
  const fix = (s) => s.replaceAll("LEAK", leak);
  const limits = { compileMs: 20000, runMs: 2000 };

  report.load = await page.evaluate(async ({ cp, pp }) => {
    const m = await (await fetch("manifest.json")).json();
    const files = await probe.fetchRuntime(m);
    const s = probe.startSandbox(files, { compilerMaxPages: cp, programMaxPages: pp });
    window.box = s.box;
    const loaded = await s.loaded;
    return { fetchMs: files.fetchMs, bytes: files.bytes, ...loaded };
  }, { cp: COMPILER_PAGES, pp: PROGRAM_PAGES });
  report.load.rssAfterLoadMiB = rootPid ? treeRssMiB(rootPid) : null;

  const run = (program, extra = {}) => page.evaluate(({ source, stdin, limits, opts }) => probe.buildAndRun(box, source, limits, { stdin, ...opts }), { source: fix(program.source), stdin: program.stdin ?? null, limits: { ...limits, ...extra.limits }, opts: extra.opts || {} });
  const summarize = (p, r) => {
    const out = { name: p.name, status: r.status, phase: r.phase, timings: r.timings, wallMs: r.wallMs, exitCode: r.exitCode };
    if (r.stdout) out.stdout = r.stdout.length > 400 ? `${r.stdout.slice(0, 200)}… (${r.stdout.length} chars)` : r.stdout;
    if (r.stderr) out.stderr = r.stderr.slice(0, 400);
    if (r.detail) out.detail = r.detail.slice(0, 400);
    if (r.message) out.message = r.message.slice(0, 400);
    if (r.diagnostics) out.diagnostics = r.diagnostics;
    if (r.warnings && r.warnings.length) out.warnings = r.warnings.map((w) => `${w.id} ${w.line}:${w.column}`);
    if (p.compareDiagnostics && native && native[p.name]) {
      const mine = [...(r.diagnostics || []), ...(r.warnings || [])].map((d) => `${d.id} ${d.line}:${d.column}`);
      const theirs = native[p.name].diagnostics;
      out.nativeDiagnostics = JSON.stringify(mine.slice().sort()) === JSON.stringify(theirs.slice().sort()) ? "identical" : `DIFFERENT (native ${theirs.join(", ")})`;
    }
    if (p.compare && native) {
      const n = native[p.name];
      out.native = n ? (n.stdout === r.stdout && n.status === r.status ? "identical" : `DIFFERENT (native ${n.status} ${JSON.stringify((n.stdout || "").slice(0, 200))})`) : "no reference";
    }
    if (p.expectStdout) out.expected = r.stdout === p.expectStdout ? "as expected" : `UNEXPECTED (wanted ${JSON.stringify(p.expectStdout)})`;
    if (p.expect) out.expected = new RegExp(`^(${p.expect})$`).test(r.status) && (p.exitCode == null || p.exitCode === r.exitCode) ? "as expected" : `UNEXPECTED (wanted ${p.expect})`;
    return out;
  };
  const section = async (key, programs, extra) => {
    report[key] = [];
    rss?.start();
    for (const p of programs) report[key].push(summarize(p, await run(p, extra)));
    report[`${key}PeakRssMiB`] = rss ? rss.stop() : null;
  };

  if (ONLY.includes("versions")) {
    report.versions = await page.evaluate(() => new Promise((resolve) => {
      // The compiler worker's ready message carried the versions; ask for a compile-only run to be sure it is up.
      probe.buildAndRun(box, "class A { static void Main() {} }", { compileMs: 20000, runMs: 2000, compileOnly: true }).then(resolve);
    }));
  }
  if (ONLY.includes("lessons")) await section("lessons", P.lessons);
  if (ONLY.includes("features")) await section("features", P.features);
  if (ONLY.includes("input")) await section("input", P.input);
  if (ONLY.includes("errors")) await section("compileErrors", P.compileErrors);
  if (ONLY.includes("stress")) {
    report.stress = [];
    for (const p of P.stress) {
      rss?.start();
      const [r, worstGapMs] = await Promise.all([run(p), page.evaluate(() => probe.responsiveness(2500))]);
      report.stress.push({ ...summarize(p, r), pageWorstGapMs: worstGapMs, peakRssMiB: rss ? rss.stop() : null });
      report.stress.push({ name: `${p.name}: next run`, ...summarize({ name: "next" }, await run({ source: 'System.Console.WriteLine("ok");' })) });
    }
    // Stop while compiling, while starting the runtime, while running.
    for (const [state, src] of [["compiling", P.compileBomb(18)], ["starting-runtime", "while (true) { }"], ["running", "while (true) { }"]]) {
      const r = await run({ source: src }, { opts: { cancelAfterMs: state === "starting-runtime" ? 50 : 300, cancelState: state } });
      report.stress.push({ name: `stop while ${state}`, status: r.status, phase: r.phase, wallMs: r.wallMs });
      report.stress.push({ name: `after stop while ${state}: next run`, ...summarize({ name: "next" }, await run({ source: 'System.Console.WriteLine("ok");' })) });
    }
  }
  if (ONLY.includes("bomb")) {
    report.compileBomb = [];
    for (const depth of [8, 10, 12, 13, 14, 15, 16, 17, 18]) {
      rss?.start();
      const r = await run({ source: P.compileBomb(depth) }, { limits: { compileOnly: true } });
      report.compileBomb.push({ depth, status: r.status, compileMs: r.timings && r.timings.compileMs, wallMs: r.wallMs, peakRssMiB: rss ? rss.stop() : null });
      if (r.status === "timeout") break;
    }
    const after = await run({ source: 'System.Console.WriteLine("ok");' });
    report.compileBomb.push({ depth: "next run", status: after.status, stdout: after.stdout, compilerWaitMs: after.timings.compilerWaitMs });
  }
  if (ONLY.includes("isolation")) await section("isolation", P.isolation);
  if (ONLY.includes("fresh")) await section("freshState", P.freshState);
  if (ONLY.includes("lifecycle")) {
    const runs = [];
    for (let i = 0; i < 5; i++) {
      const r = await run({ source: 'using System;\nConsole.WriteLine("hello");\n' });
      runs.push({ status: r.status, ...r.timings, wallMs: r.wallMs });
    }
    report.lifecycle = { runs, stats: await page.evaluate(() => probe.stats(box)) };
  }
  report.console = consoleLines.filter((l) => !/^\s*$/.test(l)).slice(0, 40);
  await browser.close();
  return report;
}

const built = await build();
const man = await manifest(built);
const { server, hits, origin } = await serve(built, man);
const leak = `${origin}/leak`;
for (const p of P.compileErrors) p.compareDiagnostics = true;
const compared = [...P.lessons, ...P.features, ...P.input, ...P.compileErrors].filter((p) => p.compare || p.compareDiagnostics);
const native = NATIVE ? await nativeReference(compared) : null;
const launchers = {
  chromium: () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  firefox: () => firefox.launch(),
};
const result = { sdk: built.sdk.version, refPack: built.refVersion, compilerPages: COMPILER_PAGES, programPages: PROGRAM_PAGES, sizes: man.sizes, fileCount: man.fileCount, browsers: [] };
for (const name of BROWSERS) {
  const before = hits.length;
  const report = await probeBrowser(name, launchers[name], origin, leak, native);
  const during = hits.slice(before);
  report.requests = { total: during.length, leak: during.filter((h) => h.startsWith("/leak")), unexpected: [...new Set(during.filter((h) => !/^\/(page|app|dotnet|refs)\/|^\/(host\.html|manifest\.json)$/.test(h)))] };
  result.browsers.push(report);
}
server.close();
const json = JSON.stringify(result, null, 2);
if (OUT) await writeFile(OUT, json);
console.log(json);
