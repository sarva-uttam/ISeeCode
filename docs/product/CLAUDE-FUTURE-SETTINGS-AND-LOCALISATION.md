# Claude package: settings, learning controls and localisation

Owner request recorded 22 October 2026. Planning package, not implementation approval or a release promise. Inspect current code and canonical FRONTEND-PLAN.md before starting; existing settings must be extended rather than duplicated. Work one bounded checkpoint at a time. Do not merge/deploy as part of this package.

## Product goal
Help beginners understand real C++, Python, JavaScript and C# with accurate language-owned explanations, readable terminology and dependable supported browser-local execution. Controls must have demonstrable effects. Execution support is separate from explanation coverage. Current Run does not provide execution stepping, observed variable histories, heap or stack tracing. C++ execution remains unavailable pending its separate distribution/engineering decision.

## Complete requested inventory
| ID | Requested capability | Dependency and acceptance direction |
|---|---|---|
| SET-01 | Step playback speed: Slow/Normal/Fast/manual | Real trace engine and external cancellation first; speed changes playback, never invents events. |
| SET-02 | Statement/expression step granularity | Genuine language-specific source/event mapping. Statements are not synonymous with physical lines. |
| SET-03 | Hide exited frames, active scope only, inline primitive values | Observed trace/state provenance; preserve access to hidden information. |
| SET-04 | Pointer/reference text or arrow rendering | C++ memory/object model and accurate alias relationships; unrelated to removing arrows from syntax teaching diagrams. |
| SET-05 | Narration, auto-advance and pause for audio | Audio controls, reviewed narration, playback coordination and user gesture. Never auto-speak on arrival. |
| SET-06 | Gentle/contextual/direct help levels | Separate reviewed hint content; do not relabel identical messages or present uncertain fixes as certain. |
| SET-07 | Brief/detailed explanation density | Reuse Live meaning/Walkthrough; avoid competing modes and preserve freshness. |
| SET-08 | Dim unexecuted code/highlight executed lines | Requires actual trace. A caret-following highlight must never be represented as execution. |
| SET-09 | Concept-tag visibility | Hide/show existing metadata without hiding essential status or creating false information. |
| SET-10 | Block-to-text bridge | Separate semantic translation feature; mark unsupported constructs, preserve real source. |
| SET-11 | Protanopia/deuteranopia/tritanopia palettes | Test syntax and semantic states, include non-colour cues; no blanket accessibility guarantee. |
| SET-12 | High contrast and optional larger text | Measured text/control contrast; independent text-size preference and reset. |
| SET-13 | Reading-font choice including optional OpenDyslexic | Preserve monospace editor geometry if changed; licence fonts; no medical/reading-improvement promise. |
| SET-14 | UI/explanation language selector | Localisation architecture below; code keywords/identifiers unchanged. |
| SET-15 | Motion: follow system/reduce/disable; granular effects | Extend existing preference; consistent route fades, scrolling and future playback. |
| SET-16 | Auto-close brackets/quotes | Optional, undo-safe, selection-aware, language/string/comment aware; IME/composition/paste unaffected. |
| SET-17 | Independent output font size | Visible effect on plain-text output; preserve output, scroll and runtime budgets. |
| SET-18 | Compact/standard/relaxed code spacing | Already exists; verify and reuse, do not rebuild. |
| SET-19 | Bracket-pair colourisation/matching | Correct lexical handling, non-colour cue, editor-overlay alignment, incomplete-source behaviour. |
| SET-20 | Pin/sticky current explanation | Label pinned source; edits mark stale, old source links disabled; accessible unpin. |
| SET-21 | Focus mode | Explicit exit; Run/Stop, errors and keyboard escape remain accessible; no contrast loss from indiscriminate fading. |
| SET-22 | Variable pane right/bottom/collapsed | Requires actual variable-state feature; responsive and keyboard layout. |
| SET-23 | TTS for errors/explanations, rate and volume | Explicit play/stop, available voices, interrupted speech cleanup; investigate local versus remote voice processing before privacy claims. |
| SET-24 | Optional execution/error sounds | Default off, mute/volume, real events only, never sole error indicator. |
| SET-25 | Variable watch list | Trace/value inspection engine; per-run freshness and scope, no inferred values presented as observed. |
| SET-26 | Call-stack/heap panel toggles | Actual trace model, clear limits and cleanup; no placeholder panels. |
| SET-27 | Curated muted/high-contrast themes | Shared semantic tokens across Home/workspace/lessons/help; avoid green on every surface. |
| SET-28 | Optional progress/badge visibility | Track explicit practice/completion only; never infer mastery from opening content. |
| SET-29 | Explanation prose size and reading width | Independent from source size; measure lesson/tooltip/reflow. |
| SET-30 | Remember expanded theory sections | Define per-view/session persistence; do not conflict with owner-requested lesson-topic reset and FAQ exclusivity. |

