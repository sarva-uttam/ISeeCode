"""Generate indexes and shared editorial records from the chapter source."""
import csv, io, json, pathlib, collections
ROOT=pathlib.Path(__file__).parent
BASE=ROOT/'package/kid-mode/catalogue/course-v1'
source=json.loads((BASE/'authoring-source.json').read_text())
chapters=source['chapters']
def put(p,s):
 f=BASE/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(s)

intro='''# Kiddy Mode — complete four-language authoring package, revision 1

Written 4 November 2026 (Mauritius). **First complete content draft for editorial review. Not owner-approved, recorded, integrated or family-tested.**

This package follows the owner's chapter → micro-lesson → small sub-section structure. It replaces the earlier 27-lesson outline as the current full-course authoring proposal. It does not replace the running Python pilot's content automatically.

## What is here

- 46 complete chapter records: ten core chapters in each of four languages, plus six language-specific extension chapters.
- 230 micro-lessons, five per chapter, each with three presentation sub-sections.
- Bwoo/Bloo scripts, exact example source, expected results, permitted task variations, help/recovery, word cards, recording IDs, teacher notes and lifecycle requirements.
- Exact recording inventories per language. All recordings are pending; captions are the available authored medium.
- A metaphor register and pairing rule, common error wording and an integration handoff.
- Native teacher-execution evidence and explicit verification gaps.

All scripts are written, including gated extensions. “Complete draft” describes authorship, not teaching effectiveness or readiness to ship. Repeated format is intentional; topic questions, examples and tasks differ. Language-specific syntax needs its own extra explanation beats rather than being hidden behind an analogy.

## Start here

1. [Teacher guide](TEACHER-GUIDE.md)
2. [Metaphor register](METAPHOR-REGISTER.md)
3. [Error and feedback rules](ERRORS-AND-FEEDBACK.md)
4. [Integration handoff](INTEGRATION-HANDOFF.md)
5. [Review checklist](REVIEW-CHECKLIST.md)

## Language books

'''
for lang in ['python','javascript','csharp','cpp']:
 cs=[c for c in chapters if c['languageId']==lang]
 intro+=f'- [{lang} book and chapter index]({lang}/README.md): {len(cs)} chapters / {len(cs)*5} micro-lessons; [recording inventory]({lang}/RECORDINGS.csv).\n'
intro+='''
## Source of truth

[tools/build_catalogue.py](tools/build_catalogue.py) contains the authored seed material and language-specific source construction. Chapter JSON, readable Markdown and recording lists are generated views. Change seed text intentionally, increment the editorial revision and regenerate all views together. Do not hand-edit one recording list independently. The builder also emits an aggregate authoring-source.json locally for validation; this redundant aggregate is not tracked in the repository.

Authoring schema: `iseecode.kiddy-authoring/1`. This is **not** the running app's lesson schema. No app imports this package. Integration must adapt a reviewed chapter through existing production APIs.

To reproduce in a separate scratch/output directory, run the included tools in order:

```sh
python tools/build_catalogue.py
python tools/verify_catalogue.py
python tools/build_support.py
```

These scripts write a separate `package/` directory next to themselves. They do not overwrite app code. Verification expects Python, Node and g++ installed. C# execution is explicitly unverified without a .NET compiler. A missing verification tool must be reported, never treated as a pass.

## What this does not add

No app runtime change; no catalogue entry unlocked; no new voice; no TTS integration; no social sharing; no account; no stored reward collection; no new analytics; no merge or deployment. The idle garden remains a separate presentation feature.

## Verification limits

Read [VERIFICATION.json](VERIFICATION.json) for per-source hashes and captured stdout. Native Python and Node are teacher checks, not substitutes for Pyodide and QuickJS browser checks. Native C++ evidence does not create C++ browser execution. C# requires .NET verification. The JavaScript event chapter requires an external DOM lab and remains blocked in the present runner.

The current app's normal explanation catalogues may not recognise every extension construct. Integration must show an honest fallback, never label unrecognised code as a child's mistake. No family trial or screen-reader observation has been done.
'''
put('README.md',intro)

