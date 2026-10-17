# Running JavaScript (Stage 7B)

Implemented 17 October 2026 on `feature/beginner-companion-v1`, following the
owner's decisions on [EXECUTION-READINESS.md](EXECUTION-READINESS.md):
JavaScript first, QuickJS compiled to WebAssembly, browser-local execution,
a sandboxed frame containing a dedicated worker, vendored runtime files.
Python stays deferred; C++ and C# stay explain-only; the invented teaching
language is not offered. Python feasibility was assessed in Stage 7C
(not enabled): see [PYTHON-EXECUTION-FEASIBILITY.md](PYTHON-EXECUTION-FEASIBILITY.md).

**Engines tested (Stage 7B.1, 18 October 2026, Linux, Playwright 1.64.1):**
Chromium (Chrome for Testing 153) and Firefox 157. **WebKit was not tested**:
Playwright's WebKit build could not start on this machine without about 40
extra system libraries (GTK 4, GStreamer and others), which were not
installed. Even when it runs, Playwright's WebKit on Linux is not Safari on
macOS or iOS. **No real phones or tablets were tested.**

## What Run does

- **JavaScript only.** For C++, Python and C# the Run button still says Run
  is not available.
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
