# Pilot lesson: "Make your code say hello" (Python)

Status: **working draft, built into the K3 development preview
(1 November 2026; [../../K3-DEV-PREVIEW.md](../../K3-DEV-PREVIEW.md)),
awaiting owner review.** Authored in stage K2, 2 November 2026. Not recorded
(K4), no characters (K5), not accepted, not tried with families.

| Part | Where |
|---|---|
| This specification: goals, flow, recognition and decisions | this file |
| Every step's full record (objective, prerequisite, source, highlight, explanation, lines, event, progress condition, controls, recovery) and every code snapshot with its verified result | [STEPS.md](STEPS.md) (generated) |
| The teacher–student dialogue on its own | [SCRIPT.md](SCRIPT.md) (generated) |
| The recording inventory | [RECORDINGS.md](RECORDINGS.md) (generated) |
| The single source of all of the above | [lesson.en.json](lesson.en.json) |
| The Kiddy explanation wording it uses | [../../explanations/en/PYTHON-PILOT.md](../../explanations/en/PYTHON-PILOT.md) |
| How K3 should build it | [../../K3-HANDOFF.md](../../K3-HANDOFF.md) |

Edit only `lesson.en.json`, then run `node scripts/kiddy-content.mjs`.
`Tests/unit/kiddy-content.test.mjs` fails if the generated files are out
of date, an ID is duplicated or dangling, a highlight no longer resolves
on its code, or a code example stops giving its documented result.

## 1. What the child will learn

In Python, using the real ISeeCode workspace:

1. **Code gives the computer instructions.**
2. **`print(...)` writes something in Output.**
3. **The quoted text is the message** in this example.
4. **Changing the message changes what appears** when the program runs.
5. **Explain describes code; Run executes it.**

The working program is one line, `print("Hello!")`. Run in the app's
own Python (Pyodide 314.0.7, CPython 3.14.2), it writes `Hello!` and a
new line; CPython 3.14.4 gives the same.

**Why Python:** it runs in the real workspace with no setup, and the
smallest output program is one line with no semicolon, braces, `main`
or `console.` prefix to explain. No incompatibility was found. Run needs
the Python runtime (about 14 MB) the first time; the lesson says so
rather than hiding it (`system.loading`).

**Not taught here:** variables, loops, input, defining functions, other
`print` arguments (`sep=`, `end=`, several values), escape characters
and string operations. `print` is named accurately as a built-in
function, without explaining functions further.

**False shortcuts the wording avoids** (checked in the unit test where a
pattern can catch them):

- "Quotes always mean something appears." The teacher limits the claim to
  "in this line", and the adult detail gives `name = "Sam"` as a
  counterexample.
- "Explain runs the program." Explain is shown leaving Output empty
  (`demo.explain`), and the child predicts and checks that Explain doesn't
  change Output (`predict.explain`).
- "Any coloured line is correct." No line points at colour as a sign of
  correctness. The highlight colours mark the subject, never a verdict.
- "The character knows what every program will do." For anything outside
  the recognised shapes, the teacher says "I can't tell what it will do",
  and Python's own result is the authority (`fix.unknown-shape`).

## 2. The flow

The lesson runs inside the existing workspace, in its own document
called "Say hello". The editor, Explain, Run, Output, Live meaning and
Walkthrough are the ones Normal Mode uses. Only a compact lesson strip
is added (K3).

| Phase | Steps | What happens |
|---|---|---|
| A. Arrival | `arrive.welcome`, `arrive.editor-output`, `arrive.explain-panel`, `arrive.lesson-controls` | What we will make. The editor, Output and the explanation panel, with the explanation panel told apart from Output. The lesson's own controls are taught before they are needed (Continue is used from the first group and named in this step). |
| B. Demonstration | `demo.type`, `demo.print`, `demo.message`, `demo.brackets`, `demo.explain`, `demo.run`, `demo.connect` | The teacher writes `print("Hello!")` in the real editor. Each part is spotlit and explained: `print`, the message, the brackets. The teacher presses Explain, and Output stays empty. Then the teacher presses Run, and the real Output shows `Hello!`. Source and result are connected. |
| C. Guided practice | `guided.change`, `guided.run`, `guided.result` (or `guided.result-other`) | The child changes only the words between the quotes and runs the program. The teacher talks about the result. The term *string* is introduced only here, after the child has made and run a change. |
| D. Prediction | `predict.message`, `predict.check`, `predict.explain`, `predict.explain-check` | The teacher changes the message to "I like cats!" and reads it aloud. The child says what Output will show (aloud, or to the grown-up), then runs it to check. The child then predicts whether Explain changes Output, and checks. |
| E. On their own | `own.task`, `own.result` | The child makes the computer say an animal's sound, and any message is accepted. Then: try another, or finish. |
| G. Finish | `finish.recap`, `finish.next` | A recap in simple words. Keep coding, Start again or Leave. No score, reward or mastery claim. |
| F. Recovery | `fix.*`, `system.*`, `help.*`, `demo.explain-had-output` | These play only when their condition occurs (section 3). |

**Prediction without reading or spelling.** The new message is read
aloud, and the child answers aloud or to the grown-up. The app records
nothing about the answer. The teacher then gives the reason whatever was
said ("Python wrote the words between the quote marks") and doesn't
claim the child was right.

**Typing.** A grown-up may help with typing. The idea being learned is
choosing and changing a message, so spelling is never checked.

**Progress waits for real events:** Continue, a demonstration button the
learner presses, a real edit, the real Walkthrough appearing, or the real run
result for the current revision. Nothing advances on a timer: in the
caption-only preview a group of lines stays until the learner continues or
does what it asks. Successful
practice is described as what happened in Output. It is never treated
as proof of understanding.

