# R6 — Inline lesson practice

Status: **implemented as a bounded checkpoint on
`feature/beginner-companion-v1` and approved by the owner on 29 October
2026 with the rest of R1–R7; not merged or deployed.** Approval record:
[IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md#owner-approval-of-r1r7-29-october-2026).

The roadmap's condition "only after R2 is approved" is resolved by the
recorded R2 owner review (IMPLEMENTATION-STATUS.md) and the owner's
explicit R6 authorisation (29 October 2026).

Learners can now change a complete example inside its lesson and run it
there: read the lesson, change the example, run it, read its output, then
reset it or continue in the workspace. The annotated figures are
unchanged; "Try it here" sits under them, in each runnable lesson's Try it
section.

## 1. What was reused, and the plan

| Need | Reused | Added |
|---|---|---|
| Starter programs | Each lesson's complete Try it program (`lesson.tryCode`), already checked natively (Tests/unit/lesson-examples.test.mjs) and in the browser | `ui/js/content/lessons/practice.js`: which program each lesson practises, four companions, one instruction per lesson |
| Running | The application's single JavaScript (QuickJS), Python (Pyodide) and C# (.NET/Roslyn) runners, their sandboxes, limits, run tokens and cancellation | `ui/js/run/runCoordinator.js`: one owner and run number for every run, one program at a time |
| Output | `outputView.js` (status, plain-text output, diagnostics, hints, stale note, Python's lifecycle note) | An id prefix (so several views can be on one page), a single stale message, and a stated reason for a stop that wasn't the learner's |
| Editor keys | The workspace editor's Tab/Shift+Tab indentation, Enter auto-indent, `}` dedent and Escape-then-Tab, moved unchanged into `ui/js/views/codeKeys.js` | The practice editor uses the same module; the workspace editor now imports it |
| Confirmations | The app's existing pattern, the browser's own `confirm()` (Clear, Close document, Replace code) | Reset and the competing-run question use it too |
| Opening in the workspace | `openDocument` (the empty active document takes the code; otherwise a new document; nothing at the document limit) | `onOpenInWorkspace` in app.js, used by the practice view |
| UI | `ui/js/views/lessonPractice.js` (the section, its per-example state and runs), styles in lessons.css | |

The workspace editor wasn't mounted a second time: it is built around
fixed element ids and the workspace's store (documents, caret, live
explanations), so the practice editor is a plain textarea with the shared
key handling and no syntax overlay.

## 2. Example inventory (audit)

All 32 lessons were inspected. None of the programs reads input.

| Language | Lessons | Practice | Starter |
|---|---|---|---|
| Python | code-structure, parts-of-code, assignment, conditions, loops, functions, program-structure | Yes | The lesson's Try it program, unchanged |
| Python | variables | Yes | Companion: the Try it program plus `print(name, age)` (the Try it program prints nothing) |
| JavaScript | parts-of-code, assignment, conditions, loops, functions, program-structure | Yes | Try it program |
| JavaScript | code-structure | Yes | Companion: Try it program plus `console.log(total)` and `console.log(level)` |
| JavaScript | variables | Yes | Companion: Try it program plus `console.log(name, age)` |
| C# | code-structure, parts-of-code, assignment, conditions, loops, functions (Methods), program-structure | Yes | Try it program (top-level statements, or a `Main` class where the lesson teaches one) |
| C# | variables | Yes | Companion: `using System;`, the Try it program, and two `Console.WriteLine` calls |
| C++ | all 8 | **No** | Running C++ isn't available (`runAvailability`). The lesson keeps its program and Try it in the editor |

Twenty starters are the lessons' own programs; four are companions that
only add output statements (checked by Tests/unit/practice.test.mjs). The
lessons' Try it programs and figures are untouched.

The recorded output of each starter is in
`Tests/fixtures/practice-output.mjs`: Python checked with CPython 3.14.4
and JavaScript with Node 24 (unit tests); the C# programs' recorded outputs
come from the .NET 10 SDK (lesson-examples.test.mjs), and the C# companion
(`46\n1.75\n`) is checked in the browser with the shipped runtime. **Native
C# checks are skipped here: no .NET 10 SDK is installed on this machine.**

## 3. The section

In each runnable lesson's Try it, after the lesson's program, its Try it
in the editor button and the execution note:

1. **Try it here** (h3).
2. "Change something small, then run the example to see what happens."
   and one lesson-specific instruction (practice.js).
3. The label "‹Language› example to edit and run" and a note: "An editable
   copy of the program. The figures above explain the original, not your
   changes."
4. The editable program.
5. A key hint: "Tab indents. Press Esc, then Tab, to move to the next
   control."
6. **Run** (Stop while running), **Reset example**, **Open in workspace**.
7. The output: status, plain-text output, diagnostics and notes, in a
   bounded panel (the program output scrolls inside, 16 rem high; it is a
   focusable group, so the keyboard can scroll it and Tab moves on).

C++ lessons have no section. Their execution note now ends: "Running C++
code is not available in ISeeCode yet. You can edit this example in the
workspace with Try it in the editor."

The editor is a plain textarea (selection, copy, paste, undo, IME and
screen readers are the browser's), in the editor's font, with the code
text size and line spacing from Settings, and Settings' indentation for
Tab and Enter. No syntax colouring and no explanations: the default R6
experience is editing and running.

## 4. State model

One entry per example, keyed `language:lesson:try` (one example per
lesson; the key leaves room for more), created the first time the example
is shown. Each entry holds its own section element, so its source,
selection, last result, diagnostics and the snapshot that result came
from are its own; no two examples share an object.

- **Lifetime: this page load only**, in memory. Nothing of it is written
  to localStorage, saved work, documents or Download. Returning to the
  lesson (another lesson, another language, another page, then back)
  shows the edited code and last result; a reload starts from the
  lesson's program.
- **Bounded:** at most 24 entries (one per runnable lesson); each output
  is bounded by its runner's output limit (64 KB).
- The run snapshot is `{ source, input }` as it was when Run was pressed.
  Editing afterwards keeps the result and shows "This output is from an
  earlier version. Run again to update it." A run in progress keeps using
  its snapshot.

## 5. Shared execution ownership

`runCoordinator.js` wraps the application's three runners (there is still
one of each; nothing is created per editor):

- **Invariant: one learner program at a time**, across the workspace and
  every example.
- Every run has an owner (`{ id: "workspace" }` or
  `{ id: "practice:‹language›:‹lesson›:try", label: "The Variables example
  (Python)" }`), a run number, the caller's snapshot, and a cancellation
  path: the runner's own `cancel()`, which stops the sandbox through its
  real lifecycle.
- While a run is active, a second start is refused. Callbacks (state,
  output, input requests) of a run that is no longer active are dropped
  by the coordinator, on top of each runner's own run-token checks, so a
  late message can't reach another owner.
- A cancelled run records why: `user` (Stop), `superseded` (another owner
  started after asking), `left`, `reset`, `handoff`. Its output says so.
- **Competing runs.** Running an example while the workspace program runs
  asks: "The workspace program is running. Running this example will stop
  it. Stop it and run this example?" Cancel leaves the workspace run
  alone. OK cancels it through the runner, waits for it to settle, then
  starts the example; the workspace's output keeps what it had and says
  "Stopped: an example in Lessons was run, and only one program runs at a
  time. Press Run to run this one again." The workspace's Run asks the same
  in the other direction (in practice an example's run is stopped when
  Lessons is left, so this is a safeguard).
- The workspace's own cancellations (document switch, language change,
  new code) cancel only workspace runs, never an example's.
