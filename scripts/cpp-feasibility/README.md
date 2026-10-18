# C++ (Clang/LLD in WebAssembly) feasibility probe — Stage 7E

A reproduction harness for [docs/product/CPP-EXECUTION-FEASIBILITY.md](../../docs/product/CPP-EXECUTION-FEASIBILITY.md).
**Not production code and not part of the app.** It contains no toolchain:
YoWASP Clang is downloaded at run time into a temporary folder.

Prerequisites: Node.js (24 used), `npm install` in the repository (for
Playwright 1.64.1), Playwright's Chromium headless shell and Firefox, `npm`
and `tar` on the path, and optionally `g++` for the native comparison
(without it those comparisons report "no GCC"). Process memory sampling
uses `ps` and works on Linux only. About 230 MB of temporary disk, plus
about 100 MB for each additional `--compiler-cap-pages` value.

```bash
# from the repository root
export CHROMIUM_PATH=~/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
node scripts/cpp-feasibility/run.mjs --out /tmp/cpp-report.json
# options: --browsers chromium,firefox   --compiler-cap-pages 8192 (64 KiB pages)
#          --base /ISeeCode-VI/          --only lessons,input,errors,stress,
#            compile-stress,template-depth,load-cancel,independence,isolation,fresh-compiler
```

A full run takes about 10 minutes for both browsers.

What it does:

1. `npm pack @yowasp/clang@22.0.0-git20542-10` into
   `$TMPDIR/iseecode-yowasp-clang-22.0.0-git20542-10/`, checked against the
   registry's sha512 integrity (pinned in `run.mjs`), and unpacked.
2. Prepares two files: the compiler core with its WebAssembly memory maximum
   lowered (`--compiler-cap-pages`, default 8192 = 512 MiB) using the app's
   `ui/js/run/wasmMemory.js`, and the ES-module bundle rewritten as a classic
   worker script (Chromium refuses module workers in an opaque-origin
   frame). SHA-256 and gzip/Brotli sizes of every file go into the report.
3. Serves the probe page, the prepared files and two read-only app modules
   on `127.0.0.1` (random port), under `--base` if given (everything outside
   it gets 404), logging every request.
4. In each browser the page checks the files' SHA-256 and hands them to an
   `<iframe sandbox="allow-scripts">` with the app's sandbox policy. The
   frame runs Clang in a compiler worker and each compiled program in a new
   program worker with a minimal WASI (standard streams only), each phase
   with its own deadline, memory maximum and output cap.
5. Runs the probes: C++ lesson programs and other beginner programs compared
   with `g++ -std=c++17 -O1`, input and EOF, compile/link errors, runtime
   failures, program limits, compiler limits (template depth, `constexpr`,
   nesting, macro expansion, compile deadline), Stop while loading, compiling
   and running, independence between runs, isolation, fresh-compiler costs
   and lifecycle counts. A Node.js reference compiles the same program
   outside a browser.

Every stress case is bounded: 20 s compile deadline (1 s in the deadline
probe), 2 s run deadline, the compiler memory cap, 64 MiB program memory,
64 KiB output and 16 KiB diagnostics.

Files: `run.mjs` (driver), `page/host.js` (application side),
`page/sandbox.js` (frame and worker code), `node-reference.mjs` (Node.js
timings). The JSON report contains local process measurements; keep it out
of the repository.