names={'python':'Python','javascript':'JavaScript','csharp':'C#','cpp':'C++'}
for lang,name in names.items():
 cs=[c for c in chapters if c['languageId']==lang]
 text=f'# {name} — chapter book\n\nRead the [teacher guide](../TEACHER-GUIDE.md) first. These are authored scripts, not playable app entries.\n\n'
 text+='| Chapter | Title | Micro-lessons | Readiness |\n|---|---|---|---|\n'
 for c in cs:
  file=next(p.name for p in (BASE/lang).glob(c['id'].split('.')[1]+'-*.md'))
  extra=int(c['id'].split('C')[-1])>10
  gate='Extension: explicit readiness review' if extra else 'Core: previous chapters with support'
  if c['id']=='JS.C12':gate='Blocked in current runner: DOM lab required'
  text+=f'| {c["id"]} | [{c["title"]}]({file}) | 5 | {gate} |\n'
 text+='\n## Full small-lesson sequence\n\n'
 for c in cs:
  text+='### '+c['id']+' — '+c['title']+'\n\n'
  for ml in c['microLessons']:text+='- '+ml['id']+' — '+ml['title']+'\n'
  text+='\n'
 text+='## Teaching boundary\n\n'
 text+= {'python':'Input is taught only after names and ordered execution. The Program input is prepared before Run; no interactive chat prompt is simulated.\n', 'javascript':'No browser document, prompt, page events, network or timers exist in this QuickJS runner. The object chapter uses ordinary JavaScript. The event chapter is fully scripted for future DOM-lab review, not available execution.\n','csharp':'The top-level program form is deliberate. Type declarations, capitalization, semicolons and braces need their own replayable beats. Native C# verification remains pending because this authoring environment has no .NET SDK.\n','cpp':'Every child action uses prediction and Explain. Complete examples retain includes and main. Native teacher stdout is evidence about the source, not an app run. Pointer lessons use only valid targets and guarded null checks; never provoke undefined behaviour.\n'}[lang]
 text+='\n[Recording inventory](RECORDINGS.csv). Audio remains pending.\n'
 put(lang+'/README.md',text)

