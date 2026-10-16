# Independent language teaching catalogues

## 1. Scope and separation

Maintain distinct catalogues for `cpp`, `python`, `javascript` and `csharp`.
Each owns its syntax matching, examples, terminology qualifications, incomplete
states and diagnostics. Shared rendering, source-range utilities and generic
concept descriptions are reasonable; sharing code must not route a Python token
through a C++ teaching rule.

A catalogue teaches actual language syntax. The existing custom interpreter is
not the definition of C++, and must not determine what the C++ catalogue accepts.
“Every line” means every region gets appropriate feedback, including a transparent
unsupported state; it does not mean promising complete support for every feature
of four languages immediately.

## 2. Proposed entry contract

This is an engineering proposal, not a required library or parser choice.

| Field | Purpose |
|---|---|
| `id`, `languageId`, `catalogueVersion` | Stable, language-specific identity and version. |
| `conceptId`, `title` | Learning concept and readable title. |
| `coverage` | Explicit supported forms, restrictions and language-version assumptions. |
| `match` | Language-local recognition and contextual requirements. |
| `sourceRanges` | Precise token/construct locations; support multiline constructs. |
| `tokens` | Text, category, role in context, short label and explanation reference. |
| `quickExplanation` | Short meaning while writing. |
| `detailedExplanation` | Purpose, component roles, theory and surrounding relationships. |
| `writingStates` | Empty/incomplete/recognized/malformed/unsupported/uncertain guidance. |
| `examples` | Minimal source, explanation and expected behaviour with provenance. |
| `commonMistakes` | Language-correct mistake, hint and optional correction. |
| `lessonRefs` | Links to terminology/structure lessons. |
| `verificationCases` | Positive, negative, incomplete and cross-language fixtures. |

Do not use HTML strings as the semantic data format. Prefer structured content
with safe rendering and references to source tokens. Versioning permits saved
explanations to declare which catalogue generated them.

## 3. Starter coverage inventory

These are planning categories, not claims of current implementation. Each
catalogue needs an explicit coverage table before it can be called complete.

| Concept | C++ | Python | JavaScript | C# |
|---|---|---|---|---|
| Program structure | Includes, main, braces, statements | Module statements, indentation, blocks | Script/module context, blocks | Chosen top-level or Main form, blocks |
| Variables | Explicit types, declaration, initialization, assignment | Names, assignment, value types | let/const, declaration, initialization, assignment | Explicit types, declaration, initialization, assignment |
| Basic values | Integer, floating, bool, char/string examples with accurate type context | int, float, bool, str, None | number, boolean, string, null/undefined distinctions | int, double, bool, char/string |
| Input/output | cout/cin as explained source | print/input | console.log; input depends on runtime | Console.WriteLine/ReadLine |
| Conditions | if/else, comparisons, logical operators | if/elif/else, comparisons, and/or/not | if/else, comparisons, logical operators | if/else, comparisons, logical operators |
| Loops | while, for and update expressions | while, for/in, range | while, for; later iteration forms explicitly scoped | while, for; foreach explicitly scoped |
| Functions | Return type, name, parameters, arguments, return | def, parameters, arguments, return | Selected function forms, parameters, arguments, return | Selected method context, parameters, arguments, return |
| Collections | Arrays and selected standard containers | Lists and selected collections | Arrays and selected objects | Arrays and selected collections |
| Comments | // and block comments | #; distinguish string literals from comments | // and block comments | // and block comments |

Prioritize a small verified foundation across all four, then expand. Never treat
the existence of a stub/profile as completed teaching coverage. Record planned,
implemented, reviewed and verified coverage separately.

## 4. Context-sensitive examples

- `int age = 45;` in C++/C# creates a typed variable with an initializer.
- `age = 45` in Python binds/rebinds a name; it is not a C++ typed declaration.
- `let age = 45;` in JavaScript introduces a binding; it is not the custom
  teaching language merely because both use `let`.
- `age = 46;` assigns to an existing variable in the relevant language context.
- A semicolon has different roles depending on location: statement ending versus
  separation within a C++/JavaScript/C# for-header. Do not label every semicolon
  “ends this line.”
- Braces may delimit a block or an initializer/object form. Python indentation
  carries block structure; arbitrary braces are not its substitute.
- The same name can identify a parameter, local variable, method or type. The
  source context determines the teaching label.
- C++ stream `<<` and arithmetic bit-shift `<<` must not share a blind explanation.

## 5. Analysis pipeline recommendation

Selected language + source revision → language-local lexical/context analysis →
catalogue match → structured teaching result → quick or detailed renderer.

Use language-aware tokenization and enough structural analysis to associate
blocks, declarations and names. Evaluate parser options during implementation;
this package does not select one. Regex may support narrow, tested cases but must
not pretend to provide full semantic analysis.

Keep explanation capability, diagnostics capability and execution capability
separate in one registry. A language can be explainable before it is executable.
Detection confidence should never override explicit language selection.

## 6. Review process

For each new entry, verify language accuracy, beginner readability, token roles,
source ranges, context, incomplete input, false positives and rendering safety.
Check that wrong-language fixtures do not receive this entry's explanation.
An expected-output example must state whether its result was execution-verified
or is a documented expectation. Do not fabricate runtime evidence.
