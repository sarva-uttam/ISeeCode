// JavaScript teaching catalogue (modern ECMAScript). Owns JavaScript syntax
// recognition and terminology. JavaScript's let shares a keyword with the
// ISeeCode teaching language, but this catalogue explains JavaScript only.

import { say, code, term, list } from "../shared/text.js";
import {
  Cursor, part, ref, refTokens, splitTopLevel, textOf,
  parseKeywordHeader, closeItemOf, enclosingFunction, newDeclarationAfter,
} from "../shared/match.js";
import { expressionParts } from "../shared/expression.js";
import { resolveName, calledFunction, returnsValue, scopeModel } from "./scope.js";

// Words that can begin a new declaration (besides type keywords).
const JS_DECLARATION_STARTERS = new Set(["let", "const", "var", "function", "class"]);

export const CATALOGUE_VERSION = "javascript-1.1.0";

const OPERATORS = {
  "+": ["Addition", "Adds numbers; if either side is a string, joins them as text"],
  "-": ["Subtraction", "Arithmetic operator: subtracts the right operand from the left"],
  "*": ["Multiplication", "Arithmetic operator: multiplies"],
  "/": ["Division", "Division: 7 / 2 is 3.5 (JavaScript numbers can have decimals)"],
  "%": ["Remainder", "Remainder: 7 % 2 is 1"],
  "**": ["Power", "Exponent: 2 ** 3 is 8"],
  "===": ["Strictly equal", "Strict equality: true when both value and type are the same (recommended)"],
  "!==": ["Strictly not equal", "Strict inequality: true when value or type differ"],
  "==": ["Loosely equal", "Loose equality: may convert types before comparing (\"5\" == 5 is true). === compares without converting, and many style guides prefer it"],
  "!=": ["Loosely not equal", "Loose inequality: may convert types before comparing. !== compares without converting"],
  "<": ["Less than", "Comparison operator: true when the left is smaller"],
  ">": ["Greater than", "Comparison operator: true when the left is larger"],
  "<=": ["At most", "Comparison operator: less than or equal to"],
  ">=": ["At least", "Comparison operator: greater than or equal to"],
  "&&": ["Logical AND", "Logical AND: gives the left value if it is falsy, otherwise the right value. In a condition, that means both sides must be truthy"],
  "||": ["Logical OR", "Logical OR: gives the left value if it is truthy, otherwise the right value (so maybe || \"default\" picks a fallback). In a condition, at least one side must be truthy"],
  "!": ["Logical NOT", "Logical operator: reverses true and false"],
  "??": ["Nullish default", "Uses the right value when the left is null or undefined"],
  "=": ["Assignment", "Assignment operator: stores the right-hand value in the variable on the left"],
  "+=": ["Add and assign", "Adds the right value to the variable (or appends text)"],
  "-=": ["Subtract and assign", "Subtracts the right value from the variable"],
  "*=": ["Multiply and assign", "Multiplies the variable by the right value"],
  "/=": ["Divide and assign", "Divides the variable by the right value"],
  "%=": ["Remainder and assign", "Replaces the variable with the remainder after dividing it by the right value"],
  "**=": ["Power and assign", "Raises the variable to the power of the right value"],
  "++": ["Increment", "Adds 1 to the variable"],
  "--": ["Decrement", "Subtracts 1 from the variable"],
  ".": ["Property access", "Dot: reaches a property or method of an object, as in console.log"],
  "?.": ["Optional chaining", "Reaches a property only if the object is not null or undefined"],
  "=>": ["Arrow", "Arrow: separates an arrow function's parameters from its body"],
  "?": ["Conditional", "Conditional operator: condition ? valueIfTrue : valueIfFalse"],
  ":": ["Conditional / property", "Separates a property name from its value, or the two choices of ?:"],
};

const GLOBALS = {
  console: "console: the object for writing messages to the developer console",
  Math: "Math: the built-in object with maths functions",
  undefined: "undefined: the value of something that has not been given a value",
  prompt: "prompt: a browser function that shows a dialog asking the user to type text. Explain doesn't run code, and Run doesn't provide prompt, so no dialog appears here",
  alert: "alert: a browser function that shows a message box. Run in ISeeCode doesn't provide alert",
  document: "document: in a browser, the web page being shown. Run in ISeeCode has no page, so document isn't available there",
  window: "window: in a browser, the browser window and its page. Run in ISeeCode has no page, so window isn't available there",
  parseInt: "parseInt: converts text to a whole number",
  Number: "Number: converts a value to a number",
  String: "String: converts a value to text",
};

function describe(ctx) {
  return {
    operator(token, info) {
      if (token.text === "-" && info.unary) return { label: "Negative", term: "Unary minus: makes the value negative" };
      const entry = OPERATORS[token.text];
      return entry ? { label: entry[0], term: entry[1] } : { label: "Operator", term: `Operator ${token.text}` };
    },
    keyword(token) {
      if (token.text === "typeof") return { role: "operator", label: "typeof", term: "typeof: gives the type of a value as text" };
      if (token.text === "new") return { label: "Keyword", term: "new: creates an object from a class or constructor" };
      return null;
    },
    literal(token) {
      if (token.type === "number") return { label: "Literal", term: "Number literal (JavaScript uses one number type for whole and decimal values)" };
      if (token.type === "string") {
        return token.text.startsWith("`")
          ? { label: "Template literal", term: "Template literal: text in backticks; ${…} inserts values" }
          : { label: "Literal", term: "String literal: text in quotes" };
      }
      if (token.text === "null") return { label: "Literal", term: "null: deliberately “no value”" };
      return { label: "Literal", term: "Boolean literal (true or false)" };
    },
    name(token, info) {
      if (info.isMemberName) {
        if (token.text === "log" && info.prev && info.ctx.tokens) return { label: "Method", term: "log: the console method that prints its arguments" };
        return { label: info.isCall ? "Method" : "Property", term: `${info.isCall ? "Method" : "Property"} ${token.text} of the object before the dot` };
      }
      const item = itemAt(ctx, token.start);
      const r = resolveName(ctx, token.text, item, token.start);
      if (info.isCall) {
        if (r.status === "function") return { label: "Function name", term: `Calls the function ${token.text} (declared on line ${r.decl.line})` };
        if (r.status === "global" && GLOBALS[token.text]) return { label: "Built-in function", term: GLOBALS[token.text] };
        if (r.status === "variable" || r.status === "parameter") return { label: "Function name", term: `Calls the function held by ${token.text} (line ${r.decl.line})` };
        return { label: "Function name", term: `Calls something named ${token.text}; ISeeCode can't see its declaration` };
      }
      switch (r.status) {
        case "parameter":
          return { label: "Parameter", term: `Uses the parameter ${token.text} of ${r.fn ? `the function ${r.fn.name}` : "this function"} (line ${r.decl.line}): the value given by the caller, or undefined if none was given` };
        case "tdz":
          return { label: "Identifier", term: r.decl.item === item?.id
            ? `${token.text} is still being declared on this line; reading it in its own starting value is an error (ReferenceError)`
            : `${token.text} is declared with ${r.decl.kind} later in this block (line ${r.decl.line}). Using it before that line runs is an error (ReferenceError)` };
        case "function":
          return { label: "Identifier", term: `Names the function ${token.text} (line ${r.decl.line}) without calling it` };
        case "variable":
          return { label: "Identifier", term: `Names the ${r.decl.kind === "const" ? "constant" : "variable"} ${token.text} (declared with ${r.decl.kind} on line ${r.decl.line}); reads its value` };
        case "global":
          return { label: "Built-in", term: GLOBALS[token.text] || `${token.text} is a built-in name` };
        default:
          return { label: "Identifier", term: `Names ${token.text}; ISeeCode can't see where it is declared` };
      }
    },
  };
}

// The item a token belongs to (names are resolved by where they are used).
function itemAt(ctx, offset) {
  let found = null;
  for (const it of ctx.items) if (it.start <= offset && offset <= it.end && (!found || it.depth >= found.depth)) found = it;
  return found;
}

function exprParts(tokens, ctx) {
  return labelCalls(expressionParts(tokens, describe(ctx), ctx), tokens, ctx);
}

function compactText(tokens, source) {
  return tokens.map((t, i) => (i && t.start > tokens[i - 1].end ? " " : "") + t.text).join("");
}

// What a call does with its arguments. JavaScript doesn't reject a call for
// having fewer or more arguments than parameters: a missing one leaves its
// parameter undefined (or uses its default) and extra ones are ignored by
// the parameters. Pairing is shown only when the declaration is certain.
function callInfo(nameToken, groups, ctx) {
  const item = itemAt(ctx, nameToken.start);
  const { fn, certain, resolution } = calledFunction(ctx, nameToken.text, item, nameToken.start);
  const spread = groups.some((g) => g[0]?.text === "...");
  if (!fn || !certain || spread) return { fn, certain: false, resolution, pairs: [], missing: [], extra: [] };
  const positional = fn.params.filter((p) => !p.rest);
  const restParam = fn.params.find((p) => p.rest);
  // Destructured or other complex parameters: don't pair.
  if (!fn.simple && !(restParam && fn.params.every((p) => p.rest || p.token))) return { fn, certain: false, resolution, pairs: [], missing: [], extra: [] };
  const pairs = groups.slice(0, positional.length).map((g, i) => ({ group: g, param: positional[i].name }));
  const unfilled = positional.slice(groups.length);
  return {
    fn,
    certain: true,
    resolution,
    pairs,
    missing: unfilled.filter((p) => !p.hasDefault).map((p) => p.name),
    defaults: unfilled.filter((p) => p.hasDefault).map((p) => p.name),
    extra: restParam ? [] : groups.slice(positional.length),
    rest: restParam && groups.length > positional.length ? restParam.name : null,
  };
}

// Every call in an expression: "Arguments" parentheses, and single-token
// arguments labelled "Argument" (paired with a parameter when certain).
function labelCalls(parts, tokens, ctx) {
  const byToken = new Map();
  parts.forEach((p, i) => { if (p) byToken.set(p.tokens[0], i); });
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
    const isMethod = i > 0 && (tokens[i - 1].text === "." || tokens[i - 1].text === "?.");
    const info = isMethod ? { pairs: [] } : callInfo(name, groups, ctx);
    const at = byToken.get(open.index);
    const holding = groups.length ? `the ${groups.length === 1 ? "argument" : `${groups.length} arguments`}` : "no arguments";
    if (at !== undefined) parts[at] = { ...parts[at], label: "Arguments", term: `Parentheses holding ${holding} of the call to ${name.text}` };
    groups.forEach((g, k) => {
      if (g.length !== 1) return;
      const idx = byToken.get(g[0].index);
      if (idx === undefined) return;
      const param = info.pairs.find((p) => p.group === g)?.param;
      parts[idx] = { ...parts[idx], label: "Argument", term: `Argument ${k + 1} of the call to ${name.text}${param ? `, given to the parameter ${param}` : ""}. ${parts[idx].term}` };
    });
  }
  return parts;
}

function shorten(text, max = 32) {
  const oneLine = text.replace(/\s+/g, " ");
  return oneLine.length > max ? null : oneLine;
}

// A template literal with ${…} builds its text from values when it runs.
const isFilledTemplate = (token) => token.type === "string" && token.text.startsWith("`") && token.text.includes("${");

function valuePhrase(tokens, ctx) {
  if (tokens.length === 1 && isFilledTemplate(tokens[0])) return say`the text built from the template ${ref(tokens[0], "literal")} (its ${code("${…}", "literal")} parts are filled in when the line runs)`;
  if (tokens.length === 1) {
    const [token] = tokens;
    if (token.type === "identifier" && token.text !== "undefined") return say`the value of ${ref(token, "identifier")}`;
    return code(token.text, "literal", token.index);
  }
  if (tokens.length === 2 && tokens[0].text === "-" && tokens[1].type === "number") return code(`-${tokens[1].text}`, "literal", tokens[0].index);
  const [first, last] = [tokens[0], tokens[tokens.length - 1]];
  if (first.text === "[" && last.text === "]") {
    const items = splitTopLevel(tokens.slice(1, -1));
    return items.length ? say`an array of ${items.length} ${items.length === 1 ? "item" : "items"}` : say`an empty array ${code("[]", "delimiter", first.index)}`;
  }
  if (first.text === "{" && last.text === "}") return tokens.length === 2 ? say`an empty object ${code("{}", "delimiter", first.index)}` : say`an object`;
  const short = shorten(textOf(tokens, ctx.source));
  return short ? say`the result of ${code(short, null, first.index)}` : say`the result of the expression on the right`;
}

