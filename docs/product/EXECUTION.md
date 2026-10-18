# Running code (Stages 7B, 7D and 7D.1)

**JavaScript** (Stage 7B, 17 October 2026) runs with QuickJS and **Python**
(Stage 7D, 18 October 2026) runs with Pyodide, both on the learner's device
in a sandboxed frame containing a dedicated worker, with vendored runtime
files. C++ and C# stay explain-only; the invented teaching language is not
offered. The decisions are on [EXECUTION-READINESS.md](EXECUTION-READINESS.md)
(JavaScript) and [PYTHON-EXECUTION-FEASIBILITY.md](PYTHON-EXECUTION-FEASIBILITY.md)
(Python, approved with conditions). C++ in the browser has been assessed
(Stages 7E and 7F, [CPP-EXECUTION-FEASIBILITY.md](CPP-EXECUTION-FEASIBILITY.md):
feasible only with conditions; on hold until the owner's real-device review
and decisions); C++ Run is not implemented. This page describes JavaScript first;
Python is in [Running Python (Stage 7D)](#running-python-stage-7d), which
lists where it differs.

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
  one of succeeded, syntax error, runtime error, input not
  supported, timeout, memory limit, stack limit (`RecursionError` or the
  browser's stack), output limit, stopped by you, sandbox violation, load
  failure, internal error.
- **`input()` is not supported yet.** The prompt is printed, then the program
  stops with "this program asks for typed input (input()), which Run can't
  provide yet"; it never receives an invented or empty value. Reading
  `sys.stdin` does the same. The stop can't be caught by `except Exception`.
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
  empty object), threads, `asyncio` event loops, typed input.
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
| `input()` and `sys.stdin`: clear unsupported-input stop, no OSError, not catchable as `Exception` | Passed | Passed | Not run |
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
