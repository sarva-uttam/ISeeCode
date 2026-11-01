# K3 implementation brief — guided Python in the real workspace

Owner instruction: 1 November 2026 (Mauritius), after the attention/design review.
Status: **authorised for implementation and review; built on 1 November 2026 as
a development preview ([K3-DEV-PREVIEW.md](K3-DEV-PREVIEW.md))**. No final design/script approval, family validation,
merge or deployment is implied. This addendum controls conflicts with the
earlier [K3 handoff](K3-HANDOFF.md); use that handoff for the API audit.

## Deliverable

Build one end-to-end development pilot, **Make your code say hello**, using
Python in the existing editor, explanation panel and Output. Reuse
[the K2 source](lessons/say-hello/lesson.en.json), its generation tools and
[explanation mappings](K2-EXPLANATIONS.md). Label it development preview and
caption-only: recordings are not supplied. No chibis, audio player, synthetic
voice, replacement editor, game board, new parser or extra curriculum.

Keep the revised vivid K1 palette as the working baseline. Improve instructional
hierarchy and relevant highlights rather than conducting another palette reset.
Normal Mode wording/behaviour and Home's presentation remain unchanged.

## 1. Start clearly, without changing existing work

- In Kiddy workspace, offer **Start your first lesson: Make Python say hello**.
  Include a concise description and an ordinary **Keep coding** alternative.
- Do not show a blocking onboarding screen, hide navigation or trap focus.
- Distinguish **Show me the workspace** (the existing tour) from the actual
  coding lesson. Suppress the generic first-visit offer while the guided lesson
  is active, without recording a tour dismissal the learner did not make.
  Prevent competing tour/lesson overlays; starting either pauses the other.
- Selecting Kid continues to preserve the current document and language.
  Only explicitly starting the Python lesson opens its Python document.
- Use the existing document API. Reuse only an eligible empty untitled document;
  otherwise open a new ordinary Python document, uniquely named Say hello,
  Say hello 2, etc. Handle the ten-document limit without replacing any code.
- Lesson code uses existing document persistence. Lesson position, prediction,
  hint use and completion live only in page memory; no new storage or telemetry.
- Before opening a document would interrupt another document's active workspace
  run, explain and request the learner's choice to stop/open or cancel.
  Cancel preserves that run and document. Reuse coordinator rules rather than
  introducing a second execution owner or silently cancelling work.

## 2. A small lesson strip in the real workspace

- Show the current goal, concise Teacher/Student caption groups and the next
  meaningful instruction. No character placeholders.
- Keep editor, Output, Live meaning and Walkthrough visible/reachable through
  the existing responsive layout. Do not build a fullscreen lesson alternative.
- Offer Continue when required, Read again, Pause/Resume, Help and Leave.
  Teach controls before expecting independent use. Use honest **Read again**
  wording in this silent preview; do not imply that recordings exist.
- During a task, make its instruction/action visually strongest. Use a still
  outline and explicit text to link the exact source span to the matching
  explanation. Do not dim other content below readable contrast, lock controls,
  steal keyboard focus, or highlight several unrelated targets.
- Keep short child-facing empty-editor wording inside Kiddy presentation. Do not
  modify Normal Mode or replace technical coverage labels with false certainty.

## 3. Learner-paced content, actual event-driven actions

- K2 is the working script, not final recording approval. Group consecutive
  lines into short coherent sections; avoid both a five-minute uninterrupted
  lecture and 58 mandatory Continue taps.
- In caption-only K3, text stays until the learner continues or performs the
  explicitly requested action. Remove fixed words-per-second auto-advance.
  No reading timer, deadline, inactivity penalty or attention-span formula.
- A demonstration action happens only after an explicit continuation into that
  action, at most once for that step. Never repeat an edit/run just because a
  caption was replayed or a component re-rendered.
- Continue navigates text; it never proves understanding. Task completion
  requires the correct actual source/Explain/runtime event, scoped to this
  lesson document, source revision and run identity.
- Ask the prediction before the run; allow a spoken/thought response and a
  **Ready to run** action without pretending the app assessed that response.
- Keep the animal-sound task and current round-brackets/parentheses/string
  wording as editable working choices. They are not final owner approvals.
  Preserve the core objective, shorten/split only as needed for coherent
  caption groups, and report any substantive wording change for review.
- The child may make several different messages. Do not require exact matching
  to one greeting or animal sound. No scores, streaks or mastery statements.

## 4. Reuse actual analysis and execution

- Use production APIs/events for analysis, source changes, document identity,
  Explain freshness and runs. Do not make production code depend on
  window.__iseecode or another test-only hook.
- Use the existing analysis in the Kiddy wording layer, with language/catalogue
  version pins and honest draft/uncovered/unsupported states.
