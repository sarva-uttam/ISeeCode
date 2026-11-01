# K3 development preview: "Make your code say hello" in the real workspace

Built 1 November 2026 (Mauritius) on `feature/beginner-companion-v1`, following
[K3-IMPLEMENTATION-BRIEF.md](K3-IMPLEMENTATION-BRIEF.md) and
[K3-CLAUDE-PROMPT.md](K3-CLAUDE-PROMPT.md).

Status: **built for owner review; not approved.** This is a caption-only
development preview. There are no recordings, no voice, no characters and no
chibis. The lesson script stays a working draft. The owner has not reviewed
it, families haven't tried it, it isn't released and Kid Mode isn't public.
None of the following is claimed: final K1 visual approval, final K2 script
approval, screen-reader or real-device testing.

## 1. What the learner can do

**Getting in**

- Open Kid mode: header **Modes → Kid** (labelled "Development preview"), or
  `?palette=kiddy#/workspace`.
- Choosing Kid changes nothing else. The current document, its code and its
  language stay as they are. No program runs and no lesson starts.
- Kid mode's workspace shows an offer above the documents:
  **Start your first lesson: Make Python say hello**. It has two buttons,
  **Start the lesson** and **Keep coding**.
- The offer also has a **Show me the workspace** link. That is the existing
  tutorial, a tour of the controls, and it is kept separate from the coding
  lesson.
- The offer never takes focus or blocks anything. Keep coding hides it for
  this page.
- An empty editor in Kid mode says "The editor is empty. Code goes here:
  instructions for the computer." It also has a **Start the lesson** link.
- While the offer or a lesson is showing, the tutorial's own first-visit
  offer is hidden. Hiding it doesn't count as answering it, and nothing is
  stored.

**Starting** creates the lesson's own document through the existing
`openDocument` path:

- The lesson reuses the active document only when it is empty and untitled.
- Otherwise it opens a new ordinary Python document called **Say hello**
  (or **Say hello 2**, and so on, if that name is already taken).
- No other document is touched.
- If ten documents are open, it explains the limit and nothing changes.
- If a workspace program is running and the lesson would open a new tab, it
  asks first ("Stop it and start the lesson?"). Cancel leaves that program
  running.

**The lesson** appears in a yellow strip above both panels. The editor,
Output, Live meaning, the Walkthrough, the tabs and the navigation all stay
as they are and can still be used. The strip shows:

- the goal of the current step;
- the current group of captions, each labelled with its role (Teacher or
  Student);
