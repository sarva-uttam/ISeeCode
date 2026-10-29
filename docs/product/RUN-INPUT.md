# Run input: pre-supplied standard input (Stage 8C)

Status: **implemented in Stage 8C (19 October 2026) for Python and C#**,
verified in Chromium 153 and Firefox 157 on Linux. JavaScript has no input
by design and C++ doesn't run. **Since INTERACTIVE-INPUT (23 October 2026)
Python is answered while it runs** (section 7); the box below is then
optional for Python ("Provide input before running") and still the way C#
reads input.
This page started as the Stage 8A proposal; section 8 lists where the
implementation differs from it.

## 1. The interface

One **Program input** box in the Output drawer (beside the output on wide
screens, above it on narrow ones), typed before pressing Run. Since
FRONTEND-FINAL-A the drawer starts collapsed; its header then shows a
**Program input** button that opens it at the box, and "Input provided"
when the box holds text (its contents are never shown elsewhere). Under it:
"Enter input before running. When this text ends, the program reaches end
of input."

- **Plain text, passed as typed.** The program reads exactly the text in the
  box. ISeeCode never supplies a value the learner didn't type, never adds a
  final line break and never retries or fills a default.
- **End of input.** The end of the text is the end of input (EOF). An empty
  box means the program's first read is at end of input.
- **Limit: 64 KiB, measured in UTF-8 bytes** (65,536 bytes; for example
  65,536 ASCII letters, 32,768 `é` or 16,384 emoji). Over the limit the box
  says "This input is 65,537 bytes. Run accepts at most 65,536 bytes (64 KiB)
  of input, so the program won't run with it. Nothing has been cut off:
  remove some text to run.", is marked invalid (`aria-invalid`), and Run
  shows "Not run." with the same message. The text is never truncated (the
  box has no `maxlength`). Text with a lone UTF-16 surrogate (which has no
  UTF-8 form) is refused the same way instead of being silently replaced.
- **Snapshot.** Run takes the code and the input as they are when it is
  pressed. Editing either during a run affects only the next run.
- **Stale results.** After a run, changing the input marks the output "The
  program input has changed since this run" (or "The code and the program
  input have changed" when both did), as code changes already do. Changing
  it back to what the run used clears the mark.
- **What was given.** The finished result says, for example, "Program input:
  2 lines (6 bytes), with no line break at the end, given before the run. The
  output shows only what the program printed, not the input." With an empty
  box: "Program input: none. A program that reads input finds end of input
  at once."
- **Prompts and input stay separate.** Output shows only what the program
  wrote. A prompt is output (`input("Name? ")`, `Console.Write("Name? ")`);
  the input isn't echoed, so `Name? Age? Hello, Ana` is the expected output
  of a two-prompt program, not a fault.
- **Shown only where Run reads it:** Python and C# (`stdin: true` on their
  runtime records in `runtimeManifest.js`). JavaScript and C++ show no box.
- **Clear input** empties the box (and keeps focus there).

### Lifetime and privacy