put('TEACHER-GUIDE.md','''# Teacher guide and operational template

## Child first

Assume no coding vocabulary. A grown-up may read, translate aloud or help type. Support does not turn participation into failure. Do not require a personal name, address, account or other private information; fictional pet names work.

Bwoo is a patient teacher. Bloo asks sincere questions. Neither is foolish. No smart jokes, compulsory silliness, printer puns or snake jokes. The child must have time to think before Bloo supplies a demonstration prediction. Invite a prediction first; the current scripts use the child-facing action prompt for this purpose.

## One small visit

Each chapter has five micro-lessons. Each micro-lesson has three sub-sections: look and wonder; try and check; personalise and recap. Each contains multiple short messages revealed individually. It is not a three-screen slide show with a paragraph dumped on each screen.

Use the seven-question checklist across the chapter: what, why, where, how, when, what if, can I try? Do not repeat all seven as a ritual in each small visit.

No enforced duration. Adult estimates guide planning only. Readiness is observed through supported prediction and code discussion, not an age label, speed, click count or a completion flag. Taking several days is allowed.

## Chapter card

Each JSON card records language, title, big idea, prerequisite, estimate, mapped normal topics, interaction type, runtime boundaries and teacher check. Extension chapters require an explicit readiness check. They do not auto-unlock after the last core click.

## Tone and vocabulary

Short sentences by default, accurate explanations before rigid word counts. Concrete contexts use pets, greetings, small counts and familiar actions. Each bubble has one main job. A long setup note is for the teacher, not a spoken paragraph.

Introduce real terms alongside friendly descriptions. print is a built-in function in Python; console.log is a host-provided method; Console.WriteLine is a static method; std::cout is a stream. Never label all four “keywords” or “functions”.

Word cards explain vocabulary; they are not achievement badges. Their programming category is distinct from grammatical part of speech. Show cards introduced in the current beat, with earlier ones available through the glossary. No constant card-drop animation is required.

## Source, action and evidence

Present a full correct program, with a focused excerpt for the current idea. For long C++/C# scaffolds, keep the full source inspectable while showing a smaller focus view; never pretend the excerpt alone is a runnable program. Setup symbols can be revisited rather than memorised on first encounter.

Read → predict → try → inspect → explain the connection. On Run-capable languages use actual results for the current document/source/input revision. On C++ use predicted output clearly labelled, and the real Explain request. Explain is not execution or a debugger trace.

An empty successful output can be correct: definition-only functions, false if without else, zero repetitions or an empty message. Never call every silent result a failure. A valid outside-scope program is not wrong; preserve it and offer general help or teacher review.

The “make a small change” section is not mandatory answer matching. Accept supported equivalent syntax and personal text. Task recognisers must check the target skill, not compare a whole program string. When they cannot establish the target skill, retain work and say so honestly.

## Breaking and fixing

Every language's opening chapter includes an isolated one-quote repair. Later chapters include valid-but-unexpected examples (name spelling, compared value, missing call) rather than a forced syntax error in every visit. Additional error cases are in the shared error guide.

Ask before inserting a broken example. Use a separate practice copy, preserve undo and never mutate unrelated work. Never demonstrate undefined behaviour, run a deliberately endless loop, allocate huge memory or use scary red alarms as a reward trigger.

## Visuals and controls

Code left approximately 35%, Chat right approximately 65%. Idle Chat has the decorative garden and catalogue button. Active teaching replaces it with the title, subtitle, half-body Bwoo/Bloo, messenger history and replay/pause/exit icons. Characters appear only while teaching is active; idle garden characters are a separate decorative exception.

Chat bright during conversation. Real target plus Chat bright for tool instruction. Editor bright for typing. Actual Output bright after a result. Pause/exit removes the attention layer. Dimming must not create a keyboard trap. Contextual introductions replace a separate Kiddy Tutorial button.

One deliberate tap reveals one message. No reading timer. Provide a discoverable keyboard Next control or focused equivalent. Scrolling, selecting text and clicking controls never advance. Required tasks cannot be skipped by tapping Chat. An explicit supported skip for an optional section must not claim that its skill was demonstrated.

Replay repeats words, not execution, document creation or edits. Pause preserves position and quiets media. Exit preserves documents/source/output and restores idle Chat. No stranded listeners, video playback or dimmers.

## Visual and accessibility targets

Use existing fonts and tokens; child dialogue should normally be around 18px or larger with comfortable line spacing. These are design targets, not a replacement for zoom and device checks. Code text respects user settings. Do not force Light mode or overwrite theme preference. Dark, System, high contrast and forced colours remain supported.

Text belongs on quiet readable surfaces; never directly on busy moving artwork. Aim for readable contrast (normal text at least 4.5:1, honour any stronger existing app requirements). Names and labels identify speakers as well as colour. Use real interface pointers rather than decorative screenshots where possible. Honour reduced motion. Touch controls should be generous; preserve existing stronger target-size requirements.

No flashing, autoplay speech queue or busy background during typing. Audio is never required to proceed. TTS is proposed future capability, not claimed supplied. Recorded messages need stable IDs, captions and owner-confirmed voice/name pronunciation. A sound or wave is optional and must correspond to an available asset.

## End of chapter

The local “Today I met” card shows actual code and matching result or explicitly labelled C++ prediction. It lists encountered vocabulary, not “you mastered this”. Replay does not wipe a creation. Show a grown-up is local on-screen review, not uploading. Next navigates only to an implemented chapter.

No streaks, scoreboards, public profiles, accounts, automatic uploads or new progress persistence in this package. A future save/resume design needs explicit behaviour and tests; protecting existing source is required now.

## Applying the owner's 100 rules

Keep the intent: readable, concrete, active, accessible, kind. Resolve conflicting prescriptions explicitly: no mandatory joke; no compulsory animation/reward per screen; no artificial task every fixed number of seconds; no rigid universal attention span; no automatic storage or sharing; no universal huge green Run overriding established semantics; no false C++ execution. Introduce concepts at a supported pace, with language-specific setup. The six-rung ladder is a flexible teaching aid, not a block-programming product requirement.
''')

