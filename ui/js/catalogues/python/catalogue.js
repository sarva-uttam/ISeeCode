// Python teaching catalogue (Python 3). Owns Python syntax recognition,
// terminology and guidance. Python has no variable declarations: assignment
// binds a name to a value, and indentation forms blocks.

import { say, code, term, list } from "../shared/text.js";
import { Cursor, part, ref, refTokens, splitTopLevel, textOf } from "../shared/match.js";
import { expressionParts } from "../shared/expression.js";

export const CATALOGUE_VERSION = "python-1.0.0";

const BUILTINS = {
  print: "Built-in function print: shows values as text output",
  input: "Built-in function input: waits for the user to type a line and returns it as text (str)",
  int: "Built-in type int: converts a value to a whole number",
  float: "Built-in type float: converts a value to a decimal number",
  str: "Built-in type str: converts a value to text",
  len: "Built-in function len: counts the items in a collection or characters in text",
  range: "Built-in range: a sequence of whole numbers",
  round: "Built-in function round: rounds a number",
  abs: "Built-in function abs: the absolute (non-negative) value",
  max: "Built-in function max: the largest value",
  min: "Built-in function min: the smallest value",
  sum: "Built-in function sum: adds up the items",
  list: "Built-in type list: creates a list",
  type: "Built-in function type: reports the type of a value",
};

const MODULES = {
  math: "maths functions such as sqrt and constants such as pi",
  random: "random numbers and choices",
  time: "time-related functions",
  os: "operating-system functions",
};

const OPERATORS = {
  "+": ["Addition", "Arithmetic operator: adds numbers, or joins two pieces of text"],
  "-": ["Subtraction", "Arithmetic operator: subtracts the right operand from the left"],
  "*": ["Multiplication", "Arithmetic operator: multiplies (or repeats text: \"ab\" * 2 is \"abab\")"],
  "/": ["Division", "Division: always gives a decimal (float) result, so 7 / 2 is 3.5"],
  "//": ["Floor division", "Floor division: divides and rounds down, so 7 // 2 is 3"],
  "%": ["Remainder", "Remainder (modulo): 7 % 2 is 1"],
  "**": ["Power", "Exponent: 2 ** 3 is 8"],
  "==": ["Equal to", "Comparison operator: True when both sides are equal"],
  "!=": ["Not equal", "Comparison operator: True when the sides differ"],
  "<": ["Less than", "Comparison operator: True when the left is smaller"],
  ">": ["Greater than", "Comparison operator: True when the left is larger"],
  "<=": ["At most", "Comparison operator: less than or equal to"],
  ">=": ["At least", "Comparison operator: greater than or equal to"],
  "=": ["Assignment", "Assignment: makes the name on the left refer to the value on the right"],
  "+=": ["Add and assign", "Augmented assignment: adds the right value to the variable"],
  "-=": ["Subtract and assign", "Augmented assignment: subtracts the right value from the variable"],
  "*=": ["Multiply and assign", "Augmented assignment: multiplies the variable"],
  "/=": ["Divide and assign", "Augmented assignment: divides the variable"],
  "//=": ["Floor-divide and assign", "Augmented assignment: floor-divides the variable"],
  "%=": ["Remainder and assign", "Augmented assignment: stores the remainder"],
  ".": ["Attribute access", "Dot: reaches something that belongs to an object or module, as in math.sqrt"],
};

const KEYWORD_OPERATORS = {
  and: ["Logical and", "Keyword operator: True only when both sides are true"],
  or: ["Logical or", "Keyword operator: True when at least one side is true"],
  not: ["Logical not", "Keyword operator: reverses True and False"],
  in: ["Membership", "Keyword operator: True when the left value is found in the right collection"],
  is: ["Identity", "Keyword operator: True when both sides are the very same object"],
};

function blockEnd(header, ctx) {
  let end = header.end;
  const items = ctx.items;
  for (let i = items.indexOf(header) + 1; i < items.length; i += 1) {
    if (items[i].depth <= header.depth) break;
    end = items[i].end;
  }
  return end;
}

function firstBinding(name, ctx, offset) {
  return ctx.lookup(name, offset);
}

function describe(ctx) {
  return {
    operator(token, info) {
      if (token.text === "-" && info.unary) return { label: "Negative", term: "Unary minus: makes the value negative" };
      const entry = OPERATORS[token.text];
      return entry ? { label: entry[0], term: entry[1] } : { label: "Operator", term: `Operator ${token.text}` };
    },
    keyword(token) {
      const entry = KEYWORD_OPERATORS[token.text];
      return entry ? { role: "operator", label: entry[0], term: entry[1] } : null;
    },
    literal(token) {
      if (token.type === "number") {
        return /[.eE]/.test(token.text) && !/^0[xX]/.test(token.text)
          ? { label: "Literal", term: "Float literal (a decimal number)" }
          : { label: "Literal", term: "Integer literal (a whole number, type int)" };
      }
      if (token.type === "string") {
        return /^[fF]|^[rR][fF]/.test(token.text)
          ? { label: "f-string", term: "Formatted string literal: the parts in {braces} are replaced by values" }
          : { label: "Literal", term: "String literal: text (type str) in quotes" };
      }
      if (token.text === "None") return { label: "Literal", term: "None: Python's value meaning “no value”" };
      return { label: "Literal", term: "Boolean literal (True or False, type bool)" };
    },
    name(token, info) {
      if (info.isCall && BUILTINS[token.text]) return { label: "Built-in function", term: BUILTINS[token.text] };
      if (info.isCall) {
        const fn = ctx.lookupFunction(token.text);
        return fn
          ? { label: "Function name", term: `Calls the function ${token.text} (defined on line ${fn.line})` }
          : { label: "Function name", term: `Calls something named ${token.text}` };
      }
      if (info.isMemberName) return { label: "Attribute", term: `Attribute ${token.text} of the object before the dot` };
      if (info.isObject && MODULES[token.text]) return { label: "Module", term: `The ${token.text} module` };
      const binding = firstBinding(token.text, ctx, token.start);
      if (binding) {
        const what = binding.kind === "parameter" ? "parameter" : binding.kind === "loop" ? "loop variable" : "variable";
        return { label: "Name", term: `Names the ${what} ${token.text} (first assigned on line ${binding.line}); reads its value` };
      }
      return { label: "Name", term: `Names ${token.text}; ISeeCode can't see where it is first assigned` };
    },
  };
}

function exprParts(tokens, ctx) {
  return expressionParts(tokens, describe(ctx), ctx);
}

