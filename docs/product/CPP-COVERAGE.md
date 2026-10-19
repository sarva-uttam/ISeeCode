# C++ teaching coverage (catalogue `cpp-1.1.0`)

Updated 17 October 2026 (Stage 5A). This lists the beginner forms the C++
catalogue explains, with their known restrictions. It is **not** complete C++
support: anything else is shown as "Not covered yet", which is not a verdict
that the code is wrong. The same supported forms appear in Help, generated
from `ui/js/catalogues/cpp/catalogue.js`.

Verification key:
- **Tested**: covered by catalogue verification cases plus
  `Tests/unit/cpp-catalogue.test.mjs` / `Tests/unit/explanations.test.mjs`.
- **Browser**: also exercised through the live and detailed views in
  `Tests/e2e/cpp.spec.mjs` or `Tests/e2e/explain-detail.spec.mjs` (Chromium).

| Form | Example | Known restrictions | Verification |
|---|---|---|---|
| Line and block comments | `// note`, `/* … */` | Comments inside a statement are kept, not explained separately. | Tested, Browser |
| Blank lines | (empty line) | Described as spacing in the walkthrough only. | Browser |
| `#include` | `#include <iostream>` | Standard headers named; others described generically. No other preprocessor directives. | Tested, Browser |
| `using namespace std;` | `using namespace std;` | Other using-declarations are not covered. | Tested, Browser |
| `main` | `int main() {` | Only the parameterless form is described as the entry point. | Tested, Browser |
| Declaration (with/without initializer) | `int age = 45;`, `int age;`, `double p{2.5};`, `auto n = 2;`, `int a[3];` | Built-in types, `std::string` and `auto`; one name per statement is explained in detail. Pointer and reference declarations are named with their type and marked "not taught yet". Library templates such as `vector<int>` are not covered. | Tested, Browser |
| Unfinished declaration | `int age =` / `int age =` + new declaration below | Shown as still being written, then "Check this" once left. | Tested, Browser |
| Assignment and compound assignment | `age = 46;`, `x += 1;`, `x *= y + 1;` | Links to the declaration it changes; compound shown as `x = x * (y + 1)`. | Tested |
| Increment / decrement statements | `x++;`, `--x;` | Prefix/postfix difference is not taught in expressions. | Tested |
| Arithmetic, comparison, logical operators | `a + b`, `x >= 18`, `a && !b` | Integer division and remainder described; precedence is not drawn as a tree. | Tested |
| `cout` output | `cout << "Hi " << name << endl;` | `<<` is labelled insertion with a stream and shift otherwise. Literal numbers, characters and `true`/`false` are described as values (cout shows `true` as `1` by default), not quoted as printed text. Never claims output from running. | Tested, Browser |
| `cin` input | `cin >> age;` | Explained as what the program does when it runs; ISeeCode does not run it or take input. | Tested |
| `if` / `else if` / `else` | `if (age >= 18) {` | Braced bodies explained fully. A body without braces (same line or next line) is explained as that one statement; `if (x);` (empty body) and an `else` with no `if` are "Check this". The details explain the comparison, `&&`/`\|\|` and the zero/non-zero rule. `=` in a condition is flagged "Check this" and explained as assignment. | Tested, Browser |
| `while` | `while (n > 0) {`, `while (true) {` | As for `if`. The `while (…);` that ends a `do … while` is named and left "Not covered yet". | Tested |
| `break` / `continue` | `break;`, `continue;` | Linked to the loop they belong to (`break` also to a `switch`); outside a loop, or across a function or lambda, "Check this". | Tested |
| `for` | `for (int i = 0; i < 3; i++) {`, `for (int v : list) {` | Header semicolons labelled as separators. The range-based form is explained briefly. | Tested, Browser |
| Function definition | `int add(int a, int b) {` | Simple value parameters, including default values. No references/pointers/arrays as parameters, templates or member functions. | Tested, Browser |
| Function prototype | `int add(int a, int b);` | Counts as the same function as its definition; arguments are not checked against a prototype alone. | Tested |
| Parameter uses | `return a + b;` inside `add` | Labelled "Parameter" and linked to the definition line; locals and loop counters that shadow a parameter are resolved by scope. | Tested, Browser |
| Function call statement | `greet();`, `add(1, 2);`, `show("x", add(a, 2));` | Arguments paired with parameters when exactly one definition is visible. A wrong argument count is flagged only when there is one definition, no default values and no `...`. Overloads are acknowledged, not resolved. | Tested, Browser |
| Calls inside expressions | `int s = add(x, 2);`, `cout << twice(x);` | Single-token arguments labelled "Argument"; longer arguments keep their component labels. Argument counts are checked in call statements only. | Tested, Browser |
| `return` | `return 0;`, `return a + b;` | Notes a value returned from a `void` function. | Tested, Browser |
| Blocks and closing braces | `{ … }`, `}` | A bare block is explained as a block whose variables end at its `}`; a closing brace names the block it closes (function, if, loop, inner block). | Tested, Browser |

Not covered (shown as "Not covered yet", or named but marked "not taught
yet"): templates and library containers such as `vector<int>`, macros beyond
`#include`, pointer and reference semantics, classes/structs, lambdas, the
ternary operator as a taught form (it appears only inside a "result of …"
description), `switch` (a `break` in it is linked), `try`/`catch`,
`do … while` (its closing `while` is named), and namespaces other than
`std`.

## Sources consulted (17 October 2026)

- cppreference, "if statement": the condition is an expression
  "contextually converted to `bool`", or a declaration.
  https://en.cppreference.com/w/cpp/language/if
- cppreference, "Assignment operators": built-in assignment yields its
  target; `E1 op= E2` behaves like `E1 = E1 op E2` (E1 evaluated once).
  https://en.cppreference.com/w/cpp/language/operator_assignment
- cppreference, "Function declaration": parameter lists, (formal)
  parameters, `void` as an empty parameter list, parameters in scope in the
  body. https://en.cppreference.com/w/cpp/language/function
- cppreference, "Default arguments": calls may omit trailing arguments.
  https://en.cppreference.com/w/cpp/language/default_arguments
- cppreference, "std::boolalpha": by default `true`/`false` are output as
  `1`/`0`. https://en.cppreference.com/w/cpp/io/manip/boolalpha
- cppreference, "Arithmetic operators": integer division truncates toward
  zero; remainder; shift operators, and their stream overloads known as
  stream insertion and extraction.
  https://en.cppreference.com/w/cpp/language/operator_arithmetic