put('METAPHOR-REGISTER.md','''# Metaphor register and pairing rule

Every analogy must appear beside its real term and exact source example in the same small lesson. It is never the only definition. Authors check this register before adding or extending one.

| Friendly description | Real concept | Concrete example | Limits | First use / later wording |
|---|---|---|---|---|
| A named helper | Function or method | greet() calls a defined body | Not all functions are built in, and not all return a value; print is not the name of every language's output operation | Core C08; say definition, call, parameter and return as each is introduced |
| A label for a value | Python name binding | pet = "cat" | Not a literal physical box; aliases and mutable objects need reference explanations later | Core C03; say name refers to a value |
| A path through a choice | Conditional branch | if / else | Not a separate location or simultaneous execution of both paths | Core C05; use branch and condition |
| A turn around a repeated task | Iteration | loop body shown once per turn | Loop headers and stopping rules are real code; never use animation to invent execution | Core C06; say iteration and termination check |
| A description used to create an object | Class | new Pet() | Not a magical recipe that runs all methods; fields and references have language-specific semantics | C# C12; say class, instance and reference |
| A link drawn to a target | Pointer illustration | int* place = &apples | Not a safe treasure map to arbitrary memory; lifetime and null matter. Never draw an invalid target as safe | C++ C11; say address, pointer, dereference |

Not adopted as definitions: “magic word”, quote jackets, parentheses as hugging arms, variables as universal containers, JavaScript as a puppy, C++ as a race car. A decorative motif may exist, but cannot carry the technical explanation.

To add a metaphor, record language scope, real term, complete example, boundary and later precise wording. Reject a comparison when its boundary needs more explanation than the concept itself.
''')

put('ERRORS-AND-FEEDBACK.md','''# Error and feedback catalogue

## Two layers, one truth

Show the supported child explanation first. Keep the exact engine/compiler diagnostic under Technical details. Never replace the actual error with an authored fake traceback. Engine wording, line numbers and underline positions vary; do not hard-code them as universal facts.

Source inspection and actual error category must support a specific diagnosis. A generic pattern such as “there is only one quote character” is insufficient: escaped quotes, comments and apostrophes can be valid. Use the existing lexer/parser where suitable. Unknown changes get the generic path.

| Trigger, confirmed against current source/result | Child wording | Next step | Important limit |
|---|---|---|---|
| Supplied missing-quote practice source | “Our message needs a quote mark at each end. Let’s look for the missing one.” | Insert the quote before existing closing punctuation | The bracket inside an unterminated string is not yet parsed as the call terminator |
| Missing closing round bracket supported by parse result | “An opening round bracket needs its closing partner. Let’s check this instruction.” | Highlight the matching pair in the source | Do not diagnose a missing bracket merely from a quote error |
| Curly quote delimiters with supporting diagnostic | “These curly marks do not work as quotes here. Try straight quote marks.” | Show the two exact straight delimiters | Curly punctuation inside a valid string is not itself an error |
| Undefined name with matching current name lookup | “This name has not been given a value here. Let’s check its spelling.” | Compare declaration/binding with use | Name scope, timing and shadowing can matter; do not always insert a declaration |
| Python indentation parse problem | “These lines need to line up for this group. Let’s compare them.” | Show intended block against current source | Indentation also carries meaning when valid; not all spacing surprises are syntax errors |
| C#/C++ missing semicolon supported by compiler | “This instruction needs its ending semicolon. Let’s find its end.” | Highlight only the relevant statement | Not every closing brace requires a semicolon; class definitions differ across languages |
| Wrong-case method name confirmed | “This name needs the same capital letters as the example.” | Compare exact spelling | print, console.log and Console.WriteLine have different exact spellings |
| Python EOFError at input | “There is no next input line. Add an answer in Program input before trying again.” | Keep source; edit prepared input | A supplied blank line is different from exhausted input |
| C# ReadLine returns null | “There is no next input line. This example checks for that.” | Follow null branch | This is a return value, not automatically an exception |
| Valid false condition or zero loop count | “This check did not choose the message. Let’s look at its value.” | Inspect condition/count | No output may be correct; do not show a syntax error |
| Function defined but not called | “The helper is ready, but no call asks it to work yet.” | Find or add the intended call | Valid silent program; no fake runtime error |
| Current code outside lesson recognition | “This lesson cannot explain this change yet. We can keep your code and look together.” | Preserve work and show normal fallback | Never call valid unfamiliar syntax wrong |
| Stop | “You stopped the program. You can try again when you are ready.” | Leave code and last result clearly labelled | Do not silently restart |
| Runtime load/system failure | “The coding tool could not finish. This is not a mistake in your code.” | Retry where supported or exit | Do not use this for actual learner syntax/runtime errors |

## Generic fallback

“The tool reported a problem with this example. Let’s look at the details together.”

For C++ in ISeeCode, do not imply any compiler diagnostic was observed: use “Let’s inspect this source together.” Teacher-native diagnostics remain in teacher evidence only.

## Help ladder, learner-controlled

1. Restate the intended small goal and highlight the relevant source.
2. Compare with a separate worked example.
3. Offer to demonstrate on a separate copy, with permission.

No timed escalation, compulsory fix, failure counter or deletion of child work. A valid-but-unexpected result is discussed against the child's stated goal, not treated as a language error.

## Recording records

Each micro-lesson contains stable help/feedback IDs in its source and recording inventory. The table here is the editorial decision guide, not an extra set of untracked runtime messages. During integration, any additional rendered caption must receive an ID and inventory entry.
''')