- a "Look at: …" cue, and the matching explanation in draft wording;
- the one thing to do next, as the largest button (64 px tall);
- **Read again**, **Pause**/**Resume**, **Help** and **Leave lesson**, each at
  least 44 × 44 px.

The learner goes through these stages:

1. **Arrival:** the editor, Output and the explanation panel are introduced,
   then the lesson's own buttons. The buttons are explained before the
   learner needs them.
2. **Demonstration:**
   - **Watch me write it** inserts `print("Hello!")`.
   - The lesson then explains `print`, the message and the round brackets
     (parentheses).
   - **Watch me press Explain** builds the real Walkthrough, and Output stays
     empty. If Output already showed a result, a truthful alternative line is
     used instead.
   - **Watch me press Run** presses the real Run, and the real Python output
     (`Hello!`) appears.
3. **Guided change:** the learner changes the message. Once the editor has
   been still for 2 seconds the lesson looks at the code, then asks them to
   press Run. The real result is described, and the term *string* is
   introduced.
4. **Prediction:**
   - **Watch me change it** sets the message to `I like cats!`.
   - The lesson asks what Output will show. **I have my idea** records
     nothing and only shows the next line.
   - The learner presses the real Run. Then they press the real Explain and
     see that Output doesn't change.
5. **Independent variation:** the learner writes the sound their favourite
   animal makes and runs it.
   - Any message with that shape is accepted: one or several `print` lines,
     with single or double quotes, apostrophes inside the message, an empty
     message or emoji.
   - The code must differ from what was there when the task began.
   - They can keep trying other messages.
6. **Finish:** a recap, then **Keep coding** (ends the lesson and keeps the
   document) or **Start again** (asks first, then empties the document as one
   undo step).

**Leaving.** **Leave lesson** is always there. It ends the lesson at once,
clears the highlights and keeps the document as ordinary code. The editor's
status line then says "You left the lesson. Your code is still in the “Say
hello” tab."

## 2. What changed from the K2 draft

Every change was made in the reviewed source
[lessons/say-hello/lesson.en.json](lessons/say-hello/lesson.en.json), and the
generated documents were rebuilt with `node scripts/kiddy-content.mjs`. Step
IDs, line IDs, the order of steps and the teaching content are unchanged:
there are still 78 lines (main path: 58). The animal task, the wording about
round brackets and parentheses, and the moment strings are introduced are all
kept as working choices.

**Wording changes.** Lines that named controls now use the controls this
preview actually has. "Hear again" became **Read again**, because this preview
is silent, and "Next" became **Continue**:

| Line | Was | Now |
|---|---|---|
| `arrive.lesson-controls.01` | "…Hear again says it one more time…" | "…Read again shows the words one more time…" |
| `arrive.lesson-controls.02` | "…press Next." | "…press Continue." |
| `own.result.03` | "…press Next." | "…press Continue." |
| `help.ask.01` | "Here is a clue. Listen to what this step asks." | "Here is a clue. Look again at what this step asks." |

These change the total from 990 to 992 spoken words.

**Caption groups.** A line may now carry `then`, which makes a group end on
that line and wait:

- `demo` waits for the step's demonstration button. Lines with this gate:
  `demo.type.01`, `demo.explain.01`, `demo.run.01`, `predict.message.01` and
  `help.show-me.01`.
- `ready` waits for **I have my idea** (`predict.message.02`).

The step's own action decides what the last group waits for. On the main
path, 58 lines form 27 groups:

- 16 groups end with Continue;
- 4 end with demonstration buttons;
- 6 end with real learner actions: one edit, three runs, one Explain and the
  prediction's I have my idea;
- 1 ends with the finish choice.

**Progress and control descriptions.** The `advance` and `controls` texts
now match what was built:

- Steps don't move on by themselves; they wait for Continue.
- A demonstration is one edit, made after a press, never typed letter by
  letter.
- Pausing before that press prevents the demonstration.
- Help steps through its rungs and ends at Show me.
- Start again asks before replacing the document's code.

The status lines of the lesson and of both explanation files now say they are
working drafts shown in this preview. In the recording inventory, the timed
caption rule (0.4 s per word) is replaced by learner-paced groups.

**New interface text** (in code, not the lesson JSON; for review):

- **The offer:** its title, description and note.
- **The strip:** "Development preview: captions only, no recordings yet."
- **Buttons:**
  - Watch me write it, Watch me press Explain, Watch me press Run, Watch me
    change it
  - I have my idea, Put the example back, Replace my code with the example
  - Bring back my code, Show me, Keep coding, Start again
  - Leave lesson, Resume, Go to the lesson's tab
- **Effect notes beside those buttons,** for example "…You can undo it with
  Ctrl+Z."
- **Pause messages:** one for each reason (the learner pressed Pause, the
  page was hidden, another page, Normal mode, another tab, the tutorial) and
  one for a language change.
- **Run notes:**
  - "Your code changed while it was running…"
  - "The run was stopped…"
  - "This is the same code as before…"
  - "Output shows something different from the lesson's example…"
- **"Look at:" cues.**
- **Messages:** the ten-document limit, the end-of-lesson messages and the
  two confirmations (Start again, and stopping a running program).

All of this text is in `ui/js/kiddy/lessonController.js`, `lessonStrip.js`,
`index.html` and `app.js`.

**Kid mode's label** now reads "Kiddy · Development preview", and the Modes
list's note reads "Development preview". Both used to say "Palette preview",
which was accurate only while K1 was the whole of Kid mode.

## 3. How it is built

All of these pieces are in production code, and none depends on the
test-only `window.__iseecode` hook.

| Piece | Where | What it does |
|---|---|---|
| Content | `ui/js/kiddy/content.js` | Generated from the lesson and explanation JSON by `scripts/kiddy-content.mjs`. `--check` and the unit tests fail if it drifts. |
| Kiddy wording | `ui/js/kiddy/explanations.js` | A layer over the existing `analyzeSource` result. It works from catalogue entry, effective state, parts and named conditions, with no second parser. |
| Lesson controller | `ui/js/kiddy/lessonController.js` | Steps, caption groups, gates, recovery and help, pause and resume, and ownership tokens. It owns no runner and no storage. |
| Lesson strip | `ui/js/kiddy/lessonStrip.js` | The strip's view. Its captions are in a polite live region that changes only when the group changes or Read again is pressed. |
| Undoable demonstration edit | `editorView.insertAs(origin, …)` | Edits through the browser's own `insertText` or `delete`: one native undo step, with the store origin `"lesson-demo"`. It is never `textarea.value`. Focus returns to where it was. |
| Spotlight | `editorView.setSpotlight`, `learningPanel` `spotTokens`, `.guide-spot` | A still outline on the exact tokens, the matching part in Live meaning, or one region. The strip also names it ("Look at: print (Built-in function)."). |
| Workspace events | `app.js` `emitLesson` | `source` (document, revision, origin), `document`, `closed`, `explain`, `run-start`, `run-state`, `run-result` (document, revision, run id), `view`, `mode`, `tour`, `tour-closed`. |
| Run | `app.js` `requestRun` | The Run button's own path, including the existing confirmation when a Lessons example is running. The lesson calls it only when nothing of the workspace's is running, so it never acts as Stop. |
| Kiddy wording in the panel | `learningPanel.js` `kiddy` option | Kid mode only (`palette.enabled`, passed in). Normal is unchanged. |

### Kiddy wording (Kid mode only)

**What is shown.** Live meaning and the Walkthrough show the Kiddy text
first, always with a label:

- **Draft wording**: nothing in this preview is owner-reviewed yet;
- **Not in Kiddy words yet**;
- **From a later lesson**, inside the lesson;
- **Not explained yet**, for unsupported code.

The standard explanation stays visible underneath, headed "Standard
explanation".

**Version pin.** Python wording applies only when the catalogue version is
`python-1.1.0`, the version it was reviewed against. Other languages get the
honest fallback.

**Walkthrough header and stale notice.** The Walkthrough's header adds
`shared.explain-does-not-run`. The stale notice uses `shared.stale` in Kid
mode, and Explain again is unchanged.

**Catalogue gaps.** The three Normal catalogue gaps (K2) are not fixed in
Normal.

### Mistakes the lesson recognises

The lesson checks for its `fix.*` cases using token roles and parts, in this
order:

1. empty;
2. curly quotes **outside** a string token;
3. an unterminated string;
4. `print` incomplete with an open bracket;
5. `print` malformed (no brackets);
6. `print` without a string, inside the lesson;
7. `Print` (a call whose name, lower-cased, is `print`).

Anything else is `fix.unknown-shape`: a general honest response that makes
no diagnosis.

Apostrophes or curly quotation marks **inside** a valid string are part of
the message and are never flagged. Python errors (`syntax`, `runtime`) lead
to `fix.*`. Runtime system failures lead to `system.*`:

- `load-failure` gives `system.load-failed`;
- `internal-error`, `sandbox-violation` and "the sandbox stopped responding"
  give `system.run-failed`;
- a refused start gives `system.busy`;
- a runtime still loading after 1.5 s gives `system.loading`, once per run.

## 4. State, storage, undo, cancellation and runs

**Storage.** The lesson's code is stored only as an ordinary document in
`iseecode.documents.v1`, through the existing save. Everything else lives in
page memory only:

- the lesson's position;
- the prediction button;
- the help used;
- the last good code;
- whether the lesson finished.

There is no new storage key and no analytics. A reload keeps the code; the
lesson doesn't resume.

**Undo.**

- Every demonstration or recovery edit is one native undo step: the
  demonstration, Watch me change it, Show me, Bring back my code, Put the
  example back and Start again.
- These edits are tested with Ctrl+Z and Ctrl+Shift+Z in Chromium and
  Firefox.
- An edit happens only when the learner presses a button that says what it
  will do. If the tab already holds the learner's code, the demonstration
  button says "Replace my code with the example" and explains the effect.

**Learner edits.** Nothing is ever typed over the learner. Their edits
cancel nothing that is in progress (no demonstration is ever queued). The
lesson recomputes its highlights and checks from the current analysis.

**Read again** shows the current captions again. It doesn't change the code,
the revision, the run or storage (tested).

**Pause.**

- Pause stops every demonstration that hasn't been pressed yet, all
  progress and all highlights.
- A run already started finishes normally, but its result doesn't move a
  paused lesson on.
- After Resume, the lesson asks for Run again ("Press Run to run the
  example.").

**Ownership.**

- Each pending wait (the demonstration run, the still-editor check, the
  loading notice) carries the session's token.
- Pause, Leave, every step change and every new session invalidate that
  token.
- A result counts only if it is:
  - from the lesson's own document;
  - from the run the lesson is waiting for;
  - from that run's own revision, so the code didn't change while it ran.
- Anything else is shown in Output as usual and ignored by the lesson.

**Lifecycle.**

- These pause the lesson, and Resume must be pressed explicitly:
  - another tab, which offers "Go to the lesson's tab";
  - choosing Normal, which also hides the strip;
  - leaving the workspace;
  - the workspace tutorial;
  - a hidden page.
- A language change suspends the lesson ("This lesson is for Python…").
  Resume stays disabled until the tab is Python again.
- Closing the lesson's tab ends the lesson.

**Running programs.**

- If the lesson would open a new tab while a workspace program runs, it asks
  first.
- Going back to the lesson's tab while a program runs also asks first.
- Runs started by the lesson use the workspace owner and the existing run
  coordinator, including the existing confirmation for a running Lessons
  example.
- Nothing is stopped silently.

## 5. Verification (1 November 2026)

**Unit tests:** `Tests/unit/kiddy-lesson.test.mjs` (11 tests) and the updated
`kiddy-content.test.mjs`. They cover:

- quote checks by token role;
- every lesson snapshot's recovery;
- many valid independent messages;
- labelled fallbacks and the catalogue pin;
- caption groups.

**Controlled controller tests.** These drive the controller through a test
host with events written by the test. They are **controlled tests, not
observed faults**, and they cover:

- a result arriving after Pause, out of order, or from another document;
- stale results;
- `internal-error`, `load-failure` and "the sandbox stopped responding";
- Read again;
- Leave with a run pending;
- a hidden page, a language change, another tab and closing;
- the prediction button and the Help rungs;
- a demonstration run happening at most once (after a failure the learner
  retries with Run).

**Real Python, Chromium and Firefox:** `Tests/e2e/kiddy-lesson-run.spec.mjs`,
5 tests in each engine. These were real runs, not simulated:

- The whole lesson, including undo and redo of both demonstration edits and
  three independent messages. Only the documents store was written.
- Recovery from real Python errors: missing closing quote, `Print`, curly
  quotes, no quotes and an extra bracket. Also the same output as before,
  Bring back my code (with undo), the Help rungs and Show me, and an
  apostrophe inside the message.
- A **really blocked runtime download** (the `.wasm` file refused with HTTP
  404), which led to `system.load-failed` ("That is not your mistake"). Run
  then succeeded once the file was available.
- Pause during a real demonstration run, and a real result for code edited
  while it ran (not counted).
- Another workspace program running when the lesson starts: Cancel keeps it
  running; accepting stops it, which is shown as interrupted.

**Browser, Chromium and Firefox:** `Tests/e2e/kiddy-lesson.spec.mjs`, 16 tests
in each engine (Firefox and Chromium both emulate forced colours here). They
cover:

- Kid mode without starting anything, and Normal unchanged;
- document reuse, unique names, other documents unchanged byte for byte, and
  the ten-document limit;
- nothing written before a press, replacement only on a press that says so,
  and undo;
- Read again and Pause having no side effects;
- the full lifecycle: another tab, Normal, another page, the tutorial, a
  hidden page, language change, reload and closing the tab;
- the keyboard: focus stays in the strip, the editor never takes focus, and
  target sizes;
- the spotlight, with no animations;
- axe (WCAG 2.2 A and AA) on the offer and on lesson, help and paused
  screens, in Light, Dark and both high-contrast themes;
- 390 px and enlarged text: no sideways scrolling, and the strip never
  covers the code;
- emulated forced colours.

The hidden-page test dispatches the browser's `visibilitychange` event,
because a headless page can't really be hidden.

**K1 palette spec.** Two of its tests were updated for K3:

- The geometry test now presses Keep coding before measuring. The offer is
  K3's, and the test measures the palette alone.
- The test comparing mode switches now compares Live meaning back in Normal,
  because Kid mode now has its own wording.

No limit, timeout or retry was changed.

**Full regression.** Unit, native and the full monitored browser suite were
run; results are in section 7.

## 6. Review evidence

All of it is in [review/k3-lesson/](review/k3-lesson/README.md):

- **Screenshots:** 28 screenshots of the real app (`scripts/kiddy-lesson-screens.mjs`),
  with real Python output, showing:
  - the whole lesson, a recovery and Help, a blocked download, and Pause;
  - Dark, both high-contrast themes and forced colours;
  - 390 px and enlarged text.
- **Recording:** a real-speed recording,
  `review/k3-lesson/recording/k3-say-hello-lesson-real-speed.webm`, 71 s,
  1280 × 800. It covers the introduction, the demonstration, a real run, the
  learner's edit, a mistake with a real SyntaxError and Help, the prediction,
  an independent message, and the finish.
  - It is not sped up. Its reading pauses are scripted (1.8 s per caption
    group), much shorter than a child needs.
  - It is a silent screen recording, not lesson audio.

The K1 review files (`review/k1-palette/`, `review/k1-palette-revision/`) are
unchanged.

## 7. Results and remaining gaps

**Test results** (exact counts, 1 November 2026):

- **Unit:** 730 tests: 708 passed, 0 failed, 22 skipped (the existing skips).
- **Native:** all passed.
- **Full monitored browser suite** (`scripts/test-monitor/run.sh`, existing
  limits and concurrency): 1159 passed, 0 failed, 0 flaky, 1 skipped, in
  41.9 min. The intermittent Firefox Home test seen at K1 did not recur.
- **After the suite:** one fix landed in `lessonController.js` while the
  suite was running. Screenshot 17 showed "Watch me press Run" offered again
  after a failed demonstration run, which would have let the demonstration
  run twice. The final code was then rerun:
  - the Kiddy specs (`kiddy-lesson`, `kiddy-lesson-run` and
    `kiddy-palette`) in Chromium and Firefox: 76 passed, 0 failed;
  - the unit suite (counts above);
  - `kiddy-content.mjs --check`, which passed.
- **Evidence:** the screenshots and the recording were recaptured on the
  final code.

**Not done or not verified:**

- Owner review of the lesson, its wording (including the new interface text
  above), the strip's design and the offer.
- K4 recordings and audio, K5 characters and chibis: neither is started.
- Screen readers, real devices and tablets with touch, real OS forced colours
  (only emulated), real browser zoom and Safari: none tested.
- Family or child trials (see
  [RESEARCH-AND-VALIDATION.md](RESEARCH-AND-VALIDATION.md#formative-family-review-not-performed)).
- **Narrow screens:** at 390 px the strip fills most of the first screen and
  the code is below it, so the learner scrolls. This is shown in screenshot
  24c and is a design question for review.
- **Forced colours:** the editor hides its coloured code overlay (existing
  behaviour). The spotlight then shows as the "Look at:" cue and the outlined
  part in Live meaning, not on the token itself.
- The lesson's own buttons and text are English only.
- Normal Mode's three catalogue gaps (K2) are unchanged.
