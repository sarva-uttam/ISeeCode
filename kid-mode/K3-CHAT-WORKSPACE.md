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
| Right: Chat and Walkthrough | about 65% | about 35% |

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
- **Walkthrough** is unchanged: Explain builds it, edits mark it stale.
- **No lesson:** a short invitation ("Let's make Python say hello!", Start
  the lesson) above the real line explanation. No characters, no
  conversation.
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
for the editor, Run, Output, Explain, Chat, Walkthrough, documents, File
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

- One exchange at a time, prominent; earlier dialogue in **Earlier in this
  lesson**. Controls in Chat: Continue (wording per step: Tell me more, I
  have my guess, Finish lesson…), Read again, Pause/Resume, Help (on
  tasks), Show me where, Exit lesson. No reading timer: text stays until
  the child continues or does the requested action.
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

- **Hear again → Read again**: no recordings exist.
- **"Let's try!" →** the step's own wording, and no primary button while
  the child must act (the instruction says what to do instead).
- **No Python logo**: a neutral "Py" mark (no trademark artwork supplied).
- **Characters face the viewer**, not inward (no such pose exists), and are
  not redrawn; the code panel is dimmed only during the lesson.
- **Read again, Pause, Help, Show me where, Exit lesson and the history**
  are added for the brief's control and accessibility requirements.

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
