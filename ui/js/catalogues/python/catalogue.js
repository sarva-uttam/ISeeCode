// Python teaching catalogue (Python 3). Owns Python syntax recognition,
// terminology and guidance. Python has no variable declarations: assignment
// binds a name to a value, and indentation forms blocks.

import { say, code, term, list } from "../shared/text.js";
import { Cursor, part, ref, refTokens, splitTopLevel, textOf } from "../shared/match.js";
import { expressionParts } from "../shared/expression.js";
import { resolveName, calledFunction, returnShape, scopeModel } from "./scope.js";

export const CATALOGUE_VERSION = "python-1.1.0";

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
  "//": ["Floor division", "Floor division: divides and rounds down (towards minus infinity), so 7 // 2 is 3 and -7 // 2 is -4"],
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
  "**=": ["Power and assign", "Augmented assignment: raises the variable to a power"],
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

// The item a token belongs to (names are resolved by where they are used).
function itemAt(ctx, offset) {
  let found = null;
  for (const it of ctx.items) if (it.start <= offset && offset <= it.end && (!found || it.depth >= found.depth)) found = it;
  return found;
}

function where(r) {
  return r.fn ? `the function ${r.fn.name}` : "this function";
}

// What a name refers to, in Python's terms.
function describeName(token, ctx) {
  const item = itemAt(ctx, token.start);
  const r = item ? resolveName(ctx, token.text, item, token.start) : { status: "unknown" };
  const b = r.binding;
  switch (r.status) {
    case "parameter":
      return { label: "Parameter", term: `Uses the parameter ${token.text} of ${where(r)} (line ${b.line}): the value given by the caller` };
    case "local":
      return { label: "Name", term: `Names the local variable ${token.text} of ${where(r)} (assigned on line ${b.line}); reads its value` };
    case "unbound-local":
      return { label: "Name", term: `${token.text} is assigned in ${where(r)} (line ${b.line}), so it is a local name throughout the function. Here it has no value yet: reading it is an error (UnboundLocalError)` };
    case "enclosing":
      return { label: "Name", term: `Names ${token.text} from the enclosing function ${r.fn?.name ?? ""} (line ${b.line})` };
    case "global":
      return { label: "Name", term: `Names the global variable ${token.text} (assigned at module level on line ${b.line})${r.declaredGlobal ? ", declared global in this function" : ""}` };
    case "module":
      return { label: "Name", term: `Names the variable ${token.text} (first assigned on line ${b.line}); reads its value` };
    case "later":
      return { label: "Name", term: `${token.text} is first assigned later, on line ${b.line}. ISeeCode can't see an assignment before this line` };
    case "builtin":
      return { label: "Built-in name", term: `${token.text} is one of Python's built-in names` };
    default:
      return { label: "Name", term: `Names ${token.text}; ISeeCode can't see where it is assigned` };
  }
}

// A module-level binding of a name (used to explain local versus global).
function resolveGlobal(name, ctx) {
  return scopeModel(ctx).bindings.find((b) => b.scope === "module" && b.name === name) || null;
}

// The binding an assignment target already has in its own scope, if any.
function earlierBinding(name, item, ctx) {
  const r = resolveName(ctx, name.text, item, item.start);
  if (r.status === "parameter" || r.status === "local" || r.status === "module") return r.binding;
  if (r.declaredGlobal && r.binding) return r.binding;
  return null;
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
      if (info.isMemberName) return { label: info.isCall ? "Method" : "Attribute", term: info.isCall ? `Calls the method ${token.text} of the object before the dot` : `Attribute ${token.text} of the object before the dot` };
      if (info.isCall) {
        const item = itemAt(ctx, token.start);
        const { resolution, fn } = item ? calledFunction(ctx, token.text, item, token.start) : { resolution: { status: "unknown" } };
        if (fn) return { label: "Function name", term: `Calls the function ${token.text} (defined on line ${fn.line})` };
        if (resolution.status === "builtin" && BUILTINS[token.text]) return { label: "Built-in function", term: BUILTINS[token.text] };
        if (resolution.status === "builtin") return { label: "Built-in function", term: `Calls Python's built-in ${token.text}` };
        return { label: "Function name", term: `Calls something named ${token.text}; ISeeCode can't see a def for it here` };
      }
      if (info.isObject && MODULES[token.text]) return { label: "Module", term: `The ${token.text} module` };
      return describeName(token, ctx);
    },
  };
}

function exprParts(tokens, ctx) {
  return markUntaught(labelCalls(expressionParts(tokens, describe(ctx), ctx), tokens, ctx), tokens);
}

// Lambdas and comprehensions have their own scopes and rules that ISeeCode
// doesn't teach yet. Returns the token ranges they cover.
function untaughtRanges(tokens) {
  const ranges = [];
  tokens.forEach((t, i) => {
    if (t.text === "lambda" && t.type === "keyword") ranges.push({ kind: "lambda", from: i, to: tokens.length - 1 });
    if (t.type === "punctuation" && "([{".includes(t.text)) {
      for (let j = i + 1, depth = 1; j < tokens.length; j += 1) {
        if (tokens[j].type === "punctuation" && "([{".includes(tokens[j].text)) depth += 1;
        if (tokens[j].type === "punctuation" && ")]}".includes(tokens[j].text) && --depth === 0) {
          const inner = tokens.slice(i + 1, j);
          let d = 0;
          const forAtTop = inner.some((u) => {
            if (u.type === "punctuation" && "([{".includes(u.text)) d += 1;
            else if (u.type === "punctuation" && ")]}".includes(u.text)) d -= 1;
            return d === 0 && u.text === "for" && u.type === "keyword";
          });
          if (forAtTop) ranges.push({ kind: "comprehension", from: i, to: j });
          break;
        }
      }
    }
  });
  return ranges;
}

function markUntaught(parts, tokens) {
  const ranges = untaughtRanges(tokens);
  if (!ranges.length) return parts;
  const covered = (index) => ranges.find((r) => tokens.slice(r.from, r.to + 1).some((t) => t.index === index));
  return parts.map((p) => {
    const r = p && p.role === "identifier" && covered(p.tokens[0]);
    return r ? { ...p, label: "Name", term: `A name inside a ${r.kind}. ISeeCode doesn't teach ${r.kind}s yet, so it doesn't work out what this name refers to` } : p;
  });
}

// Single spaces where the source had whitespace between tokens; the text of
// each token (such as a string) is kept exactly.
function compactText(tokens, source) {
  return tokens.map((t, i) => (i && t.start > tokens[i - 1].end ? " " : "") + t.text).join("");
}

const isKeywordArg = (g) => g.length >= 3 && g[0].type === "identifier" && g[1].type === "operator" && g[1].text === "=";
const isUnpacking = (g) => g[0] && (g[0].text === "*" || g[0].text === "**");

