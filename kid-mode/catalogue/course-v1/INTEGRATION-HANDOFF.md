# Integration handoff — content only

The owner requested the entire catalogue package. This commit supplies authorship, not authorisation to replace the app's live pilot, build every chapter at once, merge or deploy.

## Files and identity

- Keep current app lessons separate until a reviewed chapter is explicitly selected for integration.
- Adapt `iseecode.kiddy-authoring/1` into the running engine schema; never import arbitrary records as executable instructions.
- IDs: language prefix, chapter, micro-lesson and message. Revision is 1 for this first course draft. Earlier P01 IDs remain historical; do not alias old audio automatically to new text.
- English only. A language catalogue is a programming language, not a spoken-language translation. No French/Hindi/Russian translation is claimed.

## State model

Track chapter, micro-lesson, message reveal position, current task, source/input revision, history, pause state and focus target separately. Tapping reveals one message, not task success. Advancing through a chapter does not establish understanding. A teacher can choose a starting point after reviewing prerequisites; no automatic proficiency claim.

Required actions use allow-listed targets and production APIs: focus editor, edit, run, inspect Output, Explain, enter prepared Program input. No test hooks, arbitrary eval, guest-source execution inside a recogniser or DOM code injected into the page.

## Recognition and safe edits

For each task, implement a small explicit recogniser from the example and permitted variation. Accept equivalent syntax when it can establish the target skill. If not, retain the code and offer honest help. The prose variation field is an author requirement, not an already implemented validator.

Do not load examples until the child chooses the action. Use a dedicated lesson document or a consented practice copy. Respect document limits, undo history and competing runs. A tutorial-driven focus or source highlight is not a debugger trace. Replay does not perform side effects again.

Never count a stale run from a different document/source/input revision. After edits, reflect the application's stale-output/explanation state. Keep actual successful stdout and diagnostics, not `expectedStdout` masquerading as a run.

## Branches

- Success on recognised current task → action-to-result echo, then personal variation.
- Valid different result → compare with intention; no fabricated syntax error.
- Recognised actual error → supported child help plus real Technical details.
- Outside recognition → preserve and explain limitation.
- System failure → infrastructure wording and recovery, not blame.
- Stop/pause/exit → cancel pending transitions; never auto-run on resume.

## Presentation

Use the existing messenger Chat, title/subtitle and replay/pause/exit icons. Characters retain owner designs and equal scale. Idle garden and active teaching are exclusive. Summary can show concise source-linked review but must preserve freshness. No permanent chibis outside lessons except the separate decorative idle scene.

Show a current focus excerpt for longer programs, with the complete source still inspectable. C++ includes/main and C# type/setup punctuation must not disappear from the child's explanation. Add a replayable scaffold explanation before asking for an edit.

## Audio and cards

Recordings are pending. Use captions. Optional read-aloud TTS was discussed as a proposed implementation change and is not supplied here. Do not add a voice or transmit text to a service without an explicit implementation scope. Stable IDs do not establish that a recording still matches a changed caption.

Cards describe encountered vocabulary, not mastery. No collection persistence, streak or account. The local grown-up review uses actual source and matching result, with stale status retained. No upload or message is sent.

## Runtime gates

- Python: verify each integrated example in the actual vendored Pyodide version, including input behaviour.
- JavaScript: verify in QuickJS, not only Node. No DOM, prompt, timers, network or page access.
- C#: all native sample executions remain pending in this environment; run them with the repo-supported .NET version before availability.
- C++: Explain-only. Native g++ teacher results do not unlock Run.
- JS event chapter: blocked until a separate DOM lab is deliberately designed and verified. HTML snippets are not executable QuickJS examples.
- Normal explanation coverage of extension syntax is not assumed. Document fallbacks rather than labelling them complete.

## Required validation per integrated chapter

Actual supported example output and common errors; accepted variants; input/source stale results; task gates; keyboard/touch; replay without duplicate work; pause and route cleanup; media failure; narrow layouts; enlarged text; themes/high contrast/reduced motion; actual recording/caption match when supplied. Family observation and accessibility review remain separate evidence.