function shorten(text, max = 32) {
  const oneLine = text.replace(/\s+/g, " ");
  return oneLine.length > max ? null : oneLine;
}

function valuePhrase(tokens, ctx) {
  if (tokens.length === 1) {
    const [token] = tokens;
    if (token.type === "identifier") return say`the value of ${ref(token, "identifier")}`;
    return code(token.text, "literal", token.index);
  }
  if (tokens.length === 2 && tokens[0].text === "-" && tokens[1].type === "number") {
    return code(`-${tokens[1].text}`, "literal", tokens[0].index);
  }
  const first = tokens[0];
  const last = tokens[tokens.length - 1];
  if (first.text === "[" && last.text === "]" && first.type === "punctuation") {
    const items = splitTopLevel(tokens.slice(1, -1));
    return items.length ? say`a list of ${items.length} ${items.length === 1 ? "item" : "items"} ${refTokens(tokens, "literal", ctx.source)}` : say`an empty list ${code("[]", "delimiter", first.index)}`;
  }
  if (first.text === "{" && last.text === "}" && tokens.length === 2) return say`an empty dictionary ${code("{}", "delimiter", first.index)}`;
  const short = shorten(textOf(tokens, ctx.source));
  return short ? say`the result of ${code(short, null, tokens[0].index)}` : say`the result of the expression on the right`;
}

function withoutSemicolon(sig) {
  const last = sig[sig.length - 1];
  if (last && last.text === ";" && last.type === "punctuation") return { tokens: sig.slice(0, -1), semi: last };
  return { tokens: sig, semi: null };
}

function semicolonPart(semi) {
  return part(semi, { role: "delimiter", label: "Separator", term: "Semicolon: allowed in Python to separate statements, but not needed at the end of a line" });
}

function unclosed(item) {
  return item.problems.find((p) => p.kind === "unclosed" || p.kind === "unterminatedString");
}

function colonPart(colon) {
  return part(colon, { role: "delimiter", label: "Colon", term: "Colon: ends the header; the indented lines below form its block" });
}

function blockLines(item, ctx) {
  if (!item.bodyItems || !item.bodyItems.length) return null;
  const first = ctx.item(item.bodyItems[0]);
  let last = first;
  for (let i = ctx.items.indexOf(item) + 1; i < ctx.items.length; i += 1) {
    if (ctx.items[i].depth <= item.depth) break;
    last = ctx.items[i];
  }
  return { from: first.startLine, to: last.endLine };
}

function blockDetail(item, ctx) {
  const lines = blockLines(item, ctx);
  if (lines) {
    return lines.from === lines.to
      ? say`Its block is the indented line ${lines.from}.`
      : say`Its block is the indented lines ${lines.from} to ${lines.to}.`;
  }
  return say`It still needs an indented block on the next line.`;
}

// ---------------------------------------------------------------------------

const comment = {
  id: "python.comment",
  conceptId: "comments",
  title: "Comment",
  kinds: ["comment"],
  coverage: { supported: ["# comment"], limitations: ["Docstrings (string literals used as documentation) are treated as strings."] },
  match(item, ctx) {
    const token = ctx.sig(item)[0];
    return {
      state: "recognized",
      parts: [part(token, { role: "comment", label: "Comment", term: "Comment: from # to the end of the line" })],
      quick: say`A comment: a note for people reading the code. Python ignores it.`,
      whole: say`A comment starts with ${code("#", "comment")} and runs to the end of the line.`,
      details: [],
    };
  },
  theory: [say`Python comments start with ${code("#", "comment")}. A ${code("#", "comment")} inside quotes is part of the text, not a comment.`],
  example: { code: "# Store the score\nscore = 0", note: "The comment explains the line below." },
  commonMistakes: [{ mistake: say`Using ${code("//", "comment")} for comments.`, hint: say`${code("//", "operator")} is floor division in Python. Use ${code("#", "comment")}.` }],
  lessonRefs: ["code-structure"],
  verification: [{ source: "# hello", expect: { state: "recognized", quick: "A comment: a note for people reading the code. Python ignores it." } }],
};

const importStatement = {
  id: "python.import",
  conceptId: "program-structure",
  title: "import statement",
  kinds: ["statement"],
  coverage: { supported: ["import math", "import math as m", "from math import sqrt"], limitations: ["Relative imports are not explained."] },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    const c = new Cursor(tokens);
    if (c.is("import")) {
      const kw = c.next();
      const names = c.rest();
      const moduleName = names[0];
      const parts = [part(kw, { role: "keyword", label: "Keyword", term: "Keyword import: loads a module so its names can be used" }), ...names.filter((t) => t.type === "identifier").map((t, i) => part(t, { role: "identifier", label: i === 0 ? "Module" : "Name", term: `Module or name ${t.text}` })), semi && semicolonPart(semi)];
      if (!moduleName) return { state: "incomplete", parts, quick: say`Name the module to import, for example ${code("import math", "keyword")}.`, whole: say`An unfinished import.`, details: [] };
      const purpose = MODULES[moduleName.text];
      return {
        state: "recognized",
        parts,
        quick: purpose
          ? say`Loads the ${ref(moduleName, "identifier")} module, which provides ${purpose}.`
          : say`Loads the module ${ref(moduleName, "identifier")} so its contents can be used as ${code(`${moduleName.text}.something`, "identifier")}.`,
        whole: say`An ${term("import statement")}.`,
        details: [say`After this line, use the module's names with a dot, for example ${code(`${moduleName.text}.`, "identifier")}…`],
      };
    }
    if (c.is("from")) {
      const from = c.next();
      const moduleName = c.acceptType("identifier");
      const imp = c.accept("import");
      const names = c.rest().filter((t) => t.type === "identifier");
      const parts = [
        part(from, { role: "keyword", label: "Keyword", term: "Keyword from: names the module to take things from" }),
        moduleName && part(moduleName, { role: "identifier", label: "Module", term: `Module ${moduleName.text}` }),
        imp && part(imp, { role: "keyword", label: "Keyword", term: "Keyword import: lists the names to bring in" }),
        ...names.map((t) => part(t, { role: "identifier", label: "Imported name", term: `${t.text}, usable directly after this line` })),
        semi && semicolonPart(semi),
      ];
      if (!moduleName || !imp || !names.length) return { state: "incomplete", parts, quick: say`Finish the line: ${code("from module import name", "keyword")}.`, whole: say`An unfinished import.`, details: [] };
      return {
        state: "recognized",
        parts,
        quick: say`Brings ${list(names.map((t) => ref(t, "identifier")))} from the ${ref(moduleName, "identifier")} module so ${names.length === 1 ? "it" : "they"} can be used without the module name.`,
        whole: say`A ${term("from-import")} statement.`,
        details: [],
      };
    }
    return null;
  },
  theory: [say`A ${term("module")} is a file of ready-made code. ${code("import", "keyword")} makes it available.`],
  example: { code: "import math\nroot = math.sqrt(16)", note: "math.sqrt comes from the math module." },
  commonMistakes: [{ mistake: say`Using ${code("sqrt(16)", "identifier")} after ${code("import math", "keyword")}.`, hint: say`Write ${code("math.sqrt(16)", "identifier")}, or use ${code("from math import sqrt", "keyword")}.` }],
  lessonRefs: ["program-structure"],
  verification: [
    { source: "import math", expect: { state: "recognized", quick: "Loads the math module, which provides maths functions such as sqrt and constants such as pi." } },
    { source: "from math import sqrt", expect: { state: "recognized", quick: "Brings sqrt from the math module so it can be used without the module name." } },
  ],
};

