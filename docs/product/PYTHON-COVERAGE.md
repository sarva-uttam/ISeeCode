# Python teaching coverage (catalogue `python-1.1.0`)

Updated 17 October 2026 (Stage 5B). This lists the beginner Python 3 forms
the Python catalogue explains, with known restrictions. It is **not**
complete Python support. Anything else is shown as "Not covered yet", which is
not a verdict that the code is wrong. Help shows the same supported forms,
generated from `ui/js/catalogues/python/catalogue.js`.

Verification key:
- **Tested**: catalogue verification cases plus
  `Tests/unit/python-catalogue.test.mjs` (and earlier suites).
- **Browser**: also exercised in the live and detailed views in
  `Tests/e2e/python.spec.mjs` or `Tests/e2e/explain-detail.spec.mjs` (Chromium).

## How names are resolved

`ui/js/catalogues/python/scope.js` implements a deliberate subset of Python's
execution model:

- Scopes are the module and function bodies. `if`/`for`/`while` bodies belong
  to the enclosing scope.
- Parameters, assignment and augmented-assignment targets, `for` targets,
  `def` and `import` bind names. A binding anywhere in a function makes the
  name local to the whole function, unless `global`/`nonlocal` says otherwise.
- A binding takes effect when its statement finishes, so `count = count + 1`
  reads `count` before this line's binding.
- Reading a local name before any binding is reported as `UnboundLocalError`
  only when the use and the binding don't share a loop.
- Names inside lambdas and comprehensions are not resolved (their scopes are
  not modelled), and are labelled as such.

## Forms

| Form | Example | Known restrictions | Verification |
|---|---|---|---|
| Comments | `# note` | `#` inside strings is part of the string. | Tested, Browser |
| Blank lines and indentation | indented blocks | Blocks come from indentation; unexpected or inconsistent indentation is reported. Tabs mixed with spaces are not analysed separately. | Tested, Browser |
| Assignment (create / rebind) | `age = 45`, `age = 46` | Single name or `a, b = …` (briefly) or `x: int = 5`. Subscript/attribute targets (`items[0] = 5`, `obj.x = 1`) are not covered. Local versus global explained inside functions. | Tested, Browser |
| Augmented assignment | `count += 1`, `x *= y + 1` | Shown as `x = x * (y + 1)`. Inside a function without `global`, flagged as `UnboundLocalError`. | Tested |
| Text and numbers with `+` | `x = "5" + 1` | A text literal and a number literal joined with `+` get a note: the line stops with `TypeError` when it runs. With variables, types are not checked. | Tested |
| `global` / `nonlocal` | `global count` | `nonlocal` outside a nested function, or without an enclosing binding, is "Check this". | Tested |
| Literals and expressions | `7 / 2`, `7 // 2`, `True and not False`, `x is None`, `"a" in s` | `/` always gives a float; `//` floors (`-7 // 2` is `-4`). `True`, `False`, `None` described as values. f-strings named. | Tested |
| Lists and indexing (reading) | `items = [1, 2]`, `print(items[0])` | Introductory only; list methods explained briefly as method calls. | Tested |
| `print()` | `print("Age:", age)`, `print(x, end="")`, `sep="-"` | Arguments labelled; numbers and `True`/`False`/`None` described as values, not quoted as printed text. Never claims output. | Tested, Browser |
| `input()` | `name = input("Name? ")`, `age = int(input())` | Explained as what the program does when it runs; returns a str (newline stripped); conversion is a separate call. Explain takes no input; Run reads the Program input box (Stage 8C, [RUN-INPUT.md](RUN-INPUT.md)). | Tested |
| `if` / `elif` / `else` | `if age >= 18:` | Plain `=` in a condition is a syntax error ("Check this"). `:=` is not taught (coverage boundary). Body on the same line is explained briefly. | Tested, Browser |
| `while` | `while count < 3:` | As for `if`. | Tested |
| `for … in` / `range()` | `for i in range(1, 6):`, `for n in names:` | Literal `range` arguments are listed (stop excluded); the detail matches the 1-, 2- or 3-argument form. Unpacking several loop variables is brief. | Tested, Browser |
| `pass`, `break`, `continue` | `break` | — | Tested |
| `def` | `def greet(name, greeting="Hi"):` | Parameters and defaults named. A function with no `return` value is described as giving back `None` (not for generators). `*args`, `**kwargs`, annotations and decorators are named but their calls aren't checked. | Tested, Browser |
| Parameter uses | `return a + b` inside `add` | Labelled "Parameter" and linked to the def line. | Tested, Browser |
| `return` | `return message` | Outside a function, "Check this" (syntax error). | Tested |
| Function call statement | `greet("Sam")`, `greet(name="Ann")` | Positional and keyword arguments labelled and paired. Errors (missing, too many, unknown or repeated keyword) only when the def is certain: one plain def with that name in scope, not rebound, no decorator, no `*args`/`**kwargs`/annotations, and no `*`/`**` unpacking in the call. | Tested, Browser |
| Calls inside expressions | `print(greet("Ada"))`, `x = add(1, 2)` | Arguments labelled and paired; counts are checked in call statements only. | Tested, Browser |
| `import` | `import math`, `from math import sqrt` | A few standard modules described. | Tested |

Not covered or not taught (shown as "Not covered yet", or named as untaught):
classes, decorators (beyond being named), comprehensions, generators/`yield`,
lambdas, `async`, `try`/`except`, `with`, `match`, `del`, `assert`, `:=`, and
assignment to subscripts or attributes.

## Official sources consulted (17 October 2026)

- Python Language Reference, "Execution model": constructs that bind names;
  a binding anywhere in a block makes uses refer to that block;
  `UnboundLocalError`; `global` and `nonlocal`; only modules, function bodies
  and classes are blocks. https://docs.python.org/3/reference/executionmodel.html
- Python Language Reference, "Expressions": `/` versus `//`; how positional
  and keyword arguments fill parameter slots, defaults, and `TypeError` for
  missing or extra arguments; assignment expressions (`:=`).
  https://docs.python.org/3/reference/expressions.html
- Python Language Reference, "Compound statements": `if`/`elif`/`while` take
  an `assignment_expression` (so plain `=` is not allowed); `for` assigns to
  its targets. https://docs.python.org/3/reference/compound_stmts.html
- Python Standard Library, "Built-in Functions": `input()` returns the line as
  a str with the trailing newline stripped; `print()` `sep`/`end` defaults and
  `str()` conversion; `range` signatures.
  https://docs.python.org/3/library/functions.html
- Python Standard Library, "Built-in Types": range contents (stop excluded,
  defaults); `//` rounds towards minus infinity.
  https://docs.python.org/3/library/stdtypes.html
- Python Tutorial, "More Control Flow Tools": functions without `return`
  return `None`; assignments inside a function are local unless declared
  `global`/`nonlocal`. https://docs.python.org/3/tutorial/controlflow.html
