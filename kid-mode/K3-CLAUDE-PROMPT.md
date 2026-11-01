# Claude Code — implement K3

Repository: `sarva-uttam/ISeeCode`
Branch: `feature/beginner-companion-v1`

The owner has asked to apply the attention/design findings and proceed with the
next stage. Implement K3: one complete development-preview Python lesson in
the real ISeeCode workspace. Work through implementation and verification,
commit and push, then stop for owner review. Do not merely deliver a plan.

## Synchronise and inspect

Fetch the branch, inspect current work and read applicable repository governance.
Preserve unrelated uncommitted files. Do not reset, force-push, merge or deploy.

Read:
- `README.md`
- `kid-mode/README.md`
- `kid-mode/DEVELOPMENT-STAGES.md`
- `kid-mode/RESEARCH-AND-VALIDATION.md`
- `kid-mode/K3-IMPLEMENTATION-BRIEF.md` (current requirements; controls conflicts)
- `kid-mode/K3-HANDOFF.md` (existing API audit)
- `kid-mode/K2-EXPLANATIONS.md`
- `kid-mode/lessons/say-hello/README.md`
- `kid-mode/lessons/say-hello/lesson.en.json`
- The generated STEPS, SCRIPT and RECORDINGS in that folder
- `kid-mode/explanations/en/python.json` and `shared.json`
- `kid-mode/K1-PALETTE.md`
- `docs/product/IMPLEMENTATION-STATUS.md`
- `docs/product/TEST-RELIABILITY.md`
- The relevant execution, documents, storage and test documentation

Inspect the actual store, editor/codeKeys, documents, navigation, learning panel,
tour, runner/coordinator and Kiddy palette before choosing integration points.
If later work already implements part of K3, verify and extend it instead of
repeating it. Earlier reported test counts are historical, not current proof.

## Product and scope

Keep the normal visual interpreter: real code editor, documents, Output, Live
meaning and Walkthrough. Retain the revised vivid palette from 2abda06 as the
working design; no new palette redesign.

Implement an optional guided pilot: **Make your code say hello**, Python.
It starts with `print("Hello!")`, shows actual output, teaches the message
inside the quotes, guides an edit, asks a prediction, then offers an independent
animal-sound/message variation. Explain describes code; Run actually executes it.

Use the authored K2 content as the working draft. This is authorisation to build
a reviewable development lesson, not to mark every line or final artwork approved.
Keep the current animal task, round-brackets/parentheses wording and string
introduction as working choices. Split/shorten only where needed to make the
caption experience coherent, preserving meaning and stable IDs where possible.
Report meaningful changes. Voice and casting decisions do not block K3.

No chibis, placeholders, character loading, recorded audio, synthetic speech,
live chatbot, new curriculum, invented language, extra editor or retired board
activities. Do not revive KM1–KM3 or `#/kid-preview`.

## Build the entry and guidance

1. In Kiddy workspace add an optional, clear **Start your first lesson: Make
   Python say hello** invitation and Keep coding alternative. A blank editor
   must have a useful beginning. Do not cover it with a blocking screen.
2. Selecting Kid alone preserves language/source; starting the Python lesson is
   a separate deliberate action. Use existing document APIs and their limit
   handling. Keep existing work safe and create an ordinary Say hello document
   (or reuse only an eligible empty untitled document).
3. Distinguish the existing workspace tour from coding instruction. Prevent
   overlapping tours/lessons; do not silently mark the tour answered.
4. Add a compact lesson strip with current goal, role-labelled caption groups
   and taught controls: Continue when needed, Read again, Pause/Resume, Help,
   Leave and recovery actions. No fake Hear/audio controls in a silent preview.
5. Preserve ordinary navigation, editor, output and explanation access. Keep
   controls keyboard/touch accessible and the strip responsive.
6. Link the current source span to its matching explanation with one relevant
   still highlight and a written cue. No focus theft or competing animations.

## Make the lesson learner-paced and truthful

Caption-only text stays available until the learner continues or performs the
requested action. Do not auto-expire it after a reading-speed estimate.
Group lines into meaningful short sections rather than one Continue tap per
line. Explain unfamiliar controls before asking for independent use.

A Continue action navigates dialogue, not an assessment. A run can prove what
a program did, not that the child understood it. Ask the prediction before
execution, permit a spoken/thought response, and do not pretend the app assessed
an unrecorded response. Accept several reasonable messages in the independent
task rather than exact-matching one animal sound.

Use actual document/source/Explain/runtime events. Match document ID, revision
and run identity. Stale or out-of-order results never advance the lesson.
Keep both the actual output and explanation visible/reachable.

