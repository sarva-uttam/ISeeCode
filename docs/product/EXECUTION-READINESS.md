# Execution readiness and recommendation (Stage 7A)

Assessment of 17 October 2026 on `feature/beginner-companion-v1` at `172714a`.
**Status: decided.** The owner approved JavaScript via QuickJS in a sandboxed
frame and worker, with vendored files; Python deferred; C++ and C#
explain-only; the teaching language not offered. Implemented in Stage 7B:
see [EXECUTION.md](EXECUTION.md). The assessment below is kept as written on
17 October 2026, except that probe B's open memory question was resolved in
Stage 7B (QuickJS's own memory limit is unreliable; a fixed WebAssembly memory
maximum is the boundary).

An earlier, untracked draft (`docs/architecture/ADR-0001-execution.md`,
16 October 2026) proposed browser runtimes for Python and JavaScript. It was
never reviewed or committed and is left untouched. This document re-checks its
claims against current sources and local probes, and narrows its proposal to a
single first slice.

## 1. Summary

- **Explanations, lessons and local data are built and tested** (Chromium).
  **Real execution does not exist for any language**, and the interface says so.
- The only interpreter in the repository runs a **small invented teaching
  language**, not C++, Python, JavaScript or C#. Its native source is repaired
  and tested; **its checked-in browser build is stale and defective** (probe
  below) and is not loaded.
- **Recommended first slice (Stage 7B): JavaScript, run in the browser with
  QuickJS (quickjs-emscripten, MIT) inside a disposable Web Worker**, with no
  host functions except a `console.log` bridge, an in-engine deadline, memory
  and stack limits, and worker termination as a backstop. No source leaves the
  device. Python (Pyodide) follows once the isolation pattern is proven;
  C++ and C# need an owner decision between large browser toolchains and a
  self-hosted server.

## 2. Current status

### 2.1 Product functionality

Status is judged from tests and the stage records in
[IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md); "ticked" refers to
[ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md), whose boxes are only ticked
when the whole requirement was verified.

| Area | Implemented and verified | Partially verified | Not implemented | Deferred |
|---|---|---|---|---|
| Languages and catalogues | LANG-01–06 implemented with browser tests (not yet ticked) | LANG-07: coverage limits labelled; per-concept coverage tables exist for all four languages, not a full audit | — | — |
| Explanations | EXP-01–06 (ticked) | EXP-07 (covered constructs only), EXP-08 (representative programs, not every catalogue string) | — | Whole-program summaries |
| Lessons | Variables, structure, conditions, loops, functions in four languages (Stages 6A–6E); TERM-01–04 (ticked) | TERM-05 (tests exist, not ticked), TERM-06/07/08 (keyboard, pointer, layout and linear reading in Chromium only), TERM-09 (contrast computed in unit tests; focus not audited) | Parts-of-code, assignment and program-structure lessons are still starter content | Quizzes, progress |
| Navigation, persistence, editor | UX-01, 02, 03, 05, 06, 07 implemented with tests (not ticked); local data (Stage 3) | UX-04 (focus handled for menus; confirmations use `window.confirm`) | Full backup/import of saved work | — |
| Execution | RUN-01 (Run honestly unavailable, per language), RUN-04 (learner text rendered literally; no program output exists yet) | RUN-02/05/06/07/09 hold for the **native teaching interpreter only** (`npm run test:native`) | Real execution in all four languages; RUN-03 (no output to assert); RUN-08 (shipped WASM has no provenance and is stale) | RUN-10 (no deployment) |
| Brand | Logo in header (`c3fc9ae`) | — | Favicon (empty `assets/logo.svg`) | — |
| Kid Mode | — | — | — | Planning only |

### 2.2 Browser and platform verification

