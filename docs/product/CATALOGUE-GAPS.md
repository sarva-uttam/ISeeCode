# Teaching-catalogue gaps (for the catalogue-expansion stage)

Recorded 17 October 2026 during Stage 4. These are known limits of the current
starter catalogues, found while verifying the representative programs below.
They are not errors: unsupported forms are shown as "Not covered yet". Help
lists each language's covered forms, generated from the catalogues.

## Programs verified in Stage 4

Run through the live and detailed views and checked in
`Tests/unit/explanations.test.mjs` and `Tests/e2e/explain-detail.spec.mjs`:

- **C++**: `#include`, `using namespace std;`, a comment, a function with a
  parameter and `return`, `main`, declaration with initialization, a later
  assignment, a declaration split across two lines, `if` with a block,
  `cout << … << endl`, and closing braces naming their blocks.
- **Python**: `def` with a parameter, first assignment versus rebinding, a
  bracketed multi-line assignment, `for … in range(…)` with its block end,
  `print(greet("Ada"))`, and an unsupported `lambda`.
- **JavaScript**: `let`/`const` declarations, reassignment, a multi-line
  `const` with a call, `function` with parameters, `if`, `console.log`.
- **C#**: `using`, `class`, a method with a parameter, `Main` with and without
  `string[] args`, declaration and assignment, `Console.WriteLine(Twice(age))`.

## Fixed in Stage 4

- Calls nested inside output arguments (`print(f(x))`,
  `Console.WriteLine(F(x))`) were cut off at the inner `)` and shown as not
  covered. Fixed in the shared `Cursor.until`.
- C# `class Program {`: the brace was part of the type name, and the "Body
  starts" component was missing (same cause).
- C# `Main()` without parameters claimed `string[] args` receives
  command-line arguments.
- C++/JavaScript/C#: an unfinished `x =` followed by a new declaration on the
  next line was explained as if the next declaration were its value. It is now
  "still being written" (and flagged once left behind).

## Fixed in Stage 5A (C++ only)

See [CPP-COVERAGE.md](CPP-COVERAGE.md) for the full C++ table and sources.

- Calls inside expressions (initializers, `return`, `cout`, conditions): the
  parentheses are now "Arguments", and single-token arguments are labelled
  "Argument" and paired with their parameter when that is certain.
- Uses of a parameter inside the body are labelled "Parameter" and linked to
  the definition line. Shadowing locals, loop counters and globals resolve by
  scope.
- Call statements pair arguments with parameters ("sum" → label), quote
  multi-line arguments compactly, and flag a wrong argument count, but only
  with one definition, no default values and no `...`. Overloads are
  acknowledged, not resolved; a prototype plus its definition is one function.
- `if (x = 5)`/`while (x = 5)` is now "Check this", explained as an
  assignment whose value becomes the condition.
- The compound assignment detail was wrong ("x += x is shorthand for
  x = x + x"). It now shows the real equivalent with grouping:
  `x *= y + 1` works like `x = x * (y + 1)`.
- `cin` is explained as what the program does when it runs; ISeeCode takes
  no input.
- Unfinished calls (`int x = add(`) were "Almost done … end with ;"; they now
  say which bracket is missing.
- Output no longer quotes literal values as printed text (`cout << true`
  shows `1` by default; `2.50` shows as `2.5`).
- Pointer and reference declarations no longer read "a int * variable"; they
  name the type and say they aren't taught yet.
- Brace-initialized declarations no longer mention an `=` they don't have.

## Fixed in Stage 5B (Python only)

See [PYTHON-COVERAGE.md](PYTHON-COVERAGE.md) for the full Python table and
official sources.

- Names now follow Python's scope rules (module and function scopes; a
  binding anywhere in a function makes the name local), not the shared
  block-scope lookup. Before, a name assigned inside a function leaked to
  module-level uses, and assigning a global's name inside a function was
  explained as rebinding the global.
- `count = count + 1` / `count += 1` inside a function without `global` is
  "Check this" (`UnboundLocalError`) with the `global` fix. Uses in a loop
  are not called errors. `global`/`nonlocal` statements are explained.
- Call statements label the callee "Function name" (was "Name"). Arguments are
  labelled at all call sites, keyword arguments are named (their `=` is not an
  assignment), and arguments are paired with parameters. Missing, extra,
  unknown and repeated arguments are flagged only when the def is certain.
