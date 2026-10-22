# Structure and terminology lessons

## 1. Learning objective

A pupil should be able to point to a component and answer “What is this called?”
and “What is its role here?” Lessons support classroom questions about types,
variable names, values, operators and statement structure. They must also explain
how those components work together.

## 2. Required visual pattern

Show a short language-specific code example. Point an arrow at every meaningful
component, give each a concise label, and place the fuller theory below. Components
are individually focusable/selectable. Selecting one highlights its code range,
label and matching theory. Do not rely on hover.

Use real text for code/labels and programmatically anchored arrows rather than a
flat illustration. Arrows must continue to target the correct token after zoom,
wrapping, font resizing and responsive changes. The exact SVG/DOM implementation
is open. On small screens, use a layout that preserves every association, such as
stacked component cards with leader lines. Supply the same information in linear
reading order without arrows for assistive technology.

## 3. First worked lesson: typed initialization

Language: C++; comparison to C# belongs in a separately selected context.

```cpp
int age = 45;
```

The owner's four main components are `int`, `age`, `=` and `45`. Teach the complete
statement's semicolon as a fifth meaningful component. Spaces are visual
separators here, not a sixth language token.

| Token | Short label | Exact terminology | Theory below the diagram |
|---|---|---|---|
| `int` | Type | Keyword specifying the integer type here | The variable stores whole-number values within this type's limits. Avoid promising one universal integer size for every language/platform. |
| `age` | Identifier | Identifier naming a variable | The programmer chooses this name. Later references use the name to access the variable. Explain naming rules with language-correct examples. |
| `=` | Initializer | The `=` token introduces the initializer in this declaration | This gives the new variable its starting value. “Initializer” is a short teaching label for this contextual role, not a claim that `=` is always a distinct initializer token category. |
| `45` | Literal | Integer literal | A value written directly in source. It supplies the starting value here. |
| `;` | Terminator | Semicolon ending this declaration statement | Ends the statement; it does not inherently end a visual line of source. |

The whole is a variable declaration with initialization. Distinguish the literal
`45`, the initializer expression `45`, and the entire declaration as different
levels of description even when the literal and expression share a source range.

### Contrast lesson: assignment

```cpp
age = 46;
```

Here `age` refers to an existing variable and `=` is used for assignment. Explain
why this differs from creating a variable. Do not transfer C++/C# declaration
terminology blindly to Python assignment.

## 4. Equivalent introductory lessons

| Language | Example | Language-specific teaching |
|---|---|---|
| Python | `age = 45` | Identifier/name, assignment operator, integer literal; no required semicolon. Explain name binding in beginner language. |
| JavaScript | `let age = 45;` | Declaration keyword, identifier, initializer role, number literal, semicolon. Do not call let a numeric type. Explain semicolon behaviour accurately without implying every valid statement requires a written semicolon. |
| C# | `int age = 45;` | Type keyword, variable identifier, initializer role, integer literal, semicolon. Use C# rules and examples independently. |

The learning interface can be shared; each lesson's content and analysis belong
to its selected language.

## 5. Proposed lesson sequence

1. Code, line, statement, expression and block: distinguish the terms.
2. Keywords, identifiers, literals, operators and punctuation.
3. Variables: name, type/value, declaration, initialization and assignment.
4. Expressions: operands, arithmetic, comparisons and evaluation order.
5. Conditions: condition expression, branch and body.
6. Loops: condition, body, iteration and update.
7. Functions/methods: definition, call, parameter, argument and return value.
8. Program structure for the language: entry context, imports/includes and scope.

Lessons should be short and linked from relevant editor explanations. Prerequisite
labels may guide learners without creating the deferred audience-specific paths.

## 6. Practice extension (proposed, not first-release requirement)

After the worked example, hide labels and ask the pupil to identify a component.
Accept appropriate equivalent terminology when technically correct. Explain an
incorrect choice instead of giving only a red cross. A second exercise asks the
pupil to explain the role in a new example, checking understanding rather than
memorized colour. Objective quiz delivery and progress tracking remain future
implementation choices.

## 7. Accuracy pitfalls to check

- Do not call all coloured parts keywords.
- Do not treat variable name, stored value and type as interchangeable.
- Distinguish parameter in a definition from argument at a call.
- Distinguish `=` from equality comparison; use the selected language's operators.
- Do not equate a source line with a statement.
- Do not label a closing brace generically when its matching block is known.
- Teach static code structure independently of observed runtime behaviour.

## 8. Lesson coverage

Updated 19 October 2026 (LESSON-PROGRAM-LAYOUT). All eight lessons in the
sequence have been reworked and verified as annotated lessons in all four
languages; none remains starter content. Checked by listing every lesson:
each of the 32 has two to five headed figures, theory sections and a
complete Try it program. They are not uniform: the lessons reworked in
Stages 6A–6E predate the newer format, so they have no stated "Goal" line,
and Variables, Lines/statements, Conditions and Functions have no separate
common-mistakes section (Loops has one). Whether to bring them in line is an
owner decision, not a gap in coverage.

