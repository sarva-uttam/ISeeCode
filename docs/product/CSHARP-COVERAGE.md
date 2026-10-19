# C# teaching coverage (catalogue `csharp-1.1.0`)

Updated 17 October 2026 (Stage 5D). This lists the beginner C# forms the C#
catalogue explains, with known restrictions. It is **not** complete C#
support. Anything else is shown as "Not covered yet", which is not a verdict
that the code is wrong. Help shows the same supported forms, generated from
`ui/js/catalogues/csharp/catalogue.js`.

Verification key:
- **Tested**: catalogue verification cases plus
  `Tests/unit/csharp-catalogue.test.mjs` (and earlier suites).
- **Browser**: also exercised in the live and detailed views in
  `Tests/e2e/csharp.spec.mjs` or earlier specs (Chromium).

## Language-version assumptions

- Current C# as documented on Microsoft Learn (C# 12–14, .NET 8–10). Nothing
  taught here depends on a newer feature.
- Both program layouts are valid: a class with a `Main` method, and
  **top-level statements** (no class or `Main` written). Top-level statements
  are explained statement by statement; the file-level rules for them (one
  such file per project, before any type declarations) are not taught.
- Newer project templates enable implicit `using` directives, so `Console`
  works without `using System;`. ISeeCode says so rather than requiring it.

## How names are resolved

`ui/js/catalogues/csharp/scope.js` is a deliberate subset of the C# rules:

- **Locals and local constants** belong to the whole block they are declared
  in, not just the lines after the declaration. Using one above its
  declaration (in that block or a nested block) is "Check this", even if a
  field or an earlier variable elsewhere has the same name.
- **No hiding inside a method.** A nested block can't declare a local with
  the same name as a local or parameter of an enclosing block of the same
  method. This also applies when the inner block is written first. Two blocks
  side by side may reuse a name, for example two `for (int i …)` loops.
  Unlike C++ and JavaScript, C# doesn't allow an inner block to hide an
  outer local.
- A `for` header's variable belongs to the loop. A `foreach` variable
  belongs to the loop and is read-only. Parameters belong to their method.
- **Class members** (fields and methods) can be used anywhere in the class,
  whatever their order. A local may share a field's name.
- **Local functions** (methods inside a method) start their own declaration
  space. Names used across that boundary aren't checked.
- **Definite assignment is not modelled.** The only unassigned-local problem
  reported is reading a variable in its own starting value (`int x = x + 1;`).
  `int j = (j = 1);` is valid and is not flagged. Other reads of an
  uninitialized local are explained in general terms only, because line order
  alone can't establish them.

## Calls, parameters and arguments

- The called method is always labelled "Method name". That includes library
  methods after a dot (`Console.WriteLine`, `int.Parse`, `Math.Max`).
  `Console` and user classes before a dot are labelled "Class".
- Parentheses at a call are "Arguments". A single-token argument is
  "Argument", paired with its parameter when there is exactly one
  declaration. Named arguments (`greeting: "Hello"`) are labelled and paired
  by name.
- **Argument counts are checked only when every method the call can mean is
  visible.** That means unqualified calls to methods of the same class, or
  `ClassName.Method(…)` for a class in the code. It isn't checked when the
  class has a base class, is `partial`, or the file has `using static`, or
  when a candidate has `params`, `ref`/`out`/`in`/`this` or generic
  parameters. Then a call is an error only if:
  - it has more arguments than parameters,
  - it leaves out a parameter that has no default value, or
  - it names a parameter that doesn't exist.

  A method ISeeCode can't see is never reported.
- **Overloads** are acknowledged, not resolved. ISeeCode reports an error
  only when no version takes that number of arguments (or accepts the named
  arguments). Otherwise it says C# picks one by the number and types of the
  arguments, and ISeeCode doesn't work out which. Argument types are never
  checked.
- Optional parameters must come after required ones. A header that breaks
  this is "Check this".
- Not modelled: positional arguments after out-of-order named arguments
  (CS1738), extension methods, generic inference, delegates, lambdas, and
  constructors.

## Forms