| Check | Status |
|---|---|
| Chromium on Linux (Playwright, desktop and 320–390 px, both themes, enlarged text) | Verified: 184 browser tests, 457 unit tests (1 skipped), native suite passing |
| Firefox, Safari, real mobile devices, real browser zoom | Not verified |
| Real touch devices, screen readers | Not verified |
| C# example compilation | **Not verified** (no C# compiler installed); reported as an explicit skip |
| C++ examples | `g++ 15.2 -std=c++17 -pedantic-errors -fsyntax-only` |
| Python, JavaScript examples | Python `ast.parse` (3.14.4), `node --check` (24.20.0) |
| Deployment (GitHub Pages) | Not verified |

## 3. Audit of existing execution code

| Component | What it is | Works? | Notes |
|---|---|---|---|
| `src/` (≈2,500 lines C++20) | Lexer, parser, evaluator and trace writer for the **ISeeCode teaching language** (`docs/language-spec/`) | Native build and suite pass (`scripts/test-native.sh`, 17 Oct 2026) | Not C++ and must not be presented as C++. Limits: 200,000 steps, call depth 200, 64 KB output; failures reported as `ok=false` with phase and line; input via `run_source_with_input`. Single-threaded and synchronous: cancellation is only by these limits. |
| `src/wasm/` | Embind bindings (`run_source_to_trace`, `run_source_with_input`) | Compiles natively in tests | No browser build of current source exists; Emscripten is not installed here. |
| `legacy/teaching-runtime-wasm/vi_wasm.{js,wasm}` | Checked-in browser build of the teaching interpreter | **Stale and defective** (probe A) | Built web-only (aborts in a Worker, so it cannot be cancelled by terminating a worker); no `run_source_with_input`; reports a parse error and a runtime error as `ok: true`; wrong parameter scope; logical operators print nothing; an infinite loop never returns. sha256 `a8f7d881…a420aa4`. Not loaded by the app. |
| `ui/js/app.js` Run button, `ui/js/catalogues/index.js` | `capabilities.run` is `null` for all four languages; Run shows "Run is not available" and no output | Correct and tested | The capability registry is the right switch point for a future runtime. |
| `bridge/server.js` | Express server that writes learner source to a fixed temp file and spawns `build/Debug/vi.exe` | **Obsolete; unsafe** | Windows-only path, fixed shared temp files, open CORS, no timeout or limits, teaching language only. Do not deploy. |
| `tracer/run_tracer.js` | Node `vm` tracer for `test_program.js` | **Obsolete; unsafe** | Node's `vm` is not a security boundary; hard-coded file. |
| `scripts/build-wasm.sh`, `scripts/verify-wasm.mjs` (untracked) | Rebuild and verify the teaching-runtime WASM | Not run (no Emscripten) | Owner of these files not confirmed; left untracked. |

*Stage 7B cleanup:* `bridge/`, `tracer/` and `legacy/teaching-runtime-wasm/`
were removed after checks showed nothing in the application, tests or build
used them. The interpreter's native source, tests and `CMakeLists.txt` remain.

## 4. Local feasibility probes (17 October 2026)

All probes were disposable, ran outside the repository (session scratch
directory) and are not committed.

**A. Legacy teaching WASM in headless Chrome for Testing 153.** In a Web Worker it
aborts: "worker environment detected but not enabled at build time". On a
throwaway page's main thread: `let x = ;` → `ok: true`; `print(1); print(y);` →
`ok: true`, output `1`, no error; the parameter-scope program prints `10 15`
(current source: `15 1`); `true && false` prints nothing; `while (true) {}`
gave no result within 5 s and the page was abandoned. Conclusion: the shipped
artifact must not be used; any teaching-language runtime would need a fresh,
worker-enabled, verified build.

**B. QuickJS (quickjs-emscripten 0.32.0, release-sync variant, Node 24).**
Installed into the scratch directory with `--ignore-scripts`. The release-sync
WASM file is 503 KB (uncompressed). Engine start 7 ms. Results:
- Lesson programs (`while` loop, function without `return`) produced the
  expected lines through a `console.log` bridge.