The text lives only in the page while it is open (the box's value, and, for
documents not shown, R4's in-memory copy):

- not in the stored documents, saved work, Download, the address,
  preferences, logs or analytics (ISeeCode has none);
- **per document** (R4): each open document keeps its own input while the
  page is open; switching documents puts the other document's input in the
  box;
- **cleared** when the document's language changes, when its code is
  replaced and the replacement is accepted (an example or a lesson's Try
  it) and by a confirmed **Clear**; uploaded files and saved work open in
  their own document, which starts with none; **kept** across ordinary runs
  in the same language and when a replacement or Clear is cancelled;
- not restored after a reload (the box has `autocomplete="off"`, which also
  stops Firefox restoring form fields, and the app empties it at start).

It goes nowhere but the sandbox, the same path as the code (section 4).

## 2. Text representation and line breaks

| Question | Behaviour |
|---|---|
| Line breaks from the box | `\n` only. Browsers normalise a textarea's value to LF (HTML: CR LF and lone CR become LF), so typed or pasted text reaches the program with `\n` line breaks |
| Line breaks passed to a runner directly (`runner.run(source, { input })`) | Unchanged: ISeeCode doesn't convert them. Each language then applies its own rule (below) |
| Final line break | Never added. `"a\nb"` is two lines, the last without a line break |
| Blank line vs end of input | Different: `"\n"` is one empty line; `""` is end of input at once |
| Encoding | Python reads UTF-8 bytes on file descriptor 0 (`sys.stdin` decodes them as UTF-8, `sys.stdin.buffer` gives the bytes). C# reads the text as .NET characters (UTF-16) through `Console.In` |
| Byte order mark | Kept as a character (`﻿`), as natively in both (checked) |

Per language, as natively on Linux and macOS:

- **Python**: `sys.stdin` uses `newline="\n"` (CPython's POSIX default), so
  only `\n` ends a line and a `\r` before it is kept: `readline()` on
  `"a\r\n"` returns `"a\r\n"` and `input()` returns `"a\r"`. (On Windows,
  CPython translates `\r\n` to `\n`; ISeeCode follows the POSIX behaviour.)
- **C#**: `Console.ReadLine()` ends a line at `\n`, `\r\n` or a lone `\r` and
  removes it; `Console.Read()` returns every character, line breaks included
  (`"a\r\nb"` gives 97, 13, 10, 98, then -1).

## 3. Language behaviour

| | Python (Pyodide 314.0.7, CPython 3.14.2) | C# (.NET 10.0.13, Roslyn 5.9.0) |
|---|---|---|
| How the input is provided | File descriptor 0 is served from the input (`pyodide.setStdin` with a `read` callback, not a terminal). Python's own `sys.stdin`, `input()`, `sys.stdin.buffer`, `open(0)` and `os.read(0, n)` are used unchanged | `Console.SetIn` with a reader over the text (a `StringReader`, the same reading rules as a redirected `Console.In`) |
| Reading a line | `input(prompt)` writes the prompt to standard output, reads a line and removes the trailing `\n`; `sys.stdin.readline()` keeps it | `Console.ReadLine()` removes the line break |
| At end of input | `input()` raises `EOFError: EOF when reading a line`; `readline()` returns `""`; `read()` returns `""` | `ReadLine()` returns `null`; `Read()` returns -1; `In.ReadToEnd()` returns `""` |
| The rest of the input | `sys.stdin.read()`, `readlines()`, `for line in sys.stdin` | `Console.In.ReadToEnd()`, `Peek()`, `ReadLineAsync`/`ReadToEndAsync` |
| Conversion | `int("twelve")` raises `ValueError`, as written | `int.Parse("twelve")` throws `FormatException`; `int.Parse(null)` throws `ArgumentNullException` |
| Not supported | (nothing found) | `Console.ReadKey()` (`PlatformNotSupportedException`: there is no key to press); `Console.OpenStandardInput()` (`PlatformNotSupportedException`; natively it reads the bytes); `Console.IsInputRedirected` is `False` (natively `True` when input is piped) |

Each run reads the input from the start: Python and C# already start a fresh
interpreter or runtime for every run.

**Explaining failures without changing them.** The Output panel adds a hint
when Python raises `EOFError` ("The program asked for more input than the
Program input box holds…") and when a C# program throws after a read found
end of input ("The program read past the end of its input…"; the program
worker reports whether a read returned `null`, -1 or 0 characters, used only
for this wording). `Console.ReadKey()` gets its own hint. Explain's notes for
`input()` and `Console.ReadLine()` point to Program input; its note for
`Console.ReadKey()` says Run can't provide a key press.

## 4. Contract and isolation

The input travels the same authenticated path as the source; no new host
capability is exposed.

1. **Application** (`ui/js/run/programInput.js`, `app.js`): checks the text
   (string, well formed, at most 65,536 UTF-8 bytes) before Run; the runners
   check again and return `input-refused` without contacting the sandbox.
2. **Runner → sandbox frame**: `{ type: "run", runId, source, input }` on the
   private `MessagePort` (session token, run id). The frame checks the input
   itself, whatever the application checked (type, `isWellFormed`, UTF-16
   length and UTF-8 size against its own `inputBytes`), and replies
   `input-refused` without starting anything when it fails.
3. **Frame → worker**: on the worker's private port; Python's worker and the
   C# program worker accept a run only if `input` is a string. The C#
   compiler worker never receives the input.

The frame's time, memory and output limits, Stop and the per-run fresh
worker are unchanged. A program that keeps reading after end of input is an
ordinary loop, stopped by the time limit.

## 5. Native comparison

`Tests/fixtures/program-input-cases.mjs` holds 25 programs with their input,
exact standard output and ending exception. `Tests/unit/program-input-native.test.mjs`
runs each with the input piped to the native language, and
`Tests/e2e/program-input.spec.mjs` runs each with the shipped runtimes in
Chromium and Firefox; both must match the recorded result.

- **Python** (13 cases): native CPython 3.14.4 on Linux (`python3 -I`) and
  Pyodide's CPython 3.14.2: prompts, two reads, no final newline, a blank
  line then end of input, no input at all, `readline()` keeping line breaks
  and returning `""`, `read()` returning the rest, CR LF kept, Unicode
  (`len` and `upper`), `ValueError` from `int()`, iteration over
  `sys.stdin`, and the Examples menu's input program. All identical.
- **C#** (12 cases): .NET SDK 10.0.402 (runtime 10.0.13, csc with C# 14) on
  Linux and the shipped runtime: prompt, blank line vs `null`, no input
  (`null`, -1), no final newline, `Read()` codes through CR LF, `ReadToEnd()`
  twice, `ReadLine()` with LF, CR LF and CR, Unicode (`Length` counts UTF-16
  units: 11 for `héllo 😀 ok`), `ArgumentNullException` and
  `FormatException` from `int.Parse`, and the Examples menu's input program.
  All identical.
- Checked by hand, not in the fixture: `sys.stdin.buffer.read()`, `open(0)`,
  `read(1)` then `readlines()`, a leading BOM (Python and C#), and the C#
  differences listed in section 3.

Tracebacks and .NET's unhandled-exception report are not compared: Run shows
its own trimmed traceback and the exception's type, message and frames.

## 6. JavaScript and C++

JavaScript has no standard input API: `prompt()` is a browser dialog,
Node.js has `process.stdin`, and the QuickJS sandbox provides neither.
ISeeCode doesn't add a global `input()` or a fake `prompt()`; there is no box
for JavaScript, and its runner and sandbox files contain no input code (a
unit test checks this). If the owner later wants input in JavaScript lessons,
the honest options remain a clearly named ISeeCode helper or a web-page form
lesson; both are owner decisions.

C++ Run stays unavailable (on hold for the owner's distribution decisions);
if adopted, it would read the same box through WASI `fd_read` on descriptor
0 (measured in Stage 7E).

## 7. Interactive input (INTERACTIVE-INPUT)

### What the learner does (Python)

Press **Run**. When the program reads input, everything it printed so far
is on screen (the prompt included), then a labelled **Your answer** field
appears in Output under the output, with **Send** and **End input**, and
the status says "Waiting for your answer". Enter sends the line (an empty
answer is a blank line, `""` from `input()`); **End input** is end of input
(distinct from a blank line). The answer appears in the output in bold and
the link colour (not colour alone; a note after the run says so); End input
shows "(end of input)" in italics. The output stays read-only and
selectable. Stop stays available. The field takes focus only when the
learner is already working with the run (Run, the drawer or the field);
otherwise the page announces "The program is waiting for your answer in
Output." and focus stays where it was. A collapsed drawer opens for a
question, and while a run asks, the drawer takes 45% of the editor column
instead of 30%. **Provide input before running** (in the open drawer's
header) shows the Program input box; while it is open, Run gives the box's
text as before (section 1) and nothing is asked. JavaScript has no input
and C# reads only input given before running (below).

### How it works

- **Mechanism: WebAssembly JavaScript Promise Integration (JSPI)**, through
  Pyodide 314.0.7's `pyodide.ffi.run_sync`. An interactive run is entered
  with `callPromising`; `sys.stdin` is a `TextIOWrapper` (UTF-8, strict,
  `newline="\n"`, not a terminal, as CPython opens it on Linux) over a raw
  reader that, when nothing is buffered, asks for one line and suspends the
  WebAssembly stack until the answer arrives. The same execution then
  continues: nothing is replayed, the learner's source is never changed,
  and no shared memory is used. `input()`, `sys.stdin.readline()`,
  `read(n)`, `read()` and iteration all go through Python's own I/O
  layers. (`os.read(0, …)` reads the empty pre-supplied input: end of
  input.)
- **Messages** (all on the existing private ports, shapes checked):
  worker → frame `input-request {runId, requestId}` (after flushing output);
  frame → app `input-request {runId, requestId, remainingBytes}`; app →
  frame `answer {runId, requestId, text | end}`; frame → app
  `answer-accepted | answer-refused {reason}`; frame → worker `answer`.
- **The frame (trusted side) decides**: one request at a time, numbered
  1, 2, 3… (anything else is a sandbox violation); an answer is passed on
  only for the current run's open request, once (`stale` otherwise:
  duplicates, late answers after Stop, answers from a run replaced by a
  document switch), only as one line of well-formed text (`not-a-line`,
  `not-text`), and only within the run's **64 KiB budget for all answers
  together** (each answer's UTF-8 bytes plus its line break; `too-large`,
  never cut). The worker checks the run and request ids again.
- **Time.** Waiting for an answer doesn't count towards the 2-second
  execution deadline; the execution time already used does, in total
  across all questions (a program can't reset the allowance by reading
  again). A question unanswered for **10 minutes** (`inputIdleMs`) ends the
  run (status `input-timeout`: "Stopped: the program waited 10 minutes for
  an answer, so it was stopped."). Stop, the deadline and the inactivity
  limit all terminate the worker; every run still gets a fresh interpreter.
  The application's own watchdog follows the same rule.
- **Known limitation of the time rule:** while a request is open the frame
  can't verify that the untrusted worker is really idle. A program that
  deliberately forged a request from the worker's JavaScript realm could
  keep computing until the learner answers, presses Stop or the inactivity
  limit ends it; the memory and output limits still hold. (Without JSPI
  the same is true of any design that stops the clock while waiting.)
- **Without JSPI** (`WebAssembly.Suspending` and `WebAssembly.promising`;
  present in Chromium 153 and Firefox 157; not checked in Safari or older
  browsers) Python reads only input given before running: the box is shown
  as before.

### Probes (23 October 2026, Chromium 153.0.8010.12 and Firefox 157.0)

Run with the shipped files (Pyodide 314.0.7 capped binary, the vendored
loader and standard library), in an `<iframe sandbox="allow-scripts">`
(opaque origin) owning a Blob worker, as the app does; then through the
real runner, frame and worker:

| Check | Chromium | Firefox |
|---|---|---|
| `WebAssembly.Suspending`/`promising` in the sandboxed worker | present | present |
| `SharedArrayBuffer` in the sandboxed worker (this hosting) | absent | absent |
| Prompt flushed before the program waits | yes | yes |
| Answer given after execution started; same run continues | yes | yes |
| Second question | yes | yes |
| Stop while waiting; late answer refused (`stale`) | yes | yes |
| A working, fresh run after cancellation or failure | yes | yes |
| 2.5 s of waiting between answers; run reported 5 ms of execution | yes | yes |
| Endless loop after an answer stopped at 2 s | yes | yes |
| `read(1)`, `read(2)`, `readline()`, `read()`, Unicode | as CPython | as CPython |
| Recursion after an answer: `RecursionError` | yes | yes |
| Under `/ISeeCode-VI/` (test) | yes | yes |

### C#: not interactive in this checkpoint (hosting and runtime change needed)

The .NET 10 browser runtime is single-threaded, and `Console.ReadLine` is
synchronous, so a read must block the thread until the answer arrives.

- **JSPI doesn't reach it.** Every `[JSImport]` call goes through the
  runtime's JavaScript dispatch (`mono_wasm_invoke_jsimport_ST`, which looks
  up the bound function and marshals arguments in JavaScript), and a
  `[JSExport]` call enters through JavaScript too; JSPI can't suspend across
  JavaScript frames. Using it would mean changing the vendored .NET runtime
  JavaScript (a substantially different runtime build).
- **Shared memory works, but needs a hosting change.** Probed with a local
  server sending `Cross-Origin-Opener-Policy: same-origin` and
  `Cross-Origin-Embedder-Policy: require-corp`: the page is cross-origin
  isolated, and with `allow="cross-origin-isolated"` on the sandbox iframe
  (still `sandbox="allow-scripts"`, opaque origin) the frame and its worker
  get `SharedArrayBuffer` and `Atomics.wait` works, in Chromium 153 and
  Firefox 157 (Firefox didn't need the `allow` attribute; Chromium did).
  GitHub Pages can't send these headers.
- **Required change, recommended:** (1) host the site where it can send
  COOP `same-origin` and COEP `require-corp` (and serve every own file
  accordingly; there are no third-party resources); (2) add
  `allow="cross-origin-isolated"` to the C# sandbox iframe only; (3)
  rebuild the C# runner (`tools/csharp-runner/Runner.cs`, needs the pinned
  .NET 10 SDK, not available here) with a console reader whose `ReadLine`,
  `Read` and `ReadToEnd` call one synchronous `[JSImport]` that waits with
  `Atomics.wait` on a shared buffer the frame fills with the answer (same
  run/request ids, budget and time rules as Python). Python could then use
  the same shared-memory path (Pyodide's interrupt buffer and a blocking
  stdin) in browsers without JSPI. Until then C# reads only input given
  before running, unchanged.

## 8. Differences from the Stage 8A proposal

- **Line endings aren't converted.** The proposal converted `\r\n` and `\r`
  to `\n`. The box's text already has only `\n` (browser normalisation), and
  text passed to a runner directly is left as given, so each language's own
  rules apply instead of an ISeeCode rule.
- **No "last line has no line break" hint under the box**; the finished
  result says so instead ("with no line break at the end").
- **No count of lines read.** The result says how many lines were given, not
  how many were read; the end-of-input hints cover the common failure.
- **Cleared on language change** (the proposal kept the text and hid it),
  as Stage 8C asked: input typed for one program rarely suits another.
- **C# is included**, since its Run arrived in Stage 8B.

## 9. Remaining limitations

- No interactive input; no `Console.ReadKey()`; C#'s `Console.OpenStandardInput()`
  and `Console.IsInputRedirected` differ from native (section 3).
- The input isn't saved with saved work: an owner decision with a
  [LOCAL-DATA.md](LOCAL-DATA.md) and Privacy update if wanted later.
- Verified on desktop Chromium and Firefox on Linux only; WebKit, Safari and
  phones are not verified.

## 10. Inline lesson practice (R6)

The lessons' "Try it here" examples ([R6-INLINE-PRACTICE.md](R6-INLINE-PRACTICE.md))
read no input, and none is given to them: Python and C# examples run with
an empty program input (a program that reads finds end of input at once,
and the output says "Program input: none"); JavaScript has no input. There
is no input box and no interactive answering in a lesson; programs that
need input belong in the workspace (Open in workspace copies the code
there). Nothing about input is stored.