Implement the Kiddy wording adapter from the existing analysis and reviewed/draft
content; no second parser. Keep standard wording reachable with honest draft,
uncovered and unsupported labels. Normal Mode stays unchanged.

Handle the documented quote/print mistakes only within reliable lesson scope.
Do not mark ordinary apostrophes or curly punctuation inside valid string content
as malformed delimiters. Use token positions and actual Python outcomes. Unknown
code gets a general honest recovery, not an invented diagnosis.

## Make state, undo and cancellation dependable

- Add small production event/API seams where needed; no production dependency
  on test-only window.__iseecode hooks or scraping output DOM text.
- Demo/recovery edits preserve native undo and carry a distinct lesson-demo
  origin. Prefer one atomic undoable insertion; letter-by-letter animation is
  unnecessary and cannot be assumed to form one undo item.
- Learner intervention cancels pending tutorial writes immediately.
- Read again replays captions only. It never edits or runs code.
- Pause prevents every not-yet-issued demo edit/run and all progression.
  Keep already completed edits and allow an already-started runtime to finish
  normally, without advancing a paused session.
- Use ownership/cancellation tokens to discard late callbacks.
- Mode/page/document changes and tab hiding pause guidance. Resume is explicit.
  Closing the lesson document ends it; changing language suspends Python guidance.
- Leave keeps the ordinary document and cancels pending tutorial actions.
- Restart and proposed replacement edits explain their effect and require a
  deliberate learner action; retain existing confirmation where appropriate
  without a string of redundant prompts.
- Check running-program consequences before starting the lesson. Give a safe
  cancel choice if document switching would interrupt another workspace program.
  Use existing run coordination/confirmation for other owners. Never stop them
  silently.
- Code persists only through ordinary document storage. Progress, answers,
  prediction and hint use remain in page memory. No new storage/analytics.

## Recovery, accessibility and validation

Implement the K2 fix/help/system states with accurate triggers. Distinguish
Python errors from runtime download/system failures. No code/output fabrication.

Cover the whole lesson and its independent task in Chromium and Firefox with
the real Python runtime. Test:
- document naming/limits, existing source/selection/saved data and cancelled start;
- undo after demo and recovery edits;
- Read again with no source/run side effects;
- Pause before each pending edit/run and stale asynchronous callbacks;
- edits, close, navigation, mode/language/document changes, hidden page and reload;
- multiple valid independent messages and honest out-of-scope fallback;
- quote edge cases, load/retry/failure and concurrent-program handling;
- keyboard/touch controls, 390 px, enlarged text, Light/Dark/high contrast,
  reduced motion and emulated forced colours;
- axe where supported, with actual screen-reader/device gaps disclosed.

Use controlled runner-boundary events for otherwise impractical internal-error
and out-of-order tests, labelled honestly. At least the actual successful Python
runs and real blocked-download failure must exercise the real integration.
Do not claim a simulated internal fault happened naturally.

Edit canonical JSON and regenerate documents via `scripts/kiddy-content.mjs`.
Do not hand-edit generated documents into drift. Update older timing/control
wording to match the final implementation.

Run focused checks then the documented monitored full unit/native/browser suite
at its existing limits and concurrency. Diagnose failures; do not weaken tests,
raise timeouts or add retries just to report green. The intermittent Firefox Home
test is already documented; if it recurs, report evidence separately and compare
baseline behaviour rather than hiding it.

Capture actual screenshots and a real-speed recording of introduction, real
execution, learner edit, recovery/help, independent variation and finish.
Include theme/narrow/accessibility variants and retain the K1 review files.

## Deliver and stop

Create `kid-mode/K3-DEV-PREVIEW.md` describing what is actually built, content
changes, state/storage/run behaviour, verification evidence and remaining gaps.
Update README, development stages, the K3 handoff and implementation status.

Commit and push scoped changes on `feature/beginner-companion-v1`. Preserve
unrelated uncommitted files. No force-push, merge, deploy, release-ready claim or
marking owner approval. Do not begin K4/K5/K6.

Report:
1. What the learner can actually do and how to enter/leave the pilot.
2. What changed from the K2 draft and why.
3. Preservation, undo, cancellation and actual runtime behaviour.
4. Exact test counts, failures/skips and baseline comparisons where needed.
5. Screenshot/recording and canonical documentation paths.
6. Commits and push confirmation.
7. Remaining owner, audio, character, real-device and family-review decisions.

Complete K3 implementation for review, then stop.
