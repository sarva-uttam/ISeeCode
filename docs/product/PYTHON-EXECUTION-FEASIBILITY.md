# Python execution feasibility (Stage 7C)

Assessment of 18 October 2026 on `feature/beginner-companion-v1` at
`f7abd66`. **Status: approved with conditions by the owner and implemented in
Stage 7D** (see [EXECUTION.md](EXECUTION.md#running-python-stage-7d)). This
document is kept as the assessment that was approved; where Stage 7D
differs, EXECUTION.md says so:

- the 64 MiB memory maximum is written into the vendored binary when it is
  prepared (`scripts/vendor-pyodide.mjs`), not rewritten in the browser; the
  frame re-checks it before compiling and refuses anything else;
- there is one Python worker and no pre-started spare (owner's condition);
  since Stage 7D.1 every run gets a fresh interpreter (Stage 7D reused it
  after successful runs with a partial state reset, which let module
  changes carry over);
- the package lock given to Pyodide lists no packages;
- output is batched, and sent while a program runs through Pyodide's
  interrupt-buffer check, which never interrupts.

## 1. Recommendation

**Go, with conditions.** Python can meet ISeeCode's execution contract in the
browser, on static hosting, without sending learner source anywhere and
without access to the application's data, using **Pyodide 314.0.7** in the
same kind of opaque-origin sandboxed frame and dedicated worker as
JavaScript. Every required boundary was demonstrated in Chromium 153 and
Firefox 157 with real runtime probes.

The approach differs from JavaScript's in ways that are conditions of the
"go":

1. **Memory is capped only by rewriting the WebAssembly binary's memory
   maximum** at load time (the official binary declares a 4 GiB maximum
   inside the module and doesn't accept an external memory). Without the
   rewrite there is no memory boundary (control: 268.7 MiB allocated).
2. **Time is bounded only by terminating the worker.** There is no
   cooperative interrupt on this hosting (Pyodide's interrupt needs
   `SharedArrayBuffer`, which needs cross-origin isolation headers that
   GitHub Pages can't send). Every Stop or timeout costs a 2–3 s restart.
3. **Python can reach the worker's JavaScript realm** through Pyodide's
   bridge, so the worker is untrusted once a program runs. The protection
   is the frame (opaque origin, network-blocking policy, private port,
   forged-message detection, watchdog), not anything inside the worker.
4. **The download is large**: about 13.9 MB raw, about 6.4 MB if the host
   compresses (the standard library zip is already compressed), and a
   2–3 s start after download.
5. It relies on `createPyodideModule`, which Pyodide documents as
   **experimental**, and on a classic-script bundle (Chromium refuses module
   workers in an opaque-origin frame). Both must be pinned and re-tested on
   every Pyodide update.

If the owner doesn't accept a modified (memory-capped) runtime, or the
download size for pupils, the honest alternative is to keep Python
explain-only (section 9).

## 2. Runtime, version and licences

| Item | Value |
|---|---|
| Package | `pyodide@314.0.7` from the npm registry, integrity `sha512-0YvXxEhfEdpLfb/XkM2BFAeMROq0iMUX2bzzH9pOttyMcWkwq+HbE5uyuGD82LN7y2q+SNvi/6V5JEsOlD2R1A==` (checked) |
| Python | CPython 3.14 compiled to WebAssembly (Pyodide's numbering: 314 = Python 3.14) |
| Licences | Pyodide: MPL-2.0 (`package.json`). The binary and standard library contain CPython (PSF License) and bundled libraries; **the npm package ships no licence notice files**, so Stage 7D must collect the notices from Pyodide's source release before vendoring. |
| Files used | `pyodide.asm.wasm` (9,598,218 B), `python_stdlib.zip` (2,545,637 B), `pyodide-lock.json` (119,077 B), and `pyodide.mjs` + `pyodide.asm.mjs` bundled into one classic script (1,615,343 B) |
| SHA-256 (probe) | `pyodide.asm.wasm` `cc36e3cab04fdfc9a63ff13eb52eae2b911bf46c025cc7b281f394bd3de1d5e6`; `python_stdlib.zip` `fa1957e5777068fc4f7437f96d860ae2fbe9c19732ba06c84e004ec16dd7dd7a` |

## 3. Architecture probed

```text
Application page  — fetches the files from its own origin, checks them
  │  MessageChannel + session token (as for JavaScript)
  ▼
<iframe sandbox="allow-scripts">  opaque origin; CSP: default-src 'none';
  │  script-src 'nonce-…' blob: 'wasm-unsafe-eval'; worker-src blob:;
  │  connect-src 'none'   (no 'unsafe-eval')
  │  trusted: rewrites the memory maximum, compiles the module once,
  │  owns the watchdog, counts output, detects forged messages
  ▼
Classic worker (blob:)  — bundled Pyodide loader + worker code
  │  before any Python: captures its private MessagePort and postMessage,
  │  installs a fetch shim serving only the verified standard library,
  │  wraps instantiateStreaming to use the frame's compiled module,
  │  deletes Worker and SharedWorker, loads Pyodide
  │  (jsglobals = an empty frozen object; stdin refuses input)
  ▼
CPython (WebAssembly) — learner source runs here; untrusted thereafter
```

How it differs from JavaScript:

- **Classic worker plus bundle.** Pyodide's loader requires a module
  worker, but Chromium refuses module workers in an opaque-origin frame
  (probe: "error" with no message; Firefox allows them). Bundling the two ES
  modules into a classic script and passing the factory via the documented
  `createPyodideModule` option works in both. Pyodide's classic-worker
  check (`importScripts("data:…")`) fails under the policy, so it proceeds.
- **No eval needed.** Pyodide started and ran everything under a policy
  without `'unsafe-eval'`.
- **The worker is untrusted.** Python reaches JavaScript through
  `pyodide.ffi` proxies, so worker-side code can be bypassed or tampered
  with. The frame enforces the output cap and deadline itself, accepts
  results only on the private port, and treats any message on the worker's
  default channel as misuse (stops the run, replaces the worker).

## 4. Host-bridge exposure (Python as an adversary)

Two settings: the **strict** policy (proposed), and an **assume-escape**
variant with `'unsafe-eval'` allowed, so Python certainly reaches the
worker's global object. The second measures what an escape would expose; it
is not a proposed configuration.

| Attempt from Python | Strict policy | Assume escape — Chromium | Assume escape — Firefox |
|---|---|---|---|
| `import js` | the empty object given as `jsglobals` | same | same |
| Reach the worker global via `to_js([]).constructor.constructor(…)` | **Blocked**: `EvalError` (no `unsafe-eval`) | Reached (`DedicatedWorkerGlobalScope`) | Reached |
| Bounded search for a path to the global without eval (4,000 objects from `pyodide_js`, `js`, proxies) | **None found** (both engines). A bounded search is evidence, not proof | — | — |
| Parent DOM | — | not present | not present |
| `localStorage`, `caches` | — | not present | `caches` throws |
| IndexedDB | — | `SecurityError` | `SecurityError` |
| `navigator.storage`, origin-private files, `persist()` | — | not present | present, but `getDirectory()` → `SecurityError`, `persist()` fails |
| Synchronous XHR | — | `NetworkError` | `NetworkError` |
| `fetch`, WebSocket, dynamic `import()` of a URL | — | **0 requests reached the server** | **0 requests reached the server** |
| `importScripts` of a URL | — | `NetworkError` | `NetworkError` |
| Create a worker | — | blocked (constructor removed) | blocked (constructor removed) |
| Find the private `MessagePort` | — | not reachable from globals | not reachable from globals |
| Forge a "succeeded" result on the default channel | — | **detected**: run stopped as misuse, worker replaced, next run fine | same |
| Bypass the output cap with a 2 MB `postMessage` | — | **detected** the same way; the application never received it | same |
| `pyodide_js.loadPackage`, `pyodide.http` | present, but need the network: nothing can be fetched | | |

Removing `Worker` and `SharedWorker` is a mitigation (an escaped program
can't start workers outside the memory cap), not a boundary.

## 5. Resource limits demonstrated

128 MiB cap unless noted; the same results with a 64 MiB cap in Chromium.

| Probe | Chromium 153 | Firefox 157 | Bounded by |
|---|---|---|---|
| `while True: pass` | stopped at 2.0 s; next run OK | stopped at 2.0 s; next run OK | frame watchdog: worker terminated |
| Stop after 300 ms | cancelled at 301 ms; next run OK | cancelled at 301 ms; next run OK | worker terminated |
| Recursion, default limit | `RecursionError` (26 ms) | `RecursionError` (32 ms) | Python's recursion limit |
| Recursion limit raised to 10⁶ | browser stack overflow → stack limit; worker replaced; next run OK | `InternalError: too much recursion` → stack limit; worker replaced; next run OK | browser stack; any non-Python exception replaces the worker |
| 1 MiB `bytearray`s | `MemoryError`, engine memory 124.6 MiB | same | rewritten WebAssembly maximum |
| Many small lists | fatal at the cap ("lost sys.stderr"); worker replaced; next run OK | same | rewritten maximum |
| Catch `MemoryError` and retry | stopped by the watchdog | same | watchdog |
| Uncapped control (original binary), bounded 200 MiB loop | **allocated 200 MiB; memory 268.7 MiB** | same | nothing: shows the rewrite is required |
| `print` flood | cut at exactly 64 KiB (65,536 B) | same | worker writer, then frame cap |
| One 10 MB line | stopped; only the capped part leaves the worker (the string itself is in the capped engine memory) | same | worker writer |
| Loading timeout | abandoned after 100 ms (test value) | same | application timer |
| Lifecycle after 7 worker replacements | 1 worker alive, 0 object URLs outstanding, 1 frame | same | frame bookkeeping |

**What is bounded:** the engine's WebAssembly memory (rewritten maximum),
run time (watchdog termination), output (worker writer and frame cap),
loading (timer). **What is not bounded:** the browser's total memory (the
worker's own JavaScript heap and compiled code are outside the cap),
Python's interpreter state between successful runs in the same worker
(see 7), and anything the browser itself does. A Python-level check such as
`resource` limits is not a boundary and was not relied on.

Memory cap choice: Pyodide's binary declares a 30 MiB minimum. At 64 MiB
every lesson program ran and memory failures stopped at 62.4 MiB; at 128 MiB
the same, at 124.6 MiB. **Proposed: 64 MiB.**

## 6. Download, startup and restart costs

| | Bytes | gzip -9 |
|---|---|---|
| `pyodide.asm.wasm` | 9,598,218 | 3,593,065 |
| `python_stdlib.zip` | 2,545,637 | 2,503,763 |
| classic bundle (loader + module) | 1,615,343 | 289,820 |
| `pyodide-lock.json` | 119,077 | 25,492 |
| **Total** | **≈ 13.9 MB** | **≈ 6.4 MB** |

Whether the host compresses `.wasm` is host-dependent (not verified for
GitHub Pages). Timings below are on a local server, so they exclude network
time; real first loads add download time.

| | Chromium 153 | Firefox 157 |
|---|---|---|
| Cold: page fetch to first ready (files from server) | 2.3 s (fetch 0.1 s, compile 15 ms, interpreter start 2.1 s) | 3.1 s (compile 134 ms, start 2.6 s) |
| Warm: second sandbox, HTTP cache | 1.8 s | 2.9 s |
| Run in a ready worker | 0 ms wait; lesson programs 1–3 ms | same |
| **Restart after Stop, timeout or failure** | **2.1–2.7 s** | **2.2–2.9 s** |

## 7. Privacy

- Source never leaves the device; no server, CDN or account is involved.
  Runtime files would be vendored and served from this site.
- The sandbox has no network (0 requests in every escape attempt) and no
  access to the application's storage.
- Interpreter state (imported modules, `sys` settings) persists between
  successful runs in the same worker. Each run gets fresh globals, but for a
  clean slate Stage 7D should replace the worker after every run and keep a
  pre-started spare, so the next run normally doesn't wait.

## 8. Proposed first supported slice

- Synchronous scripts: expressions, variables, conditions, loops,
  functions, `print`, errors with tracebacks. **All eight Python lesson
  programs produce exactly CPython's output** in both engines.
- Standard-library imports from the vendored `python_stdlib.zip` that don't
  need the network or threads (for example `math`, `random`, `string`).
  The first slice should test and list the modules it claims.
- **No `input()`**: it currently raises `OSError: [Errno 29] I/O error`
  (from the refusing stdin). Stage 7D must turn that into a clear "input()
  isn't supported in Run yet", never an empty value.
- **Excluded:** package installation (`loadPackage`, `micropip`), network
  (`pyodide.http`), JavaScript and browser integrations (`js`), threads,
  `asyncio` event loops.

## 9. If not approved: alternatives without remote execution

- Keep Python explain-only (today's state), possibly with a clearer note.
- Wait for a Pyodide release that accepts an external capped memory, or
  host somewhere that can send cross-origin isolation headers (graceful
  interrupts, smaller restart cost). Both are owner decisions.
- A much smaller interpreter (MicroPython compiled to WebAssembly) would
  download less but isn't CPython and would need its own evaluation.

## 10. Implementation acceptance criteria (Stage 7D)

1. Vendored Pyodide 314.0.7 files with registry integrity, SHA-256,
   reproduction script, and the complete licence notices (Pyodide MPL-2.0,
   CPython PSF and bundled libraries).
2. The memory maximum is rewritten in the frame from verified bytes; loading
   fails closed if the rewrite or the cap can't be applied; results report
   engine memory ≤ the cap (64 MiB).
3. Strict policy without `'unsafe-eval'`; classic worker; `Worker`/`SharedWorker`
   removed; private port; any default-channel message stops the run.
4. 2 s watchdog termination, Stop, a bounded loading timeout, and restart
   after every failure, with a pre-started spare worker.
5. Output capped at 64 KiB in the worker and enforced again in the frame.
6. Exact output for all Python lesson programs; syntax and runtime errors
   with line numbers; a clear message for `input()` and for unavailable
   modules.
7. Browser tests with the real runtime in Chromium and Firefox covering every
   probe in sections 4 and 5, stale results and language switching,
   lifecycle counts, and `/ISeeCode-VI/` subpath loading.
8. Privacy, Help, About and Terms (drafts) updated; download size stated.
9. WebKit/Safari and real devices recorded as unverified unless tested.

## 11. Proposed Stage 7D prompt

> Implement Stage 7D only: Python Run with Pyodide 314.0.7, following
> docs/product/PYTHON-EXECUTION-FEASIBILITY.md sections 3, 5, 8 and 10.
> Vendor the runtime with provenance and complete licence notices; reuse
> the JavaScript runner's sandbox, messaging and output view; rewrite the
> WebAssembly memory maximum to 64 MiB in the frame and fail closed; use a
> classic worker with the bundled loader; treat the worker as untrusted;
> terminate on timeout, Stop and failure, with a pre-started spare worker;
> refuse `input()` with a clear message; exclude packages and network. Test
> with the real runtime in Chromium and Firefox, report WebKit as untested
> if it can't run, and stop for review. Do not change JavaScript execution.

## 12. Sources (accessed 17–18 October 2026)

- Pyodide, [JavaScript API](https://pyodide.org/en/stable/usage/api/js-api.html)
  (version 314.0.7): `loadPyodide` options including `createPyodideModule`
  (experimental), `jsglobals`, `lockFileContents`, `stdLibURL`, `stdin`;
  `setInterruptBuffer` requires a `SharedArrayBuffer`.
- Pyodide, [Using Pyodide in a web worker](https://pyodide.org/en/stable/usage/webworker.html)
  (module workers required), [Interrupting execution](https://pyodide.org/en/stable/usage/keyboard-interrupts.html),
  [Redirecting standard streams](https://pyodide.org/en/stable/usage/streams.html).
- npm registry metadata for `pyodide@314.0.7` (version, licence, integrity).
- MDN, [Using Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers)
  (workers can still use `fetch` and IndexedDB; `terminate()`).
- GitHub community discussion [#13309](https://github.com/orgs/community/discussions/13309)
  (no COOP/COEP headers on GitHub Pages).

## 13. Probes and how to reproduce

`scripts/python-feasibility/` (no vendored runtime; it downloads and checks
Pyodide into a temporary folder):

```bash
CHROMIUM_PATH=… node scripts/python-feasibility/run.mjs --browsers chromium,firefox --cap-pages 2048
```

Run on 18 October 2026: Chromium 153.0.8010.12 and Firefox 157.0
(Playwright 1.64.1, Linux), 128 MiB cap in both and 64 MiB in Chromium.
**WebKit not tested** (its Playwright build needs system libraries that
were not installed). Playwright WebKit would not be proof of Safari or iOS
behaviour in any case; no real devices were tested. There has been no
independent security review.

Probe findings that changed the design along the way: module workers are
refused in an opaque-origin frame in Chromium (→ classic bundle); the
worker's script URL can't be revoked before a module worker starts; and
Firefox reports a browser stack overflow as `InternalError: too much
recursion`, which first left a broken interpreter in place (→ any
non-Python exception now replaces the worker).