function inputCallShape(tokens) {
  // input(...)  or  int(input(...))  or  float(input(...))
  if (tokens[0]?.text === "input" && tokens[1]?.text === "(") return { conversion: null, prompt: tokens.slice(2, -1) };
  if (["int", "float"].includes(tokens[0]?.text) && tokens[1]?.text === "(" && tokens[2]?.text === "input" && tokens[3]?.text === "(") {
    return { conversion: tokens[0].text, prompt: tokens.slice(4, -2) };
  }
  return null;
}

const assignment = {
  id: "python.assignment",
  conceptId: "variables.assignment",
  title: "Assignment",
  kinds: ["statement"],
  coverage: {
    supported: ["age = 45", "name = \"Ana\"", "name = input(\"Name? \")", "age = int(input())", "total = price * 2"],
    limitations: ["Multiple targets (a, b = 1, 2) and type annotations are only briefly explained."],
  },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    const c = new Cursor(tokens);
    const name = c.acceptType("identifier");
    if (!name) return null;
    let annotation = null;
    if (c.is(":")) {
      const colon = c.next();
      const typeTok = c.acceptType("identifier");
      annotation = { colon, typeTok };
    }
    let multi = false;
    while (c.is(",")) {
      c.next();
      if (!c.acceptType("identifier")) return null;
      multi = true;
    }
    if (!c.is("=")) return null;
    const eq = c.next();
    const value = c.rest();

    const earlier = firstBinding(name.text, ctx, name.start);
    ctx.declare({ name: name.text, kind: "variable", line: item.startLine, offset: name.start, scopeEnd: null });

    const parts = [
      part(name, { role: "identifier", label: earlier ? "Name" : "Name", term: earlier ? `The variable ${name.text}, first assigned on line ${earlier.line}` : `Identifier: the name ${name.text}, created by this assignment` }),
      annotation && part(annotation.colon, { role: "delimiter", label: "Annotation", term: "Colon introducing a type hint" }),
      annotation?.typeTok && part(annotation.typeTok, { role: "type", label: "Type hint", term: "A type hint: documents the intended type; Python does not enforce it" }),
      part(eq, { role: "operator", label: "Assignment", term: "Assignment operator: makes the name on the left refer to the value on the right" }),
      ...exprParts(value, ctx),
      semi && semicolonPart(semi),
    ];

    if (!value.length) {
      return { state: "incomplete", parts, quick: say`Still being written: put a value after ${code("=", "operator")} for ${ref(name, "identifier")} to refer to.`, whole: say`An unfinished assignment.`, details: [], missing: "value" };
    }
    if (unclosed(item)) {
      return { state: "incomplete", parts, quick: say`Still being written: ${unclosed(item).message}`, whole: say`An unfinished assignment.`, details: [] };
    }
    if (multi) {
      return { state: "recognized", parts, quick: say`Assigns values to several names at once, starting with ${ref(name, "identifier")}.`, whole: say`A multiple assignment.`, details: [], coverageNote: true };
    }

    const inputShape = inputCallShape(value);
    let quick;
    if (inputShape) {
      const prompt = inputShape.prompt.length === 1 && inputShape.prompt[0].type === "string" ? inputShape.prompt[0] : null;
      const show = prompt ? say`Shows ${ref(prompt, "literal")}, waits` : say`Waits`;
      quick = inputShape.conversion
        ? say`${show} for the user to type something, converts it to ${inputShape.conversion === "int" ? "a whole number (int)" : "a decimal number (float)"} and stores it in ${ref(name, "identifier")}.`
        : say`${show} for the user to type something and stores the typed text (a str) in ${ref(name, "identifier")}.`;
    } else if (earlier) {
      quick = say`Changes ${ref(name, "identifier")} so it now refers to ${valuePhrase(value, ctx)}.`;
    } else {
      quick = say`Creates a variable called ${ref(name, "identifier")} and gives it ${valuePhrase(value, ctx)}.`;
    }

    const details = [];
    if (earlier) {
      details.push(say`${ref(name, "identifier")} was first assigned on line ${earlier.line}. This line ${term("rebinds")} the name: it now refers to the new value, and the old value is no longer reachable through it.`);
    } else {
      details.push(say`Python has no separate declaration step: the first assignment to a name creates the variable. There is no type keyword; the value itself has a type.`);
    }
    if (inputShape && !inputShape.conversion) {
      details.push(say`${code("input()", "identifier")} always returns text. To do arithmetic with it, convert it first, for example ${code(`int(input())`, "identifier")}.`);
    }
    details.push(say`${code("=", "operator")} assigns. To compare two values, use ${code("==", "operator")}.`);
    if (semi) details.push(say`The ${code(";", "delimiter")} at the end is allowed but unusual in Python; a new line already ends the statement.`);

    return {
      state: "recognized",
      parts,
      quick,
      whole: earlier
        ? say`The whole line is an ${term("assignment")} that gives an existing name a new value.`
        : say`The whole line is an ${term("assignment")} that creates the name ${ref(name, "identifier")}.`,
      details,
    };
  },
  theory: [
    say`In Python a ${term("variable")} is a name that refers to a value. ${code("age = 45", "identifier")} makes the name ${code("age", "identifier")} refer to the integer ${code("45", "literal")}.`,
    say`Names may use letters, digits and _, must not start with a digit, must not be a keyword, and are case-sensitive.`,
    say`Assigning again to the same name ${term("rebinds")} it. The name can even refer to a value of a different type later.`,
  ],
  example: { code: "age = 45\nage = 46", note: "Line 1 creates age; line 2 makes it refer to 46 instead." },
  commonMistakes: [
    { mistake: say`Writing a type first: ${code("int age = 45", "identifier")}.`, hint: say`That is C-style syntax. In Python write ${code("age = 45", "identifier")}.` },
    { mistake: say`Doing maths with ${code("input()", "identifier")} directly.`, hint: say`It returns text; wrap it in ${code("int(...)", "identifier")}.` },
  ],
  lessonRefs: ["variables", "assignment"],
  verification: [
    { source: "age = 45", expect: { state: "recognized", quick: "Creates a variable called age and gives it 45.", labels: { age: "Name", "=": "Assignment", 45: "Literal" } } },
    { source: "age = 45\nage = 46", item: 1, expect: { state: "recognized", quick: "Changes age so it now refers to 46." } },
    { source: "names = []", expect: { state: "recognized", quick: "Creates a variable called names and gives it an empty list []." } },
    { source: "name = input(\"Name? \")", expect: { state: "recognized", quick: "Shows \"Name? \", waits for the user to type something and stores the typed text (a str) in name." } },
    { source: "age = int(input())", expect: { state: "recognized", quick: "Waits for the user to type something, converts it to a whole number (int) and stores it in age." } },
    { source: "age =", expect: { state: "incomplete" } },
  ],
};