- Repeated actions: a second Run while one is starting does nothing; Stop
  works while the runtime loads; Run right after Stop starts a fresh run;
  a failed or cancelled run is followed by a normal one.

## 6. Cancellation and navigation

- Another lesson, another language (the Languages list, or Resume),
  leaving Lessons: the shown example's run is stopped ("Stopped: you left
  this example while it was running. Press Run to run it again." when you
  come back). Its code and last completed result stay.
- Reset and Open in workspace stop that example's run first.
- Opening Lessons never stops a workspace run; only running an example
  does, after asking.
- Nothing restarts by itself: Back/Forward and rapid navigation show what
  was kept, and a cancelled run stays cancelled.
- No listener, timer or loop is added per example beyond its own controls'
  event listeners; the Python lifecycle note uses one subscription for all
  examples.

## 7. Reset and handoff

**Reset example** restores the lesson's program, clears the result,
diagnostics and stale note, and stops the example's run. If the code was
changed it asks first ("Reset this example? Your changes to it will be
lost, and the lesson's program comes back."); Cancel keeps the edits and
any result. Unchanged, it doesn't ask. Other examples and the workspace
are untouched.

**Open in workspace** stops the example's run, then gives its current code
and language to `openDocument`: the empty active document takes it,
otherwise a new document opens, named "‹Lesson› example". Nothing is
replaced and nothing runs. At the document limit nothing changes, the
example keeps its code and says: "Up to 10 documents can be open at once.
Close one to open another. The example keeps your code." No input is
carried over (examples have none).

## 8. Input

The starters read no input, and none needs it. Examples are run with no
input: Python and C# get an empty program input (a program that reads
finds end of input at once, and the output says "Program input: none");
JavaScript has no input. Interactive Python answers and pre-supplied input
stay in the workspace; a learner who adds input() to an example is told by
the output, and can open it in the workspace. No input subsystem was
duplicated, and nothing is stored.