function terminatorPart(token, what) {
  return part(token, { role: "delimiter", label: "Terminator", term: `Semicolon ending this ${what}` });
}

function splitSemicolon(tokens) {
  const last = tokens[tokens.length - 1];
  if (last && last.text === ";" && last.type === "punctuation") return { body: tokens.slice(0, -1), semi: last };
  return { body: tokens, semi: null };
}

// JavaScript inserts a semicolon at a line break when the statement is
// complete (automatic semicolon insertion), so a missing ; is not an error.
function semicolonNote(semi) {
  return semi
    ? null
    : say`There is no ${code(";", "delimiter")} here. JavaScript inserts one automatically at the end of this line (automatic semicolon insertion). Many style guides still write it.`;
}

function unclosed(item) {
  return item.problems.find((p) => p.kind === "unclosed" || p.kind === "unterminatedString");
}

function stillBeingWritten(problem) {
  const message = problem.message;
  return say`Still being written: ${message.charAt(0).toLowerCase()}${message.slice(1)}`;
}

// The nearest item before (step -1) or after (step 1), skipping comments.
function neighbour(item, ctx, step) {
  for (let i = item.id + step; i >= 0 && i < ctx.items.length; i += step) {
    if (ctx.items[i].kind !== "comment") return ctx.items[i];
  }
  return null;
}

function startsWith(item, ctx, words) {
  const sig = ctx.sig(item);
  return words.every((word, i) => sig[i]?.text === word);
}

// A header written without braces. JavaScript ends a complete statement at a
// line break, so the body is the statement after the ) on the same line, or
// the next statement when the line ends at ).
// Returns { kind: "same-line" | "next-line" | "empty", body } or null.
function bracelessBody(item, ctx, rest) {
  if (rest.length === 1 && rest[0].text === ";") return { kind: "empty" };
  if (rest.length) return { kind: "same-line" };
  if (item.implicitEnd) {
    const body = neighbour(item, ctx, 1);
    if (body && (body.kind === "statement" || body.kind === "header") && body.startLine > item.endLine) return { kind: "next-line", body };
  }
  return null;
}

function bracelessWhat(body, ctx) {
  if (body.kind !== "next-line") return "the statement after it";
  const sig = ctx.sig(body.body);
  return sig.length === 1 && sig[0].text === "{" ? say`the block that starts on line ${body.body.startLine}` : say`the statement on line ${body.body.startLine}`;
}

const BRACELESS_NOTE = say`Without braces, only that one statement depends on the condition. Braces around it make the body clear and stay correct when more lines are added.`;
const BRACELESS_LOOP_NOTE = say`Without braces, only that one statement is repeated. Braces around it make the loop body clear and stay correct when more lines are added.`;

// Does this else (or else if) follow an if's block or single statement?
function followsIf(item, ctx) {
  const isIf = (other) => startsWith(other, ctx, ["if"]) || startsWith(other, ctx, ["else", "if"]);
  const prev = neighbour(item, ctx, -1);
  if (!prev) return false;
  if (prev.kind === "close") return prev.opens !== null && prev.opens !== undefined && isIf(ctx.item(prev.opens));
  if (prev.kind === "statement") {
    if (isIf(prev)) return true;
    const before = neighbour(prev, ctx, -1);
    return Boolean(before && before.kind === "statement" && before.implicitEnd && isIf(before));
  }
  return false;
}

// The } of a do { … } block, just before a while: the tail of a do-while.
function endsDoBlock(item, ctx) {
  const prev = neighbour(item, ctx, -1);
  return Boolean(prev && prev.kind === "close" && prev.opens !== null && prev.opens !== undefined && startsWith(ctx.item(prev.opens), ctx, ["do"]));
}

function topLevel(tokens) {
  const top = [];
  let depth = 0;
  for (const t of tokens) {
    if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
    else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
    else if (depth === 0) top.push(t);
  }
  return top;
}

const COMPARISONS = new Set(["===", "!==", "==", "!=", "<", ">", "<=", ">="]);
const isBooleanLiteral = (tokens) => tokens.length === 1 && (tokens[0].text === "true" || tokens[0].text === "false");

// What makes a condition true or false, for the condition actually written.
function conditionDetails(cond) {
  const top = topLevel(cond);
  const details = [];
  const comparison = top.find((t) => t.type === "operator" && COMPARISONS.has(t.text));
  if (comparison && (comparison.text === "==" || comparison.text === "!=")) {
    details.push(say`${code(comparison.text, "operator", comparison.index)} compares loosely: it may convert the two values to the same type first, so ${code('"5" == 5', null)} is ${code("true", "literal")}. ${code(comparison.text === "==" ? "===" : "!==", "operator")} compares without converting.`);
  } else if (comparison) {
    details.push(say`${code(comparison.text, "operator", comparison.index)} compares two values and gives ${code("true", "literal")} or ${code("false", "literal")}.`);
  }
  const and = top.some((t) => t.text === "&&");
  const or = top.some((t) => t.text === "||");
  if (and || or) details.push(say`In a condition, ${and ? say`${code("&&", "operator")} needs both sides to count as true` : ""}${and && or ? "; " : ""}${or ? say`${code("||", "operator")} needs at least one side to count as true` : ""}.`);
  if (top[0]?.text === "!" && !comparison && !and && !or) details.push(say`${code("!", "operator", top[0].index)} reverses the result: a value that counts as true gives ${code("false", "literal")}, and the other way round.`);
  if (!comparison && !and && !or && !isBooleanLiteral(cond)) {
    details.push(say`JavaScript turns this value into true or false. ${code("0", "literal")}, ${code('""', "literal")} (empty text), ${code("null", "literal")}, ${code("undefined", "literal")}, ${code("NaN", "literal")} and ${code("false", "literal")} count as false (they are ${term("falsy")}); every other value counts as true.`);
  }
  return details;
}

// "5" + 1 is "51": a top-level + with a string literal on either side.
function textJoinNote(tokens) {
  const top = topLevel(tokens);
  const joins = top.some((t, i) => t.type === "operator" && t.text === "+" && i > 0 && (top[i - 1].type === "string" || top[i + 1]?.type === "string"));
  return joins ? say`Because one side of ${code("+", "operator")} is text, ${code("+", "operator")} joins the two into one piece of text instead of adding numbers: ${code('"5" + 1', null)} gives ${code('"51"', "literal")}.` : null;
}

// Names Run in ISeeCode doesn't provide (see docs/product/EXECUTION.md).
const NOT_IN_RUN = new Set(["prompt", "alert", "document", "window"]);
function notInRunNote(tokens, ctx) {
  const token = tokens.find((t, i) => t.type === "identifier" && NOT_IN_RUN.has(t.text) && !(i > 0 && (tokens[i - 1].text === "." || tokens[i - 1].text === "?.")) && resolveName(ctx, t.text, itemAt(ctx, t.start), t.start).status === "global");
  if (!token) return null;
  return token.text === "prompt"
    ? say`Run in ISeeCode doesn't provide ${ref(token, "identifier")}, so programs there can't ask for typed input; calling it there is an error (${term("ReferenceError")}). In a browser page it shows a dialog.`
    : say`${ref(token, "identifier")} belongs to a browser page. Run in ISeeCode has no page, so using it there is an error (${term("ReferenceError")}).`;
}

// Where a scope ends: the line of its closing }, or for a loop without
// braces, the end of its one body statement. Null when it hasn't ended yet.
function scopeEnding(scopeId, ctx, m) {
  const close = closeItemOf(ctx.items[scopeId], ctx);
  if (close) return { end: close.end, line: close.startLine };
  for (const [body, owner] of m.loopOwners) if (owner === scopeId) return { end: ctx.items[body].end, line: ctx.items[body].endLine };
  return null;
}

// No declaration in scope: either a let/const in a block that has already
// ended, or none that ISeeCode can see.
function undeclaredNote(name, item, ctx, reading = false) {
  const m = scopeModel(ctx);
  const ended = m.decls.filter((d) => {
    if (d.name !== name.text || (d.kind !== "let" && d.kind !== "const") || d.scope === "module" || d.offset > name.start) return false;
    const ending = scopeEnding(d.scope, ctx, m);
    return Boolean(ending && ending.end <= name.start);
  }).pop();
  if (ended) {
    const endLine = scopeEnding(ended.scope, ctx, m).line;
    const inLoop = ctx.sig(ctx.items[ended.scope])[0]?.text === "for";
    return say`${ref(name, "identifier")} was declared with ${code(ended.kind, "keyword")} on line ${ended.line}, ${inLoop ? "in a loop" : "inside a block"} that ends on line ${endLine}, so it doesn't exist here: using it is an error (${term("ReferenceError")}). Declare it before that ${inLoop ? "loop" : "block"} if both places need it.`;
  }
  return reading
    ? say`ISeeCode can't see a declaration of ${ref(name, "identifier")}. Reading a name that was never declared is an error (${term("ReferenceError")}) when the line runs. Declare it first, for example with ${code(`let ${name.text} = …;`, "keyword")}.`
    : say`ISeeCode can't see a declaration of ${ref(name, "identifier")}. Declare it first, for example with ${code(`let ${name.text} = …;`, "keyword")}. Assigning to a name that was never declared is an error (${term("ReferenceError")}) in strict mode; outside strict mode it quietly creates a global variable.`;
}

function startingWith(value, tokens) {
  const numeric = tokens.length === 1 ? tokens[0].type === "number" : tokens.length === 2 && tokens[0].text === "-" && tokens[1].type === "number";
  if (numeric) return say`starting at ${value}`;
  if (value.code !== undefined) return say`with the starting value ${value}`;
  return say`starting with ${value}`;
}

// The loop (or, for break, switch) that a break or continue belongs to: the
// nearest enclosing for, while or do, without crossing a function.
function enclosingLoop(item, ctx, allowSwitch) {
  const isLoop = (it) => ["for", "while", "do"].includes(ctx.sig(it)[0]?.text) || (allowSwitch && ctx.sig(it)[0]?.text === "switch");
  const prev = neighbour(item, ctx, -1);
  if (prev && prev.kind === "statement" && prev.implicitEnd && prev.endLine < item.startLine && isLoop(prev) && !endsDoBlock(prev, ctx)) return { loop: prev, braceless: true };
  const m = scopeModel(ctx);
  let boundary = false;
  for (const id of m.ancestors(item)) {
    const it = ctx.items[id];
    if (isLoop(it)) return boundary ? { loop: null, crossedFunction: true } : { loop: it, braceless: false };
    if (m.isFunctionHeader(it)) boundary = true;
  }
  return { loop: null, crossedFunction: false };
}

// ---------------------------------------------------------------------------

const comment = {
  id: "javascript.comment",
  conceptId: "comments",
  title: "Comment",
  kinds: ["comment"],
  coverage: { supported: ["// line comment", "/* block comment */"], limitations: [] },
  match(item, ctx) {
    const token = ctx.sig(item)[0];
    const isBlock = token.commentStyle === "block";
    return {
      state: token.unterminated ? "incomplete" : "recognized",
      parts: [part(token, { role: "comment", label: "Comment", term: isBlock ? "Block comment between /* and */" : "Line comment starting with //" })],
      quick: token.unterminated ? say`This comment is still open. Close it with ${code("*/", "comment")}.` : say`A comment: a note for people reading the code. JavaScript ignores it.`,
      whole: say`A comment.`,
      details: [],
    };
  },
  theory: [say`Comments explain intent. ${code("//", "comment")} runs to the end of the line; ${code("/* */", "comment")} can span lines.`],
  example: { code: "// Count the clicks\nlet clicks = 0;", note: "The comment explains the line below." },
  commonMistakes: [{ mistake: say`Using ${code("#", "comment")} for comments.`, hint: say`That is Python. JavaScript uses ${code("//", "comment")}.` }],
  lessonRefs: ["code-structure"],
  verification: [{ source: "// hi", expect: { state: "recognized", quick: "A comment: a note for people reading the code. JavaScript ignores it." } }],
};

