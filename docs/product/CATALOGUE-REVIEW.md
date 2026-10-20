# Catalogue engineering and editorial review

Branch `feature/beginner-companion-v1`, started 19 October 2026 at `1d51894`.
Scope: the C++, Python, JavaScript and C# teaching catalogues and the shared
code that produces explanation text. Status: **complete** for the four
languages and the shared pass (commits `ee7ac5d`, `6431c3d`, `2e45e88`,
`0cd209a`, `924599d` and this record's final update; section 8 has the
test results). It doesn't claim the catalogues are free of defects;
section 7 lists the known boundaries and follow-ups.

## 1. What produces explanation text

| Source | Role |
|---|---|
| `ui/js/analysis/analyze.js` | Runs the selected language's entries in order (first match wins), in two passes so later lines can refer to functions defined further down; the fallback texts for unsupported, still-being-written and structural problems |
| `ui/js/analysis/structure.js`, `tokenize.js` | Items (statements, block openers and closers, Python logical lines) and tokens; structural problems (unmatched closers, unexpected indentation) |
| `ui/js/catalogues/<language>/catalogue.js` | Entries: `match` (recognition, parts with labels, terms and source ranges, quick meaning, whole, details, guidance), static `theory`, `example`, `commonMistakes`, `lessonRefs`, `verification` |
| `ui/js/catalogues/<language>/scope.js` (Python, JavaScript, C#), C++ in its catalogue | Declarations, scope and name resolution for references, parameters and arguments |
| `ui/js/catalogues/shared/expression.js`, `match.js`, `text.js` | Expression parts and their wording, matching helpers, text segments |
| `ui/js/views/learningPanel.js` | Live and detailed views: overview sentences, walkthrough cards, "What each part is called", disclosures, attention list |
| `ui/js/views/outputView.js` | Run results and hints (reviewed only where they describe code) |

Method: a dump tool prints every entry's static text and the full generated
explanation (quick, whole, details, guidance, parts) for each entry's own
verification sources plus a review corpus per language (positive cases,
lookalike unsupported forms, incomplete and malformed code, nesting and
multiline forms, scope and shadowing). Findings are fixed with regression
tests; anything too large for this review is recorded in section 7.

Severity:
- **S1** incorrect teaching or false diagnosis;
- **S2** misleading certainty or context;
- **S3** missing useful explanation;
- **S4** editorial clarity or consistency.

Inventory and results:

| Catalogue | Entries (before → after) | Review snippets | Findings S1 / S2 / S3 / S4 | Regression tests |
|---|---|---|---|---|
| C++ | 17 → 19 (block; break and continue) | 61 | 7 / 7 / 4 / 4 (C1–C22) | 13 "review C++" |
| Python | 15 → 15 | 71 | 6 / 4 / 5 / 5 (P1–P20) | 8 "review Python" |
| JavaScript | 14 → 16 (break and continue; block) | 70 | 5 / 5 / 3 / 8 (J1–J21) | 7 "review JavaScript" |
| C# | 16 → 18 (break and continue; block) | 77 | 8 / 7 / 2 / 2 (K1–K19) | 6 "review C#" |
| Shared and cross-language | — | — | 0 / 2 / 0 / 5 (S1–S2, X1–X5) | 2 EXP-08 scans (5 tests) |
| **All** | 62 → 68 | 279 | **26 / 25 / 14 / 24** (89) | 39 |

Generated paths exercised: for each language, every entry's verification
sources and the review corpus through `analyzeSource` (quick meaning,
whole, details, guidance, part labels and terms, source ranges), plus the
live and detailed views in Chromium and Firefox for one program per
language (section 6).

## 2. C++ (`cpp-1.1.0`, 18 entries after this pass, 19 after section 6)

Corpus: the entries' own verification sources plus 61 review snippets
(scope and shadowing, blocks, braceless bodies, empty bodies, do-while,
switch, classes, templates, pointers, references, arrays, vectors, lambdas,
several declarators, narrowing, integer division, `cin` and `cout` chains,
prototypes, recursion, return errors, incomplete and malformed forms).
Every claimed compile error and warning was checked with g++ 15.2
(`-std=c++17 -Wall -Wextra`); runtime claims (5.7 stored in an `int` gives
5; 7 / 2 gives 3; a failed `cin >> int` leaves 0 and sets the fail state)
were compiled and run.

| # | Sev. | Finding | Fix |
|---|---|---|---|
| C1 | S1 | `if (x > 2)` with its body on the next line (valid C++) was "still being written", then "Check this" | Recognised: "If it is, the statement on line 3 runs", with a note on braces; same for `while` and `for` |
| C2 | S1 | `if (x > 2);` was explained as having "a single statement without braces" as its body; the body is the empty statement, so the block below always runs (the lessons' own warning) | Malformed, explaining the empty statement; GCC's `-Wempty-body` warning noted; also `while (…);` and `for (…);` |
| C3 | S1 | The tail of `do { … } while (i < 3);` was explained as a `while` loop with a braceless body | Recognised as the end of a do-while (not covered), with its actual meaning |
| C4 | S1 | `else` with no `if` before it was explained normally (g++: "'else' without a previous 'if'") | Malformed with the reason |
| C5 | S1 | `int a = 1, b = 2;` read as one variable "starting with the result of 1, b = 2", and `b` was never declared, so later lines claimed "can't see a declaration" | Each declarator explained and declared |
| C6 | S1 | The `for` header's `;` was "it does not end a line here": semicolons end statements, not lines (the first lesson's point) | "here it does not end a statement" |
| C7 | S1 | `void main()` explained as normal (g++: "'::main' must return 'int'") | Malformed |
| C8 | S2 | `return 1;` in a `void` function said "gives back 1 to the caller" with a soft "should not"; `return;` in an `int` function had no warning; both are compile errors | Both malformed with the reason; `return` outside any function has a caveat; `main` returning non-zero describes the exit status |
| C9 | S2 | `int x = 5.7;` "starting at 5.7" (it starts at 5) | Says it starts at 5 and why; GCC's `-Wconversion` noted |
| C10 | S2 | Using a variable after its block ended said "ISeeCode can't see a declaration" | Names the declaration, the block's end and that it is a compile error |
| C11 | S2 | `count++;` on an undeclared name had no note (assignment had one) | Same note |
| C12 | S2 | `if (x > 2 {` said "Write the condition in parentheses" (the condition is there) | "Close the condition x > 2 with ) before {." |
| C13 | S2 | `std::string s = "hello;` said "End the statement with ;" (the ; is inside the unclosed string) | Says the quote is missing and the ; is inside it |
| C14 | S2 | `std::cout << a << std::endl;` printed "the result of std::endl" | `std::endl` is recognised like `endl` |
| C15 | S3 | `if` details always said "Comparison operators such as >=", whatever the condition; `if (x)` never said how a number becomes true or false | Details name the operator actually used, `&&`/`||`, a `bool` variable, or the zero/non-zero rule |
| C16 | S3 | `double r = a / b;` with two `int`s gave no hint of integer division | Detail with the 7 / 2 example and the fix |
| C17 | S3 | A bare `{ … }` block was "not covered", though the first lesson teaches blocks | New `cpp.block` entry; its `}` says the names inside no longer exist |
| C18 | S3 | `cin` had no teaching about failed reads or word-by-word strings | Theory and a common mistake (value 0, fail state, `if (cin >> age)`) |
| C19 | S4 | "while true stays true", "(no condition: loops forever) is true", "the loop never ends" (the lessons qualify this) | Natural wording, with `break`/`return` named as the way out |
| C20 | S4 | "starting at "Ana"", "Takes the remainder of s by 4", "Three levels of description: …" repeated on every declaration, "(documented expectation, not executed here)", "statement-like declaration", the range-for `}` closing "the block" | Rewritten; the example notes say "When the program runs, this prints …" |
| C21 | S4 | `else` theory: "the nearest if before it" | "the nearest if before it that doesn't already have an else" |

Before and after (generated quick explanations):

| Code | Before | After |
|---|---|---|
| `if (x > 2)` + body on next line | "Add { to start the block that runs when the condition is true." (incomplete) | "Checks whether x > 2 is true. If it is, the statement on line 3 runs." |
| `if (x > 2);` | "Checks whether x > 2 is true. If it is, the block below runs. (The body here is a single statement without braces.)" | "The ; straight after the condition ends this if with an empty statement, so nothing depends on x > 2: the lines below run every time. Remove the ; to make the block below its body." |
| `int a = 1, b = 2;` | "Creates a whole-number variable called a, starting with the result of 1, b = 2." | "Creates two whole-number variables in one statement: a starting at 1 and b starting at 2." |
| `int x = 5.7;` | "Creates a whole-number variable called x, starting at 5.7." | "Creates a whole-number variable called x. It starts at 5, not 5.7: the type int holds only whole numbers, so the fraction is dropped." |
| `while (true) {` | "Repeats the block below while true stays true." | "Repeats the block below again and again: the condition true never becomes false, so only something inside the loop (such as break or return) can end it." |

References: cppreference, "if statement" (the condition is converted to
`bool`), "while loop", "do-while loop", "for loop", "Declarations"
(init-declarator lists), "Implicit conversions" (floating-integral:
the fractional part is truncated), "Arithmetic operators" (integer
division), "return statement", "Main function" (`main` returns `int`),
"Scope"; `std::basic_istream::operator>>` (since C++11 a failed
extraction stores 0 and sets failbit).

Regressions: `Tests/unit/cpp-catalogue.test.mjs`, "review C++" tests (12 in this pass; this line first said 13; one more was added in section 6).

Coverage left as it was (recorded, not taught): `switch`, `do`, classes,
templates, lambdas, `std::vector` declarations, `using std::cout;`, an
expression statement such as `x == 5;`. Reading an uninitialised variable
(`int a; int b = a + 1;`) is not diagnosed: it needs flow analysis across
branches and input (section 7).

## 3. Python (`python-1.1.0`, 15 entries)

Corpus: verification sources plus 71 review snippets (binding and
rebinding, chained and tuple assignment, `/` and `//`, `input()` with and
without conversion, function locals, `global`, unbound locals, parameters,
call checks, truthiness, `and`/`or`/`not`, `if`/`elif`/`else` chains and
orphans, one-line bodies, missing bodies, loops over ranges, lists and
strings, `break` and `continue` outside loops, `pass`, augmented
operators, `++`, imports and aliases, dictionaries, line continuations,
lookalike C++/JavaScript lines, `try`, classes, lambdas,
comprehensions, `:=`). Each claimed error was reproduced with CPython 3.14.4
(`python3 -I`).

The Python catalogue was already strong on scope: unbound locals,
`global`, parameters, names assigned later and call-argument checks were
correct and specific. The findings are elsewhere.

| # | Sev. | Finding | Fix |
|---|---|---|---|
| P1 | S1 | `a = b = 0` said "gives it the result of b = 0" (in Python `b = 0` is not an expression) | "Makes a and b both refer to 0", with every name in a longer chain |
| P2 | S1 | `else:` or `elif …:` with no `if` above was explained normally (`SyntaxError`) | Malformed; `else` after a `for` or `while` is recognised as the loop's else |
| P3 | S1 | `break` or `continue` outside a loop "stops the loop" (`SyntaxError: 'break' outside loop`), including inside a def inside a loop | Malformed, with the function rule |
| P4 | S1 | `count++` was "not covered", though the entry's own mistake says Python has no `++` | Malformed: syntax error, write `count += 1` |
| P5 | S1 | `import math as m` said "use math.…" (only `m` is defined; `math.pi` is a NameError) | Names the alias |
| P6 | S1 | `done = true` "gives it the value of true" (NameError) | Malformed: write `True`; unchanged when a variable called `true` exists |
| P7 | S2 | `if x > 1:` followed by an unindented line was only "still being written"; Python reports IndentationError | Malformed when another line follows; still "being written" at the end of the code; also `for` |
| P8 | S2 | `print(x)` after a function whose `x` is local, or with `x` never assigned or assigned later, had no note | A note naming the local, the later line or the missing assignment (NameError) |
| P9 | S2 | `s **= 2` was "not covered" | Recognised |
| P10 | S2 | A line continuation showed in the text: "the result of 1 + \ 2" | The backslash is left out |
| P11 | S3 | `if items:` never said what makes a list true; `if` details never named the operator | Details for the operator, `and`/`or`/`not`, or Python's truth rules |
| P12 | S3 | `r = a / b` didn't say `/` always gives a float | Detail with 7 / 2 = 3.5 and `//` |
| P13 | S3 | `int(input())` didn't mention ValueError or EOFError (the Program-input stage made both reachable) | Both named; EOFError for plain `input()` |
| P14 | S3 | `a, b = 1, 2` said "Assigns values to several names at once, starting with a" | Pairs each name with its value; notes the swap idiom |
| P15 | S3 | `input()` on its own didn't say the line is lost | Detail |
| P16 | S4 | `if x > 2: print(x)` said "the indented block below runs. (Its body is on the same line.)" | "the statement after the colon runs" |
| P17 | S4 | "Updates s using *= with 3" for every operator but `+=` and `-=` | Plain verbs for each operator |
| P18 | S4 | "while True stays true"; "or the loop never ends"; "(documented expectation)"; "A if line"; "Still being written: This text value…" (capital mid-sentence); "each item in "hi""; "the result of {"Ana": 12}"; `range(n)` as "each item in range(n)" | Rewritten ("each character", "a dictionary …", "each whole number from 0 up to n - 1") |
| P19 | S4 | The global example said `count += 1` "would be an error inside bump" | "calling bump would stop with UnboundLocalError at count += 1" |
| P20 | S4 | An unexpected indent said only "the line before it does not start a block" | Adds that only a line ending with `:` starts one (shared by every indent-structured message) |

Before and after:

| Code | Before | After |
|---|---|---|
| `a = b = 0` | "Creates a variable called a and gives it the result of b = 0." | "Makes a and b both refer to 0." |
| `count++` | "ISeeCode's Python lessons don't cover this form yet …" | "Python has no ++ operator, so this line is a syntax error. Write count += 1 to add 1 to count." |
| `print(x)` (x local to f) | "Prints the value of x, then starts a new line." | same, plus "The x on line 2 is local to the function f, so it doesn't exist here. Python reports an error (NameError) unless x is also assigned outside the function." |
| `if x > 1:` + unindented line | "… Next, write the indented block that belongs to it." | "A line ending with : needs an indented block after it, but line 2 isn't indented. Python reports an error here (IndentationError: expected an indented block)." |

References: Python Language Reference, "Assignment statements" (target
lists and chained targets), "Augmented assignment statements", "The if
statement", "The for statement" (`else` clause), "The break statement" and
"The continue statement" (only inside a loop, not across a function
definition), "Indentation"; Library, "Truth Value Testing", `input()`
(EOFError), `int()` (ValueError), `range`; "Binary arithmetic operations"
(`/` true division, `//` floor division).

Regressions: `Tests/unit/python-catalogue.test.mjs`, "review Python" tests (7, and one more in section 6).

Coverage left as it was: index and attribute assignment (`nums[0] = 5`,
`p.x = 3`), classes, `try`/`except`, lambdas, comprehensions and `:=` are
named as not taught; an expression on its own (`x == 1`) is not covered.

## 4. JavaScript (`javascript-1.1.0`, 16 entries after this review)

Corpus: verification sources plus 70 review snippets (declarations with
one and several names, `const` rules, text and number `+`, `==` and
`===`, truthiness, `&&`/`||`/`!`, `if`/`else if`/`else` chains and
orphans, bodies with and without braces on the same and the next line,
empty bodies, `while (true)`, `for (;;)`, `for … of`/`for … in`,
`do … while`, `break` and `continue` inside and outside loops and across
a function, bare blocks and block scope, the temporal dead zone,
shadowing, `return` after a line break and outside a function, console
calls with and without parentheses, `prompt`, `document`, `print`,
compound operators, `++` on undeclared and `const` names, automatic
semicolon insertion, method calls, classes, `switch`, `try`, unclosed
strings and parentheses, lookalike C++ and Python lines). Each claimed
error and value was reproduced with Node.js 24.20.0 (`node -e`).

Already correct and left alone: the temporal dead zone (including a
function body that runs later), `const` reassignment (TypeError),
`return` followed by a line break, `return` outside a function, argument
pairing with defaults, rest parameters and missing or extra arguments,
hoisted functions and `for … in`.

| # | Sev. | Finding | Fix |
|---|---|---|---|
| J1 | S1 | `let a = 1, b = 2;` said "Creates a variable called a, starting with the result of 1, b = 2" | Each name declared, labelled and explained: "Creates two variables in one statement: a starting at 1 and b starting at 2"; `const a = 1, b;` is "Check this" (Missing initializer) |
| J2 | S1 | `if (x > 2)` with its body on the next line (valid JavaScript) was "Add { to start the block", then "Check this"; same for `while` and `for` | Recognised: "If it is, the statement on line 3 runs", with a note on braces |
| J3 | S1 | `if (x > 2);` was explained as "(Its body is a single statement without braces.)" | "Check this": the `;` is an empty body, so the lines below run every time; same for `while (…);` and `for (…);` |
| J4 | S1 | `else {` with no `if` before it was explained normally (SyntaxError: Unexpected token 'else') | "Check this" |
| J5 | S1 | The `} while (i < 3)` that ends a `do … while` was explained as a `while` loop with a body | Named as the end of a do-while (checked after each run) and left "Not covered yet" |
| J6 | S2 | `console.log(inner)` after `inner`'s block had ended had no note (ReferenceError: inner is not defined) | A detail naming the declaration line and where its block ends; also for assignments and `++` |
| J7 | S2 | `const c = 1; c++;` said "Adds 1 to c" (TypeError: Assignment to constant variable) | "Check this" |
| J8 | S2 | `prompt("Name?")` and `document.title = …` were explained with no note that ISeeCode's Run has neither (EXECUTION.md; `typeof prompt` is `undefined` there) | A detail: using them in Run is a ReferenceError; `print(…)` gets a pointer to `console.log` |
| J9 | S2 | `break;` and `continue;` were "Not covered", including outside a loop (SyntaxError: Illegal break statement) | New entry: linked to its loop ("Leaves the for loop on line 1 …"); outside a loop or across a function boundary "Check this" |
| J10 | S3 | `let x = "5" + 1;` didn't say `+` joins text | Detail: `"5" + 1` gives `"51"` |
| J11 | S3 | `if` and `while` details never explained the condition | Details for the comparison, loose `==` versus `===`, `&&`/`\|\|`/`!`, or the falsy values |
| J12 | S3 | `s **= 2`, a bare `{ … }` block and `console.log "Hi"` were "Not covered" | Recognised (`**=`, block with its scope rule); the missing parentheses are "Check this" (SyntaxError: Unexpected string) |
| J13 | S4 | "Updates s using *= with 3" for every operator but `+=` and `-=`; `msg += "!"` "Adds "!" to msg" | Plain verbs: "Multiplies s by 3", "Raises s to the power 2", "Adds the text "!" to the end of msg" |
| J14 | S4 | The undeclared-assignment detail read "for example let score = …;; assigning …" and only mentioned strict mode | One semicolon; names the ReferenceError and the sloppy-mode global |
| J15 | S4 | "Three levels of description: 45 is a literal; …" on every literal declaration | The C++ wording ("45 is a literal, and here it is also the whole initializer expression; …") |
| J16 | S4 | "starting at "Ana"", "starting at null" | "with the starting value "Ana""; "starting at" only for numbers |
| J17 | S4 | "while true stays true"; `for (;;)` "while the condition is true"; `if (true)` "Checks whether true is true" | "the condition true never becomes false, so only something inside the loop … can end it"; "with no condition between the semicolons …"; "The condition is the value true, so the block below always runs" |
| J18 | S4 | The console.log detail named only the developer tools and Node.js | Adds "In ISeeCode, Run shows it in the Output panel" |
| J19 | S4 | "Still being written: This text value…" (capital mid-sentence); `if (x > 2 {` asked for a condition that was already written | Lower case; "Close the condition x > 2 with ) before {" |
| J20 | S4 | Static text: while mistake "would run forever and freeze the page"; "(documented expectation)" in examples; "simply undefined"; "Write age = 46;; let age = 46; …"; `print` hint said only "not the console output function" | Run's 2-second limit and the browser case; "When the program runs, this logs …"; one semicolon; `print()` opens the print dialog |
| J21 | S2 | (Found in the C# pass; introduced in `2e45e88`.) The missing-name note for `console.log(nope)` and `count++` said assigning to an undeclared name is an error only in strict mode, but reading one is a ReferenceError in every mode; a braceless loop's variable was reported as undeclared in its body | Separate wording for reads; loop scope fixed (K15) |
| C22 | S4 | (C++, found here) a loop body without braces got "only that one statement depends on the condition" | Loops now say "only that one statement is repeated" (C++ and JavaScript) |

Before and after:

| Code | Before | After |
|---|---|---|
| `let a = 1, b = 2;` | "Creates a variable called a, starting with the result of 1, b = 2." | "Creates two variables in one statement: a starting at 1 and b starting at 2." |
| `if (x > 2);` | "Checks whether x > 2 is true. If it is, the block below runs. (Its body is a single statement without braces.)" | "The ; straight after the condition ends this if with an empty statement, so nothing depends on x > 2: the lines below run every time. Remove the ; to make the block below its body." |
| `} while (i < 3)` after `do {` | "Repeats the block below while i < 3 stays true. (Its body is a single statement without braces.)" | "This ends a do … while loop, which ISeeCode's JavaScript lessons don't cover yet. The block above runs once, then again each time i < 3 is true." |
| `console.log(inner);` after the block | "Prints the value of inner to the console." (no note) | same, plus "inner was declared with let on line 2, inside a block that ends on line 3, so it doesn't exist here: using it is an error (ReferenceError). …" |
| `continue;` | "ISeeCode's JavaScript lessons don't cover this form yet …" | "Skips the rest of this repetition of the for loop on line 2 and goes on to the next one." + "In a counting for loop, the update (such as i++) still runs before the condition is checked again." |

References: MDN JavaScript Reference — `let`, `const`, `var`, `if...else`,
`while`, `do...while`, `for`, `for...of`, `for...in`, `break`,
`continue`, block statement, empty statement, addition (`+`, string
concatenation), equality (`==`) and strict equality (`===`), logical AND,
OR and NOT, exponentiation assignment (`**=`), the glossary entries
"Falsy" and "Truthy", the errors "x is not defined" (ReferenceError),
"invalid assignment to const" (TypeError) and "missing = in const
declaration"; `Window.print()`. ECMAScript 2025, "BreakStatement" and
"ContinueStatement" early errors (no enclosing iteration, or for `break`
`switch`, statement within the same function). ISeeCode
`docs/product/EXECUTION.md` (Run has no `prompt`, `document` or
`window`; 2-second execution deadline).

Regressions: `Tests/unit/javascript-catalogue.test.mjs`, "review
JavaScript" tests (7, one added with J21). `docs/product/JAVASCRIPT-COVERAGE.md` updated to
match.

Coverage left as it was: classes, `switch`, `try`/`catch`, the `do {`
header itself, labels, expression statements on their own (`x === 5;`),
method chains (brief), destructuring (brief), and `async`/`await`
behaviour.

## 5. C# (`csharp-1.1.0`, 18 entries after this review)

Corpus: verification sources plus 77 review snippets (declarations with
each built-in type, one and several names, `var` and `const` with
several, literals that don't fit the type, unassigned reads, compound
operators, `++` on undeclared and `const` names, `if`/`else if`/`else`
chains and orphans, `=` and `int` conditions, `bool` variables, string
comparison, bodies with and without braces, empty bodies, `while (true)`,
`do … while`, `for`/`foreach` (with and without braces, `for (;;)`, over
a string), `break` and `continue` inside and outside loops and across a
local function, bare blocks and scope after a loop, methods with and
without `return`, call argument checks, top-level `return`, classic
`Main`, namespaces, Console calls (lower case, no parentheses,
interpolation, concatenation), `ReadLine` and `Parse`, missing
semicolons, unclosed strings, `print`, `let`, `switch`, `try`, `null`,
`char`, shadowing). Each claimed error and warning was reproduced with
the .NET 10 C# compiler (`csc` from the SDK used by the native tests,
`-nullable:enable`, as top-level programs).

Already correct and left alone: the `bool`-only condition rule (`if
(count)` and `if (x = 2)` for an `int`), name clashes with an enclosing
block (C#'s stricter rule than C++ or JavaScript), use before
declaration, `const` reassignment, `foreach` variables being read-only,
argument checks with defaults, named arguments and overloads, integer
division, `void` versus `null`, and the Program-input wording for
`ReadLine`.

| # | Sev. | Finding | Fix |
|---|---|---|---|
| K1 | S1 | `int a = 1, b = 2;` said "Creates a whole-number variable called a, starting with the result of 1, b = 2"; `int a, b;` said only "Declares several int variables, starting with a" | Each name declared and explained; `var a = 1, b = 2;` (CS0819) and `const int A = 1, B;` (CS0145) are "Check this"; fields name their default value |
| K2 | S1 | `int age = "45";` (CS0029), `int x = 5.7;` (CS0266), `float f = 2.5;` (CS0664), `int n = null;` (CS0037) and `age = "45";` were explained as ordinary declarations and assignments | "Check this", with the fix (remove the quotes, a cast, the `F`/`M` suffix, `int?`); allowed conversions (`double d = 5;`, `int c = 'a';`) stay recognised |
| K3 | S1 | `if (x > 2)` with its body on the next line was "Add { to start the block"; `for (…)` likewise | Recognised: "the statement on line 3 runs", with a note on braces |
| K4 | S1 | `if (x > 2);` was explained as "(Its body is a single statement without braces.)" | "Check this": empty body; the details give the compiler's warning (CS0642); `while (…);` and `for (…);` likewise, without claiming a warning |
| K5 | S1 | `else {` with no `if` was explained normally (CS8641) | "Check this" |
| K6 | S1 | The `} while (i < 3);` of a `do … while` was explained as a `while` loop | Named as the end of a do-while and left "Not covered yet" |
| K7 | S1 | `let x = 5;` said "Creates a let variable called x" (CS0246) | Not matched as a declaration; the "resembles JavaScript" hint shows |
| K8 | S1 | `console.writeline("Hi");` (CS0103) and `Math.max(1, 2);` were explained as calls | "Check this": C# is case-sensitive, with the correct name |
| K9 | S2 | `int x; Console.WriteLine(x);` was explained normally (CS0165) | "Check this" when no line between the declaration and the use mentions the name and no method body or lambda could assign it; other definite-assignment cases are not claimed |
| K10 | S2 | `static int F() { int a = 1; }` was recognised (CS0161) | "Check this" when the body has statements but no `return`, `throw` or `while (true)`; an empty body is still being written and only gets a detail |
| K11 | S2 | `Console.WriteLine(inner)` after `inner`'s block, or `i` after its loop, had no note (CS0103); `count++` undeclared had none | A detail naming the declaration and where its block or loop ends |
| K12 | S2 | `break;` and `continue;` were "Not covered", including outside a loop (CS0139) and inside a local function in a loop | New entry, as for JavaScript |
| K13 | S2 | Top-level `return 5;` said "Ends the method and gives back 5 to the caller" | Names both readings: the method it belongs to, or the program (its int becomes the exit code) |
| K14 | S2 | `string s = "abc` (unclosed string) said "Almost done: end the declaration with ;" | "Still being written: this text value is missing its closing quote." |
| K15 | S2 | A loop variable was unknown in a loop body without braces on the next line. The new missing-name note would have said it couldn't see a declaration; in JavaScript that note was already in `2e45e88` | The scope models give that body statement the loop's scope (JavaScript `for`, C# `for`/`foreach`); see also J21 |
| K16 | S3 | `if` details said only "The condition is a bool expression: it is either true or false when the line runs. ISeeCode doesn't run the program, so it can't say which" (also for `if (true)`) | Details for the comparison (strings compare by text), `&&`/`\|\|`/`!` and `bool` variables; `if (true)` says the block always runs |
| K17 | S3 | `Console.WriteLine "Hi";`, `{ … }` blocks were "Not covered"; `"5" + 1` had no note | "Check this" (CS1002); block entry; joining text explained |
| K18 | S4 | "Updates s using *= with 3"; "Adds "!" to msg"; "Three levels of description"; "starting at "Ana""; "while true stays true"; `for (;;)` "while the condition is true"; "each item in "hi""; "When run, prints Age: 45 (documented expectation)"; "Prints 1, 2 and 3 (documented expectation)"; "return; just ends it early" | Rewritten as for C++ and JavaScript ("each character in "hi"", "When the program runs, this prints …") |
| K19 | S4 | Static text: `while` hint "The loop would never end"; `else` and `else if` theory one line each; increment theory "adds one to i" | Run's 2-second limit; fuller theory; `i--` named |

Before and after:

| Code | Before | After |
|---|---|---|
| `int age = "45";` | "Creates a whole-number variable called age, starting at "45"." | ""45" is text (a string), but age is an int. C# doesn't convert between these automatically, so this is an error." + "Quotes make text. Write the number without them: 45." |
| `int a = 1, b = 2;` | "Creates a whole-number variable called a, starting with the result of 1, b = 2." | "Creates two whole-number variables in one statement: a starting at 1 and b starting at 2." |
| `int x;` then `Console.WriteLine(x);` | "Writes the value of x, then moves to a new line." | "x has no value yet: it was declared on line 1 without a starting value, and nothing gives it one before this line. C# reports an error (use of unassigned local variable)." |
| `let x = 5;` | "Creates a let variable called x, starting at 5." | "This doesn't look like C# (it resembles JavaScript). …" |
| `return 5;` (top level) | "Ends the method and gives back 5 to the caller." | "Ends the method this line belongs to, or the whole program when it is written at the top level, and gives back 5." |

References: C# language specification — "Variables" (definite
assignment; local variables must be definitely assigned before use),
"Statements" (the empty statement; `if`, `while`, `do`, `for`,
`foreach`, `break`, `continue`, `return`; blocks; local variable
declarations with several declarators; implicitly typed locals can't
have several declarators), "Conversions" (implicit numeric conversions,
`char` to numeric, no implicit `double` to `int`, `float` or
`decimal`; real literal suffixes F, D and M; null to non-nullable value
types), "Basic concepts" (scopes); Microsoft Learn compiler messages
CS0029, CS0037, CS0103, CS0117, CS0139, CS0145, CS0161, CS0165,
CS0246, CS0266, CS0642, CS0664, CS0819, CS1002 and CS8641, each matched
by a compile in this review. ISeeCode `docs/product/EXECUTION.md` (C#
Run deadline 2 s).

Regressions: `Tests/unit/csharp-catalogue.test.mjs`, "review C#" tests
(6). `docs/product/CSHARP-COVERAGE.md` updated to match.

Coverage left as it was: `switch` (its `break` is linked), `try`/`catch`,
the `do {` header, `out`/`ref` calls such as `int.TryParse(…, out n)`
(not covered), properties and classes beyond the entry point, lambdas,
LINQ, number ranges of literals, nullable reference warnings, and
definite assignment beyond the simple case above.

## 6. Shared generators and cross-language consistency

**Shared text.** `ui/js/analysis/analyze.js` (the "Not covered yet" and
"still being written" fallbacks, structural problems passed through),
`ui/js/analysis/structure.js` (bracket, brace, string, comment and
indentation messages) and the walkthrough's fixed sentences in
`ui/js/views/learningPanel.js` were read in full. The fallbacks already
say that "not covered" isn't a verdict on the code. Two changes:

| # | Sev. | Finding | Fix |
|---|---|---|---|
| S1 | S4 | The walkthrough overview said "This is a static explanation of the source. Nothing has been run, so no printed output or runtime values are shown" (jargon for a beginner) | "Nothing has been run: Explain reads the code without running it, so this walkthrough shows no printed output and no values from a run." |
| S2 | S4 | Python's "This line's indentation does not match any outer block." didn't say it is an error | Adds "so Python reports an error (IndentationError)" (CPython: "unindent does not match any outer indentation level") |

**Cross-language consistency.** The same constructs were compared in all
four languages after the per-language passes:

| # | Sev. | Finding | Fix |
|---|---|---|---|
| X1 | S2 | C++ `break;` and `continue;` were still "Not covered", including outside a loop (g++: "break statement not within loop or switch", "continue statement not within a loop", also inside a lambda in a loop) | The same entry as JavaScript and C#; Python already had one |
| X2 | S4 | `if (true)` / `if True:` read "Checks whether true is true" in C++ and Python | "The condition is the value true, so the block below always runs" in all four |
| X3 | S4 | C++ said "Multiplies s by 3 and stores the result in it" where the others say "Multiplies s by 3"; `t += "b"` was "Adds "b" to t" in C++ and Python | The same verbs everywhere; a text value is "Adds the text "b" to the end of t" in all four |
| X4 | S2 | Python `x = "5" + 1` had no note (TypeError: can only concatenate str (not "int") to str), while JavaScript and C# now explain that `+` joins text | A detail for a text literal and a number literal joined with `+` |
| X5 | S4 | The "a loop outside the function doesn't count" detail (JavaScript and C#, `2e45e88` and `0cd209a`) appeared even when there was no loop outside | Shown only when a loop exists beyond the function boundary, in all three brace languages |

Terminology now used the same way (or deliberately differently) in the four
catalogues:

| Concept | C++ | Python | JavaScript | C# |
|---|---|---|---|---|
| Declaration with a value | "Creates a whole-number variable called age, starting at 45" | "Creates a variable called age and gives it 45" (Python binds names; no declaration) | "Creates a variable called age, starting at 45" | as C++ |
| Literal starting value | "starting at" for numbers, "with the starting value" for other literals | "gives it" | as C++ | as C++ |
| Parameter / argument | "argument … → parameter" pairing in every language that checks calls | same | same | same, plus named arguments |
| Function / method | function | function | function (method for `obj.f()`) | method |
| Condition truth | zero is false, any other value true | Python's truth rules (empty values are false) | falsy values listed | must be `bool`; numbers are an error |
| Equality | `==` compares; `=` in a condition is "Check this" | `==`; `=` in a condition is a SyntaxError | `===` recommended, `==` "compares loosely" | `==` (strings by text); `=` with a non-bool is "Check this" |
| Return versus output | "gives back … to the caller" | same | same | same |
| Input | `cin` "pauses until the user types" (no Run) | EOFError and ValueError named | Run has no input; `prompt` named | `ReadLine` gives `null` at the end; FormatException |
| Statement versus line | "the statement on line 3", "the block that starts on line 2" | "the indented block below", "the statement after the colon" | as C++ | as C++ |
| Unfinished code | "Still being written: …" (lower case after the colon) | same | same | same |
| Loops | "Repeats … while i < 3 stays true"; `while (true)` and `for (;;)` say only something inside can end them | same (`while True`) | same | same |

**Lessons.** The lesson text was checked against the new catalogue
wording (conditions, loops, `break`, blocks, joining text, input). Nothing
contradicted it, so no lesson was changed.

**EXP-08.** `Tests/unit/catalogue-verification.test.mjs` gained two
checks: "no explanation claims an observed run" (each language's static
text plus the generated text for every verification case and a program
with output, branches, loops and a function) and "no catalogue template
claims an observed run" (the catalogue source itself, so templates no test
reaches are covered). The check found nothing after the review, and would
have caught the old "(documented expectation)" notes. It is a regression
guard; the hand review in sections 2–5 is the evidence.

**Responsiveness record.** The RUN-06 notes in EXECUTION.md,
ACCEPTANCE-CRITERIA.md, DESKTOP-RELEASE-PLAN.md and IMPLEMENTATION-STATUS.md
said the probes found "no application work" blocking the page, or that the
pause was "not reproduced as an application defect". Corrected to: the
pause was not reproduced, its cause is unknown, and the probes don't rule
out an application defect. EXECUTION.md now lists what to keep if it fails
again (the trace folder before any other Playwright run, the failure
message naming the program, memory and load, three solo reruns).

**Rendered check.** A script opened the app in Chromium (headless shell
from Playwright 1243) and Firefox (Playwright 1555), typed a review
program in each language, read the live meaning, opened the walkthrough
and took screenshots: C++ (several declarators, a braceless `if`,
`continue`, `break` outside a loop), Python (`if True`, text `+=`,
`"5" + 1`), JavaScript (several declarators, `if (x);`, a block, the end
of a do-while), C# (`int age = "45";`, an unassigned read, a braceless
`for`, `let`). Both engines showed the same live text, walkthrough cards,
states and overview, with no page errors. (The "This looks like …"
banner in the script's screenshots was stale only because the script
didn't wait for the 1.2 s typing pause after which the suggestion
updates.)

## 7. Remaining boundaries, unresolved defects and follow-ups

Nothing found in this review was left unfixed for being out of scope. The
items below are known boundaries, each with a reproducible example, the
behaviour a fix would give, its impact and a recommendation. None blocks
the desktop release by itself.

| # | Example | Now | Expected | Impact | Recommended follow-up |
|---|---|---|---|---|---|
| F1 | C++ `int x;` then `cout << x;` | The declaration says "Until it is assigned, a local int variable has no reliable value"; the output line has no note | A note on the read itself: the value is indeterminate (undefined behaviour; g++ 15 `-Wall` warns "'x' is used uninitialized") | A beginner reading only the output line may expect 0 | Port C#'s conservative "no mention in between" check as a note, not "Check this" |
| F2 | `x == 5;` (all brace languages), `x + 1` (Python) | "Not covered yet" | C#: "Check this" (CS0201: only assignment, call, increment, decrement, await and new can be a statement); C++/JavaScript/Python: valid but has no effect | "Not covered" is honest but misses a common C# mistake | An expression-statement entry per language |
| F3 | C++ `std::string s = "5" + 1;` | "starting with the result of "5" + 1" | A note: `"5" + 1` moves one character along the text, so `s` becomes empty (built and run with g++ 15: size 0), with no warning from `-Wall -Wextra` | Rare, but a silent surprise | A detail like the other languages' `+` notes |
| F4 | C# `int.TryParse(s, out n);`, `byte b = 300;` | "Not covered yet"; recognised | `out` explained; CS0031 for an out-of-range literal | Common in C# input code | Cover `out` arguments; range-check literals for the small integer types |
| F5 | C# definite assignment through branches (`int x; if (ok) x = 1; Console.WriteLine(x);`) | Recognised (the check stops when the name is mentioned in between) | CS0165 | A missed compile error, never a false one | Flow analysis is a larger piece of work; keep the conservative rule unless the owner asks |
| F6 | `switch`, `try`/`catch`, classes (all languages), `do {` headers, labels, Python `:=`, index or attribute assignment in Python | "Not covered yet" (a `break` in a `switch` is linked; the closing `while` of a do-while is named) | Taught forms | Coverage, not correctness | Owner scope decision (EXP-07) |
| F7 | JavaScript and C# text joining through variables (`let s = name + 1` with `name` a string) | No note | The same note as for literals when the type is certain | Missing help, not wrong help | Use the C# type model; JavaScript only for `const` strings |
| F8 | C# programs that contain any lambda | The unassigned-read check is skipped for the whole program | Skip only names the lambda mentions | A missed error, never a false one | Small refinement |

Also unchanged by design: explanations never use runtime values, so
`int x = 7 / 2;` explains integer division without saying "3"
(where a value is certain, examples state it as what the code does:
"7 / 2 is 3.5"). And the review was carried out by the same engineering
process that wrote the catalogues, not by an independent reviewer.

## 8. Verification

Run once on `924599d`, with nothing else running, in the sustainable
configuration (2 workers; runtime specs one file at a time per engine):

| Suite | Result |
|---|---|
| Unit (`node --test "Tests/unit/*.test.mjs"`, with the .NET 10 SDK) | 599 tests: 599 passed, 0 failed, 0 skipped, 0 not run |
| Native (`scripts/test-native.sh`) | passed ("ALL TESTS PASSED") |
| Browser (`npx playwright test`, Chromium headless shell 1243 and Firefox 1555) | 640 passed in 33.3 min: 223 `chromium`, 97 `chromium-run`, 223 `firefox`, 97 `firefox-run`; 0 failed, 0 flaky, 0 skipped, 0 not run (no failed attempts) |

The C# responsiveness check (RUN-06) passed in both engines in this run.
That is one more pass, not evidence about the earlier 2.98 s pause.

Each language was also checked on its own while it was being changed
(the unit suite after each batch: 566, 577, 588, 594 and 599 tests, all
passing). Native tools used for the claims: g++ 15.2, CPython 3.14.4,
Node.js 24.20.0 and the .NET 10 C# compiler.

## 9. R2 label correction

The owner's R2 direction says `=` alone must not be called the initializer:
in `int total = price * 2;` the initializer is `price * 2`, and `=`
introduces it. The C++, C# and JavaScript catalogues labelled the `=` of a
declaration (and of a `for` loop's counter) "Initializer". The label is now
**"Introduces initializer"** (the owner's wording) in all three; the
existing term text ("The = here introduces …") was already accurate and is
unchanged. Python is unaffected (its `=` is "Assignment", binding a name).
Not changed: the C++ brace-initialization part, whose braces carry the
label "Initializer"; the braces are part of the braced initializer, so it
is not the same mistake, but the owner may want it reviewed too. Tests
that pinned the old label now check the new one; no explanation sentence
changed.