| Lesson | Stage | Examples per language | Verified |
|---|---|---|---|
| Variables (Python: names and assignment) | 6A | Declaration with initializer (Python: binding); later assignment | Unit and Chromium browser tests; visual checks |
| Lines, expressions, statements and blocks | 6B | Expression in a declaration (Python: assignment); one statement over two lines; two statements on one line (C++, C#); a block under `if` | Unit and Chromium browser tests; visual checks |
| Conditions and comparisons | 6C | A comparison and its result; the `if` header; if/else branches (Python also `elif`); `=` versus `==` (`===` in JavaScript) | Unit and Chromium browser tests; visual checks |
| Loops | 6D | Repeating by hand; a `while` loop's parts; body versus the statement after the loop; a counting `for` header (Python: `for … in range`, then `while`); numbered teaching walkthrough; common mistakes | Unit and Chromium browser tests; visual checks |
| Functions (C#: Methods) | 6E | The definition's first line; body and `return`; the call and its arguments; showing versus returning; local names; parameter–argument table; walkthrough of the call | Unit and Chromium browser tests; visual checks |
| Keywords, identifiers, literals, operators and punctuation (Python: keywords, names, literals, operators and delimiters) | 8D.1 | Five kinds in one statement (Python: four, no keyword); kinds of literal; keyword or library (built-in) name; summary table; common mistakes | Unit and browser tests (Chromium; Firefox since LESSON-ASSIGNMENT); native g++, CPython, Node.js and .NET SDK runs of Try it; visual checks |
| Assignment (Python: binding a name again) | LESSON-ASSIGNMENT | Creating the variable (Python: first binding); assigning a new value later; using the old value (`count = count + 1`); assignment or comparison; compound (Python: augmented) assignment; walkthrough; common mistakes | Unit and browser tests in Chromium and Firefox; native g++, CPython, Node.js and .NET SDK runs of Try it; visual checks |
| How a program is laid out | LESSON-PROGRAM-LAYOUT | The whole program, marked in sections; one focused figure per part (library or import, the definition and its body, statements in order with the call); C#: `using`/`class`/`static` and a top-level-statements version; walkthrough; common mistakes | Unit and browser tests in Chromium and Firefox; native g++, CPython, Node.js and .NET SDK runs of Try it (and of the C# top-level figure); visual checks |

### Lines, expressions, statements and blocks

- **Figures.** Token notes point at one token. Range notes have a marker: a
  bracket under the exact text (expression, one-line statement) or a brace
  right of the code beside the lines (multi-line statement, block, whole
  `if`). Nested brackets go deeper; braces for larger structures sit further
  right, each in its own column. Separate small figures keep each level
  readable instead of one crowded diagram.
- **C++.** Declaration statement and its initializer expression; the line
  break is space; the block is a compound statement and counts as one
  statement; `if (…);` makes an empty body. Try it is a complete `main`.
- **Python.** Normally one statement per line; brackets join physical lines
  into one logical line; assignment is a statement and `=` is not part of the
  expression; the block is the indented lines under a `:` header; `;` is
  allowed between simple statements but discouraged and never makes a block.
- **JavaScript.** `let`/`const` lines are declarations, a separate grammar
  category from statements; an assignment is an expression used as an
  expression statement; automatic semicolon insertion and when it does not
  happen (`+ 10` on the next line, lines starting with `(` or `[`); a
  declaration can't be an unbraced `if` body.
- **C#.** A statement is a complete command; the initializer is an expression
  within the declaration statement; only assignment, call, increment and
  decrement, `new` and `await` expressions can be statements (`price * 3;` is
  an error); the block is one statement; examples go in `Main` or top-level
  statements, both valid. Try it uses top-level statements.

### Conditions and comparisons (Stage 6C)

- **Order.** A comparison and its true/false result come first, then the
  `if` header (keyword, parentheses or colon, condition), then the branches,
  then `=` versus `==`. Each is a separate small figure; the header figure
  is labelled as only the first line.
- **Branch walk-through.** Captions say what the code *would* do with the
  values written above (with `age` 20, the first branch) and that ISeeCode
  doesn't run it. There is no branch highlighting.
- **C++.** The condition is converted to `bool` (zero false, anything else
  true), so `if (score = 8)` compiles and is always true; a condition can be
  a `bool` variable or a number, not only a comparison.
- **Python.** Colon and indentation; `elif`; `if score = 8:` is a
  `SyntaxError`; truthiness (`False`, `None`, zero, empty string or list are
  false); `:=` mentioned, not taught.
- **JavaScript.** `===` and `!==` taught first; `==` described as valid
  loose equality that converts types; `if (score = 8)` assigns and is
  truthy; falsy values listed once.
- **C#.** Conditions must be `bool`; `if (score = 8)` and `if (count)` are
  errors; no truthiness.

### Loops (Stage 6D)

- **Order.** Repeating an action by hand, then the same action as a
  `while` loop with its parts, then what is inside the body versus after
  it, then a counting `for` (the first line only). Python shows
  `for n in range(1, 4):` before its `while`.
- **Walkthrough.** A numbered list headed "Teaching walkthrough: what the
  while loop would do", stating that ISeeCode doesn't run it. It ends at
  the boundary (`4 <= 3 is false, so the loop stops`).
- **C++ / JavaScript / C#.** The condition is checked before every
  iteration, including the first; the `for` header's three sections;
  JavaScript's `let` counter; C# conditions must be `bool`. JavaScript's
  existing one-line `for...of` note and C#'s `foreach` note are kept, not
  expanded.
- **Python.** `for` takes each value of `range(start, stop)` (stop
  excluded) and has no condition or update to write; `while` needs the
  update indented inside the body.
- **Mistakes.** Missing update (infinite loop; some programs loop forever
  on purpose), off by one, false from the start (zero iterations),
  statement outside the body, indentation.
- **Not covered.** `do … while`, `break`/`continue`, nested loops,
  `for...in`/`for...of` beyond the existing note, iterators.

### Functions and methods (Stage 6E)

- **Order.** Purpose (adding two numbers), the definition's first line,
  the body and `return`, the call, showing versus returning, local names.
  Defining a function doesn't run its body; a call does.
- **Parameters and arguments.** Parameters are labelled in the header
  figure and arguments in the call figure; a table (caption, column and
  row headers) matches them by position. Parameters receive values, not
  the caller's variable names. There are no arrows between figures.
- **Return versus display.** `return` gives a result back and ends that
  call; output only displays. C++ and C# `void` (not `null`), Python
  `None`, JavaScript `undefined`.
- **Local names.** Parameters and locals exist only inside the function.
  Python: the whole function, not a smaller block. JavaScript: `let`
  belongs to its block; `var` is said to differ and isn't taught.
- **Language terms.** C# says "method" throughout and explains `static`
  only so `Main` can call `Add`. JavaScript doesn't check argument counts
  (`add(2)` makes `b` `undefined`). The existing arrow-function note is
  kept as "not covered here".
- **Not covered.** Overloads, default/named/rest arguments, recursion,
  lambdas, closures, `global`/`nonlocal`, references and mutation.
- **Table on small screens.** At 320 px the table is a few pixels wider
  than the column and scrolls inside its own container (the page itself
  doesn't scroll sideways); from 360 px it fits.

### Keywords, identifiers, literals, operators and punctuation (Stage 8D.1)

- **Why this family.** No Input/Output lesson exists in the sequence, so the
  earliest remaining starter lesson (number 2) was chosen. Assignment and
  How a program is laid out stay starter content.
- **Order.** A stated goal; a short prerequisite (statements are made of
  tokens; spaces, line breaks and comments separate tokens; variables in a
  sentence, with the Variables lesson for detail); one statement with every
  token labelled by its kind, followed by how the parts work together;
  kinds of literal; keyword versus library or built-in name; a summary
  table (caption, column and row headers); operator or punctuation; colour
  versus kind; common mistakes; what Try it loads and what it is expected
  to print.
- **`=` in a declaration or assignment statement** is labelled
  punctuation (Python: a delimiter) as a *grammatical* classification;
  the assignment operator is named where it is one (`total = 5;`). This
  follows each language's grammar: C++ and C# group operators and
  punctuators as one kind of token, ECMAScript calls all of them
  punctuators, and Python's reference lists `=` and `:` among delimiters.
  *Corrected in LESSON-ASSIGNMENT:* Stage 8D.1 also said this `=` "computes
  nothing", which mixed the grammatical label with behaviour. The lesson now
  says the initializer it introduces is evaluated and initializes the
  variable; that an assignment expression in C++, JavaScript and C# has a
  result; and that Python's ordinary assignment is a statement with no value.
  A unit test keeps the old phrase out.
- **C++.** `int`, `char` keywords; `4.5`, `'A'`, `true` (a keyword and a
  literal); `std` and `cout` as library identifiers, `::` scope resolution,
  `<<` whose meaning depends on its operands; header names noted as a sixth
  kind of token in the standard. Run unavailable, said in the lesson; Try it
  is a complete `main` that g++ compiles and runs in the unit suite.
- **Python.** Titled "Keywords, names, literals, operators and delimiters",
  using the reference's own terms; no keyword in the first statement; line
  breaks and indentation are tokens; `True`/`False`/`None` keywords that are
  values; `and`/`or`/`not` keyword operators; `print` as a built-in name, and
  `print = 5` hiding it (`TypeError` afterwards).
- **JavaScript.** `const` (always reserved) in the first figure; `true`,
  `false`, `null` reserved literals, `undefined` a built-in name; `console`
  provided by the environment; the dot as property access; `$` allowed in
  names. States that ISeeCode's JavaScript runner has no `prompt()` and no
  standard input, so the values come from the code.
- **C#.** `int` as `System.Int32`, `string` a keyword (unlike C++);
  `Console` a class name, `.` member access; `console.WriteLine` and a
  missing `using System;` both CS0103; `@class` mentioned once. Try it has
  `using System;`, since Run adds no usings.
- **Input.** Not an input lesson: the Try it programs read nothing, and the
  Python and C# lessons say Program input can stay empty. Accepting Try it
  still clears any Program input; cancelling keeps code and input
  (browser test).
- **Checked natively (19 October 2026).** Try it output `Big` then `10` in
  g++ 15.2 (`-std=c++17 -Wall -Wextra -pedantic-errors`), CPython 3.14.4,
  Node.js 24.20.0 and the .NET 10 SDK 10.0.402 (csc, C# 14); the shipped QuickJS, Pyodide and
  .NET runtimes print the same in Chromium and Firefox. The mistakes were
  checked too: `class = 3` and `let class = 3;` are SyntaxErrors,
  `int class = 3;` fails in g++ and csc, `print = 5` then `print("Hi")`
  raises `TypeError`, `Console.log` raises `ReferenceError`, and
  `console.WriteLine` and `Console` without `using System;` give CS0103.
- **Not covered.** Soft and contextual keywords (`match`, `var`), comments
  as a topic, escape sequences, number formats other than decimal, operator
  precedence.

### Assignment (LESSON-ASSIGNMENT)

The identifier LESSON-ASSIGNMENT is used instead of a stage number so it
isn't confused with the release plan's checkpoint 8D (C++ Run).

- **Order.** Goal; prerequisites (variable or name, expression); creating
  the variable (`int age = 45;`, Python `age = 45`); assigning 46 later;
  using the old value (`count = count + 1`); assignment or comparison
  (`age = 46;` then `same = age == 46`, JavaScript `===`), which also shows
  an initializer; compound assignment `count += 2`. Then how the parts work
  together, a five-step teaching walkthrough (expected behaviour, labelled
  as not a recorded execution), language rules, common mistakes and Try it.
- **Labels.** `=` is "Initializer" in a declaration and "Assignment" where it
  assigns, from the same catalogue as the editor; the comparison is "Equal
  to" or "Strictly equal". Figures label the **Target**, the **Right-hand
  expression** (a bracket under `count + 1`, "Evaluated first") and the
  value it **reads** (inside the bracket; tapping it selects the smaller
  part).
- **Evaluation.** In these simple examples the right side is evaluated
  first, then stored or bound; the lesson doesn't generalise the order
  beyond them.
- **Assignment as an expression.** C++: the result is the target variable
  (an lvalue); JavaScript and C#: the value assigned; so `a = b = 0;` works.
  C++ and JavaScript accept `if (score = 8)`; C# rejects it (an `int` isn't a
  `bool`); Python's assignment is a statement with no value, and
  `if age = 46:` is a `SyntaxError` (`:=` mentioned, not taught).
- **Compound assignment.** For a number variable, `count += 2` does the
  same as `count = count + 2` except the target is evaluated once (C++,
  JavaScript, C#). Python quotes its reference: "similar, but not exactly
  equal", with in-place changes for some objects such as lists. JavaScript
  notes that `+=` joins strings.
- **C++.** Declaration with initialization versus assignment; scope;
  `age = "old";` is an error, `age = 46.7;` compiles and keeps 46 (GCC warns
  with `-Wconversion`); reading an uninitialised `int` is a mistake.
- **Python.** Binding and rebinding with no declaration; rebinding to a
  different type is allowed; assigning inside a function makes the name
  local to the whole function (`UnboundLocalError` for `count += 1`);
  `NameError` before any binding; no `++`.
- **JavaScript.** `let` for a variable that changes; a `const` binding
  can't be reassigned (`TypeError` when the line runs) but an object it
  holds can change; `===` taught, `==` described as valid loose equality
  (`46 == "46"` is `true`, `46 === "46"` is `false`); redeclaring with `let`
  is a `SyntaxError`.
- **C#.** Typed declaration versus assignment; types must match or convert
  implicitly (CS0029 for a string, CS0266 for a `double`); a local can't be
  read before it is definitely assigned (CS0165), and can after `age = 45;`;
  `46 = age;` is CS0131; `if (age = 46)` is an error.
- **Mistakes in every language.** `=` for comparison, the wrong way round
  (`46 = age`), and expecting another variable initialised from this one to
  follow later changes. C++, JavaScript and C# also cover declaring twice.
- **Try it.** A complete program with no input: C++ in `main` with
  `<iostream>`, C# top-level with `using System;`. It is expected to print
  46, then 4, then `age is 46`. Python's and C#'s lessons say Program input
  can stay empty.
- **Checked natively (19 October 2026).** The same output from g++ 15.2
  (`-std=c++17 -Wall -Wextra -pedantic-errors`), CPython 3.14.4, Node.js
  24.20.0 and the .NET 10 SDK 10.0.402 (csc, C# 14), and from the shipped
  QuickJS, Pyodide and .NET runtimes in Chromium and Firefox. Every error
  and warning named in the lesson was reproduced with those tools.
- **Tests in Firefox.** The newer lesson families' browser tests (Stage
  8D.1 and this one) are in `Tests/e2e/lesson-families.spec.mjs`, which the
  tracked Playwright configuration runs in Chromium and Firefox. The figure
  measurement helpers are shared from `Tests/e2e/lesson-helpers.mjs`. The
  older lessons' tests still run in Chromium only.
- **Not covered.** Chained assignment beyond a mention, destructuring,
  `++`/`--` beyond the Loops lesson, `:=`, compound assignment on strings or
  lists, references and aliasing, C# `ref` assignment and `??=`.

### How a program is laid out (LESSON-PROGRAM-LAYOUT)

- **Goal.** How the parts of one small complete program fit together and
  where running starts. It doesn't repeat the first lesson's lines,
  expressions, statements and blocks.
- **One program per language**, reusing `add(a, b)` from the Functions
  lesson and printing `Start` before the call. The first figure is the whole
  program (the Try it code), marked only in whole sections with braces
  beside the lines; the following figures each look at one part, so no
  figure labels every token.
- **Walkthrough** with labelled steps: source arrangement, definition,
  (start,) call, return to the caller. Headed as what the example would do,
  "kept to what the example needs", not a recorded execution.
- **C++.** `#include <iostream>` as a preprocessor directive; explicit
  `std::` with `::` explained; `add` defined above `main` because C++
  doesn't look ahead (a prototype is the alternative); `main` called at
  start, after the initialization of certain global objects (none in the
  example); `return 0` and the rule that `main` alone may omit it;
  `using namespace std;` kept as a note. Run unavailable; Try it is for
  study with Explain.
- **Python.** Module-level statements run from the top; `import math`;
  `def` is an executable statement that binds the name without running the
  body (quoted from the reference); calling before the `def` is a
  `NameError`; `if __name__ == "__main__":` described as optional and not
  used.
- **JavaScript.** An ordinary synchronous script: a function declaration is
  hoisted (callable from above it) but its body waits for a call; a `const`
  can't be used before its line (`ReferenceError`); the runner provides
  `console.log` but no page, Node.js features or modules. A runtime test
  checks these claims in QuickJS.
- **C#.** `using System;`, `class Program`, `static int Add` and
  `static void Main()` as the main example; `static` explained only as
  "callable without an object", which `Main` needs; method order inside a
  class doesn't matter. A separate figure shows the same program with
  top-level statements and a local function, valid and accepted by Run;
  the lesson says not every C# program writes `Main` out and that nothing
  adds `using` directives. Mistakes CS5001, CS0120 and CS0103.
- **Links.** Explanations of `#include`, `using`, a C# class, Python
  `import` and C++ and C# function definitions already linked here; Python
  `def` and JavaScript `function` now do too (lesson links only; catalogue
  versions unchanged, as in Stage 7D.1).
- **Checked natively (19 October 2026).** Try it output `Start`, `5` (Python
  also `3.0`) from g++ 15.2, CPython 3.14.4, Node.js 24.20.0 and the .NET
  10 SDK 10.0.402, and the C# top-level figure compiled and run with the
  same output; the shipped runtimes print the same in Chromium and Firefox.
  Each error the lesson names was reproduced: g++ "'add' was not declared
  in this scope", "undefined reference to `main'", "a function-definition is
  not allowed here"; Python `NameError` for `add` and `math`; JavaScript
  `ReferenceError` for `total`; C# CS5001 (no static `Main`, and lower-case
  `main`), CS0120 and CS0103.
- **Not covered.** Header files and several source files, C++ global and
  static initialization, Python packages and `__main__` in depth,
  JavaScript modules and asynchronous code, C# namespaces, access modifiers
  and command-line arguments.

### Examples and Try it (Stage 6B.1)

Figures show short fragments. Try it loads a complete example: C++ inside
`int main()`; C# as top-level statements (with `using System;` where it uses
`Console`); Python and JavaScript as scripts. Since Stage 6C every lesson's Try
it code (C++, Python, JavaScript) is checked by `g++`, Python's parser and
`node --check` in `Tests/unit/lesson-examples.test.mjs` (each skipped, never
passed, when the tool is missing). Since Stage 8B the C# Try it code is
compiled by the .NET SDK's own compiler (`csc`, C# 14, no implicit usings)
and run by the .NET 10 runtime in the same test, and its output must equal
the recorded output in `Tests/fixtures/csharp-lesson-output.mjs` (skipped
without a .NET 10 SDK; set `DOTNET`). The browser tests run the same programs
with the shipped runtime (`Tests/e2e/csharp-run.spec.mjs`).

### Figure formats (LESSON-VISUAL-DECOMPOSITION)

The owner revised R5.4's blanket "no arrows" rule
([FRONTEND-PLAN.md](FRONTEND-PLAN.md#lesson-visual-decomposition--open-annotated-figures-implemented-awaiting-review)):
figures are set like an open textbook, and **short local arrows are allowed**
where a term can't sit right at its token. Long connectors to distant label
cards remain unwanted and are not used. All 123 figures in the eight
lessons of the four languages use one renderer
(`ui/js/views/lessonFigure.js`); the teaching content is unchanged except
the corrected example below.

**Annotations are explicit.** Every annotation in the lesson data has a
stable `id` and its source offsets `at: [start, end]`; `find` stays as a
check that the offsets still hold that text (`resolve.js` refuses a range
that isn't on token boundaries or doesn't match). Text is never searched
for, so a repeated `int`, `=` or `;` is always the occurrence the lesson
means. Optional `level: "more"` and `mark` (`underline`, `oval`, `bracket`,
`brace`).

**No box.** The code sits on the lesson's reading surface with no
background, border or shadow; figures are separated by whitespace and a
faint rule. A figure over several lines has a faint gutter of line numbers
(generated content, never copied). The code's text and spacing are never
changed: terms go into rows above or below a line instead (R5.4 widened
tokens; that is gone).

**Marks**, placed from the measured positions of the tokens in each range:

- **A. One token:** an underline in the token's colour (an oval in muted
  gold for an operator or punctuation), and its term in neutral annotation
  text, right under the token. An oval is a stadium (half-circle ends:
  upright for tall characters, flat for wide ones) fitted to the
  character's measured ink: it holds the ink with clearance and keeps at
  least 1px from the ink of a character beside it (the `0` in `10;`),
  reaching into a space beside the token or growing taller up to the line's
  height when it must. Where no oval can do both (very small text), the
  figure uses the smaller layout or the list instead. When terms would collide, a term goes to a
  further row below (at most three) or above (at most two) the line,
  joined to its token by a short vertical arrow; a term always spans its
  token's centre, so no arrow crosses code, another term or another arrow.
- **B. An expression or statement on one line:** a teal bracket under
  exactly its text, with its term under the bracket. Nested ranges step
  down, the smallest nearest the code.
- **C. Anything over several lines** (a block, a body, a statement or an
  expression split over lines): a teal brace right of the code beside
  exactly those lines, its term beside the brace's point. Nested structures
  get separate lanes, the innermost nearest the code. On lines a range only
  partly covers (an expression continued on the next line; a block that
  opens after an `if` condition), its text is shaded teal too, so the
  brace's lines aren't mistaken for the range.

**Essential terms first.** A figure shows the terms the lesson marks as
essential; the others (`level: "more"`) appear with **Show all terms
(n more)** under the figure (`aria-expanded`, keyboard operable), which lays
the figure out again. Every part is always in the parts list ("What each
part is"), in the list arrangement and reachable by tapping its code.

**Placement.** The marked-up figure (code, marks and terms) is centred in
the lesson's width; the code inside it stays left-aligned with its
indentation, with room above and below for rows of terms. Figures are
never scrolled sideways or shrunk below the smaller code size to fit.

**Fallback.** When the marked-up code doesn't fit at the normal size, the
same layout is tried with smaller code (1.05rem); if it still doesn't fit
(narrow windows, enlarged text, ovals that can't keep clear), the figure is
a **list**: the code exactly
as written and every part as its source text and its term, in reading
order. The old distant label-and-arrow layout is not a fallback. Layout is
redone after a resize, font loading, text-size changes and the toggle. With
all terms shown, the list keeps **Show fewer terms**, so the essential
figure can come back.

**Colour** (theme-specific, `tokens.css`, each at least 4.5:1 on every
surface it is used on, unit-tested): inside lessons, solid IDE-style syntax
colours: types blue, keywords magenta, names light blue (dark navy in the
light theme), values green, operators and punctuation neutral. Terms and
arrows are neutral annotation text (light grey on dark, dark charcoal on
light), never a syntax colour; structures' brackets and braces are teal;
local emphasis is muted gold; a selected operator's oval a restrained
purple, drawn heavier. Marks differ by shape (underline, oval, bracket,
brace), not by colour alone. Red is not used.
Selection always has a non-colour cue too (outline, underline or heavier
mark). The workspace editor keeps its own code colours.

**Reading order and interaction** (tips in `ui/js/views/termTip.js`):
- The terms are buttons: one-token parts left to right, then the larger
  parts in source order, each after the parts it contains.
- Every token with a name in the lesson or the catalogue shows it on hover
  and on keyboard focus. The code is one Tab stop; arrow keys, Home and End
  move between its named tokens (punctuation is not a Tab stop of its own).
  The tip is linked with `aria-describedby`, never takes focus or the
  pointer, stays inside the window, sits below (or above) its token
  without covering it, and moves nothing.
- A click, tap, Enter or Space selects the smallest part containing the
  token and shows its explanation right under the figure, with **Part of**
  buttons for each larger part around it. The terms on the figure and the
  theory list select too. Escape hides the tip, then the explanation.
  Selecting text to copy selects nothing.

**The owner's example** (C++ and C#), `int price = 4;` /
`int total = price * 3` / `    + 10;`: both `int` Type; `price` and `total`
Identifier (variable names); each `=` "Introduces initializer" (never
"Initializer" alone); `*` Multiplication; `+` Addition; `4`, `3`, `10`
Integer literal; each `;` Terminator; line 1 a Declaration statement
(bracket); `price * 3 + 10` the Initializer expression over two physical
lines (shaded on each, brace); `int total … ;` the second Declaration
statement over lines 2–3 (outer brace). Shown by default: `int`, `price`,
`=` on line 1, `total`, `*`, `+`, the final `;` and the three ranges; the
other seven with Show all terms. Python and JavaScript keep their own
terms (a logical line in brackets; a `let` declaration).

### Figure layout limits

- Terms add vertical space between lines (rows above and below), never
  space inside a line.
- At 360px and with enlarged text, figures over several lines use the
  list; short ones may stay marked up.
- The list fallback breaks a part's source text inside a word only when
  that word alone is wider than its column.

Not covered: labelled, jump, `switch` and loop statements; expression
evaluation order; Python's `:=`; C++ preprocessor line rules beyond a mention.

### Sources consulted (17 and 19 October 2026)

LESSON-PROGRAM-LAYOUT (program layout, 19 October 2026):

- cppreference, "Main function": "The main function is called at program
  startup after initialization of the non-local objects with static storage
  duration"; reaching the end of `main` has the effect of `return 0;`.
  https://en.cppreference.com/w/cpp/language/main_function
- Python Language Reference, "Function definitions": "A function definition
  is an executable statement"; "The function definition does not execute
  the function body; this gets executed only when the function is called."
  https://docs.python.org/3/reference/compound_stmts.html#function-definitions
- MDN, "function": "Function declarations in JavaScript are hoisted to the
  top of the enclosing function or global scope."
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/function
- Microsoft Learn, "Main() and command-line arguments": "The Main method is
  the entry point of a C# application"; "You must declare Main inside a
  class or struct"; "Main must be static"; "When Main returns, the program
  ends." "Top-level statements" (already cited for Stage 6B).
  https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/program-structure/main-command-line

LESSON-ASSIGNMENT (assignment, 19 October 2026):

- cppreference, "Assignment operators": "The result of a built-in simple
  assignment is an lvalue … referring to target-expr"; compound assignment
  is "exactly the same as … target-expr = target-expr op new-value, except
  that target-expr is evaluated only once". "Copy-initialization": the `=`
  in copy-initialization "is not related to the assignment operator".
  https://en.cppreference.com/w/cpp/language/operator_assignment,
  https://en.cppreference.com/w/cpp/language/copy_initialization
- Python Language Reference, "Simple statements": assignment statements
  "(re)bind names to values"; the expression list is evaluated, then
  assigned; augmented assignment is "similar, but not exactly equal",
  with the target evaluated once and in-place operation when possible.
  https://docs.python.org/3/reference/simple_stmts.html
- MDN, "Assignment (=)": "The assignment expression itself has a value,
  which is the assigned value"; initializers of `let` and `const` use `=`
  as a syntactic separator. "const": "the variable identifier cannot be
  reassigned"; an object's properties can still change.
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Assignment,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const
- Microsoft Learn, "Assignment operators": "The result of an assignment
  expression is the value assigned to the left-hand operand"; the right
  operand's type must be the same or implicitly convertible; `x op= y` is
  `x = x op y` "except that x is only evaluated once".
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/operators/assignment-operator

Stage 8D.1 (parts of code, 19 October 2026):

- C++ working draft, [lex.token]: "There are six kinds of tokens:
  identifiers, keywords, literals, header names, operators, and other
  separators." https://eel.is/c++draft/lex.token
- Python Language Reference, "Lexical analysis": token categories
  (identifiers and keywords, literals, operators and delimiters); `=` and
  `:` among the delimiters and `.` an operator; "there is no clear, formal
  distinction between the two categories"; `True`, `False`, `None` are
  keywords; names are case-sensitive and can't start with a digit.
  https://docs.python.org/3/reference/lexical_analysis.html
- MDN, "Lexical grammar": "identifiers, keywords, literals, and
  punctuators (mostly operators)"; `true`, `false`, `null` reserved words and
  literals; `const` always reserved; `$` and `_` in identifiers.
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar
- C# language specification, "Lexical structure": token is identifier,
  keyword, literal or `operator_or_punctuator`; the `@` prefix lets a
  keyword be an identifier (a verbatim identifier).
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-specification/lexical-structure

Stage 6E (functions):

- cppreference, "Function declaration" and "return statement".
  https://en.cppreference.com/w/cpp/language/function,
  https://en.cppreference.com/w/cpp/language/return
- Python Tutorial, "Defining Functions": a function without `return`
  returns `None`; Python Language Reference, "Naming and binding" (names
  bound in a function are local to it).
  https://docs.python.org/3/tutorial/controlflow.html#defining-functions,
  https://docs.python.org/3/reference/executionmodel.html#naming-and-binding
- MDN, "Functions" guide (missing arguments are `undefined`; a function
  without `return` returns `undefined`) and "function declaration".
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Functions
- Microsoft Learn, "Methods" (return type, `void`, parameters and
  arguments) and "static". https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/classes-and-structs/methods

Stage 6D (loops):

- cppreference, "while loop" and "for loop": the condition is evaluated
  before each iteration; the for header's init-statement, condition and
  expression. https://en.cppreference.com/w/cpp/language/while,
  https://en.cppreference.com/w/cpp/language/for
- Python Language Reference, "The for statement" and "The while
  statement"; Library, `range` (the stop value is not included).
  https://docs.python.org/3/reference/compound_stmts.html#the-for-statement,
  https://docs.python.org/3/library/stdtypes.html#range
- MDN, "while" and "for". https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/while,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/for
- Microsoft Learn, "Iteration statements" (`while` and `for` conditions are
  Boolean expressions).
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/statements/iteration-statements

Stage 6C (conditions):

- cppreference, "if statement": the condition is contextually converted to
  `bool`; "Conversions": zero converts to `false`, any other value to
  `true`. https://en.cppreference.com/w/cpp/language/if
- Python Language Reference, "The if statement" and Library, "Truth Value
  Testing" (false: `None`, `False`, zero, empty sequences and collections).
  https://docs.python.org/3/reference/compound_stmts.html#the-if-statement,
  https://docs.python.org/3/library/stdtypes.html#truth-value-testing
- MDN, "if...else", "Equality comparisons and sameness" (`==` converts
  operands, `===` doesn't) and "Falsy".
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/if...else,
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Equality_comparisons_and_sameness,
  https://developer.mozilla.org/en-US/docs/Glossary/Falsy
- Microsoft Learn, "Selection statements": `if` executes based on the value
  of a Boolean expression.
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/statements/selection-statements

- cppreference, "Statements": statements are "fragments of the C++ program
  that are executed in sequence"; a compound statement or block "groups a
  sequence of statements into a single statement"; "An expression statement
  is an expression followed by a semicolon"; a declaration statement
  "introduces one or more identifiers into a block".
  https://en.cppreference.com/w/cpp/language/statements
- cppreference, "Expressions": an expression is a sequence of operators and
  operands that specifies a computation.
  https://en.cppreference.com/w/cpp/language/expressions
- Python Language Reference, "Lexical analysis": a logical line is built from
  one or more physical lines; expressions in parentheses, brackets or braces
  can be split over lines; leading whitespace determines the grouping of
  statements (INDENT/DEDENT).
  https://docs.python.org/3/reference/lexical_analysis.html
- Python glossary ("expression", "statement") and "Simple statements" /
  "Compound statements".
  https://docs.python.org/3/glossary.html,
  https://docs.python.org/3/reference/simple_stmts.html,
  https://docs.python.org/3/reference/compound_stmts.html
- PEP 8: compound statements on one line are discouraged; prefer implied
  continuation inside brackets to backslashes.
  https://peps.python.org/pep-0008/
- MDN, "Statements and declarations": statements and declarations are
  "technically two disjoint sets of grammars"; "A statement can span multiple
  lines, and a line can contain multiple statements"; `if (c) let i = 0;` is a
  SyntaxError.
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements
- MDN, "Lexical grammar", automatic semicolon insertion: inserted when the
  next token is not allowed after a line terminator; not inserted when the
  next line can continue the statement.
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Lexical_grammar
- MDN, "Expressions and operators": an expression "resolves to a value".
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Expressions_and_operators
- Microsoft Learn, "C# statements": "A statement is a complete command"; "The
  initializer 5 is an expression within that statement"; the expression forms
  that can be statements; `quantity + 1;` is not a valid statement; a block
  is treated as one statement.
  https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/statements/
- Microsoft Learn, "Top-level statements".
  https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/program-structure/top-level-statements