put('INTEGRATION-HANDOFF.md','''# Integration handoff — content only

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
''')

put('REVIEW-CHECKLIST.md','''# Editorial review checklist

No boxes are marked as owner/family acceptance. This is the checklist to use before implementation/publishing each chapter.

- [ ] One clear big idea and small prerequisite chain.
- [ ] Questions make sense to a first-time coder; no technical joke needed.
- [ ] Each unfamiliar term and notation has a concrete example and explanation.
- [ ] Real term accompanies any approved metaphor; limits agree with register.
- [ ] Code is complete for its language; visible excerpts are not falsely labelled complete.
- [ ] Every required action has permitted alternatives and a recoverable fallback.
- [ ] A child can pause, replay, exit or ask for help without losing work.
- [ ] Taps and time do not stand in for comprehension or coding actions.
- [ ] Errors preserve actual diagnostics and use only supported specific diagnoses.
- [ ] Output is real current execution where supported; C++ predictions are labelled.
- [ ] Every rendered message/card has a stable ID, caption and recording status.
- [ ] No unrecorded voice is claimed available.
- [ ] No scores, streaks, mastery claims, compulsory confetti or automatic sharing.
- [ ] New grammar in C#/C++ and loop headers has its own replayable explanation.
- [ ] Extension readiness is reviewed rather than assumed from age or clicks.
- [ ] Current app runtime and normal explanation recognisers support the intended path or expose honest limits.
- [ ] Real-device, family and screen-reader observations are recorded separately from automated checks.

## Review record template

Chapter/revision; reviewer; observed setup; what the child predicted/changed; adult assistance; confusing word or action; actual result; proposed revision; verification required. Record only with appropriate permission; do not add child-identifying data or background tracking as part of this catalogue.

## Known first-draft limits

C# execution is pending. Browser-runtime checks are pending for all newly authored chapters. JavaScript events require an unavailable DOM lab. Input and extension constructs may exceed current child-friendly explanation mappings. The 15–25 minute chapter estimate has not been validated with families. This first draft requires read-aloud and learner review before any educational-effectiveness claim.
''')