- Host access: `typeof fetch, require, process, document, localStorage` were all
  `undefined` inside the engine.
- Errors: `ReferenceError: 'c' is not defined at learner.js:2:9`;
  `SyntaxError … at learner.js:1:9`.
- `while (true) {}` stopped with `InternalError: interrupted` after the 1,000 ms
  deadline.
- Output flooding was capped by the bridge.
- Deep recursion with `setMaxStackSize(512 KB)` **crashed the host**
  (`RangeError: Maximum call stack size exceeded` outside the engine); with
  256 KB, 128 KB or 64 KB it raised a catchable `InternalError: stack overflow`.
- The 16 MB memory limit was **not demonstrated**: the allocation tests ended at
  the deadline or a string-length limit first.
- The bridge printed `console.log(undefined)` as an empty line: value formatting
  belongs to ISeeCode and needs its own tests.

**C. Pyodide 314.0.7 (jsDelivr CDN) in a module Web Worker, headless
Chromium.** About 6.2 MB transferred per cold load (`pyodide.asm.wasm` 3.44 MB,
`python_stdlib.zip` 2.51 MB, plus small files); first readiness ≈ 8 s in this
environment, ≈ 1.8 s of which was initialisation; restart from cache ≈ 1.3 s.
Results: the `while` lesson printed `1 2 3 Done`; `input()` read pre-supplied
lines through `setStdin` (the prompt text is printed without the typed value);
`NameError` traceback with a caret; `while True: pass` was ended only by
terminating the worker. **`import js` gave learner Python a proxy to the
worker's `fetch` and `indexedDB`**: a worker alone does not isolate Python from
the network or from storage of the worker's origin.

## 5. Options compared (sources accessed 17 October 2026)

| | Python: Pyodide | JavaScript: QuickJS | C++: Clang via Wasmer | C#: .NET WASM + Roslyn | Server: self-hosted Piston | Server: Judge0 CE |
|---|---|---|---|---|---|---|
| Language/version | CPython 3.14 (Pyodide 314.0.7) | QuickJS ES2023-level engine (not V8) | Clang (Wasmer JS SDK, latest 0.19.1) | .NET 10 WebAssembly; Roslyn in the browser only in community samples | Real g++, CPython, Node.js, C# | Real toolchains, 90+ languages |
| Compile vs execute | Interpreted | Interpreted | Compile, link, then run WASI binary | Compile with Roslyn, then run on the .NET WASM runtime | Server compiles and runs | Server compiles and runs |
| Download/startup | ≈6.2 MB cold (probe C), ≈2–8 s | ≈0.5 MB WASM (probe B), milliseconds | Clang package ≈100 MB uncompressed at launch (Oct 2024); reduction not confirmed | Runtime + compiler + reference assemblies; tens of MB (not measured) | None for the learner | None for the learner |
| Offline | Yes once self-hosted and cached | Yes once self-hosted | Possible, very large cache | Possible, large cache | No | No |
| Browser/mobile | Modern browsers; heavy for school networks and phones | Modern browsers; light | Chrome, Safari, Firefox per Wasmer; heavy | Modern browsers; heavy; templates still experimental | Any (network) | Any (network) |
| Input/output | `setStdin`/`setStdout`; input must be supplied before the run (synchronous) | Only what the host exposes (`console.log`); no standard input | WASI stdin/stdout | Console redirection (not verified) | stdin string, stdout/stderr | stdin, stdout/stderr |
| Limits | Wall clock only via worker termination; graceful interrupt needs `SharedArrayBuffer` (cross-origin isolation) | In-engine deadline, memory and stack limits (stack must be ≤ 256 KB: probe B) | Wall clock via worker termination | Wall clock via worker termination | Isolate: time, processes, files, output (1,024 chars default); memory unlimited by default | Isolate limits; configurable |
| Cancellation/recovery | Terminate worker, reload runtime (≈1.3 s cached) | Deadline inside engine, worker termination as backstop | Terminate worker | Terminate worker | SIGKILL, temp space cleaned | Kill and clean |
| Isolation | Worker is **not** enough: `import js` reaches `fetch` and `indexedDB` (probe C). Needs an opaque-origin sandboxed iframe plus a network-blocking CSP | No host APIs by default (probe B); worker as a second layer. Not security-audited (README) | WASI sandbox in a worker; not evaluated | Not evaluated | Namespaces, chroot, cgroups; quick-start runs the container `--privileged` | Same approach; sandbox-escape CVEs published (CVE-2024-28185, CVE-2024-28189) |
| Privacy | Source stays on device | Source stays on device | Source stays on device | Source stays on device | **Source sent to a server** | **Source sent to a server** |
| Hosting, licence, cost | Static files; MPL-2.0 | Static files; MIT | Static files; Wasmer SDK licence to review | Static files; MIT (.NET) | Server, patching, monitoring; MIT. Public API closed since 15 Feb 2026 | Server; GPL-3.0 |
| Educational tracing later | `sys.settrace` inside Pyodide is plausible (not designed) | Needs source instrumentation (not designed) | Not available from a compiler | Not available | Not available | Not available |

