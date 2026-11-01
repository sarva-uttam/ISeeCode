# Kiddy Mode — a guided visual interpreter

Owner correction: 1 November 2026 (Mauritius).
Status: the previous card-and-walking preview is withdrawn. Development of that
direction is stopped. The full replacement experience is not built or accepted. **K1's palette-only
preview is implemented for review** on the existing workspace. The owner
rejected its first, pale version; a revised, much more colourful palette is
awaiting review ([K1-PALETTE.md](K1-PALETTE.md)). **K2's
teaching package is proposed for review**: the pilot lesson
[lessons/say-hello](lessons/say-hello/README.md), the Kiddy explanation
approach [K2-EXPLANATIONS.md](K2-EXPLANATIONS.md), the
[K3 handoff](K3-HANDOFF.md) and the [curriculum](CURRICULUM.md). The
stages are in [DEVELOPMENT-STAGES.md](DEVELOPMENT-STAGES.md).


## Current stage: the Chat workspace (K3, revised)

The first K3 was rejected and withdrawn ([K3-WITHDRAWAL.md](K3-WITHDRAWAL.md)).
Following the owner's revised direction, **the Chat workspace and one Python
pilot are built as a development preview for review** (2 November 2026):
code on the left (35%), Chat as the teaching space on the right (65%),
Mr. Bwoo and Ms. Bloo shown only while a lesson is active, lesson-driven
dimming and tips instead of the Tutorial button, and "Let's make Python say
hello!" with real Python. Captions only; nothing recorded; nothing approved.
See [K3-CHAT-WORKSPACE.md](K3-CHAT-WORKSPACE.md) and the
[review evidence](review/k3-chat/README.md). Further lessons, recordings and
other stages wait for the owner.

## The product

Kiddy Mode keeps Normal Mode's real workspace and explanation interface:
the code editor, document controls, output, Live meaning and Walkthrough.
It teaches actual programming through that interface. It does not substitute
picture-card plans, a walking board or button-completion activities for code.

What changes is the environment, colours, teaching language and integrated
recorded audio. Use a colourful, game-like presentation with cheerful sky blue,
green, yellow and coral, balanced with cream and milky-white surfaces. This is
colour inspiration, not permission to copy another brand's characters or identity.
Exact design tokens and layouts still need review.

## How lessons work

Automated, guided tutorials introduce an interesting problem, demonstrate real
code in the actual editor, explain it simply and connect the explanation to the
matching source. The child then gets supported opportunities to edit, predict,
run where supported and understand what changed. Automated means an authored
lesson sequence, not an unsupervised chatbot or a video that ignores the code.

Two chibis act as teacher and student and talk together in very simple words.
Use Mr. Bwoo and Ms. Bloo and the supplied media; final casting and scripts are
to be settled with the owner. The learner character asks natural questions.
The teacher explains accurately using familiar examples and short sentences.
Concept chibis appear in relevant lessons, where their actions help explain
the concept being taught. Do not scatter unrelated animations over the editor.

For example, a first output lesson could show real Python:
`print("Hello!")`. Explain that this asks the program to write Hello! in Output,
demonstrate it with the real Python runtime, then invite the child to change
the message. This is an illustrative proposal, not an approved lesson script.

## Technical and teaching requirements

- Reuse the existing editor, source store, explanation pipeline and real runtimes.
- Keep language-specific truth: Python, JavaScript and C# can run; C++ remains
  explain-only until real execution support exists. Explain is not execution.
- Simplify wording without changing programming semantics. Analogies must connect
  back to the real name, symbol and source construct.
- Tutorial changes must not overwrite a learner's existing documents silently.
- A child can pause, replay, ask for an explanation and leave a tutorial.
- Recorded dialogue, captions, source highlights and purposeful chibi actions
  follow the same lesson state. Cancel obsolete audio and animations on change,
  pause or exit. No overlapping speech queues.
- Preserve keyboard access, readable contrast, reduced motion and responsive
  behaviour. Keep code and explanations clear of character overlays.
- Missing recordings must be reported honestly; do not present silent captions
  as completed audio or invent a replacement voice.
- Do not infer comprehension from clicks, speed or reaching the last screen.

## Reset and retained resources

The withdrawn KM1–KM3 activity runtime, route, styles, tests, activity plans,
screenshots and narration scripts are removed from the current tree. They remain
recoverable in Git history. Their completion is not completion of Kiddy Mode.

The owner's source videos, transparent derivatives, checksums, inspection notes
and reproducible media-preparation tools are retained. Old asset keys such as
`walker` and `friend` describe media provenance, not the new curriculum.

See [RESET-2026-11-01.md](RESET-2026-11-01.md) for the removal scope.
Do not resume KM4 or recreate the withdrawn activities. The next implementation
must follow this workspace-based direction. No merge, deployment or acceptance
is authorised by this reset.


## New Chat-first catalogue preparation

The owner's revised direction places lesson conversations in a wide right-hand Chat panel, with a narrower code panel on the left. Bwoo and Bloo appear only during an active lesson. Contextual tool introductions are driven by their teaching steps. This is the current design direction for future integration; the withdrawn K3 implementation is not reinstated.

The [new teaching catalogue](catalogue/README.md) maps all 32 existing language/topic combinations, defines the beginner teaching voice, and contains a fully authored first Python script. Remaining scripts are explicitly unfinished. This content checkpoint changes no application behaviour and does not record owner approval.
