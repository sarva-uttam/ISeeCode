// Stage 7E: C++ (Clang/LLD compiled to WebAssembly) feasibility probe. Not
// production code and not part of the app. Downloads the pinned YoWASP Clang
// package from the npm registry into a temporary cache (integrity-checked;
// nothing is vendored), prepares it (classic script, capped compiler memory),
// serves it on 127.0.0.1, and drives the probe page in Chromium and Firefox
// with Playwright. Every stress case is bounded (compile and run deadlines,
// memory maxima, output caps, bounded loops).
//
//   node scripts/cpp-feasibility/run.mjs [--browsers chromium,firefox]
//        [--compiler-cap-pages 8192] [--base /ISeeCode-VI/] [--out report.json]
//        [--only name,...]
//
// CHROMIUM_PATH selects a Chromium executable, as for the test suite.

import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { gzipSync, brotliCompressSync, constants as zlib } from "node:zlib";
import { chromium, firefox } from "playwright";
import { readWasmMemoryLimits, setWasmMemoryMaximum } from "../../ui/js/run/wasmMemory.js";

const PACKAGE = "@yowasp/clang";
const VERSION = "22.0.0-git20542-10"; // reports clang 22.1.0 (YoWASP llvm-project 9560ae0f)
const INTEGRITY = "sha512-V31/z9GrJECKeACTDUyvg2llbEUiFi3bxtL5HSg7H/6sydSxdI/AoVAD9F5ozrfLjotWl0B9rghR87m+DUM/zg==";
const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..", "..");
const args = process.argv.slice(2);
const arg = (name, fallback) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : fallback);
const BROWSERS = arg("browsers", "chromium,firefox").split(",");
const OUT = arg("out", null);
const ONLY = arg("only", null)?.split(",") || null;
// Serve everything under this path prefix only (as on GitHub Pages); requests
// outside it are refused, so a hard-coded root path would show up as a failure.
const BASE = arg("base", "/").replace(/\/?$/, "/");
// 64 KiB pages. The compiler binary declares 65536 (4 GiB); the probe lowers it.
const COMPILER_CAP_PAGES = Number(arg("compiler-cap-pages", 8192)); // 512 MiB
const PROGRAM_MAX_PAGES = 1024; // 64 MiB for the compiled program

// Learners control only the source; these flags are fixed by the host.
const COMPILE_ARGS = [
  "clang++", "-std=c++17", "-O1", "-fno-exceptions", "-fno-color-diagnostics", "-ferror-limit=20",
  // Clang's defaults (1024) let deep instantiation overflow the browser's
  // stack inside the compiler before Clang reports its own error. Measured:
  // in Chromium 192 and 256 still crash the compiler; 128 is a normal error
  // in both browsers (the template-depth section).
  "-ftemplate-depth=128", "-fbracket-depth=256",
  // Trapping sanitizers (no runtime library) stop out-of-bounds array
  // indexing, signed overflow and integer division by zero. They do not stop
  // a null pointer write: WebAssembly has no null page, so it succeeds
  // silently (the runtime-failures section).
  "-fsanitize=undefined", "-fsanitize-trap=undefined",
  `-Wl,--max-memory=${PROGRAM_MAX_PAGES * 65536}`, "-Wl,-z,stack-size=1048576", "-Wl,--stack-first",
  // wasm-ld links a program with no main (wasi-libc refers to it weakly) and
  // it then traps; exporting main lets the frame report a link error instead.
  "-Wl,--export-if-defined=main,--export-if-defined=__main_argc_argv",
];
// Every WASI preview 1 function. Only standard streams, arguments, clocks,
// random and exit are implemented; the rest answer an error (ENOSYS), and with
// no preopened directory there is no file system to reach. Anything not in
// this list (another module, or an unknown name) is refused before running.
const ALLOWED_IMPORTS = ["args_get", "args_sizes_get", "environ_get", "environ_sizes_get", "clock_res_get", "clock_time_get", "fd_advise", "fd_allocate", "fd_close", "fd_datasync", "fd_fdstat_get", "fd_fdstat_set_flags", "fd_fdstat_set_rights", "fd_filestat_get", "fd_filestat_set_size", "fd_filestat_set_times", "fd_pread", "fd_prestat_get", "fd_prestat_dir_name", "fd_pwrite", "fd_read", "fd_readdir", "fd_renumber", "fd_seek", "fd_sync", "fd_tell", "fd_write", "path_create_directory", "path_filestat_get", "path_filestat_set_times", "path_link", "path_open", "path_readlink", "path_remove_directory", "path_rename", "path_symlink", "path_unlink_file", "poll_oneoff", "proc_exit", "proc_raise", "random_get", "sched_yield", "sock_accept", "sock_recv", "sock_send", "sock_shutdown"];