| Form | Example | Known restrictions | Verification |
|---|---|---|---|
| Comments | `// note`, `/* … */`, `/// doc` | `//`, `;` or `}` inside strings and chars are part of the literal. | Tested |
| `using` directive | `using System;`, `using static System.Math;` | Explained as shortening names; it doesn't install or run anything. Aliases, `global using` and resource `using` statements are not covered. | Tested |
| Namespace / class | `namespace Demo {`, `namespace Demo;`, `class Program {` | Class name labelled as a type name. Base classes and interfaces after `:` are named as untaught. Properties, constructors, inheritance, records and structs are not taught. | Tested, Browser |
| `Main` | `static void Main()`, `static void Main(string[] args)`, `static int Main()` | Both parameter forms valid; `int` return explained as an exit code. A non-static `Main` or an unsupported signature is explained as not the entry point. `async Task Main` is not taught. | Tested |
| Method declaration | `static int Twice(int n) {`, `static void Greet(string name, string greeting = "Hi") {` | Parameter types, names, default values and separators labelled. `void` means no value is given back (never described as `null`). Other methods with the same name are noted as overloads. Generic and expression-bodied (`=>`) methods are not covered. | Tested, Browser |
| Parameter uses | `return n * 2;` | Labelled "Parameter" and linked to the declaration line. | Tested, Browser |
| `return` | `return a + b;`, `return;` | A value in a `void` method, or a bare `return;` in a non-void method, is "Check this". A non-void method whose body has statements but no `return` (or `throw`, or `while (true)`) is "Check this"; whether every branch returns is not checked. At the top level, `return` is described as ending the program (its `int` value is the exit code). | Tested |
| Method call statement | `Greet("Ada");`, `Greet("Bo", greeting: "Hello");`, `Helpers.Square(3);` | See "Calls" above. Defaults used and named arguments are explained. | Tested, Browser |
| Calls inside expressions | `Console.WriteLine(Twice(age));`, `int r = Twice(age) + Twice(3);` | Labelled and paired as above. Multi-line calls keep exact ranges. | Tested, Browser |
| Variable declaration | `int age = 45;`, `int age;`, `string name = "Ana";`, `int a = 1, b = 2;` | Type keyword, identifier, initializer and terminator labelled. Several variables in one declaration are each declared and explained (`var` with several, or a `const` name without a value, is "Check this"). A single literal that doesn't fit the type (`int age = "45";`, `int x = 5.7;`, `float f = 2.5;`, `int n = null;`) is "Check this"; number ranges are not checked. A local read when no line since its declaration (without a value) mentions it is "Check this" (use of unassigned local variable); other definite-assignment cases are not checked. A field without a value is described with its default value. `let x = …` is named as JavaScript. | Tested, Browser |
| `var` | `var total = 10;` | Described as compiler-inferred static typing; the inferred type is named for simple values. Not described as dynamic. A `var` field or a `var` without a value is "Check this". | Tested |
| `const` | `const int Max = 5;` | Must have a constant value where it is declared (a variable, call or `new` is "Check this"). Assigning to it later is "Check this". Contrasted with `readonly`. | Tested |
| Fields | `static int count = 0;`, `static readonly int Limit = 3;` | Explained briefly as members of the class. `readonly` is explained as set once (in the declaration or a constructor). Access, `static` or `readonly` modifiers on a local are "Check this". | Tested |
| Assignment | `age = 46;`, `total += 5;`, `nums[0] = 9;` | An element assignment changes one element. Assigning to a parameter changes the method's copy. Assigning to a `const` or a `foreach` variable is "Check this". Only a single literal is checked against the variable's type. Each compound operator is described by what it does; a `+` with a text operand is explained as joining text. A name whose block (or loop) has ended is named as such. | Tested |
| `++` / `--` | `i++;` | Prefix/postfix difference inside expressions is not taught. An undeclared name gets a note. | Tested |
| Literals and operators | `45`, `2.5`, `2.5m`, `'c'`, `"text"`, `$"Age: {age}"`, `==`, `&&`, `!` | Literal types named (`int`, `double`, `decimal`…). Interpolated strings are described as built when the line runs. | Tested |
| Integer versus floating-point division | `age / 2`, `age / 2.0`, `(double)age / 2` | Explained only when both operand types are certain (literals, or variables of built-in numeric types). Integer division drops the fraction, rounding toward zero. Storing the result in a `double` doesn't bring the fraction back. Casts are labelled. | Tested, Browser |
| `Console.WriteLine` / `Write` | `Console.WriteLine($"Age: {age}");` | `Console` is a class (a type); `WriteLine` is a method. Arguments labelled. Values are described, not quoted as printed text. Composite formatting is explained briefly. Wrong capitalisation (`console.writeline`, `Math.max`) and a missing pair of parentheses are "Check this". | Tested, Browser |
| `Console.ReadLine` | `string name = Console.ReadLine();`, `int.Parse(Console.ReadLine())` | Explained as what happens when the program runs. It gives back a `string` (or `null` at the end of input). Explain doesn't run C# or take input; Run reads the Program input box (Stage 8C, [RUN-INPUT.md](RUN-INPUT.md)). | Tested |
| `if` / `else if` / `else` / `while` | `if (age >= 18) {` | Conditions must be `bool`. A condition that is certainly an `int`, `string`, number, text or `null` is "Check this". `=` in a condition is an error for a known non-bool variable, explained (and flagged if constant) for a `bool`, and described without a verdict when the type is unknown. The details explain the comparison (strings compare by text), `&&`/`\|\|`/`!` and `bool` variables. A body without braces (same line or next line) is explained as that one statement; an empty body (`if (x);`, which the compiler warns about, or `while (x);`) and an `else` with no `if` are "Check this". `while (true)` is explained as a loop only `break` or `return` can end; the `while (…);` that ends a `do … while` is named and left "Not covered yet". | Tested, Browser |
| `break` / `continue` | `break;`, `continue;` | Linked to the loop they belong to (`break` also to a `switch`); outside a loop, or across a method boundary, "Check this". | Tested |
| `for` / `foreach` | `for (int i = 0; i < 3; i++) {`, `foreach (int n in nums) {`, `for (;;) {` | The loop variable exists only inside the loop (also for a body without braces). The `for` header's semicolons are separators. The `foreach` variable is read-only. Bodies without braces are explained; an empty body (`for (…);`) is "Check this". | Tested |
| Arrays (introductory) | `int[] nums = { 1, 2, 3 };`, `nums[0]` | Indexes start at 0; an out-of-range index is a run-time error (named, not detected). | Tested |
| Blocks | `{ … }`, `}` | Closing braces name what they close. A bare block is explained as a block whose variables end at its `}`. | Tested |