// What a call does with its arguments, following the Python reference's
// binding rules: positional arguments fill the first slots, keyword
// arguments fill the slot with their name, defaults fill what is left.
// Problems are reported only when the def is certain (see calledFunction)
// and the call has no *args/**kwargs unpacking.
function callCheck(nameToken, groups, ctx) {
  const item = itemAt(ctx, nameToken.start);
  const called = item ? calledFunction(ctx, nameToken.text, item, nameToken.start) : { fn: null, certain: false };
  const { fn, certain } = called;
  const positional = groups.filter((g) => !isKeywordArg(g));
  const keywords = groups.filter(isKeywordArg);
  const pairs = [];
  if (fn && certain) positional.forEach((g, i) => fn.params[i] && pairs.push({ group: g, param: fn.params[i].name }));
  if (fn && certain) keywords.forEach((g) => fn.params.some((p) => p.name === g[0].text) && pairs.push({ group: g.slice(2), param: g[0].text, keyword: true }));
  let problem = null;
  if (fn && certain && !groups.some(isUnpacking) && positional.every((g) => groups.indexOf(g) < (keywords[0] ? groups.indexOf(keywords[0]) : Infinity))) {
    const filled = new Set();
    if (positional.length > fn.params.length) problem = { kind: "too-many", given: positional.length };
    positional.slice(0, fn.params.length).forEach((g, i) => filled.add(fn.params[i].name));
    for (const g of keywords) {
      const nameText = g[0].text;
      if (!fn.params.some((p) => p.name === nameText)) problem = problem || { kind: "unknown-keyword", name: nameText };
      else if (filled.has(nameText)) problem = problem || { kind: "twice", name: nameText };
      filled.add(nameText);
    }
    const missing = fn.params.filter((p) => !p.hasDefault && !filled.has(p.name)).map((p) => p.name);
    if (!problem && missing.length) problem = { kind: "missing", names: missing };
  }
  return { fn, certain, pairs, problem };
}

// Every call in an expression: "Arguments" parentheses, single-token
// arguments labelled "Argument", keyword arguments named as such. The = in
// a keyword argument is not an assignment.
function labelCalls(parts, tokens, ctx) {
  const byToken = new Map();
  parts.forEach((p, i) => { if (p) byToken.set(p.tokens[0], i); });
  const relabel = (token, changes) => {
    const at = byToken.get(token.index);
    if (at !== undefined) parts[at] = { ...parts[at], ...changes(parts[at]) };
  };
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    const name = tokens[i];
    const open = tokens[i + 1];
    if (name.type !== "identifier" || open.type !== "punctuation" || open.text !== "(") continue;
    let end = tokens.length;
    for (let j = i + 1, depth = 0; j < tokens.length; j += 1) {
      if (tokens[j].type !== "punctuation") continue;
      if ("([{".includes(tokens[j].text)) depth += 1;
      else if (")]}".includes(tokens[j].text) && --depth === 0) { end = j; break; }
    }
    const groups = splitTopLevel(tokens.slice(i + 2, end));
    const isMethod = i > 0 && tokens[i - 1].text === ".";
    const check = isMethod ? { pairs: [] } : callCheck(name, groups, ctx);
    const paramFor = (g) => check.pairs.find((p) => p.group[0] === g[0])?.param;
    const holding = groups.length ? `the ${groups.length === 1 ? "argument" : `${groups.length} arguments`}` : "no arguments";
    relabel(open, () => ({ label: "Arguments", term: `Parentheses holding ${holding} of the call to ${name.text}` }));
    let position = 0;
    for (const g of groups) {
      if (isKeywordArg(g)) {
        relabel(g[0], () => ({ label: "Keyword argument", term: `Keyword argument ${g[0].text}: gives a value to the parameter named ${g[0].text}` }));
        relabel(g[1], () => ({ label: "Keyword =", term: "In a call, = connects a keyword argument to its parameter. It does not assign a variable" }));
        const value = g.slice(2);
        if (value.length === 1) relabel(value[0], (p) => ({ label: "Argument", term: `Argument for the parameter ${g[0].text} of ${name.text}. ${p.term}` }));
        continue;
      }
      position += 1;
      if (g.length !== 1) continue;
      const param = paramFor(g);
      const n = position;
      relabel(g[0], (p) => ({ label: "Argument", term: `Argument ${n} of the call to ${name.text}${param ? `, given to the parameter ${param}` : ""}. ${p.term}` }));
    }
  }
  return parts;
}

function shorten(text, max = 32) {
  // A backslash at the end of a line joins it to the next; it isn't part of
  // the expression.
  const oneLine = text.replace(/\\\n/g, " ").replace(/\s+/g, " ");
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
  const untaught = untaughtRanges(tokens).find((r) => r.from === 0);
  if (untaught) return say`the result of a ${untaught.kind} (${untaught.kind}s aren't taught in ISeeCode yet)`;
  if (first.text === "[" && last.text === "]" && first.type === "punctuation") {
    const items = splitTopLevel(tokens.slice(1, -1));
    return items.length ? say`a list of ${items.length} ${items.length === 1 ? "item" : "items"} ${refTokens(tokens, "literal", ctx.source)}` : say`an empty list ${code("[]", "delimiter", first.index)}`;
  }
  if (first.text === "{" && last.text === "}" && tokens.length === 2) return say`an empty dictionary ${code("{}", "delimiter", first.index)}`;
  if (first.text === "{" && last.text === "}" && first.type === "punctuation") {
    const shortDict = shorten(textOf(tokens, ctx.source));
    return say`a dictionary${shortDict ? say` ${code(shortDict, "literal", first.index)}` : ""} (dictionaries aren't taught in ISeeCode yet)`;
  }
  const short = shorten(textOf(tokens, ctx.source));
  return short ? say`the result of ${code(short, null, tokens[0].index)}` : say`the result of the expression on the right`;
}

