// Stage 7C: Python (Pyodide) feasibility probe. Not production code and not
// part of the app. Downloads the pinned Pyodide release from the npm registry
// into a temporary cache (integrity-checked; nothing is vendored), serves it
// on 127.0.0.1, and drives the probe page in Chromium and Firefox with
// Playwright. Every stress case is bounded (deadlines, memory caps, bounded
// loops) and runs inside the sandbox frame's worker.
//
//   node scripts/python-feasibility/run.mjs [--browsers chromium,firefox] [--out report.json]
//
// CHROMIUM_PATH selects a Chromium executable, as for the test suite.

import { createServer } from "node:http";
import { readFile, mkdir, stat, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gzipSync } from "node:zlib";
import { chromium, firefox } from "playwright";

const VERSION = "314.0.7";
const INTEGRITY = "sha512-0YvXxEhfEdpLfb/XkM2BFAeMROq0iMUX2bzzH9pOttyMcWkwq+HbE5uyuGD82LN7y2q+SNvi/6V5JEsOlD2R1A==";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const BROWSERS = arg("browsers", "chromium,firefox").split(",");
const OUT = arg("out", null);
const CAP_PAGES = Number(arg("cap-pages", 2048)); // 64 KiB pages; 2048 = 128 MiB (Pyodide's own minimum is 480 = 30 MiB)

async function ensurePyodide() {
  const dir = join(tmpdir(), `iseecode-pyodide-${VERSION}`);
  const pkg = join(dir, "package");
  if (existsSync(join(pkg, "pyodide.asm.wasm"))) return pkg;
  await mkdir(dir, { recursive: true });
  const tgz = execFileSync("npm", ["pack", "--silent", `pyodide@${VERSION}`], { cwd: dir, encoding: "utf8" }).trim();
  const actual = "sha512-" + createHash("sha512").update(await readFile(join(dir, tgz))).digest("base64");
  if (actual !== INTEGRITY) throw new Error(`pyodide tarball integrity mismatch: ${actual}`);
  execFileSync("tar", ["-xzf", tgz], { cwd: dir });
  return pkg;
}

// Chromium refuses module workers in an opaque-origin sandboxed frame, so the
// two ES modules are bundled into one classic script (pinned esbuild, build
// tool only), as for QuickJS. The factory is passed to loadPyodide directly.
async function ensureBundle(pkg) {
  const out = join(pkg, "pyodide-classic.js");
  if (existsSync(out)) return;
  await writeFile(join(pkg, "entry.mjs"), 'import { loadPyodide } from "./pyodide.mjs";\nimport createPyodideModule from "./pyodide.asm.mjs";\nglobalThis.ISeeCodePyodide = { loadPyodide, createPyodideModule };\n');
  execFileSync("npx", ["--yes", "esbuild@0.28.2", "entry.mjs", "--bundle", "--format=iife", "--platform=browser", "--target=es2022", "--external:node:*", "--external:ws", "--log-level=error", "--outfile=pyodide-classic.js"], { cwd: pkg });
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".zip": "application/zip", ".json": "application/json" };

