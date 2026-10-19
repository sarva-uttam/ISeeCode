# Acceptance criteria

These are implementation checks. Use behavioural tests for correctness and
browser/visual checks for layout and accessibility. A ticked box means the whole
requirement was verified on the feature branch, with its evidence noted. It is not
a deployment or owner sign-off. Partial progress is noted under unticked boxes.

## Review summary (DESKTOP-ACCEPTANCE-REVIEW, 19 October 2026)

Reviewed against `feature/beginner-companion-v1` at `ef73424` (DESKTOP-ACCESSIBILITY), whose
full browser suite passed 640 of 640 in desktop Chromium 153 and Firefox 157 on Linux (WSL2).
**How things were verified:** by the automated tests named under each
criterion (written with the implementation, not by an independent tester) and
by the documented manual checks; nothing has had an independent review, and
nothing has been deployed. A test count alone ticked nothing: each ticked box
was checked against what its tests actually assert.

| Status | Count | Criteria |
|---|---|---|
| Verified | 31 | LANG-01–07, EXP-01–06, EXP-08, TERM-01–05, TERM-09, UX-01–07, RUN-01–04 |
| Partially verified | 7 | EXP-07, TERM-06, TERM-07, TERM-08, RUN-06, RUN-07, RUN-08 |
| Not implemented | 0 | — |
| Explicitly deferred by the owner | 0 whole criteria | Parts of TERM-06/07 (real touch, phones), RUN-06/07 (WebKit/Safari, devices, interactive input) are deferred with mobile work (release plan section 4) |
| Awaiting an owner decision | 3 | RUN-05 and RUN-09 (written for the retired teaching interpreter; revisions proposed below), RUN-10 (needs an authorised deployment) |

What the partial ones still need, by kind (release plan section 0):
owner-run checks (TERM-07 real zoom, TERM-08 screen reader, RUN-06
responsiveness on an owner machine), owner scope decisions (EXP-07
coverage), and an authorised deployment
(RUN-08). TERM-06 and RUN-07 are complete for desktop; what is left of them
is deferred mobile, WebKit or interactive-input work.

*Update (CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW, 19 October 2026):*
EXP-08 ticked after the catalogue review ([CATALOGUE-REVIEW.md](CATALOGUE-REVIEW.md));
the counts above include it. RUN-06's responsiveness wording corrected.

## Language and catalogue isolation

- [x] LANG-01: Languages offers C++, Python, JavaScript and C# with visible selection.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW; built in Stages 1–5): `Tests/e2e/interface.spec.mjs` (LANG-01: four languages, selection shown by `aria-checked`, the chip and the editor edge; keyboard open, choose and Escape). Not deployed.*
- [x] LANG-02: Each language resolves to its own catalogue and syntax rules.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW; built in Stages 1–5): `Tests/unit/language-isolation.test.mjs` (no language receives another's catalogue entries; C++-only diagnostics stay in C++), `Tests/e2e/interface.spec.mjs` (LANG-02), `Tests/e2e/stage1.spec.mjs` (each catalogue explains its own code). Not deployed.*
- [x] LANG-03: A Python snippet in C++ context receives a mismatch/limited state,
  never a silently switched Python explanation or a false C++ runtime claim.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW; built in Stages 1–5): `Tests/unit/analysis.test.mjs` (LANG-03), `Tests/e2e/interface.spec.mjs` (LANG-03/LANG-04: the mismatch note, no Python explanation), `Tests/e2e/stage1.spec.mjs` (Run unavailable is stated, never claimed to run). Not deployed.*
- [x] LANG-04: Accepting a detected-language suggestion reprocesses the draft;
  declining preserves source and selected context.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW; built in Stages 1–5): `Tests/e2e/interface.spec.mjs` (LANG-03/LANG-04: "Keep C++" keeps the source and language; "Switch to Python" re-explains in Python), `Tests/e2e/stage1.spec.mjs` (the language never changes without an explicit choice). Not deployed.*
- [x] LANG-05: Typing, upload, templates, draft restoration and saved-work loading
  update the same source-state pipeline, including language and revision.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW; built in Stages 1–5): `Tests/e2e/data.spec.mjs` (typing, paste, upload, example, lesson, saved work and draft restore update the same state, with language and revision), `Tests/e2e/sources.spec.mjs`. Not deployed.*