function depthZeroTokens(tokens) {
  let depth = 0;
  const top = [];
  for (const t of tokens) {
    if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
    else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
    else if (depth === 0) top.push(t);
  }
  return top;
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

// A header with no indented block: still being typed at the end of the code,
// but an IndentationError when another line follows.
function bodyMissing(item, ctx) {
  if (!item.problems.some((p) => p.kind === "missingBody")) return null;
  const next = ctx.items.slice(ctx.items.indexOf(item) + 1).find((other) => other.kind !== "comment");
  return next ? { next } : { atEnd: true };
}

function bodyMissingResult(item, ctx, parts, quickText, wholeText, missing) {
  if (missing.atEnd) return { state: "incomplete", parts, quick: say`${quickText} Next, write the indented block that belongs to it.`, whole: wholeText, details: [blockDetail(item, ctx)], missing: "body" };
  return {
    state: "malformed",
    parts,
    quick: say`A line ending with ${code(":", "delimiter")} needs an indented block after it, but line ${missing.next.startLine} isn't indented. Python reports an error here (IndentationError: expected an indented block).`,
    whole: wholeText,
    details: [say`Indent the lines that belong to it (usually 4 spaces), or write ${code("pass", "keyword")} as a placeholder.`],
  };
}

// The previous line at the same indentation (skipping deeper lines and
// comments), or null when the block ends first.
function previousSibling(item, ctx) {
  for (let i = ctx.items.indexOf(item) - 1; i >= 0; i -= 1) {
    const other = ctx.items[i];
    if (other.kind === "comment" || other.depth > item.depth) continue;
    return other.depth === item.depth ? other : null;
  }
  return null;
}

// "An if", "A while"
function articled(word) {
  return /^[aeiou]/i.test(word) ? "An" : "A";
}

// What makes this condition true or false: the operator actually used, or
// Python's truth rules for a plain value.
const PY_COMPARISONS = new Set(["==", "!=", "<", ">", "<=", ">="]);
function conditionDetails(condition, ctx) {
  const top = depthZeroTokens(condition);
  const details = [];
  const comparison = top.find((t) => t.type === "operator" && PY_COMPARISONS.has(t.text));
  if (comparison) details.push(say`${code(comparison.text, "operator", comparison.index)} compares two values and gives ${code("True", "literal")} or ${code("False", "literal")}.`);
  const words = top.filter((t) => t.type === "keyword" && ["and", "or", "not"].includes(t.text)).map((t) => t.text);
  if (words.includes("and")) details.push(say`${code("and", "keyword")} is true only when both sides are true.`);
  if (words.includes("or")) details.push(say`${code("or", "keyword")} is true when at least one side is true.`);
  if (words.includes("not")) details.push(say`${code("not", "keyword")} turns true into false and false into true.`);
  if (!comparison && !words.length && !(condition.length === 1 && ["True", "False"].includes(condition[0].text))) {
    details.push(say`Python treats the value as true or false: ${code("0", "literal")}, empty text ${code('""', "literal")}, an empty list ${code("[]", "delimiter")} and ${code("None", "literal")} count as false, and most other values count as true.`);
  }
  return details;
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
        details: (() => {
          const asAt = names.findIndex((t) => t.text === "as");
          const alias = asAt >= 0 ? names[asAt + 1] : null;
          return alias && alias.type === "identifier"
            ? [say`${code("as", "keyword")} gives the module the shorter name ${ref(alias, "identifier")}: after this line write ${code(`${alias.text}.`, "identifier")}…, not ${code(`${moduleName.text}.`, "identifier")}…, because only ${ref(alias, "identifier")} is defined.`]
            : [say`After this line, use the module's names with a dot, for example ${code(`${moduleName.text}.`, "identifier")}…`];
        })(),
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
    limitations: ["Unpacking into several names and type annotations are explained briefly."],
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
    const targets = [name];
    while (c.is(",")) {
      c.next();
      const another = c.acceptType("identifier");
      if (!another) return null;
      targets.push(another);
      multi = true;
    }
    if (!c.is("=")) return null;
    const eq = c.next();
    const value = c.rest();

    const earlier = earlierBinding(name, item, ctx);
    const resolution = resolveName(ctx, name.text, item, item.start);
    const globalShadowed = !earlier && resolution.status === "unbound-local" ? resolveGlobal(name.text, ctx) : null;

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
      const message = unclosed(item).message;
      return { state: "incomplete", parts, quick: say`Still being written: ${message.charAt(0).toLowerCase()}${message.slice(1)}`, whole: say`An unfinished assignment.`, details: [] };
    }
    if (multi) {
      const values = splitTopLevel(value);
      if (values.length === targets.length) {
        return {
          state: "recognized",
          parts,
          quick: say`Assigns several names at once: ${list(targets.map((t, i) => say`${ref(t, "identifier")} refers to ${valuePhrase(values[i], ctx)}`))}.`,
          whole: say`A multiple assignment (${term("unpacking")}): the values on the right are matched to the names on the left by position.`,
          details: [say`The whole right side is worked out first, so ${code("a, b = b, a", "identifier")} swaps two values.`],
          coverageNote: true,
        };
      }
      return { state: "recognized", parts, quick: say`Assigns several names at once (${list(targets.map((t) => ref(t, "identifier")))}) from the value on the right, which must hold exactly ${targets.length} items.`, whole: say`A multiple assignment (${term("unpacking")}).`, details: [], coverageNote: true };
    }
    // Chained assignment: a = b = 0 binds every name to the same value.
    const lastEq = value.map((t) => (t.type === "operator" ? t.text : "")).lastIndexOf("=");
    if (lastEq > 0 && value.slice(0, lastEq).every((u) => u.type === "identifier" || (u.type === "operator" && u.text === "="))) {
      const chained = [name, ...value.slice(0, lastEq).filter((t) => t.type === "identifier")];
      const final = value.slice(lastEq + 1);
      if (chained.length >= 2 && final.length) {
        return {
          state: "recognized",
          parts,
          quick: say`Makes ${list(chained.map((t) => ref(t, "identifier")))} ${chained.length === 2 ? "both" : "all"} refer to ${valuePhrase(final, ctx)}.`,
          whole: say`A ${term("chained assignment")}: every name on the left of an ${code("=", "operator")} is bound to the value at the end.`,
          details: [say`In Python ${code(`${chained[chained.length - 1].text} = ${shorten(textOf(final, ctx.source), 16) || "…"}`, "identifier")} isn't an expression with a value; the whole line is one statement that binds each name to the same value, from left to right.`],
        };
      }
    }
    // true, false, none, null: almost always a mistyped True, False or None.
    const lowercase = { true: "True", false: "False", none: "None", null: "None" };
    if (value.length === 1 && value[0].type === "identifier" && lowercase[value[0].text] && resolveName(ctx, value[0].text, item, value[0].start).status === "unknown") {
      return {
        state: "malformed",
        parts,
        quick: say`In Python, ${ref(value[0], "identifier")} would be a variable name, and no variable with that name is assigned here. The value is written ${code(lowercase[value[0].text], "literal")}, with a capital ${lowercase[value[0].text][0]}. As written, Python reports an error (NameError).`,
        whole: say`An assignment whose value is an undefined name.`,
        details: [],
      };
    }

    // Reading this same name on the right before it has a value in this
    // function (count = count + 1 inside a def without "global count").
    const readsUnbound = value.find((t) => t.type === "identifier" && t.text === name.text && resolveName(ctx, t.text, item, t.start).status === "unbound-local");
    if (readsUnbound) {
      return {
        state: "malformed",
        parts,
        quick: say`${ref(name, "identifier")} is assigned in this function, so Python treats it as a local name here. The right side reads it before it has a value, which is an error (${term("UnboundLocalError")}).`,
        whole: say`An assignment that reads a local name before it is assigned.`,
        details: [
          globalShadowed
            ? say`There is a global ${code(name.text, "identifier")} (line ${globalShadowed.line}), but assigning to a name inside a function makes a separate local name. To change the global one, start the function with ${code(`global ${name.text}`, "keyword")}.`
            : say`Give ${ref(name, "identifier")} a value earlier in the function, or pass it in as a parameter.`,
        ],
      };
    }

    const inputShape = inputCallShape(value);
    let quick;
    if (inputShape) {
      const prompt = inputShape.prompt.length === 1 && inputShape.prompt[0].type === "string" ? inputShape.prompt[0] : null;
      const show = prompt ? say`shows ${ref(prompt, "literal")}, reads` : say`reads`;
      quick = inputShape.conversion
        ? say`When the program runs, ${show} a line the user types, converts it to ${inputShape.conversion === "int" ? "a whole number (int)" : "a decimal number (float)"} and stores it in ${ref(name, "identifier")}.`
        : say`When the program runs, ${show} a line the user types and stores it as text (a str) in ${ref(name, "identifier")}.`;
    } else if (earlier) {
      quick = say`Changes ${ref(name, "identifier")} so it now refers to ${valuePhrase(value, ctx)}.`;
    } else {
      quick = say`Creates a variable called ${ref(name, "identifier")} and gives it ${valuePhrase(value, ctx)}.`;
    }

    const details = [];
    if (earlier) {
      details.push(earlier.kind === "parameter"
        ? say`${ref(name, "identifier")} is a parameter of this function (line ${earlier.line}). This line ${term("rebinds")} it to a new value inside the function.`
        : say`${ref(name, "identifier")} was first assigned on line ${earlier.line}. This line ${term("rebinds")} the name: it now refers to the new value, and the old value is no longer reachable through it.`);
    } else {
      details.push(say`Python has no separate declaration step: the first assignment to a name creates the variable. There is no type keyword; the value itself has a type.`);
      if (resolution.fn) details.push(globalShadowed
        ? say`${ref(name, "identifier")} is local to the function ${code(resolution.fn.name, "identifier")}. The global ${code(name.text, "identifier")} on line ${globalShadowed.line} is a different name and is not changed (unless the function says ${code(`global ${name.text}`, "keyword")}).`
        : say`${ref(name, "identifier")} is local to the function ${code(resolution.fn.name, "identifier")}: it exists only while the function runs.`);
    }
    if (inputShape) {
      details.push(say`${code("input()", "identifier")} returns the typed line as text (a str), without the final newline.${inputShape.conversion ? "" : say` To do arithmetic with it, convert it first, for example ${code("int(input())", "identifier")}.`}`);
      if (inputShape.conversion) details.push(say`If the line isn't a valid ${inputShape.conversion === "int" ? "whole number" : "number"} (for example ${code('"twelve"', "literal")}), ${code(`${inputShape.conversion}()`, "identifier")} raises ${code("ValueError", "type")}. If there is no line left to read at all, ${code("input()", "identifier")} raises ${code("EOFError", "type")}.`);
      else details.push(say`If there is no line left to read, ${code("input()", "identifier")} raises ${code("EOFError", "type")}.`);
      details.push(say`Explain reads the code without running it, so nothing is read here. To try it with Run, type the line into Program input first: Run gives the program that text as its input, and there is no typing while it runs.`);
    }
    {
      // "5" + 1: Python never joins text and a number with +.
      const top = depthZeroTokens(value);
      const mixed = top.find((t, i) => t.type === "operator" && t.text === "+" && i > 0 && top[i + 1] && ((top[i - 1].type === "string" && top[i + 1].type === "number") || (top[i - 1].type === "number" && top[i + 1].type === "string")));
      if (mixed) details.push(say`Python can't use ${code("+", "operator")} on text and a number together, so this line stops with an error (${term("TypeError")}) when it runs. Turn the number into text with ${code("str(…)", "identifier")}, or the text into a number with ${code("int(…)", "identifier")}, depending on what you want.`);
    }
    if (depthZeroTokens(value).some((t) => t.type === "operator" && t.text === "/")) details.push(say`In Python ${code("/", "operator")} always gives a decimal (a float), even for whole numbers: ${code("7 / 2", "literal")} is ${code("3.5", "literal")}. Use ${code("//", "operator")} to divide and drop the fraction.`);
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
  lessonRefs: ["variables", "assignment", "code-structure"],
  verification: [
    { source: "age = 45", expect: { state: "recognized", quick: "Creates a variable called age and gives it 45.", labels: { age: "Name", "=": "Assignment", 45: "Literal" } } },
    { source: "age = 45\nage = 46", item: 1, expect: { state: "recognized", quick: "Changes age so it now refers to 46." } },
    { source: "names = []", expect: { state: "recognized", quick: "Creates a variable called names and gives it an empty list []." } },
    { source: "name = input(\"Name? \")", expect: { state: "recognized", quick: "When the program runs, shows \"Name? \", reads a line the user types and stores it as text (a str) in name." } },
    { source: "age = int(input())", expect: { state: "recognized", quick: "When the program runs, reads a line the user types, converts it to a whole number (int) and stores it in age." } },
    { source: "age =", expect: { state: "incomplete" } },
  ],
};