const augmented = {
  id: "python.augmented-assignment",
  conceptId: "variables.assignment",
  title: "Augmented assignment",
  kinds: ["statement"],
  coverage: { supported: ["score += 1", "total -= cost", "x *= 2"], limitations: [] },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    const c = new Cursor(tokens);
    const name = c.acceptType("identifier");
    const op = c.peek();
    if (!name || !op || op.type !== "operator" || !OPERATORS[op.text] || !op.text.endsWith("=") || ["==", "!=", "<=", ">=", "="].includes(op.text)) return null;
    c.next();
    const value = c.rest();
    const earlier = firstBinding(name.text, ctx, name.start);
    const parts = [
      part(name, { role: "identifier", label: "Name", term: earlier ? `The variable ${name.text}, first assigned on line ${earlier.line}` : `The variable ${name.text}` }),
      part(op, { role: "operator", label: OPERATORS[op.text][0], term: OPERATORS[op.text][1] }),
      ...exprParts(value, ctx),
      semi && semicolonPart(semi),
    ];
    if (!value.length) return { state: "incomplete", parts, quick: say`Write the value after ${code(op.text, "operator")}.`, whole: say`An unfinished augmented assignment.`, details: [] };
    const v = valuePhrase(value, ctx);
    const quick = op.text === "+=" ? say`Adds ${v} to ${ref(name, "identifier")}.` : op.text === "-=" ? say`Subtracts ${v} from ${ref(name, "identifier")}.` : say`Updates ${ref(name, "identifier")} using ${code(op.text, "operator")} with ${v}.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`An ${term("augmented assignment")}: ${code(`${name.text} ${op.text} x`, "identifier")} is shorthand for ${code(`${name.text} = ${name.text} ${op.text.slice(0, -1)} x`, "identifier")}.`,
      details: earlier ? [] : [say`ISeeCode can't see ${ref(name, "identifier")} being assigned earlier. Python raises a NameError if the name has no value yet.`],
    };
  },
  theory: [say`Python has no ${code("++", "operator")} operator. Use ${code("count += 1", "identifier")}.`],
  example: { code: "score = 0\nscore += 5", note: "score now refers to 5." },
  commonMistakes: [{ mistake: say`Writing ${code("score++", "identifier")}.`, hint: say`Python does not have ++. Write ${code("score += 1", "identifier")}.` }],
  lessonRefs: ["assignment"],
  verification: [{ source: "score = 0\nscore += 5", item: 1, expect: { state: "recognized", quick: "Adds 5 to score." } }],
};

function argumentPhrases(args, ctx) {
  return args.map((group) => {
    if (group.length === 1 && group[0].type === "string") {
      return /^[fF]|^[rR][fF]/.test(group[0].text) ? say`a formatted text ${ref(group[0], "literal")}` : ref(group[0], "literal");
    }
    if (group.length === 1 && group[0].type === "number") return ref(group[0], "literal");
    if (group.length === 1 && group[0].type === "identifier") return say`the value of ${ref(group[0], "identifier")}`;
    const short = shorten(textOf(group, ctx.source), 24);
    return short ? say`the result of ${code(short, null, group[0].index)}` : say`a value`;
  });
}

