# Kiddy Mode development stages

Owner direction: 1 November 2026 (Mauritius).
Canonical product brief: [README.md](README.md).
This plan supersedes the withdrawn KM1–KM3 walking/card curriculum.

## Product contract

Use the same real editor, source store, document controls, Output, Live meaning
and Walkthrough as Normal Mode. Change the environment, palette, explanatory
language and guided teaching experience. Teach actual code through interesting
lessons, automated demonstrations and recorded conversations between the two
chibis. Later, relevant concept chibis demonstrate the idea being explained.
Never use a board game or button-completion task as a replacement for coding.

The mockup is a visual proposal. It does not approve every label, character pose,
lesson script or interaction shown. Character integration is deliberately later.
Completing implementation does not mark a stage visually accepted or authorise
merging, deployment or subsequent stages.

## Stage map

| Stage | Deliverable | Current status |
| --- | --- | --- |
| K0 | Withdraw the conflicting preview and record the corrected direction | Completed in `da8b4f2` |
| K1 | Palette on the real workspace; explicit preview access | First design rejected by the owner (too pale); revised, much more colourful palette implemented 2 November 2026; awaiting owner visual review |
| K2 | Real-code teaching plan and child-friendly explanation content | Package proposed for owner review (2 November 2026); used as the working draft by K3; not approved |
| K3 | One complete guided real-code lesson using the existing workspace | Built 1 November 2026 as a caption-only development preview for owner review ([K3-DEV-PREVIEW.md](K3-DEV-PREVIEW.md)); not approved |
| K4 | Recorded teacher–student audio, captions and lesson synchronisation | Planned only; recordings not supplied |
| K5 | Mr. Bwoo, Ms. Bloo and purposeful concept-chibi integration | Planned only; excluded from K1 |
| K6 | Expand reviewed lessons and language coverage | Planned only |
| K7 | Integration, family trial and release review | Planned only |

## K1 — palette foundation

Entry: header Modes → Kid (labelled "Development preview" since K3), or
`?palette=kiddy#/workspace`. Normal in the header exits the preview without
replacing code. The preview is carried by the URL, not a new local-storage key.
The saved theme and all document/storage rules stay unchanged.

Revised after the owner rejected the pale first version (2 November 2026).

- **Light:** a sunshine-yellow header, a sky-blue editor toolbar, a
  leaf-green explanation heading, a lavender Output heading and a yellow
  tutorial offer, on a warm cream page. Code, explanations and Output stay
  on milky-white surfaces. Explain is green and Run deep blue, and the label
  and badges are coral and yellow.
- **Dark:** navy, with deeper versions of the same colours. High contrast and forced colours take
priority. Home retains its existing colours and artwork. The palette also
follows the user through the existing Lessons, Help and Settings surfaces.

No chibis, new narration, tutorial player, alternate editor, fake output,
changed programming semantics, new lesson content or storage migrations.
The normal explanation wording is unchanged at this stage.

Acceptance: inspect Light, Dark, high contrast, forced colours, narrow screens
and enlarged text; verify source/caret, documents, explanations and output stay
intact when switching. Confirm no global restyling when preview is off. Text and
controls must remain readable; decorative colour cannot be the only state cue.
See [K1-PALETTE.md](K1-PALETTE.md) for implementation and actual validation.

## K2 — teaching and explanation content

**Delivered for review (2 November 2026):**

