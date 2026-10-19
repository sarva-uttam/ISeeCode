# JavaScript teaching coverage (catalogue `javascript-1.1.0`)

Updated 17 October 2026 (Stage 5C). This lists the beginner JavaScript forms
the JavaScript catalogue explains, with known restrictions. It is **not**
complete JavaScript support. Anything else is shown as "Not covered yet",
which is not a verdict that the code is wrong. Help shows the same supported
forms, generated from `ui/js/catalogues/javascript/catalogue.js`.

Verification key:
- **Tested**: catalogue verification cases plus
  `Tests/unit/javascript-catalogue.test.mjs` (and earlier suites).
- **Browser**: also exercised in the live and detailed views in
  `Tests/e2e/javascript.spec.mjs` or earlier specs (Chromium).

## How names are resolved

`ui/js/catalogues/javascript/scope.js` is a deliberate subset of JavaScript's
rules:

- `let`/`const` belong to the nearest enclosing block (including a `for`
  header's own `let`). `var` belongs to the nearest enclosing function, or
  the top level. Function declarations belong to their block and are hoisted.
  Parameters belong to their function (arrow functions included, for their
  parameters only).
- **Temporal dead zone**: a `let`/`const` name read before its declaration
  in the same block is "Check this" (`ReferenceError`). This is reported only
  when no function boundary lies between the use and the declaring block,
  because a function body runs when it is called, not where it is written.
  `var` and function declarations are hoisted, so no error is claimed.
- **Beginner guidance versus language requirement.** `===` being preferred is
  guidance. `==` is valid and is described as comparing after possible type
  conversion. A missing semicolon is valid (automatic semicolon insertion);
  ISeeCode says so and notes that style guides usually write it.

## Forms

| Form | Example | Known restrictions | Verification |
|---|---|---|---|
| Comments | `// note`, `/* … */` | Comment text inside strings is part of the string. | Tested, Browser |
| Blank lines and blocks | `{ … }` | Closing braces name what they close. A bare block is explained as a block; its `let`/`const` names end at its `}`, and a later use is explained as a `ReferenceError`. | Tested |
| `let` / `const` declarations | `let age = 45;`, `const MAX = 10;`, `let x;`, `let a = 1, b = 2;` | Declaration keywords, not types. Several names in one declaration are each declared and explained; a `const` name without a value is "Check this". A top-level `+` with a text operand is explained as joining text (`"5" + 1` is `"51"`). `const` must be initialized and can't be reassigned, but array/object contents can change (explained). Redeclaring with `let` in the same block is "Check this". | Tested, Browser |
| `var` | `var count = 0;` | Explained briefly: function/global scope and hoisting. Global-object behaviour isn't taught. | Tested |
| Destructuring | `const { a, b } = obj;` | Named as destructuring, explained only briefly. Its braces are a pattern, not a block. | Tested |
| Assignment / compound | `age = 46;`, `total += 5;`, `s **= 2;`, `items[0] = 1;` | Links to the declaration it changes. Each compound operator is described by what it does. Reassigning a `const` (also with `++`/`--`) is "Check this"; changing something inside it is allowed. Assigning to an undeclared name is described (a `ReferenceError` in strict mode, a new global otherwise), and a name whose block has ended is named as such. | Tested |
| `++` / `--` | `count++;` | Prefix/postfix difference inside expressions isn't taught. | Tested |
| Literals and operators | `7 / 2`, `"5" == 5`, `a === b`, `maybe \|\| "default"`, `x ?? 1` | One number type (`7 / 2` is `3.5`). `==` versus `===` explained without calling `==` an error. `&&`/`\|\|` return one of their operands. `null` versus `undefined` distinguished. | Tested |
| Template literals | `` `Hi ${name}` `` | Described as text built when the line runs, not as a fixed value. | Tested |
| `console.log()` | `console.log("Age:", age);` | A method call on the `console` object. Arguments labelled; values described, not quoted as printed text. Never claims output. `console.log "Hi"` (no parentheses) is "Check this". | Tested, Browser |
| `prompt()`, `document`, `window`, `alert` | `let name = prompt("Name?");` | Named as browser features. Explain doesn't run code, and Run in ISeeCode doesn't provide them, so using them there is a `ReferenceError` (said in the details). | Tested |
| `if` / `else if` / `else` | `if (age >= 18) {` | `=` in a condition is "Check this", explained as assignment with `===`/`==` suggested. The details explain the comparison, `==` versus `===`, `&&`/`\|\|`/`!` and truthiness. A body without braces (same line or next line) is explained as that one statement; `if (x);` (empty body) and an `else` with no `if` before it are "Check this". | Tested, Browser |
| `while` | `while (count < 3) {`, `while (true) {` | As for `if`. `while (true)` is explained as a loop only `break` or `return` can end. The `while (…)` that ends a `do … while` is named as such and left "Not covered yet". | Tested |
| `break` / `continue` | `break;`, `continue;` | Linked to the loop they belong to; outside a loop (or across a function boundary) "Check this". Labels aren't covered. | Tested |
| `for` / `for … of` / `for … in` | `for (let i = 0; i < 3; i++) {`, `for (const n of list) {`, `for (const k in obj) {`, `for (;;) {` | Header semicolons are separators. `for … in` is explained briefly (it goes over property names). Bodies without braces are explained; an empty body (`for (…);`) is "Check this". | Tested |
| Function declarations | `function greet(person, greeting = "Hi") {` | Parameters, defaults and rest parameters named. Without a `return` value, a call gives back `undefined`. `async` is named only. | Tested, Browser |
| Parameter uses | `return a + b;` inside `add` | Labelled "Parameter" and linked to the declaration; `undefined` if no argument is given. | Tested, Browser |
| `return` | `return message;` | Outside any function, "Check this" (a syntax error in an ordinary script). A line break right after `return` returns `undefined` (explained). | Tested |
| Function call statements | `greet();`, `greet("A", "B", "C");` | Arguments labelled and paired with parameters only for a certain declaration: declared once, never reassigned, plain/default/rest parameters, no `...` spread. Missing arguments (`undefined`), defaults and extra arguments are explained; **no argument count is ever flagged as an error.** | Tested, Browser |
| Calls inside expressions | `console.log(greet("Ada"))`, `const r = add(1, 2);` | As above. | Tested, Browser |
| Arrow functions | `const add = (a, b) => a + b;` | Named and their parameters labelled; calls through them aren't checked against parameters. | Tested |
| Arrays and objects (introductory) | `[1, 2, 3]`, `items[0]`, `{ size: 1 }` | Described briefly. Methods are explained as method calls. | Tested |

Not covered or only named (shown as "Not covered yet", or briefly): classes,
prototypes, `this`, promises and `async`/`await` behaviour, modules
(`import`/`export`), DOM and events, `switch`, `try`/`catch`, `do … while`
(its closing `while` is named), labels, generators, and spread outside calls.

## References consulted (17 October 2026)

- MDN, `let`: block scope; temporal dead zone from block start until the
  declaration runs; "temporal" means execution order (a function called
  later can use the name); an inner `let` hides an outer variable even before
  its line. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/let
- MDN, `var`: function or global scope (blocks don't scope `var`); hoisted
  with value `undefined`; top-level script `var` becomes a global-object
  property. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/var
- MDN, `const`: an immutable binding, not an immutable value (object and
  array contents can change); an initializer is required.
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const
- MDN, Functions: function declarations are hoisted; extra arguments are
  available (via `arguments`); without `return` (or with a bare `return`),
  the result is `undefined`.
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions
- MDN, Default parameters: "function parameters default to `undefined`".
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Functions/Default_parameters
- MDN, Logical OR (`||`): returns the value of one of its operands, not
  necessarily a boolean.
  https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/Logical_OR
