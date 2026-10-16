# Execution and implementation handoff

## 1. Instruction to Claude

Read this package first, inspect the latest repository, and distinguish agreed
product requirements from proposed engineering mechanics. This documentation
commit is a source of truth for planning; it is not itself an instruction to
deploy or to implement every deferred feature. When the owner requests a build,
work in small verifiable batches and report actual behaviour and tests.

Do not interpret “teaching catalogue” as four newly invented languages. Do not
select a new framework, hosted execution service or AI provider without an
explicit architecture decision. Preserve useful modular code where practical.

## 2. Baseline findings to revalidate

The earlier review examined `6558151`. These findings describe that snapshot;
verify them again if source has changed. Source-level runtime probes do not prove
the checked-in WASM artifact has identical behaviour.

| Finding | Relevant source | Practical effect |
|---|---|---|
| Explain-only references undefined line/lineNumber | ui/js/explainOnly.js | Rendering throws instead of explaining. |
| C++ diagnostics precede source-mode routing | ui/js/ui/runClickHandler.js | Other-language snippets blocked before explain-only. |
| Selected capabilities differ from detection profiles | ui/js/languageProfiles/index.js; ui/js/explainOnly.js | Four profiles exist but selector/active flows do not support them consistently. |
| Wrapper ignores parse and evaluator failure state | src/wasm/runner.cpp | Runtime error can return ok=true. |
| Local assignment branch missing | src/runtime/evaluator.cpp | Parameter/local mutation fails or changes a same-named global. |
| Evaluated RHS logical path missing | src/runtime/evaluator.cpp | &&/|| only handle some short-circuit cases. |
| Output inserted as unescaped HTML | ui/js/runner.js | Printed source can become markup instead of literal output. |
| Unbounded execution, main-thread call | evaluator.cpp; runner.js | Infinite loops/recursion can freeze or exhaust resources. |
| CLI does not configure output stream | src/main.cpp | Printed output absent; native conformance expectations fail. |
| Parsed input statement lacks evaluation | evaluator.cpp | input is not a functioning execution feature. |
| setCode does not emit source-change event | ui/js/editor.js | Upload/template/draft paths can leave teaching/persistence stale. |
| Two keyboard controllers overlap | editor.js; editorIndentation.js | Conflicting indentation behaviour. |
| Case mismatch | CMakeLists.txt; Tests/ | tests path incompatible with case-sensitive builds. |
| Runtime trace payload mismatch | trace.cpp; explanations.js | text/new/cond lose detail in narration. |
| Wrapper test not registered | Tests/test_main.cpp; wasm_runner_tests.cpp | Current suite misses important bridge failures. |

Native suite previously finished with seven conformance assertion failures after
building and locating the CLI correctly. Public demo URLs checked during that
review returned Pages 404; deployment status must be rechecked before claiming a
working live app. No current browser walkthrough is implied by these documents.

## 3. Execution is a separate capability

The current custom interpreter does not execute full C++, Python, JavaScript or
C#. Explain teaches source meaning; Run executes supported source and reports
observations. Both remain distinct actions.

Investigate existing toolchains rather than writing a compiler for every
language. Candidate categories, not selections:

| Language | Candidate execution category |
|---|---|
| C++ | Existing compiler plus isolated execution. |
| Python | Existing interpreter in a bounded execution environment. |
| JavaScript | Isolated runtime; no arbitrary access to the application DOM/storage. |
| C# | Existing compiler/runtime in an isolated environment. |

Compare browser versus server execution, supported versions, startup/download
cost, mobile resource use, input handling, cancellation, diagnostics, source
privacy, provider cost and operational burden. Verify current primary
documentation before choosing technologies. Do not introduce remote source
transmission without a documented product/privacy decision.

Any Run implementation requires execution timeout/step limits, memory/output
limits, isolation, input handling, cancellation, structured errors and honest
status. A Promise/async wrapper does not isolate synchronous computation.
Compilation, runtime execution and educational tracing are separate problems.
Trace playback needs instrumentation; a compiler alone does not supply a visual
learning debugger.

Do not advertise input support, cancellation or a language version until verified.
Never execute pupil JavaScript using unrestricted eval in the application page.
Keep the existing teaching interpreter explicitly named if retained during
migration; do not silently offer it as C++.

## 4. Recommended implementation batches

### A. Restore trust and reproducibility

Correct wrapper failure states, output safety, runtime scope/logical behaviour,
build/test registration and critical routing crashes. Establish reproducible
source-to-WASM generation or clearly isolate the legacy artifact. Add meaningful
regressions for reproduced defects. Execution that is not safe/reliable remains
unavailable in the learner interface.

### B. Create language ownership and source-state flow

One capability registry, explicit selection, four independent catalogue adapters,
source revision/language identity, unified processing for all editor mutations.
Preserve existing drafts and migrate saved entries compatibly. Do not remove old
work without recovery or a migration path.

### C. Build the two-tier explanation experience

Quick caret-associated meaning, deliberate detailed Explain, expanded reading
layout, source-linked component highlighting, stale-detail indicators, incomplete
and unsupported states. Verify the same interaction contract in every language.

### D. Add structure lessons and navigation

Languages / Lessons / Help / Profile; saved work inside Profile. Implement the
first annotated declaration/assignment lessons in all four contexts, accessible
arrows/labels and role colours. Apply subtle language accents after contrast and
small-screen checks. Label limited catalogue coverage honestly.

### E. Select and prove real execution

Produce a concrete architecture comparison, then implement the approved runtime
approach one language at a time with explicit capability flags. Verify real output,
errors, input, limits and cancellation. Keep Explain useful independently.

These batches are a sequencing recommendation. They do not require completing an
execution platform before delivering the explanation/lesson improvements.

## 5. Required handoff from an implementation agent

Report files changed, requirement IDs addressed, migration effects, actual tests,
known coverage limits and runnable review instructions. Keep working-tree changes
and commits scoped; do not infer deployment authorization from a documentation
request. For a public demo, verify the deployed source/version separately.

## 6. Subsequent Kid Mode planning

Read [Kid Mode](../../kid-mode/README.md) for later owner decisions. Complete the
main system improvements first. The new folders contain planning/scaffolding,
not implemented lessons, reviewed translations, generated animations or payments.
Keep child feedback short and teach every new topic/control before assignments.