const printCall = {
  id: "python.print",
  conceptId: "output",
  title: "print()",
  kinds: ["statement"],
  coverage: { supported: ["print(\"Hi\")", "print(age)", "print(\"Age:\", age)", "print(f\"Age: {age}\")"], limitations: ["sep= and end= keyword arguments are named but explained briefly."] },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    const c = new Cursor(tokens);
    const fn = c.accept("print");
    if (!fn) return null;
    if (!c.is("(")) {
      if (c.atEnd()) return { state: "incomplete", parts: [part(fn, { role: "identifier", label: "Built-in function", term: BUILTINS.print })], quick: say`To print, add parentheses: ${code('print("Hello")', "identifier")}.`, whole: say`print needs parentheses in Python 3.`, details: [] };
      return {
        state: "malformed",
        parts: [part(fn, { role: "identifier", label: "Built-in function", term: BUILTINS.print })],
        quick: say`In Python 3, ${code("print", "identifier")} is a function, so its values go in parentheses: ${code("print(...)", "identifier")}.`,
        whole: say`Python 2 style print statement.`,
        details: [],
      };
    }
    const open = c.next();
    const inner = c.until([")"]);
    const close = c.accept(")");
    if (!c.atEnd()) return null;
    const groups = splitTopLevel(inner);
    const keywordArgs = groups.filter((g) => g.length >= 2 && g[0].type === "identifier" && g[1].text === "=");
    const positional = groups.filter((g) => !keywordArgs.includes(g));
    const parts = [
      part(fn, { role: "identifier", label: "Built-in function", term: BUILTINS.print }),
      part([open, close].filter(Boolean), { role: "delimiter", label: "Arguments", term: "Parentheses holding the values to print" }),
      ...exprParts(inner.filter((t) => !keywordArgs.some((g) => g[0] === t || g[1] === t)), ctx),
      ...keywordArgs.map((g) => part(g[0], { role: "identifier", label: "Keyword argument", term: g[0].text === "end" ? "end=: what to print after the values (a new line by default)" : g[0].text === "sep" ? "sep=: what to put between values (a space by default)" : `Keyword argument ${g[0].text}` })),
      semi && semicolonPart(semi),
    ];
    if (!close || unclosed(item)) {
      return { state: "incomplete", parts, quick: say`Still being written: close the parentheses with ${code(")", "delimiter")}.`, whole: say`An unfinished print call.`, details: [] };
    }
    const phrases = argumentPhrases(positional, ctx);
    const endArg = keywordArgs.find((g) => g[0].text === "end");
    const endValue = endArg && endArg.length === 3 && endArg[2].type === "string" ? endArg[2] : null;
    const lineEnd = !endArg ? ", then starts a new line" : endValue ? say`, followed by ${ref(endValue, "literal")} instead of a new line` : "";
    let quick;
    if (!phrases.length) quick = say`Prints an empty line.`;
    else if (phrases.length <= 3) quick = say`Prints ${list(phrases)}${phrases.length > 1 ? " separated by spaces" : ""}${lineEnd}.`;
    else quick = say`Prints ${phrases.length} values separated by spaces${lineEnd}.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`A ${term("function call")} statement: ${code("print", "identifier")} is a built-in function, not a keyword.`,
      details: [
        say`Each ${term("argument")} is converted to text. Several arguments are printed with a space between them.`,
        say`ISeeCode explains this line without running it, so it doesn't show the printed values.`,
      ],
    };
  },
  theory: [
    say`${code("print", "identifier")} is a built-in ${term("function")}. The values inside the parentheses are its ${term("arguments")}.`,
    say`Text in quotes is printed without the quotes. A name prints the value it refers to.`,
  ],
  example: { code: "age = 45\nprint(\"Age:\", age)", note: "When run, prints Age: 45 (documented expectation)." },
  commonMistakes: [
    { mistake: say`${code('print "Hi"', "identifier")} without parentheses.`, hint: say`That is Python 2 syntax. Write ${code('print("Hi")', "identifier")}.` },
    { mistake: say`Putting a name in quotes: ${code('print("age")', "identifier")}.`, hint: say`That prints the word age, not its value.` },
  ],
  lessonRefs: ["parts-of-code"],
  verification: [
    { source: "print(\"Hello\")", expect: { state: "recognized", quick: "Prints \"Hello\", then starts a new line.", labels: { print: "Built-in function" } } },
    { source: "age = 1\nprint(\"Age:\", age)", item: 1, expect: { state: "recognized", quick: "Prints \"Age:\" and the value of age separated by spaces, then starts a new line." } },
    { source: "print(\"Hi\"", expect: { state: "incomplete" } },
    { source: "print(1, end=\" \")", expect: { state: "recognized", quick: "Prints 1, followed by \" \" instead of a new line." } },
    { source: "print \"Hi\"", expect: { state: "malformed" } },
  ],
};

function conditionalEntry({ id, keyword, title, conceptId, needsCondition, quick, whole, theory, example, mistakes, verification, lessonRefs }) {
  return {
    id,
    conceptId,
    title,
    kinds: ["header", "statement"],
    coverage: { supported: [`${keyword}${needsCondition ? " condition" : ""}:`], limitations: ["A body on the same line after the colon is only briefly explained."] },
    match(item, ctx) {
      const sig = ctx.sig(item);
      const c = new Cursor(sig);
      const kw = c.accept(keyword);
      if (!kw) return null;
      let condition = [];
      if (needsCondition) {
        condition = c.until([":"]);
      }
      const colon = c.accept(":");
      const inlineBody = c.rest();
      const parts = [
        part(kw, { role: "keyword", label: "Keyword", term: `Keyword ${keyword}` }),
        ...exprParts(condition, ctx),
        colon && colonPart(colon),
      ];
      if (needsCondition && !condition.length) {
        return { state: "incomplete", parts, quick: say`Write a condition after ${code(keyword, "keyword")}, then end the line with ${code(":", "delimiter")}.`, whole: say`An unfinished ${title}.`, details: [] };
      }
      if (!colon) {
        return { state: "incomplete", parts, quick: say`End the ${code(keyword, "keyword")} line with a colon ${code(":", "delimiter")}; then indent the lines that belong to it.`, whole: say`A block header needs a colon.`, details: [], missing: "colon" };
      }
      if (inlineBody.length) {
        return { state: "recognized", parts, quick: say`${quick(condition, ctx)} (Its body is on the same line.)`, whole: whole(), details: [], coverageNote: true };
      }
      const missingBody = item.problems.find((p) => p.kind === "missingBody");
      if (missingBody) {
        return { state: "incomplete", parts, quick: say`${quick(condition, ctx)} Next, write the indented block that belongs to it.`, whole: whole(), details: [blockDetail(item, ctx)], missing: "body" };
      }
      return { state: "recognized", parts, quick: quick(condition, ctx), whole: whole(), details: [blockDetail(item, ctx)], block: { title } };
    },
    theory,
    example,
    commonMistakes: mistakes,
    lessonRefs,
    verification,
  };
}

function condSummary(condition, ctx) {
  const short = shorten(textOf(condition, ctx.source), 40);
  return short ? code(short, null, condition[0].index) : say`the condition`;
}

const pyConditionMistakes = [
  { mistake: say`Forgetting the colon: ${code("if age >= 18", "keyword")}.`, hint: say`Block headers end with ${code(":", "delimiter")}.` },
  { mistake: say`Not indenting the block.`, hint: say`The lines that belong to the if must be indented (usually 4 spaces).` },
  { mistake: say`Using ${code("=", "operator")} to compare.`, hint: say`Compare with ${code("==", "operator")}.` },
];

const ifStatement = conditionalEntry({
  id: "python.if",
  keyword: "if",
  title: "if statement",
  conceptId: "conditions",
  needsCondition: true,
  quick: (cond, ctx) => say`Checks whether ${condSummary(cond, ctx)} is true. If it is, the indented block below runs.`,
  whole: () => say`An ${term("if statement")}: a condition, a colon, then an indented ${term("block")}.`,
  theory: [say`Python uses ${term("indentation")} to show which lines belong to the if. There are no braces.`],
  example: { code: "if age >= 18:\n    print(\"Adult\")", note: "The print line belongs to the if because it is indented." },
  mistakes: pyConditionMistakes,
  lessonRefs: ["conditions"],
  verification: [
    { source: "age = 20\nif age >= 18:\n    print(age)", item: 1, expect: { state: "recognized", quick: "Checks whether age >= 18 is true. If it is, the indented block below runs." } },
    { source: "if age >= 18", expect: { state: "incomplete" } },
    { source: "if age > 1:", expect: { state: "incomplete" } },
  ],
});

