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