# Global glossary is generated from the exact word-card records, preserving language scope.
gloss={'schema':'iseecode.kiddy-glossary/1','status':'draft; all audio pending','languages':{}}
for lang in names:
 terms=collections.defaultdict(list)
 for c in chapters:
  if c['languageId']!=lang:continue
  for ml in c['microLessons']:
   for w in ml['wordCards']:terms[w['term']].append(dict(definition=w['definition'],category=w['category'],firstUse=ml['id'],recordingId=w['recordingId']))
 gloss['languages'][lang]=dict(terms)
put('GLOSSARY.json',json.dumps(gloss,ensure_ascii=False,indent=2)+'\n')

# Shared UI messages are exact captions, separate from the chapter dialogues.
ui=[('next','Interface','Next'),('tap','Interface','Tap here to continue'),('turn','Interface','Your turn'),('replay','Interface','Read again'),('pause','Interface','Pause lesson'),('resume','Interface','Keep going'),('exit','Interface','Leave lesson'),('keep','Interface','Your code will stay here.'),('ready','Interface','The coding tool is getting ready. You can wait or leave.'),('details','Interface','Technical details'),('again','Interface','Play again'),('grownup','Interface','Show a grown-up'),('finish','Interface','Finish'),('review','Interface','Today I met'),('latest','Interface','Latest message'),('skip','Interface','Leave this step for later')]
shared=[dict(id='KID.UI.'+key,speaker=sp,caption=caption,recordingId='KID.UI.'+key,audioStatus='pending') for key,sp,caption in ui]
put('SHARED-MESSAGES.json',json.dumps(shared,ensure_ascii=False,indent=2)+'\n')
stream=io.StringIO();w=csv.writer(stream);w.writerow(['recording_id','speaker','caption','status'])
for m in shared:w.writerow([m['id'],m['speaker'],m['caption'],'pending'])
put('SHARED-RECORDINGS.csv',stream.getvalue())

coverage='''# Traceability to Normal catalogue and the owner proposal

Kiddy has its own progression and scripts; these links are content coverage, not shared lesson routes. Each mapping applies to all four programming languages unless stated otherwise.

| Existing Normal topic ID | Kiddy core chapters | Scope |
|---|---|---|
| code-structure | C01, C02, C09 | Instructions, order, expressions versus statements, groups |
| parts-of-code | C01, C02, C03, C09 | Names, literals, punctuation, operators and reserved words introduced in context |
| variables | C03, C07 | Values, kinds, names and collections |
| assignment | C04, C07 | Later assignment, current values and item changes |
| conditions | C05, C10 | Comparisons, branches and intentional outcomes |
| loops | C06 | Fixed repetition, counts, zero-based indexing, visiting items and bounded while |
| functions | C08, C09 | Definition/call, arguments/parameters, return versus output and local names |
| program-structure | C09, C10 | Setup/entry, groups, calls and a complete personal program |

## Language-specific extensions

| Language | Chapter | Why separate |
|---|---|---|
| Python | C11 Input | Names/order first; prepared standard input is not live chat |
| C# | C11 Input | ReadLine, null and explicit handling need their own steps |
| C# | C12 Objects | Class, instance, field, reference and instance method need readiness |
| C++ | C11 Pointers | Address/dereference/null only; no arithmetic, allocation or undefined behaviour |
| JavaScript | C11 Objects | Named properties and shared references differ from arrays |
| JavaScript | C12 Events | Complete future lesson scripts, blocked in current console-only runner |

The earlier 10-chapter motif names (snake, wizard, race car, puppy) are not adopted as definitions. No child must learn all four languages. The core uses a personal pet-greeting project rather than promising a DOM game, live quiz input or Unity scene. Broader applications can follow once their environment and prerequisites are verified.

## Not a claim of complete language coverage

This is the full first-course authoring package, not every feature of Python/JS/C#/C++. Advanced libraries, concurrency, inheritance, pointer lifetime management, exceptions and browser-game rendering are not silently included. Every topic in the existing eight-topic catalogue is mapped at introductory depth; that does not claim every advanced Normal catalogue distinction is taught here.
'''
put('TRACEABILITY.md',coverage)
print(json.dumps(dict(supportFiles=14,chapters=len(chapters)),indent=2))
