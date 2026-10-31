# Kid Mode — planned second phase

Owner decisions recorded: 16 October 2026 (Mauritius).
Status: specification, plus a development preview of the first three
activities (KM1 and KM2, 30 October 2026; KM3, 31 October 2026; below).
The preview's code is in `ui/js/kid/`. No
characters, animations, recordings, translations or payment integration
exist, and Kid Mode is not presented as ready.

**Preparation started 29 October 2026** (after the owner approved R1–R7): the
plan for the first activity, for owner review before any implementation, is
[lessons/KM1-FIRST-ACTIVITY.md](lessons/KM1-FIRST-ACTIVITY.md), with its
English narration script in [locales/en/KM1-SCRIPT.md](locales/en/KM1-SCRIPT.md)
and its artwork and audio brief in
[lessons/KM1-ASSET-BRIEF.md](lessons/KM1-ASSET-BRIEF.md). Decisions D1 and D4–D8
approved 30 October 2026; D2 (character) and D3 (voice) pending. A
**development preview** of KM1 is built (30 October 2026, for owner
review; not public): [lessons/KM1-DEV-PREVIEW.md](lessons/KM1-DEV-PREVIEW.md).
The second activity, **KM2 "Spot it. Fix it."** (noticing, explaining and
fixing a plan that misses; a first, simple idea of bugs and debugging), is
in the same preview (30 October 2026, for owner review):
[lessons/KM2-SPOT-IT.md](lessons/KM2-SPOT-IT.md) and
[lessons/KM2-DEV-PREVIEW.md](lessons/KM2-DEV-PREVIEW.md).
The third, **KM3 "Do it again"** (a first look at repetition: Repeat Step
two or three times, then Wave), is in the same preview too (31 October
2026, for owner review):
[lessons/KM3-DO-IT-AGAIN.md](lessons/KM3-DO-IT-AGAIN.md) and
[lessons/KM3-DEV-PREVIEW.md](lessons/KM3-DEV-PREVIEW.md).

## Audience and experience

For children aged 5–6 having their first coding experience, with parent guidance
and support. Preserve the main system's Languages, Lessons, Help and Profile,
editor/learning/output surfaces and access to C++, Python, JavaScript and C#.
Introduce tools gradually through tutorials rather than showing every control at
once. Use child-friendly explanations, colourful scenes, pixel characters,
expressions, dances and purposeful animations. Keep the same truthful language
semantics, catalogue separation and distinction between Explain and Run.

Start with picture instructions and guided manipulation where appropriate;
reveal real source progressively. Availability of four programming languages does
not require a child to learn four syntaxes. A selected programming language stays
consistent throughout an activity. Voice/natural-language selection is independent
from programming-language selection.

## Teaching contract: teach before asking

Introduce → explain → demonstrate → practise together → try a familiar task.
Every lesson must declare prerequisite concepts and controls, new concepts,
examples, demonstrated steps, guided practice, independent task and recovery help.
Before asking a child to use a concept OR button, teach and demonstrate it. An
independent task must not introduce an untaught requirement. Offer replay and help
without punishment. Long theory belongs in optional detail or parent guidance.

Teach device actions too: tap/select, place, move, remove, Play, Stop and replay.
Provide alternatives to dragging where practical. Do not equate difficulty using
a control with misunderstanding code. Keep each instruction short and actionable.

### Debugging specifically

Explain what a bug is and what debugging does before any debugging assignment.
Demonstrate a mistake, replay what happened, explain why it differs from the goal,
show a correction and practise together before a similar independent example.
Distinguish wrong results from errors that prevent execution. Explain that the
computer could not understand/complete an instruction when that is the cause;
no mysterious character is blocking or punishing the child.

## Short feedback policy (owner correction)

Default child feedback is brief, generic and friendly. Do not build default
messages around a particular rabbit, robot or scene. Examples:

- Retry: “Oops! Let’s try again.”
- Help: “Let’s look together.”
- Replay: “Let’s watch it again.”
- Success: “You did it!”
- System failure: “Something went wrong. Let’s restart.”

A retry must offer a taught next step, replay or help; do not trap the child in
blind retries. Longer causal explanation is available through Show me/narration
or parent guidance. System faults must never be presented as the child's mistake.
Short feedback does not replace teaching why something happened.

## Parent involvement and paid content

A few initial levels are free; later content is planned to be paid. Exact free
level count, price, purchase model and payment provider remain undecided. Free
content should form a coherent introductory experience. Keep pricing, upgrades,
checkout and all purchase consent in an adult area. Explicit parent consent is
required before payment. Child interactions cannot authorize charges. No
character pressure, lost rewards or streak threats tied to payment.

Parent onboarding explains how to support the first experience. Lesson guidance
includes today's concept, a useful question, a hint to offer and a small offline
activity. A parental gate and transaction consent are different things; design
both before paid functionality. No checkout is implemented here.

## Folder ownership

- [lessons/](lessons/README.md): teaching sequence, prerequisites and original activities.
- [languages/](languages/README.md): programming-language adapters/catalogue references.
- [locales/](locales/README.md): natural-language narration, text and parent guidance.
- [animations/](animations/README.md): dedicated pixel-animation production area.
- [characters/](characters/README.md): character designs and continuity references.
- [parent-guide/](parent-guide/README.md): adult guidance and consent requirements.
- [Research and validation](RESEARCH-AND-VALIDATION.md): sources and recommendations.

## Acceptance requirements for future implementation

- Every unfamiliar concept/control is taught before independent use.
- Debugging has demonstration and guided correction before assessment.
- Child feedback is short; longer help is reachable and understandable.
- Parent support is available; paid actions require adult consent.
- Programming language and spoken language never silently substitute for each other.
- English, French, Hindi and Russian resources are maintained separately and reviewed.
- Navigation/tools remain available but are introduced progressively.
- Animation has consistent pixel design, replay/quiet/reduced-motion support.
- Learning checks distinguish guided completion from independent understanding.
- Parents and children evaluate the first complete lesson before large-scale production.

No claim of superiority, validated learning outcomes or regulatory compliance is
made by this specification. The aim is to demonstrate teaching quality through
observed understanding, not screen time or decorative feature count.