- [x] LANG-06: Old asynchronous results cannot overwrite newer source/context.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW; built in Stages 1–5): `Tests/unit/core.test.mjs` (LANG-06: an older job never applies over a newer revision), `Tests/e2e/explain.spec.mjs` (EXP-05/LANG-06). Not deployed.*
- [x] LANG-07: Unsupported syntax is labelled as a coverage limit, not necessarily
  an error; coverage status is recorded per language/concept.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW; built in Stages 1–5): `Tests/unit/analysis.test.mjs` (unsupported syntax is a coverage limit, "doesn't mean the code is wrong"), `Tests/e2e/stage1.spec.mjs` (empty, partial and unsupported input), `Tests/e2e/interface.spec.mjs` (Help's generated coverage table for each language); per-concept coverage in the four `*-COVERAGE.md` documents. Not deployed.*

## Two explanation levels

- [x] EXP-01: Writing code gives a short live meaning without pressing Explain.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.*
  *DESKTOP-FIREFOX-PARITY:* the same tests (`explain.spec.mjs`, `explain-detail.spec.mjs`, `stage1.spec.mjs`, the four language specs) also pass in Firefox.
- [x] EXP-02: Explain expands into a materially more detailed walkthrough with
  components, context, theory and relevant examples.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.*
  *DESKTOP-FIREFOX-PARITY:* the same tests (`explain.spec.mjs`, `explain-detail.spec.mjs`, `stage1.spec.mjs`, the four language specs) also pass in Firefox.
- [x] EXP-03: The contract works in each of the four selected languages.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.* Coverage within each language is starter-level; see CATALOGUE-GAPS.md.
  *DESKTOP-FIREFOX-PARITY:* the same tests (`explain.spec.mjs`, `explain-detail.spec.mjs`, `stage1.spec.mjs`, the four language specs) also pass in Firefox.
- [x] EXP-04: Selecting an earlier line/construct updates focused teaching content.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.*
  *DESKTOP-FIREFOX-PARITY:* the same tests (`explain.spec.mjs`, `explain-detail.spec.mjs`, `stage1.spec.mjs`, the four language specs) also pass in Firefox.
- [x] EXP-05: Editing the source within the same language marks the detailed
  explanation stale and offers Explain again. Changing language removes the
  previous walkthrough and returns to live guidance in the new language
  (owner decision D17).
  *Verified on `feature/beginner-companion-v1` in Chromium: `Tests/e2e/explain-detail.spec.mjs` (freshness), `Tests/e2e/stage1.spec.mjs` and `Tests/e2e/explain.spec.mjs` (language switch). Not deployed.*
  *DESKTOP-FIREFOX-PARITY:* the same tests (`explain.spec.mjs`, `explain-detail.spec.mjs`, `stage1.spec.mjs`, the four language specs) also pass in Firefox.
- [x] EXP-06: Empty, incomplete, malformed and unsupported input have distinct,
  non-misleading states; partial input does not crash rendering.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.*
  *DESKTOP-FIREFOX-PARITY:* the same tests (`explain.spec.mjs`, `explain-detail.spec.mjs`, `stage1.spec.mjs`, the four language specs) also pass in Firefox.
- [ ] EXP-07: Multiline constructs and closing delimiters refer to correct context.
  *Partial:* verified for covered constructs in all four languages (multi-line statements, closing braces, Python block ends). Unsupported multi-line constructs only receive a "Not covered yet" note.
  *DESKTOP-ACCEPTANCE-REVIEW:* unchanged; what remains is catalogue coverage, an owner scope decision (release plan section 0, C).
- [x] EXP-08: Static explanation never claims unobserved execution results.
  *Partial:* checked for the representative programs (Stage 4 tests) and every output entry states that nothing was run. The full catalogue text has not been reviewed line by line.
  *DESKTOP-ACCEPTANCE-REVIEW:* still partial. Run now exists for JavaScript, Python and C#, so the risk is an explanation describing output as if observed; lesson text is tested for this (`lessons.test.mjs`: no "ISeeCode ran/runs", "the output is"), but the catalogue text has not been reviewed line by line. **Engineering review remaining** (release plan section 0, A).
  *CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW:* **verified.** All four catalogues were reviewed line by line: every entry's theory, example notes and mistakes, every template in the catalogue source, and the generated text for the entries' verification cases plus 279 review snippets ([CATALOGUE-REVIEW.md](CATALOGUE-REVIEW.md), sections 2–6). Explanations describe what code does when it runs in the present tense ("When the program runs, this prints …"); none says a run happened or what it produced, and "(documented expectation)" notes were rewritten. Guarded by `catalogue-verification.test.mjs` ("no explanation claims an observed run", over static and generated text in each language, and "no catalogue template claims an observed run", over the source), together with the lesson checks in `lessons.test.mjs`. The pattern scan is a regression guard, not the evidence on its own; the review is. As with every criterion here, the review was done by the same engineering process that wrote the code, not independently, and it doesn't claim the catalogues are free of other defects (CATALOGUE-REVIEW.md, section 7).

## Terminology and colour

- [x] TERM-01: `int age = 45;` has five meaningful component annotations; four main
  parts plus semicolon. Arrows terminate at correct source ranges.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 6A, variables lesson): `Tests/e2e/lessons.spec.mjs`, `Tests/unit/lessons.test.mjs`; not deployed.*