const augmented = {
  id: "python.augmented-assignment",
  conceptId: "variables.assignment",
  title: "Augmented assignment",
  kinds: ["statement"],
  coverage: { supported: ["score += 1", "total -= cost", "x *= 2", "x **= 2"], limitations: [] },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    const c = new Cursor(tokens);
    const name = c.acceptType("identifier");
    const op = c.peek();
    // count++ or count--: C-style, not Python.
    const rest = tokens.slice(1).map((t) => t.text).join("");
    if (name && (rest === "++" || rest === "--")) {
      return {
        state: "malformed",
        parts: [part(name, { role: "identifier", label: "Name", term: `The variable ${name.text}` })],
        quick: say`Python has no ${code(rest, "operator")} operator, so this line is a syntax error. Write ${code(`${name.text} ${rest[0]}= 1`, "identifier")} to ${rest === "++" ? "add 1 to" : "subtract 1 from"} ${ref(name, "identifier")}.`,
        whole: say`A C-style ${rest === "++" ? "increment" : "decrement"}, which Python doesn't have.`,
        details: [],
      };
    }
    if (!name || !op || op.type !== "operator" || !OPERATORS[op.text] || !op.text.endsWith("=") || ["==", "!=", "<=", ">=", "="].includes(op.text)) return null;
    c.next();
    const value = c.rest();
    const earlier = earlierBinding(name, item, ctx);
    const resolution = resolveName(ctx, name.text, item, item.start);
    const parts = [
      part(name, { role: "identifier", label: "Name", term: earlier ? `The variable ${name.text}, first assigned on line ${earlier.line}` : `The variable ${name.text}` }),
      part(op, { role: "operator", label: OPERATORS[op.text][0], term: OPERATORS[op.text][1] }),
      ...exprParts(value, ctx),
      semi && semicolonPart(semi),
    ];
    if (!value.length) return { state: "incomplete", parts, quick: say`Write the value after ${code(op.text, "operator")}.`, whole: say`An unfinished augmented assignment.`, details: [] };
    // The whole right side is worked out first: x *= y + 1 is x = x * (y + 1).
    const rhs = shorten(compactText(value, ctx.source), 24);
    const grouped = rhs && value.length > 1 ? `(${rhs})` : rhs;
    const whole = rhs
      ? say`An ${term("augmented assignment")}: ${code(`${name.text} ${op.text} ${rhs}`, "identifier")} works like ${code(`${name.text} = ${name.text} ${op.text.slice(0, -1)} ${grouped}`, "identifier")}.`
      : say`An ${term("augmented assignment")}: it updates ${ref(name, "identifier")} using its current value.`;
    if (resolution.status === "unbound-local") {
      const global = resolveGlobal(name.text, ctx);
      return {
        state: "malformed",
        parts,
        quick: say`${ref(name, "identifier")} is assigned in this function, so Python treats it as a local name here, and ${code(op.text, "operator")} reads it before it has a value. That is an error (${term("UnboundLocalError")}).`,
        whole,
        details: [
          global
            ? say`To update the global ${code(name.text, "identifier")} (line ${global.line}), start the function with ${code(`global ${name.text}`, "keyword")}.`
            : say`Give ${ref(name, "identifier")} a starting value earlier in the function.`,
        ],
      };
    }
    const v = valuePhrase(value, ctx);
    const target = ref(name, "identifier");
    const verbs = {
      "+=": value.length === 1 && value[0].type === "string" ? say`Adds the text ${v} to the end of ${target}.` : say`Adds ${v} to ${target}.`,
      "-=": say`Subtracts ${v} from ${target}.`,
      "*=": say`Multiplies ${target} by ${v}.`,
      "/=": say`Divides ${target} by ${v}; the result is a decimal (a float).`,
      "//=": say`Divides ${target} by ${v} and drops the fraction (floor division).`,
      "%=": say`Replaces ${target} with the remainder after dividing it by ${v}.`,
      "**=": say`Raises ${target} to the power ${v}.`,
    };
    const quick = verbs[op.text] || say`Updates ${target} using ${code(op.text, "operator")} with ${v}.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole,
      details: earlier || resolution.status === "local" || resolution.declaredGlobal ? [] : [say`ISeeCode can't see ${ref(name, "identifier")} being assigned before this line. If it has no value when this runs, Python reports an error.`],
    };
  },
  theory: [say`Python has no ${code("++", "operator")} operator. Use ${code("count += 1", "identifier")}.`],
  example: { code: "score = 0\nscore += 5", note: "score now refers to 5." },
  commonMistakes: [{ mistake: say`Writing ${code("score++", "identifier")}.`, hint: say`Python does not have ++. Write ${code("score += 1", "identifier")}.` }],
  lessonRefs: ["assignment"],
  verification: [{ source: "score = 0\nscore += 5", item: 1, expect: { state: "recognized", quick: "Adds 5 to score." } }],
};