Not covered (shown as "Not covered yet", or named as untaught): properties,
constructors, inheritance and interfaces, generics (named only in
declarations), LINQ, lambdas (named only), `async`/`await`,
`try`/`catch`/`finally`, `switch` statements and expressions, `do … while`
(its closing `while` is named),
pattern matching, nullable reference warnings, structs, records, events,
delegates, and collections beyond introductory arrays.

## Sources consulted (17 October 2026)

- C# language specification, "Basic concepts", scopes and declarations: the
  scope of a local variable is the block it is declared in. "It is a
  compile-time error to refer to a local variable in a textual position that
  precedes its declarator." Nested local variable declaration spaces can't
  contain an element with the same name as an enclosing one, while spaces
  side by side may. Members can be referred to before their declaration.
  `int j = (j = 1);` is valid.
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/language-specification/basic-concepts
- C# reference, "Declaration statements": implicitly typed locals (`var`)
  "are strongly typed", and the compiler infers the type from the
  initializer. A local constant must be initialized.
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/statements/declarations
- C# reference, "Arithmetic operators": for integer operands `/` gives an
  integer result "rounded toward zero"; use a `double`, `float` or `decimal`
  operand (or a cast) for a fractional result.
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/operators/arithmetic-operators
- C# programming guide, "Named and Optional Arguments": a call must provide
  every required parameter, and omitted optional parameters use their
  default. Optional parameters come after required ones. Named arguments may
  be in any order; positional arguments after out-of-order named ones are an
  error (CS1738). Effects on overload resolution.
  https://learn.microsoft.com/en-us/dotnet/csharp/programming-guide/classes-and-structs/named-and-optional-arguments
- C# reference, "if and switch statements": `if` executes its statement
  only if a Boolean expression is `true`.
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/statements/selection-statements
- C# fundamentals, "Main() and command-line arguments": `Main` must be
  `static` and can return `void`, `int`, `Task` or `Task<int>`. It may take
  `string[] args` or nothing, and `args` is never null (zero length when
  there are no arguments). Top-level statements are the simpler alternative.
  https://learn.microsoft.com/en-us/dotnet/csharp/fundamentals/program-structure/main-command-line
- C# reference, "readonly": a `readonly` field can be assigned only in its
  declaration or a constructor. It differs from `const`, which is a
  compile-time constant set only at its declaration.
  https://learn.microsoft.com/en-us/dotnet/csharp/language-reference/keywords/readonly
- .NET API reference, `Console.ReadLine`: returns "the next line of
  characters from the input stream, or `null` if no more lines are
  available".
  https://learn.microsoft.com/en-us/dotnet/api/system.console.readline