Points the comparison relies on:

- **A Web Worker is not a security boundary.** Workers can still use `fetch`,
  WebSockets and IndexedDB (MDN). It keeps the page responsive and can be
  terminated; isolation must come from the engine (QuickJS exposes nothing by
  default) or from an opaque-origin sandbox around the worker.
- **Running arbitrary JavaScript with Node.js or `new Function`/`eval` in the
  page is not sandboxing.** Neither is Node's `vm` module (`tracer/`).
- **An async wrapper cannot interrupt synchronous code.** Only an in-engine
  interrupt (QuickJS deadline, Pyodide interrupt buffer) or terminating the
  worker stops a busy loop.
- **GitHub Pages cannot send custom COOP/COEP headers** (community discussion
  #13309; Wasmer's documentation). Pyodide's graceful interrupt therefore needs
  other hosting, or a service-worker workaround; termination works without it.
- **No runtime here provides step-by-step educational tracing.** Tracing
  remains separate design work.

## 6. A common run contract

A language-independent interface between the interface and any runtime. The
explanation pipeline stays separate: run results never change catalogue
explanations, and explanations never claim run results.

```text
RunRequest
  runId            unique per request
  revision         editor revision the source snapshot came from
  languageId       "javascript" | "python" | "cpp" | "csharp"
  runtime          { id, version }               e.g. quickjs-emscripten 0.32.0
  source           exact text snapshot (never re-read from the editor later)
  input            lines supplied before the run (empty if unsupported)
  limits           { wallMs, memoryBytes, stackBytes, outputBytes, outputLines }

RunEvent (streamed, each tagged with runId)
  state            "loading" | "compiling" | "running" | "stopping"
  stdout / stderr  text chunks (plain text; rendered literally)

RunResult (exactly one per runId)
  status           "succeeded" | "failed" | "stopped" | "timeout" | "limit" | "unavailable" | "internal-error"
  failure          { category: "syntax" | "compile" | "runtime" | "limit" | "cancelled" | "host",
                     message, location?: { line, column } }
  exitCode         when the language has one
  stdout, stderr   final text, with truncated: boolean
  durationMs
```

Rules:

1. **One run at a time.** Starting a new run, editing the source, changing
   language or pressing Stop cancels the current one. A result is shown only if
   its `runId` is the latest and its `revision` matches the editor; otherwise it
   is discarded, so stale results never overwrite newer ones.
2. **Every run has a hard wall-clock limit enforced outside the runtime**
   (terminate the worker), even when the runtime has its own deadline.
3. **Output is capped** (bytes and lines) and marked as truncated.
4. **Cleanup always happens:** dispose engine handles, terminate or reset the
   worker on stop, timeout, limit or crash, and revoke object URLs.
5. **Output is text only:** inserted with `textContent`, never as HTML.
6. **Honest states:** "Loading Python… (one-time download)", "Stopped by you",
   "Stopped after 2 seconds", and a clear note on what the runtime is (for
   example, "QuickJS, not your browser's JavaScript engine").

## 7. Recommendation: first implementation checkpoint (Stage 7B)

**Run JavaScript programs in the browser with QuickJS.**

### Why JavaScript first

The evidence from the probes and sources, not convenience alone:

- **Isolation is provable at the engine level.** QuickJS has no host APIs
  unless ISeeCode adds them (probe B), while Pyodide gives learner code the
  worker's `fetch` and IndexedDB (probe C) and needs an extra sandbox first.
- **Bounded without special hosting.** An in-engine deadline, memory and stack
  limits work on GitHub Pages; Pyodide's graceful interrupt needs
  cross-origin-isolation headers that GitHub Pages cannot send.
- **Small.** About 0.5 MB of WebAssembly, against about 6.2 MB for Pyodide:
  practical on school networks and phones.
- **Matches the lessons.** The JavaScript lessons' Try it programs use only
  `console.log`, so no input design is needed for the first slice.
- **No server, no source transmission, no paid infrastructure.**

Risks: QuickJS is not V8 (small behaviour differences), quickjs-emscripten is
pre-1.0 and "has not been audited". Mitigations: pin and vendor exact
versions with checksums, keep the worker as a second layer, and label the
runtime honestly.

### Proposed runtime

- `quickjs-emscripten-core` 0.32.0 and `@jitl/quickjs-wasmfile-release-sync`
  0.32.0 (both MIT), **vendored into the repository** (self-hosted, not a
  third-party CDN), with recorded versions, licences and SHA-256 checksums.
- Loaded lazily on the first Run, inside a **dedicated module Web Worker**
  created per run (or reused, then terminated on stop, timeout or crash).
- Host surface: `console.log` (and `console.error` to stderr) only, with
  ISeeCode's own value formatting (`undefined`, numbers, strings, arrays,
  plain objects), tested.