// A name read here that has no value at this point: assigned only inside a
// function (a local name elsewhere), assigned later, or not assigned at all.
function nameNotAvailable(token, item, ctx) {
  const r = resolveName(ctx, token.text, item, token.start);
  if (r.status === "later") return [say`${ref(token, "identifier")} is first assigned later, on line ${r.binding.line}. When this line runs, it has no value yet, so Python reports an error (NameError).`];
  if (r.status !== "unknown") return [];
  const m = scopeModel(ctx);
  const elsewhere = m.bindings.find((b) => b.name === token.text && b.scope !== "module" && b.kind !== "parameter");
  const fn = elsewhere ? m.functions.get(elsewhere.scope) : null;
  if (elsewhere && fn && m.scopeOf(item) === "module") return [say`The ${ref(token, "identifier")} on line ${elsewhere.line} is local to the function ${code(fn.name, "identifier")}, so it doesn't exist here. Python reports an error (NameError) unless ${ref(token, "identifier")} is also assigned outside the function.`];
  return [say`ISeeCode can't see ${ref(token, "identifier")} being assigned before this line. If it has no value when this runs, Python reports an error (NameError).`];
}

function argumentPhrases(args, ctx) {
  return args.map((group) => {
    if (group.length === 1 && group[0].type === "string") {
      return /^[fF]|^[rR][fF]/.test(group[0].text) ? say`a formatted text ${ref(group[0], "literal")}` : ref(group[0], "literal");
    }
    // A number is described, not quoted as printed text (print(2.50) shows 2.5).
    if (group.length === 1 && group[0].type === "number") return say`the number ${ref(group[0], "literal")}`;
    if (group.length === 1 && ["None", "True", "False"].includes(group[0].text)) return say`the value ${ref(group[0], "literal")}`;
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
      ...exprParts(inner.filter((t) => !keywordArgs.some((g) => g[0] === t || g[1] === t)), ctx).map((p) => {
        const index = positional.findIndex((g) => g.length === 1 && g[0].index === p.tokens[0]);
        return index >= 0 ? { ...p, label: "Argument", term: `Argument ${index + 1} of print. ${p.term}` } : p;
      }),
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
    // sep= replaces the space between values.
    const sepArg = keywordArgs.find((g) => g[0].text === "sep");
    const sepValue = sepArg && sepArg.length === 3 && sepArg[2].type === "string" ? sepArg[2] : null;
    const separated = !sepArg ? " separated by spaces" : sepValue ? say` separated by ${ref(sepValue, "literal")}` : " separated by the sep value";
    if (!phrases.length) quick = quick;
    else if (phrases.length <= 3) quick = say`Prints ${list(phrases)}${phrases.length > 1 ? separated : ""}${lineEnd}.`;
    else quick = say`Prints ${phrases.length} values${separated}${lineEnd}.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`A ${term("function call")} statement: ${code("print", "identifier")} is a built-in function, not a keyword.`,
      details: [
        say`Each ${term("argument")} is converted to text. Several arguments are printed with a space between them.`,
        ...positional.flatMap((g) => (g.length === 1 && g[0].type === "identifier" ? nameNotAvailable(g[0], item, ctx) : [])),
        say`Explain reads this line without running it, so it doesn't show the printed values; Run shows what the program actually prints.`,
      ],
    };
  },
  theory: [
    say`${code("print", "identifier")} is a built-in ${term("function")}. The values inside the parentheses are its ${term("arguments")}.`,
    say`Text in quotes is printed without the quotes. A name prints the value it refers to.`,
  ],
  example: { code: "age = 45\nprint(\"Age:\", age)", note: "When the program runs, this prints Age: 45." },
  commonMistakes: [
    { mistake: say`${code('print "Hi"', "identifier")} without parentheses.`, hint: say`That is Python 2 syntax. Write ${code('print("Hi")', "identifier")}.` },
    { mistake: say`Putting a name in quotes: ${code('print("age")', "identifier")}.`, hint: say`That prints the word age, not its value.` },
  ],
  lessonRefs: ["parts-of-code"],
  verification: [
    { source: "print(\"Hello\")", expect: { state: "recognized", quick: "Prints \"Hello\", then starts a new line.", labels: { print: "Built-in function" } } },
    { source: "age = 1\nprint(\"Age:\", age)", item: 1, expect: { state: "recognized", quick: "Prints \"Age:\" and the value of age separated by spaces, then starts a new line." } },
    { source: "print(\"Hi\"", expect: { state: "incomplete" } },
    { source: "print(1, end=\" \")", expect: { state: "recognized", quick: "Prints the number 1, followed by \" \" instead of a new line." } },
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
      // Python's grammar allows an expression (or :=) here, never a plain =.
      const topLevel = condition.filter((t, i) => {
        let depth = 0;
        for (const u of condition.slice(0, i)) {
          if (u.type === "punctuation" && "([{".includes(u.text)) depth += 1;
          else if (u.type === "punctuation" && ")]}".includes(u.text)) depth -= 1;
        }
        return depth === 0;
      });
      const plainEquals = topLevel.find((t) => t.type === "operator" && t.text === "=");
      if (plainEquals) {
        return {
          state: "malformed",
          parts,
          quick: say`In Python, ${code("=", "operator")} can't be used in a condition: this line is a syntax error. To compare, write ${code("==", "operator")}.`,
          whole: say`${articled(keyword)} ${code(keyword, "keyword")} line whose condition contains ${code("=", "operator")}.`,
          details: [say`${code("=", "operator")} assigns and ${code("==", "operator")} compares. Python doesn't allow a plain assignment where a condition is expected.`],
        };
      }
      if (condition.some((t) => t.text === ":=")) {
        return {
          state: "unsupported",
          parts,
          quick: say`This condition uses ${code(":=", "operator")} (an assignment expression), which ISeeCode doesn't teach yet. That doesn't mean the code is wrong.`,
          whole: say`${articled(keyword)} ${code(keyword, "keyword")} line with an assignment expression.`,
          details: [],
        };
      }
      if (!colon) {
        return { state: "incomplete", parts, quick: say`End the ${code(keyword, "keyword")} line with a colon ${code(":", "delimiter")}; then indent the lines that belong to it.`, whole: say`A block header needs a colon.`, details: [], missing: "colon" };
      }
      // else and elif belong to the if (or, for else, a loop) just above them
      // at the same indentation.
      if (keyword === "else" || keyword === "elif") {
        const sibling = previousSibling(item, ctx);
        const head = sibling ? ctx.sig(sibling)[0]?.text : null;
        const allowed = keyword === "elif" ? ["if", "elif"] : ["if", "elif", "for", "while", "try", "except"];
        if (!allowed.includes(head)) {
          return {
            state: "malformed",
            parts,
            quick: say`This ${code(keyword, "keyword")} has no ${code("if", "keyword")} above it at the same indentation, so Python reports a syntax error. Line it up under the ${code("if", "keyword")} it belongs to.`,
            whole: whole(),
            details: [],
          };
        }
        if (keyword === "else" && (head === "for" || head === "while")) {
          return {
            state: "recognized",
            parts,
            quick: say`Runs the indented block below once the ${code(head, "keyword")} loop above finishes normally, that is, without stopping at a ${code("break", "keyword")}.`,
            whole: say`An ${term("else")} attached to a loop (not an if).`,
            details: [blockDetail(item, ctx)],
            coverageNote: true,
            block: { title },
          };
        }
        if (keyword === "else" && (head === "try" || head === "except")) return null;
      }
      const conditionNotes = needsCondition ? conditionDetails(condition, ctx) : [];
      if (inlineBody.length) {
        return { state: "recognized", parts, quick: quick(condition, ctx, "the statement after the colon"), whole: whole(), details: conditionNotes, coverageNote: true };
      }
      const missing = bodyMissing(item, ctx);
      if (missing) return bodyMissingResult(item, ctx, parts, quick(condition, ctx), whole(), missing);
      return { state: "recognized", parts, quick: quick(condition, ctx), whole: whole(), details: [...conditionNotes, blockDetail(item, ctx)], block: { title } };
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
  quick: (cond, ctx, what = "the indented block below") => {
    if (cond.length === 1 && (cond[0].text === "True" || cond[0].text === "False")) {
      return cond[0].text === "True"
        ? say`The condition is the value ${ref(cond[0], "literal")}, so ${what} always runs.`
        : say`The condition is the value ${ref(cond[0], "literal")}, so ${what} never runs.`;
    }
    return say`Checks whether ${condSummary(cond, ctx)} is true. If it is, ${what} runs.`;
  },
  whole: () => say`An ${term("if statement")}: a condition, a colon, then an indented ${term("block")}.`,
  theory: [say`Python uses ${term("indentation")} to show which lines belong to the if. There are no braces.`],
  example: { code: "if age >= 18:\n    print(\"Adult\")", note: "The print line belongs to the if because it is indented." },
  mistakes: pyConditionMistakes,
  lessonRefs: ["conditions", "code-structure"],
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
  quick: (cond, ctx, what = "the indented block below") => say`If the earlier conditions were false, checks ${condSummary(cond, ctx)}; when it is true, ${what} runs.`,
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
  quick: (cond, ctx, what = "the indented block below") => say`Runs ${what} when the conditions before it were false.`,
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
  quick: (cond, ctx, what = "the indented block below") =>
    cond.length === 1 && cond[0].text === "True"
      ? say`Repeats ${what} again and again: the condition ${code("True", "literal", cond[0].index)} never becomes false, so only something inside the loop (such as ${code("break", "keyword")} or ${code("return", "keyword")}) can end it.`
      : say`Repeats ${what} while ${condSummary(cond, ctx)} stays true.`,
  whole: () => say`A ${term("while loop")}: the condition is checked before every repetition.`,
  theory: [say`Something in the block should eventually make the condition false; otherwise the loop keeps repeating until something else, such as ${code("break", "keyword")}, ends it.`],
  example: { code: "count = 0\nwhile count < 3:\n    count += 1", note: "The block runs three times." },
  mistakes: [{ mistake: say`Forgetting to update the variable in the condition.`, hint: say`Without ${code("count += 1", "identifier")} the condition stays true, so the loop keeps repeating (an infinite loop).` }],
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
    let rangeArgs = null;
    if (iterable[0].text === "range" && iterable[1]?.text === "(" && iterable[iterable.length - 1].text === ")") {
      rangeArgs = splitTopLevel(iterable.slice(2, -1));
      over = rangeDescription(rangeArgs, ctx);
      if (over) over = say`${over} (from ${refTokens(iterable, "identifier", ctx.source)})`;
    }
    const rangeDetail = rangeArgs
      ? {
          1: say`${code("range(stop)", "identifier")} counts from 0 up to, but not including, stop.`,
          2: say`${code("range(start, stop)", "identifier")} counts from start up to, but not including, stop.`,
          3: say`${code("range(start, stop, step)", "identifier")} counts from start in steps of step, stopping before it reaches stop.`,
        }[rangeArgs.length] || null
      : null;
    const missing = bodyMissing(item, ctx);
    const oneArg = rangeArgs && rangeArgs.length === 1 && !over ? rangeArgs[0] : null;
    const each = iterable.length === 1 && iterable[0].type === "string" ? "character" : "item";
    const quick = over
      ? say`Repeats the indented block below for ${over}, storing it in ${ref(target, "identifier")}.`
      : oneArg
        ? say`Repeats the indented block below for each whole number from 0 up to ${code(`${shorten(textOf(oneArg, ctx.source), 20) || "stop"} - 1`, null, oneArg[0].index)} (from ${refTokens(iterable, "identifier", ctx.source)}), storing it in ${ref(target, "identifier")}.`
        : say`Repeats the indented block below for each ${each} in ${refTokens(iterable, "identifier", ctx.source)}, storing it in ${ref(target, "identifier")}.`;
    if (missing) return { ...bodyMissingResult(item, ctx, parts, quick, say`A ${term("for loop")}.`, missing), block: { title: "for loop" } };
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`A ${term("for loop")}: on each ${term("iteration")}, ${ref(target, "identifier")} refers to the next item.`,
      details: [rangeDetail, blockDetail(item, ctx)].filter(Boolean),
      block: { title: "for loop" },
    };
  },
  theory: [
    say`A Python ${code("for", "keyword")} loop goes through the items of a collection one by one.`,
    say`${code("range(1, 4)", "identifier")} gives 1, 2 and 3: the stop value is not included.`,
  ],
  example: { code: "for i in range(3):\n    print(i)", note: "When the program runs, this prints 0, 1 and 2 on separate lines." },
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
        ...(() => {
          const shape = returnShape(ctx, item);
          return !missingBody && !shape.value && !shape.yields ? [say`It has no ${code("return", "keyword")} with a value, so a call to it gives back ${code("None", "literal")}.`] : [];
        })(),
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
  lessonRefs: ["functions", "program-structure"],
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
    if (!fnName) {
      return {
        state: "malformed",
        parts,
        quick: say`${code("return", "keyword")} can only be used inside a function. Outside one, this line is a syntax error.`,
        whole: say`A ${term("return statement")} outside a function.`,
        details: [say`Indent this line under a ${code("def", "keyword")} line so it belongs to that function's body.`],
      };
    }
    const short = value.length ? shorten(textOf(value, ctx.source)) : null;
    return {
      state: "recognized",
      parts,
      quick: value.length
        ? say`Ends ${fnName ? say`the function ${code(fnName, "identifier")}` : "the function"} and gives back ${short ? code(short, value.length === 1 && value[0].type !== "identifier" ? "literal" : null, value[0].index) : "the value of the expression"} to the caller.`
        : say`Ends the function here; the caller receives ${code("None", "literal")}.`,
      whole: say`A ${term("return statement")}.`,
      details: [],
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
  coverage: {
    supported: ["greet()", "greet(\"Sam\")", "add(2, 3)", "greet(name=\"Sam\")", "names.append(\"Ana\")"],
    limitations: [
      "Method calls are explained briefly.",
      "Arguments are checked against a def only when it is certain: one plain def with that name, no decorator, no *args/**kwargs/annotations, and no * or ** unpacking in the call.",
    ],
  },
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
    const groups = splitTopLevel(args);
    const parts = [...exprParts([...nameTokens, open, ...args, close].filter(Boolean), ctx), semi && semicolonPart(semi)];
    if (!close || unclosed(item)) return { state: "incomplete", parts, quick: say`Still being written: close the call with ${code(")", "delimiter")}.`, whole: say`An unfinished call.`, details: [] };
    const argText = (g) => code(compactText(g, ctx.source), g.length === 1 && g[0].type === "identifier" ? "identifier" : g.length === 1 ? "literal" : null, g[0].index);
    const target = isMethod ? say`${code(callee.text, "identifier", callee.index)} on ${refTokens(nameTokens.slice(0, -2), "identifier", ctx.source)}` : ref(callee, "identifier");
    const whole = say`A ${term("function call")} used as a statement: Python runs the function's body, then continues with the next line.`;
    const check = isMethod ? { fn: null, pairs: [] } : callCheck(callee, groups, ctx);
    if (check.problem) {
      const fn = check.fn;
      const p = check.problem;
      const n = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
      const quick = {
        "too-many": say`Calls ${ref(callee, "identifier")} with ${n(p.given, "positional argument")}, but ${code(fn.name, "identifier")} (line ${fn.line}) takes at most ${n(fn.params.length, "parameter")}.`,
        missing: say`Calls ${ref(callee, "identifier")} without a value for ${list(p.names?.map((x) => code(x, "identifier")) || [])}, a parameter of ${code(fn.name, "identifier")} (line ${fn.line}) with no default.`,
        "unknown-keyword": say`Calls ${ref(callee, "identifier")} with the keyword ${code(p.name, "identifier")}, but ${code(fn.name, "identifier")} (line ${fn.line}) has no parameter with that name.`,
        twice: say`Gives the parameter ${code(p.name, "identifier")} a value twice: once by position and once by keyword.`,
      }[p.kind];
      return { state: "malformed", parts, quick, whole, details: [say`When a call doesn't match the parameters this way, Python reports an error (${term("TypeError")}).`] };
    }
    const details = [];
    if (check.fn) {
      details.push(check.pairs.length
        ? say`${ref(callee, "identifier")} is defined on line ${check.fn.line}. Each ${term("argument")} gives a value to a ${term("parameter")}: ${list(check.pairs.map(({ group, param }) => say`${argText(group)} → ${code(param, "identifier")}`))}.`
        : say`${ref(callee, "identifier")} is defined on line ${check.fn.line}.`);
      const usedDefaults = check.certain ? check.fn.params.filter((p) => p.hasDefault && !check.pairs.some((x) => x.param === p.name)) : [];
      if (usedDefaults.length) details.push(say`${list(usedDefaults.map((p) => code(p.name, "identifier")))} ${usedDefaults.length === 1 ? "uses its" : "use their"} ${term("default value")}.`);
      if (!check.certain) details.push(say`This def uses forms ISeeCode doesn't check (such as *args, annotations or a decorator), so the arguments aren't checked against it.`);
    } else if (BUILTINS[callee.text] && !isMethod) {
      details.push(say`${code(callee.text, "identifier")}: ${BUILTINS[callee.text]}.`);
      if (callee.text === "input") details.push(say`The line it reads isn't stored anywhere, so it is lost. To keep it, assign it: ${code("name = input()", "identifier")}.`);
    } else if (isMethod) {
      details.push(say`A ${term("method")} is a function that belongs to an object.`);
    } else {
      details.push(say`ISeeCode can't see a def for ${ref(callee, "identifier")} in this code.`);
    }
    const describedArgs = groups.map((g) => (isKeywordArg(g) ? say`${code(g[0].text, "identifier", g[0].index)}=${argText(g.slice(2))}` : argText(g)));
    return {
      state: "recognized",
      parts,
      quick: groups.length ? say`Calls ${target}, passing ${list(describedArgs)}.` : say`Calls ${target}.`,
      whole,
      details,
    };
  },
  theory: [
    say`Calling a function runs its body. The values in parentheses are ${term("arguments")}; the names in the def are its ${term("parameters")}.`,
    say`Positional arguments fill the parameters in order. A ${term("keyword argument")} such as ${code("greet(name=\"Sam\")", "identifier")} fills the parameter with that name.`,
  ],
  example: { code: "def greet(name):\n    print(\"Hi\", name)\n\ngreet(\"Sam\")", note: "\"Sam\" is the argument; name is the parameter." },
  commonMistakes: [
    { mistake: say`Forgetting the parentheses: ${code("greet", "identifier")}.`, hint: say`Without ${code("()", "delimiter")} the function is not called.` },
    { mistake: say`Passing too few or too many arguments.`, hint: say`Give a value for every parameter that has no default.` },
  ],
  lessonRefs: ["functions"],
  verification: [
    { source: "def greet(name):\n    pass\ngreet(\"Sam\")", item: 2, expect: { state: "recognized", quick: "Calls greet, passing \"Sam\".", labels: { greet: "Function name", "\"Sam\"": "Argument" } } },
    { source: "def add(a, b):\n    return a + b\nadd(1)", item: 2, expect: { state: "malformed", quick: "Calls add without a value for b, a parameter of add (line 1) with no default." } },
    { source: "def greet(name, greeting=\"Hi\"):\n    pass\ngreet(name=\"Ann\")", item: 2, expect: { state: "recognized", quick: "Calls greet, passing name=\"Ann\"." } },
  ],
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
    const kwParts = [part(kw, { role: "keyword", label: "Keyword", term: `Keyword ${kw.text}` }), semi && semicolonPart(semi)];
    if (kw.text !== "pass" && !scopeModel(ctx).loopsOf(item).length) {
      return {
        state: "malformed",
        parts: kwParts,
        quick: say`${code(kw.text, "keyword")} can only be used inside a ${code("for", "keyword")} or ${code("while", "keyword")} loop. Here it isn't inside one, so Python reports a syntax error.`,
        whole: say`${code(kw.text, "keyword")} outside a loop.`,
        details: scopeModel(ctx).scopeOf(item) === "module" ? [] : [say`A loop around the function's ${code("def", "keyword")} doesn't count: the ${code(kw.text, "keyword")} must be inside a loop in the same function.`],
      };
    }
    return {
      state: "recognized",
      parts: kwParts,
      quick: meaning,
      whole: say`A simple statement made of one keyword.`,
      details: [],
    };
  },
  theory: [
    say`${code("break", "keyword")} and ${code("continue", "keyword")} only work inside a loop.`,
    say`${code("pass", "keyword")} does nothing: it fills a place where Python needs a statement, such as the body of a function you haven't written yet.`,
  ],
  example: { code: "for i in range(10):\n    if i == 3:\n        break", note: "The loop stops when i is 3." },
  commonMistakes: [],
  lessonRefs: ["loops"],
  verification: [{ source: "pass", expect: { state: "recognized", quick: "Does nothing. It holds a place where Python needs at least one statement." } }],
};