## 9. C++

C++ stays Explain-only. Its lessons keep their annotated figures, complete
program and Try it in the editor; there is no Run control and no editable
copy (an editor that can't run would add nothing over the workspace). No
C++ runtime was added.

## 10. Loading and performance

- Opening Lessons and showing an example downloads no runtime (checked:
  no request for QuickJS, Pyodide, .NET or WebAssembly before Run). The
  first Python or C# run's download size is stated in the idle note.
- Examples are created lazily, one per lesson shown; inactive ones are
  detached DOM in memory. Typing does no parsing or lesson re-render (the
  input listener only compares the text with the run snapshot).
- No timings were measured for this checkpoint beyond the test runs.

## 11. Verification

- `Tests/unit/practice.test.mjs`: the inventory (24 examples, none in
  C++), starters are the Try it program or output-only companions,
  complete, printing, reading no input; Python starters run with python3
  and JavaScript starters with node, each printing its recorded output; the
  C# companion compiles with csc (skipped: no SDK); the coordinator (one
  run at a time, stopOthers, dropped late callbacks, Stop right after Run).
- `Tests/e2e/lesson-practice.spec.mjs` (a runtime spec, Chromium and
  Firefox): placement and labels, no runtime before Run, C++ treatment;
  state per example, per language, kept across lessons and pages, never in
  storage or documents, reset by reload; keyboard (Tab, Enter
  auto-indent, undo, Esc then Tab) and figures unchanged by edits; real
  runs in JavaScript (output, stale label, syntax error, recovery), Python
  (Stop while loading, then output) and C# (companion output, CS0029
  diagnostic); competing runs with Cancel and OK; leaving stops a run;
  rapid Run/Stop; Reset; Open in workspace and the document limit; axe in
  Light and Dark; a 390 px phone at 16 px and 28 px text; the /ISeeCode-VI/
  subpath.
- Existing tests updated for the execution note's wording.

Results: Full suite (29 Oct 2026, one run, no isolated reruns): unit 690 (668 passed, 0 failed, 22 skipped: 21 need the .NET 10 SDK, plus the C# companion's native compile), native passed, end-to-end 1063 passed, 0 failed, 1 skipped (touch swipe, Firefox) in 36.8 min, including the new lesson-practice spec (15 tests per engine). The C# Thread.Sleep timing test that failed once under load in the previous checkpoint passed in this run; it was not reproduced, so no cause could be investigated beyond that.

Review package: `C:\Users\uttam\Downloads\ISeeCode-R6-inline-practice-review\` (Light and Dark at 1440 px: Python before and after a run, the stale label, JavaScript, a JavaScript syntax error, a C# compile error, C# after Reset, C++'s Try it; the competing-run sequence and Reset before and after; a 390 px phone in both themes; the dialog texts; a 24-second recording of edit, run, edit, stale, rerun, Reset, Open in workspace).

Not verified: a real screen reader, real touch devices, Safari/WebKit,
real slow networks. Native confirm dialogs can't be captured in headless
screenshots or video; their texts are recorded in the review package.