const elifStatement = conditionalEntry({
  id: "python.elif",
  keyword: "elif",
  title: "elif",
  conceptId: "conditions",
  needsCondition: true,
  quick: (cond, ctx) => say`If the earlier conditions were false, checks ${condSummary(cond, ctx)}; when it is true, the indented block below runs.`,
  whole: () => say`An ${term("elif")} (“else if”) branch.`,
  theory: [say`${code("elif", "keyword")} continues an if chain. Only the first branch whose condition is true runs.`],
  example: { code: "if score >= 90:\n    grade = \"A\"\nelif score >= 50:\n    grade = \"Pass\"", note: "elif is checked only if score >= 90 was false." },
  mistakes: pyConditionMistakes,
  lessonRefs: ["conditions"],
  verification: [{ source: "if x > 1:\n    pass\nelif x > 0:\n    pass", item: 2, expect: { state: "recognized" } }],
});

const elseStatement = conditionalEntry({
  id: "python.else",
  keyword: "else",
  title: "else",
  conceptId: "conditions",
  needsCondition: false,
  quick: () => say`Runs the indented block below when the conditions before it were false.`,
  whole: () => say`An ${term("else")} branch: the fallback for the if chain above.`,
  theory: [say`${code("else", "keyword")} has no condition and must line up with its ${code("if", "keyword")}.`],
  example: { code: "if age >= 18:\n    print(\"Adult\")\nelse:\n    print(\"Minor\")", note: "Exactly one message is printed." },
  mistakes: [{ mistake: say`Indenting ${code("else:", "keyword")} differently from its if.`, hint: say`else must start in the same column as the if it belongs to.` }],
  lessonRefs: ["conditions"],
  verification: [{ source: "if x:\n    pass\nelse:\n    pass", item: 2, expect: { state: "recognized", quick: "Runs the indented block below when the conditions before it were false." } }],
});

const whileLoop = conditionalEntry({
  id: "python.while",
  keyword: "while",
  title: "while loop",
  conceptId: "loops",
  needsCondition: true,
  quick: (cond, ctx) => say`Repeats the indented block below while ${condSummary(cond, ctx)} stays true.`,
  whole: () => say`A ${term("while loop")}: the condition is checked before every repetition.`,
  theory: [say`Something in the block should eventually make the condition false, or the loop never ends.`],
  example: { code: "count = 0\nwhile count < 3:\n    count += 1", note: "The block runs three times." },
  mistakes: [{ mistake: say`Forgetting to update the variable in the condition.`, hint: say`Without ${code("count += 1", "identifier")} the loop runs forever.` }],
  lessonRefs: ["loops"],
  verification: [{ source: "count = 0\nwhile count < 3:\n    count += 1", item: 1, expect: { state: "recognized", quick: "Repeats the indented block below while count < 3 stays true." } }],
});

function rangeDescription(args, ctx) {
  const nums = args.map((g) => (g.length === 1 && g[0].type === "number" && /^\d+$/.test(g[0].text) ? Number(g[0].text) : g.length === 2 && g[0].text === "-" && /^\d+$/.test(g[1].text) ? -Number(g[1].text) : null));
  if (nums.some((n) => n === null)) return null;
  let [start, stop, step] = [0, 0, 1];
  if (nums.length === 1) [stop] = nums;
  else if (nums.length === 2) [start, stop] = nums;
  else if (nums.length === 3) [start, stop, step] = nums;
  else return null;
  if (step === 0) return null;
  const values = [];
  for (let v = start; step > 0 ? v < stop : v > stop; v += step) {
    values.push(v);
    if (values.length > 1000) break;
  }
  if (!values.length) return say`no numbers at all (the range is empty), so the block does not run`;
  if (values.length === 1) return say`the single number ${code(String(values[0]), "literal")}`;
  if (step === 1) return say`each whole number from ${code(String(start), "literal")} to ${code(String(stop - 1), "literal")}`;
  return say`each number in ${code(values.slice(0, 4).join(", ") + (values.length > 4 ? ", …" : ""), "literal")}`;
}

const forLoop = {
  id: "python.for",
  conceptId: "loops",
  title: "for loop",
  kinds: ["header", "statement"],
  coverage: { supported: ["for i in range(3):", "for i in range(1, 6):", "for name in names:"], limitations: ["Unpacking several loop variables is only briefly explained."] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const forTok = c.accept("for");
    if (!forTok) return null;
    const target = c.acceptType("identifier");
    const inTok = c.accept("in");
    const iterable = c.until([":"]);
    const colon = c.accept(":");
    const parts = [
      part(forTok, { role: "keyword", label: "Keyword", term: "Keyword for: repeats the block once for each item" }),
      target && part(target, { role: "identifier", label: "Loop variable", term: `Loop variable ${target.text}: refers to the current item on each repetition` }),
      inTok && part(inTok, { role: "keyword", label: "Keyword", term: "Keyword in: separates the loop variable from what is looped over" }),
      ...exprParts(iterable, ctx),
      colon && colonPart(colon),
    ];
    if (target) ctx.declare({ name: target.text, kind: "loop", line: item.startLine, offset: target.start, scopeEnd: null });
    if (!target || !inTok || !iterable.length) {
      return { state: "incomplete", parts, quick: say`A for loop reads ${code("for item in collection:", "keyword")}. Keep going.`, whole: say`An unfinished for loop.`, details: [] };
    }
    if (!colon) return { state: "incomplete", parts, quick: say`End the line with ${code(":", "delimiter")}, then indent the block to repeat.`, whole: say`A block header needs a colon.`, details: [] };
    let over;
    if (iterable[0].text === "range" && iterable[1]?.text === "(" && iterable[iterable.length - 1].text === ")") {
      const args = splitTopLevel(iterable.slice(2, -1));
      over = rangeDescription(args, ctx);
      if (over) over = say`${over} (from ${refTokens(iterable, "identifier", ctx.source)})`;
    }
    const missingBody = item.problems.find((p) => p.kind === "missingBody");
    const quick = over
      ? say`Repeats the indented block below for ${over}, storing it in ${ref(target, "identifier")}.`
      : say`Repeats the indented block below for each item in ${refTokens(iterable, "identifier", ctx.source)}, storing it in ${ref(target, "identifier")}.`;
    return {
      state: missingBody ? "incomplete" : "recognized",
      parts,
      quick: missingBody ? say`${quick} Next, write the indented block.` : quick,
      whole: say`A ${term("for loop")}: on each ${term("iteration")}, ${ref(target, "identifier")} refers to the next item.`,
      details: [
        say`${code("range(n)", "identifier")} produces the numbers 0 up to, but not including, n.`,
        blockDetail(item, ctx),
      ],
      block: { title: "for loop" },
    };
  },
  theory: [
    say`A Python ${code("for", "keyword")} loop goes through the items of a collection one by one.`,
    say`${code("range(1, 4)", "identifier")} gives 1, 2 and 3: the stop value is not included.`,
  ],
  example: { code: "for i in range(3):\n    print(i)", note: "Prints 0, 1 and 2 (documented expectation)." },
  commonMistakes: [{ mistake: say`Expecting ${code("range(3)", "identifier")} to include 3.`, hint: say`range stops before its stop value.` }],
  lessonRefs: ["loops"],
  verification: [
    { source: "for i in range(3):\n    print(i)", expect: { state: "recognized", quick: "Repeats the indented block below for each whole number from 0 to 2 (from range(3)), storing it in i." } },
    { source: "names = []\nfor n in names:\n    print(n)", item: 1, expect: { state: "recognized", quick: "Repeats the indented block below for each item in names, storing it in n." } },
  ],
};

