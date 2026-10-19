# Acceptance criteria

These are implementation checks. Use behavioural tests for correctness and
browser/visual checks for layout and accessibility. A ticked box means the whole
requirement was verified on the feature branch, with its evidence noted. It is not
a deployment or owner sign-off. Partial progress is noted under unticked boxes.

## Language and catalogue isolation

- [ ] LANG-01: Languages offers C++, Python, JavaScript and C# with visible selection.
- [ ] LANG-02: Each language resolves to its own catalogue and syntax rules.
- [ ] LANG-03: A Python snippet in C++ context receives a mismatch/limited state,
  never a silently switched Python explanation or a false C++ runtime claim.
- [ ] LANG-04: Accepting a detected-language suggestion reprocesses the draft;
  declining preserves source and selected context.
- [ ] LANG-05: Typing, upload, templates, draft restoration and saved-work loading
  update the same source-state pipeline, including language and revision.
- [ ] LANG-06: Old asynchronous results cannot overwrite newer source/context.
- [ ] LANG-07: Unsupported syntax is labelled as a coverage limit, not necessarily
  an error; coverage status is recorded per language/concept.

## Two explanation levels

- [x] EXP-01: Writing code gives a short live meaning without pressing Explain.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.*
- [x] EXP-02: Explain expands into a materially more detailed walkthrough with
  components, context, theory and relevant examples.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.*
- [x] EXP-03: The contract works in each of the four selected languages.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.* Coverage within each language is starter-level; see CATALOGUE-GAPS.md.
- [x] EXP-04: Selecting an earlier line/construct updates focused teaching content.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.*
- [x] EXP-05: Editing the source within the same language marks the detailed
  explanation stale and offers Explain again. Changing language removes the
  previous walkthrough and returns to live guidance in the new language
  (owner decision D17).
  *Verified on `feature/beginner-companion-v1` in Chromium: `Tests/e2e/explain-detail.spec.mjs` (freshness), `Tests/e2e/stage1.spec.mjs` and `Tests/e2e/explain.spec.mjs` (language switch). Not deployed.*
- [x] EXP-06: Empty, incomplete, malformed and unsupported input have distinct,
  non-misleading states; partial input does not crash rendering.
  *Verified on `feature/beginner-companion-v1` in Chromium (Stage 4); not deployed.*
- [ ] EXP-07: Multiline constructs and closing delimiters refer to correct context.
  *Partial:* verified for covered constructs in all four languages (multi-line statements, closing braces, Python block ends). Unsupported multi-line constructs only receive a "Not covered yet" note.
- [ ] EXP-08: Static explanation never claims unobserved execution results.
  *Partial:* checked for the representative programs (Stage 4 tests) and every output entry states that nothing was run. The full catalogue text has not been reviewed line by line.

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
- [ ] TERM-05: Keywords, names and literals are not all labelled “keywords.”
- [ ] TERM-06: Components can be selected by touch and keyboard; theory is linked.
  *Partial (Stage 6A):* keyboard, pointer and emulated tap select the label, code, arrow and theory together in Chromium. Not tried on a real touch device.
  *Stage 6B:* the same holds for the structure lesson's range markers (expressions, statements, blocks); tapping code inside nested ranges selects the smallest one. Same limits.
  *DESKTOP-ACCESSIBILITY:* keyboard and pointer selection verified in Chromium and Firefox for every lesson family, with no axe violations in either theme ([ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md)). **Unverified:** a real touch device.
