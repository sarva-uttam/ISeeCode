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

## Open gaps

| Area | Languages | Gap |
|---|---|---|
| Arguments | Python, JavaScript, C# | Arguments are labelled by their value role (Literal, Name) inside "Arguments"/"Call parentheses". (C++: done in Stage 5A for single-token arguments; multi-token arguments keep their component labels.) |
| Callee naming | Python, JavaScript, C# | A call statement labels the callee "Name"/"Identifier", while the same call inside an initializer says "Function name". (C++: consistent.) |
| Parameter uses | Python, JavaScript, C# | Uses of a parameter inside the body are labelled "Identifier"/"Name", not linked back to the parameter. (C++: done in Stage 5A.) |
| C++ argument counts | C++ | Wrong argument counts are flagged in call statements only, not in calls inside expressions. |
| C++ types | C++ | Pointer and reference semantics, library templates (`vector<int>`), classes and structs are not taught. |
| Expressions | All | Lambdas, ternaries, comprehensions, `new`, indexing chains, string formatting beyond f-strings, and compound boolean logic are explained only as "the result of …" or not covered. |
| Statements | All | `switch`/`match`, `try`/`catch`, `do … while`, `else if` chains beyond the starter forms, classes beyond C# `class` headers, and imports beyond the starter forms are not covered. |
| Python | Python | Unsupported multi-line constructs show "Not covered yet" for the whole logical line, without describing their parts. |
| Overview | All | The overview lists construct titles and counts. It does not yet summarise what the program as a whole does. |
| Mistakes | Some entries | Several entries have no "Common mistakes" section; their disclosures are omitted rather than padded. |