const functionDef = {
  id: "python.def",
  conceptId: "functions",
  title: "Function definition (def)",
  kinds: ["header", "statement"],
  coverage: { supported: ["def greet():", "def add(a, b):", "def greet(name=\"you\"):"], limitations: ["*args, **kwargs, decorators and type hints are not taught yet."] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const def = c.accept("def");
    if (!def) return null;
    const name = c.acceptType("identifier");
    const open = c.accept("(");
    const paramTokens = open ? c.until([")"]) : [];
    const close = open ? c.accept(")") : null;
    const colon = c.accept(":");
    const groups = splitTopLevel(paramTokens);
    const params = groups.map((g) => g[0]).filter((t) => t && t.type === "identifier");
    const end = blockEnd(item, ctx);
    if (name) ctx.declare({ name: name.text, kind: "function", line: item.startLine, offset: item.start, params: params.map((p) => p.text) });
    params.forEach((p) => ctx.declare({ name: p.text, kind: "parameter", line: item.startLine, offset: p.start, scopeEnd: end }));
    const parts = [
      part(def, { role: "keyword", label: "Keyword", term: "Keyword def: defines a function" }),
      name && part(name, { role: "identifier", label: "Function name", term: `Identifier naming the function ${name.text}` }),
      open && part([open, close].filter(Boolean), { role: "delimiter", label: "Parameter list", term: params.length ? "Parentheses holding the parameters" : "Empty parentheses: no parameters" }),
      ...params.map((p) => part(p, { role: "identifier", label: "Parameter", term: `Parameter ${p.text}: receives a value (an argument) when the function is called` })),
      ...groups.filter((g) => g.length > 2 && g[1].text === "=").flatMap((g) => [part(g[1], { role: "operator", label: "Default", term: "Gives the parameter a default value" }), ...exprParts(g.slice(2), ctx)]),
      colon && colonPart(colon),
    ];
    if (!name || !open || !close || !colon) {
      return { state: "incomplete", parts, quick: say`A function definition reads ${code("def name(parameters):", "keyword")}. Keep going.`, whole: say`An unfinished function definition.`, details: [] };
    }
    const missingBody = item.problems.find((p) => p.kind === "missingBody");
    const paramPhrase = params.length ? say` It takes ${list(params.map((p) => ref(p, "identifier")))} as ${params.length === 1 ? "a parameter" : "parameters"}.` : "";
    return {
      state: missingBody ? "incomplete" : "recognized",
      fn: { name: name.text },
      parts,
      quick: missingBody ? say`Defines a function called ${ref(name, "identifier")}. Next, write its indented body.` : say`Defines a function called ${ref(name, "identifier")}.${paramPhrase}`,
      whole: say`A ${term("function definition")}: the header, then an indented ${term("body")}.`,
      details: [
        say`Defining a function does not run it. It runs when called, for example ${code(`${name.text}(${params.map(() => "…").join(", ")})`, "identifier")}.`,
        blockDetail(item, ctx),
      ],
      block: { title: `function ${name.text}` },
    };
  },
  theory: [
    say`${code("def", "keyword")} creates a ${term("function")}: a named block of code you can run many times.`,
    say`${term("Parameters")} are the names in the definition; ${term("arguments")} are the values passed in a call.`,
  ],
  example: { code: "def add(a, b):\n    return a + b\n\nprint(add(2, 3))", note: "a and b are parameters; 2 and 3 are arguments." },
  commonMistakes: [{ mistake: say`Forgetting the colon after the parameters.`, hint: say`Write ${code("def greet():", "keyword")}.` }],
  lessonRefs: ["functions"],
  verification: [
    { source: "def add(a, b):\n    return a + b", expect: { state: "recognized", quick: "Defines a function called add. It takes a and b as parameters." } },
    { source: "def greet(", expect: { state: "incomplete" } },
  ],
};

const returnStatement = {
  id: "python.return",
  conceptId: "functions",
  title: "return statement",
  kinds: ["statement"],
  coverage: { supported: ["return", "return a + b"], limitations: [] },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    const c = new Cursor(tokens);
    const ret = c.accept("return");
    if (!ret) return null;
    const value = c.rest();
    let fnName = null;
    let parentId = item.parent;
    while (parentId !== null && parentId !== undefined) {
      const m = ctx.matchOf(parentId);
      if (m && m.fn) { fnName = m.fn.name; break; }
      parentId = ctx.item(parentId)?.parent ?? null;
    }
    const parts = [part(ret, { role: "keyword", label: "Keyword", term: "Keyword return: ends the function and hands back a value" }), ...exprParts(value, ctx), semi && semicolonPart(semi)];
    const short = value.length ? shorten(textOf(value, ctx.source)) : null;
    return {
      state: "recognized",
      parts,
      quick: value.length
        ? say`Ends ${fnName ? say`the function ${code(fnName, "identifier")}` : "the function"} and gives back ${short ? code(short, value.length === 1 && value[0].type !== "identifier" ? "literal" : null, value[0].index) : "the value of the expression"} to the caller.`
        : say`Ends the function here; the caller receives ${code("None", "literal")}.`,
      whole: say`A ${term("return statement")}.`,
      details: fnName ? [] : [say`${code("return", "keyword")} is only allowed inside a function body.`],
    };
  },
  theory: [say`A function without a return statement gives back ${code("None", "literal")}.`],
  example: { code: "def square(n):\n    return n * n", note: "square(4) evaluates to 16." },
  commonMistakes: [{ mistake: say`Printing instead of returning.`, hint: say`${code("print", "identifier")} shows a value; ${code("return", "keyword")} hands it back to the caller.` }],
  lessonRefs: ["functions"],
  verification: [{ source: "def f(a):\n    return a + 1", item: 1, expect: { state: "recognized", quick: "Ends the function f and gives back a + 1 to the caller." } }],
};

