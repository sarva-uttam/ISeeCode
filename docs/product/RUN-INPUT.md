# Run input: pre-supplied standard input (Stage 8C)

Status: **implemented in Stage 8C (19 October 2026) for Python and C#**,
verified in Chromium 153 and Firefox 157 on Linux. JavaScript has no input
by design, C++ doesn't run, and there is no interactive input (section 7).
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

## 7. Interactive input (deferred)

Typing while the program waits is a different feature and stays deferred.
A worker can only pause a synchronous read with `SharedArrayBuffer` and
`Atomics.wait`, which need cross-origin isolation headers (COOP/COEP) that
GitHub Pages can't set; the alternatives (for example re-entering an
interpreter asynchronously) were not demonstrated for any runtime.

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