// let a = 1, b = 2;  or  let a, b;  (several names in one declaration)
function severalDeclarators(item, ctx, kw, tail, semi, parts) {
  const declarators = [];
  for (const group of splitTopLevel(tail)) {
    const [nameToken, eq, ...value] = group;
    if (!nameToken || nameToken.type !== "identifier") return null;
    if (eq && (eq.text !== "=" || !value.length)) return null;
    if (value.some((t) => t.text === "=>" || t.text === "function")) return null;
    declarators.push({ name: nameToken, eq: eq || null, value });
  }
  const commas = topLevel(tail).filter((t) => t.text === "," && t.type === "punctuation");
  for (const d of declarators) {
    ctx.declare({ name: d.name.text, kind: "variable", keyword: kw.text, line: item.startLine, offset: d.name.start, scopeEnd: kw.text === "var" ? null : ctx.scopeEndOf(item), parent: item.parent });
    parts.push(part(d.name, { role: "identifier", label: "Identifier", term: kw.text === "const" ? "Identifier naming one of the constants" : "Identifier naming one of the variables", conceptId: "identifiers" }));
    if (d.eq) parts.push(part(d.eq, { role: "operator", label: "Introduces initializer", term: "The = here introduces this name's starting value" }));
    parts.push(...exprParts(d.value, ctx));
  }
  for (const comma of commas) parts.push(part(comma, { role: "delimiter", label: "Separator", term: "Comma separating the names declared here" }));
  if (semi) parts.push(terminatorPart(semi, "declaration statement"));
  const missing = declarators.find((d) => !d.eq);
  if (kw.text === "const" && missing) {
    return { state: item.terminated || semi ? "malformed" : "incomplete", parts, quick: say`Every name in a ${code("const", "keyword")} declaration needs a starting value, and ${ref(missing.name, "identifier")} has none, so this is a syntax error.`, whole: say`const declarations must be initialized.`, details: [], missing: "value" };
  }
  const count = ["", "one", "two", "three", "four", "five"][declarators.length] || String(declarators.length);
  const noun = kw.text === "const" ? "constants" : "variables";
  const each = declarators.map((d) => (d.value.length
    ? say`${ref(d.name, "identifier")} ${startingWith(valuePhrase(d.value, ctx), d.value)}`
    : say`${ref(d.name, "identifier")} with no starting value yet (${code("undefined", "literal")})`));
  const details = [say`It means the same as writing one declaration for each name, for example ${code(declarators.slice(0, 2).map((d) => `${kw.text} ${d.name.text}${d.value.length ? ` = ${shorten(textOf(d.value, ctx.source), 12) || "…"}` : ""};`).join(" "), "keyword")}`];
  const note = semicolonNote(semi);
  if (note) details.push(note);
  return {
    state: "recognized",
    parts,
    quick: say`Creates ${count} ${noun} in one statement: ${list(each)}.`,
    whole: say`A ${term("declaration")} of several names: each name after ${ref(kw, "keyword")} is a separate ${kw.text === "const" ? "constant" : "variable"}.`,
    details,
  };
}

const declaration = {
  id: "javascript.declaration",
  conceptId: "variables.declaration",
  title: "Variable declaration (let, const, var)",
  kinds: ["statement", "header"],
  coverage: {
    supported: ["let age = 45;", "let age;", "const MAX = 10;", "var count = 0;", "let total = price * 2", "const add = (a, b) => a + b;", "let a = 1, b = 2;"],
    limitations: ["Destructuring (let { a } = obj) is only briefly explained."],
  },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const kw = c.accept("let") || c.accept("const") || c.accept("var");
    if (!kw) return null;
    const name = c.acceptType("identifier");
    const keywordTerm = {
      let: "Declaration keyword let: creates a variable whose value can change",
      const: "Declaration keyword const: creates a constant that can't be reassigned",
      var: "Declaration keyword var: an older way to create a variable (let is preferred)",
    }[kw.text];
    const parts = [part(kw, { role: "keyword", label: "Declaration", term: keywordTerm })];
    if (!name) {
      if (c.is("{") || c.is("[")) {
        return { state: "recognized", parts, quick: say`Unpacks values into several variables at once (destructuring).`, whole: say`A destructuring declaration.`, details: [], coverageNote: true };
      }
      return { state: "incomplete", parts, quick: say`${ref(kw, "keyword")} starts a declaration. Next, write a name for the variable.`, whole: say`An unfinished declaration.`, details: [] };
    }
    if (item.kind === "statement" && splitTopLevel(body.slice(1)).length > 1) {
      const several = severalDeclarators(item, ctx, kw, body.slice(1), semi, parts);
      if (several) return several;
    }
    const earlier = ctx.lookup(name.text, name.start);
    ctx.declare({ name: name.text, kind: "variable", keyword: kw.text, line: item.startLine, offset: name.start, scopeEnd: kw.text === "var" ? null : ctx.scopeEndOf(item), parent: item.parent });
    parts.push(part(name, { role: "identifier", label: "Identifier", term: kw.text === "const" ? "Identifier naming a constant" : "Identifier naming a variable", conceptId: "identifiers" }));

    let eq = null;
    let value = [];
    if (c.is("=")) {
      eq = c.next();
      value = item.kind === "header" ? c.rest().filter((t) => t.text !== "{") : c.rest();
      parts.push(part(eq, { role: "operator", label: "Introduces initializer", term: "The = here introduces the initializer: the starting value" }));
      const arrowAt = value.findIndex((t) => t.text === "=>");
      const paramParen = arrowAt > 0 && value[arrowAt - 1].text === ")" ? value.find((t) => t.text === "(") : null;
      parts.push(...exprParts(value, ctx).map((p) => (paramParen && p.tokens[0] === paramParen.index ? { ...p, label: "Parameter list", term: "Parentheses holding the arrow function's parameters" } : p)));
    } else if (c.is(",")) {
      return { state: "recognized", parts, quick: say`Declares several variables in one statement, starting with ${ref(name, "identifier")}.`, whole: say`A declaration of more than one name.`, details: [], coverageNote: true };
    } else if (!c.atEnd()) {
      return null;
    }
    if (semi) parts.push(terminatorPart(semi, "declaration statement"));

    const next = newDeclarationAfter(eq, value, ctx, JS_DECLARATION_STARTERS);
    if (next) {
      return { state: "incomplete", parts: parts.filter((p) => p && p.start < next.start), quick: say`The declaration of ${ref(name, "identifier")} is still waiting for its starting value after ${code("=", "operator")}: line ${ctx.source.slice(0, next.start).split("\n").length} starts a new declaration.`, whole: say`An unfinished declaration.`, details: [], missing: "value" };
    }
    if (eq && !value.length) {
      return { state: "incomplete", parts, quick: say`The declaration of ${ref(name, "identifier")} is still being written: a starting value is needed after ${code("=", "operator")}.`, whole: say`An unfinished declaration.`, details: [], missing: "value" };
    }
    if (unclosed(item) && item.kind !== "header") {
      return { state: "incomplete", parts, quick: stillBeingWritten(unclosed(item)), whole: say`An unfinished declaration.`, details: [] };
    }
    if (kw.text === "const" && !eq) {
      return { state: item.terminated || semi ? "malformed" : "incomplete", parts, quick: say`A ${code("const", "keyword")} needs a starting value: ${code(`const ${name.text} = …;`, "keyword")}.`, whole: say`const declarations must be initialized.`, details: [], missing: "value" };
    }
    if (earlier && earlier.parent === item.parent && earlier.keyword !== "var" && kw.text !== "var") {
      return { state: "malformed", parts, quick: say`${ref(name, "identifier")} is already declared on line ${earlier.line} in this block. To change it, write ${code(`${name.text} = …;`, "identifier")} without ${ref(kw, "keyword")}.`, whole: say`Declaring the same name twice in one block is a SyntaxError.`, details: [] };
    }

    const isArrow = value.some((t) => t.text === "=>") || (item.kind === "header" && ctx.sig(item).some((t) => t.text === "=>"));
    const isFunction = isArrow || value[0]?.text === "function";
    const noun = kw.text === "const" ? "constant" : "variable";
    let quick;
    if (isFunction) {
      const arrowAt = value.findIndex((t) => t.text === "=>");
      const paramTokens = (arrowAt >= 0 ? value.slice(0, arrowAt) : []).filter((t) => t.type === "identifier");
      const closeItem = closeItemOf(item, ctx);
      const scopeEnd = item.kind === "header" ? (closeItem ? closeItem.end : null) : item.end;
      ctx.declare({ name: name.text, kind: "function", line: item.startLine, offset: item.start, params: paramTokens.map((t) => t.text) });
      paramTokens.forEach((t) => ctx.declare({ name: t.text, kind: "parameter", line: item.startLine, offset: t.start, scopeEnd }));
      quick = say`Creates a ${noun} called ${ref(name, "identifier")} that holds ${isArrow ? "an arrow function" : "a function"}.`;
    } else if (!eq) {
      quick = say`Creates a variable called ${ref(name, "identifier")} without a starting value, so it is ${code("undefined", "literal")} for now.`;
    } else {
      const v = valuePhrase(value, ctx);
      quick = say`Creates a ${noun} called ${ref(name, "identifier")}, ${startingWith(v, value)}.`;
    }

    const details = [];
    if (eq && value.length === 1 && value[0].type !== "identifier" && !isFilledTemplate(value[0])) {
      details.push(say`${code(value[0].text, "literal", value[0].index)} is a ${term("literal")}, and here it is also the whole ${term("initializer")} expression; the statement as a whole is a ${term("declaration with initialization")}.`);
    }
    const joinNote = eq && !isFunction ? textJoinNote(value) : null;
    if (joinNote) details.push(joinNote);
    const runNote = eq ? notInRunNote(value, ctx) : null;
    if (runNote) details.push(runNote);
    details.push(say`${ref(kw, "keyword")} is a ${term("declaration keyword")}, not a type. JavaScript variables have no fixed type; the value decides it.`);
    if (kw.text === "const") {
      details.push(say`Because it is ${code("const", "keyword")}, a later ${code(`${name.text} = …`, "identifier")} would be an error: the name can't be pointed at a different value.`);
      const first = value[0]?.text;
      if (first === "[" || first === "{") details.push(say`${code("const", "keyword")} doesn't freeze the ${first === "[" ? "array" : "object"} itself: its contents can still change, for example ${code(first === "[" ? `${name.text}[0] = …` : `${name.text}.size = …`, "identifier")}${first === "[" ? say` or ${code(`${name.text}.push(…)`, "identifier")}` : ""}.`);
    }
    if (kw.text === "var") details.push(say`${code("var", "keyword")} is the older keyword. A ${code("var", "keyword")} variable belongs to the whole function (or the whole script), not just the block it is written in, and it exists from the start of the function with the value ${code("undefined", "literal")}. ISeeCode explains ${code("var", "keyword")} only briefly; ${code("let", "keyword")} and ${code("const", "keyword")} are recommended.`);
    if (kw.text === "let" && eq) details.push(say`Later, ${code(`${name.text} = …;`, "identifier")} without ${code("let", "keyword")} is an ${term("assignment")} that changes the value.`);
    const note = semicolonNote(semi);
    if (note && item.kind !== "header") details.push(note);
    if (isFunction) details.push(say`Functions are values in JavaScript, so a variable can hold one. Call it with ${code(`${name.text}(…)`, "identifier")}.`);

    return {
      state: "recognized",
      parts,
      quick,
      whole: eq
        ? say`The whole statement is a ${term("variable declaration with initialization")}.`
        : say`The whole statement is a ${term("variable declaration")}.`,
      details,
      coverageNote: isFunction,
      fn: item.kind === "header" && isFunction ? { name: name.text, arrow: isArrow } : undefined,
    };
  },
  theory: [
    say`A ${term("variable")} is a named place for a value. ${code("let", "keyword")} and ${code("const", "keyword")} create one.`,
    say`${term("Initialization")} gives the starting value as part of the declaration. ${term("Assignment")} changes the value later.`,
    say`Use ${code("const", "keyword")} when the name should always refer to the same value, and ${code("let", "keyword")} when it will change.`,
    say`Identifiers may use letters, digits, _ and $, must not start with a digit, and are case-sensitive.`,
  ],
  example: { code: "let age = 45;\nage = 46;", note: "Line 1 declares and initializes age; line 2 assigns a new value." },
  commonMistakes: [
    { mistake: say`Repeating ${code("let", "keyword")} when changing the value.`, hint: say`Write ${code("age = 46;", "identifier")} instead. Writing ${code("let age = 46;", "keyword")} again in the same block is a syntax error.` },
    { mistake: say`Reassigning a ${code("const", "keyword")}.`, hint: say`Use ${code("let", "keyword")} if the value must change.` },
    { mistake: say`Writing a type: ${code("int age = 45;", "type")}.`, hint: say`JavaScript has no type keywords for variables; use ${code("let", "keyword")}.` },
  ],
  lessonRefs: ["variables", "parts-of-code", "code-structure"],
  verification: [
    { source: "let age = 45;", expect: { state: "recognized", quick: "Creates a variable called age, starting at 45.", roles: { let: "keyword", age: "identifier", "=": "operator", 45: "literal", ";": "delimiter" }, labels: { let: "Declaration", "=": "Introduces initializer", ";": "Terminator" } } },
    { source: "let age = 45", expect: { state: "recognized" } },
    { source: "const MAX = 10;", expect: { state: "recognized", quick: "Creates a constant called MAX, starting at 10." } },
    { source: "let age;", expect: { state: "recognized", quick: "Creates a variable called age without a starting value, so it is undefined for now." } },
    { source: "const x;", expect: { state: "malformed" } },
    { source: "let age =", expect: { state: "incomplete" } },
    { source: "let a = 1;\nlet a = 2;", item: 1, expect: { state: "malformed" } },
  ],
};