- [ ] TERM-07: Arrows/labels survive font resizing, wrapping, zoom and phone layout.
  *Partial (Stage 6A):* verified in Chromium for root font scaling, long labels, phone width (360 px) and resizing; labels switch to stacked cards with non-crossing leader lines when they would wrap. Real browser zoom and other browsers are not verified.
  *Stage 6B:* range brackets and braces re-anchor on resize, phone width and both themes (Chromium); same limits.
  *Stage 6B.1:* long code wraps inside the figure instead of scrolling, and very narrow code falls back to a list without arrows (tested with wide code and 26 px text, Chromium). Real browser zoom and other browsers are still not verified.
  *DESKTOP-FIREFOX-PARITY / DESKTOP-ACCESSIBILITY:* the figure tests run in Firefox too; a 200%-equivalent layout (640×400 CSS px at device scale 2) and 320 px reflow keep lesson content reachable in both engines. **Unverified:** real browser zoom (not operable here; owner-run steps in [ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md#6-zoom-and-reflow)).
- [ ] TERM-08: Screen-reader/linear reading presents equivalent component mappings.
  *Partial (Stage 6A):* the labels are an ordered list of buttons (number, code text, label) in reading order, the arrows are hidden from assistive technology, and theory follows in the same order. Not checked with a real screen reader.
  *Stage 6B:* range labels carry a short code text (`{ … }`) and the theory names the range; the full range is in the code above. Not checked with a real screen reader.
  *DESKTOP-ACCESSIBILITY:* accessibility-tree inspection confirms the ordered label list and hidden arrows. **Unverified:** a real screen reader (none available here; owner-run checklist in [ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md#5-screen-readers-unverified)).
- [x] TERM-09: Text contrast and focus treatment are verified for all palettes;
  Python/JavaScript accents remain distinguishable without relying on colour alone.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (DESKTOP-ACCESSIBILITY); not deployed.* Text, non-text and focus contrast measured for both themes and all four language palettes (`Tests/unit/core.test.mjs`; table in [ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md#2-contrast)); axe-core `color-contrast` clean in every scanned state (`Tests/e2e/accessibility.spec.mjs`); visible focus on every tab stop of the workspace. Languages are always named in text beside their colour, and the Python and JavaScript hues differ by at least 12° (`core.test.mjs`).

## Navigation, persistence and editor

- [ ] UX-01: Primary labels are Languages, Lessons, Help, Profile.
- [ ] UX-02: Saved work is inside Profile; local-only storage is clearly described.
- [ ] UX-03: Expanded study can return to editing without losing draft/caret.
- [x] UX-04: Dialog focus is managed; no inaccessible overlay blocks the editor.
  *Verified on `feature/beginner-companion-v1` in Chromium and Firefox (DESKTOP-ACCESSIBILITY); not deployed.* The Languages and Examples menus open, move and close by keyboard and return focus to their button (`interface.spec.mjs`, `accessibility.spec.mjs`); replacement confirmations are the browser's own dialogs; the detailed view closes with Escape and returns focus to the editor (`accessibility.spec.mjs`); no overlay stays over the editor, and axe reports no violations with the menus open or closed. A real screen reader was not used.
- [ ] UX-05: One coherent indentation handler owns each keyboard action.
- [ ] UX-06: Saved source/language restores with correct explanations; older saved
  entries have a compatible fallback/migration.
- [ ] UX-07: Clear cancels pending autosave/analysis appropriately and resets stale
  teaching state; storage permission/quota failure does not crash learning.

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
- [ ] RUN-06: Execution and output are bounded; cancellation leaves UI responsive.
  *Partial (Stage 7B.1):* demonstrated in Chromium 153 and Firefox 157 on Linux (cooperative 2 s deadline, frame and application watchdogs, 32 MiB engine memory, stack, 64 KiB output, Stop, lifecycle; the interface responds during a run). One native operation can overrun the deadline until the watchdog. WebKit/Safari, mobile and real devices not verified.
  *Stage 8B (C#):* demonstrated in Chromium 153 and Firefox 157 on Linux: 20 s compile and 2 s run deadlines enforced by terminating the worker, 512 MiB compiler and 128 MiB program memory, 64 KB output, Stop in every phase, the page responsive during floods and endless loops (`Tests/e2e/csharp-run-limits.spec.mjs`). WebKit and devices not verified.
- [ ] RUN-07: Input behaviour and unsupported features match interface claims.
  *Partial (Stage 7B.1):* JavaScript has no input; timers, async, modules and browser APIs are explained when used (tested in Chromium and Firefox). WebKit/Safari and mobile not verified.
  *Stage 8B (C#):* no typed input; standard input is at end of input and the interface says so; threads, `Console.ReadKey`, network and named cultures are explained when used (Chromium and Firefox).
  *Stage 8C (input):* Python and C# read the Program input box (typed before Run, 64 KiB of UTF-8, in memory only) with each language's own semantics: 25 programs match native CPython 3.14 and .NET 10 exactly, natively and in Chromium 153 and Firefox 157 (`Tests/e2e/program-input.spec.mjs`); end of input, prompts, stale results, clearing rules, size refusal and no persistence are tested. JavaScript has no input and C++ doesn't run. Not ticked: interactive input, WebKit and devices are not covered.
- [ ] RUN-08: Source build and shipped runtime artifact have reproducible provenance.
  *Partial (Stage 7B):* the QuickJS files are reproducible byte-for-byte from integrity-checked registry tarballs (`scripts/vendor-quickjs.sh`). The stale teaching-runtime browser artifact was removed (Stage 7B cleanup). Not ticked: other browsers and deployment are unverified.
  *Stage 8B (C#):* the vendored .NET files are rebuilt byte-for-byte from signed, hash-pinned NuGet packages and the pinned SDK by `scripts/vendor-dotnet.mjs --check`; the NuGet packages themselves are not rebuilt from source. Not ticked: deployment unverified.
- [ ] RUN-09: Case-sensitive build works, wrapper tests execute, and relevant suite
  failures are resolved or explicitly reported as release blockers.
- [ ] RUN-10: A deployed demo is verified separately from local source correctness.