- Limits (starting values, to be confirmed by tests): deadline 2,000 ms
  in-engine; outer hard kill at 3,000 ms; memory 32 MB; stack 256 KB (probe B:
  512 KB crashed the host); output 64 KB or 1,000 lines.
- Wired through the existing capability registry
  (`capabilities.run` for `javascript` only) and the run contract above. The
  Output panel shows stdout, stderr, the status and the runtime name.

### Supported in the first slice

Synchronous beginner programs: variables, operators, conditions, loops,
functions, arrays and objects, strings, `console.log`. Syntax and runtime
errors with line and column. Stop button. Exact output in the Output panel.

### Explicitly not supported

Standard input; timers (`setTimeout`), promises and `async`/`await` (pending
jobs are not run); modules and `import`; DOM, `fetch`, storage and other
browser APIs; tracing or step-by-step execution; Python, C++ and C# runs; the
teaching-language interpreter.

### Privacy and policy changes

- Privacy page: Run executes code **on the learner's device**; nothing is sent
  to a server; the runtime files are downloaded from ISeeCode's own site.
- Help/About: what Run does and doesn't do for JavaScript; Explain and Run are
  separate; output is from QuickJS, not the browser's JavaScript engine.
- Terms (draft): no change expected. Legal review is still outstanding.

### Acceptance tests (Stage 7B)

1. Lesson Try it programs (variables, conditions, loops, functions) produce
   exactly the expected lines in the Output panel.
2. `console.log(undefined, null, [1, 2], { a: 1 }, "<b>x</b>")` prints the
   expected text; HTML appears literally.
3. Syntax and runtime errors show category, message and line.
4. `while (true) {}` ends within the deadline with a "stopped after …"
   status; the interface stays responsive during the run (a timed click
   succeeds); Stop ends a run at once.
5. Deep recursion produces a stack-limit error, not a crash; a memory-growth
   program ends with a memory-limit or deadline status; output floods are
   truncated.