const assignment = {
  id: "javascript.assignment",
  conceptId: "variables.assignment",
  title: "Assignment",
  kinds: ["statement"],
  coverage: { supported: ["age = 46;", "total += 5;", "s *= 2;", "items[0] = 1;"], limitations: ["Property assignment (obj.x = 1) is explained briefly."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const name = c.acceptType("identifier");
    if (!name) return null;
    const targetExtra = [];
    while (c.is(".") || c.is("[")) {
      if (c.is(".")) {
        targetExtra.push(c.next());
        const prop = c.acceptType("identifier");
        if (!prop) return null;
        targetExtra.push(prop);
      } else {
        const open = c.next();
        targetExtra.push(open, ...c.until(["]"]));
        const close = c.accept("]");
        if (close) targetExtra.push(close);
      }
    }
    const op = c.peek();
    if (!op || op.type !== "operator" || !/^(=|\+=|-=|\*=|\/=|%=|\*\*=)$/.test(op.text)) return null;
    c.next();
    const value = c.rest();
    const resolved = resolveName(ctx, name.text, item, name.start);
    const decl = ["variable", "parameter", "function"].includes(resolved.status) ? { ...resolved.decl, keyword: resolved.decl.kind } : null;
    const parts = [
      part(name, { role: "identifier", label: resolved.status === "parameter" ? "Parameter" : resolved.status === "global" && GLOBALS[name.text] ? "Built-in" : "Identifier", term: decl ? `Names the existing ${decl.keyword === "const" ? "constant" : decl.kind === "parameter" ? "parameter" : "variable"} ${name.text} (declared on line ${decl.line})` : resolved.status === "global" && GLOBALS[name.text] ? GLOBALS[name.text] : `Names ${name.text}` }),
      ...exprParts(targetExtra, ctx),
      part(op, { role: "operator", label: OPERATORS[op.text][0], term: op.text === "=" ? "Assignment operator: replaces the current value with the value on the right" : OPERATORS[op.text][1] }),
      ...exprParts(value, ctx),
      semi && terminatorPart(semi, "assignment statement"),
    ];
    if (!value.length) return { state: "incomplete", parts, quick: say`Assigning to ${ref(name, "identifier")}: write the new value after ${code(op.text, "operator")}.`, whole: say`An unfinished assignment.`, details: [] };
    if (decl && decl.keyword === "const" && !targetExtra.length) {
      return { state: "malformed", parts, quick: say`${ref(name, "identifier")} is a constant (declared with ${code("const", "keyword")} on line ${decl.line}), so it can't be reassigned.`, whole: say`Assigning to a const is a TypeError when the line runs.`, details: [] };
    }
    const target = targetExtra.length ? refTokens([name, ...targetExtra], "identifier", ctx.source) : ref(name, "identifier");
    const v = valuePhrase(value, ctx);
    const isText = value.length === 1 && value[0].type === "string";
    const quick = {
      "=": () => say`Changes ${target} to ${v}.`,
      "+=": () => (isText ? say`Adds the text ${v} to the end of ${target}.` : say`Adds ${v} to ${target}.`),
      "-=": () => say`Subtracts ${v} from ${target}.`,
      "*=": () => say`Multiplies ${target} by ${v}.`,
      "/=": () => say`Divides ${target} by ${v}.`,
      "%=": () => say`Replaces ${target} with the remainder after dividing it by ${v}.`,
      "**=": () => say`Raises ${target} to the power ${v}.`,
    }[op.text]();
    const details = [];
    if (decl && decl.keyword === "const" && targetExtra.length) details.push(say`${ref(name, "identifier")} is a ${code("const", "keyword")} (line ${decl.line}), but this changes something inside it, not the name itself, so it is allowed.`);
    else if (decl) details.push(say`${ref(name, "identifier")} was declared on line ${decl.line}. This statement changes its value; it does not create a new variable.`);
    else if (!targetExtra.length) details.push(undeclaredNote(name, item, ctx));
    const joinNote = op.text === "=" ? textJoinNote(value) : null;
    if (joinNote) details.push(joinNote);
    const runNote = notInRunNote([name, ...targetExtra, ...value], ctx);
    if (runNote) details.push(runNote);
    const note = semicolonNote(semi);
    if (note) details.push(note);
    return { state: "recognized", parts, quick, whole: say`The whole statement is an ${term("assignment")}.`, details };
  },
  theory: [say`${term("Assignment")} replaces the value stored in an existing variable. ${code("=", "operator")} assigns; ${code("===", "operator")} compares.`],
  example: { code: "let score = 0;\nscore = 10;\nscore += 5;", note: "score ends as 15: assigned 10, then 5 is added." },
  commonMistakes: [{ mistake: say`Reassigning a constant.`, hint: say`Declare it with ${code("let", "keyword")} instead of ${code("const", "keyword")}.` }],
  lessonRefs: ["assignment", "variables", "code-structure"],
  verification: [
    { source: "let age = 45;\nage = 46;", item: 1, expect: { state: "recognized", quick: "Changes age to 46.", labels: { "=": "Assignment" } } },
    { source: "const MAX = 1;\nMAX = 2;", item: 1, expect: { state: "malformed" } },
  ],
};

const increment = {
  id: "javascript.increment",
  conceptId: "variables.assignment",
  title: "Increment or decrement",
  kinds: ["statement"],
  coverage: { supported: ["i++;", "count--;"], limitations: [] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    if (body.length !== 2) return null;
    const op = body.find((t) => t.type === "operator" && (t.text === "++" || t.text === "--"));
    const name = body.find((t) => t.type === "identifier");
    if (!op || !name) return null;
    const parts = [part(name, { role: "identifier", label: "Identifier", term: `Names the variable ${name.text}` }), part(op, { role: "operator", label: OPERATORS[op.text][0], term: OPERATORS[op.text][1] }), semi && terminatorPart(semi, "statement")];
    const resolved = resolveName(ctx, name.text, item, name.start);
    if (resolved.status === "variable" && resolved.decl.kind === "const") {
      return { state: "malformed", parts, quick: say`${ref(name, "identifier")} is a constant (declared with ${code("const", "keyword")} on line ${resolved.decl.line}), so it can't be changed: ${ref(op, "operator")} here is an error (${term("TypeError")}) when the line runs.`, whole: say`Changing a const is a TypeError.`, details: [say`Declare it with ${code("let", "keyword")} if its value must change.`] };
    }
    const known = ["variable", "parameter", "function", "tdz"].includes(resolved.status);
    return {
      state: "recognized",
      parts,
      quick: say`${op.text === "++" ? "Adds 1 to" : "Subtracts 1 from"} ${ref(name, "identifier")}.`,
      whole: say`Shorthand for ${code(`${name.text} = ${name.text} ${op.text[0]} 1`, "identifier")}.`,
      details: known ? [] : [undeclaredNote(name, item, ctx, true)],
    };
  },
  theory: [say`${code("i++", "identifier")} adds 1 to ${code("i", "identifier")}, and ${code("i--", "identifier")} subtracts 1. Both change the variable itself.`],
  example: { code: "let lives = 3;\nlives--;", note: "lives becomes 2." },
  commonMistakes: [],
  lessonRefs: ["assignment"],
  verification: [{ source: "let i = 0;\ni++;", item: 1, expect: { state: "recognized", quick: "Adds 1 to i." } }],
};

function argPhrases(groups, ctx) {
  return groups.map((g) => {
    if (g.length === 1 && g[0].type === "string") return g[0].text.startsWith("`") ? say`the template ${ref(g[0], "literal")}` : ref(g[0], "literal");
    // Numbers are described, not quoted as printed text (2.50 is shown as 2.5).
    if (g.length === 1 && g[0].type === "number") return say`the number ${ref(g[0], "literal")}`;
    if (g.length === 1 && ["null", "true", "false", "undefined"].includes(g[0].text)) return say`the value ${ref(g[0], "literal")}`;
    if (g.length === 1 && g[0].type === "identifier") return say`the value of ${ref(g[0], "identifier")}`;
    const short = shorten(compactText(g, ctx.source), 24);
    return short ? say`the result of ${code(short, null, g[0].index)}` : say`a value`;
  });
}

const consoleLog = {
  id: "javascript.console-log",
  conceptId: "output",
  title: "console.log()",
  kinds: ["statement"],
  coverage: { supported: ["console.log(\"Hi\");", "console.log(\"Age:\", age);", "console.log(`Age: ${age}`);"], limitations: ["Other console methods (warn, error) are explained the same way, briefly."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const obj = c.accept("console");
    if (!obj) return null;
    const dot = c.accept(".");
    const method = c.acceptType("identifier");
    const parts = [part(obj, { role: "identifier", label: "Built-in object", term: GLOBALS.console })];
    if (dot) parts.push(part(dot, { role: "operator", label: "Property access", term: OPERATORS["."][1] }));
    if (!method) return { state: "incomplete", parts, quick: say`Continue with ${code("console.log(…)", "identifier")} to print a message.`, whole: say`An unfinished console call.`, details: [] };
    parts.push(part(method, { role: "identifier", label: "Method", term: method.text === "log" ? "log: the console method that prints its arguments" : `Console method ${method.text}` }));
    const open = c.accept("(");
    const inner = open ? c.until([")"]) : [];
    const close = open ? c.accept(")") : null;
    const loose = !open ? c.peek() : null;
    if (loose && ["string", "number", "identifier"].includes(loose.type)) {
      return {
        state: "malformed",
        parts,
        quick: say`${code(`console.${method.text}`, "identifier")} needs parentheses around what it prints: ${code(`console.${method.text}(${compactText(c.rest().filter((t) => t.text !== ";"), ctx.source)});`, "identifier")}. Without them this is a syntax error.`,
        whole: say`A console call without its parentheses.`,
        details: [],
      };
    }
    if (!c.atEnd()) return null;
    if (open) parts.push(part([open, close].filter(Boolean), { role: "delimiter", label: "Arguments", term: "Parentheses holding the values to print" }));
    const argGroups = splitTopLevel(inner);
    parts.push(...exprParts(inner, ctx).map((p) => {
      const index = argGroups.findIndex((g) => g.length === 1 && g[0].index === p.tokens[0]);
      return index >= 0 ? { ...p, label: "Argument", term: `Argument ${index + 1} of console.${method.text}. ${p.term}` } : p;
    }));
    if (semi) parts.push(terminatorPart(semi, "statement"));
    if (!open) return { state: "incomplete", parts, quick: say`Add parentheses with what to print, for example ${code(`console.${method.text}("Hi");`, "identifier")}.`, whole: say`An unfinished call.`, details: [] };
    if (!close || unclosed(item)) return { state: "incomplete", parts, quick: say`Still being written: close the parentheses with ${code(")", "delimiter")}.`, whole: say`An unfinished call.`, details: [] };
    const phrases = argPhrases(splitTopLevel(inner), ctx);
    const quick = !phrases.length
      ? say`Prints an empty line to the console.`
      : phrases.length <= 3
        ? say`Prints ${list(phrases)}${phrases.length > 1 ? " separated by spaces" : ""} to the console.`
        : say`Prints ${phrases.length} values to the console.`;
    const details = [
      say`${code("console.log", "identifier")} writes a line of output. In ISeeCode, Run shows it in the Output panel; in a browser it goes to the developer tools console, and in Node.js to the terminal. It is a ${term("method call")}: ${code("log", "identifier")} belongs to the ${code("console", "identifier")} object.`,
      say`Explain reads this line without running it, so it doesn't show the printed values; Run shows what the program actually prints.`,
    ];
    for (const g of argGroups) {
      if (g.length !== 1 || g[0].type !== "identifier") continue;
      const r = resolveName(ctx, g[0].text, item, g[0].start);
      if (r.status === "unknown") { details.push(undeclaredNote(g[0], item, ctx, true)); break; }
    }
    const joinNote = argGroups.map(textJoinNote).find(Boolean);
    if (joinNote) details.push(joinNote);
    const note = semicolonNote(semi);
    if (note) details.push(note);
    return { state: "recognized", parts, quick, whole: say`A ${term("method call")} statement that prints output.`, details };
  },
  theory: [say`${code("console.log", "identifier")} prints its arguments for the programmer to see. Text inside quotes or backticks is printed without them.`],
  example: { code: "let age = 45;\nconsole.log(\"Age:\", age);", note: "When the program runs, this prints Age: 45 (console.log puts a space between its arguments)." },
  commonMistakes: [{ mistake: say`Writing ${code("console.log", "identifier")} without parentheses.`, hint: say`Call it: ${code("console.log(\"Hi\");", "identifier")}.` }, { mistake: say`Using ${code("print(...)", "identifier")}.`, hint: say`${code("print", "identifier")} is not JavaScript's output function; in a browser, ${code("print()", "identifier")} opens the print dialog. Use ${code("console.log(…)", "identifier")}.` }],
  lessonRefs: ["parts-of-code"],
  verification: [
    { source: "console.log(\"Hello\");", expect: { state: "recognized", quick: "Prints \"Hello\" to the console.", labels: { console: "Built-in object", log: "Method" } } },
    { source: "console.log(\"Hi\"", expect: { state: "incomplete" } },
  ],
};

function conditional({ id, title, keywordTexts, needsCondition, quick, whole, detailsFor, theory, example, mistakes, verification, lessonRefs, conceptId }) {
  return {
    id,
    conceptId,
    title,
    kinds: ["header", "statement"],
    coverage: { supported: [`${keywordTexts.join(" ")}${needsCondition ? " (condition)" : ""} {`], limitations: ["Bodies without braces are only partly explained."] },
    match(item, ctx) {
      const h = parseKeywordHeader(ctx.sig(item), keywordTexts);
      if (!h) return null;
      if (!needsCondition && ctx.sig(item)[1]?.text === "if") return null;
      if (!needsCondition && h.open) return null;
      const parts = h.keywords.map((k) => part(k, { role: "keyword", label: "Keyword", term: `Keyword ${k.text}` }));
      if (h.open) parts.push(part([h.open, h.close].filter(Boolean), { role: "delimiter", label: "Condition", term: "Parentheses around the condition" }));
      parts.push(...exprParts(h.inner, ctx));
      if (h.brace) parts.push(part(h.brace, { role: "delimiter", label: "Block starts", term: "Opening brace: the block starts here" }));
      const extra = detailsFor ? detailsFor(h, ctx) : [];
      if (keywordTexts[0] === "else" && !followsIf(item, ctx)) {
        return {
          state: "malformed",
          parts,
          quick: say`This ${code(keywordTexts.join(" "), "keyword")} has no ${code("if", "keyword")} before it. It must come straight after the block (or single statement) of an if; otherwise JavaScript reports a syntax error.`,
          whole: whole(),
          details: [],
        };
      }
      if (needsCondition && h.open && h.inner.length && !h.close) {
        const braceAt = h.inner.findIndex((t) => t.text === "{" && t.type === "punctuation");
        const written = braceAt >= 0 ? h.inner.slice(0, braceAt) : h.inner;
        return {
          state: "incomplete",
          parts,
          quick: written.length
            ? say`Close the condition ${condSummary(written, ctx)} with ${code(")", "delimiter")}${braceAt >= 0 ? say` before ${code("{", "delimiter")}` : ""}.`
            : say`Write the condition after ${code("(", "delimiter")}, then close it with ${code(")", "delimiter")}.`,
          whole: say`An unfinished ${title}.`,
          details: [],
        };
      }
      if (needsCondition && (!h.open || !h.inner.length || !h.close)) {
        return { state: "incomplete", parts, quick: say`Write the condition in parentheses after ${code(keywordTexts.join(" "), "keyword")}, for example ${code(`${keywordTexts.join(" ")} (age >= 18)`, "keyword")}.`, whole: say`An unfinished ${title}.`, details: [] };
      }
      if (item.kind !== "header") {
        if (id === "javascript.while" && endsDoBlock(item, ctx)) {
          return {
            state: "unsupported",
            parts,
            quick: say`This ends a ${code("do … while", "keyword")} loop, which ISeeCode's JavaScript lessons don't cover yet. The block above runs once, then again each time ${condSummary(h.inner, ctx)} is true.`,
            whole: say`The end of a do-while loop: its condition is checked after each run of the block, not before.`,
            details: [],
          };
        }
        if (unclosed(item)) return { state: "incomplete", parts, quick: stillBeingWritten(unclosed(item)), whole: say`An unfinished ${title}.`, details: [] };
        const body = bracelessBody(item, ctx, h.rest);
        if (body && body.kind === "empty") {
          return {
            state: "malformed",
            parts,
            quick: id === "javascript.while"
              ? say`The ${code(";", "delimiter")} straight after the condition gives this loop an empty body: it repeats nothing, so if ${condSummary(h.inner, ctx)} is true and nothing changes it, the loop never finishes. Remove the ${code(";", "delimiter")} to make the block below its body.`
              : say`The ${code(";", "delimiter")} straight after the condition ends this ${code(keywordTexts.join(" "), "keyword")} with an empty statement, so nothing depends on ${needsCondition ? condSummary(h.inner, ctx) : "it"}: the lines below run every time. Remove the ${code(";", "delimiter")} to make the block below its body.`,
            whole: whole(),
            details: [say`JavaScript accepts this, so it isn't a syntax error, but it is almost never what was meant.`],
          };
        }
        if (body) {
          return { state: "recognized", parts, quick: quick(h, ctx, bracelessWhat(body, ctx)), whole: whole(), details: [...extra, id === "javascript.while" ? BRACELESS_LOOP_NOTE : BRACELESS_NOTE], coverageNote: true };
        }
        return { state: "incomplete", parts, quick: say`Add ${code("{", "delimiter")} to start the block that runs ${needsCondition ? "when the condition is true" : "otherwise"}.`, whole: say`An unfinished ${title}.`, details: [] };
      }
      const closeItem = closeItemOf(item, ctx);
      const blockDetail = closeItem ? say`Its block runs to the matching ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`;
      // A single = at the top level of the condition: valid JavaScript, but
      // it assigns. Usually === (or ==) was meant.
      let depth = 0;
      const eqIndex = h.inner.findIndex((t) => {
        if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
        else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
        return depth === 0 && t.type === "operator" && t.text === "=";
      });
      if (needsCondition && eqIndex > 0 && eqIndex < h.inner.length - 1) {
        const target = code(compactText(h.inner.slice(0, eqIndex), ctx.source), "identifier", h.inner[0].index);
        const value = code(compactText(h.inner.slice(eqIndex + 1), ctx.source), null, h.inner[eqIndex + 1].index);
        return {
          state: "malformed",
          parts,
          quick: say`This condition stores ${value} in ${target} instead of comparing them: ${code("=", "operator")} assigns. To compare, write ${code("===", "operator")} (or ${code("==", "operator")}).`,
          whole: whole(),
          details: [
            say`JavaScript allows this: the assignment happens, then the stored value is used as the condition. ${term("Falsy")} values such as ${code("0", "literal")}, ${code('""', "literal")}, ${code("null", "literal")}, ${code("undefined", "literal")}, ${code("NaN", "literal")} and ${code("false", "literal")} count as false; everything else counts as true.`,
            blockDetail,
          ],
          block: { title },
        };
      }
      return {
        state: "recognized",
        parts,
        quick: quick(h, ctx),
        whole: whole(),
        details: [...extra, blockDetail],
        block: { title },
      };
    },
    theory,
    example,
    commonMistakes: mistakes,
    lessonRefs,
    verification,
  };
}

function condSummary(tokens, ctx) {
  const short = shorten(textOf(tokens, ctx.source), 40);
  return short ? code(short, null, tokens[0].index) : say`the condition`;
}

const jsConditionMistakes = [
  { mistake: say`${code("if (age = 18)", "keyword")} assigns instead of comparing.`, hint: say`Use ${code("===", "operator")}: ${code("if (age === 18)", "keyword")}.` },
  { mistake: say`Using ${code("==", "operator")}.`, hint: say`${code("==", "operator")} may convert types first; ${code("===", "operator")} is usually what you mean.` },
  { mistake: say`A semicolon after the condition: ${code("if (x > 0);", "keyword")}.`, hint: say`That ends the if with an empty statement, so the block below always runs.` },
];

const ALWAYS = (h) => (isBooleanLiteral(h.inner) ? h.inner[0] : null);

const ifStatement = conditional({
  id: "javascript.if",
  title: "if statement",
  conceptId: "conditions",
  keywordTexts: ["if"],
  needsCondition: true,
  quick: (h, ctx, what = "the block below") => {
    const fixed = ALWAYS(h);
    if (fixed) return fixed.text === "true"
      ? say`The condition is the value ${ref(fixed, "literal")}, so ${what} always runs.`
      : say`The condition is the value ${ref(fixed, "literal")}, so ${what} never runs.`;
    return say`Checks whether ${condSummary(h.inner, ctx)} is true. If it is, ${what} runs.`;
  },
  whole: () => say`An ${term("if statement")}: a ${term("condition")} in parentheses, then a ${term("body")} that runs only when the condition is true.`,
  detailsFor: (h) => conditionDetails(h.inner),
  theory: [
    say`An ${term("if statement")} chooses whether to run its body. The ${term("condition")} is worked out each time the line is reached.`,
    say`The condition is converted to true or false. ${code("0", "literal")}, ${code('""', "literal")}, ${code("null", "literal")}, ${code("undefined", "literal")}, ${code("NaN", "literal")} and ${code("false", "literal")} count as false (they are ${term("falsy")}); every other value counts as true.`,
  ],
  example: { code: "if (age >= 18) {\n  console.log(\"Adult\");\n}", note: "The console.log line runs only when age is 18 or more." },
  mistakes: jsConditionMistakes,
  lessonRefs: ["conditions"],
  verification: [{ source: "let age = 20;\nif (age >= 18) {\n}", item: 1, expect: { state: "recognized", quick: "Checks whether age >= 18 is true. If it is, the block below runs." } }],
});

const elseIfStatement = conditional({
  id: "javascript.else-if",
  title: "else if",
  conceptId: "conditions",
  keywordTexts: ["else", "if"],
  needsCondition: true,
  quick: (h, ctx, what = "the block below") => say`If the earlier conditions were false, checks ${condSummary(h.inner, ctx)}; when it is true, ${what} runs.`,
  whole: () => say`An ${term("else if")} branch: tried only when every condition before it in the chain was false.`,
  detailsFor: (h) => conditionDetails(h.inner),
  theory: [say`A chain of ${code("if", "keyword")} / ${code("else if", "keyword")} / ${code("else", "keyword")} runs at most one branch: the first whose condition is true.`],
  example: { code: "if (x > 10) {\n} else if (x > 0) {\n}", note: "The second block runs only if x is between 1 and 10." },
  mistakes: jsConditionMistakes,
  lessonRefs: ["conditions"],
  verification: [{ source: "if (x > 1) {\n} else if (x > 0) {\n}", item: 2, expect: { state: "recognized" } }],
});

const elseStatement = conditional({
  id: "javascript.else",
  title: "else",
  conceptId: "conditions",
  keywordTexts: ["else"],
  needsCondition: false,
  quick: (h, ctx, what = "the block below") => say`Runs ${what} when the condition of the ${code("if", "keyword")} before it was false.`,
  whole: () => say`An ${term("else")} branch: the fallback for the preceding if.`,
  theory: [say`${code("else", "keyword")} has no condition of its own. It belongs to the nearest ${code("if", "keyword")} before it that doesn't already have an else.`],
  example: { code: "if (ok) {\n  console.log(\"Yes\");\n} else {\n  console.log(\"No\");\n}", note: "Exactly one message is logged." },
  mistakes: [{ mistake: say`Giving else a condition: ${code("else (x > 0)", "keyword")}.`, hint: say`Use ${code("else if (x > 0)", "keyword")} instead.` }],
  lessonRefs: ["conditions"],
  verification: [{ source: "if (x) {\n} else {\n}", item: 2, expect: { state: "recognized", quick: "Runs the block below when the condition of the if before it was false." } }],
});

const whileLoop = conditional({
  id: "javascript.while",
  title: "while loop",
  conceptId: "loops",
  keywordTexts: ["while"],
  needsCondition: true,
  quick: (h, ctx, what = "the block below") =>
    h.inner.length === 1 && h.inner[0].text === "true"
      ? say`Repeats ${what} again and again: the condition ${code("true", "literal", h.inner[0].index)} never becomes false, so only something inside the loop (such as ${code("break", "keyword")} or ${code("return", "keyword")}) can end it.`
      : say`Repeats ${what} while ${condSummary(h.inner, ctx)} stays true.`,
  whole: () => say`A ${term("while loop")}: the condition is checked before every repetition (iteration).`,
  detailsFor: (h) =>
    h.inner.length === 1 && h.inner[0].text === "true"
      ? []
      : [...conditionDetails(h.inner), say`Something inside the loop should eventually make the condition false; otherwise the loop keeps repeating until something else, such as ${code("break", "keyword")} or ${code("return", "keyword")}, ends it.`],
  theory: [
    say`A ${term("loop")} repeats statements. Each repetition is an ${term("iteration")}.`,
    say`A ${code("while", "keyword")} loop checks its condition before each repetition, so the body may run zero times. Change something in the body so the loop can end.`,
  ],
  example: { code: "let i = 0;\nwhile (i < 3) {\n  i++;\n}", note: "The body runs three times; then i < 3 is false." },
  mistakes: [
    { mistake: say`Never changing the condition's variable.`, hint: say`The loop never ends (an infinite loop). Run in ISeeCode stops a program that runs for more than 2 seconds; in a browser page, the page can stop responding.` },
    { mistake: say`A semicolon after the condition: ${code("while (i < 3);", "keyword")}.`, hint: say`That gives the loop an empty body, so the block below isn't repeated. Remove the ${code(";", "delimiter")}.` },
  ],
  lessonRefs: ["loops"],
  verification: [{ source: "let i = 0;\nwhile (i < 3) {\n}", item: 1, expect: { state: "recognized", quick: "Repeats the block below while i < 3 stays true." } }],
});

const forLoop = {
  id: "javascript.for",
  conceptId: "loops",
  title: "for loop",
  kinds: ["header", "statement"],
  coverage: { supported: ["for (let i = 0; i < 5; i++) {", "for (const item of items) {"], limitations: ["for...in is recognised but explained briefly."] },
  match(item, ctx) {
    const h = parseKeywordHeader(ctx.sig(item), ["for"]);
    if (!h) return null;
    const parts = [part(h.keywords[0], { role: "keyword", label: "Keyword", term: "Keyword for: starts a loop" })];
    if (h.open) parts.push(part([h.open, h.close].filter(Boolean), { role: "delimiter", label: "Loop header", term: "Parentheses holding the loop header" }));
    if (h.brace) parts.push(part(h.brace, { role: "delimiter", label: "Body starts", term: "Opening brace: the loop body starts here" }));
    const closeItem = closeItemOf(item, ctx);
    // A body without braces: the statement after the header.
    const braceless = h.close && !h.brace && item.kind !== "header" && !unclosed(item) ? bracelessBody(item, ctx, h.rest) : null;
    const what = braceless && braceless.kind !== "empty" ? bracelessWhat(braceless, ctx) : "the block below";
    const emptyBody = (whatHappens) => ({
      state: "malformed",
      parts,
      quick: say`The ${code(";", "delimiter")} straight after the header gives this loop an empty body: ${whatHappens}. Remove the ${code(";", "delimiter")} to make the block below its body.`,
      whole: say`A ${term("for loop")} with an empty body.`,
      details: [say`JavaScript accepts this, so it isn't a syntax error, but it is almost never what was meant.`],
    });
    const ofIndex = h.inner.findIndex((t) => t.text === "of" || t.text === "in");
    if (ofIndex > 0 && !h.inner.some((t) => t.text === ";")) {
      const kw = h.inner[0].type === "keyword" ? h.inner[0] : null;
      const name = h.inner[ofIndex - 1];
      const iterable = h.inner.slice(ofIndex + 1);
      if (kw) parts.push(part(kw, { role: "keyword", label: "Declaration", term: `${kw.text}: declares the loop variable` }));
      parts.push(part(name, { role: "identifier", label: "Loop variable", term: "Holds the current item on each repetition" }));
      parts.push(part(h.inner[ofIndex], { role: "keyword", label: h.inner[ofIndex].text === "of" ? "of" : "in", term: h.inner[ofIndex].text === "of" ? "of: loops over the values of the collection" : "in: loops over the property names (keys)" }));
      parts.push(...exprParts(iterable, ctx));
      ctx.declare({ name: name.text, kind: "variable", keyword: kw?.text, line: item.startLine, offset: name.start, scopeEnd: closeItem ? closeItem.end : null, parent: item.id });
      if (!h.close || (!h.brace && !braceless)) return { state: "incomplete", parts, quick: say`Finish the header with ${code(")", "delimiter")} and start the body with ${code("{", "delimiter")}.`, whole: say`An unfinished for loop.`, details: [] };
      if (braceless && braceless.kind === "empty") return emptyBody("nothing is repeated for each value");
      const isOf = h.inner[ofIndex].text === "of";
      return {
        state: "recognized",
        parts,
        quick: isOf
          ? say`Repeats ${what} once for each value in ${refTokens(iterable, "identifier", ctx.source)}, storing it in ${ref(name, "identifier")}.`
          : say`Repeats ${what} once for each property name (key) of ${refTokens(iterable, "identifier", ctx.source)}, storing it in ${ref(name, "identifier")}.`,
        whole: say`A ${term(isOf ? "for...of loop" : "for...in loop")}.`,
        details: [...(isOf ? [] : [say`For arrays, ${code("for...of", "keyword")} is usually what you want: it gives values, not keys.`]), ...(braceless ? [BRACELESS_LOOP_NOTE] : [])],
        block: braceless ? undefined : { title: "for loop" },
        coverageNote: !isOf || Boolean(braceless),
      };
    }
    const sections = [[]];
    const semis = [];
    for (const token of h.inner) {
      if (token.text === ";" && token.type === "punctuation") {
        semis.push(token);
        sections.push([]);
      } else sections[sections.length - 1].push(token);
    }
    const [init = [], cond = [], update = []] = sections;
    semis.forEach((semi, i) => parts.push(part(semi, { role: "delimiter", label: "Separator", term: i === 0 ? "Semicolon separating the initialization from the condition (not the end of a statement)" : "Semicolon separating the condition from the update" })));
    const ic = new Cursor(init);
    const kw = ic.accept("let") || ic.accept("var") || ic.accept("const");
    const counter = ic.acceptType("identifier");
    if (kw) parts.push(part(kw, { role: "keyword", label: "Declaration", term: `${kw.text}: declares the loop counter` }));
    if (counter) {
      parts.push(part(counter, { role: "identifier", label: "Loop counter", term: "Identifier naming the loop variable" }));
      if (kw) ctx.declare({ name: counter.text, kind: "variable", keyword: kw.text, line: item.startLine, offset: counter.start, scopeEnd: closeItem ? closeItem.end : null, parent: item.id });
    }
    const eq = ic.accept("=");
    if (eq) parts.push(part(eq, { role: "operator", label: "Introduces initializer", term: "Gives the loop counter its starting value" }));
    const startValue = ic.rest();
    parts.push(...exprParts(startValue, ctx), ...exprParts(cond, ctx), ...exprParts(update, ctx));
    if (!h.close || semis.length < 2 || (!h.brace && !braceless)) {
      return { state: "incomplete", parts, quick: semis.length < 2 ? say`A for loop header has three parts separated by ${code(";", "delimiter")}: start; condition; update.` : say`Close the header with ${code(")", "delimiter")} and start the body with ${code("{", "delimiter")}.`, whole: say`An unfinished for loop.`, details: [] };
    }
    if (braceless && braceless.kind === "empty") return emptyBody("the header still runs, but nothing is repeated");
    let quick;
    if (!cond.length) quick = say`Repeats ${what} again and again: with no condition between the semicolons, only something inside the loop (such as ${code("break", "keyword")} or ${code("return", "keyword")}) can end it.`;
    else if (counter && startValue.length && update.length) quick = say`Repeats ${what}, starting ${ref(counter, "identifier")} at ${refTokens(startValue, "literal", ctx.source)}, while ${condSummary(cond, ctx)} is true, running ${refTokens(update, null, ctx.source)} after each repetition.`;
    else quick = say`Repeats ${what} while ${condSummary(cond, ctx)} is true.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`A ${term("for loop")}: the initialization, condition and update, then the body.`,
      details: [
        cond.length
          ? say`The initialization runs once. Before each repetition the condition is checked; after each repetition the update runs.`
          : say`The condition part is empty, so nothing in the header can stop the loop.`,
        say`The semicolons inside the parentheses separate the three parts; they do not end statements.`,
        ...(braceless ? [BRACELESS_LOOP_NOTE] : []),
      ],
      block: braceless ? undefined : { title: "for loop" },
      coverageNote: Boolean(braceless) || undefined,
    };
  },
  theory: [say`A counting ${code("for", "keyword")} loop keeps start, test and step together. ${code("for...of", "keyword")} visits each value of an array.`],
  example: { code: "for (let i = 0; i < 3; i++) {\n  console.log(i);\n}", note: "When the program runs, this logs 0, 1 and 2, each on its own line." },
  commonMistakes: [{ mistake: say`Using commas instead of semicolons in the header.`, hint: say`Separate the three parts with ${code(";", "delimiter")}.` }],
  lessonRefs: ["loops"],
  verification: [
    { source: "for (let i = 0; i < 3; i++) {\n}", expect: { state: "recognized", quick: "Repeats the block below, starting i at 0, while i < 3 is true, running i++ after each repetition." } },
    { source: "const items = [];\nfor (const item of items) {\n}", item: 1, expect: { state: "recognized", quick: "Repeats the block below once for each value in items, storing it in item." } },
  ],
};

const functionDeclaration = {
  id: "javascript.function",
  conceptId: "functions",
  title: "Function declaration",
  kinds: ["header", "statement"],
  coverage: { supported: ["function greet() {", "function add(a, b) {"], limitations: ["Default parameters, rest parameters and async functions are explained briefly."] },
  match(item, ctx) {
    const c = new Cursor(ctx.sig(item));
    const asyncTok = c.accept("async");
    const fnTok = c.accept("function");
    if (!fnTok) return null;
    const name = c.acceptType("identifier");
    const open = c.accept("(");
    const paramTokens = open ? c.until([")"]) : [];
    const close = open ? c.accept(")") : null;
    const brace = c.accept("{");
    const groups = splitTopLevel(paramTokens);
    const params = groups.map((g) => g[0]).filter((t) => t && t.type === "identifier");
    const closeItem = closeItemOf(item, ctx);
    if (name) ctx.declare({ name: name.text, kind: "function", line: item.startLine, offset: item.start, params: params.map((p) => p.text) });
    params.forEach((p) => ctx.declare({ name: p.text, kind: "parameter", line: item.startLine, offset: p.start, scopeEnd: closeItem ? closeItem.end : null }));
    const parts = [
      asyncTok && part(asyncTok, { role: "keyword", label: "Keyword", term: "async: this function can wait for slow work with await" }),
      part(fnTok, { role: "keyword", label: "Keyword", term: "Keyword function: declares a function" }),
      name && part(name, { role: "identifier", label: "Function name", term: `Identifier naming the function ${name?.text}` }),
      open && part([open, close].filter(Boolean), { role: "delimiter", label: "Parameter list", term: params.length ? "Parentheses holding the parameters" : "Empty parentheses: no parameters" }),
      ...params.map((p) => part(p, { role: "identifier", label: "Parameter", term: `Parameter ${p.text}: receives a value (an argument) when the function is called, or undefined if none is given` })),
      ...groups.filter((g) => g.length > 2 && g[0].type === "identifier" && g[1].text === "=").flatMap((g) => [
        part(g[1], { role: "operator", label: "Default", term: `Gives ${g[0].text} a default value, used when the call gives no argument (or undefined) for it` }),
        ...exprParts(g.slice(2), ctx),
      ]),
      ...groups.filter((g) => g[0]?.text === "..." && g[1]?.type === "identifier").map((g) => part([g[0], g[1]], { role: "identifier", label: "Rest parameter", term: `...${g[1].text} collects any further arguments into an array` })),
      ...splitTopLevel(paramTokens).length > 1 ? paramTokens.filter((t) => t.text === "," && t.type === "punctuation").map((t) => part(t, { role: "delimiter", label: "Separator", term: "Comma separating parameters" })) : [],
      brace && part(brace, { role: "delimiter", label: "Body starts", term: "Opening brace: the function body starts here" }),
    ];
    if (!name || !close || item.kind !== "header") {
      return { state: "incomplete", parts, quick: say`A function declaration reads ${code("function name(parameters) {", "keyword")}. Keep going.`, whole: say`An unfinished function declaration.`, details: [] };
    }
    const paramPhrase = params.length ? say` It takes ${list(params.map((p) => ref(p, "identifier")))} as ${params.length === 1 ? "a parameter" : "parameters"}.` : "";
    return {
      state: "recognized",
      fn: { name: name.text },
      parts,
      quick: say`Declares a function called ${ref(name, "identifier")}.${paramPhrase}`,
      whole: say`A ${term("function declaration")}: name, parameters and a body in braces.`,
      details: [
        say`Declaring a function does not run it; ${code(`${name.text}(${params.map(() => "…").join(", ")})`, "identifier")} calls it. JavaScript parameters have no types.`,
        closeItem ? say`The body ends at the ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`,
        ...(closeItem && !returnsValue(ctx, item) && !ctx.sig(item).some((t) => t.text === "*") ? [say`It has no ${code("return", "keyword")} with a value, so a call to it gives back ${code("undefined", "literal")}.`] : []),
      ],
      block: { title: `function ${name.text}` },
    };
  },
  theory: [say`A ${term("function")} is a reusable block of code. ${term("Parameters")} receive the ${term("arguments")} given in a call.`],
  example: { code: "function add(a, b) {\n  return a + b;\n}\nconsole.log(add(2, 3));", note: "a and b are parameters; 2 and 3 are arguments." },
  commonMistakes: [{ mistake: say`Writing parameter types: ${code("function add(int a)", "keyword")}.`, hint: say`JavaScript parameters are names without types: ${code("function add(a)", "keyword")}.` }],
  lessonRefs: ["functions", "program-structure"],
  verification: [{ source: "function add(a, b) {\n}", expect: { state: "recognized", quick: "Declares a function called add. It takes a and b as parameters." } }],
};

const returnStatement = {
  id: "javascript.return",
  conceptId: "functions",
  title: "return statement",
  kinds: ["statement"],
  coverage: { supported: ["return;", "return a + b;"], limitations: [] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const ret = c.accept("return");
    if (!ret) return null;
    const value = c.rest();
    const fn = enclosingFunction(item, ctx);
    const inFunction = fn || scopeModel(ctx).ancestors(item).some((id) => scopeModel(ctx).isFunctionHeader(ctx.items[id]));
    if (!inFunction) {
      return {
        state: "malformed",
        parts: [part(ret, { role: "keyword", label: "Keyword", term: "Keyword return: ends a function and hands back a value" }), ...exprParts(value, ctx), semi && terminatorPart(semi, "return statement")],
        quick: say`${code("return", "keyword")} belongs inside a function. In an ordinary script, a ${code("return", "keyword")} outside a function is a syntax error.`,
        whole: say`A ${term("return statement")} outside a function.`,
        details: [say`Move it inside a function body, between its braces.`],
      };
    }
    const short = value.length ? shorten(textOf(value, ctx.source)) : null;
    return {
      state: "recognized",
      parts: [part(ret, { role: "keyword", label: "Keyword", term: "Keyword return: ends the function and hands back a value" }), ...exprParts(value, ctx), semi && terminatorPart(semi, "return statement")],
      quick: value.length
        ? say`Ends ${fn ? say`the function ${code(fn.name, "identifier")}` : "the function"} and gives back ${short ? code(short, value.length === 1 && value[0].type !== "identifier" ? "literal" : null, value[0].index) : "the value of the expression"} to the caller.`
        : say`Ends the function here; the caller receives ${code("undefined", "literal")}.`,
      whole: say`A ${term("return statement")}.`,
      details: [say`Put the returned value on the same line as ${code("return", "keyword")}: a line break straight after it makes JavaScript return ${code("undefined", "literal")}.`],
    };
  },
  theory: [say`A function without ${code("return", "keyword")} gives back ${code("undefined", "literal")}.`],
  example: { code: "function square(n) {\n  return n * n;\n}", note: "square(4) evaluates to 16." },
  commonMistakes: [{ mistake: say`A line break right after ${code("return", "keyword")}.`, hint: say`Automatic semicolon insertion ends the statement there.` }],
  lessonRefs: ["functions"],
  verification: [{ source: "function f(a) {\n  return a + 1;\n}", item: 1, expect: { state: "recognized", quick: "Ends the function f and gives back a + 1 to the caller." } }],
};

const callStatement = {
  id: "javascript.call",
  conceptId: "functions.call",
  title: "Function call",
  kinds: ["statement"],
  coverage: {
    supported: ["greet();", "greet(\"Sam\");", "add(1, 2);", "show(\"x\", add(a, 2));", "items.push(4);"],
    limitations: [
      "Method chains are explained briefly.",
      "Arguments are paired with parameters only for a function declaration that is certain (declared once, never reassigned) with plain, default or rest parameters, and no ... spread in the call.",
    ],
  },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const nameTokens = [];
    const first = c.acceptType("identifier");
    if (!first) return null;
    nameTokens.push(first);
    while ((c.is(".") || c.is("?.")) && c.isType("identifier", 1)) nameTokens.push(c.next(), c.next());
    if (!c.is("(")) return null;
    const open = c.next();
    const args = c.until([")"]);
    const close = c.accept(")");
    if (!c.atEnd()) return null;
    const callee = nameTokens[nameTokens.length - 1];
    const isMethod = nameTokens.length > 1;
    const groups = splitTopLevel(args);
    const parts = [...exprParts([...nameTokens, open, ...args, close].filter(Boolean), ctx), semi && terminatorPart(semi, "call statement")];
    if (!close || unclosed(item)) return { state: "incomplete", parts, quick: say`Still being written: close the call with ${code(")", "delimiter")}.`, whole: say`An unfinished call.`, details: [] };
    const target = isMethod ? say`${code(callee.text, "identifier", callee.index)} on ${refTokens(nameTokens.slice(0, -2), "identifier", ctx.source)}` : ref(callee, "identifier");
    const argText = (g) => code(compactText(g, ctx.source), g.length === 1 && g[0].type === "identifier" ? "identifier" : g.length === 1 ? "literal" : null, g[0].index);
    const info = isMethod ? null : callInfo(callee, groups, ctx);
    const details = [];
    if (isMethod) {
      details.push(say`A ${term("method")} is a function that belongs to an object.`);
    } else if (info.fn && info.certain) {
      details.push(info.pairs.length
        ? say`${ref(callee, "identifier")} is declared on line ${info.fn.line}. Each ${term("argument")} gives a value to a ${term("parameter")}: ${list(info.pairs.map(({ group, param }) => say`${argText(group)} → ${code(param, "identifier")}`))}.`
        : say`${ref(callee, "identifier")} is declared on line ${info.fn.line}.`);
      if (info.missing.length) details.push(say`No argument is given for ${list(info.missing.map((n) => code(n, "identifier")))}, so ${info.missing.length === 1 ? "that parameter is" : "those parameters are"} ${code("undefined", "literal")} inside the function. JavaScript allows this.`);
      if (info.defaults?.length) details.push(say`${list(info.defaults.map((n) => code(n, "identifier")))} ${info.defaults.length === 1 ? "uses its" : "use their"} ${term("default value")}.`);
      if (info.extra.length) details.push(say`${list(info.extra.map(argText))} ${info.extra.length === 1 ? "has" : "have"} no matching parameter. JavaScript allows extra arguments; the function's parameters don't receive ${info.extra.length === 1 ? "it" : "them"}.`);
      if (info.rest) details.push(say`The remaining arguments are collected into the rest parameter ${code(info.rest, "identifier")} (an array).`);
    } else if (info.fn) {
      details.push(say`${ref(callee, "identifier")} is declared on line ${info.fn.line}, but ISeeCode doesn't pair the arguments here (the name is declared or assigned more than once, the parameters use destructuring, or the call uses ...).`);
    } else if (info.resolution?.status === "variable" || info.resolution?.status === "parameter") {
      details.push(say`${ref(callee, "identifier")} holds a function value (line ${info.resolution.decl.line}), so ISeeCode doesn't check its parameters.`);
    } else if (GLOBALS[callee.text]) {
      details.push(say`${GLOBALS[callee.text]}.`);
    } else if (callee.text === "print") {
      details.push(say`ISeeCode can't see a declaration of ${ref(callee, "identifier")} in this code. ${code("print", "identifier")} is not JavaScript's output function (in a browser, ${code("print()", "identifier")} opens the print dialog); to show text, use ${code("console.log(…)", "identifier")}.`);
    } else {
      details.push(say`ISeeCode can't see a declaration of ${ref(callee, "identifier")} in this code.`);
    }
    const runNote = notInRunNote(nameTokens, ctx);
    if (runNote) details.push(runNote);
    const note = semicolonNote(semi);
    if (note) details.push(note);
    return {
      state: "recognized",
      parts,
      quick: groups.length ? say`Calls ${target}, passing ${list(groups.map(argText))}.` : say`Calls ${target}.`,
      whole: say`A ${term("function call")} used as a statement: the function's body runs, then the next statement.`,
      details,
    };
  },
  theory: [
    say`Calling a function runs its body. The values in parentheses are ${term("arguments")}; the names in the declaration are its ${term("parameters")}.`,
    say`Arguments fill parameters in order. A parameter with no argument is ${code("undefined", "literal")} unless it has a default; extra arguments are allowed.`,
  ],
  example: { code: "function greet(name, greeting = \"Hi\") {\n  return greeting + \", \" + name;\n}\ngreet(\"Sam\");", note: "\"Sam\" is the argument for name; greeting uses its default." },
  commonMistakes: [
    { mistake: say`Forgetting the parentheses.`, hint: say`${code("greet", "identifier")} alone only names the function.` },
    { mistake: say`Leaving out an argument the function needs.`, hint: say`JavaScript won't stop you: the parameter is ${code("undefined", "literal")}, which can cause surprising results later.` },
  ],
  lessonRefs: ["functions"],
  verification: [
    { source: "function greet() {\n}\ngreet();", item: 2, expect: { state: "recognized", quick: "Calls greet.", labels: { greet: "Function name" } } },
    { source: "function add(a, b) {\n  return a + b;\n}\nadd(1);", item: 3, expect: { state: "recognized", quick: "Calls add, passing 1.", labels: { 1: "Argument" } } },
  ],
};

const LOOP_TITLES = { for: "for loop", while: "while loop", do: "do-while loop", switch: "switch" };

const breakContinue = {
  id: "javascript.break-continue",
  conceptId: "loops",
  title: "break and continue",
  kinds: ["statement"],
  coverage: { supported: ["break;", "continue;"], limitations: ["Labels (break outer;) are not covered."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const kw = body[0];
    if (body.length !== 1 || (kw.text !== "break" && kw.text !== "continue")) return null;
    const isBreak = kw.text === "break";
    const parts = [part(kw, { role: "keyword", label: "Keyword", term: isBreak ? "Keyword break: leaves the loop (or switch) straight away" : "Keyword continue: skips the rest of this repetition of the loop" }), semi && terminatorPart(semi, "statement")];
    const { loop, braceless, crossedFunction } = enclosingLoop(item, ctx, isBreak);
    if (!loop) {
      return {
        state: "malformed",
        parts,
        quick: isBreak
          ? say`${ref(kw, "keyword")} has no loop (or ${code("switch", "keyword")}) around it to leave, so JavaScript reports a syntax error.`
          : say`${ref(kw, "keyword")} has no loop around it, so JavaScript reports a syntax error.`,
        whole: say`A ${term(isBreak ? "break statement" : "continue statement")} outside a loop.`,
        details: crossedFunction ? [say`A loop outside the function doesn't count: ${code(kw.text, "keyword")} works only in a loop inside the same function.`] : [],
      };
    }
    const first = ctx.sig(loop)[0].text;
    const loopName = say`the ${LOOP_TITLES[first]} on line ${loop.startLine}`;
    const details = [];
    if (!isBreak) {
      details.push(first === "for" && ctx.sig(loop).filter((t) => t.text === ";").length >= 2
        ? say`In a counting ${code("for", "keyword")} loop, the update (such as ${code("i++", "identifier")}) still runs before the condition is checked again.`
        : say`The loop's condition is checked again before the next repetition.`);
    }
    const note = semicolonNote(semi);
    if (note) details.push(note);
    return {
      state: "recognized",
      parts,
      quick: isBreak
        ? say`Leaves ${loopName} straight away; the program continues after ${braceless ? "the loop" : say`its closing ${code("}", "delimiter")}`}.`
        : say`Skips the rest of this repetition of ${loopName} and goes on to the next one.`,
      whole: say`A ${term(isBreak ? "break statement" : "continue statement")}.`,
      details,
    };
  },
  theory: [say`${code("break", "keyword")} leaves the nearest loop at once. ${code("continue", "keyword")} skips the rest of the current repetition and goes on to the next one.`],
  example: { code: "for (let i = 0; i < 10; i++) {\n  if (i === 3) {\n    break;\n  }\n  console.log(i);\n}", note: "When the program runs, this logs 0, 1 and 2; when i is 3, break ends the loop." },
  commonMistakes: [{ mistake: say`Using ${code("break", "keyword")} to leave an if.`, hint: say`${code("break", "keyword")} leaves the loop around the if, not just the if.` }],
  lessonRefs: ["loops"],
  verification: [
    { source: "while (true) {\n  break;\n}", item: 1, expect: { state: "recognized", quick: "Leaves the while loop on line 1 straight away; the program continues after its closing }." } },
    { source: "break;", expect: { state: "malformed" } },
  ],
};

// A block on its own: { … } grouping statements and limiting where the
// let and const names declared in it can be used.
const plainBlock = {
  id: "javascript.block",
  conceptId: "blocks",
  title: "Block",
  kinds: ["header"],
  coverage: { supported: ["{ … } on its own line"], limitations: [] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    if (sig.length !== 1 || sig[0].text !== "{") return null;
    const closeItem = closeItemOf(item, ctx);
    return {
      state: "recognized",
      parts: [part(sig[0], { role: "delimiter", label: "Block starts", term: "Opening brace of a block" })],
      quick: closeItem
        ? say`Starts a block: the statements up to the matching ${code("}", "delimiter")} on line ${closeItem.startLine} are grouped together.`
        : say`Starts a block; the matching ${code("}", "delimiter")} has not been written yet.`,
      whole: say`A ${term("block")}: braces around a group of statements, which together count as one statement.`,
      details: [say`A name declared inside the block with ${code("let", "keyword")} or ${code("const", "keyword")} exists only until its closing ${code("}", "delimiter")}. A ${code("var", "keyword")} name is not limited by the block.`],
      block: { title: "block", plain: true },
    };
  },
  theory: [say`A ${term("block")} groups statements between ${code("{", "delimiter")} and ${code("}", "delimiter")}. Names declared inside it with ${code("let", "keyword")} or ${code("const", "keyword")} can be used only inside it (its ${term("scope")}).`],
  example: { code: "{\n  let temp = 5;\n}", note: "temp exists only inside the block." },
  commonMistakes: [{ mistake: say`Using a variable after the block that declared it has closed.`, hint: say`Declare it before the block if the code after the block needs it.` }],
  lessonRefs: ["code-structure"],
  verification: [{ source: "{\n  let x = 1;\n}", expect: { state: "recognized", quick: "Starts a block: the statements up to the matching } on line 3 are grouped together." } }],
};

const blockClose = {
  id: "javascript.block-close",
  conceptId: "blocks",
  title: "Closing brace",
  kinds: ["close"],
  coverage: { supported: ["}"], limitations: [] },
  match(item, ctx) {
    const header = item.opens !== null && item.opens !== undefined ? ctx.item(item.opens) : null;
    if (!header) return null;
    const m = ctx.matchOf(header.id);
    const what = m && m.fn ? say`the ${m.fn.arrow ? "arrow function" : "function"} ${code(m.fn.name, "identifier")}` : m && m.block ? say`the ${m.block.title}` : say`the block`;
    const semi = item.endsStatement ? ctx.sig(item)[1] : null;
    return {
      state: "recognized",
      parts: [
        part(ctx.sig(item)[0], { role: "delimiter", label: "Block ends", term: `Closing brace matching the { on line ${header.startLine}` }),
        semi && terminatorPart(semi, `declaration that starts on line ${header.startLine}`),
      ],
      quick: m && m.block && m.block.plain ? say`Closes the block that starts on line ${header.startLine}.` : say`Closes the body of ${what} that starts on line ${header.startLine}.`,
      whole: say`A closing brace ends a ${term("block")}. Statements after it are outside that block.`,
      details: m && m.block && m.block.plain ? [say`Names declared inside the block with ${code("let", "keyword")} or ${code("const", "keyword")} can't be used after this brace.`] : [],
    };
  },
  theory: [say`Every ${code("{", "delimiter")} needs a matching ${code("}", "delimiter")}.`],
  example: { code: "if (ok) {\n  go();\n}", note: "The } closes the if block." },
  commonMistakes: [],
  lessonRefs: ["code-structure"],
  verification: [
    { source: "function f() {\n}", item: 1, expect: { state: "recognized", quick: "Closes the body of the function f that starts on line 1." } },
    { source: "const greet = (name) => {\n};", item: 1, expect: { state: "recognized", quick: "Closes the body of the arrow function greet that starts on line 1.", labels: { ";": "Terminator" } } },
  ],
};

const FOREIGN_SIGNS = [
  { pattern: /^\s*#include\b|\bcout\s*<<|\bstd::/, hint: "C++" },
  { pattern: /^\s*(def|elif)\b|^\s*print\s*\(|:\s*$/, hint: "Python" },
  { pattern: /\bConsole\.Write(Line)?\b|^\s*using\s+System/, hint: "C#" },
  { pattern: /^\s*(int|double|float|bool|string|char)\s+\w+\s*(=|;)/, hint: "C++ or C#" },
];

// The first name in a statement that is read before its let/const
// declaration in the same block (temporal dead zone), or null. Declaration
// names, parameters, property names and object keys are not reads.
function temporalDeadZoneUse(item, ctx) {
  const m = scopeModel(ctx);
  const sig = ctx.sig(item);
  for (let i = 0; i < sig.length; i += 1) {
    const t = sig[i];
    if (t.type !== "identifier") continue;
    if (i > 0 && (sig[i - 1].text === "." || sig[i - 1].text === "?.")) continue;
    if (sig[i + 1]?.text === ":" && (sig[i - 1]?.text === "{" || sig[i - 1]?.text === ",")) continue;
    if (m.decls.some((d) => d.token === t)) continue;
    const r = resolveName(ctx, t.text, item, t.start);
    if (r.status === "tdz") return { token: t, decl: r.decl };
  }
  return null;
}

function withTemporalDeadZoneCheck(entry) {
  return {
    ...entry,
    match(item, ctx) {
      const result = entry.match(item, ctx);
      if (!result || result.state !== "recognized") return result;
      const use = temporalDeadZoneUse(item, ctx);
      if (!use) return result;
      return {
        ...result,
        state: "malformed",
        quick: use.decl.item === item.id
          ? say`${ref(use.token, "identifier")} is still being declared on this line, so reading it inside its own starting value is an error (${term("ReferenceError")}).`
          : say`${ref(use.token, "identifier")} is declared with ${code(use.decl.kind, "keyword")} later in this block (line ${use.decl.line}). Using it before that line runs is an error (${term("ReferenceError")}).`,
        details: [
          say`A ${code("let", "keyword")} or ${code("const", "keyword")} name exists from the start of its block, but it can't be used until its declaration has run. This period is called the ${term("temporal dead zone")}. Move the declaration above this line.`,
          ...(result.details || []),
        ],
      };
    },
  };
}

export const javascriptCatalogue = {
  version: CATALOGUE_VERSION,
  entries: [
    comment,
    functionDeclaration,
    ifStatement,
    elseIfStatement,
    elseStatement,
    whileLoop,
    forLoop,
    returnStatement,
    breakContinue,
    declaration,
    consoleLog,
    increment,
    assignment,
    callStatement,
    plainBlock,
    blockClose,
  ].map((entry) => ([comment, functionDeclaration, plainBlock, blockClose].includes(entry) ? entry : withTemporalDeadZoneCheck(entry))),
  foreignHint(item, ctx) {
    const text = ctx.text(item);
    const sign = FOREIGN_SIGNS.find((s) => s.pattern.test(text));
    if (!sign) return null;
    return say`This doesn't look like JavaScript (it resembles ${sign.hint}). ISeeCode explains code only in the language you select, so it can't explain this line as JavaScript.`;
  },
};
