# Attention, engagement and validation for Kiddy Mode

Recorded 1 November 2026 (Mauritius), following the owner's request to apply
the attention/design review and proceed to the next development stage.
Applies to the corrected real-workspace product in [README.md](README.md).

## Scope and limits

This is a research-informed design brief, not a validated learning intervention.
Preschool attention studies, reading experiments, app evaluations and professional
guidance inform decisions; none establishes that this coding interface teaches
five-year-olds effectively. No universal attention duration, ideal colour ratio,
specific font or optimum lesson length is established here. CoComelon-inspired
colour energy is an owner preference, not evidence of better learning.

The withdrawn card/walking curriculum stays withdrawn. Keep the real editor,
Output, Live meaning and Walkthrough. Do not use evidence about other products
as permission to replace them with a game.

## Evidence and interpretation

| Source | What it supports | Limit on applying it here |
| --- | --- | --- |
| Ruff, Capozzoli & Weissberg (1998), [Age, individuality, and context as factors in sustained visual attention during the preschool years](https://pubmed.ncbi.nlm.nih.gov/9597356/), DOI 10.1037/0012-1649.34.3.454 | Three preschool studies found attention differed with context, task demands and children's interest/ability. | Do not calculate a fixed lesson deadline from age. These tasks were not coding lessons. |
| Eng, Godwin & Fisher (2020), [Keep it simple: streamlining book illustrations improves attention and comprehension in beginning readers](https://pubmed.ncbi.nlm.nih.gov/33083007/), [paper](https://doi.org/10.1038/s41539-020-00073-5) | In first/second-grade reading experiments, extraneous illustration details attracted gaze away from text and hindered comprehension. | Supports caution about unrelated decoration, not a ban on colour, pictures or chibis. Reading is not coding. |
| Eng et al. (2021), [The Optimal Amount of Visuals Promotes Children's Comprehension and Attention](https://escholarship.org/uc/item/1131r9kf) | The reported reading experiment favoured text with relevant illustrations over extraneous-detail and text-only conditions; removing irrelevant details did not reduce enjoyment. | Conference research on reading materials; motivates testing purposeful visuals, not a proven interface prescription. |
| Meyer et al. (2021), [How educational are 'educational' apps for young children?](https://pmc.ncbi.nlm.nih.gov/articles/PMC8916741/), DOI 10.1080/17482798.2021.1882516 | Evaluated 124 apps using active, engaged, meaningful and socially interactive learning criteria. Mental engagement is distinct from merely interacting with a screen. | App-content evaluation, not a trial proving one design causes learning. |
| NAEYC & Fred Rogers Center (2012), [Technology and Interactive Media as Tools in Early Childhood Programs](https://www.naeyc.org/sites/default/files/globally-shared/downloads/PDFs/resources/topics/ps_technology.pdf) | Professional guidance favours intentional, active, creative and shared use of media. | Guidance for early-childhood programs, not a product endorsement. Recorded characters do not replace a responsive adult. |

## Project decisions, inferred from evidence and the owner's direction

These are design requirements to evaluate, not direct experimental findings.

- Keep the vivid K1 palette as the working baseline; this is not final visual
  approval. Keep source, explanations and actual output on clear work surfaces.
- Use consistent colour roles (blue: code; green: understanding; yellow: current
  guidance). Keep a single instructional focus rather than several flashing
  targets. Never make colour the only cue.
- A blank editor needs a clear, optional entry: **Start your first lesson:
  Make Python say hello**. Starting it creates/reuses only an eligible empty
  document through normal APIs; existing source is never silently replaced.
- Selecting Kid alone does not silently switch programming language, create a
  document, run a program or start a tutorial. Python is chosen only when the
  learner explicitly starts the Python lesson.
- Distinguish a tour of the workspace from learning code. Do not relabel the
  existing tour as a coding lesson. Keep all familiar navigation available.
- Use short explanations paired with the relevant source span. Teach terms such
  as editor, cursor, quotes, string and parentheses when they become useful.
  The technical fallback stays honest and visibly labelled.
- Organise the pilot around goal -> demonstration -> explanation -> prediction
  -> actual runtime result -> personal edit -> reflection. Integrate these into
  the existing K2 sequence rather than adding redundant screens.
- Caption-only K3 uses learner-paced groups of lines. No caption expires or
  advances merely because an estimated reading time elapsed. Continue is
  navigation, never evidence of understanding. Do not require a tap for each
  of the 58 main-path lines.
- When an action is requested, wait for the relevant source/Explain/Run event.
  A successful run demonstrates behaviour, not comprehension or mastery.
- Invite personally meaningful messages, such as an animal sound, accepting
  several reasonable strings. A computer cannot verify the learner's real
  favourite animal or whether a thought prediction was understood.
- Ask a prediction before execution and allow thinking time without a timer or
  forced typed answer. Let the learner inspect the actual output afterwards.
- Pause, replay, help and exit are always available. Editing belongs to the
  learner; a demonstration cannot resume by overwriting their intervention.
- In K4, recorded dialogue and captions follow lesson/source state, with no
  overlapping queue. In K5, characters act only in relevant teaching space and
  settle during reading/editing. Neither stage is part of K3 implementation.

## Formative family review (not performed)

After a working pilot, invite a small parent-supported usability trial with
appropriate consent. Explain that its purpose is to improve the experience,
not diagnose attention or establish educational effectiveness.

Observe manually:
1. Can the learner locate the lesson entry and the next useful action?
2. Can they identify the message being discussed in the source?
3. Can they anticipate a fresh example before pressing Run?
4. Can they change the message and relate the result to that change?
5. Can they recover using a hint without the adult doing all of the work?
6. Do narration, text or decoration distract from the current coding task?
7. Can the learner pause or finish without pressure?

Note assistance needed, confusing wording and apparent control difficulty.
Do not infer ability from speed, reading fluency, motor difficulty, silence,
click counts or completion. Do not record names, voice/video, answers, timestamps
or new analytics in the app as part of this brief. Any later research/data
collection proposal needs a separately defined scope.

Family trials, screen-reader checks, real devices and final owner visual review
remain unperformed unless an actual subsequent record documents them.

## Next stage

The owner authorised progression to **K3 implementation for review**.
This authorises building a development pilot, not final acceptance of K1,
every K2 line, a recorded voice, character casting, merging or deployment.

Follow [K3-IMPLEMENTATION-BRIEF.md](K3-IMPLEMENTATION-BRIEF.md) and the existing
[K3-HANDOFF.md](K3-HANDOFF.md). Where earlier timing/cancellation suggestions
conflict, the implementation brief controls.
