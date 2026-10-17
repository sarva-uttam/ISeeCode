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

## Open gaps

| Area | Languages | Gap |
|---|---|---|
| Arguments | Python, JavaScript, C# | In call statements, arguments are labelled by their value role (Literal, Name) inside "Arguments" parentheses. Only C++ call statements label each one "Argument". Calls inside expressions label the callee "Function name" but not the arguments in any language. |
| Callee naming | Python, JavaScript, C# | A call statement labels the callee "Name"/"Identifier", while the same call inside an initializer says "Function name". |
| Parameter uses | All | Uses of a parameter inside the body are labelled "Identifier"/"Name", not linked back to the parameter (C++ assignment to a parameter is an exception). |
| Expressions | All | Lambdas, ternaries, comprehensions, `new`, indexing chains, string formatting beyond f-strings, and compound boolean logic are explained only as "the result of …" or not covered. |
| Statements | All | `switch`/`match`, `try`/`catch`, `do … while`, `else if` chains beyond the starter forms, classes beyond C# `class` headers, and imports beyond the starter forms are not covered. |
| Python | Python | Unsupported multi-line constructs show "Not covered yet" for the whole logical line, without describing their parts. |
| Overview | All | The overview lists construct titles and counts. It does not yet summarise what the program as a whole does. |
| Mistakes | Some entries | Several entries have no "Common mistakes" section; their disclosures are omitted rather than padded. |
