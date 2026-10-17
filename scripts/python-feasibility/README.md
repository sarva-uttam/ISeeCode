# Python (Pyodide) feasibility probe — Stage 7C

A reproduction harness for [docs/product/PYTHON-EXECUTION-FEASIBILITY.md](../../docs/product/PYTHON-EXECUTION-FEASIBILITY.md).
**Not production code and not part of the app.** It contains no runtime:
Pyodide is downloaded at run time into a temporary folder.

```bash
# from the repository root, after npm install
CHROMIUM_PATH=/path/to/chrome node scripts/python-feasibility/run.mjs \
  --browsers chromium,firefox --cap-pages 1024 --out /tmp/pyodide-report.json
```

What it does:

1. `npm pack pyodide@314.0.7` into `$TMPDIR/iseecode-pyodide-314.0.7/`,
   checked against the registry's sha512 integrity, then bundles
   `pyodide.mjs` + `pyodide.asm.mjs` into one classic script with a pinned
   esbuild (Chromium refuses module workers in an opaque-origin frame).
2. Serves the probe page and those files on `127.0.0.1` (random port) and
   logs every request, so blocked network attempts can be proved by zero hits.
3. In each browser, the page fetches the files from its own origin and hands
   them to an `<iframe sandbox="allow-scripts">` with the same content
   security policy as the JavaScript runner (`connect-src 'none'`, no
   `unsafe-eval`). The frame rewrites the WebAssembly memory maximum
   (`--cap-pages`, 64 KiB pages; default 2048 = 128 MiB), compiles it, and
   starts a classic worker that loads Pyodide with a fetch shim serving only
   the verified files.
4. Runs the probes: lesson programs compared with CPython, errors, escape
   attempts from Python (with the strict policy, and again with
   `unsafe-eval` allowed to *assume* an escape), forged control messages,
   time, cancellation, recursion, memory (capped and uncapped control),
   output, loading timeout and lifecycle counts.

Every stress case is bounded: 2 s watchdog (30–90 s only for the bounded
object search), the memory cap, and a 200 MiB bounded loop for the uncapped
control. Files used: `run.mjs` (driver), `page/host.js` (application side),
`page/sandbox.js` (frame and worker code).
