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

- [ ] TERM-01: `int age = 45;` has five meaningful component annotations; four main
  parts plus semicolon. Arrows terminate at correct source ranges.
- [ ] TERM-02: Type, identifier, literal, initialization and assignment are taught
  accurately in context. A later `age = 46;` is distinguished from declaration.
- [ ] TERM-03: Each token reference matches its code highlighting; labels remain
  understandable without colour.
- [ ] TERM-04: Each selected language supplies its own worked example and theory.
- [ ] TERM-05: Keywords, names and literals are not all labelled “keywords.”
- [ ] TERM-06: Components can be selected by touch and keyboard; theory is linked.
- [ ] TERM-07: Arrows/labels survive font resizing, wrapping, zoom and phone layout.
- [ ] TERM-08: Screen-reader/linear reading presents equivalent component mappings.
- [ ] TERM-09: Text contrast and focus treatment are verified for all palettes;
  Python/JavaScript accents remain distinguishable without relying on colour alone.

## Navigation, persistence and editor

- [ ] UX-01: Primary labels are Languages, Lessons, Help, Profile.
- [ ] UX-02: Saved work is inside Profile; local-only storage is clearly described.
- [ ] UX-03: Expanded study can return to editing without losing draft/caret.
- [ ] UX-04: Dialog focus is managed; no inaccessible overlay blocks the editor.
- [ ] UX-05: One coherent indentation handler owns each keyboard action.
- [ ] UX-06: Saved source/language restores with correct explanations; older saved
  entries have a compatible fallback/migration.
- [ ] UX-07: Clear cancels pending autosave/analysis appropriately and resets stale
  teaching state; storage permission/quota failure does not crash learning.

## Execution and release

- [ ] RUN-01: Run availability reflects verified runtime capability, independently
  from whether explanations are supported.
- [ ] RUN-02: Lexer/parser/runtime failure cannot report success; locations and
  messages are preserved in structured results.
- [ ] RUN-03: Tests assert exact output in the output area, not matching source text.
- [ ] RUN-04: Pupil output containing HTML displays literally; no markup execution.
- [ ] RUN-05: Parameter/local assignment respects scope; logical operators handle
  both evaluated and skipped right operands correctly.
- [ ] RUN-06: Execution and output are bounded; cancellation leaves UI responsive.
- [ ] RUN-07: Input behaviour and unsupported features match interface claims.
- [ ] RUN-08: Source build and shipped runtime artifact have reproducible provenance.
- [ ] RUN-09: Case-sensitive build works, wrapper tests execute, and relevant suite
  failures are resolved or explicitly reported as release blockers.
- [ ] RUN-10: A deployed demo is verified separately from local source correctness.