6. Learner code cannot reach `fetch`, `localStorage`, `indexedDB`, `document`,
   `window` or `postMessage` (each reported `undefined` or blocked), and no
   network request is made during a run (observed in the browser).
7. Editing the source or switching language during a run discards the old
   result; a second Run cancels the first.
8. Python, C++ and C# still show "Run is not available".
9. The vendored files' checksums match the recorded values; the app works
   offline after the first load.
10. Desktop and phone layouts, both themes, no console errors; existing suites
    still pass.

### Owner decisions needed

1. **Approve JavaScript via QuickJS as the first runtime**, or choose
   Python first (accepting the extra sandbox work and download size).
2. **Defence in depth:** also run the worker inside an opaque-origin
   sandboxed iframe with a network-blocking content security policy? The
   probes show QuickJS alone exposes nothing; the iframe protects against an
   engine flaw. Recommended, at a small cost in complexity (whether the
   sandboxed frame can load the vendored WASM on GitHub Pages must be verified).
3. **Vendoring third-party code** (about 1.3 MB of MIT-licensed files) into the
   repository, with a licence notice.
4. **Limits:** accept the starting values above, or set others.
5. **Python next:** Pyodide in an opaque-origin sandbox, with GitHub Pages'
   hard-cancel only (no graceful interrupt), or move hosting to a provider
   that can send COOP/COEP headers.
6. **C++ and C#:** explain-only for now, large in-browser toolchains, or a
   self-hosted server (which means pupils' code leaves the device and needs a
   privacy policy, retention terms and operations budget).
7. **The teaching-language interpreter:** retire it, or keep it as a clearly
   named separate practice language (it would need a fresh verified
   worker-enabled build).
8. **Obsolete code:** remove `bridge/` and `tracer/` (unsafe, unused), and the
   stale `legacy/teaching-runtime-wasm/` artifact.

## 8. Sources (accessed 17 October 2026)

- Pyodide: [Using Pyodide in a web worker](https://pyodide.org/en/stable/usage/webworker.html) (module workers required; docs 314.0.7),
  [Interrupting execution](https://pyodide.org/en/stable/usage/keyboard-interrupts.html) (worker and `SharedArrayBuffer` required),
  [Redirecting standard streams](https://pyodide.org/en/stable/usage/streams.html) (`setStdin`; browser default calls `prompt()`);
  npm `pyodide` 314.0.7, MPL-2.0.
- [quickjs-emscripten README](https://github.com/justjake/quickjs-emscripten) (no host functionality by default; interrupt, memory and stack limits; "has not been audited"); npm `quickjs-emscripten` 0.32.0, MIT.
- MDN, [Using Web Workers](https://developer.mozilla.org/en-US/docs/Web/API/Web_Workers_API/Using_web_workers) (workers can use `fetch`, WebSockets and IndexedDB; `terminate()` kills the thread immediately).
- GitHub community discussion [#13309](https://github.com/orgs/community/discussions/13309) (COOP/COEP on GitHub Pages requested, not available) and Wasmer, [COOP/COEP headers](https://docs.wasmer.io/javascript-sdk/how-to/coop-coep-headers) (GitHub Pages workaround via a service worker).
- Wasmer, [Running Clang in the browser](https://wasmer.io/posts/clang-in-browser) (October 2024; package size); npm `@wasmer/sdk` 0.19.1.
- Microsoft Learn, [WebAssembly Browser App with JS interop](https://learn.microsoft.com/en-us/aspnet/core/client-side/dotnet-interop/wasm-browser-app) (updated 13 Oct 2026; `wasm-tools`; templates experimental).
- [Piston](https://github.com/engineer-man/piston) (MIT; Isolate; default limits; public API closed since 15 Feb 2026).
- [Judge0](https://github.com/judge0/judge0) (GPL-3.0; linked sandbox-escape write-ups for CVE-2024-28185 and CVE-2024-28189).