- Only Python single-message print constructs have pilot-specific wording.
  Keep standard explanations reachable. Do not fix the three Normal Mode
  catalogue gaps as an unrequested semantic rewrite in this checkpoint.
- Validate lesson-scoped quote/shape conditions carefully. An apostrophe inside
  a valid double-quoted string or a curly quotation mark inside valid string
  content is not automatically a syntax error. Respect token roles/locations;
  never treat every occurrence of a character as a broken delimiter.
- Run calls the same real Python pipeline. Explain remains static explanation,
  not execution. Output belongs to the actual runtime, never lesson captions.
- Accept only results for the relevant current run/document/revision. Stale,
  cancelled or out-of-order results cannot advance or congratulate the lesson.
- Loading/failure/retry and concurrent programs use existing supported states.
  A Python error is different from a runtime download/system failure.

## 5. Undo, cancellation and ownership

- Demonstration and recovery edits go through an editor integration that preserves
  native undo and records origin lesson-demo. Ordinary edits keep their origin.
  Do not load/set textarea.value for each demonstration and wipe undo history.
- Prefer atomic undoable demonstration edits in K3. Letter-by-letter animation
  is optional future polish, not a dependency. Do not assume multiple browser
  insertions form one undo item or one source revision.
- Pause prevents all pending tutorial edits, runs, progression and highlights.
  It never finishes an edit or starts another run merely to reach a resting
  state. An already-issued synchronous edit may finish; its result must be
  retained accurately. A previously started runtime may finish as normal.
- Read again replays captions only, never mutates code or re-runs a program.
- Learner edits immediately cancel any pending demonstration write. Recompute
  source-linked guidance from current analysis without overwriting their work.
- Restart/Show me/recovery replacements are explicit, scoped to the lesson
  document and undoable. Explain the proposed change and require a deliberate
  learner action before replacing their text. Keep the existing restart
  confirmation; do not add a chain of redundant confirmation dialogs.
- Leaving ends pending lesson actions and keeps the lesson document as ordinary
  code. Do not stop an unrelated run or manipulate unrelated documents.
- Hiding the page, changing mode, navigating away or switching documents pauses
  guidance immediately. Returning requires explicit Resume.
- Closing the lesson document ends the session. A language change suspends
  Python-specific guidance immediately; it never relabels the source by itself.
- Use cancellation/session tokens or equivalent ownership guards to discard
  late asynchronous work. No queued automatic actions after Pause/Leave.

## 6. Accessible and inspectable

Keep existing theme, font-size, contrast, motion, keyboard and touch preferences.
Use large lesson controls where practical (64 px target), visible focus and
non-colour cues. The strip wraps without covering panels or enlarging page
overflow. No automatic editor focus jump during reading. Caption announcements
are polite and concise; code typing must not continuously replay long messages.

Verify at desktop, 390 px, enlarged text, Light, Dark, high contrast and emulated
forced colours. Reduced motion uses still highlights. These browser checks do
not substitute for real screen-reader, device, zoom or family checks.

## 7. Required evidence before reporting K3 built

- Entire real Python pilot works: introduction, demonstration, guided message
  edit, prediction, actual result, independent variation, help/recovery, finish.
- Multiple messages work; a matching output is not labelled proven comprehension.
- Document limit, unique names, existing documents/saved work, active runs,
  cancelled start and lesson persistence follow the rules above.
- Undo restores demo and recovery edits. Read again never edits or runs.
- Pause before each pending action and late results cannot advance the session.
- Editing, mode/language/document changes, close, reload, navigation and hidden
  page all have verified lifecycle behaviour.
- Recognised mistakes and genuinely unrecognised code are described honestly.
  Loading and real download failure are tested. Internal/late-result tests may
  inject runner-boundary events if plainly identified as controlled tests;
  do not claim an actual native fault occurred.
- Actual screenshots and a real-speed recording cover the lesson, correction,
  help, independent edit and accessibility variants. Keep both beginner content
  and actual source/Output visible in the review evidence.
- Run content generation/validation and the documented monitored regression
  suite without weakening limits. Disclose the already documented intermittent
  Firefox Home test separately if it recurs; investigate baseline behaviour.
- No K4 recordings, K5 character work, public-ready claim, release or acceptance.

Update generated K2 documents only through their source JSON/generator when
changing progression/controls. Update conflicting older handoff wording during
implementation so the final repository has one consistent contract.

See [RESEARCH-AND-VALIDATION.md](RESEARCH-AND-VALIDATION.md) for evidence and
limits; [K3-CLAUDE-PROMPT.md](K3-CLAUDE-PROMPT.md) is the execution prompt.