// Compiled with every program: reports a failed allocation to the host (the
// standard library is built without exceptions, so std::bad_alloc can't be
// thrown and a failure would otherwise be an anonymous trap).
const SUPPORT = `#include <cstdlib>
#include <new>
extern "C" __attribute__((import_module("iseecode"), import_name("out_of_memory"))) void iseecode_out_of_memory(std::size_t);
void* operator new(std::size_t n) {
    if (void* p = std::malloc(n ? n : 1)) return p;
    iseecode_out_of_memory(n);
    __builtin_trap();
}
void* operator new[](std::size_t n) { return ::operator new(n); }
`;
const LIMITS = { compileDeadlineMs: 20000, runDeadlineMs: 2000, outputBytes: 64 * 1024, diagnosticsBytes: 16 * 1024 };

async function ensurePackage() {
  const dir = join(tmpdir(), `iseecode-yowasp-clang-${VERSION}`);
  const pkg = join(dir, "package");
  if (existsSync(join(pkg, "gen", "llvm.core.wasm"))) return pkg;
  await mkdir(dir, { recursive: true });
  const tgz = execFileSync("npm", ["pack", "--silent", `${PACKAGE}@${VERSION}`], { cwd: dir, encoding: "utf8" }).trim().split("\n").pop();
  const actual = "sha512-" + createHash("sha512").update(await readFile(join(dir, tgz))).digest("base64");
  if (actual !== INTEGRITY) throw new Error(`${PACKAGE} tarball integrity mismatch: ${actual}`);
  execFileSync("tar", ["-xzf", tgz], { cwd: dir });
  return pkg;
}

// The bundle is an ES module only because of import.meta.url and its export
// list; Chromium refuses module workers in an opaque-origin frame, so both
// are rewritten into a classic script (no build tool needed).
async function prepare(pkg) {
  const out = join(pkg, `prepared-${COMPILER_CAP_PAGES}`);
  await mkdir(out, { recursive: true });
  let bundle = await readFile(join(pkg, "gen", "bundle.js"), "utf8");
  const exportBlock = /export \{\s*Exit,\s*commands,\s*runClang,\s*runLLVM,\s*version\s*\};\s*$/;
  if (!exportBlock.test(bundle)) throw new Error("unexpected bundle export block");
  bundle = bundle.replace(exportBlock, "self.ISeeCodeClang = { Exit, commands, runClang, runLLVM, version };\n");
  const metaCount = bundle.split("import.meta.url").length - 1;
  bundle = bundle.replaceAll("import.meta.url", '"https://clang.invalid/gen/bundle.js"');
  await writeFile(join(out, "clang-classic.js"), bundle);
  const original = await readFile(join(pkg, "gen", "llvm.core.wasm"));
  const originalLimits = readWasmMemoryLimits(original);
  const capped = setWasmMemoryMaximum(original, COMPILER_CAP_PAGES).bytes;
  await writeFile(join(out, "llvm.core.wasm"), capped);
  for (const f of ["llvm.core2.wasm", "llvm.core3.wasm", "llvm.core4.wasm", "llvm-resources.tar"]) await writeFile(join(out, f), await readFile(join(pkg, "gen", f)));
  const files = {};
  const sizes = {};
  for (const name of ["clang-classic.js", "llvm.core.wasm", "llvm.core2.wasm", "llvm.core3.wasm", "llvm.core4.wasm", "llvm-resources.tar"]) {
    const body = await readFile(join(out, name));
    files[name === "clang-classic.js" ? "loader" : name] = { path: `${BASE}clang/${name}`, sha256: createHash("sha256").update(body).digest("hex") };
    sizes[name] = { bytes: body.length, gzip9: gzipSync(body, { level: 9 }).length, brotli11: brotliCompressSync(body, { params: { [zlib.BROTLI_PARAM_QUALITY]: 11, [zlib.BROTLI_PARAM_SIZE_HINT]: body.length } }).length };
  }
  return { dir: out, manifest: { files }, sizes, importMetaRewrites: metaCount, compilerMemory: { original: { min: originalLimits.min, max: originalLimits.max }, capped: COMPILER_CAP_PAGES } };
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".wasm": "application/wasm", ".tar": "application/x-tar", ".json": "application/json" };