## Settings organisation
Font size first, followed by readable Appearance, Editor, Reading & Learning, Accessibility sections. Introduce Execution/Audio/Inspection groups only as real capabilities ship. Use progressive disclosure, short help, working previews and honest reset behaviour. Retain all current settings (theme, source size, spacing, indentation, wrap, numbers, current-line and motion). Validate old/bad storage per setting. Storage refusal applies preference for visit and reports failure. Reset must preserve documents, named saved work, language and input. New stored keys require LOCAL-DATA/Privacy inventory updates. No disabled future-control wall.

## Human-language catalogues
Requested: English, French, Mauritian Creole, Hindi (Devanagari), Hindi in Latin script, Russian. Human language is distinct from programming language. Add separately named top-bar Explanation language control when meaningful. Only reviewed implemented locales selectable; others honestly marked in development or absent. Do not simulate translated UI.

Use stable concept/message IDs, shared analysis and language-owned semantics with locale-owned prose, terminology, examples, hints, lessons, Help and UI strings. Do not clone parsers for each locale. Four programming languages times six locales is 24 teaching-content combinations, not 24 parsers. Keep code/source spans untouched; preserve interpolated identifiers as text, not HTML. Use pluralisation/interpolation and explicit fallback. A locale switch preserves code and marks/rebuilds explanation presentation consistently. Define Romanised Hindi style with owner/native review; do not confuse it with another programming language. Respect Unicode/IME/font coverage. No external translation request on learner source without explicit new approval.

Prepare architecture and English keys before translation. Translate after a finite agreed English foundation, not after claiming full coverage of all language specifications. Native review, glossary consistency, linguistic examples, overflow and fallback tests required per locale. Do not promise machine translations are reviewed.

## Catalogue completion inventory (required before estimating remaining work)
Audit ui/js/catalogues and current coverage tests. Reconcile CPP/PYTHON/JAVASCRIPT/CSHARP-COVERAGE.md, CATALOGUE-GAPS.md and CATALOGUE-REVIEW.md against source: some historical sections are stale. All 8 existing lessons per language have been reworked (32 total), but this does not mean complete language coverage.

For each construct track: recognition; incomplete source; live wording; detail; token/group names and definitions; scope/type rules; uncertainty; common mistakes; lesson links; native example validation; browser tests. Define finite Beginner Core, Intermediate and Advanced lists with owner agreement. No percentage without a defined denominator.

Known areas to verify/expand: C++ pointers/references, containers/templates, structs/classes, switch/do-while/exceptions/lambdas; Python collections, item/attribute writes, comprehensions, classes, exceptions/with, generators, advanced parameters; JS object/method/this, closures, arrow calls, classes, switch/exceptions, modules/async (runtime restrictions separate); C# collections/generics, constructors/properties, inheritance/interfaces, exceptions/switch/patterns, delegates/lambdas/async/LINQ. Cross-language: expression decomposition, multi-token arguments, richer common mistakes and honest whole-program summaries.

## Homepage illustration request
Replace the entire Python example card beside Make sense of the code you write with owner's supplied code→values→logic→understanding artwork. No extra border or container. Reference attachment: image(20261022-090435).png, same artwork as image(20261021-234345).png. Owner will attach to Claude. Its source has opaque dark background, not transparency. Preserve artwork and aspect ratio; do not use CSS filtering/blending as fake background removal. For light theme obtain appropriate transparent/light asset or clearly report the remaining visible rectangle. No automatic runtime download. Static decorative treatment may use empty alt when adjacent copy supplies meaning; otherwise concise alt. Any future animation needs reduced-motion static fallback, no fake loading. Do not stretch or crop visible panels.

## Suggested bounded order
1. Catalogue inventory and finite scope agreement.
2. Useful current-system settings: reading/output size, concept visibility, measured high contrast, optional pin/focus.
3. Typing assistance with undo/IME/editor-alignment verification.
4. Localisation infrastructure and English extraction.
5. Locale-by-locale reviewed content after agreed English baseline.
6. Audio with explicit playback and privacy investigation.
7. Separate real execution tracing feasibility, then state/step/pointer/watch settings only after trace evidence exists.
8. Block bridge and progress in separately defined projects.

## Reusable Claude launcher
Inspect this package and current repository. Select only the next authorised bounded checkpoint. Produce concrete implementation and appropriate tests, not placeholder settings. Preserve current source/storage/runtime boundaries and owner decisions. Record exact passed/failed/skipped/not-run results and actual platform limits. Commit/push intended changes to feature/beginner-companion-v1 if authorised for that checkpoint; stop for review. No merge/deployment or external messages without explicit authority. Planning here does not mean owner approved every proposed implementation detail.
