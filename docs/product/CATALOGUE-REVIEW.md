# Catalogue engineering and editorial review

Branch `feature/beginner-companion-v1`, started 19 October 2026 at `1d51894`.
Scope: the C++, Python, JavaScript and C# teaching catalogues and the shared
code that produces explanation text. Status: **in progress** (this record is
updated after each language).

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

## 2. C++ (`cpp-1.1.0`, 18 entries after this review)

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

Regressions: `Tests/unit/cpp-catalogue.test.mjs`, "review C++" tests (13).

Coverage left as it was (recorded, not taught): `switch`, `do`, classes,
templates, lambdas, `std::vector` declarations, `using std::cout;`, an
expression statement such as `x == 5;`. Reading an uninitialised variable
(`int a; int b = a + 1;`) is not diagnosed: it needs flow analysis across
branches and input (section 7).

## 3. Python

(pending)

## 4. JavaScript

(pending)

## 5. C#

(pending)

## 6. Shared generators and cross-language consistency

(pending)

## 7. Remaining boundaries, unresolved defects and follow-ups

(pending)