const globalStatement = {
  id: "python.global",
  conceptId: "functions",
  title: "global and nonlocal",
  kinds: ["statement"],
  coverage: { supported: ["global count", "nonlocal total"], limitations: [] },
  match(item, ctx) {
    const { tokens, semi } = withoutSemicolon(ctx.sig(item));
    const kw = tokens[0];
    if (!kw || !["global", "nonlocal"].includes(kw.text)) return null;
    const names = tokens.slice(1).filter((t) => t.type === "identifier");
    const parts = [
      part(kw, { role: "keyword", label: "Keyword", term: kw.text === "global" ? "Keyword global: the listed names refer to module-level variables" : "Keyword nonlocal: the listed names refer to variables of the enclosing function" }),
      ...names.map((n) => part(n, { role: "identifier", label: "Name", term: `The name ${n.text}` })),
      ...tokens.filter((t) => t.text === ",").map((t) => part(t, { role: "delimiter", label: "Separator", term: "Comma separating names" })),
      semi && semicolonPart(semi),
    ];
    if (!names.length) return { state: "incomplete", parts, quick: say`Name the variable after ${code(kw.text, "keyword")}.`, whole: say`An unfinished ${kw.text} statement.`, details: [] };
    const resolved = resolveName(ctx, names[0].text, item, item.start);
    const inFunction = Boolean(resolved.fn);
    if (kw.text === "nonlocal" && (!inFunction || names.some((n) => resolveName(ctx, n.text, item, item.start).status !== "enclosing"))) {
      return {
        state: "malformed",
        parts,
        quick: inFunction
          ? say`${code("nonlocal", "keyword")} needs a variable of an enclosing function with that name, and ISeeCode can't find one. Python reports this as a syntax error.`
          : say`${code("nonlocal", "keyword")} can only be used inside a nested function. Here it is a syntax error.`,
        whole: say`A ${code("nonlocal", "keyword")} statement.`,
        details: [],
      };
    }
    if (!inFunction) {
      return {
        state: "recognized",
        parts,
        quick: say`At module level, ${code("global", "keyword")} changes nothing: the names here are already global. It belongs at the start of a function body.`,
        whole: say`A ${code("global", "keyword")} statement.`,
        details: [],
      };
    }
    return {
      state: "recognized",
      parts,
      quick: kw.text === "global"
        ? say`In this function, ${list(names.map((n) => ref(n, "identifier")))} ${names.length === 1 ? "means" : "mean"} the module-level (global) ${names.length === 1 ? "variable" : "variables"}, so assigning ${names.length === 1 ? "it" : "them"} here changes the global value.`
        : say`In this function, ${list(names.map((n) => ref(n, "identifier")))} ${names.length === 1 ? "means" : "mean"} the variable of the enclosing function, so assigning here changes that variable.`,
      whole: say`A ${code(kw.text, "keyword")} statement.`,
      details: [],
    };
  },
  theory: [say`Assigning to a name inside a function normally creates a local name. ${code("global", "keyword")} lets the function change a module-level variable instead.`],
  example: { code: "count = 0\n\ndef bump():\n    global count\n    count += 1", note: "Without global count, calling bump would stop with UnboundLocalError at count += 1." },
  commonMistakes: [{ mistake: say`Using ${code("global", "keyword")} after the name has been used in the function.`, hint: say`Put it at the start of the function body.` }],
  lessonRefs: ["functions"],
  verification: [{ source: "count = 0\ndef bump():\n    global count\n    count += 1", item: 2, expect: { state: "recognized", quick: "In this function, count means the module-level (global) variable, so assigning it here changes the global value." } }],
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
    globalStatement,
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