- [x] TERM-02: Type, identifier, literal, initialization and assignment are taught
  accurately in context. A later `age = 46;` is distinguished from declaration.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 6A, variables lesson): `Tests/e2e/lessons.spec.mjs`, `Tests/unit/lessons.test.mjs`; not deployed.* Python is taught as name binding and rebinding.
- [x] TERM-03: Each token reference matches its code highlighting; labels remain
  understandable without colour.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 6A, variables lesson): `Tests/e2e/lessons.spec.mjs`, `Tests/unit/lessons.test.mjs`; not deployed.* Labels carry a number and the code text; selection adds a pressed state, outline and underline. Lesson labels come from the same catalogue as the editor.
- [x] TERM-04: Each selected language supplies its own worked example and theory.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 6A, variables lesson): `Tests/e2e/lessons.spec.mjs`, `Tests/unit/lessons.test.mjs`; not deployed.*
- [x] TERM-05: Keywords, names and literals are not all labelled “keywords.”
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW): `Tests/unit/analysis.test.mjs` (TERM-05; also C++ `string` an identifier and C# `string` a keyword; Python `print` an identifier); the Stage 8D.1 lesson labels each token by its kind in every language (`Tests/unit/lessons.test.mjs`, `Tests/e2e/lesson-families.spec.mjs`). Not deployed.*
- [ ] TERM-06: Components can be selected by touch and keyboard; theory is linked.
  *Partial (Stage 6A):* keyboard, pointer and emulated tap select the label, code, arrow and theory together in Chromium. Not tried on a real touch device.
  *Stage 6B:* the same holds for the structure lesson's range markers (expressions, statements, blocks); tapping code inside nested ranges selects the smallest one. Same limits.
  *DESKTOP-ACCESSIBILITY:* keyboard and pointer selection verified in Chromium and Firefox for every lesson family, with no axe violations in either theme ([ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md)). **Unverified:** a real touch device.
  *DESKTOP-ACCEPTANCE-REVIEW:* complete for desktop (keyboard and pointer, both engines); real touch is deferred with mobile work (release plan section 4).
- [ ] TERM-07: Arrows/labels survive font resizing, wrapping, zoom and phone layout.
  *Partial (Stage 6A):* verified in Chromium for root font scaling, long labels, phone width (360 px) and resizing; labels switch to stacked cards with non-crossing leader lines when they would wrap. Real browser zoom and other browsers are not verified.
  *Stage 6B:* range brackets and braces re-anchor on resize, phone width and both themes (Chromium); same limits.
  *Stage 6B.1:* long code wraps inside the figure instead of scrolling, and very narrow code falls back to a list without arrows (tested with wide code and 26 px text, Chromium). Real browser zoom and other browsers are still not verified.
  *DESKTOP-FIREFOX-PARITY / DESKTOP-ACCESSIBILITY:* the figure tests run in Firefox too; a 200%-equivalent layout (640×400 CSS px at device scale 2) and 320 px reflow keep lesson content reachable in both engines. **Unverified:** real browser zoom (not operable here; owner-run steps in [ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md#6-zoom-and-reflow)).
  *DESKTOP-ACCEPTANCE-REVIEW:* open item is the **owner-run real-zoom check** ([DESKTOP-REVIEW-CHECKLIST.md](DESKTOP-REVIEW-CHECKLIST.md), section 2); phone layout on real devices is deferred.
- [ ] TERM-08: Screen-reader/linear reading presents equivalent component mappings.
  *Partial (Stage 6A):* the labels are an ordered list of buttons (number, code text, label) in reading order, the arrows are hidden from assistive technology, and theory follows in the same order. Not checked with a real screen reader.
  *Stage 6B:* range labels carry a short code text (`{ … }`) and the theory names the range; the full range is in the code above. Not checked with a real screen reader.
  *DESKTOP-ACCESSIBILITY:* accessibility-tree inspection confirms the ordered label list and hidden arrows. **Unverified:** a real screen reader (none available here; owner-run checklist in [ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md#5-screen-readers-unverified)).
  *DESKTOP-ACCEPTANCE-REVIEW:* open item is the **owner-run screen-reader pass** ([DESKTOP-REVIEW-CHECKLIST.md](DESKTOP-REVIEW-CHECKLIST.md), section 3).
- [x] TERM-09: Text contrast and focus treatment are verified for all palettes;
  Python/JavaScript accents remain distinguishable without relying on colour alone.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (DESKTOP-ACCESSIBILITY); not deployed.* Text, non-text and focus contrast measured for both themes and all four language palettes (`Tests/unit/core.test.mjs`; table in [ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md#2-contrast)); axe-core `color-contrast` clean in every scanned state (`Tests/e2e/accessibility.spec.mjs`); visible focus on every tab stop of the workspace. Languages are always named in text beside their colour, and the Python and JavaScript hues differ by at least 12° (`core.test.mjs`).

## Navigation, persistence and editor

- [x] UX-01: Primary labels are Languages, Lessons, Help, Profile.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW): `Tests/e2e/interface.spec.mjs` (UX-01: the Main navigation is exactly these four, no History); Settings is a separate button beside the language chip, outside the Main navigation (added in Stages 2A–2B). Not deployed.*
- [x] UX-02: Saved work is inside Profile; local-only storage is clearly described.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW): `Tests/e2e/sources.spec.mjs` (UX-02/UX-06: save in Profile; "Stored in this browser only"), `Tests/e2e/interface.spec.mjs` (Help: "only in this browser"), `Tests/e2e/data.spec.mjs` (Privacy describes local storage, Download and the migration), `Tests/e2e/pages.spec.mjs` (stored keys match the Privacy page). Not deployed.*
- [x] UX-03: Expanded study can return to editing without losing draft/caret.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW): `Tests/e2e/explain.spec.mjs` (UX-03: draft, caret and scroll kept on return from detail; failed in Firefox until fixed in DESKTOP-FIREFOX-PARITY), `Tests/e2e/pages.spec.mjs` (Back/Forward keep caret and scroll, fixed in DESKTOP-FIREFOX-PARITY), `Tests/e2e/accessibility.spec.mjs` (Escape returns to editing with focus in the editor). Not deployed.*
- [x] UX-04: Dialog focus is managed; no inaccessible overlay blocks the editor.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (DESKTOP-ACCESSIBILITY); not deployed.* The Languages and Examples menus open, move and close by keyboard and return focus to their button (`interface.spec.mjs`, `accessibility.spec.mjs`); replacement confirmations are the browser's own dialogs; the detailed view closes with Escape and returns focus to the editor (`accessibility.spec.mjs`); no overlay stays over the editor, and axe reports no violations with the menus open or closed. A real screen reader was not used.
- [x] UX-05: One coherent indentation handler owns each keyboard action.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW): `Tests/e2e/interface.spec.mjs` (UX-05: one handler for Tab, Enter and `}`, with undo; Python Enter after a colon), `Tests/e2e/settings.spec.mjs` (2 or 4 spaces for future Tab, Enter and `}`, existing code unchanged), `Tests/e2e/accessibility.spec.mjs` (Escape, then Tab, leaves the editor). Not deployed.*
- [x] UX-06: Saved source/language restores with correct explanations; older saved
  entries have a compatible fallback/migration.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW): `Tests/e2e/sources.spec.mjs` (UX-06: draft restored with language and explanation; saved work reopens with its language; older History entries migrate with "Language not recorded" and a C++ fallback plus a switch offer), `Tests/e2e/data.spec.mjs` (migration on startup, refused storage, unreadable History). Not deployed.*
- [x] UX-07: Clear cancels pending autosave/analysis appropriately and resets stale
  teaching state; storage permission/quota failure does not crash learning.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (evidence pass, DESKTOP-ACCEPTANCE-REVIEW): `Tests/e2e/sources.spec.mjs` (UX-07: Clear cancels a pending autosave and resets the walkthrough; blocked storage), `Tests/e2e/data.spec.mjs` (Clear and cancelled Clear; refused, failed and unreadable saves reported, code kept), `Tests/unit/core.test.mjs` (UX-07: quota and blocked storage fail softly). Not deployed.*

## Execution and release

- [x] RUN-01: Run availability reflects verified runtime capability, independently
  from whether explanations are supported.
  *Verified (Stage 7B, Chromium): JavaScript runs; C++, Python and C# report Run unavailable (`Tests/unit/language-isolation.test.mjs`, `Tests/e2e/stage1.spec.mjs`).*
  *Stage 8B:* C# runs (Roslyn on the .NET browser runtime, Chromium and Firefox); C++ still reports Run unavailable (`Tests/unit/language-isolation.test.mjs`, `Tests/e2e/stage1.spec.mjs`, `Tests/e2e/csharp-run.spec.mjs`).
- [x] RUN-02: Lexer/parser/runtime failure cannot report success; locations and
  messages are preserved in structured results.
  *Verified for JavaScript (Stage 7B, Chromium): syntax and runtime errors return distinct statuses with line, column and message (`Tests/e2e/run.spec.mjs`). The unused teaching interpreter is not part of this.*
  *Stage 8B (C#, Chromium and Firefox):* compile errors are reported as such with Roslyn's ID, line and column and nothing runs; unhandled exceptions, `Environment.Exit`, fatal runtime ends, timeouts and compiler failures each have their own status; runtime failures carry no invented locations (`Tests/e2e/csharp-run.spec.mjs`).
- [x] RUN-03: Tests assert exact output in the output area, not matching source text.
  *Verified (Stage 7B): lesson programs' exact output in `#runOutput` (`Tests/e2e/run.spec.mjs`).*
  *Stage 8B:* every C# lesson program's exact output in `#runOutput`, equal to the .NET SDK's recorded output (`Tests/e2e/csharp-run.spec.mjs`, `Tests/unit/lesson-examples.test.mjs`).
- [x] RUN-04: Pupil output containing HTML displays literally; no markup execution.
  *Verified (Stage 7B, Chromium): program output with `<b>` and `<img onerror>` is plain text; no elements created.*
  *Stage 8B:* the same for C# program output (Chromium and Firefox).
- [ ] RUN-05: Parameter/local assignment respects scope; logical operators handle
  both evaluated and skipped right operands correctly.
  *Historical note (DESKTOP-ACCEPTANCE-REVIEW):* written for ISeeCode's own teaching interpreter (`src/`, C++), which evaluated programs itself. The app does not load it: the language catalogues replaced it for explanations, Stage 7A audited it and Stage 7B removed its stale browser build; its native tests still run in `scripts/test-native.sh`. Run now uses each language's own engine, so scoping and short-circuit evaluation are the engine's, not ISeeCode's.
  *Proposed revision, **awaiting owner decision** (release plan section 5, question 5):* "Run executes learner code with the unmodified language engine (QuickJS for JavaScript, CPython in Pyodide for Python, Roslyn and .NET for C#); ISeeCode adds no evaluation rules of its own, and representative programs produce exactly the output of the language's native toolchain." *Evidence for the revision:* every Python and C# lesson program prints exactly what native CPython 3.14 and the .NET 10 SDK print (`Tests/e2e/python-run.spec.mjs`, `Tests/e2e/csharp-run.spec.mjs`, `Tests/unit/lesson-examples.test.mjs`); 25 input programs match natively (`Tests/unit/program-input-native.test.mjs`, `Tests/e2e/program-input.spec.mjs`); JavaScript lesson output is recorded and checked in QuickJS (`Tests/e2e/run.spec.mjs`) and was checked against Node.js by hand for the reworked lessons. Not ticked until the owner accepts or replaces the wording.
- [ ] RUN-06: Execution and output are bounded; cancellation leaves UI responsive.
  *Partial (Stage 7B.1):* demonstrated in Chromium 153 and Firefox 157 on Linux (cooperative 2 s deadline, frame and application watchdogs, 32 MiB engine memory, stack, 64 KiB output, Stop, lifecycle; the interface responds during a run). One native operation can overrun the deadline until the watchdog. WebKit/Safari, mobile and real devices not verified.
  *Stage 8B (C#):* demonstrated in Chromium 153 and Firefox 157 on Linux: 20 s compile and 2 s run deadlines enforced by terminating the worker, 512 MiB compiler and 128 MiB program memory, 64 KB output, Stop in every phase, the page responsive during floods and endless loops (`Tests/e2e/csharp-run-limits.spec.mjs`). WebKit and devices not verified.
  *DESKTOP-ACCEPTANCE-REVIEW:* Python's limits are tested too (`Tests/e2e/python-run-limits.spec.mjs`), so all three runtimes are bounded with Stop in both engines. Kept partial: (1) in one full run (DESKTOP-ACCESSIBILITY) the C# check that the page stays responsive (longest main-thread pause under 1 s) measured 2.98 s in Firefox; measured alone the longest pause was 115 ms (Firefox) and 68 ms (Chromium), and with all 16 cores saturated 315 ms and 195 ms. The pause was not reproduced and its cause is unknown; these probes do not rule out an application defect. The failed run's trace was lost and memory pressure (7.6 GiB RAM, swap in use) could not be ruled in or out ([EXECUTION.md](EXECUTION.md#responsiveness-measurement-desktop-acceptance-review), which also lists what to keep if it fails again); the test now names the program running at its longest pause. *CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW:* wording corrected; an earlier version said no blocking application work was found, which overstated what the probes show. (2) The owner-run responsiveness check is not done ([DESKTOP-REVIEW-CHECKLIST.md](DESKTOP-REVIEW-CHECKLIST.md), section 5). WebKit and devices are deferred.
- [ ] RUN-07: Input behaviour and unsupported features match interface claims.
  *Partial (Stage 7B.1):* JavaScript has no input; timers, async, modules and browser APIs are explained when used (tested in Chromium and Firefox). WebKit/Safari and mobile not verified.
  *Stage 8B (C#):* no typed input; standard input is at end of input and the interface says so; threads, `Console.ReadKey`, network and named cultures are explained when used (Chromium and Firefox).
  *Stage 8C (input):* Python and C# read the Program input box (typed before Run, 64 KiB of UTF-8, in memory only) with each language's own semantics: 25 programs match native CPython 3.14 and .NET 10 exactly, natively and in Chromium 153 and Firefox 157 (`Tests/e2e/program-input.spec.mjs`); end of input, prompts, stale results, clearing rules, size refusal and no persistence are tested. JavaScript has no input and C++ doesn't run. Not ticked: interactive input, WebKit and devices are not covered.
  *DESKTOP-ACCEPTANCE-REVIEW:* complete for desktop Chromium and Firefox; interactive input (typing while a program runs) is deferred by the owner (release plan section 4), and WebKit/devices with mobile work.
- [ ] RUN-08: Source build and shipped runtime artifact have reproducible provenance.
  *Partial (Stage 7B):* the QuickJS files are reproducible byte-for-byte from integrity-checked registry tarballs (`scripts/vendor-quickjs.sh`). The stale teaching-runtime browser artifact was removed (Stage 7B cleanup). Not ticked: other browsers and deployment are unverified.
  *Stage 8B (C#):* the vendored .NET files are rebuilt byte-for-byte from signed, hash-pinned NuGet packages and the pinned SDK by `scripts/vendor-dotnet.mjs --check`; the NuGet packages themselves are not rebuilt from source. Not ticked: deployment unverified.
  *Python (Stage 7D):* Pyodide is vendored with registry integrity, the original and vendored SHA-256 and a reproducible script (`scripts/vendor-pyodide.mjs`); one deliberate 2-byte change (the memory maximum) is documented and re-checked at load. *DESKTOP-ACCEPTANCE-REVIEW:* the remaining part is the deployed artifact (RUN-10), which needs an authorised deployment.
- [ ] RUN-09: Case-sensitive build works, wrapper tests execute, and relevant suite
  failures are resolved or explicitly reported as release blockers.
  *Historical note (DESKTOP-ACCEPTANCE-REVIEW):* "wrapper tests" are the teaching interpreter's WebAssembly runner tests (`wasm_runner_*` in `scripts/test-native.sh`); they still build and pass, but that runner is not used by the app.
  *Proposed revision, **awaiting owner decision** (release plan section 5, question 5):* "The site works when served from a case-sensitive file system, every tracked test suite (unit, native and the browser suite in Chromium and Firefox) runs, and any failure is fixed or recorded as a release item." *Evidence for the revision:* all suites run on Linux (case-sensitive) and the local server serves paths exactly; the last full browser run passed 640 of 640 (DESKTOP-ACCESSIBILITY); the one intermittent failure seen (the C# responsiveness check, see RUN-06) is recorded as a release item, not hidden. The GitHub Pages build itself is case-sensitive but unverified until a deployment (RUN-10).
- [ ] RUN-10: A deployed demo is verified separately from local source correctness.
  *DESKTOP-ACCEPTANCE-REVIEW:* **not done; it can only happen after the owner authorises a deployment** (the Pages workflow deploys `main` only, and nothing may be merged or deployed without authorisation). What it must check is in the release plan, section 0 (F).