function serve(clangDir) {
  const hits = [];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://x");
    hits.push(url.pathname + url.search);
    if (!url.pathname.startsWith(BASE)) {
      res.writeHead(404);
      return res.end();
    }
    url.pathname = "/" + url.pathname.slice(BASE.length);
    try {
      if (url.pathname === "/" || url.pathname === "/host.html") {
        res.writeHead(200, { "Content-Type": "text/html" });
        return res.end('<!doctype html><meta charset="utf-8"><title>C++ probe</title><script type="module" src="page/host.js"></script>');
      }
      let file;
      if (url.pathname.startsWith("/page/")) file = join(HERE, "page", url.pathname.slice(6));
      else if (url.pathname.startsWith("/clang/")) file = join(clangDir, url.pathname.slice(7));
      // Read-only reuse of the app's sandbox policy and WebAssembly memory check.
      else if (/^\/app\/ui\/js\/run\/[A-Za-z]+\.js$/.test(url.pathname)) file = join(ROOT, url.pathname.slice(5));
      else {
        res.writeHead(404);
        return res.end();
      }
      if (file.includes("..")) {
        res.writeHead(403);
        return res.end();
      }
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream", "Cache-Control": url.pathname.startsWith("/clang/") ? "max-age=3600" : "no-store" });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, hits, port: server.address().port })));
}

// Native reference: GCC compiles and runs the same source (where available).
function native(source, stdin = "") {
  const dir = join(tmpdir(), `iseecode-cpp-native-${process.pid}`);
  execFileSync("mkdir", ["-p", dir]);
  const src = join(dir, "main.cpp");
  execFileSync("tee", [src], { input: source, stdio: ["pipe", "ignore", "ignore"] });
  const c = spawnSync("g++", ["-std=c++17", "-O1", "-o", join(dir, "main"), src], { encoding: "utf8", timeout: 30000 });
  if (c.error) return { available: false };
  if (c.status !== 0) return { available: true, compiled: false, diagnostics: c.stderr.replaceAll(src, "main.cpp") };
  const r = spawnSync(join(dir, "main"), [], { input: stdin, encoding: "utf8", timeout: 5000 });
  return { available: true, compiled: true, stdout: r.stdout, exitCode: r.status };
}

const firstError = (diagnostics) => {
  const m = /main\.cpp:(\d+):(\d+): (?:fatal )?error: (.*)/.exec(diagnostics || "");
  return m ? { line: Number(m[1]), column: Number(m[2]), message: m[3] } : null;
};

// Sums the resident memory of a browser's process tree (Linux /proc). An
// upper bound: shared pages are counted once per process.
function treeRssMiB(rootPid) {
  try {
    const out = execFileSync("ps", ["-e", "-o", "pid=,ppid=,rss="], { encoding: "utf8" });
    const rows = out.trim().split("\n").map((l) => l.trim().split(/\s+/).map(Number));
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

// Peak of treeRssMiB while a measurement runs; start() begins a new one.
function sampler(pid) {
  let peak = 0;
  let timer = 0;
  const sample = () => {
    const v = treeRssMiB(pid);
    if (v != null && v > peak) peak = v;
  };
  return {
    start() {
      clearInterval(timer);
      peak = 0;
      sample();
      timer = setInterval(sample, 100);
    },
    stop() {
      clearInterval(timer);
      sample();
      return peak;
    },
  };
}

const LESSONS = await (async () => {
  const { getLesson, listLessons } = await import(join(ROOT, "ui/js/content/lessons/index.js"));
  return Object.fromEntries(listLessons("cpp").map(({ id }) => [id, getLesson("cpp", id).tryCode]));
})();

// Further beginner programs: output with values, input, loops and functions.
const EXTRA = {
  "output and arithmetic": '#include <iostream>\nusing namespace std;\nint main() {\n    int a = 7, b = 2;\n    cout << a / b << " " << a % b << " " << 7.0 / 2 << endl;\n    double h = 1.75;\n    cout << "height " << h << endl;\n    cout << (a > b) << " " << boolalpha << (a > b) << endl;\n    return 0;\n}\n',
  "loops and functions": '#include <iostream>\nusing namespace std;\nint square(int n) {\n    return n * n;\n}\nint main() {\n    int total = 0;\n    for (int i = 1; i <= 5; i++) {\n        total += square(i);\n    }\n    int n = 3;\n    while (n > 0) {\n        cout << n << " ";\n        n--;\n    }\n    cout << "total " << total << endl;\n    return 0;\n}\n',
  "if / else if / else": '#include <iostream>\nusing namespace std;\nint main() {\n    int age = 70;\n    if (age >= 65) {\n        cout << "senior";\n    } else if (age >= 18) {\n        cout << "adult";\n    } else {\n        cout << "child";\n    }\n    cout << endl;\n    return 0;\n}\n',
  "string, vector, algorithm": '#include <algorithm>\n#include <iostream>\n#include <string>\n#include <vector>\nusing namespace std;\nint main() {\n    vector<int> v = {5, 3, 8, 1};\n    sort(v.begin(), v.end());\n    string s = "hello";\n    s += " world";\n    for (int x : v) cout << x << ",";\n    cout << " " << s << " " << s.size() << endl;\n    return 0;\n}\n',
  "map, iomanip, cmath, sstream": '#include <cmath>\n#include <iomanip>\n#include <iostream>\n#include <map>\n#include <sstream>\nusing namespace std;\nint main() {\n    map<string, int> m;\n    m["b"] = 2;\n    m["a"] = 1;\n    for (auto& [k, v] : m) cout << k << "=" << v << " ";\n    ostringstream os;\n    os << fixed << setprecision(3) << sqrt(2.0);\n    cout << os.str() << endl;\n    return 0;\n}\n',
};

// Typed input supplied before the run (cin), compared with GCC.
const INPUT = {
  source: '#include <iostream>\n#include <string>\nusing namespace std;\nint main() {\n    string name;\n    int age;\n    cout << "Name? ";\n    cin >> name;\n    cout << "Age? ";\n    cin >> age;\n    cout << "Hello " << name << ", next year you will be " << age + 1 << endl;\n    int extra = -1;\n    cin >> extra;\n    cout << "extra " << extra << " failed=" << cin.fail() << endl;\n    return 0;\n}\n',
  stdin: "Ana 12\n",
};

const ERRORS = {
  "missing semicolon": "#include <iostream>\nint main() {\n    int age = 45\n    std::cout << age;\n    return 0;\n}\n",
  "undeclared name": "#include <iostream>\nint main() {\n    int total = 1;\n    std::cout << totl;\n    return 0;\n}\n",
  "type error": '#include <string>\nint main() {\n    int n = std::string("x");\n    return 0;\n}\n',
  "link error (declared, never defined)": "int helper();\nint main() {\n    return helper();\n}\n",
  "missing header": "#include <nosuchheader>\nint main() { return 0; }\n",
  "exceptions are disabled": '#include <stdexcept>\nint main() {\n    try {\n        throw std::runtime_error("x");\n    } catch (...) {\n    }\n    return 0;\n}\n',
  "std::thread": "#include <thread>\nint main() {\n    std::thread t([] {});\n    t.join();\n    return 0;\n}\n",
};

const RUNTIME = {
  "return 3 from main": "int main() {\n    return 3;\n}\n",
  "division by zero (integer)": "#include <iostream>\nint main() {\n    volatile int z = 0;\n    std::cout << \"before\" << std::endl;\n    std::cout << 10 / z << std::endl;\n    return 0;\n}\n",
  "abort()": '#include <cstdlib>\n#include <iostream>\nint main() {\n    std::cout << "about to abort" << std::endl;\n    std::abort();\n}\n',
  "out-of-range vector::at": "#include <vector>\nint main() {\n    std::vector<int> v(3);\n    return v.at(10);\n}\n",
  "null pointer write": "int main() {\n    volatile int* p = nullptr;\n    *p = 1;\n    return 0;\n}\n",
  "array index out of bounds": "#include <iostream>\nint main() {\n    int a[3] = {1, 2, 3};\n    volatile int i = 5;\n    std::cout << a[i] << std::endl;\n    return 0;\n}\n",
  "signed integer overflow": "#include <climits>\n#include <iostream>\nint main() {\n    volatile int x = INT_MAX;\n    x = x + 1;\n    std::cout << x << std::endl;\n    return 0;\n}\n",
  "uninitialised variable (not detected)": "#include <iostream>\nint main() {\n    int x;\n    std::cout << (x > 0 ? \"positive\" : \"not positive\") << std::endl;\n    return 0;\n}\n",
};

// Each kept bounded by the deadlines, the 64 MiB program memory and output cap.
const STRESS = {
  "infinite loop": "int main() {\n    volatile int x = 0;\n    while (true) { x++; }\n}\n",
  "infinite loop after output": '#include <iostream>\nint main() {\n    std::cout << "started" << std::endl;\n    volatile int x = 0;\n    while (true) { x++; }\n}\n',
  "unbounded recursion": "int down(int n) {\n    volatile int pad[16];\n    pad[0] = n;\n    return down(n + 1) + pad[0];\n}\nint main() {\n    return down(0);\n}\n",
  // Every block is written and kept, so the optimiser can't remove it.
  "allocation: new in a loop (1 MiB blocks)": "#include <cstring>\n#include <iostream>\nchar* keep[100000];\nint main() {\n    for (int i = 0;; i++) {\n        keep[i] = new char[1 << 20];\n        std::memset(keep[i], i, 1 << 20);\n        if (i % 8 == 7) std::cout << i + 1 << std::endl;\n    }\n}\n",
  "allocation: vector growth": "#include <iostream>\n#include <vector>\nint main() {\n    std::vector<int> v;\n    for (long i = 0;; i++) {\n        v.push_back(int(i));\n        if ((i & 0xFFFFF) == 0) std::cout << v.size() << \" \" << v.capacity() << std::endl;\n    }\n}\n",
  "allocation: malloc until NULL": "#include <cstdio>\n#include <cstdlib>\n#include <cstring>\nvoid* volatile keep[100000];\nint main() {\n    long mib = 0;\n    while (void* p = std::malloc(1 << 20)) {\n        std::memset(p, 1, 1 << 20);\n        keep[mib++] = p;\n    }\n    std::printf(\"malloc returned NULL after %ld MiB\\n\", mib);\n    return 0;\n}\n",
  "allocation: one huge request": "#include <iostream>\n#include <vector>\nint main() {\n    volatile unsigned n = 200u * 1024 * 1024;\n    std::vector<char> v(n, 1);\n    char* volatile data = v.data();\n    std::cout << int(data[n - 1]) << std::endl;\n    return 0;\n}\n",
  "output flood (endl)": '#include <iostream>\nint main() {\n    for (long i = 0;; i++) std::cout << "line " << i << std::endl;\n}\n',
  "output flood (no flush)": '#include <iostream>\nint main() {\n    for (long i = 0;; i++) std::cout << "flood flood flood\\n";\n}\n',
  "one huge write": '#include <cstdio>\n#include <string>\nint main() {\n    std::string s(10 * 1024 * 1024, \'x\');\n    std::fwrite(s.data(), 1, s.size(), stdout);\n    return 0;\n}\n',
  "file and environment access": '#include <cstdio>\n#include <cstdlib>\n#include <fstream>\n#include <iostream>\nint main() {\n    std::ofstream out("notes.txt");\n    std::cout << "write ok=" << out.good() << std::endl;\n    std::FILE* f = std::fopen("/etc/passwd", "r");\n    std::cout << "open /etc/passwd=" << (f != nullptr) << std::endl;\n    const char* home = std::getenv("HOME");\n    std::cout << "HOME=" << (home ? home : "(none)") << std::endl;\n    return 0;\n}\n',
};

// Compiler-phase stress: compile time and compiler memory, separately bounded.
const macroBomb = (n) => "#define A0 (x+x)\n" + Array.from({ length: n }, (_, i) => `#define A${i + 1} (A${i}+A${i})`).join("\n") + `\nint main() { int x = 1; return A${n}; }\n`;
const COMPILE_STRESS = {
  "template recursion (depth limit)": "template <int N> struct F { static const int v = F<N + 1>::v; };\nint main() { return F<0>::v; }\n",
  "constexpr loop (step limit)": "constexpr int spin() { int n = 0; for (int i = 0; i < 100000000; i++) n = (n + i) % 7; return n; }\nconstexpr int x = spin();\nint main() { return x; }\n",
  "nested parentheses x5000 (compiler stack)": "int main() { return " + "(".repeat(5000) + "1" + ")".repeat(5000) + "; }\n",
  "nested parentheses x20000 (compiler stack)": "int main() { return " + "(".repeat(20000) + "1" + ")".repeat(20000) + "; }\n",
  "macro expansion 2^16 terms (slow, completes)": macroBomb(16),
  "macro expansion 2^30 terms (compiler memory or deadline)": macroBomb(30),
};

async function probeBrowser(name, launch, prepared, origin) {
  const browser = await launch();
  const page = await browser.newPage();
  const pageErrors = [];
  page.on("pageerror", (e) => pageErrors.push(e.message));
  page.on("console", (m) => m.type() === "error" && pageErrors.push(`console: ${m.text()}`));
  await page.goto(`${origin}${BASE}host.html`);
  await page.waitForFunction(() => window.probe);
  const rootPid = findBrowserPid(name);
  const rss = rootPid ? sampler(rootPid) : null;
  rss?.start();
  const report = { browser: name, version: browser.version(), rssMeasured: Boolean(rootPid) };
  const config = { compilerMaxPages: COMPILER_CAP_PAGES, programMaxPages: PROGRAM_MAX_PAGES, compileArgs: COMPILE_ARGS, allowedImports: ALLOWED_IMPORTS, support: SUPPORT };
  const want = (section) => !ONLY || ONLY.includes(section);

  // --- Loading: cold (network), then warm (HTTP cache, new sandbox) ---
  const baseRss = rootPid ? treeRssMiB(rootPid) : null;
  report.loading = await page.evaluate(async ({ manifest, config }) => {
    const P = window.probe;
    const t0 = performance.now();
    const files = await P.fetchToolchain(manifest);
    const { box, loaded } = P.startSandbox(files, config);
    const l = await loaded;
    window.files = files;
    window.box = box;
    window.config = config;
    const cold = { fetchMs: files.fetchMs, readyMs: Math.round(performance.now() - t0), ...l };
    const entries = performance.getEntriesByType("resource").filter((e) => e.name.includes("/clang/")).map((e) => ({ name: e.name.split("/").pop(), transferSize: e.transferSize, encodedBodySize: e.encodedBodySize, decodedBodySize: e.decodedBodySize }));
    const t1 = performance.now();
    const warmFiles = await P.fetchToolchain(manifest);
    const second = P.startSandbox(warmFiles, config);
    const w = await second.loaded;
    second.box.frame.remove();
    return { cold, warm: { fetchMs: warmFiles.fetchMs, readyMs: Math.round(performance.now() - t1), ...w }, resources: entries };
  }, { manifest: prepared.manifest, config });
  report.loading.rssBeforeMiB = baseRss;
  report.loading.rssAfterLoadMiB = rootPid ? treeRssMiB(rootPid) : null;

  const run = (source, extra = {}) => page.evaluate(({ source, limits, extra }) => window.probe.buildAndRun(window.box, source, { ...limits, ...(extra.limits || {}) }, extra), { source, limits: LIMITS, extra });
  const ok = async () => {
    const r = await run('#include <iostream>\nint main() { std::cout << "ok" << std::endl; }\n');
    return r.status === "succeeded" && r.stdout === "ok\n" ? "succeeded" : `${r.status}: ${r.stdout}${r.message || ""}`;
  };
  const brief = (r) => ({ phase: r.phase, status: r.status, exitCode: r.exitCode, message: r.message, frames: r.frames, stdout: r.stdout.length > 300 ? `${r.stdout.slice(0, 120)}…(${r.stdout.length} chars)` : r.stdout, stderr: r.stderr.slice(0, 300), diagnostics: (r.diagnostics || "").slice(0, 600), timings: r.timings, totalMs: r.totalMs, outputMessages: r.outputMessages, programBytes: r.programBytes, programMemory: r.programMemory, memoryMiB: r.memoryBytes ? +(r.memoryBytes / 1048576).toFixed(1) : undefined });

  // --- Lesson programs and other beginner programs, against GCC ---
  if (want("lessons")) {
    report.lessons = [];
    rss?.start();
    for (const [id, code] of Object.entries({ ...LESSONS, ...EXTRA })) {
      const r = await run(code);
      const ref = native(code);
      report.lessons.push({ id, ...brief(r), lessonProgram: id in LESSONS, gcc: ref.compiled ? { stdout: ref.stdout, exitCode: ref.exitCode } : ref, matchesGcc: ref.compiled ? r.stdout === ref.stdout && (r.exitCode ?? 0) === ref.exitCode : !ref.available ? "no GCC" : r.status !== "succeeded" });
    }
    report.lessonsPeakRssMiB = rss ? rss.stop() : null;
    const repeat = [];
    for (let i = 0; i < 3; i++) repeat.push((await run(LESSONS.functions)).timings);
    report.warmCompile = repeat;
  }

  if (want("input")) {
    const r = await run(INPUT.source, { stdin: INPUT.stdin });
    const ref = native(INPUT.source, INPUT.stdin);
    const empty = await run(INPUT.source, { stdin: "" });
    const refEmpty = native(INPUT.source, "");
    report.input = { withInput: { ...brief(r), matchesGcc: r.stdout === ref.stdout }, withoutInput: { ...brief(empty), matchesGcc: empty.stdout === refEmpty.stdout, gcc: refEmpty.stdout } };
  }

  // --- Compile errors versus runtime failures ---
  if (want("errors")) {
    report.compileErrors = {};
    for (const [label, code] of Object.entries(ERRORS)) {
      const r = await run(code);
      const ref = native(code);
      report.compileErrors[label] = { ...brief(r), first: firstError(r.diagnostics), gccFirst: ref.compiled === false ? firstError(ref.diagnostics) : ref.compiled ? "GCC compiled it" : null, nextRun: await ok() };
    }
    report.runtimeFailures = {};
    for (const [label, code] of Object.entries(RUNTIME)) {
      const r = await run(code);
      const ref = native(code);
      report.runtimeFailures[label] = { ...brief(r), gcc: ref.compiled ? { exitCode: ref.exitCode, stdout: ref.stdout } : ref, nextRun: await ok() };
    }
  }

  // --- Program-phase limits ---
  if (want("stress")) {
    report.stress = {};
    for (const [label, code] of Object.entries(STRESS)) {
      rss?.start();
      const r = await run(code);
      report.stress[label] = { ...brief(r), peakRssMiB: rss ? rss.stop() : null, nextRun: await ok() };
    }
    const stop = await run(STRESS["infinite loop after output"], { cancelAfterMs: 300, cancelPhase: "run" });
    report.stress["Stop while running (300 ms)"] = { ...brief(stop), nextRun: await ok() };
  }

  // --- Compiler-phase limits and Stop during compilation ---
  if (want("compile-stress")) {
    report.compileStress = {};
    for (const [label, code] of Object.entries(COMPILE_STRESS)) {
      rss?.start();
      const r = await run(code);
      const t = Date.now();
      const next = await ok();
      report.compileStress[label] = { ...brief(r), peakRssMiB: rss ? rss.stop() : null, nextRun: next, nextRunMs: Date.now() - t };
    }
    // The compile deadline itself: a compilation that would finish (about
    // 3 s) is given 1 s, so the frame's timer, not Clang, has to end it.
    const slow = await run(COMPILE_STRESS["macro expansion 2^16 terms (slow, completes)"], { limits: { compileDeadlineMs: 1000 } });
    const t0 = Date.now();
    const afterSlow = await ok();
    report.compileStress["compile deadline (1 s test value)"] = { ...brief(slow), nextRun: afterSlow, nextRunMs: Date.now() - t0 };
    const stop = await run(LESSONS.functions, { cancelAfterMs: 300, cancelPhase: "compile" });
    const t = Date.now();
    const next = await ok();
    report.compileStress["Stop during compilation (300 ms)"] = { ...brief(stop), nextRun: next, nextRunMs: Date.now() - t };
  }

  // --- Stop while loading: the frame is removed mid-load, then a new one ---
  if (want("load-cancel")) {
    report.loadCancel = await page.evaluate(async ({ limits }) => {
      const P = window.probe;
      const out = [];
      for (const afterMs of [50, 300]) {
        const first = P.startSandbox(window.files, window.config);
        const settled = first.loaded.then(() => "loaded", (e) => `failed: ${e.message}`);
        await new Promise((resolve) => setTimeout(resolve, afterMs));
        const stateAtStop = await Promise.race([settled, new Promise((resolve) => setTimeout(() => resolve("loading"), 0))]);
        first.box.frame.remove();
        const t = performance.now();
        const next = P.startSandbox(window.files, window.config);
        await next.loaded;
        const r = await P.buildAndRun(next.box, '#include <iostream>\nint main() { std::cout << "ok" << std::endl; }\n', limits);
        out.push({ stopAfterMs: afterMs, stateAtStop, nextSandboxReadyMs: Math.round(performance.now() - t), nextRun: r.status, stdout: r.stdout, stats: await P.stats(next.box) });
        next.box.frame.remove();
      }
      return { attempts: out, framesLeft: document.querySelectorAll("iframe").length };
    }, { limits: LIMITS });
  }

  // --- Independence: compiler and program state between runs ---
  // Which -ftemplate-depth keeps deep instantiation a normal Clang error
  // rather than a crash of the compiler (the worker's stack is the limit).
  if (want("template-depth")) {
    report.templateDepth = await page.evaluate(async ({ limits, config }) => {
      const P = window.probe;
      const out = {};
      const program = "template <int N> struct F { static const int v = F<N + 1>::v; };\nint main() { return F<0>::v; }\n";
      const fn = "template <int N> constexpr int f() { return f<N + 1>(); }\nint main() { return f<0>(); }\n";
      for (const depth of [256, 192, 128, 64]) {
        const args = config.compileArgs.map((a) => (a.startsWith("-ftemplate-depth=") ? `-ftemplate-depth=${depth}` : a));
        const { box, loaded } = P.startSandbox(window.files, { ...config, compileArgs: args });
        await loaded;
        const a = await P.buildAndRun(box, program, limits);
        const b = await P.buildAndRun(box, fn, limits);
        out[depth] = { classTemplate: a.status, functionTemplate: b.status, message: (a.diagnostics || a.message || "").split("\n")[0].slice(0, 120) };
        box.frame.remove();
      }
      return out;
    }, { limits: LIMITS, config });
  }

  if (want("independence")) {
    const counter = '#include <iostream>\nstatic int runs = 0;\nint main() {\n    runs++;\n    std::cout << "runs=" << runs << std::endl;\n    return 0;\n}\n';
    const a = await run(counter);
    const b = await run(counter);
    // A macro or definition from one program must not reach the next one.
    const defines = await run("#define LEAKED 1\nint leaked_symbol = 1;\nint main() { return 0; }\n");
    const probeLeak = await run('#include <iostream>\nextern int leaked_symbol;\nint main() {\n#ifdef LEAKED\n    std::cout << "macro leaked" << std::endl;\n#endif\n    std::cout << "done" << std::endl;\n    return 0;\n}\n');
    // Files: one program writes, the next one reads.
    const write = await run('#include <fstream>\n#include <iostream>\nint main() {\n    std::ofstream f("shared.txt");\n    f << "secret";\n    std::cout << "wrote=" << f.good() << std::endl;\n}\n');
    const read = await run('#include <fstream>\n#include <iostream>\nint main() {\n    std::ifstream f("shared.txt");\n    std::cout << "readable=" << f.good() << std::endl;\n}\n');
    // The compiler's virtual file system: can one compilation see an earlier
    // one's source or outputs?
    const seen = await run('#if __has_include("main.wasm")\n#error "an earlier output is visible"\n#endif\n#if __has_include("/tmp/main.o")\n#error "an earlier object is visible"\n#endif\n#include <iostream>\nint main() { std::cout << "clean" << std::endl; }\n');
    report.independence = { staticCounter: [a.stdout, b.stdout], macroAndSymbol: brief(probeLeak), files: [write.stdout, read.stdout], compilerFiles: brief(seen), stats: await page.evaluate(() => window.probe.stats(window.box)) };
  }

  // --- No access to application data, network or storage ---
  if (want("isolation")) {
    report.isolation = await page.evaluate(async ({ limits }) => {
      localStorage.setItem("probe-secret", "app-data");
      const P = window.probe;
      // From compiled code: only WASI preview 1 imports exist; anything that
      // asked for more would be refused before running (checked below).
      const host = await P.buildAndRun(window.box, '#include <cstdio>\nint main() {\n    std::FILE* f = std::fopen("/", "r");\n    std::printf("root=%d\\n", f != nullptr);\n    return 0;\n}\n', limits);
      // A program importing a JavaScript function is refused by the frame.
      const imported = await P.buildAndRun(window.box, 'extern "C" __attribute__((import_module("env"), import_name("fetch"))) int js_fetch(int);\nint main() { return js_fetch(1); }\n', limits);
      const wasiExtra = await P.buildAndRun(window.box, 'extern "C" __attribute__((import_module("wasi_snapshot_preview1"), import_name("sock_accept"))) int sa(int, int, int);\nint main() { return sa(3, 0, 0); }\n', limits);
      return {
        rootOpen: { status: host.status, stdout: host.stdout },
        importOutsideWasi: { phase: imported.phase, status: imported.status, message: imported.message },
        wasiSocketImport: { phase: wasiExtra.phase, status: wasiExtra.status, message: wasiExtra.message },
        frameReadsParent: (() => {
          try {
            return String(window.box.frame.contentWindow.document.title);
          } catch (e) {
            return e.name;
          }
        })(),
      };
    }, { limits: LIMITS });
    // Headers can't include files outside the compiler's in-memory tree.
    const hostHeader = await run('#include "/etc/passwd"\nint main() { return 0; }\n');
    report.isolation.compilerHostFile = { status: hostHeader.status, first: firstError(hostHeader.diagnostics) };
  }

  // --- Fresh compiler per run: cost and effect ---
  if (want("fresh-compiler")) {
    report.freshCompiler = await page.evaluate(async ({ limits, source }) => {
      const P = window.probe;
      const result = {};
      for (const mode of ["fresh", "sequential"]) {
        const { box, loaded } = P.startSandbox(window.files, { ...window.config, compilerLifecycle: mode });
        await loaded;
        const afterPause = [];
        for (let i = 0; i < 3; i++) {
          await new Promise((resolve) => setTimeout(resolve, 2000)); // any replacement gets ready
          const r = await P.buildAndRun(box, source, limits);
          afterPause.push({ status: r.status, timings: r.timings, wallMs: r.wallMs });
        }
        const backToBack = [];
        for (let i = 0; i < 3; i++) {
          const r = await P.buildAndRun(box, source, limits);
          backToBack.push({ status: r.status, timings: r.timings, wallMs: r.wallMs });
        }
        await new Promise((resolve) => setTimeout(resolve, 2000));
        result[mode] = { afterPause, backToBack, stats: await P.stats(box) };
        box.frame.remove();
      }
      return result;
    }, { limits: LIMITS, source: LESSONS.functions });
  }

  report.lifecycle = { ...(await page.evaluate(() => window.probe.stats(window.box))), frames: await page.evaluate(() => document.querySelectorAll("iframe").length) };
  report.peakRssMiB = null; // per-measurement peaks are reported with each section
  report.pageErrors = pageErrors;
  await browser.close();
  return report;
}

// The most recently started browser process of this kind (Linux only).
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

// --- Native (Node.js) reference timings for the same toolchain ---
async function nodeReference(pkg) {
  const r = spawnSync(process.execPath, ["--no-warnings", join(HERE, "node-reference.mjs"), join(pkg, "gen", "bundle.js"), JSON.stringify(COMPILE_ARGS), LESSONS.functions], { encoding: "utf8", timeout: 120000 });
  try {
    return JSON.parse(r.stdout.trim().split("\n").pop());
  } catch {
    return { error: (r.stderr || r.stdout).slice(-500) };
  }
}

const pkg = await ensurePackage();
const prepared = await prepare(pkg);
const { server, hits, port } = await serve(prepared.dir);
const origin = `http://127.0.0.1:${port}`;
const launchers = {
  chromium: () => chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}),
  firefox: () => firefox.launch(),
};
const gcc = spawnSync("g++", ["--version"], { encoding: "utf8" });
const reports = [];
for (const name of BROWSERS) {
  const before = hits.length;
  const report = await probeBrowser(name, launchers[name], prepared, origin);
  const during = hits.slice(before);
  const ours = (h, dir) => h.startsWith(BASE + dir);
  report.requests = { base: BASE, total: during.length, clang: during.filter((h) => ours(h, "clang/")).length, other: during.filter((h) => !ours(h, "clang/") && !ours(h, "page/") && !ours(h, "app/") && h !== BASE + "host.html") };
  reports.push(report);
}
server.close();
const result = {
  package: `${PACKAGE}@${VERSION}`,
  integrity: INTEGRITY,
  compileArgs: COMPILE_ARGS,
  limits: LIMITS,
  programMaxPages: PROGRAM_MAX_PAGES,
  compilerMemory: prepared.compilerMemory,
  sizes: prepared.sizes,
  gcc: gcc.stdout ? gcc.stdout.split("\n")[0] : null,
  node: { version: process.version, ...(await nodeReference(pkg)) },
  reports,
  date: new Date().toISOString(),
};
if (OUT) await writeFile(OUT, JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