- `if x = 1:` was explained as a check; it is now a syntax error ("Check
  this"). `:=` is a coverage boundary.
- `input()` is explained as what the program does when it runs.
  `print(None)` and numbers are described as values. `sep=` is respected.
- `range()` detail matches the 1-, 2- or 3-argument form. `//` explains
  flooring with a negative example. A function without a `return` value is
  described as giving back `None`.
- Augmented assignment showed "x += x is shorthand for x = x + x"; it now
  shows the real equivalent with grouping.
- Comprehensions were "a list of 1 item"; lambdas and comprehensions are now
  described as untaught, and their names aren't linked to unrelated
  bindings.
- `return` and `nonlocal` outside their allowed places are syntax errors
  ("Check this").

## Fixed in Stage 5C (JavaScript only)

See [JAVASCRIPT-COVERAGE.md](JAVASCRIPT-COVERAGE.md) for the full table and
MDN references.

- Names follow JavaScript's rules (`catalogues/javascript/scope.js`): block
  scope for `let`/`const` (including inner names that hide outer ones from
  the start of their block), function scope for `var` (before, a `var`
  stayed visible after its function), hoisted function declarations.
- The temporal dead zone is "Check this" (`ReferenceError`), but only when
  certain. A use inside a function body is never claimed as an error.
- Call statements label the callee "Function name" (was "Identifier").
  Arguments are labelled everywhere and paired with parameters for certain
  declarations. Missing arguments (`undefined`), defaults, extra arguments
  and rest parameters are explained; **no count is ever flagged**, because
  JavaScript allows these calls.
- Parameter uses are labelled "Parameter". Default parameter values were
  silently dropped from the parts; they are now labelled.
- `if (x = 5)` is "Check this", explained as assignment with `===`/`==`
  suggested.
- `&&`/`||` now say they return an operand. `==` is described without
  implying `===` is mandatory.
- `const` explains that arrays/objects can still change; changing an element
  of a `const` is not flagged. `var` is explained briefly.
- Functions without a `return` value give back `undefined`; `return` outside
  a function is "Check this".
- Printed numbers and `null`/`undefined` are described as values. Templates
  with `${…}` are no longer called fixed literals.
- Destructuring braces were treated as a block (`}` "closes the block"); they
  are now a pattern inside one statement (a JavaScript-only rule in the shared
  structure builder).

## Fixed in Stage 5D (C# only)

See [CSHARP-COVERAGE.md](CSHARP-COVERAGE.md) for the full table and
Microsoft Learn sources.

- Names follow C#'s rules (`catalogues/csharp/scope.js`):
  - A local's scope is its whole block, so using it above its declaration is
    "Check this".
  - A nested block can't reuse a local or parameter name from an enclosing
    block. Before, an inner block written first was missed, and a local with
    a parameter's name wasn't flagged. Blocks side by side may reuse names.
  - Fields can be used anywhere in their class.
- The callee is "Method name" everywhere. Before, call statements said
  "Identifier", including `WriteLine`, which said "Method". `Console` is a
  class.
- Arguments are labelled and paired everywhere. Named arguments are
  recognized; before, `greeting:` was labelled as the `?:` operator.
- A method with a default parameter value was "Not covered yet". Defaults
  are now labelled, and optional-before-required is "Check this".
- Argument counts are checked only when every candidate method is visible
  (one class, no base class, `partial` or `using static`). Overloads are
  acknowledged, not resolved, and an error is claimed only when no version
  fits.
- Parameter uses are labelled "Parameter".
- `if (age = 5)` was explained as a check. It is now an error for a known
  non-bool, explained for a `bool`, and given no verdict when the type is
  unknown. `if (count)` with an `int` is "Check this", because C# has no
  truthiness.
- `int / int` division is explained (with the fix) when both types are
  certain. Casts are labelled.
- `const` claimed a later assignment would work. That assignment is now
  "Check this", and so is a non-constant value. `readonly` is contrasted,
  fields are explained briefly, and modifiers on locals are flagged.
- `var` is described as compiler-inferred static typing.
- `nums[0] = 9` said it "replaces its value". It now changes one element.
- Assigning to a `foreach` variable is "Check this".
- `return` with a value in a `void` method was only a detail. It is now
  "Check this", and so is a bare `return;` in a non-void method.
- A non-static `Main`, or another unsupported signature, is no longer
  presented as the entry point.
- `using` is explained as not installing or running anything.
  `Console.ReadLine` is described as what happens when the program runs.
- `int x = x + 1;` is "Check this" (unassigned local). `int j = (j = 1);` is
  not flagged.

## Fixed in CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW (all four languages)

See [CATALOGUE-REVIEW.md](CATALOGUE-REVIEW.md) for every finding, its
severity, before and after text and sources. In brief: several names in
one declaration; bodies without braces and empty bodies; `else` without
`if`; the closing `while` of a do-while; `break`/`continue` in every
language; bare blocks; condition details; names whose block has ended;
literals that don't fit a C# type; simple C# unassigned reads and missing
returns; and consistent wording across the catalogues. Its section 7 lists
the follow-ups found during the review.

## Open gaps

| Area | Languages | Gap |
|---|---|---|
| C# scopes and calls | C# | Definite assignment beyond a variable's own initializer and the simple case where nothing between the declaration and the use mentions the name, lambdas, pattern/out/catch variables, properties, inheritance and `using static` imports aren't modelled. Argument types and positional-after-named order (CS1738) aren't checked. |
| JavaScript scopes | JavaScript | Classes, `this`, closures beyond parameters, catch parameters and destructured names aren't part of the scope model. |
| Python argument counts | Python | Checked in call statements only, and only for plain defs (no decorators, `*args`, `**kwargs` or annotations). |
| Python scopes | Python | Classes, comprehensions, lambdas, `:=`, `with`/`except` targets and `del` are not part of the scope model. |
| C++ argument counts | C++ | Wrong argument counts are flagged in call statements only, not in calls inside expressions. |
| C++ types | C++ | Pointer and reference semantics, library templates (`vector<int>`), classes and structs are not taught. |
| Expressions | All | Lambdas, ternaries, comprehensions, `new`, indexing chains, string formatting beyond f-strings, and compound boolean logic are explained only as "the result of …" or not covered. |
| Statements | All | `switch`/`match`, `try`/`catch`, `do … while` (only its closing `while` is named), expression statements such as `x == 5;`, `else if` chains beyond the starter forms, classes beyond C# `class` headers, and imports beyond the starter forms are not covered. |
| Python | Python | Unsupported multi-line constructs show "Not covered yet" for the whole logical line, without describing their parts. |
| Overview | All | The overview lists construct titles and counts. It does not yet summarise what the program as a whole does. |
| Mistakes | Some entries | Several entries have no "Common mistakes" section; their disclosures are omitted rather than padded. |
