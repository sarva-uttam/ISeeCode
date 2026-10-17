# Implementation status

Branch `feature/beginner-companion-v1`, not merged or deployed. Updated
17 October 2026. This records what is built and tested. It does not mark
acceptance criteria complete; see [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md),
whose boxes are deliberately left for owner review.

| Checkpoint | Commit | Summary |
|---|---|---|
| Catalogues, workspace, runtime fixes | `c5855ef`, `9d11f11`, `36870c4` | Language-owned catalogues for C++, Python, JavaScript and C#; live and detailed explanations; lessons; Profile; teaching-interpreter fixes (not loaded by the app). |
| Stage 1 | `cc7d947` | Explanation stability; selected language owns explanations and diagnostics; Run truthfully unavailable. |
| Stage 2A | `d287137` | Viewport-fitting workspace; graphite visual system; Settings entry point. |
| Stage 2B | `4eb547a` | Working Settings: theme, editor display, indentation, word wrap, motion, reset. |
| Stage 2C | `3fdd3fe` | About, Privacy (draft) and Terms (draft); footer links; URL routing for every page view. |
| Stage 3 | `fcd4f60` | Dependable local data: verified legacy History migration (deletion now final), unreadable data kept rather than overwritten, honest save/rename/delete results, draft-save warnings and save-on-leave, Download code. See [LOCAL-DATA.md](LOCAL-DATA.md). |
| Stage 4 | `45bb640` | Dependable quick and detailed explanations: fixed nested-call and C# class parsing (shared `Cursor.until`), C# `Main` detail, and unfinished `x =` before a new declaration. A stale walkthrough no longer links to the wrong code. Walkthrough line buttons scroll the editor to the code. Wrapped editor headers no longer overlap the editor. EXP-01/02/03/04/06 verified; EXP-05/07/08 partial (see [ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md)). Gaps: [CATALOGUE-GAPS.md](CATALOGUE-GAPS.md). |
| Stage 5A | `9367b1f` | C++ catalogue: arguments and parameters labelled and linked across calls and expressions (scope-aware); argument/parameter pairing; honest argument-count, overload and prototype handling; `=` in conditions flagged; corrected compound-assignment, `cin`, literal-output, pointer/reference and brace-initialization wording; unclosed calls described. Coverage table with sources: [CPP-COVERAGE.md](CPP-COVERAGE.md). EXP-05 verified under owner decision D17. Python, JavaScript and C# unchanged. |
| Stage 5B | `c9cf182` | Python catalogue: Python scope model (module/function scopes, local-throughout-function rule, global/nonlocal); parameter uses linked; arguments and keyword arguments labelled and paired; certain-only argument checks; `UnboundLocalError` counter bug, `=` in conditions, misplaced `return`/`nonlocal` flagged; corrected `input`, `print` values and `sep`, `range` detail, `//`, augmented assignment and comprehension wording; `None` for functions without a return value. Coverage and sources: [PYTHON-COVERAGE.md](PYTHON-COVERAGE.md). JavaScript and C# unchanged. |
| Stage 5C | `69c329a` | JavaScript catalogue: JavaScript scope model (let/const block scope, var function scope, hoisting, certain-only temporal-dead-zone errors); parameter uses and default/rest parameters; arguments labelled and paired with no false argument-count errors; `=` in conditions, `return` outside functions flagged; corrected `&&`/`\|\|`, `==`, `const` mutation, `undefined` return, template and value wording; destructuring no longer split into a fake block. Coverage and MDN references: [JAVASCRIPT-COVERAGE.md](JAVASCRIPT-COVERAGE.md). C# unchanged. |
| Stage 5D | `0de0ef0` | C# catalogue: C# scope model (block-wide local scope, use before declaration, no reuse of a name in nested blocks, fields visible across the class); callee "Method name" everywhere and `Console` as a class; arguments labelled and paired, named arguments and optional parameters; argument counts checked only when every candidate method is visible, overloads acknowledged; parameter uses linked; `int`/`double` division, bool-only conditions, `=` in conditions by type, `void`/`return`, `const`/`readonly`, `var` static typing, `using` and `ReadLine` wording; `Main` signatures. Coverage and Microsoft sources: [CSHARP-COVERAGE.md](CSHARP-COVERAGE.md). Other languages unchanged. |
| Stage 6A | `fcc57a0` | Annotated variables lesson in all four languages: a figure that switches from curved arrows to stacked cards with non-crossing leader lines when labels would wrap (narrow screens, long labels, large text); selection from labels, code or theory by keyboard, pointer or tap, with non-colour cues; per-language content (whole statement, why each part is there, how the parts work together, `=` introducing the initializer and `45` as the initializer expression; Python as name binding) and a later-assignment contrast (`age = 46`); per-language lesson titles; Try it keeps the lesson's language. Also fixes the C# assignment-target wording. TERM-01/02/03/04 verified; TERM-06/07/08 partial. Chromium only; real browser zoom, touch devices and screen readers not verified. |
| Stage 6B | `e7b51fe` | The existing "code structure" lesson in each language reworked as "Lines, expressions, statements and blocks" (no new lesson): an expression inside a declaration/assignment, one statement over two lines, two statements on one line (C++, C#), and a block, with `if` introduced first. Language-specific content: C++ declaration statements and compound statements; Python logical lines, assignment as a statement and indentation blocks; JavaScript declarations versus statements, assignment expressions and automatic semicolon insertion; C# expression-statement rules and top-level statements or `Main`. The figure renderer gains range markers (a bracket under an expression or statement, a brace beside a block's lines), so nested ranges stay distinct from token roles; tapping code selects the smallest enclosing part. Declaration and assignment explanations (and Python `if`) link to the lesson. Try it loads a valid program per language (C++ inside `main`). Sources: [STRUCTURE-LESSONS.md](STRUCTURE-LESSONS.md#lesson-coverage). Chromium only. |
| Stage 6B.1 | this checkpoint | **Examples:** the C++ variables Try it is now a complete program (`int main() { … return 0; }`); C++ lessons say the figures are fragments and Try it loads a complete program; the C# structure Try it adds `using System;` so it doesn't depend on implicit usings. Variables and structure Try it code is checked by the languages' own tools in `Tests/unit/lesson-examples.test.mjs` (g++ `-std=c++17 -pedantic-errors -fsyntax-only`, Python `ast.parse`, `node --check`); no C# compiler is installed here, so C# is not independently compiled. **Wide figures:** long lines wrap inside the figure (hanging indent, line numbers and a note) instead of scrolling under the arrows; space for range braces and leader-line lanes is reserved only when the code would reach it, and the stacked label column widens to the furthest target; if the code would be narrower than 14 characters the figure falls back to a list (no arrows; labels and theory still select and highlight). **Test reliability:** the intermittent full-suite failures were two different problems. (1) Download: a draft save still pending from typing fired after the download and cleared its note (application defect, fixed: Download saves the pending draft first; clock-driven regression test). (2) 1366×768 layout: the test set the walkthrough's `scrollTop` while smooth scrolling is on (motion allowed), then asserted `toBeInViewport` during the animation, which under 8 parallel workers could outlast the 5 s assertion timeout; it also entered 60 lines with `fill()`, which Chromium delivers as 119 input events (each a full editor repaint), where a real paste is one. Fixed in the test: an instant scroll and a real clipboard paste; assertions unchanged. Full browser suite 160/160 in five consecutive default-configuration runs. |

## Known not done

- Real execution in any language (Run is unavailable). See the untracked
  draft `docs/architecture/ADR-0001-execution.md`.
- Catalogue coverage is starter-level. Help lists exactly what each language
  covers; known gaps are in [CATALOGUE-GAPS.md](CATALOGUE-GAPS.md).
- The detailed overview lists constructs; it does not summarise what a whole
  program does.
- Privacy and Terms are drafts. Legal review has not been done, and operator,
  contact, jurisdiction, hosting and licence details are missing
  ([policy review record](../policy/POLICY-REVIEW.md)).
- Local data: there is no full saved-work backup or import (Download covers
  only the current code). Two tabs share one draft (last save wins).
  Set-aside unreadable data can't be opened in the app.
- Kid Mode is planning only.
- The C++ Assignment, Conditions and Loops lessons' Try it code is loose
  statements at file level and does not compile (`g++`); only the variables
  and structure lessons were audited and fixed in Stage 6B.1.
- When labels are in reading order but their targets aren't in the same
  left-to-right order, stacked leader lines cross at right angles (they never
  overlap or cross labels). With labels stacked beside a row of targets this
  can't always be avoided without reordering the labels.
- Verified only in Chromium on Linux. Real browser zoom, Firefox, Safari and
  real mobile devices are not verified.
- No deployment has been verified.
