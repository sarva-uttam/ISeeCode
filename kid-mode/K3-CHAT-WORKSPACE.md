# K3 (revised): the Chat workspace and the Python pilot

Status: **development preview for owner review, 2 November 2026.** Built
from the owner's revised direction after the first K3 was withdrawn
([K3-WITHDRAWAL.md](K3-WITHDRAWAL.md)). Not visually approved, not tried
with families, not merged or deployed. Captions only: no recordings, no
synthetic speech, no sound effects.

Entry: header **Modes → Kid**, or `?palette=kiddy#/workspace`. **Normal**
leaves it. Normal Mode's layout, wording, Tutorial and behaviour are
unchanged.

## 1. Layout

| | Kiddy (≥ 1024 px) | Normal |
|---|---|---|
| Left: code toolbar, documents, editor, Output, status | about 35% | about 65% |
| Right: Chat and Summary (Normal: Live meaning and Walkthrough) | about 65% | about 35% |

The gap, outer spacing and full-height panels are Normal's. The narrow
code toolbar wraps under "Your code" (no control covers another). Below
1024 px the existing stacking is kept: code, then Chat; nothing scrolls
sideways at 390 px. Styles: `ui/css/kiddy-chat.css`, all scoped to
`:root[data-palette="kiddy"]`.

## 2. Chat

- In Kiddy, the **Live meaning** tab is called **Chat**, and the
  "Understand your code" heading band is removed visually. The panel keeps
  "Understand your code" as its accessible name. On narrow screens the band
  returns only while it holds Back to editing.
- **Walkthrough is called Summary in Kiddy** (tab, heading, empty state,
  stale notice "This summary describes the earlier code.", the hint and
  the tutorial). It is the same view: Explain builds it, edits mark it
  stale, and it still says nothing was run. Normal keeps "Walkthrough";
  internal ids (`walkTab`, `detailView`) are unchanged. The Help page still
  says Walkthrough (it serves both modes).
- **No lesson:** since 3 November 2026, a scene with one button, Let’s
  learn!, which opens Kiddy's own catalogue; no invitation card and no line
  explanation in Chat ([IDLE-SCENE.md](IDLE-SCENE.md)). No characters, no
  conversation. (Before: a short invitation above the line explanation.)
- **During a lesson:** Chat is the lesson. The line explanation is out of
  the way (Walkthrough still works) so the conversation, characters and
  code are never squeezed together; it returns when the lesson ends.
- Child-facing explanations and dialogue use the sans-serif (Inter); in
  Normal the explanation text keeps its serif.
- Kiddy has **no Tutorial button** and no yellow first-visit offer above the
  editor. Hiding the offer records no answer, so Normal still offers it.
  No lesson banner, invitation or caption appears in the code panel.

## 3. Characters: only while a lesson is active

Mr. Bwoo (teacher) and Ms. Bloo (curious learner), waist-up, Bwoo on the
left and Bloo on the right, each with a visible name; each bubble starts
with its speaker's name and leans toward its speaker (names and placement,
not colour alone).

- **Lifecycle is the source of truth.** The lesson section, with the
  figures, is built when the lesson starts and removed when it ends:
  Finish, Exit lesson, leaving the workspace, choosing Normal, or closing
  the lesson's tab. The clip is paused and released. Code and Output stay.
  Nothing depends on the palette or on a document being open. A paused
  lesson keeps its characters, as stills.
- **Media:** the owner's prepared transparent stills and idle clips
  ([characters/cast.json](characters/cast.json), assets in `assets/kid/`),
  inspected against the supplied references (Bwoo: tousled black hair,
  brown eyes, full beard and moustache, charcoal suit, open-collar white
  shirt, no tie; Bloo: straight black hair with a fringe, round glasses,
  brown eyes, navy hooded jacket with a light lining, black quilted vest).
  Both are drawn at one scale and cropped at the waist by a frame; the files
  are not altered.