const callStatement = {
  id: "python.call",
  conceptId: "functions.call",
  title: "Function call",
  kinds: ["statement"],
  coverage: { supported: ["greet()", "greet(\"Sam\")", "names.append(\"Ana\")"], limitations: ["Method calls are explained briefly."] },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    const c = new Cursor(tokens);
    const nameTokens = [];
    const first = c.acceptType("identifier");
    if (!first) return null;
    nameTokens.push(first);
    while (c.is(".") && c.isType("identifier", 1)) nameTokens.push(c.next(), c.next());
    if (!c.is("(")) return null;
    const open = c.next();
    const args = c.until([")"]);
    const close = c.accept(")");
    if (!c.atEnd()) return null;
    const callee = nameTokens[nameTokens.length - 1];
    const isMethod = nameTokens.length > 1;
    const fn = !isMethod ? ctx.lookupFunction(callee.text) : null;
    const groups = splitTopLevel(args);
    const parts = [
      ...exprParts(nameTokens, ctx).map((p) => (p.tokens[0] === callee.index ? { ...p, label: isMethod ? "Method" : p.label } : p)),
      part([open, close].filter(Boolean), { role: "delimiter", label: "Arguments", term: "Parentheses holding the arguments" }),
      ...exprParts(args, ctx),
      semi && semicolonPart(semi),
    ];
    if (!close || unclosed(item)) return { state: "incomplete", parts, quick: say`Close the call with ${code(")", "delimiter")}.`, whole: say`An unfinished call.`, details: [] };
    const argPhrases = argumentPhrases(groups, ctx);
    const target = isMethod ? say`${code(callee.text, "identifier", callee.index)} on ${refTokens(nameTokens.slice(0, -2), "identifier", ctx.source)}` : ref(callee, "identifier");
    return {
      state: "recognized",
      parts,
      quick: groups.length ? say`Calls ${target}, passing ${list(argPhrases)}.` : say`Calls ${target}.`,
      whole: say`A ${term("function call")} used as a statement.`,
      details: [
        fn
          ? say`${ref(callee, "identifier")} is defined on line ${fn.line}. Each argument is given to the matching parameter.`
          : BUILTINS[callee.text]
            ? say`${code(callee.text, "identifier")}: ${BUILTINS[callee.text]}.`
            : isMethod
              ? say`A ${term("method")} is a function that belongs to an object.`
              : say`ISeeCode can't see a definition of ${ref(callee, "identifier")} in this code.`,
      ],
    };
  },
  theory: [say`Calling a function runs its body. The values in parentheses are ${term("arguments")}.`],
  example: { code: "def greet(name):\n    print(\"Hi\", name)\n\ngreet(\"Sam\")", note: "\"Sam\" is the argument; name is the parameter." },
  commonMistakes: [{ mistake: say`Forgetting the parentheses: ${code("greet", "identifier")}.`, hint: say`Without ${code("()", "delimiter")} the function is not called.` }],
  lessonRefs: ["functions"],
  verification: [{ source: "def greet(name):\n    pass\ngreet(\"Sam\")", item: 2, expect: { state: "recognized", quick: "Calls greet, passing \"Sam\"." } }],
};

const simpleKeyword = {
  id: "python.simple-statement",
  conceptId: "loops",
  title: "pass, break and continue",
  kinds: ["statement"],
  coverage: { supported: ["pass", "break", "continue"], limitations: [] },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    if (tokens.length !== 1 || !["pass", "break", "continue"].includes(tokens[0].text)) return null;
    const kw = tokens[0];
    const meaning = {
      pass: say`Does nothing. It holds a place where Python needs at least one statement.`,
      break: say`Stops the loop immediately and continues after it.`,
      continue: say`Skips the rest of this repetition and goes to the next one.`,
    }[kw.text];
    return {
      state: "recognized",
      parts: [part(kw, { role: "keyword", label: "Keyword", term: `Keyword ${kw.text}` }), semi && semicolonPart(semi)],
      quick: meaning,
      whole: say`A simple statement made of one keyword.`,
      details: [],
    };
  },
  theory: [say`${code("break", "keyword")} and ${code("continue", "keyword")} only make sense inside a loop.`],
  example: { code: "for i in range(10):\n    if i == 3:\n        break", note: "The loop stops when i is 3." },
  commonMistakes: [],
  lessonRefs: ["loops"],
  verification: [{ source: "pass", expect: { state: "recognized", quick: "Does nothing. It holds a place where Python needs at least one statement." } }],
};

const FOREIGN_SIGNS = [
  { pattern: /^\s*#include\b|\bcout\s*<<|\bstd::/, hint: "C++" },
  { pattern: /\bconsole\.log\b|^\s*(let|const|var)\s+\w+/, hint: "JavaScript" },
  { pattern: /\bConsole\.Write(Line)?\b|^\s*using\s+System/, hint: "C#" },
  { pattern: /^\s*(int|double|float|bool|string|char)\s+\w+\s*(=|;)/, hint: "C++ or C#" },
  { pattern: /[{}]\s*$/, hint: "a language that uses braces" },
];

export const pythonCatalogue = {
  version: CATALOGUE_VERSION,
  entries: [
    comment,
    importStatement,
    functionDef,
    ifStatement,
    elifStatement,
    elseStatement,
    whileLoop,
    forLoop,
    returnStatement,
    simpleKeyword,
    printCall,
    augmented,
    assignment,
    callStatement,
  ],
  foreignHint(item, ctx) {
    const text = ctx.text(item);
    const sign = FOREIGN_SIGNS.find((s) => s.pattern.test(text));
    if (!sign) return null;
    return say`This doesn't look like Python (it resembles ${sign.hint}). ISeeCode explains code only in the language you select, so it can't explain this line as Python.`;
  },
};