| Deliverable | File |
| --- | --- |
| Pilot lesson specification ("Make your code say hello", Python) | [lessons/say-hello/README.md](lessons/say-hello/README.md) |
| Every step's full record and verified code snapshots (generated) | [lessons/say-hello/STEPS.md](lessons/say-hello/STEPS.md) |
| Teacher–student script (generated) | [lessons/say-hello/SCRIPT.md](lessons/say-hello/SCRIPT.md) |
| Recording inventory (generated) | [lessons/say-hello/RECORDINGS.md](lessons/say-hello/RECORDINGS.md) |
| Single source of the three generated files | [lessons/say-hello/lesson.en.json](lessons/say-hello/lesson.en.json) |
| Kiddy explanation mappings for the pilot (generated) | [explanations/en/PYTHON-PILOT.md](explanations/en/PYTHON-PILOT.md) |
| Explanation audit, content schema, integration points, fallback | [K2-EXPLANATIONS.md](K2-EXPLANATIONS.md) |
| K3 implementation handoff | [K3-HANDOFF.md](K3-HANDOFF.md) |
| Proposed learning progression | [CURRICULUM.md](CURRICULUM.md) |
| Teaching roles and casting decisions | [characters/README.md](characters/README.md#teaching-roles-k2-proposed) |
| K1 verification record and screenshots | [K1-PALETTE.md](K1-PALETTE.md#revised-palette-2-november-2026) |

Regenerate with `node scripts/kiddy-content.mjs`. The checks are
`Tests/unit/kiddy-content.test.mjs` and `Tests/e2e/kiddy-pilot-run.spec.mjs`.
The original planning notes for this stage follow.

First produce a reviewable lesson blueprint and scripts before building a large
catalogue. Proposed pilot: Python output, `print("Hello!")`, followed by changing
the text inside quotes. This is a recommendation, not an approved script.

For the pilot, specify the child's goal, prerequisites, unfamiliar controls,
teacher–student dialogue, source highlight targets, explanatory text, actual
runtime result, guided edit, independent variation and recovery for mistakes.
Use plain short sentences, accurate familiar comparisons and the proper coding
term alongside its explanation. The student asks useful questions; the teacher
answers them directly. Neither character merely congratulates button presses.

Plan child-facing wording for Live meaning and Walkthrough using the existing
analysis results and language catalogues. Reuse semantics; do not create another
parser or infer runtime results from static explanation. Unknown or unsupported
constructs remain honestly labelled. Scope reviewable wording explicitly rather
than claiming all four language catalogues are already simplified.

Deliver: lesson flow, exact code/output examples, reviewed explanation mappings,
dialogue with stable IDs and a recording inventory. Identify teacher/student
casting, voice and name pronunciation decisions still needed from the owner.
Do not resurrect the old narration lists or generate a substitute voice.

Acceptance: every explanation is accurate for the selected language, clearly
connected to real source and understandable when read aloud. Predict/change/
explain tasks check the concept rather than only completion. Review the complete
pilot script before broad implementation or recording.

## K3 — guided tutorial inside the real workspace

**Built for review (1 November 2026):** see [K3-DEV-PREVIEW.md](K3-DEV-PREVIEW.md)
for what exists, the content changes, the verification and the remaining gaps.
Not approved; no recordings or characters; K4 and K5 are not started.

**Authorised checkpoint.** Apply the [attention/design findings](RESEARCH-AND-VALIDATION.md)
and [current implementation brief](K3-IMPLEMENTATION-BRIEF.md). The executable
handoff is [K3-CLAUDE-PROMPT.md](K3-CLAUDE-PROMPT.md). This permission is to build
and submit a preview for review, not final approval of K1/K2, recordings, chibis,
merge or deployment. Readable caption groups are learner-paced; the lesson must
not advance from a guessed reading time or equate Continue with understanding.


Build one end-to-end pilot before more lessons. Reuse the existing editor,
explanation views and real Python runner. Keep the familiar interface; add a
compact lesson strip and guidance where needed, not a separate practice game.

An authored lesson controller coordinates demonstrations, real editor edits,
selected-line highlights, explanation focus, supported runtime runs and prompts.
Teach each unfamiliar control before asking the child to use it. Demonstrate
first, practise together, then let the learner change or write actual code.
Allow pause, replay, help and exit. Automatic progression waits for actual
events/results, not a blind timer or simulated success. No live chatbot needed.

Use a dedicated lesson document through the existing document API and its normal
limit handling; never silently replace existing work. Decide and document how
lesson documents are named, retained and closed before implementation. Respect
the existing run coordinator when another program is active. Editing or changing
language invalidates guidance tied to the old code. Leaving, restarting or
replaying cancels obsolete highlights/actions. System failure is not a child
mistake. Keep real output separate from explanatory examples.

Acceptance: the complete lesson works using actual source and runtime output;
normal documents, saved work, undo, input and explanation freshness are safe.
The independent variation allows more than one reasonable solution. Keyboard,
touch, reduced motion, phone and enlarged-text flows work. At this stage captions
may stand in for missing recordings, explicitly described as incomplete audio.

## K4 — recorded conversation and audio controls

Integrate the reviewed recordings with stable dialogue IDs, speaker names,
matching captions, pause/resume, replay, mute and an honest missing-audio state.
Start audio after an explicit user gesture; respect browser autoplay limits.
Do not synthesise a voice or claim supplied videos contain the lesson narration.

One lesson state coordinates the speaker, caption, highlighted code, explanation
and demonstrated action. Speech does not queue on repeated taps. Pausing or
hiding the page pauses the lesson; leaving, changing code/language, restarting
or switching lessons cancels obsolete narration. A caption remains readable
long enough; silence does not deadlock a lesson waiting for an absent file.
Make retry and recovery behaviour explicit for failed audio loads.

Acceptance: recordings match the approved script and pronunciation, never overlap,
remain in sync through interruptions, and the lesson is usable with sound off.
Voice choice and final recording review are owner decisions, not automatic
approval from successful media playback.

## K5 — chibis and concept demonstrations

Only after the workspace lesson and dialogue are coherent, place Mr. Bwoo and
Ms. Bloo in reserved teaching space. Keep their supplied identities, aspect ratio
and equal apparent height. Reuse the retained transparent media and stills;
do not stretch them or bring the retired board renderer back into the app.

Coordinate listening/speaking/thinking/pointing actions with the authored dialogue.
Use only available suitable poses; report missing clips without inventing them.
Introduce other supplied chibis within relevant lessons where their actions
explain an actual coding concept. Their animation must connect to the source
being discussed, not imply a value or execution event the app has not observed.

Do not cover code, output, explanations, captions or controls. Keep focus order
independent of decorative media. Provide still/reduced-motion alternatives,
graceful load fallbacks and clean pause/exit behaviour. A chibi never decides
whether code is correct or replaces an explanation with celebration.

Acceptance: owner reviews final placement, visual continuity, gesture relevance
and dialogue synchronisation across desktop/mobile and themes. Existing media
imperfections can be reviewed here; they do not block K1's palette.

## K6 — expand lessons and coverage

Expand only after reviewing the pilot: output, names/values, changing values,
choices, repetition and reusable instructions are candidate topics. Set the
actual order and reading/math demands in K2, then revise from pilot observation.
Use varied interesting examples rather than repeating a single scene forever.

Keep C++, Python, JavaScript and C# separate and accurate. Availability in the
language menu is not a requirement that a child learn four syntaxes. Python,
JavaScript and C# use their real runtimes; C++ remains explain-only until real
execution support exists. Programming language and spoken language are separate.

Each lesson needs complete source, explanation, dialogue, recordings/media map,
demonstration, guided edit, independent variation and recovery. Include genuine
creation and prediction, with no scores or claims of comprehension from clicks.
Translate only reviewed content; do not silently ship unreviewed languages.

Acceptance: each complete lesson is reviewable and verified before the next batch.
Do not advertise a whole curriculum based on a set of empty folders or scripts.

## K7 — integration, family trial and release decision

Run the documented monitored unit/native/browser regression suite on the full
checkout at the existing limits. Diagnose failures; do not inflate timeouts to
obtain a pass. Review mode switching, safe document handling, real runtime
results, narration interruption and accessibility across the complete experience.

Owner checks include real mouse/touchpad/touch, browser zoom, screen readers,
Safari, system high contrast, slow downloads and final artwork/audio. A small
consented family trial checks whether children can explain or predict a fresh
code example, make a meaningful edit and recover with support. Completion alone
is not proof of understanding. Record limitations honestly; no invented findings.

Acceptance requires explicit owner approval of the complete experience and a
separate release decision. Accounts, payments, tracking and new persistence are
outside these stages unless separately requested. No merge or deployment is
authorised merely by finishing the plan.