- **Motion:** only the idle breathing clip, only during conversation, never
  with reduced motion. While the child edits or runs, while paused and with
  reduced motion, stills. No walking, waving or celebrating.
- **Missing media:** a missing pose shows the idle still; missing files
  leave the names and the lesson works normally (tested).
- On a phone the figures shrink (about 5.5 rem) and sit above the text.

**Asset limitations (not invented, for review):** neither character has an
inward-facing pose; both face the viewer and are not mirrored (mirroring
would move Bloo's parting). Bloo has no prepared thinking pose, so her lines
marked `think` show her idle still. No talking animation exists. Bwoo's
thinking still is used for his recovery lines.

## 4. Attention (`ui/js/kiddy/attention.js`)

One translucent layer over the page with holes for Chat and the step's
target, which stay at full brightness; no opacity or filter is applied to
any part of the page, so Chat is never dimmed. The layer takes no clicks
and nothing is made inert: every control keeps working and focus is never
trapped.

| State | Bright | Extra |
|---|---|---|
| conversation | Chat | — |
| feature | Chat and the target | outline, and a tip anchored to the target and pointing at it (it describes the target for assistive technology) |
| action (the child works) | Chat, the editor, and Run when a run is expected | a softer outline; no tip; characters still; the instruction stays in Chat |
| review | Chat and Output | outline |

Escape hides the tip without changing the lesson; **Show me where** brings
it back and scrolls the target into view (on a phone the tip offers **Back
to Chat**). Pause removes the layer; Resume restores it. Exit, finish,
navigation and mode change remove everything. Forced colours: no dimming,
a system-coloured outline instead. No animation, flashing or pulsing.

## 5. Contextual tutorials instead of the Tutorial button

[tutorials/workspace.en.json](tutorials/workspace.en.json) defines tips
for the editor, Run, Output, Explain, Chat, Summary (Walkthrough), documents, File
and Save, and Languages ([generated list](tutorials/TUTORIALS.md)). A
lesson step names one with `tutorial`; it appears only when that step
plays, or when the child presses Show me where. The pilot uses editor, Run
and Output. Mentioning a tool in dialogue never triggers its tip. The
content check refuses a step that asks for Run before Run has been
introduced. Normal's modal Tutorial is not reused for Kiddy because it
makes the page inert while it is open; its placement approach is.

## 6. The pilot

[lessons/say-hello](lessons/say-hello/README.md): 15 main steps following
What / Why / Where / How / When / What if I change it / Can I try it,
starting with the owner's "Python? Is that a snake?" exchange and ending
with "You wrote an instruction, ran it, and saw your message in Output."

- A message thread revealed one message per tap (section 6a). Controls:
  Replay, Pause/Resume and Exit as icons in the lesson header; Write it for
  me, Help (on tasks) and Show me where in the conversation's footer. No
  reading timer: text stays until the child taps or does the requested
  action.
- Completion comes only from real events: the lesson-shaped code in the
  lesson's document, or a real successful run of the lesson's document,
  of the code on screen, by the run the step was waiting for. Any new
  message counts; the same message again gets "Python printed the same
  message as before".
- Starting opens a Python tab named **Say hello** (Say hello 2…), reusing
  only an empty untitled tab. At 10 open documents it says so and changes
  nothing. A running program in another tab is never stopped without a
  confirmation.
- **Write it for me** is one undoable edit (Ctrl+Z restores), marked
  `lesson-demo`; it asks before replacing anything the child typed. Pause,
  Resume and Read again never edit or run anything.
- Pausing: Pause, another tab, a hidden page, a non-Python language in the
  lesson's tab (Resume waits for Python), the Normal tutorial. A run that
  finishes while paused doesn't move the lesson.
- State lives in page memory only. No new storage key, no progress or
  answers stored, nothing sent. (The existing settings entry already
  records the active document's language.)

## 6a. The conversation (revised 3 November 2026)

**Layout.** Under the tabs, the lesson header, then the conversation, which
takes the rest of the panel's height down to its bottom edge (flex with
`min-height: 0`; no fixed card height). Only the thread scrolls; the
header, the icons and the footer stay in view. Bwoo has his own column on
the left and Bloo on the right, at the bottom of the conversation, so they
never cover a message. In a narrow Chat (a phone, or very large text) they
shrink to small figures side by side above the thread. Below 1024 px the
lesson takes a fixed share of the window (at most 46 rem) so the thread
still scrolls inside it.

**Header.** "PYTHON · LESSON 1" (the lesson's `eyebrow`), the title as a
heading (`h3`, under the panel's hidden `h2`), the subtitle on its own
line, and the development status, smaller. Top right, a separate group of
three 44 px icon buttons, left to right: **Replay** (circular arrow),
**Pause / Resume** (bars / play), **Exit lesson** (door arrow). Each has an
accessible name, a tooltip on hover and keyboard focus, and a focus ring.

**Messages.** A thread, oldest first: Bwoo's messages on the left, Bloo's
on the right, each headed by the speaker's name (not colour alone), short
messages staying compact. Nothing pretends to be a messaging service: no
composer, timestamps, delivery marks or online status. Earlier messages
stay so the child can scroll back.

**One message per tap.** The engine keeps, separately: the lesson step,
the revealed-message position within the current beat, the thread
(history), pause and the spotlight target. A tap on the conversation
reveals the next message; after a beat's last message, a tap moves to the
next beat only if the step asks for reading. The footer says "Tap here to
continue" (or the step's `cue`, such as "Tap here when you have your
guess" and "Tap here to finish the lesson"). Rules:

- Only a `click` on the conversation counts (one per touch tap; no touch
  handler), and a second activation within 300 ms is the same gesture.
  Nothing is queued.
- Clicks on buttons, links, code, the scrollbar, the tabs, the editor or
  anywhere outside the conversation do nothing; nor does a click that ends
  a text selection. Scrolling never advances.
- Keyboard: the conversation is focusable; Enter or Space on it (only when
  it has focus itself) reveals one message. Keys typed elsewhere are never
  taken.
- **A tap never completes a task.** When the step waits for the child
  (type the code, press Run, change the message), the cue becomes the
  instruction ("Your turn: …") with Write it for me, Help and Show me where,
  and taps do nothing until the real event arrives. A real action that
  comes before the last message still counts.
- New messages enter with a 180 ms fade (none with reduced motion); there
  is no typing indicator and no wait.
- Scrolling: while the child reads the newest messages, new ones stay in
  view; scrolled up, nothing moves and a **Latest message** button appears,
  which scrolls back without advancing.
- Each new message is announced once ("Ms. Bloo: …") through a separate
  polite live region; the thread is not a live region.

**Replay** shows the current beat again from its first message, removing
its later messages from the thread so nothing is duplicated; it never
edits, runs, clears Output or moves the lesson. **Pause** stops taps,
removes the dimming and tip, stills the characters and keeps the place;
**Resume** continues from the same message. **Exit** ends the lesson with
no confirmation (the code stays in its tab), removing the characters,
dimming, tip and the conversation with its listeners; starting again builds
a fresh one.

**Content changes for this checkpoint** (no caption text changed, so the
recording inventory's lines are unchanged): reading steps lost their
button labels ("Tell me more", "Continue", "I have my guess", "Finish
lesson"); `run.predict` and `close.recap` gained tap cues; the lesson gained
`eyebrow: "Python · Lesson 1"`; the `walkthrough` tutorial is titled
Summary and the `chat` tutorial mentions tapping. The content check now
refuses a button label on a reading step.

## 7. Content format and catalogue expansion

One lesson file per lesson and locale, schema `iseecode.kiddy-lesson/2`:

```text
{ schema, id, title, subtitle, status, locale, languageId, catalogueVersion,
  cast: { teacher: <character>, student: <character> },
  document: { name },
  sources: [ verified code snapshots with their analysis and real run ],
  steps: [{
    id, kind: talk | task | finish | recovery | system,
    question: what | why | where | how | when | change | try,   // editorial only
    attention: conversation | feature | action | review,
    focus: <TARGETS id>, tutorial: <tutorial id>, spotlight: { part, inner },
    lines: [{ id, speaker: teacher | student, pose, caption }],  // id = message and future recording ID
    task: "instruction kept in Chat",
    expects: { action: continue | example | run | finish, label, example, until },
    help: [lines], recovery: [step ids]
  }] }
```

Targets are ids from `ui/js/kiddy/targets.js`, never selectors; captions
may use `` `code` `` and `{output}` (the real output) only. There is no
executable content. `node scripts/kiddy-content.mjs` validates everything
(ids, speakers, poses, targets present in `index.html`, tutorials matching
their step's target, Run taught before use, help on every task) and
generates STEPS, SCRIPT, RECORDINGS, TUTORIALS and `ui/js/kiddy/content.js`.

**Later lessons:** JavaScript and C# can use the same step kinds. **C++ is
Explain-only in ISeeCode**: the validator refuses `run` actions, the Run and
Output tutorials and focus on Run or Output in a C++ lesson
(`RUNNABLE`, checked against the catalogue registry). The engine plays one
lesson today; selecting among several, and per-language recognisers like
`lessonShape.js`, are future work. No further lessons are written.

## 8. Differences from the supplied mockup

- **Hear again → Replay** (text only): no recordings exist.
- **No primary button for reading** (revised 3 November): the child taps
  the conversation; when the child must act, the footer gives the
  instruction instead.
- **No Python logo**: a neutral "Py" mark (no trademark artwork supplied).
- **Characters face the viewer**, not inward (no such pose exists), and are
  not redrawn; the code panel is dimmed only during the lesson.
- **Replay, Pause/Resume and Exit** are header icons; Help, Show me where
  and Latest message are added for the brief's accessibility requirements.
- **The revised messenger mockup was not among the attached files** for
  the 3 November checkpoint; the layout follows the marked screenshot and
  the written direction.

## 9. Audio and what remains

**Not yet reconciled with the teaching catalogue.** The owner's
[teaching catalogue](catalogue/README.md) (commit `02c4153`, written in
parallel against the pre-checkpoint baseline) authors a fuller Python P01
script ([catalogue/python/P01-HELLO.md](catalogue/python/P01-HELLO.md)) that
supersedes earlier pilot wording for future content. The pilot built here
uses the revised K2 source in `lessons/say-hello/lesson.en.json`. Replacing
its dialogue with P01 is a content change through that file and the
generator; it is left for the owner's decision rather than done silently.


Recordings (K4): [lessons/say-hello/RECORDINGS.md](lessons/say-hello/RECORDINGS.md)
lists every line with a recording ID and suggested file; voices,
pronunciation of the names and recording are owner decisions. Still open:
owner visual and script review, inward-facing and talking poses, Bloo's
thinking pose, real screen readers, real devices and touch, real forced
colours and zoom, Safari, family trials, further lessons.

## 10. Evidence

Screenshots and a 56-second real-speed recording:
[review/k3-chat/README.md](review/k3-chat/README.md), regenerated with
`node scripts/kiddy-chat-screens.mjs kid-mode/review/k3-chat`.

## 11. Verification (2 November 2026, on the committed code)

| Check | Result |
|---|---|
| Unit (`npm run test:unit`) | 736 tests: 714 passed, 0 failed, 22 skipped (the existing skips) |
| Native (`npm run test:native`) | All passed |
| Content (`node scripts/kiddy-content.mjs --check`) | Up to date, no rule broken |
| Full monitored browser suite, Chromium and Firefox, documented limits (`scripts/test-monitor/run.sh`) | 1176 passed, 0 failed, 0 flaky, 2 skipped, 45.4 min |

The two skips: the existing one, and the forced-colours check in Firefox
(forced colours are emulated in Chromium only).

New tests:

- `Tests/unit/kiddy-lesson.test.mjs` (12): the engine through a
  controlled host, **not real runs**: Read again, Pause and Resume repeat
  no edit; a superseded, other-document or stale-revision result never
  advances; a run finishing while paused doesn't count; every mistake and
  system state; any new message is accepted; every way of ending clears
  attention.
- `Tests/unit/kiddy-content.test.mjs` (17, rewritten for schema 2): content
  rules, the owner's dialogue word for word, the seven questions in order,
  Run taught before use, mistake recognition by token role (apostrophes and
  curly marks inside a message are fine), every snapshot in CPython, the
  runnable-language list against the catalogue (C++ Explain-only).
- `Tests/e2e/kiddy-chat.spec.mjs` (24 per engine): 35/65 vs Normal 65/35,
  Chat and the heading, no Tutorial button in Kiddy and Normal's tutorial
  and offer intact, characters absent before, present during and removed
  on exit, Help, Normal mode and closing the tab; the attention states and
  real typing through the layer; Escape; dimmed controls usable and no
  focus trap; keyboard; Pause/Resume/Read again with undo; documents kept,
  unique names, the 10-document limit; no new storage; phone, enlarged
  text, motion, missing media; axe in Light, Dark and high contrast;
  forced colours; Normal unchanged.
- `Tests/e2e/kiddy-chat-run.spec.mjs` (6 per engine, real Pyodide): the whole
  pilot with real output and several messages, four mistakes with Python's
  real error, code beyond the lesson, a real blocked runtime download,
  Pause during a run, and another tab's running program.

Changed existing tests: `kiddy-palette.spec.mjs` no longer requires
Kiddy's layout to equal Normal's (the owner asked for 35/65; the header's
box is still checked) and compares the line explanation itself across mode
switches (Kid mode adds its invitation above it).

The first full run found one real regression, fixed before the run above:
in Normal, the hidden Kiddy invitation's text was part of the Live meaning
panel's text (`frontend.spec.mjs`, both engines). The invitation is now in
the page only in Kid mode.

### Conversation-thread checkpoint (3 November 2026)

Evidence: [review/k3-chat-thread/README.md](review/k3-chat-thread/README.md).

| Check | Result |
|---|---|
| Unit | 738 tests: 716 passed, 0 failed, 22 skipped |
| Native | All passed |
| Content check | Up to date, no rule broken |
| Kiddy specs, both engines (`kiddy-chat`, `kiddy-chat-run`, `kiddy-palette`, `responsive`) after the last fix | All passed (1 skip: forced colours in Firefox) |
| Full monitored browser suite, final code (47.0 min) | 1188 passed, 0 failed, 0 flaky, 2 skipped |

**A regression found and fixed.** The first full run (1183 passed, 5
failed) had four Firefox Home-journey failures. The previous checkpoint's
code (`43479b0`) passed the whole Home file (72/72) where `0c30525` failed
it twice, so they were this checkpoint's: four new CSS `:has()` rules
(the full-height lesson layout and the footer) made Firefox restyle much
more of the page, slowing Home's timed animations. They are now classes
set by `chatView.js`; the Home file then passed 72/72 twice and the full
run above is clean. The fifth failure, `python-interactive.spec.mjs:110`, is
not this checkpoint's: it failed 4 of 5 times on the commit before any Chat
workspace work (`02c4153`) and 1 of 3 on this code (runs of 17–31 s against
its 30 s limit); it passed in the final full run.

New tests: one message per tap, double click and touch tap, scrolling,
text selection, controls, tabs and the editor not advancing, keyboard on
the conversation only, taps never completing a task, Latest message,
repeated start/exit leaving one handler, pause/resume keeping the place,
replay without copies or side effects, the full-height layout and header,
and Summary with its freshness in Kiddy only.
