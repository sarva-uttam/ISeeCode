# Run input: pre-supplied standard input (proposal, Stage 8A)

Status: **proposal for the owner's decision; not implemented.** Today Python
stops with a clear message when a program reads input, JavaScript has no
input, and C++ and C# don't run. Nothing in this document changes the
runners.

## 1. The interface

One optional **Input** box for the program, typed before pressing Run:

- **Plain text only.** What the learner types is what the program reads.
  Nothing is invented: ISeeCode never supplies a value the learner didn't
  type, never retries with a different value and never fills a default.
- **Explicit end of input.** The end of the text is the end of input (EOF).
  An empty box means the program sees end of input at its first read. A
  short note under the box says so: "Your program reads this text, line by
  line. After the last line, it gets end of input."
- **Line endings.** `\r\n` and `\r` are turned into `\n`. A final newline
  is not added; the box shows a hint when the last line has none, because
  some reads treat the last line differently (section 2).
- **Labelled as typed in advance.** Output shows only what the program
  printed, so prompts and answers don't interleave as on a terminal (for
  example `Name? Age? Ana is 12`). The Output panel says "Input was given
  before the run" and how many lines the program read, so a learner can see
  unread or missing input. Showing each consumed line next to its prompt is
  a later improvement, possible because the runner owns the reader.
- **Stale results.** Changing the input after a run marks the output "input
  changed", as code changes already do.
- **Shown only where it applies.** Python, C++ and C# show the box once
  their Run supports it. JavaScript doesn't (section 3).

## 2. Language-specific behaviour (each runner keeps its language's rules)

| Language | How the program reads | At end of input | Evidence |
|---|---|---|---|
| Python (Pyodide, CPython 3.14) | `input(prompt)` writes the prompt to standard output, reads one line from `sys.stdin` and removes its newline; `sys.stdin.read()`/`readline()` and iteration as usual | `input()` raises `EOFError` ("EOF when reading a line"); `readline()` returns `""` | CPython's documented behaviour (*upstream*). The current runner replaces `input` with a clear "not supported" stop; supplying input means giving Pyodide a `sys.stdin` over the text and restoring the real `input`. **Not yet probed in Pyodide** |
| C++ (Clang/WASI, if adopted) | `std::cin >>`, `std::getline`, `scanf` read WASI `fd_read` on descriptor 0 from the buffer | the stream's `eof`/`fail` state; `getline` returns false; `>>` at end of input fails and leaves the variable unchanged (on text that isn't a number it stores 0, since C++11) | *Measured* in Stage 7E: `"Ana 12\n"`, no input at all, and a `getline` loop all match GCC |
| C# (Roslyn/.NET, if adopted) | `Console.ReadLine`, `Console.Read`, `Console.In.ReadToEnd` read a `TextReader` over the text | `ReadLine` returns `null`; `ReadToEnd` returns `""` | *Measured* in Stage 8A: identical to the native SDK ([CSHARP-EXECUTION-FEASIBILITY.md](CSHARP-EXECUTION-FEASIBILITY.md#8-input)). `Console.ReadKey` is unsupported in the browser runtime and stays an explained limit |
| JavaScript (QuickJS) | — | — | See section 3 |

Parsing stays the program's job. `int(input())` with "twelve", `int.Parse`
with "twelve" and `cin >> age` with "twelve" behave exactly as in the
language (exception or failed stream); ISeeCode explains the result, it
doesn't repair the input.

## 3. JavaScript

JavaScript has no standard input API. `prompt()` is a browser dialog,
Node.js has `process.stdin`, and the QuickJS sandbox provides neither.
ISeeCode won't add a global `input()` or a fake `prompt()` and present it as
JavaScript. Run for JavaScript keeps saying that it has no input, and the
Input box is hidden for JavaScript. If the owner later wants input for
JavaScript lessons, the honest options are a clearly named ISeeCode helper
(taught as such, not as part of the language) or teaching input through a
web page form in a separate lesson. Both are owner decisions; neither is
proposed here.

## 4. Limits and cancellation

- **Size:** at most 64 KiB of input (the same as the output cap), checked
  before Run with a clear message, and again by the sandbox frame, which
  refuses a larger message. No separate line limit.
- **Cancellation:** unchanged. Input is a buffer, so a read never waits for
  the learner; time, memory and output limits and Stop work as they do now.
  A program that loops reading after end of input is ended by the time
  limit like any other loop.
- **Fresh state:** each run reads the input from the start. Python, C++ and
  C# already start a fresh program for every run.

## 5. Privacy and storage

- Input stays on the device and goes only into the sandbox, like the code.
- **Proposed default:** kept in memory for the current visit only; not part
  of the autosaved draft, saved work or Download, and cleared on reload.
  Learners may type personal details as test input, and the current data
  model has no field for it. Saving input with saved work is a separate
  owner decision with a [LOCAL-DATA.md](LOCAL-DATA.md) and Privacy update.
- Changing language keeps the box's text (it isn't language-specific) but
  hides it when the new language has no input.

## 6. Interactive input (deferred)

Typing while the program waits is a different feature and stays deferred.
A worker can only pause a synchronous read with `SharedArrayBuffer` and
`Atomics.wait`, which need cross-origin isolation headers (COOP/COEP) that
GitHub Pages can't set; the alternatives (for example re-entering an
interpreter asynchronously) were not demonstrated for any of the four
runtimes. Not attempted in Stages 7C, 7E or 8A.

## 7. Proposed checkpoint (after the owner's decision)

1. The Input box, its notes and the 64 KiB check; hidden for JavaScript.
2. Python: `sys.stdin` over the text, the real `input()`, tests for
   prompts, several reads, `EOFError` at end of input, empty input, the
   size limit, Stop during a read loop, and fresh state between runs, in
   Chromium and Firefox.
3. Output panel: "Input was given before the run", lines read, "input
   changed".
4. Help and Privacy (draft) wording. C++ and C# use the same interface when
   their Run is adopted.