## 3. What the lesson can and cannot recognise

The lesson never interprets arbitrary code. It recognises a few
situations through information the app already has: the analysis results
and tokens of the existing Python catalogue, and the real run result.
Everything else gets the honest general response, with Python's own
message in Output.

| Situation | Example snapshot | How it is recognised | Reliability | Step |
|---|---|---|---|---|
| A valid program that writes the old message | `hello` after the child runs it unchanged | The run succeeded with the same output as the demonstration | Reliable | `fix.same-output` |
| A valid program with a new message | `child-name`, `animal-sound` | The analysis shows one recognised `print` with one string, and the run succeeded | Reliable. The teacher says "your new message" only when Output is exactly the quoted text and a new line | `guided.result` |
| A valid program whose output isn't simply the quoted text | `escape` | The run succeeded, but the output doesn't equal the string's text | Reliable. The teacher only says "look at Output" | `guided.result-other` |
| Single quotes | `single-quotes` | The same as a new message | Reliable. Accepted as correct Python | — |
| An empty editor | `empty` | The analysis reports the source as empty. A run finishes with no output | Reliable | `fix.empty` |
| Missing closing quote | `no-end-quote` | A string token marked unterminated by the existing tokenizer | Reliable. **The standard wording names the bracket instead (catalogue gap)** | `fix.no-end-quote` |
| Missing closing bracket | `no-close-paren` | `python.print` is incomplete and every string is closed | Reliable | `fix.no-close-paren` |
| No quotes around the message | `no-quotes`, `no-quotes-word` | Lesson shape only: `print`'s brackets hold no string token | Reliable inside this lesson. **The standard wording treats it as recognised (catalogue gap)**. Python reports SyntaxError or NameError | `fix.no-quotes` |
| Curly quotes (common on tablets) | `curly-quotes` | U+201C, U+201D, U+2018 or U+2019 in a token that isn't a string (inside a valid string they are message text) | Reliable. **Not flagged by the standard wording (catalogue gap)** | `fix.curly-quotes` |
| `print` without brackets | `no-parens` | `python.print` is malformed | Reliable | `fix.no-parens` |
| `Print` with a capital letter | `capital-print` | A `python.call` whose name, lower-cased, is `print` | Reliable | `fix.capital-print` |
| Anything else: an extra bracket, other misspellings, later topics | `extra-paren`, `outside-scope` | Not recognised | **No diagnosis.** A general helpful line, Python's own message in Output, and Bring back my code | `fix.unknown-shape` |
| The runtime is still downloading or starting | — | The runner reports loading, starting or preparing | Reliable. Not a mistake | `system.loading` |
| The runtime couldn't load | — | Run result `load-failure` | Reliable. Not the child's mistake | `system.load-failed` |
| An execution failure of the runner itself | — | `internal-error`, `sandbox-violation`, or "the sandbox stopped responding" | Reliable. Python errors such as SyntaxError are **not** in this group | `system.run-failed` |
| Another program is running | — | The run coordinator refused the run | Reliable | `system.busy` |
| The child wants help, a replay, or to leave | — | Lesson controls | — | `help.ask`, `help.show-me`, Read again, `help.leave` |

Child mistakes (`fix.*`) and system failures (`system.*`) never share
wording. A system line always says it wasn't the child's mistake. A
mistake line names what to change, never who is at fault.

**Catalogue gaps found.** Three cases are recorded for the Normal Mode
catalogue, which is unchanged in this checkpoint: the missing closing
quote, a message without quotes, and curly quotes. Fixing them in
Normal is a separate decision. Kiddy wording uses its own lesson-scoped
checks instead.

## 4. Controls and lifecycle

The lesson adds a strip with Continue, Read again, Pause/Resume, Help and
Leave lesson, plus Bring back my code in recovery steps only (as built in
K3). Each is
introduced the first time it matters (`arrive.lesson-controls`, and the
recovery lines themselves). Run and Explain are the workspace's own
buttons. Each is demonstrated before the child is asked to use it.

- **Pause** holds the lesson: no demonstration, progress or highlight
  until Resume. It keeps the code, Output and the explanation. A run already
  started finishes but doesn't move a paused lesson on. Stop stops it, as
  usual.
- **Read again** shows the current caption group again. It never edits or
  runs code. (A Hear again control may come with recordings in K4.)
- **Leave** ends the lesson at once. Nothing more is spoken. The "Say
  hello" document stays open with its code, as an ordinary document.
- **Start again** asks before replacing the lesson document's code.

Details for implementation are in [../../K3-HANDOFF.md](../../K3-HANDOFF.md).

## 5. Owner decisions needed

1. **Approve or change the script.** Its tone, length (78 lines, 992
   words in total; the main path without recovery is 58 lines and 642
   words, roughly five minutes of speech) and
   the animal-sound task.
2. **Casting.** Which character is `teacher` and which is `student`.
   The script uses role IDs only, so casting can change without
   rewriting it.
3. **Voices and pronunciation:** "Python" (PIE-thon) and "parentheses"
   (puh-REN-thuh-seez). Both characters' names are already confirmed in
   [../../characters/README.md](../../characters/README.md). Their spoken
   pronunciation is undecided, and the script never says them.
4. **Words:** "round brackets" with "parentheses" introduced once (as
   now), or "parentheses" only.
5. **The term "string":** introduced after the first successful change
   (as now), or left for a later lesson.
6. **Catalogue gaps:** whether to fix the three Normal Mode wording gaps
   (section 3) in a separate checkpoint.