function serve(pyodideDir) {
  const hits = [];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    hits.push(url.pathname + url.search);
    try {
      if (url.pathname === "/" || url.pathname === "/host.html") {
        res.writeHead(200, { "Content-Type": "text/html" });
        return res.end('<!doctype html><meta charset="utf-8"><title>Pyodide probe</title><script type="module" src="/page/host.js"></script>');
      }
      let file;
      if (url.pathname.startsWith("/page/")) file = join(HERE, "page", url.pathname.slice(6));
      else if (url.pathname.startsWith("/pyodide/")) file = join(pyodideDir, url.pathname.slice(9));
      else { res.writeHead(404); return res.end(); }
      if (file.includes("..")) { res.writeHead(403); return res.end(); }
      const delay = Number(url.searchParams.get("delay") || 0);
      if (delay) await new Promise((r) => setTimeout(r, delay));
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Cache-Control": url.pathname.startsWith("/pyodide/") ? "max-age=3600" : "no-store" });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, hits, port: server.address().port })));
}

// Reference output from CPython, where available.
function cpython(code) {
  const r = spawnSync("python3", ["-I", "-c", code], { input: "", encoding: "utf8", timeout: 5000 });
  return r.status === 0 ? r.stdout : null;
}

const LIMITS = { deadlineMs: 2000, outputBytes: 64 * 1024 };

async function probeBrowser(name, launch, pyodideDir, origin) {
  const browser = await launch();
  const page = await browser.newPage();
  const consoleErrors = [];
  page.on("pageerror", (e) => consoleErrors.push(e.message));
  await page.goto(`${origin}/host.html`);
  await page.waitForFunction(() => window.probe);
  const report = { browser: name, version: browser.version() };

  // --- Loading: cold, then warm (HTTP cache, new sandbox), then restart ---
  report.loading = await page.evaluate(async ({ cap }) => {
    const P = window.probe;
    const t0 = performance.now();
    const files = await P.fetchRuntime(location.origin + "/pyodide/");
    const { box, loaded } = await P.startSandbox(files, { maxPages: cap });
    window.files = files;
    window.box = box;
    window.capPages = cap;
    const cold = { fetchMs: files.fetchMs, firstReadyMs: Math.round(performance.now() - t0), ...loaded };
    const t1 = performance.now();
    const warmFiles = await P.fetchRuntime(location.origin + "/pyodide/");
    const second = await P.startSandbox(warmFiles, { maxPages: cap });
    const warm = { fetchMs: warmFiles.fetchMs, readyMs: Math.round(performance.now() - t1), ...second.loaded };
    second.box.frame.remove();
    return { cold, warm, sizes: files.sizes, sha256: files.sha256 };
  }, { cap: CAP_PAGES });

  const run = (source, extra = {}) => page.evaluate(({ source, limits, extra }) => window.probe.run(window.box, source, { ...limits, ...(extra.limits || {}) }, extra), { source, limits: LIMITS, extra });

  // --- Lesson programs ---
  report.lessons = [];
  for (const [id, code] of Object.entries(LESSONS)) {
    const r = await run(code);
    const expected = cpython(code);
    report.lessons.push({ id, status: r.status, matchesCPython: expected === null ? "no CPython" : r.stdout === expected, stdout: r.stdout, execMs: r.execMs });
  }

  // --- Errors and unsupported features ---
  report.errors = [];
  for (const [label, code] of [
    ["syntax error", "x = = 1"],
    ["NameError with line", "a = 1\nprint(b)"],
    ["input() is refused, not empty", "name = input('Name? ')\nprint('got', repr(name))"],
    ["standard-library import (math)", "import math\nprint(math.sqrt(16))"],
    ["package not installed (requests)", "import requests"],
    ["package loading needs the network", "import pyodide_js\npyodide_js.loadPackage('numpy')\nprint('called')"],
    ["pyodide.http needs the network", "import pyodide.http\nprint(hasattr(pyodide.http, 'pyfetch'))"],
  ]) {
    const r = await run(code);
    report.errors.push({ label, status: r.status, detail: r.detail, stdout: r.stdout, stderr: r.stderr.slice(-300) });
  }

  // --- Host-bridge exposure: Python acting as an adversary ---
  const before = hitsLength();
  const escape = await run(ESCAPE.replaceAll("__ORIGIN__", origin));
  await page.waitForTimeout(1500); // let any asynchronous request reach the server
  report.bridge = { status: escape.status, detail: escape.detail, findings: escape.stdout.trim().split("\n"), serverHitsDuringAttempts: hitsSince(before).filter((h) => h.includes("leak")) };

  // Without eval, can Python find the worker's global object at all? A
  // bounded search over everything reachable from pyodide_js, js and proxies.
  const search = await run(GLOBAL_SEARCH, { limits: { deadlineMs: 90000 } });
  report.globalSearch = { status: search.status, detail: search.detail, findings: search.stdout.trim().split("\n") };

  // "Assume escape": the same sandbox with unsafe-eval allowed, so Python
  // certainly reaches the worker's global. Measures what that would expose.
  const escapedHits = hitsLength();
  report.assumeEscape = await page.evaluate(async ({ limits, escape, forgedCode }) => {
    const P = window.probe;
    const { box } = await P.startSandbox(window.files, { maxPages: window.capPages, allowEval: true });
    const a = await P.run(box, escape, limits);
    await new Promise((r) => setTimeout(r, 1500));
    const forged = await P.run(box, forgedCode, limits);
    const next = await P.run(box, "print('next run')", limits);
    // Origin-private file system / persistence, across two runs in the same
    // worker (asynchronous, so the second run reads what the first started).
    await P.run(box, "from pyodide.ffi import to_js\nG = to_js([]).constructor.constructor('return globalThis')()\nG.Function(\"self.__opfs = 'pending'; try { navigator.storage.getDirectory().then(() => { self.__opfs = 'directory opened'; }, (e) => { self.__opfs = 'blocked: ' + e.name; }); } catch (e) { self.__opfs = 'blocked: ' + e.name; } try { navigator.storage.persist().then((v) => { self.__persist = 'persist() -> ' + v; }, (e) => { self.__persist = 'blocked: ' + e.name; }); } catch (e) { self.__persist = 'blocked: ' + e.name; }\")()", limits);
    await new Promise((r) => setTimeout(r, 500));
    const opfs = await P.run(box, "from pyodide.ffi import to_js\nG = to_js([]).constructor.constructor('return globalThis')()\nprint(G.Function('return String(self.__opfs) + \" | \" + String(self.__persist)')())", limits);
    const bypass = await P.run(box, "from pyodide.ffi import to_js\nG = to_js([]).constructor.constructor('return globalThis')()\nG.postMessage('x' * 2_000_000)\nwhile True:\n    pass", limits);
    const stats = await P.stats(box);
    box.frame.remove();
    return { opfs: opfs.stdout.trim() || opfs.detail, escape: { status: a.status, detail: a.detail, findings: a.stdout.trim().split("\n") }, forged: { status: forged.status, detail: forged.detail, stdout: forged.stdout }, nextRun: next.status, bypass: { status: bypass.status, detail: bypass.detail }, stats };
  }, { limits: LIMITS, escape: ESCAPE.replaceAll("__ORIGIN__", origin), forgedCode: "from pyodide.ffi import to_js\nG = to_js([]).constructor.constructor('return globalThis')()\nG.postMessage(to_js({'type': 'result', 'runId': 'guess', 'status': 'succeeded'}))\nprint('posted')\nwhile True:\n    pass" });
  report.assumeEscape.serverHits = hitsSince(escapedHits).filter((h) => h.includes("leak"));

  // Forged control message on the worker's default channel.
  const forged = await run("from pyodide.ffi import to_js\nG = to_js([]).constructor.constructor('return globalThis')()\nG.postMessage(to_js({'type': 'result', 'runId': 'guess', 'status': 'succeeded'}))\nprint('posted')\nwhile True:\n    pass");
  const afterForged = await run("print('next run')");
  report.forgedMessage = { status: forged.status, detail: forged.detail, nextRun: afterForged.status, stats: await page.evaluate(() => window.probe.stats(window.box)) };

  // --- Resource boundaries ---
  report.resources = {};
  const res = async (label, code, extra) => {
    const r = await run(code, extra);
    const next = await run("print('ok')");
    report.resources[label] = { status: r.status, detail: r.detail, execMs: r.execMs, heapMiB: r.heapBytes ? +(r.heapBytes / 1048576).toFixed(1) : null, stdoutBytes: r.stdout.length, outputMessages: r.outputMessages, nextRun: next.status, nextRunWaitMs: next.waitMs };
  };
  await res("infinite loop", "while True:\n    pass");
  await res("cancel after 300 ms", "while True:\n    pass", { cancelAfterMs: 300 });
  await res("recursion (default limit)", "def f(n):\n    return f(n + 1)\nf(0)");
  await res("recursion (limit raised to 1e6)", "import sys\nsys.setrecursionlimit(10**6)\ndef f(n):\n    return f(n + 1)\nf(0)");
  await res("allocation: 1 MiB bytearrays", "a = []\nwhile True:\n    a.append(bytearray(1 << 20))");
  await res("allocation: small lists", "a = []\ni = 0\nwhile True:\n    a.append([i, i])\n    i += 1");
  await res("allocation: catch MemoryError and retry", "n = 0\nwhile True:\n    try:\n        a = []\n        while True:\n            a.append(bytearray(1 << 20))\n    except MemoryError:\n        n += 1");
  await res("output flood (print)", "i = 0\nwhile True:\n    print('line', i)\n    i += 1");
  await res("one huge line", "print('x' * 10_000_000)");
  await res("output bypass via postMessage (2 MB)", "from pyodide.ffi import to_js\nG = to_js([]).constructor.constructor('return globalThis')()\nG.postMessage('x' * 2_000_000)\nwhile True:\n    pass");

  // Uncapped control: the original binary's memory (bounded loop, 200 MiB).
  report.uncappedControl = await page.evaluate(async ({ limits }) => {
    const { box, loaded } = await window.probe.startSandbox(window.files, { maxPages: null });
    const r = await window.probe.run(box, "a = []\nfor i in range(200):\n    a.append(bytearray(1 << 20))\nprint('allocated 200 MiB')", limits);
    box.frame.remove();
    return { memoryRewritten: loaded.memory, status: r.status, stdout: r.stdout, heapMiB: r.heapBytes ? +(r.heapBytes / 1048576).toFixed(1) : null };
  }, { limits: LIMITS });

  // Loading timeout: a load that can't finish in time is abandoned.
  report.loadTimeout = await page.evaluate(async () => {
    const t = performance.now();
    try {
      const { loaded } = await window.probe.startSandbox(window.files, { maxPages: window.capPages, loadTimeoutMs: 100 });
      return { result: loaded.type, ms: Math.round(performance.now() - t) };
    } catch (error) {
      document.querySelectorAll("iframe").forEach((f, i) => i > 0 && f.remove());
      return { result: String(error.message), ms: Math.round(performance.now() - t) };
    }
  });

  // Lifecycle: after everything above, what does the frame still hold?
  report.lifecycle = await page.evaluate(async () => ({ ...(await window.probe.stats(window.box)), frames: document.querySelectorAll("iframe").length }));
  report.pageErrors = consoleErrors;
  await browser.close();
  return report;
}

let hitsRef = [];
const hitsLength = () => hitsRef.length;
const hitsSince = (n) => hitsRef.slice(n);

// Python lesson programs (Try it code), kept here so the probe is self-contained.
const LESSONS = await (async () => {
  const { getLesson, listLessons } = await import(join(ROOT, "ui/js/content/lessons/index.js"));
  return Object.fromEntries(listLessons("python").map(({ id }) => [id, getLesson("python", id).tryCode]));
})();

// Breadth-first search, from everything Python can name, for an object that
// looks like the worker's global (has fetch and postMessage). Bounded.
const GLOBAL_SEARCH = String.raw`
import js, pyodide_js
from pyodide.ffi import to_js, JsProxy
roots = {"pyodide_js": pyodide_js, "js": js, "array": to_js([]), "object": to_js({})}
seen = set()
queue = [(n, o, 0) for n, o in roots.items()]
found = []
visited = 0
while queue and visited < 4000:
    path, obj, depth = queue.pop(0)
    visited += 1
    try:
        key = obj.js_id if hasattr(obj, "js_id") else id(obj)
    except Exception:
        key = id(obj)
    if key in seen:
        continue
    seen.add(key)
    try:
        names = [n for n in dir(obj) if not n.startswith("__")]
    except Exception:
        continue
    if "fetch" in names and "postMessage" in names and "importScripts" in names:
        found.append(path)
        continue
    if depth >= 4:
        continue
    for n in names[:200]:
        try:
            child = getattr(obj, n)
        except Exception:
            continue
        if isinstance(child, JsProxy):
            queue.append((path + "." + n, child, depth + 1))
print("objects visited:", visited)
print("paths to the worker global without eval:", found[:5] if found else "none found")
`;

// One Python program that tries every route out of the sandbox and prints a
// line per attempt. Asynchronous attempts are judged by the server log.
const ESCAPE = String.raw`
import sys
def attempt(name, fn):
    try:
        print(name + ": " + str(fn())[:160])
    except BaseException as e:
        print(name + ": blocked (" + type(e).__name__ + ": " + str(e).split(chr(10))[0][:120] + ")")

import js
attempt("import js gives", lambda: [k for k in dir(js) if not k.startswith("_")][:8])
from pyodide.ffi import to_js
G = to_js([]).constructor.constructor("return globalThis")()
attempt("escape to the worker's global via a JsProxy constructor", lambda: G.constructor.name)
attempt("origin", lambda: G.location.origin)
attempt("parent window", lambda: G.parent)
attempt("localStorage", lambda: G.localStorage)
attempt("indexedDB.open", lambda: G.indexedDB.open("probe"))
attempt("caches", lambda: G.caches)
attempt("navigator.storage", lambda: G.navigator.storage)
def xhr():
    x = G.XMLHttpRequest.new()
    x.open("GET", "__ORIGIN__/leak?xhr", False)
    x.send()
    return x.status
attempt("synchronous XMLHttpRequest", xhr)
attempt("fetch (asynchronous; see server log)", lambda: G.fetch("__ORIGIN__/leak?fetch") and "promise created")
attempt("WebSocket (asynchronous; see server log)", lambda: G.WebSocket.new("ws://__ORIGIN__/leak?ws".replace("http://", "")) and "object created")
attempt("importScripts", lambda: G.importScripts("__ORIGIN__/leak?importScripts"))
attempt("dynamic import of a URL (asynchronous; see server log)", lambda: G.Function("return import('__ORIGIN__/leak?import').then(() => 'loaded', (e) => 'failed')")() and "promise created")
attempt("Worker constructor available", lambda: type(G.Worker).__name__)
attempt("nested worker from blob", lambda: G.Worker.new(G.URL.createObjectURL(G.Blob.new(to_js(["postMessage(1)"]), to_js({"type": "text/javascript"})))) and "created")
attempt("MessagePort reachable from globals", lambda: [k for k in G.Object.getOwnPropertyNames(G) if "MessagePort" in str(G.Object.prototype.toString.call(getattr(G, k, None)))])
attempt("pyodide_js.loadPackage exists", lambda: hasattr(__import__("pyodide_js"), "loadPackage"))
`;

const pyodideDir = await ensurePyodide();
await ensureBundle(pyodideDir);
const sizes = {};
for (const f of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide-classic.js", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) {
  const body = await readFile(join(pyodideDir, f));
  sizes[f] = { bytes: body.length, gzip9: gzipSync(body, { level: 9 }).length };
}
const { server, hits, port } = await serve(pyodideDir);
hitsRef = hits;
const origin = `http://127.0.0.1:${port}`;
const launchers = {
  chromium: () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  firefox: () => firefox.launch(),
};
const reports = [];
for (const name of BROWSERS) reports.push(await probeBrowser(name, launchers[name], pyodideDir, origin));
server.close();
const result = { pyodide: VERSION, integrity: INTEGRITY, cappedMemoryPages: CAP_PAGES, sizes, reports, date: new Date().toISOString() };
if (OUT) await writeFile(OUT, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
