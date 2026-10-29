# Running code (Stages 7B, 7D, 7D.1, 8B and 8C)

**JavaScript** (Stage 7B, 17 October 2026) runs with QuickJS, **Python**
(Stage 7D, 18 October 2026) with Pyodide and **C#** (Stage 8B, 18 October
2026) with Roslyn and the .NET 10 browser runtime, all on the learner's
device in a sandboxed frame with vendored runtime files. C++ stays
explain-only; the invented teaching language is not offered. The decisions
are on [EXECUTION-READINESS.md](EXECUTION-READINESS.md) (JavaScript),
[PYTHON-EXECUTION-FEASIBILITY.md](PYTHON-EXECUTION-FEASIBILITY.md) (Python)
and [CSHARP-EXECUTION-FEASIBILITY.md](CSHARP-EXECUTION-FEASIBILITY.md) (C#,
desktop). C++ in the browser has been assessed
([CPP-EXECUTION-FEASIBILITY.md](CPP-EXECUTION-FEASIBILITY.md)) and is on hold
for the owner's distribution decisions; C++ Run is not implemented. This
page describes JavaScript first; Python is in
[Running Python (Stage 7D)](#running-python-stage-7d) and C# in
[Running C# (Stage 8B)](#running-c-stage-8b), each listing where it differs.

**Engines tested (Stage 7B.1, 18 October 2026, Linux, Playwright 1.64.1):**
Chromium (Chrome for Testing 153) and Firefox 157. **WebKit was not tested**:
Playwright's WebKit build could not start on this machine without about 40
extra system libraries (GTK 4, GStreamer and others), which were not
installed. Even when it runs, Playwright's WebKit on Linux is not Safari on
macOS or iOS. **No real phones or tablets were tested.**

## What Run does

- **JavaScript and Python** (Python: see below). For C++ and C# the Run
  button still says Run is not available.
- Runs plain, synchronous JavaScript from top to bottom in **QuickJS**
  (quickjs-emscripten 0.32.0, release-sync build), not the browser's own
  engine. Results can differ from browsers in edge cases.
- Output: `console.log`, `console.info`, `console.debug` (standard output)
  and `console.error`, `console.warn` (standard error, shown in italics as
  well as colour). Shown as plain text, never as HTML.
- States: loading (first run), running, then one of succeeded, syntax error,
  runtime error, timeout, memory limit, stack limit, output limit, stopped
  by you, load failure, internal error. Errors show line and column.
- While running, Run becomes **Stop**. One run at a time.
- Each run uses a snapshot of the source. If the code changes during or
  after a run, the output stays but says "The code has changed since this
  run". Changing language, loading other code or Clear stops the run and
  clears the output.
- The Output panel names the runtime and version, and shows load time
  (first run) and run time separately.

**Not supported:** input (`prompt`), timers, promises and `async` code
(callbacks are not run; Run says so), modules (`import`/`export`), the page
(`document`, `window`), `fetch` and other browser APIs. Known missing names
get a short explanation instead of a bare `ReferenceError`.

### Console formatting

Formatting happens inside QuickJS, with built-in functions captured before
the learner's code runs; learner `toString`, `toJSON` and inspection hooks
are never called.

| Value | Printed |
|---|---|
| top-level string | as written |
| number, boolean, `null`, `undefined`, bigint, symbol | `42`, `-0`, `true`, `null`, `undefined`, `2n`, `Symbol(s)` |
| nested string | `"text"` (quoted; shortened after 10,000 characters) |
| array | `[1, 2, 3]`; more than 100 items: `… N more items` |
| object | `{ a: 1, b: "x" }`; more than 50 keys: `… N more keys` |
| deeper than 2 levels | `[Array]`, `[Object]` |
| cycle | `[Circular]` |
| function | `[Function: name]` |
| error | `Name: message` |
| `Map`, `Set`, `Date`, `RegExp` | `Map {…}`, `Set {…}`, ISO date, `/source/flags` |

Getters and proxies can still run learner code while a value is read; they
run under the same deadline and memory limits.

## Isolation design

```text
Application page (this site's origin)
  │  fetches ui/vendor/quickjs/* (same origin), checks SHA-256
  │  MessageChannel: keeps port1, transfers port2 once
  ▼
<iframe sandbox="allow-scripts" srcdoc=…>        opaque origin ("null")
  │  CSP: default-src 'none'; script-src 'nonce-…' blob: 'wasm-unsafe-eval';
  │       worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'
  │  owns the worker; watchdog terminates it
  ▼
Dedicated Worker (blob: URL, inherits the frame's CSP)
  │  vendored loader + worker code; compiles the WebAssembly it is handed
  ▼
QuickJS (WebAssembly)  ← learner source runs only here
     new runtime and context per run; only a console bridge
```

- **No `allow-same-origin`.** The frame has an opaque origin, so it can't
  read the application's DOM, `localStorage`, `sessionStorage` or IndexedDB
  (verified: `SecurityError`). The frame does not fetch the runtime; the
  application fetches it from its own origin, checks it and transfers the
  bytes, so no CORS or credential decisions are needed.
- **No network from the sandbox.** `connect-src 'none'` applies to the frame
  and, because the worker comes from a `blob:` URL, to the worker. Verified
  in Chromium: `fetch`, `importScripts` and IndexedDB fail in the worker, a
  WebSocket fails to connect, and a local listener received no connection.
- **Learner source never runs as JavaScript in the page, the frame or the
  worker's own realm.** It is passed as a string to QuickJS. Inside QuickJS,
  `fetch`, `XMLHttpRequest`, `WebSocket`, `importScripts`, `postMessage`,
  `self`, `window`, `document`, storage, `require`, `process`, timers and
  `WebAssembly` are all undefined (tested); `Function` and `eval` exist but
  only create more QuickJS code. The only host function is the console
  bridge (a stream number and a string), and it is removed from the global
  object before learner code runs.

### Messaging

- The application creates the frame with a per-session random **token**
  in its document, then posts one init message (`targetOrigin` `"*"` is the
  only option for an opaque origin) carrying the token and a transferred
  `MessagePort`.
- The frame accepts init exactly once, only if `event.source` is its parent,
  the token matches and exactly one port is transferred. After that both
  sides talk only over that dedicated port; `origin: "null"` is never used
  as proof of anything.
- Every run has a random **run id**. Both the frame and the application drop
  messages with an unknown type, the wrong run id, the wrong shape or an
  oversized payload (output chunks over 16,384 characters, total output over
  the budget, unknown statuses). Results are rebuilt from known fields only
  (`sanitizeResult`).

## Limits and what each one actually controls

| Limit | Value | Enforced by | Controls | Doesn't control |
|---|---|---|---|---|
| Execution deadline (cooperative) | 2 s | QuickJS's interrupt handler, which QuickJS calls regularly *between* operations of guest code; the program stops with "time limit" | Ordinary programs: loops, recursion, getters in printed values | It can't stop a single long native operation part-way (for example converting a huge BigInt to text); that runs on until it finishes or the watchdog terminates it |
| Frame watchdog (termination) | 3 s after the run starts (deadline + 1 s) | Sandbox frame: `worker.terminate()`, regardless of what the worker is doing | Anything the cooperative deadline can't stop | — |
| Application watchdog (termination) | 5 s (deadline + 3 s) | Application: removes the whole frame (and so its worker) | A frame that stops answering | — |
| Engine memory | 32 MiB | Fixed maximum on the engine's `WebAssembly.Memory` (512 × 64 KiB pages), passed to QuickJS. **Fails closed:** if the engine doesn't use that memory, loading fails and nothing runs | Everything the engine allocates: guest objects, strings, typed arrays, engine stack and data (each result reports the engine's memory size; tests check it stays within 32 MiB) | Not a cap on total browser memory: the tab, the worker's own JavaScript heap and compiled code use memory of their own |
| Allocator limit | 32 MiB | QuickJS `setMemoryLimit` | An earlier "out of memory" for ordinary objects | Not a real boundary: its accounting undercounts and excludes typed-array storage (probe: 32 MiB limit, about 145 MiB used; typed arrays reached 2 GiB) |
| Guest stack | 128 KiB | QuickJS `setMaxStackSize` | Runaway recursion (about 740 nested calls) | If the browser's own stack runs out first, the run is still reported as a stack limit and the worker is replaced |
| Output | 64 KiB | The guest console cuts each line to the budget + 1 character before it crosses to the worker; the worker counts UTF-8 bytes of stdout + stderr and sends at most 16,384 characters per message; the frame and application drop anything larger | Output floods, including one huge line: the program is stopped and output is cut at exactly 64 KiB; the worker never copies more than the budget from the engine | Formatting inside the engine (bounded by engine memory) |
| Loading | 20 s | Application | Downloading, checking and starting the runtime | — |
| Source | 100,000 characters | Application and frame | Oversized programs | — |

After a memory limit, an internal error or a watchdog or Stop termination,
the worker is replaced; the checked files are kept, so the next run only
re-instantiates the engine.

### Limits demonstrated per engine

The same tests (`Tests/e2e/run.spec.mjs`, `Tests/e2e/run-limits.spec.mjs`,
real vendored runtime) ran in each engine.

| Check | Chromium 153 | Firefox 157 | WebKit |
|---|---|---|---|
| Runtime loading, load failures, tampered files, load timeout, `/ISeeCode-VI/` subpath | Passed | Passed | Not run |
| Exact output of lesson programs; syntax and runtime errors | Passed | Passed | Not run |
| Stop, restart, cancel while loading, rapid Run/Stop | Passed | Passed | Not run |
| Infinite loop stopped at the 2 s cooperative deadline, page responsive | Passed | Passed | Not run |
| Frame watchdog terminates an uninterruptible native operation | Passed | Passed | Not run |
| Recursion stopped at the 128 KiB stack limit (three times in a row) | Passed | Passed | Not run |
| Four allocation patterns stop at "out of memory"; engine memory reported ≤ 32 MiB | Passed | Passed | Not run |
| 64 KiB output limit, including one huge line | Passed | Passed | Not run |
| Learner code can't reach host capabilities; sandbox policy blocks network and storage | Passed | Passed | Not run |
| Editing marks results stale; language change cancels | Passed | Passed | Not run |
| Lifecycle: mixed runs, failures and cancellations leave one frame, at most one worker, no outstanding object URLs or listeners | Passed | Passed | Not run |

The lifecycle check counts frames, workers, object URLs, port listeners and
active runs. It does not measure browser memory, and memory returning to an
exact baseline is not claimed.

### Evidence (Chromium, 17 October 2026)

- Without the fixed WebAssembly memory, `setMemoryLimit(32 MiB)` let small
  objects reach about 145 MiB and typed arrays reach the 2 GiB maximum; with
  it, every allocation pattern stops at "out of memory" within 32 MiB and
  later runs work.
- Stack: 256 KiB let Chromium's own stack overflow first; 160 KiB still did
  once the engine's code was optimised; 128 KiB failed cleanly in every run.
- A `7n ** 340000n` string conversion ran 2.6 s in one native call, past the
  2 s deadline; with a 0.5 s deadline the frame watchdog stopped a similar
  call at about 1 s (test).
- Browser tests (`Tests/e2e/run.spec.mjs`, `Tests/e2e/run-limits.spec.mjs`)
  use the real vendored runtime: lesson programs' exact output, errors,
  infinite loops, recursion, four allocation patterns, output floods,
  hostile hooks, the watchdog, cancellation while loading and running,
  restarts, editing, language changes, host-access attempts, HTML-like
  output, missing and tampered files, load timeout and a `/ISeeCode-VI/`
  subpath.

## Unsupported environments

Run needs WebAssembly, Web Workers created inside a sandboxed frame,
`MessageChannel`, `WebAssembly.Memory` with a maximum, and `crypto.subtle`
(HTTPS or localhost). If any of these is missing, or the engine doesn't use
the capped memory, loading fails closed: "Couldn't start the JavaScript
runtime…", nothing runs, and Explain and lessons keep working. Browsers not
tested (WebKit/Safari, mobile browsers, older versions) are not known to be
unsupported, only unverified.

## Security-review status

- **No independent security review** has been done of ISeeCode's runner or
  its configuration. The evidence is the author's own review and the tests
  above.
- quickjs-emscripten states that it "has not been audited".
- The design is defence in depth (engine with no host functions, opaque
  sandbox frame, network-blocking policy, watchdogs), not a guarantee.
  Nothing here is a security or compliance certification.

## Dependencies and privacy

See [ui/vendor/quickjs/README.md](../../ui/vendor/quickjs/README.md) for the
exact packages, registry integrity, file checksums, licences and the
reproduction script (`scripts/vendor-quickjs.sh`). Runtime files are served
from this site; there is no CDN, analytics, account or server. The Privacy,
Terms (both still drafts), Help and About pages describe Run.

## Stage 7B.1 review findings

- **Memory configuration now fails closed**: the worker checks that the
  engine uses the capped memory, otherwise loading fails.
- **Out-of-memory classification**: when the error itself couldn't be built
  (a bare value with the heap at its cap), the run was reported as a runtime
  error; now reported as the memory limit. A deliberate `throw undefined`
  with a normal heap stays a runtime error (tested).
- **Output limit before the bridge**: the guest console now cuts each line to
  the budget before it crosses to the worker, so the worker never copies a
  huge string into its own heap.
- **Stop straight after Run**: the cancel could arrive before the run was
  sent, so the program started anyway and the whole sandbox was torn down
  after 500 ms. A run cancelled before it is sent is no longer sent.
- **Timers**: the cancel fallback timer is cleared when a run settles.
- **Lifecycle diagnostics**: the frame reports live workers and outstanding
  object URLs over the same validated port, for tests.
- Crash classification was checked: only a browser stack overflow
  (`RangeError` about the call stack) is reported as a stack limit; other
  worker crashes are internal errors.

## Remaining limitations

- Verified in **Chromium 153 and Firefox 157 on Linux** only. WebKit,
  Safari (macOS, iOS), Android browsers and real devices are not verified;
  stack depth in particular may differ by engine and device.
- quickjs-emscripten states that it "has not been audited". The sandboxed
  frame and its policy are the second layer if the engine has a flaw.
- The 2 s deadline is cooperative. One long native operation can run past
  it until the frame watchdog terminates the worker (about 3 s after the run
  starts), or the application removes the frame (about 5 s).
- The memory cap bounds the engine, not the browser: the page, worker and
  compiled WebAssembly use memory of their own.
- QuickJS is not V8 or SpiderMonkey; formatting is ISeeCode's own, similar
  to but not identical with browser consoles.
- No input, timers, async, modules or browser APIs; no step-by-step tracing.
- Requires a secure context (HTTPS or localhost) to check the files.

---

## Running Python (Stage 7D)

Implemented 18 October 2026 on `feature/beginner-companion-v1`, following the
approved design in [PYTHON-EXECUTION-FEASIBILITY.md](PYTHON-EXECUTION-FEASIBILITY.md)
and the owner's conditions: one worker, no pre-started spare, external
time limits, 64 MiB engine memory, no packages, network or browser
integrations, a clear message for `input()`.

**Stage 7D.1 (18 October 2026):** every Python run now gets a **fresh
interpreter**. Stage 7D reused the interpreter after successful runs and
undid known changes, which let changes to already-loaded modules carry over
(reproduced: `math.pi = 3`, an environment variable and an attribute on
`json` were still there in the next run). That reset list is gone; the
worker that ran a program is always terminated, and the next run uses a new
one. See [Independent runs](#independent-runs-stage-7d1).

### What Run does for Python

- Runs synchronous Python with **Pyodide 314.0.7**, which is **CPython
  3.14.2** compiled to WebAssembly: the standard interpreter, so output
  matches CPython for the programs tested (all eight Python lesson programs,
  exactly).
- Output: `print` and anything else written to standard output, and
  standard error (tracebacks), shown as plain text; standard error in
  italics as well as colour.
- Errors: syntax errors (`SyntaxError`, `IndentationError`, with line) are
  reported without running anything; runtime errors give the exception name,
  message and line, and the standard Python traceback, limited to the
  learner's own file (`main.py`): frames from the runner never appear.
  `exit()` / `sys.exit()` with no error code is a normal finish.
- States: downloading (first run, with progress), starting, preparing (a
  fresh interpreter, before a run that would otherwise wait), running, then
  one of succeeded, syntax error, runtime error, timeout, memory limit, stack limit (`RecursionError` or the
  browser's stack), output limit, stopped by you, sandbox violation, load
  failure, internal error; and "not run" when the program input is refused.
- **Input (Stage 8C):** the program reads the Program input box as its
  standard input, typed before Run: `input()`, `sys.stdin` and file
  descriptor 0 behave as with input redirected from a file, and at end of
  input `input()` raises `EOFError` (a normal Python exception, which a
  program may catch). Nothing is invented. See [RUN-INPUT.md](RUN-INPUT.md).
- **Standard library:** the vendored `python_stdlib.zip`. Tested in Chromium
  and Firefox: `math`, `random`, `string`, `collections`, `itertools`,
  `functools`, `datetime`, `json`, `re`, `statistics`, `fractions`,
  `decimal`, `textwrap`, `time`, `heapq`, `bisect`, `dataclasses`, `enum`,
  `typing`, `copy`, `operator`. Other pure-Python modules are present but not
  checked one by one. Modules that need the network (`urllib`, `http`,
  `socket`, `ssl`), threads or processes (`threading`, `subprocess`,
  `multiprocessing`) or a terminal don't work here.
- **Not supported:** package installation (`micropip` isn't present, and the
  package lock given to Pyodide lists no packages; `pyodide_js.loadPackage`
  can't fetch anything), the network, the browser (the `js` module is an
  empty object), threads, `asyncio` event loops, interactive input.
- **Each run is independent:** it runs in a new interpreter in a new
  worker, so nothing a previous program changed (variables, module
  attributes and functions, built-ins, `sys.modules` and the import
  machinery, environment variables, the working directory, files in the
  in-memory file system, standard streams) can affect it. Nothing is reset
  or undone: the interpreter that ran a program is never used again.
- Python and JavaScript have separate runners, frames and runtimes; Run on
  one never loads the other. Source snapshot, staleness, Stop, cancellation
  on language change, Clear and loading other code behave as for JavaScript.

### Isolation design (differences from JavaScript)

```text
Application page
  │  first Python run only: fetches ui/vendor/pyodide/* (same origin),
  │  checks each file's size and SHA-256; keeps the checked bytes in memory
  │  MessageChannel + session token (as for JavaScript)
  ▼
<iframe sandbox="allow-scripts">  opaque origin; the same CSP as JavaScript:
  │  default-src 'none'; script-src 'nonce-…' blob: 'wasm-unsafe-eval';
  │  worker-src blob:; connect-src 'none'; base-uri 'none'; form-action 'none'
  │  TRUSTED SIDE: re-checks the WebAssembly memory declaration, compiles it,
  │  owns the 2 s watchdog, counts output, validates messages, and replaces
  │  the worker after every run (one worker at a time)
  ▼
Classic worker (blob:)  — prologue + bundled Pyodide loader + worker code
  │  before any Python: keeps its private MessagePort, serves only the
  │  checked standard library to Pyodide, uses the frame's compiled module,
  │  removes Worker/SharedWorker, gives Pyodide an empty `js` object and an
  │  empty package lock; blocks fetch after loading
  ▼
CPython (WebAssembly) — learner source runs here; the worker is untrusted from now on
```

- **The worker is untrusted once Python runs.** Pyodide's bridge lets Python
  code reach JavaScript objects in the worker, and with `eval` it could reach
  the worker's global object. The security boundary is therefore the frame
  and its policy, not anything inside the worker. Under the shipped policy
  (no `'unsafe-eval'`) the obvious route (`to_js([]).constructor.constructor`)
  fails with `EvalError` (tested). Removing the `js` module's contents or
  searching reachable objects is **not** relied on.
- **Deliberate-escape tests** use the same sandbox with `'unsafe-eval'` added,
  so Python certainly reaches the worker's global object, and check that the
  outer boundary holds: no parent page, no `localStorage`, IndexedDB
  `SecurityError`, `caches` unusable, synchronous XHR `NetworkError`,
  `importScripts` blocked, no `Worker` constructor, the private port not
  reachable from globals, and **no request reached the server** from
  `fetch`, XHR, WebSocket or dynamic `import()` (Chromium reports some of
  these as requests that fail with "csp" before leaving the browser; none
  got a response). A message forged on the worker's default channel, and a
  2 MB message trying to bypass the output cap, both stopped the run as a
  **sandbox violation**, replaced the worker, and the next run worked.
- **Messaging:** as for JavaScript (token, transferred port, random run id,
  shape checks, `sanitizePythonResult`). The frame also rejects, as a
  violation, any worker message with an unknown type, a wrong or missing run
  id, an output chunk over 16,384 characters or an unknown status.
- **One program per worker:** the worker ignores any second `run` message,
  and the frame terminates it as soon as its run ends, whatever the outcome.
- **Classic worker:** Chromium refuses module workers in an opaque-origin
  frame, so Pyodide's two ES modules are bundled into one classic script and
  the module factory is passed with `createPyodideModule` (documented as
  experimental by Pyodide). A one-line prologue answers Pyodide's
  classic-worker probe (`importScripts("data:…")`, which the policy blocks)
  without a blocked request.

### Python limits and what each one actually controls

| Limit | Value | Enforced by | Controls | Doesn't control |
|---|---|---|---|---|
| Execution deadline | 2 s from sending the program | Sandbox frame: `worker.terminate()`. There is no cooperative interrupt (Pyodide's needs `SharedArrayBuffer`, which needs cross-origin isolation headers GitHub Pages can't send) | Everything the program does, including loops that catch every exception | — |
| Application watchdog | 5 s (deadline + 3 s) after "started"; 33 s while waiting for a fresh worker being prepared | Application: removes the whole frame, then starts a new one | A frame that stops answering | — |
| Engine memory | 64 MiB (1024 × 64 KiB pages) | The **maximum declared inside the vendored binary**, lowered from 4 GiB when the file was prepared. The frame parses the bytes it compiles and refuses to start unless the memory is defined in the module (not imported), exported, minimum 480 and maximum 1024 pages; a binary with another maximum is refused even if its checksum were accepted (tested with 2048 and 65536 pages) | All of CPython's memory: objects, the interpreter's stack and data | Not a cap on the browser's total memory: the worker's own JavaScript heap, compiled code and the page are outside it. The size reported by the worker is diagnostic only |
| Recursion | Python's default limit, then the browser's stack | CPython (`RecursionError`); a browser stack overflow (after the program raises the limit) is caught and the worker replaced | Runaway recursion | — |
| Output | 64 KiB (UTF-8 bytes, stdout + stderr) | The worker's writer cuts at the budget and stops the program; output is batched (sent at most every 50 ms or 16,384 characters, and also while a long loop runs); the frame counts bytes itself, forwards at most the budget, and replaces the worker on output-limit; the application drops anything over budget | Floods and huge lines: cut at exactly 64 KiB, at a whole character | — |
| Download | 120 s | Application | Fetching and checking the 13.8 MB of runtime files | — |
| Start | 30 s (frame) / 33 s (application) | Frame and application | Starting the interpreter (first time and the fresh one prepared after every run) | — |
| Source | 100,000 characters | Application and frame | Oversized programs | — |

After **every** run (finished, Python error, Stop, timeout, memory or stack
failure, output-limit stop, sandbox violation or internal error), the frame
terminates the worker and at once prepares a fresh one from the bytes it
already holds; the Output panel says "Preparing a fresh Python for the next
run…" and then "A fresh Python is ready for the next run." A run started
meanwhile waits and says "Preparing a fresh Python for this run…". The
only exception is a Stop that arrives before the program reached the
worker (while the fresh worker was still being prepared): that worker has
run nothing and is kept.

### Independent runs (Stage 7D.1)

- **How it is enforced:** one interpreter per run. The frame keeps the
  compiled WebAssembly module and the checked standard library; each new
  worker instantiates the module with its own memory, file system,
  environment and Python state. There is no list of things to reset, so
  nothing depends on knowing what a program might change.
- **One worker at a time, no spare:** the used worker is terminated before
  the fresh one is created (the frame counts the most workers ever alive at
  once; tests require 1). Preparing it straight after a run is not a second
  worker; there is never one ready alongside one running.
- **Nothing is downloaded again:** the runtime files are fetched and
  checksummed once per page; tests check that no further requests for them
  are made across later runs.
- **Unchanged:** the 2 s deadline (worker termination), the application
  watchdog, the 64 MiB memory maximum, the 64 KiB output cap, Stop,
  message validation and cleanup (one frame, one worker, one port, no
  outstanding object URLs or listeners).
- **Reporting:** the driver keeps `json.dumps` from before learner code and
  tolerates a program that breaks `traceback`'s helpers, so a program that
  replaces them still gets its own result (for example a runtime error)
  rather than an internal error.

### Download, start and per-run preparation costs

Measured 18 October 2026 on Linux from the local test server (so without
real network time), three rounds per engine:

| | Bytes | gzip -9 |
|---|---|---|
| `pyodide-capped.asm.wasm` | 9,598,218 | 3,542,417 |
| `python_stdlib.zip` | 2,545,637 | 2,501,808 |
| `pyodide-runtime.js` | 1,615,343 | 289,937 |
| **Total, first Python run only** | **13,759,198 (≈ 13.8 MB)** | **≈ 6.3 MB** if the host compresses |

| Stage 7D (reused interpreter) | Chromium 153 | Firefox 157 |
|---|---|---|
| First Python run: download, check, compile, start, run | 3.0–3.7 s | 3.0–3.2 s |
| Later runs (same interpreter; **no longer how Run works**) | 9–12 ms for `print("hi")` | 8–13 ms |
| Restart after Stop (until ready) | 2.5–2.8 s | 2.1–2.4 s |
| Restart after a timeout (after the 2 s deadline) | about 2.2–2.4 s | about 2.3–2.4 s |

Stage 7D.1, fresh interpreter per run, measured by
`Tests/e2e/python-run-independence.spec.mjs` ("timing"), one runner per
engine running alone (`print("hi")`, 4 runs of each kind):

| Stage 7D.1 (fresh interpreter per run) | Chromium 153 | Firefox 157 |
|---|---|---|
| First Python run (download from the local server, check, compile, start, run) | 1.96 s | 2.47 s |
| Preparing the fresh interpreter after a run (until ready) | 1.24–1.27 s | 1.99–2.09 s |
| Run started straight after the previous one finished (waits for the fresh interpreter) | 1.26–1.30 s | 2.00–2.20 s |
| Run started once the fresh interpreter is ready | 9–10 ms | 6–11 ms |

So the new cost is the preparation time: a learner who presses Run again
within about 1.3 s (Chromium) or 2 s (Firefox) of the previous result waits
for the rest of it, shown as "Preparing a fresh Python…"; later runs start
as quickly as before. Under the full parallel test suite (4 browsers at
once) preparation took 2.2–2.6 s (Chromium) and 2.4–2.9 s (Firefox). Real devices, especially phones, have not been measured.

On a real connection the first run adds the download time (13.8 MB, or
about 6.3 MB compressed; whether GitHub Pages compresses `.wasm` has not
been verified). Nothing is downloaded on startup or for JavaScript (tested).
The checked files stay in memory for the page's lifetime, so preparing a
fresh interpreter never downloads them again.

### Python checks per engine

The same tests (`Tests/e2e/python-run.spec.mjs`,
`Tests/e2e/python-run-limits.spec.mjs`, real vendored runtime) ran in each
engine; `Tests/unit/python-runtime.test.mjs` checks the vendored files,
memory declaration, licences, limits and wording.

| Check | Chromium 153 | Firefox 157 | WebKit |
|---|---|---|---|
| All 8 Python lesson programs: exact CPython output | Passed | Passed | Not run |
| Syntax/indentation and runtime errors, tracebacks limited to `main.py`, `sys.exit()` | Passed | Passed | Not run |
| `input()` and `sys.stdin` (Stage 7D: a clear unsupported-input stop; since Stage 8C: the Program input, `EOFError` at end of input, see below) | Passed | Passed | Not run |
| Documented standard-library modules work; `requests`, `micropip`, `urllib` network fail | Passed | Passed | Not run |
| Strict policy: `js` is empty, constructor escape gives `EvalError`, no requests after loading | Passed | Passed | Not run |
| Deliberately weakened sandbox (`'unsafe-eval'`): no page, storage, IndexedDB, caches, XHR, `importScripts`, workers or port; no request reached the server; forged message and 2 MB bypass stopped as violations; next run fine | Passed | Passed | Not run |
| Infinite loop stopped at 2 s by worker termination; page responsive; fresh interpreter shown as being prepared | Passed | Passed | Not run |
| Recursion: `RecursionError`; raised limit overflowing the browser stack stopped and replaced | Passed | Passed | Not run |
| Four allocation patterns stop within 64 MiB (program's own count 32–63 MiB); next run fine | Passed | Passed | Not run |
| Frame refuses a binary with a 2048- or 65536-page maximum even when its checksum is accepted | Passed | Passed | Not run |
| Output: flood cut at exactly 65,536 bytes in < 100 messages; huge line; multi-byte characters cut whole | Passed | Passed | Not run |
| Stop while running (output printed before the loop shown), run while a fresh interpreter is prepared (after Stop and after a normal finish), rapid Run/Stop | Passed | Passed | Not run |
| Stop during download and during start; missing, altered (1 byte) and wrongly sized files; download timeout | Passed | Passed | Not run |
| Clean state between runs; editing marks output stale; language change, Clear cancel | Passed | Passed | Not run |
| Stage 7D.1 independence: after a program changes module attributes and functions, built-ins, `sys.modules`/`sys.path`/`meta_path`/`path_hooks`, recursion limit, `argv`, hooks, environment, working directory, files (home and `/tmp`) and standard streams, then ends normally, with an exception, by Stop, by timeout or by memory failure, the next run's observations and output equal a new runner's; 2 workers created for 2 runs, at most 1 alive, no new runtime requests | Passed | Passed | Not run |
| Stage 7D.1 in the interface: module, built-in and file changes don't reach the next run; "Preparing a fresh Python…" shown after a run, and before a run started straight after one | Passed | Passed | Not run |
| Lazy loading; separate JavaScript and Python frames; `/ISeeCode-VI/` subpath | Passed | Passed | Not run |
| Lifecycle: mixed runs, failures and Stops leave one frame, one worker (never more than one alive), one port, no object URLs or listeners; a new worker for every run that reached Python | Passed | Passed | Not run |

WebKit was not run for the reason given at the top of this page. Timing
assertions are sensitive to machine load: with more than 4 parallel
browsers on an 8 GB machine, Pyodide pages exhausted memory, so the test
configuration runs at most 4 workers (`PW_WORKERS` overrides it).

### Python security-review status and remaining limitations

- **No independent security review** has been done; this is the author's
  own review and the tests above. Pyodide's documentation does not claim the
  interpreter is a security boundary; ISeeCode relies on the opaque frame,
  its policy and the frame's limits.
- Verified in **Chromium 153 and Firefox 157 on Linux** only. WebKit,
  Safari, Android browsers and real devices are not verified.
- Every run is followed by preparing a fresh interpreter (about 1.2–2.1 s
  measured on this machine); a run started during that waits. There is one
  worker and no spare (owner's condition).
- The memory cap bounds the Python engine, not the browser.
- `createPyodideModule` is documented as experimental, and the classic-worker
  bundle and the output flush through the interrupt-buffer check rely on
  Pyodide 314.0.7's behaviour; both must be re-tested on every update
  (`Tests/e2e/python-run*.spec.mjs`).
- No typed input, packages, network, threads, `asyncio` or browser access;
  no step-by-step tracing.

## Running C# (Stage 8B)

Implemented 18 October 2026 on `feature/beginner-companion-v1` from the
Stage 8A assessment ([CSHARP-EXECUTION-FEASIBILITY.md](CSHARP-EXECUTION-FEASIBILITY.md)),
for desktop Chromium and Firefox (owner direction). WebKit, Safari and
phones are deferred and **not tested**.

### What Run does for C#

- **Compiles the learner's source exactly as written** with Roslyn 5.9.0
  (`LanguageVersion.CSharp14`) as a console application, against the 167
  .NET 10.0.13 reference assemblies a .NET 10 console project uses. Nothing
  is added to the source: no `using` directives (no implicit usings), no
  class, no `Main`. The compiler options are project settings, not source:
  optimised (Release), `unsafe` not allowed, nullable warnings off, all
  warning waves on (`WarningLevel 9999`), deterministic. The references are
  what the program *can* use; they import nothing.
- **Entry points** are whatever the compiler accepts: top-level statements
  (with or without `await`) and `static void/int/Task/Task<int> Main()` with
  or without `string[] args`, in any class or namespace. A compiler that
  finds none (CS5001) or several (CS0017) reports it as a compile error.
  `async` entry points are awaited directly, because the compiler's
  synthesized `<Main>` blocks on the task, which this single-threaded
  runtime refuses. `args` is an empty array.
- **Compile errors and warnings** are Roslyn's own: ID, severity, line and
  column (1-based), message; at most 50, errors first. Nothing runs unless
  the program compiled. Warnings are shown after a successful run as well.
  Hints explain common missing namespaces (for example `Console` needs
  `using System;`, `List<T>` needs `using System.Collections.Generic;`,
  `Where` needs `using System.Linq;`), a missing or duplicate entry point and
  top-level statements after types; the program is never changed for the
  learner.
- **Results**: finished (exit code 0); finished with the exit code `Main`
  returned; unhandled exception (type, message and the stack frames .NET
  reports, which have **no line numbers**; none are invented); ended by
  `Environment.Exit(n)`; ended unexpectedly; compile timeout; run timeout;
  compiler failure (for example out of memory); compiled program too large;
  output limit; stopped; sandbox violation; load failure.
- **Standard input (Stage 8C)** is the Program input box, typed before Run:
  `Console.ReadLine()`, `Console.Read()` and `Console.In` read it, and at end
  of input return `null`, -1 and "" (with an empty box, from the first read).
  Nothing is typed in for the program. `Console.ReadKey()` and
  `Console.OpenStandardInput()` throw `PlatformNotSupportedException` in the
  browser runtime. See [RUN-INPUT.md](RUN-INPUT.md).
- Standard output and standard error are shown in order, error output in
  italics, as plain text.

### Isolation design (differences from JavaScript and Python)

```text
Application page — fetches manifest.json (SHA-256 recorded in
  │  runtimeManifest.js), then every listed file, checking size and SHA-256
  │  MessageChannel + session token (as for JavaScript and Python)
  ▼
<iframe sandbox="allow-scripts">  opaque origin; the same policy
  │  (sandboxPolicy: default-src 'none'; script-src 'nonce-…' blob:
  │  'wasm-unsafe-eval'; worker-src blob:; connect-src 'none').
  │  Checks the runtime binary's declared memory, writes each worker's own
  │  maximum into its copy, owns both deadlines, counts output, validates
  │  every message by type, sequence number and size
  │
  ├── COMPILER worker — .NET runtime + Roslyn, reused. Receives learner
  │     TEXT and returns the compiled assembly's bytes and diagnostics.
  │     Replaced after a timeout, Stop, crash, failure or violation.
  │
  └── PROGRAM worker — a NEW .NET runtime for every run, prepared from the
        same verified bytes straight after the previous one ends. Receives
        one compiled program, loads it, calls its entry point, and is
        terminated afterwards whatever the outcome.
```

- **The program worker is untrusted.** Learner C# reaches the worker's
  JavaScript through .NET's interop: reflection on `JSHost` works without
  any reference, and `JSFunctionBinding` (public API) calls any global
  function. Nothing in the worker is hidden or removed to prevent that; the
  boundary is the opaque frame and its policy, and the frame's own checks.
  Measured: the worker's origin is `null`; `fetch`, `HttpClient`,
  `importScripts` and dynamic `import` reach no server; IndexedDB is a
  `SecurityError`; `eval` is blocked by the policy; `Worker` can't be
  constructed that way (and a nested worker, if one could be started, would
  end with the program's worker under the browsers' rules for workers; not
  tested); messages on the worker's default channel, an
  oversized output message, an output message for a stream that doesn't
  exist and a malformed exit report each end the run as a sandbox violation;
  64 KB of output is the most a program gets through even when it calls the
  output function directly.
- **Fresh state**: each run is a new runtime, so environment variables,
  `AppContext` data, files written to the runtime's in-memory file system,
  static fields, `Console.SetOut` and `ProcessExit` handlers don't reach the
  next run (tested).
- The compiler worker never runs learner code (no analyzers or source
  generators are given to Roslyn), but compiling is unbounded work, so it
  has its own deadline and memory maximum.
- Stop during download, compiler start, compiling, waiting for a fresh
  runtime and running; each is followed by a working run. A compiler still
  starting, or a program runtime still being prepared, when Stop is pressed
  is kept (it was given nothing).

### C# limits and what each one actually controls

| Limit | Value | What it bounds |
|---|---|---|
| Compile deadline | 20 s | The frame terminates the compiler worker; a new compiler is started. Measured: nested overloaded lambdas 18 deep hit it at about 20 s |
| Run deadline | 2 s | From handing the compiled program to its worker (loading it counts) to its result; the frame terminates the worker. `Thread.Sleep` and `Task.Delay` count |
| Compiler memory | 8192 pages = 512 MiB | WebAssembly memory maximum written into the compiler worker's copy of the runtime. Measured: a string constant doubled 26 times makes Roslyn run out of memory ("Out of memory"), reported as a compiler failure; next run fine. Not the browser's total memory for the worker |
| Program memory | 2048 pages = 128 MiB | The same for the program's runtime. A single large allocation is a catchable `OutOfMemoryException`; growing memory step by step can instead end the runtime (reported as ended unexpectedly) |
| Output | 64 KB (UTF-8), counted by the frame | Standard output and error together; the output shown stops exactly there |
| Compiled program size | 8 MB | A larger compiled assembly (for example a 10 MB string constant) is not run ("too large") |
| Source size | 100,000 characters | Checked before anything is sent |
| Messages | output chunks ≤ 16,384 characters; replies ≤ 256 KB; ≤ 50 diagnostics | Shape and size checks in the frame |
| Download / start | 300 s / 30 s | Fetching and checking the files; starting a runtime in a worker. The application's own watchdog removes the frame if it stops answering for a phase's deadline plus 3 s |

### Abnormal endings: what can and can't be told apart

Investigated with the shipped runtime (Chromium; the same behaviour in the
Firefox tests):

| Program | What the runtime does | Reported as |
|---|---|---|
| `Environment.Exit(4)` (also 0, 1, 2) | Raises `AppDomain.ProcessExit` (handlers run), then ends with "Program terminated with exit(4)" | **Ended by `Environment.Exit(4)`**: the runner sees the event first, so this is distinguished reliably in every case tried |
| Unbounded recursion | Prints "FATAL UNHANDLED EXCEPTION: System.StackOverflowException…" to its console and ends with exit code 1, without `ProcessExit` | **Ended unexpectedly**, with the runtime's own first message quoted; Run doesn't name the cause itself |
| Memory grown step by step | A runtime assertion ("`grow_ok` not met"), exit code 1 | Ended unexpectedly, quoting the runtime |
| `Environment.FailFast("boom")` | "Process terminated." then ends | Ended unexpectedly |

Stack overflow and these fatal ends can't be told apart from each other
reliably (they share exit code 1, and the console text is only the
runtime's report), so the status stays neutral and the hint says what it
can be.

### `Thread.Sleep`

`Thread.Sleep(n)` blocks for at least `n` ms in both browsers (five 150 ms
sleeps, each measured with `Stopwatch` and `DateTime.UtcNow`, in the test
suite); the wait counts towards the 2 s run deadline (`Sleep(5000)` is a
timeout). The single early return seen once in the Stage 8A probe was not
reproduced. `Task.Delay` works with `await`; threads (`new Thread`) are not
supported and say so.

### Output timing

The worker batches output: it sends at a line break or once 1,024
characters are waiting, and the rest when the program finishes or exits;
the frame passes it to the page every 25 ms or 16 KB. Without this, a
program writing one character at a time stalled the page for about a second
in Chromium and reached the 2 s deadline before the output cap in Firefox
(both measured). A program can't be interrupted to send more, so **text
written without a line break just before a program hangs or crashes may
not be shown**; Help says so.

### Download, hosting and packaging

- **Lazy**: nothing C# is requested at startup, for other languages or
  before Run is pressed (tested); the Output panel says before the first
  run that it downloads about 40 MB ("or less if the site compresses it").
- **Files**: 179 framework files and one reference bundle, unchanged from
  the build, in `ui/vendor/dotnet/` (not `_framework/`), 39,974,967 bytes
  with the manifest. About 14.7 MB with gzip (computed, not measured from a
  server). Provenance, reproduction and notices:
  [ui/vendor/dotnet/README.md](../../ui/vendor/dotnet/README.md).
- **Root and `/ISeeCode-VI/`**: both load every file from the page's own
  path (tested).
- **GitHub Pages build**: checked locally with the `github-pages` gem 232
  (Jekyll 3.10.0): `ui/vendor/dotnet/` is copied byte-for-byte, and a test
  `_framework` folder is dropped. Not deployed; the public site is
  unchanged.
- **Missing or altered files**: a 1-byte change or a 404 in a framework file,
  and a changed `manifest.json`, are refused with a clear message, and Run
  works once the file is right again (tested).

### C# costs (measured 18 October 2026, local server, no network)

| | Chromium 153 | Firefox 157 |
|---|---|---|
| First run (download from the local server, checks, compiler start, compile, run) | 2.1 s | 2.7 s |
| Download, checks and start (`loadMs`) | 0.75 s | 0.94 s |
| First compile (Roslyn warming up) | 1.2 s | 1.6 s |
| Each lesson program afterwards, Run to result | 0.22–0.25 s | 0.33–0.37 s |
| of which compiling | 16–91 ms | 27–123 ms |
| of which loading and running in the fresh runtime | 107–120 ms | 195–220 ms |

A real download of about 40 MB (or about 15 MB if compressed) comes on top
of the first run; it was not measured over a network. Browser memory was
not re-measured for the shipped integration (Stage 8A's probe: about 0.9–1.0
GiB for the Chromium process tree and 1.3–1.4 GiB for Firefox while loaded).

### C# checks per engine

All with the shipped runtime (`Tests/e2e/csharp-run.spec.mjs`,
`Tests/e2e/csharp-run-limits.spec.mjs`, 20 tests per engine), Linux,
Playwright 1.64.1.

Full-suite results and the sustainable test configuration: see
[Stage 8B.1](#stage-8b1-integrated-verification-and-resources).

| Check | Chromium 153 | Firefox 157 | WebKit |
|---|---|---|---|
| Nothing downloaded at startup or for JavaScript; download explained before it starts; each file fetched once; no second download | Passed | Passed | Not run |
| All 8 C# lesson programs print exactly the .NET SDK's recorded output; warnings shown | Passed | Passed | Not run |
| Entry points: `void`/`int`/`async Task`/`async Task<int>` `Main`, with and without `args`, any class or namespace, top-level statements and `await`, local functions | Passed | Passed | Not run |
| Source compiled as written: missing `using` is CS0103/CS0246/CS1061 with a hint, no Main is CS5001, two Mains CS0017, Main beside top-level statements CS7022 | Passed | Passed | Not run |
| Compile errors with Roslyn's ID, line and column; warnings listed separately | Passed | Passed | Not run |
| Unhandled exceptions (type, message, frames, no invented lines), caught exceptions, `Environment.Exit` reported as such, stack overflow and `FailFast` as ended unexpectedly with the runtime's message, standard error | Passed | Passed | Not run |
| Standard input at end of input with an empty Program input; `null`/-1 explained; `ReadKey` explained (Stage 8C wording) | Passed | Passed | Not run |
| `Thread.Sleep` waits (5 × 150 ms); `Sleep(5000)` is a timeout | Passed | Passed | Not run |
| Stop while running; stale output after edits; language change cancels and clears | Passed | Passed | Not run |
| Output is plain text | Passed | Passed | Not run |
| Altered or missing framework file and altered manifest refused; Run works once the file is right | Passed | Passed | Not run |
| `/ISeeCode-VI/` subpath: every runtime request under that path, none outside | Passed | Passed | Not run |
| Program limits: 2 s loop, never-ending `await`, output floods cut at exactly 64 KB, `OutOfMemoryException`, step-by-step allocation ending the runtime; each followed by a working run; page timer gaps under 1 s | Passed | Passed | Not run |
| Compiler limits: 20 s compile deadline, compiler out of memory, compiled program too large; each followed by a working run; compiler replaced only when needed | Passed | Passed | Not run |
| Stop while downloading, while the compiler starts, while compiling, while waiting for a fresh runtime and while running; each followed by a working run | Passed | Passed | Not run |
| Loading timeouts (download, runtime start), then recovery | Passed | Passed | Not run |
| Fresh state: environment, `AppContext`, files, statics, `Console.SetOut`, `ProcessExit` handlers don't carry over | Passed | Passed | Not run |
| Host-bridge attempts (reflection, `fetch`, `importScripts`, `eval`, IndexedDB, `Worker`, `import`, `HttpClient`, files); no request reached the server; forged message, oversized output, unknown stream and malformed exit report stopped as violations | Passed | Passed | Not run |
| Lifecycle: 20 mixed runs leave one frame, at most two workers, one port each, no object URLs or listeners; one compiler; dispose removes the frame | Passed | Passed | Not run |

### C# security-review status and remaining limitations

- **No independent security review**; this is the author's own review and
  the tests above. Neither Roslyn nor the .NET browser runtime is described
  by Microsoft as a security boundary; ISeeCode relies on the opaque frame,
  its policy and the frame's limits.
- Verified in **Chromium 153 and Firefox 157 on Linux** only; WebKit, Safari,
  phones and tablets are deferred and not verified.
- No interactive input, threads, network, named cultures or `Console.ReadKey`; no
  line numbers in runtime errors (the runtime reports none without debug
  symbols, and Roslyn's symbol writer can't run in this single-threaded
  runtime); no step-by-step tracing.
- Fatal runtime ends (stack overflow, memory growth, `FailFast`) are not told
  apart; output written without a line break just before a hang or crash
  may be lost.
- The memory caps bound the runtimes' WebAssembly memory, not the browser's
  total memory; the whole framework (untrimmed) is downloaded.
- Running Roslyn in the browser isn't a documented Microsoft scenario, and
  the loader text rewrite (`import.meta.url`) depends on .NET 10.0.13's
  loader; both must be re-tested on every update (`Tests/e2e/csharp-run*.spec.mjs`).
- Not deployed: compression and caching on the real Pages site are
  unmeasured.

## Stage 8B.1: integrated verification and resources

18 October 2026, with the shipped app and runtimes (not the Stage 8A probe),
Linux (WSL2), 16 CPU threads, 7.6 GiB RAM, Chromium 153 and Firefox 157.

### The full-suite timing failure (diagnosed)

Stage 8B's final run had one failure: the Python test that an endless loop
is stopped at the 2-second deadline measured 6.1 s against its 6 s ceiling
in Firefox, and the 6 tests after it in that serial file did not run.

- **Not a deadline or cancellation defect.** A timeline of the run's states
  (page-side observer, 3 rounds idle and 6 under parallel C# tests) showed
  running → timeout at 2.0–2.1 s in every round, idle or loaded.
- **Test synchronisation.** The test timed from the click, but the warm-up
  run before it leaves a fresh interpreter being prepared, so the interval
  also contained "preparing": 2.6–2.8 s idle (total about 5.0 s, about 1 s
  short of the ceiling) and 5.1–5.7 s with C# tests running alongside
  (totals 7.7–8.2 s). The test now waits for "A fresh Python is ready"
  before clicking; the 1.9–6 s bounds are unchanged and now measure the run.
- **Scheduling under contention.** The full suite then ran with 2 workers
  (348 of 349 passed) and showed a second contention effect: in Firefox,
  `new long[200_000_000]` ended at the 2 s deadline instead of with
  `OutOfMemoryException`, and that 14-run test took 1.3 minutes instead of
  about 15 s. Alone, the same sequence was correct 5 times out of 5 (the
  exception arrives within 1 ms; the run takes 0.27–0.37 s), and 15 single
  runs under load were all correct. At that moment the other worker was
  running the other C# file in a second Firefox browser (its lesson test
  took 35 s instead of about 11 s): two browsers each holding two .NET
  runtimes. The machine never had less than 1.4 GiB available, so this was
  CPU scheduling, not memory exhaustion. The run deadline is wall-clock and
  includes the fresh runtime loading the program, which is intended; a
  starved browser can therefore exceed it.

### Test configuration

- `workers: 2` overall (was 4; `PW_WORKERS` overrides).
- The 7 runtime spec files (`run`, `run-limits`, `python-run*`,
  `csharp-run*`) run in their own projects, `chromium-run` and `firefox`,
  each with `workers: 1`, so at most one runtime-heavy Chromium browser and
  one runtime-heavy Firefox browser are alive together. The other Chromium
  specs (`chromium` project) run in parallel with them. The same 349 tests
  run; none was removed or loosened (the deadline and ceilings are as
  before).
- **Full suite with this configuration (18 October 2026): 349 tests, 349
  passed, 0 failed, 0 skipped, 0 not run, in 11.1 minutes** (185
  `chromium`, 82 `chromium-run`, 82 `firefox`), including every dependent
  test of the serial files. The machine's available memory never fell below
  2.1 GiB (1.4 GiB in the earlier 2-worker run without the split). Unit
  suite: 489 passed with a .NET SDK (`DOTNET`), 481 passed and 8 skipped
  (the native C# lesson checks) without one; native suite passed.
- More parallelism is possible on a larger machine; on 8 GB it measurably
  starved the runtimes.
- **Since DESKTOP-FIREFOX-PARITY (19 October 2026)** Firefox runs the whole
  suite too, split the same way: `firefox` (application specs, in
  parallel) and `firefox-run` (the runtime specs, `workers: 1`; this
  project was called `firefox` before). Still `workers: 2` overall and at
  most one runtime-heavy browser per engine. Full suite: 610 passed (210
  `chromium`, 95 `chromium-run`, 210 `firefox`, 95 `firefox-run`), 0
  failed, 0 skipped, 0 not run, in 19.1 minutes.

### Responsiveness measurement (DESKTOP-ACCEPTANCE-REVIEW)

`Tests/e2e/csharp-run-limits.spec.mjs`, "program limits", measures the
page's longest main-thread pause (a 50 ms timer) while 14 C# programs run
(endless loop, output floods, three ways of exhausting memory, a task that
never ends, each followed by a working run), and requires it to stay under
1 s. In one full browser run (DESKTOP-ACCESSIBILITY, 19 October 2026) it
measured **2,979 ms in Firefox**; the next full run passed. That run's trace
was overwritten by later runs, so only its log remains.

What the logs and new measurements show (same machine: Linux on WSL2, 16
CPU threads, 7.6 GiB RAM, 2 GiB swap):

| Condition | Firefox longest pause | Chromium longest pause | Scenario time |
|---|---|---|---|
| The failed full run | 2,979 ms | (passed) | 30.0 s Firefox, 18.1 s Chromium (the test alone: about 14 s and 12 s) |
| The scenario alone, idle machine | 115 ms | 68 ms | 11.2 s, 10.2 s |
| The scenario alone, 24 busy processes on 16 threads | 315 ms (while the first runtime started) | 195 ms | 29.8 s, 24.4 s |

- No pause over 150 ms occurred on an idle machine. That shows the
  scenario doesn't always block the page; it does not rule out an
  application defect that appears only in conditions like the failed run's
  (for example one that depends on timing, ordering or memory). The page's
  own work during these runs is rendering at most 64 KB of output per run;
  the runtimes run in workers.
- Saturating the CPU slowed the scenario as much as the failed run (about
  2.5×) but raised the longest pause only to 315 ms. CPU contention alone
  doesn't explain 3 s.
- The full suite also holds several browsers at once, two .NET runtimes per
  C# page and, since DESKTOP-ACCESSIBILITY, axe scans in parallel; swap was in
  use afterwards. Memory pressure (paging a browser out) would fit a 3 s
  stall but was **not demonstrated**.

**Outcome:** the 2.98 s pause has not been reproduced, and its cause is
unknown. The probes above do not rule out an application defect. (Corrected
in CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW: an earlier wording said "not
reproduced as an application defect", which read as if a defect had been
ruled out.) The 1 s assertion is unchanged. The test now reports when its
longest pause ended and which program was running, so the next failure can
be attributed. An owner-run check on a real desktop is in
[DESKTOP-REVIEW-CHECKLIST.md](DESKTOP-REVIEW-CHECKLIST.md), section 5.

**If it fails again, keep the evidence** (the first failure's trace was lost
because the next Playwright run cleared `test-results/`):

1. Before running Playwright again, copy the failing test's folder under
   `test-results/` (it holds `trace.zip`; the config keeps traces on
   failure) somewhere outside the repository.
2. Save the failure message: it names the program running at the longest
   pause and when the pause ended.
3. Straight away, record memory, swap and load (`free -m`, `uptime`) and
   which other browsers or suites were running.
4. Run the one test alone in the same engine three times
   (`npx playwright test Tests/e2e/csharp-run-limits.spec.mjs --project=firefox-run -g "program limits"`)
   and record each longest pause.
5. Add the results to this section.

### Shipped C# integration: resources

Browser process tree, resident memory (Linux `ps`, summed over the
browser's processes; an **upper bound**, because shared pages are counted
once per process). The guest limits (512 MiB compiler, 128 MiB program
WebAssembly memory) bound each runtime's own heap, not this total.
Sequence through the real interface; values after each step settled for
1.5 s, with the peak since the previous step in brackets.

| Step | Chromium 153 | Firefox 157 |
|---|---|---|
| Page loaded, nothing run | 661 MiB | 875 MiB |
| JavaScript run (QuickJS frame) | 700 | 936 |
| Python cold run (Pyodide frame, 1 worker) | 837 (878) | 1,102 (1,165) |
| C# cold run: download from the local server, start, compile, run (2.4 s / 2.9 s) | 1,167 (1,198) | 1,621 (1,739) |
| 10 repeated C# runs (0.31–0.85 s each / 0.32–0.89 s) | 1,193 (1,227) | 1,547 (1,743) |
| Stop during a loop (after 1 s), then a recovery run (0.32 s / 0.35 s) | 1,293 (1,322) | 1,489 (1,685) |
| JavaScript → Python → C#, running each | 1,216 (1,294) | 1,532 (1,664) |
| JavaScript selected, Python and C# inactive, 8 s idle | 1,188 | 1,406 |
| Measurement only: C# runner disposed | 992 | 1,217 |
| Measurement only: Python runner disposed | 950 | 1,075 |

- **Workers alive** after every step: C# 2 (the compiler and the next
  program's prepared runtime; never more), Python 1, one frame per runtime;
  ports equal workers; no object URLs outstanding. The repeated runs that
  took about 0.85 s were runs that waited for the fresh runtime to finish
  preparing.
- **No growth over time:** 70 mixed C# runs (successes, timeouts, compile
  errors, exceptions, `Environment.Exit`, output floods) sampled every 7
  runs: Chromium 1,001 → 1,017 MiB, levelling off; Firefox 1,419 → about
  1,330 MiB. Still 1 compiler created, 2 workers alive.
- **Inactive runtimes stay resident by design.** After switching away from
  C#, its frame keeps the warm compiler and the next program's runtime:
  disposing them returned about 196 MiB (Chromium) and 189 MiB (Firefox);
  Python about 42 and 142 MiB. This is not a leak (it doesn't grow) and was
  not changed: releasing C# on every language change would make returning
  to C# start a compiler again (about 1–2 s). **Owner decision (recorded
  19 October 2026, DESKTOP-FIREFOX-PARITY): inactive runtimes stay loaded**
  for that faster return. The verified runtime bytes (about 40 MB) also stay
  in the page so a restart needs no download.
- Not measured: a real network download, GitHub Pages compression, phones,
  WebKit.

### C# isolation coverage (shipped runtime, both browsers)

| Area | Covered by |
|---|---|
| Learner JavaScript interop | Reflection on `JSHost` (no reference needed) reads `globalThis.origin` = `null`; direct calls through `JSFunctionBinding` |
| Page and application storage | Stage 8B.1: `document`, `parent`, `top`, `localStorage`, `sessionStorage` and `opener` don't exist in the worker; IndexedDB `SecurityError`; Cache storage absent (Chromium) or refused (Firefox) |
| Network | `fetch`, `importScripts`, dynamic `import` of a server URL and `HttpClient`: no request reached the server (checked with the browser's own request events). `navigator.sendBeacon` doesn't exist in workers |
| New code and child workers | `eval` blocked by the policy; Stage 8B.1: dynamic `import` of a `data:` URL blocked; `Worker` can't be constructed through interop; the policy allows only `blob:` workers, and the learner has no way to create blobs |
| Forged control messages | Messages on the worker's default channel, a malformed exit report: sandbox violations. The private port is held in a closure the program can't reach |
| Oversized messages and output bypass | A 20,000-character output message and an unknown stream: violations; 50 maximum-size messages sent directly: output still cut at exactly 64 KB |
| Fresh state and recovery | Environment, `AppContext`, files, statics, `Console.SetOut`, `ProcessExit` handlers; a working run after every failure, Stop and violation |
| Switching languages | Stage 8B.1: three rounds of JavaScript → Python → C#, cancelling a C# run by switching: one frame per runtime, Python ≤ 1 worker, C# ≤ 2, one compiler created |

### Packaging decision and repository size

- **Committed in the repository** (owner direction for Stage 8B), not
  fetched at build time as Stage 8A proposed: 179 framework files and the
  reference bundle in `ui/vendor/dotnet/`, plus notices and the manifest.
- **Size:** 225 files, 40.7 MB uncompressed, 16.3 MB in Git's compressed
  storage (measured locally on the Stage 8B commit). The local `.git` is now
  33 MB. GitHub reported 9,981 KB for the repository on 18 October 2026,
  which may not yet include the latest push. The largest file is 7.1 MB
  (Roslyn); none is near GitHub's 50 MB warning.
- **Every runtime update adds its files to the history permanently** (about
  16 MB compressed per .NET/Roslyn update). History was not rewritten.
  **Owner decision (recorded 19 October 2026, DESKTOP-FIREFOX-PARITY): the
  runtimes stay committed for now**; build-time fetching is not adopted.

### Differences from the Stage 8A proposal

| Stage 8A proposed | Shipped |
|---|---|
| Acquire the runtime during the Pages build | Committed (owner direction), reproducible byte-for-byte with `scripts/vendor-dotnet.mjs --check` |
| 12 reference assemblies | All 167 of a .NET 10 console project |
| Possibly add the SDK's implicit usings | None added: source compiled exactly as written, with hints |
| Program runtime started inside each run | The next program's runtime is prepared right after each run (2 workers alive) |
| Output sent per write | Batched (line break or 1 KB in the worker; 25 ms or 16 KB in the frame) |
| Exit and fatal ends not told apart | `Environment.Exit` distinguished through `ProcessExit`; fatal ends neutral |
| Debug symbols for line numbers | Not emitted (Roslyn's symbol writer blocks in this runtime; no line numbers either way) |
| — | A compiled program over 8 MB is reported "too large" and not run |

## Stage 8C: pre-supplied input

Python and C# read a **Program input** box, typed before Run, as their
standard input (19 October 2026). The interface, text rules, per-language
behaviour, contract and native comparison are specified in
[RUN-INPUT.md](RUN-INPUT.md); this section records what changed in the
runners and how it was verified.

### Runner changes

- **Python:** the worker serves file descriptor 0 from the input
  (`pyodide.setStdin({ isatty: false, read })`), so CPython's own `input()`
  and `sys.stdin` are used unchanged. The Stage 7D replacement `input()` and
  `sys.stdin`, and the `input-unsupported` status, are removed; at end of
  input `input()` raises `EOFError`, reported as an ordinary runtime error.
- **C#:** `Runner.Run(image, input)` installs a reader over the text with
  `Console.SetIn` (previously `TextReader.Null`). Only the runner assembly was
  rebuilt; `scripts/vendor-dotnet.mjs --check` reproduced every file
  byte-for-byte (manifest SHA-256 `5f8e686a…`, 39,975,991 bytes to download).
- **Contract:** `{ type: "run", runId, source, input }` on the existing
  private ports. The application, the runner and each sandbox frame check the
  input (string, well formed, at most 65,536 UTF-8 bytes); a refusal is the
  status `input-refused` and nothing runs. Time, memory and output limits,
  Stop and the fresh worker per run are unchanged.
- **JavaScript** is unchanged and has no input; **C++** still doesn't run.

### Verification

| Check | Chromium 153 | Firefox 157 | WebKit |
|---|---|---|---|
| 13 Python and 12 C# input programs print exactly what native CPython 3.14.4 and .NET 10.0.13 print, with the same ending exception (also checked natively in the unit suite) | Passed | Passed | Not run |
| Box shown for Python and C# only; JavaScript has no `input`, `prompt`, `process` or `readline` and runs as before; C++ Run unavailable | Passed | Passed | Not run |
| Prompts in the output, input not echoed, "Program input: …" summary; conversion errors are the program's own; input kept across runs | Passed | Passed | Not run |
| Input edited during a run affects only the next run; stale marks for input, code and both; changing it back clears the mark | Passed | Passed | Not run |
| Cleared on language change, accepted example and confirmed Clear; kept when the replacement or Clear is cancelled; Clear input | Passed | Passed | Not run |
| 65,536 bytes accepted (ASCII, `é`, emoji); 65,537 refused with a message and "Not run.", nothing cut off | Passed | Passed | Not run |
| Oversized input refused by the runner before sending, and by each sandbox frame itself (runner limit raised in the test); broken and non-text input refused; next run fine, no violations | Passed | Passed | Not run |
| Not in localStorage, sessionStorage, the address or Download; no request carries it; reload restores the draft but not the input | Passed | Passed | Not run |
| Reading after end of input forever is a timeout; Stop during a run; every later run reads its input from the start (Python and C#) | Passed | Passed | Not run |
| Empty input: Python `EOFError` explained and catchable; C# `null`/-1 and the end-of-input hint; `Console.ReadKey` explained | Passed | Passed | Not run |

**Full suite** (documented configuration: 2 workers, runtime specs one file
at a time per engine): **369 tests, 369 passed, 0 failed, 0 skipped, 0 not
run**, in 12.0 minutes (185 `chromium`, 92 `chromium-run`, 92 `firefox`;
`Tests/e2e/program-input.spec.mjs` adds 10 per engine). Lowest available
memory during the run: 2.9 GiB. Unit suite: 519 passed with a .NET 10 SDK;
without one, 499 passed and 20 skipped (the native C# lesson and input
checks). Native suite passed.

Two earlier full runs are recorded for completeness. The first had 262 tests
that couldn't start Chromium (the test command lost `CHROMIUM_PATH`; Firefox's
92 passed). The second had 2 failures in `data.spec.mjs` and
`sources.spec.mjs`: `getByRole("button", { name: "Clear" })` also matched
the new **Clear input** button. Those lookups now use `exact: true`; the
buttons' accessible names are distinct.

Separately, during development the existing C# `Thread.Sleep` test failed
once in Firefox: its `Stopwatch` measured 150 ms, but the `DateTime.UtcNow`
difference fell just under the 149 ms the test requires (probably Firefox's
reduced timer precision for the clock `DateTime` reads; not investigated
further). It passed in the full run and 5 of 5 repeats.
The test is unchanged; it is recorded as a known timing sensitivity, not a
defect in `Thread.Sleep`.

R1 (frontend only, no runtime changes): the same assertion failed in Firefox
in both full suite runs (`DateTime.UtcNow` difference under 149 ms, the
`Stopwatch` at 150 ms) and passed 3 of 3 when run alone. It now fails more
often under a full parallel run than when first recorded; the test is still
unchanged and the cause (the clock `DateTime` reads in Firefox) is still
not investigated.

## R6: inline lesson practice and one program at a time

Lessons can now run their examples in place ("Try it here",
[R6-INLINE-PRACTICE.md](R6-INLINE-PRACTICE.md)). Nothing about the runners,
sandboxes, limits, message validation or compilation changed: examples run
on the same single JavaScript, Python and C# runners as the workspace,
through `ui/js/run/runCoordinator.js`, which gives every run an owner and
a run number and allows **one learner program at a time** across the
workspace and every example. A competing run is started only after the
learner agrees, and only once the other run has been cancelled through its
runner and has settled; callbacks of a run that is no longer active are
dropped. A cancelled run's output says why it stopped (Stop, another
program, leaving the example, Reset, Open in workspace). Examples are run
with an empty program input (Python, C#) or none (JavaScript); no wrapper
or `using` is added to learner code.

## R7: timing-sensitive failures in the full suite

**C# intermittent stall (investigated, cause not found).** In Firefox, `string s = "x"; while (true) s += s;` normally ends with OutOfMemoryException in 260–330 ms (8 single runs; 36 runs replaying the test's exact sequence, after a failed 1.6 GB allocation, all 262–325 ms). The limits test failed 1 time in 8 when run alone and once in R7's second full run, each time with a timeout at the 2 s run deadline: a stall of more than 1.7 s inside the run phase. Not reproduced outside the test, so its cause is not established; it is consistent with the scheduling stalls diagnosed in Stage 8B.1 (a starved browser exceeding a wall-clock deadline) but also occurred alone once. No runtime code changed in R6 or R7. In R7's third run the same test failed instead on its responsiveness check (1114 ms against 1000 ms), and the C# first-run test's deadline (which includes runtime start) expired in Chromium; both passed 3/3 alone. R6 added a runtime spec (lesson practice, with Python and C# runs) to the runtime projects, which increases runtime-heavy work overlapping across the two engines; the full suite grew from 36.8 to 39–45 minutes.

Also in R7's runs: the C# first run's deadline (which includes starting the
runtime) expired once in Chromium under load (3/3 alone), and interactive
Python's answer-order test failed once in Firefox under load (3/3 alone).
These limits and deadlines are unchanged; whether to give the tests more
headroom, or to run fewer runtime-heavy browsers at once, is an open
decision.

**Closed by TEST-RELIABILITY (29–30 Oct 2026):** see
[TEST-RELIABILITY.md](TEST-RELIABILITY.md).

- **No application defect:** at the documented concurrency the C#
  program finishes 5–8 times inside its deadline, and the page pauses at
  most a seventh of its limit.
- **Most likely cause:** sudden stalls from memory pressure, most likely
  Windows trimming the WSL VM's memory, which Linux can't see.
- **Configuration unchanged:** one worker passed no more tests and took
  46% longer.
- **Limits unchanged:** the C# responsiveness check now counts only the
  part of a pause the page could have caused (`Tests/e2e/stalls.mjs`),
  and Home's flick test no longer judges input that wasn't a flick.
