// C# teaching catalogue. Owns C# syntax recognition and terminology. In C#,
// int and string are keywords (aliases of System.Int32 and System.String),
// and both the classic Main method and top-level statements are valid.
// Names are resolved by C#'s own rules (./scope.js); calls are checked
// against method declarations only when every candidate is visible.

import { say, code, term, list } from "../shared/text.js";
import {
  Cursor, part, ref, refTokens, splitTopLevel, textOf,
  parseKeywordHeader, closeItemOf, enclosingFunction, newDeclarationAfter,
} from "../shared/match.js";
import { expressionParts } from "../shared/expression.js";
import { csharpLexicon } from "./lexicon.js";
import {
  MODIFIERS, INTEGRAL, FLOATING, KNOWN_TYPES, parseType as parseTypeWith, literalNumberType,
  scopeModel, resolveName, conflictsOf, scopeEncloses, methodCandidates, fitArguments,
} from "./scope.js";

// Words that can begin a new declaration (besides type keywords).
const CS_DECLARATION_STARTERS = new Set(["var", "const", "static"]);

export const CATALOGUE_VERSION = "csharp-1.1.0";

const TYPE_INFO = {
  int: ["a whole-number", "Keyword for the 32-bit integer type (System.Int32)"],
  long: ["a large whole-number", "Keyword for the 64-bit integer type (System.Int64)"],
  short: ["a small whole-number", "Keyword for the 16-bit integer type"],
  byte: ["a small whole-number", "Keyword for the 8-bit unsigned integer type"],
  sbyte: ["a small whole-number", "Keyword for the 8-bit signed integer type"],
  uint: ["a whole-number", "Keyword for the 32-bit unsigned integer type"],
  ulong: ["a large whole-number", "Keyword for the 64-bit unsigned integer type"],
  ushort: ["a small whole-number", "Keyword for the 16-bit unsigned integer type"],
  double: ["a decimal-number", "Keyword for the double-precision floating-point type (System.Double)"],
  float: ["a decimal-number", "Keyword for the single-precision floating-point type (values end with f)"],
  decimal: ["a precise decimal-number", "Keyword for the decimal type, used for money (values end with m)"],
  bool: ["a true/false", "Keyword for the Boolean type (System.Boolean): true or false"],
  char: ["a single-character", "Keyword for the character type (System.Char)"],
  string: ["a text", "Keyword for the text type (System.String)"],
  object: ["an object", "Keyword for System.Object"],
  var: ["a", "var: the compiler works out the variable's type from its starting value, and that type is then fixed"],
};

const parseType = (c) => parseTypeWith(c, csharpLexicon.typeKeywords);

// A declaration's type when ISeeCode can be sure of it: a built-in keyword
// type (or an array of one), or what var infers from a simple value.
// Nullable (int?) and other types are left unknown.
function knownType(decl) {
  if (!decl) return null;
  if (decl.isVar || decl.type === "var") return decl.typeKey || null;
  const base = String(decl.type).replace(/\[\]$/, "");
  return TYPE_INFO[base] && base !== "var" && base !== "object" ? decl.type : null;
}

const article = (word) => (/^[aeiou]/.test(word) ? `an ${word}` : `a ${word}`);

const OPERATORS = {
  "+": ["Addition", "Adds numbers, or joins strings"],
  "-": ["Subtraction", "Arithmetic operator: subtracts the right operand from the left"],
  "*": ["Multiplication", "Arithmetic operator: multiplies"],
  "/": ["Division", "Division: with two integers the result is a whole number (7 / 2 is 3); with a double it keeps the fraction (7 / 2.0 is 3.5)"],
  "%": ["Remainder", "Remainder after division (7 % 2 is 1)"],
  "==": ["Equal to", "Comparison operator: true when both sides are equal"],
  "!=": ["Not equal", "Comparison operator: true when the sides differ"],
  "<": ["Less than", "Comparison operator: true when the left is smaller"],
  ">": ["Greater than", "Comparison operator: true when the left is larger"],
  "<=": ["At most", "Comparison operator: less than or equal to"],
  ">=": ["At least", "Comparison operator: greater than or equal to"],
  "&&": ["Logical AND", "Logical operator: true only when both bool sides are true"],
  "||": ["Logical OR", "Logical operator: true when at least one bool side is true"],
  "!": ["Logical NOT", "Logical operator: turns true into false and false into true"],
  "=": ["Assignment", "Assignment operator: stores the right-hand value in the variable on the left"],
  "+=": ["Add and assign", "Adds the right value to the variable"],
  "-=": ["Subtract and assign", "Subtracts the right value from the variable"],
  "*=": ["Multiply and assign", "Multiplies the variable by the right value"],
  "/=": ["Divide and assign", "Divides the variable by the right value"],
  "%=": ["Remainder and assign", "Replaces the variable with the remainder after dividing it by the right value"],
  "++": ["Increment", "Adds 1 to the variable"],
  "--": ["Decrement", "Subtracts 1 from the variable"],
  ".": ["Member access", "Dot: reaches a member of a type or object, as in Console.WriteLine"],
  "??": ["Null default", "Uses the right value when the left is null"],
  "=>": ["Arrow", "Arrow: introduces an expression body or lambda"],
  "?": ["Conditional", "Conditional operator: condition ? valueIfTrue : valueIfFalse"],
  ":": ["Conditional", "Separates the two choices of the conditional operator"],
};

// Methods of library types that beginner programs call.
const KNOWN_METHODS = {
  "Console.WriteLine": "WriteLine: a method of the Console class; writes its argument as text, then ends the line",
  "Console.Write": "Write: a method of the Console class; writes its argument as text and stays on the same line",
  "Console.ReadLine": "ReadLine: a method of the Console class; when the program runs, it reads one line the user types and gives it back as a string",
  "Console.ReadKey": "ReadKey: a method of the Console class; when the program runs, it waits for one key press",
  "Math.Max": "Max: a method of the Math class; gives back the larger of two numbers",
  "Math.Min": "Min: a method of the Math class; gives back the smaller of two numbers",
  "Math.Sqrt": "Sqrt: a method of the Math class; gives back the square root (a double)",
  "Math.Pow": "Pow: a method of the Math class; raises a number to a power (a double)",
  "Math.Abs": "Abs: a method of the Math class; gives back the value without its sign",
  "Math.Round": "Round: a method of the Math class; rounds to the nearest whole number",
  "Convert.ToInt32": "ToInt32: a method of the Convert class; converts a value to an int",
  "Convert.ToDouble": "ToDouble: a method of the Convert class; converts a value to a double",
};

// The significant token before `token` in the source.
function prevSig(ctx, token) {
  for (let i = token.index - 1; i >= 0; i -= 1) {
    const t = ctx.tokens[i];
    if (t.type !== "whitespace" && t.type !== "newline" && t.type !== "comment") return t;
  }
  return null;
}

function linesOf(methods) {
  return methods.map((m) => m.line).join(", ");
}

function methodNameDescription(name, candidates) {
  if (candidates.length > 1) return { label: "Method name", term: `Calls a method named ${name}. There are ${candidates.length} methods with this name (lines ${linesOf(candidates)}); C# chooses one by the number and types of the arguments (overload resolution), which ISeeCode doesn't work out` };
  if (candidates.length === 1) return { label: "Method name", term: `Calls the method ${name} (declared on line ${candidates[0].line})` };
  return { label: "Method name", term: `Calls a method named ${name}; ISeeCode can't see its declaration in this code` };
}

function describe(ctx) {
  const m = scopeModel(ctx);
  const userClass = (name) => [...m.classes.values()].find((c) => c.name === name) || null;
  return {
    operator(token, info) {
      if (token.text === "-" && info.unary) return { label: "Negative", term: "Unary minus: makes the value negative" };
      const entry = OPERATORS[token.text];
      return entry ? { label: entry[0], term: entry[1] } : { label: "Operator", term: `Operator ${token.text}` };
    },
    keyword(token, info) {
      if (TYPE_INFO[token.text]) {
        return info.isObject
          ? { role: "type", label: "Type", term: `${token.text}: ${TYPE_INFO[token.text][1]}; the dot reaches one of its methods` }
          : { role: "type", label: "Type", term: TYPE_INFO[token.text][1] };
      }
      if (token.text === "new") return { label: "Keyword", term: "new: creates an object or array" };
      return null;
    },
    literal(token) {
      if (token.type === "number") {
        const t = literalNumberType(token);
        if (t === "decimal") return { label: "Literal", term: "Decimal literal (ends with m)" };
        if (t === "float") return { label: "Literal", term: "Float literal (ends with f)" };
        if (t === "double") return { label: "Literal", term: "Floating-point literal (a double)" };
        return { label: "Literal", term: `Integer literal (a whole number, type ${t})` };
      }
      if (token.type === "string") {
        return token.text.startsWith("$") || token.text.startsWith("@$")
          ? { label: "Interpolated string", term: "Interpolated string: the parts in {braces} are filled in with values when the line runs" }
          : { label: "Literal", term: "String literal: text in double quotes" };
      }
      if (token.type === "char") return { label: "Literal", term: "Character literal: one character in single quotes" };
      if (token.text === "null") return { label: "Literal", term: "null: no object" };
      return { label: "Literal", term: "Boolean literal (true or false)" };
    },
    name(token, info) {
      if (info.isMemberName) {
        const obj = prevSig(ctx, info.prev);
        const objName = obj ? obj.text : "";
        if (info.isCall) {
          const known = KNOWN_METHODS[`${objName}.${token.text}`];
          if (known) return { label: "Method name", term: known };
          if (obj && obj.type === "keyword" && token.text === "Parse") return { label: "Method name", term: `Parse: a method of the ${objName} type; converts text to ${article(objName)} (when the program runs)` };
          if (userClass(objName)) return methodNameDescription(token.text, methodCandidates(ctx, token.text, token.start, objName).candidates);
          return { label: "Method name", term: `Calls the method ${token.text} of ${objName}` };
        }
        if (token.text === "Length") return { label: "Member", term: "Length: how many elements an array has (or characters a string has)" };
        return { label: "Member", term: `Member ${token.text} of ${objName}` };
      }
      if (info.isObject) {
        if (KNOWN_TYPES[token.text]) return { role: "type", label: "Class", term: KNOWN_TYPES[token.text] };
        const cls = userClass(token.text);
        if (cls) return { role: "type", label: "Class", term: `The class ${token.text} (line ${cls.line}); the dot reaches one of its members` };
      }
      if (info.isCall) return methodNameDescription(token.text, methodCandidates(ctx, token.text, token.start).candidates);
      const r = resolveName(ctx, token.text, token.start);
      const typeWord = (decl) => {
        const t = knownType(decl);
        return t ? `${t} ` : "";
      };
      switch (r.status) {
        case "parameter":
          return { label: "Parameter", term: `Uses the parameter ${token.text} of the method ${r.method ? r.method.name : ""} (line ${r.decl.line}): the value the caller passed in` };
        case "local":
        case "for":
        case "foreach":
          return { label: "Identifier", term: `Names the ${typeWord(r.decl)}${r.status === "foreach" ? "loop " : ""}variable ${token.text} (declared on line ${r.decl.line}); reads its value` };
        case "const":
          return { label: "Identifier", term: `Names the constant ${token.text} (declared on line ${r.decl.line})` };
        case "field":
          return { label: "Identifier", term: `Names the field ${token.text} of the class ${r.cls ? r.cls.name : ""} (line ${r.decl.line})` };
        case "before":
          return { label: "Identifier", term: `${token.text} is declared later in this block (line ${r.decl.line}). C# doesn't allow using a local variable before its declaration` };
        case "crossed":
          return { label: "Identifier", term: `Names ${token.text}, declared on line ${r.decl.line} outside this local function` };
        default: {
          const methods = m.methods.filter((x) => x.name === token.text);
          if (methods.length) return { label: "Method name", term: `Names the method ${token.text} without calling it (no parentheses)` };
          if (KNOWN_TYPES[token.text]) return { role: "type", label: "Class", term: KNOWN_TYPES[token.text] };
          const cls = userClass(token.text);
          if (cls) return { role: "type", label: "Class", term: `The class ${token.text} (line ${cls.line})` };
          return { label: "Identifier", term: `Names ${token.text}; ISeeCode can't see where it is declared` };
        }
      }
    },
  };
}

function exprParts(tokens, ctx) {
  const parts = expressionParts(tokens, describe(ctx), ctx);
  labelCasts(parts, tokens);
  labelDivision(parts, tokens, ctx);
  return labelCalls(parts, tokens, ctx).filter(Boolean);
}

// ---------------------------------------------------------------------------
// Calls: arguments, named arguments, and how they fit the parameters.

// A call's arguments: [{ group, name, nameToken, colon, value }].
function callArguments(groups) {
  return groups.map((group) => {
    const named = group.length >= 2 && group[0].type === "identifier" && group[1].text === ":" && group[1].type === "operator";
    return named
      ? { group, name: group[0].text, nameToken: group[0], colon: group[1], value: group.slice(2) }
      : { group, name: null, nameToken: null, colon: null, value: group };
  });
}

// What a call refers to and how its arguments fit. Errors are reported only
// when `certain`: every method the call could mean is visible.
function callInfo(nameToken, groups, ctx, qualifier = null) {
  const args = callArguments(groups);
  const { candidates, certain, reason } = methodCandidates(ctx, nameToken.text, nameToken.start, qualifier);
  if (!candidates.length) return { candidates, certain: false, args, fit: null, problem: null, reason: null };
  const fits = candidates.map((method) => ({ method, fit: fitArguments(method, args) }));
  const fitting = fits.filter((f) => !f.fit.problems.length);
  let problem = null;
  if (certain && !fitting.length) problem = candidates.length === 1 ? { single: fits[0] } : { overloads: fits };
  const single = candidates.length === 1 ? fits[0] : null;
  return { candidates, certain, reason, args, fit: single ? single.fit : null, method: single ? single.method : null, problem };
}

// Every call in an expression: its parentheses hold "Arguments"; each
// argument that is a single name or value is labelled "Argument" (paired
// with its parameter when there is one declaration); a named argument's
// "name:" is labelled as such. Longer arguments keep their parts.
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
    const isMember = i > 0 && tokens[i - 1].text === ".";
    const qualifier = isMember && tokens[i - 2]?.type === "identifier" ? tokens[i - 2].text : null;
    const info = !isMember || qualifier ? callInfo(name, groups, ctx, qualifier) : { args: callArguments(groups), fit: null };
    const at = byToken.get(open.index);
    const holding = groups.length ? `the ${groups.length === 1 ? "argument" : `${groups.length} arguments`}` : "no arguments";
    if (at !== undefined) parts[at] = { ...parts[at], label: "Arguments", term: `Parentheses holding ${holding} of the call to ${name.text}` };
    info.args.forEach((arg, k) => {
      const param = info.fit ? info.fit.pairs.find((p) => p.arg === arg)?.param : null;
      if (arg.name) {
        const nameAt = byToken.get(arg.nameToken.index);
        const colonAt = byToken.get(arg.colon.index);
        if (nameAt !== undefined) {
          parts[nameAt] = part([arg.nameToken, arg.colon], {
            role: "identifier",
            label: "Named argument",
            term: param
              ? `Named argument: the value after the colon goes to the parameter ${arg.name} of ${name.text} (line ${info.method.line}), whatever its position`
              : `Named argument: the value after the colon goes to the parameter called ${arg.name}`,
          });
          if (colonAt !== undefined) parts[colonAt] = null;
        }
      }
      if (arg.value.length !== 1) return;
      const idx = byToken.get(arg.value[0].index);
      if (idx === undefined || !parts[idx]) return;
      parts[idx] = { ...parts[idx], label: "Argument", term: `Argument ${k + 1} of the call to ${name.text}${param ? `, given to the parameter ${param.name}` : ""}. ${parts[idx].term}` };
    });
  }
  return parts;
}

// Tokens as compact text: one space where the source had space, none
// just inside brackets or before a comma.
function compactText(tokens) {
  return tokens.map((t, i) => {
    const gap = i && t.start > tokens[i - 1].end && !["(", "["].includes(tokens[i - 1].text) && ![")", "]", ","].includes(t.text);
    return (gap ? " " : "") + t.text;
  }).join("");
}

// ---------------------------------------------------------------------------
// Division: integer or floating-point, when both operand types are certain.

const NO_LEFT = new Set([".", ")", "]", "*", "/", "%", "!", "~", "++", "--"]);

function tokenType(token, ctx) {
  if (token.type === "number") return literalNumberType(token);
  if (token.type === "identifier") return knownType(resolveName(ctx, token.text, token.start).decl);
  return null;
}

function castAt(tokens, openAt) {
  const [open, kw, close] = [tokens[openAt], tokens[openAt + 1], tokens[openAt + 2]];
  return open?.text === "(" && kw?.type === "keyword" && TYPE_INFO[kw.text] && close?.text === ")" ? kw.text : null;
}

// The operands of the "/" at index i: { left, right, kind, start, end }.
function division(tokens, i, ctx) {
  const l = tokens[i - 1];
  if (!l || !(l.type === "identifier" || l.type === "number")) return null;
  let start = i - 1;
  let leftType = tokenType(l, ctx);
  const before = tokens[i - 2];
  if (before && before.text === ")" && castAt(tokens, i - 4) && !NO_LEFT.has(tokens[i - 5]?.text ?? "")) {
    leftType = castAt(tokens, i - 4);
    start = i - 4;
  } else if (before && NO_LEFT.has(before.text)) {
    return null;
  }
  let j = i + 1;
  let rightType = null;
  const cast = castAt(tokens, j);
  if (cast) j += 3;
  const r = tokens[j];
  if (!r || !(r.type === "identifier" || r.type === "number")) return null;
  const after = tokens[j + 1];
  if (after && [".", "(", "[", "++", "--"].includes(after.text)) return null;
  rightType = cast || tokenType(r, ctx);
  if (!leftType || !rightType) return null;
  const isInt = (t) => INTEGRAL.has(t);
  const isFloat = (t) => FLOATING.has(t);
  let kind = null;
  if (isInt(leftType) && isInt(rightType)) kind = "integer";
  else if ((isInt(leftType) || isFloat(leftType)) && (isInt(rightType) || isFloat(rightType)) && !((leftType === "decimal") !== (rightType === "decimal") && (isFloat(leftType) && isFloat(rightType)))) kind = "floating";
  if (!kind) return null;
  return { kind, leftType, rightType, start, end: j, leftToken: l, rightToken: r };
}

// (double)x: parentheses around a type keyword before a value are a cast.
function labelCasts(parts, tokens) {
  tokens.forEach((t, i) => {
    const kw = castAt(tokens, i);
    const next = tokens[i + 3];
    if (!kw || !next || !(next.type === "identifier" || next.type === "number" || next.text === "(")) return;
    const at = parts.findIndex((p) => p && p.tokens[0] === t.index);
    if (at >= 0) parts[at] = { ...parts[at], label: "Cast", term: `Cast: converts the value right after it to ${kw}` };
  });
}

function labelDivision(parts, tokens, ctx) {
  tokens.forEach((t, i) => {
    if (t.type !== "operator" || t.text !== "/") return;
    const d = division(tokens, i, ctx);
    if (!d) return;
    const p = parts.find((x) => x && x.tokens.length === 1 && x.tokens[0] === t.index);
    if (!p) return;
    p.term = d.kind === "integer"
      ? `Integer division: both sides are whole numbers (${d.leftType} and ${d.rightType}), so the result is a whole number too; the fraction is dropped, rounding toward zero (7 / 2 is 3)`
      : `Floating-point division: at least one side is ${d.leftType === "decimal" || d.rightType === "decimal" ? "a decimal" : "a floating-point number"}, so the fraction is kept (7 / 2.0 is 3.5)`;
  });
}

// Details about integer division in an expression. `target` is the type of
// the variable receiving the value, when known.
function divisionDetails(tokens, ctx, target = null, targetName = null) {
  const out = [];
  tokens.forEach((t, i) => {
    if (t.type !== "operator" || t.text !== "/") return;
    const d = division(tokens, i, ctx);
    if (!d || d.kind !== "integer") return;
    const expr = code(compactText(tokens.slice(d.start, d.end + 1)), null, tokens[d.start].index);
    const fix = d.rightToken.type === "number"
      ? code(`${compactText(tokens.slice(d.start, i))} / ${d.rightToken.text}.0`, null)
      : code(`(double)${compactText(tokens.slice(d.start, i))} / ${d.rightToken.text}`, null);
    out.push(target && FLOATING.has(target)
      ? say`${expr} divides two whole numbers, so C# uses ${term("integer division")}: the fraction is dropped before the result is stored in ${targetName ? code(targetName, "identifier") : "the variable"}. Storing it in ${article(target)} doesn't bring the fraction back. To keep it, make one side a floating-point value, for example ${fix}.`
      : say`${expr} divides two whole numbers (${d.leftType} and ${d.rightType}), so C# uses ${term("integer division")}: the result is a whole number and any fraction is dropped, rounding toward zero (7 / 2 is 3).`);
  });
  return out;
}

// ---------------------------------------------------------------------------

function shorten(text, max = 32) {
  const oneLine = text.replace(/\s+/g, " ");
  return oneLine.length > max ? null : oneLine;
}

function terminatorPart(token, what) {
  return part(token, { role: "delimiter", label: "Terminator", term: `Semicolon ending this ${what}` });
}

function splitSemicolon(tokens) {
  const last = tokens[tokens.length - 1];
  if (last && last.text === ";" && last.type === "punctuation") return { body: tokens.slice(0, -1), semi: last };
  return { body: tokens, semi: null };
}

function typeParts(type, label = "Type") {
  const main = type.tokens[0];
  const info = TYPE_INFO[main.text];
  const parts = [part(type.tokens.filter((t) => t.text !== "[" && t.text !== "]"), { role: "type", label, term: info ? info[1] : `Type name ${type.tokens.filter((t) => t.text !== "[" && t.text !== "]").map((t) => t.text).join("")}`, conceptId: "types" })];
  const brackets = type.tokens.filter((t) => t.text === "[" || t.text === "]");
  if (brackets.length) parts.push(part(brackets, { role: "delimiter", label: "Array", term: "[] after a type means an array of that type" }));
  return parts;
}

function valuePhrase(tokens, ctx) {
  if (tokens.length === 1) {
    const [token] = tokens;
    if (token.type === "identifier") return say`the value of ${ref(token, "identifier")}`;
    if (token.type === "string" && token.text.startsWith("$")) return say`the text built from ${code(token.text, "literal", token.index)} (its {…} parts are filled in when the line runs)`;
    return code(token.text, "literal", token.index);
  }
  if (tokens.length === 2 && tokens[0].text === "-" && tokens[1].type === "number") return code(`-${tokens[1].text}`, "literal", tokens[0].index);
  const short = shorten(compactText(tokens));
  return short ? say`the result of ${code(short, null, tokens[0].index)}` : say`the result of the expression on the right`;
}

function readLineShape(tokens) {
  const text = tokens.map((t) => t.text).join("");
  if (/^Console\.ReadLine\(\)$/.test(text)) return { conversion: null };
  const m = /^(int|double|decimal|long)\.Parse\(Console\.ReadLine\(\)\)$/.exec(text);
  if (m) return { conversion: m[1] };
  const c = /^Convert\.ToInt32\(Console\.ReadLine\(\)\)$/.exec(text);
  if (c) return { conversion: "int" };
  return null;
}

const NO_INPUT_NOTE = say`Explain reads the code without running it, so nothing is read here. To try it with Run, type the lines into Program input first: Run gives the program that text as its input, and there is no typing while it runs.`;
const NO_KEY_NOTE = say`Run gives a program its input before it runs, so there is no key to press: ${code("Console.ReadKey()", "identifier")} isn't supported there.`;

// The first bracket in a statement that is never closed, or null.
function unclosedBracket(tokens) {
  const stack = [];
  for (const t of tokens) {
    if (t.type !== "punctuation") continue;
    if ("([{".includes(t.text)) stack.push(t);
    else if (")]}".includes(t.text)) stack.pop();
  }
  return stack[0] || null;
}

function stillBeingWritten(problem) {
  const message = problem.message;
  return say`Still being written: ${message.charAt(0).toLowerCase()}${message.slice(1)}`;
}

function textProblem(item) {
  return item.problems.find((p) => p.kind === "unterminatedString" || p.kind === "unclosed") || null;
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

// A header written without braces: its body is the single statement after
// the ) on the same line, or the next statement when the line ends at ).
// Returns { kind: "same-line" | "next-line" | "empty", body } or null.
function bracelessBody(item, ctx, rest) {
  if (item.terminated && rest.length === 1 && rest[0].text === ";") return { kind: "empty" };
  if (item.terminated && rest.length) return { kind: "same-line" };
  if (!item.terminated && item.implicitEnd && !rest.length) {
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

const COMPARISONS = new Set(["==", "!=", "<", ">", "<=", ">="]);
const isBooleanLiteral = (tokens) => tokens.length === 1 && (tokens[0].text === "true" || tokens[0].text === "false");

// What makes a condition true or false, for the condition actually written.
function conditionDetails(cond, ctx) {
  const top = topLevel(cond);
  const details = [];
  const comparison = top.find((t) => t.type === "operator" && COMPARISONS.has(t.text));
  const isText = (t) => t && (t.type === "string" || (t.type === "identifier" && knownType(resolveName(ctx, t.text, t.start).decl) === "string"));
  if (comparison && (comparison.text === "==" || comparison.text === "!=") && top.some((t, i) => isText(t) && Math.abs(i - top.indexOf(comparison)) === 1)) {
    details.push(say`${code(comparison.text, "operator", comparison.index)} compares two strings by their text, and gives ${code("true", "literal")} or ${code("false", "literal")}.`);
  } else if (comparison) {
    details.push(say`${code(comparison.text, "operator", comparison.index)} compares two values and gives ${code("true", "literal")} or ${code("false", "literal")}.`);
  }
  const and = top.some((t) => t.text === "&&");
  const or = top.some((t) => t.text === "||");
  if (and || or) details.push(say`${and ? say`${code("&&", "operator")} is true only when both sides are true` : ""}${and && or ? "; " : ""}${or ? say`${code("||", "operator")} is true when at least one side is` : ""}.`);
  if (top[0]?.text === "!" && !comparison && !and && !or) details.push(say`${code("!", "operator", top[0].index)} turns ${code("true", "literal")} into ${code("false", "literal")} and the other way round.`);
  if (cond.length === 1 && cond[0].type === "identifier" && knownType(resolveName(ctx, cond[0].text, cond[0].start).decl) === "bool") {
    details.push(say`${ref(cond[0], "identifier")} is a ${code("bool", "type")} variable, so its value is the condition.`);
  }
  return details;
}

// "5" + 1 is "51": a top-level + with a string literal on either side.
function textJoinNote(tokens) {
  const top = topLevel(tokens);
  const joins = top.some((t, i) => t.type === "operator" && t.text === "+" && i > 0 && (top[i - 1].type === "string" || top[i + 1]?.type === "string"));
  return joins ? say`Because one side of ${code("+", "operator")} is a ${code("string", "type")}, ${code("+", "operator")} joins the two into one piece of text instead of adding numbers: ${code('"5" + 1', null)} gives ${code('"51"', "literal")}.` : null;
}

function startingWith(value, tokens) {
  const numeric = tokens.length === 1 ? tokens[0].type === "number" : tokens.length === 2 && tokens[0].text === "-" && tokens[1].type === "number";
  if (numeric) return say`starting at ${value}`;
  if (value.code !== undefined) return say`with the starting value ${value}`;
  return say`starting with ${value}`;
}

// A literal C# won't convert to the declared type without help. Only single
// literals are checked; ranges (byte b = 300) are not.
const VALUE_TYPES = new Set([...INTEGRAL, ...FLOATING, "bool", "char"]);
const NUMERIC = new Set([...INTEGRAL, ...FLOATING]);
const LITERAL_NAMES = { string: "text (a string)", char: "a character (a char)", bool: "a bool", double: "a double", float: "a float", decimal: "a decimal" };

function literalMismatch(typeKey, value) {
  const signed = value.length === 2 && value[0].text === "-" && value[1].type === "number";
  if (value.length !== 1 && !signed) return null;
  const t = value[value.length - 1];
  let lit = null;
  if (t.type === "string") lit = "string";
  else if (t.type === "char") lit = "char";
  else if (t.type === "number") lit = literalNumberType(t);
  else if (t.text === "true" || t.text === "false") lit = "bool";
  else if (t.text === "null") lit = "null";
  if (!lit || !TYPE_INFO[typeKey] || typeKey === "object" || typeKey === "var" || lit === typeKey) return null;
  if (lit === "null") return VALUE_TYPES.has(typeKey) ? { kind: "null", lit } : null;
  if (lit === "char" && NUMERIC.has(typeKey)) return null;
  if (lit === "double" && (typeKey === "float" || typeKey === "decimal")) return { kind: "suffix", lit, suffix: typeKey === "float" ? "F" : "M" };
  if (FLOATING.has(lit) && INTEGRAL.has(typeKey)) return { kind: "fraction", lit };
  if (NUMERIC.has(lit) && NUMERIC.has(typeKey)) return null;
  return { kind: "type", lit };
}

function mismatchResult(mismatch, value, name, typeKey, parts, whole) {
  const t = value[value.length - 1];
  const shown = code(value.map((v) => v.text).join(""), "literal", value[0].index);
  let quick;
  const details = [];
  if (mismatch.kind === "null") {
    quick = say`${ref(name, "identifier")} is ${article(typeKey)}, which always holds a value, so it can't be ${code("null", "literal")}. C# reports an error.`;
    details.push(say`To allow ${code("null", "literal")}, declare it as ${code(`${typeKey}?`, "type")} (a nullable ${code(typeKey, "type")}).`);
  } else if (mismatch.kind === "suffix") {
    quick = say`${shown} is a ${code("double", "type")} literal, and C# won't store it in ${article(typeKey)} automatically, so this is an error. Write ${code(`${t.text}${mismatch.suffix}`, "literal")}: the ${code(mismatch.suffix, "literal")} suffix makes it ${article(typeKey)} literal.`;
  } else if (mismatch.kind === "fraction") {
    quick = say`${shown} has a fractional part, but ${ref(name, "identifier")} is ${article(typeKey)}, which holds only whole numbers. C# won't drop the fraction automatically, so this is an error.`;
    details.push(say`Write a whole number, or convert on purpose with a cast: ${code(`(${typeKey})${t.text}`, "type")} drops the fraction (it gives ${code(String(Math.trunc(Number(t.text.replace(/[dD_]/g, "")))), "literal")}).`);
  } else {
    quick = say`${shown} is ${LITERAL_NAMES[mismatch.lit] || article(mismatch.lit)}, but ${ref(name, "identifier")} is ${article(typeKey)}. C# doesn't convert between these automatically, so this is an error.`;
    if (mismatch.lit === "string" && INTEGRAL.has(typeKey) && /^"-?\d+"$/.test(t.text)) details.push(say`Quotes make text. Write the number without them: ${code(t.text.slice(1, -1), "literal")}.`);
    if (mismatch.lit === "string" && typeKey === "char") details.push(say`A ${code("char", "type")} uses single quotes: ${code(`'${t.text.slice(1, -1).charAt(0) || "a"}'`, "literal")}.`);
    if (mismatch.lit === "char" && typeKey === "string") details.push(say`A ${code("string", "type")} uses double quotes: ${code(`"${t.text.slice(1, -1)}"`, "literal")}.`);
  }
  return { state: "malformed", parts, quick, whole, details };
}

// Where a scope ends: the line of its closing }, or for a loop without
// braces, the end of its one body statement. Null when it hasn't ended yet.
function scopeEnding(scopeId, ctx, m) {
  const close = closeItemOf(ctx.items[scopeId], ctx);
  if (close) return { end: close.end, line: close.startLine };
  for (const [body, owner] of m.loopOwners) if (owner === scopeId) return { end: ctx.items[body].end, line: ctx.items[body].endLine };
  return null;
}

// A name ISeeCode can't find: one declared in a block that has already
// ended, or none at all.
function undeclaredNote(name, ctx) {
  const m = scopeModel(ctx);
  const ended = m.decls.filter((d) => {
    if (d.name !== name.text || d.kind === "field" || d.kind === "parameter" || d.offset > name.start || d.scope === "top") return false;
    const ending = scopeEnding(d.scope, ctx, m);
    return Boolean(ending && ending.end <= name.start);
  }).pop();
  if (ended) {
    const ending = scopeEnding(ended.scope, ctx, m);
    return say`${ref(name, "identifier")} was declared on line ${ended.line}, ${ended.kind === "for" || ended.kind === "foreach" ? "in a loop" : "inside a block"} that ends on line ${ending.line}, so it doesn't exist here: C# reports an error (the name does not exist in the current context). Declare it before that ${ended.kind === "for" || ended.kind === "foreach" ? "loop" : "block"} if both places need it.`;
  }
  return say`ISeeCode can't see a declaration of ${ref(name, "identifier")}. In C# it must be declared (for example ${code(`int ${name.text};`, "type")}) before it is used.`;
}

// A local declared without a value and read before anything could give it
// one. Only reported when no token between the declaration and the use
// mentions the name, no method body mentions it (a local function can
// assign it), and there is no lambda.
function unassignedUse(item, ctx) {
  const m = scopeModel(ctx);
  if (ctx.tokens.some((t) => t.text === "=>")) return null;
  const inMethodBody = (text, own) => m.methods.some((x) => {
    if (x.item === own) return false;
    const header = ctx.items[x.item];
    const close = header ? closeItemOf(header, ctx) : null;
    return close && ctx.tokens.some((t) => t.text === text && t.start >= header.end && t.end <= close.start);
  });
  const sig = ctx.sig(item);
  for (let i = 0; i < sig.length; i += 1) {
    const t = sig[i];
    if (t.type !== "identifier") continue;
    const prev = sig[i - 1];
    const next = sig[i + 1];
    if (prev && (prev.text === "." || prev.text === "out" || prev.text === "ref")) continue;
    if (next && (next.text === "(" || (next.text === "=" && next.type === "operator"))) continue;
    if (next && next.text === ":" && prev && (prev.text === "(" || prev.text === ",")) continue;
    const r = resolveName(ctx, t.text, t.start);
    if (r.status !== "local" || r.decl.value.length || r.decl.method !== m.nearestMethod(item)) continue;
    const declItem = ctx.items[r.decl.item];
    if (!declItem || declItem.id === item.id) continue;
    const between = ctx.tokens.filter((x) => x.start >= declItem.end && x.end <= t.start);
    if (between.some((x) => x.text === t.text) || inMethodBody(t.text, r.decl.method)) continue;
    return { token: t, decl: r.decl };
  }
  return null;
}

// The loop (or, for break, switch) a break or continue belongs to: the
// nearest enclosing for, foreach, while or do, without crossing a method.
function enclosingLoop(item, ctx, allowSwitch) {
  const words = ["for", "foreach", "while", "do", ...(allowSwitch ? ["switch"] : [])];
  const isLoop = (it) => words.includes(ctx.sig(it)[0]?.text);
  const prev = neighbour(item, ctx, -1);
  if (prev && prev.kind === "statement" && !prev.terminated && prev.implicitEnd && prev.endLine < item.startLine && isLoop(prev)) return { loop: prev, braceless: true };
  const m = scopeModel(ctx);
  let boundary = false;
  for (const id of m.ancestors(item)) {
    const it = ctx.items[id];
    if (isLoop(it)) return boundary ? { loop: null, crossedMethod: true } : { loop: it, braceless: false };
    if (m.methodByItem.has(id)) boundary = true;
  }
  return { loop: null, crossedMethod: false };
}

// ---------------------------------------------------------------------------

const comment = {
  id: "csharp.comment",
  conceptId: "comments",
  title: "Comment",
  kinds: ["comment"],
  coverage: { supported: ["// line comment", "/* block comment */", "/// XML documentation comment"], limitations: [] },
  match(item, ctx) {
    const token = ctx.sig(item)[0];
    const isDoc = token.text.startsWith("///");
    return {
      state: token.unterminated ? "incomplete" : "recognized",
      parts: [part(token, { role: "comment", label: "Comment", term: isDoc ? "XML documentation comment (///)" : token.commentStyle === "block" ? "Block comment between /* and */" : "Line comment starting with //" })],
      quick: token.unterminated ? say`This comment is still open. Close it with ${code("*/", "comment")}.` : say`A comment: a note for people reading the code. The compiler ignores it.`,
      whole: say`A comment.`,
      details: isDoc ? [say`${code("///", "comment")} comments document the code that follows and can appear in editor tooltips.`] : [],
    };
  },
  theory: [say`Comments explain intent and are ignored by the compiler. Punctuation inside a comment, such as ${code(";", "delimiter")} or ${code("}", "delimiter")}, has no effect.`],
  example: { code: "// Player's score\nint score = 0;", note: "The comment explains the line below." },
  commonMistakes: [{ mistake: say`Leaving a ${code("/*", "comment")} comment open.`, hint: say`Everything up to the next ${code("*/", "comment")} becomes part of the comment.` }],
  lessonRefs: ["code-structure"],
  verification: [{ source: "// hi", expect: { state: "recognized", quick: "A comment: a note for people reading the code. The compiler ignores it." } }],
};

const usingDirective = {
  id: "csharp.using",
  conceptId: "program-structure",
  title: "using directive",
  kinds: ["statement"],
  coverage: { supported: ["using System;", "using System.Collections.Generic;", "using static System.Math;"], limitations: ["using statements for disposing resources, aliases and global using are not explained yet."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const usingTok = c.accept("using");
    if (!usingTok || c.is("(") || c.is("var")) return null;
    const staticTok = c.accept("static");
    const nameTokens = c.rest();
    if (nameTokens.some((t) => t.text === "=")) return null;
    const ns = textOf(nameTokens, ctx.source);
    const parts = [
      part(usingTok, { role: "keyword", label: "Directive", term: "using directive: lets this file use the names in a namespace without writing it each time" }),
      staticTok && part(staticTok, { role: "keyword", label: "Modifier", term: "using static: lets this file use a type's static members without the type name" }),
      nameTokens.length && part(nameTokens, staticTok ? { role: "type", label: "Type", term: `The type ${ns}` } : { role: "identifier", label: "Namespace", term: `Namespace ${ns}: a named group of types` }),
      semi && terminatorPart(semi, "using directive"),
    ];
    if (!nameTokens.length || !semi) return { state: "incomplete", parts, quick: nameTokens.length ? say`End the directive with ${code(";", "delimiter")}.` : say`Name the namespace, for example ${code("using System;", "keyword")}.`, whole: say`An unfinished using directive.`, details: [] };
    const notInstall = say`A using directive doesn't install, download or run anything. It only lets this file write shorter names; the types must already be available to the project (${code("System", "identifier")} is part of .NET).`;
    if (staticTok) {
      return { state: "recognized", parts, quick: say`Lets this file use the static members of ${refTokens(nameTokens, "type", ctx.source)} without writing the type name.`, whole: say`A ${term("using static directive")}.`, details: [notInstall], coverageNote: true };
    }
    return {
      state: "recognized",
      parts,
      quick: ns === "System"
        ? say`Lets this file write ${code("Console", "type")} instead of ${code("System.Console", "type")}.`
        : say`Lets this file use the names in the ${refTokens(nameTokens, "identifier", ctx.source)} namespace without the prefix.`,
      whole: say`A ${term("using directive")}.`,
      details: [notInstall, say`Newer project templates enable common usings automatically (“implicit usings”), so you may not see this line in every program.`],
    };
  },
  theory: [say`A ${term("namespace")} groups related types. ${code("System", "identifier")} contains ${code("Console", "type")}.`],
  example: { code: "using System;\n\nConsole.WriteLine(\"Hi\");", note: "Console comes from the System namespace." },
  commonMistakes: [{ mistake: say`Thinking ${code("using", "keyword")} loads a library.`, hint: say`It only shortens names. A library that isn't part of the project still has to be added to it.` }],
  lessonRefs: ["program-structure"],
  verification: [{ source: "using System;", expect: { state: "recognized", quick: "Lets this file write Console instead of System.Console." } }],
};

const typeDeclaration = {
  id: "csharp.type-declaration",
  conceptId: "program-structure",
  title: "namespace or class",
  kinds: ["header", "statement"],
  coverage: { supported: ["namespace Demo {", "namespace Demo;", "class Program {", "public static class Helpers {"], limitations: ["Fields are explained briefly; properties, constructors, inheritance and interfaces are not taught yet."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const modifiers = [];
    while ((c.isType("keyword") && MODIFIERS.has(c.peek().text)) || c.is("partial")) modifiers.push(c.next());
    const kw = c.accept("namespace") || c.accept("class") || c.accept("struct") || c.accept("record");
    if (!kw) return null;
    const nameTokens = c.until(["{", ":"]);
    const rest = c.rest();
    const name = nameTokens.filter((t) => t.type === "identifier").map((t) => t.text).join(".");
    const parts = [
      ...modifiers.map((m) => part(m, { role: "keyword", label: "Modifier", term: m.text === "static" ? "static class: holds only static members; no objects of it are created" : `Modifier ${m.text}` })),
      part(kw, { role: "keyword", label: "Keyword", term: kw.text === "namespace" ? "namespace: a named group for types" : `${kw.text}: declares a type` }),
      nameTokens.length && part(nameTokens, { role: kw.text === "namespace" ? "identifier" : "type", label: kw.text === "namespace" ? "Namespace name" : "Type name", term: kw.text === "namespace" ? `Names the namespace ${name}` : `Names the ${kw.text} ${name}: a new type` }),
      ...rest.filter((t) => t.text === "{").map((t) => part(t, { role: "delimiter", label: "Body starts", term: `Opening brace: the ${kw.text} body starts here` })),
      semi && terminatorPart(semi, "file-scoped namespace declaration"),
    ];
    if (!name) return { state: "incomplete", parts, quick: say`Name the ${ref(kw, "keyword")}.`, whole: say`An unfinished declaration.`, details: [] };
    if (kw.text === "namespace" && semi) {
      return { state: "recognized", parts, quick: say`Puts everything in this file into the namespace ${code(name, "identifier")}.`, whole: say`A ${term("file-scoped namespace")} declaration.`, details: [] };
    }
    if (item.kind !== "header") return { state: "incomplete", parts, quick: say`Add ${code("{", "delimiter")} to start the ${kw.text} body.`, whole: say`An unfinished declaration.`, details: [] };
    const closeItem = closeItemOf(item, ctx);
    const hasBase = rest.some((t) => t.text === ":");
    return {
      state: "recognized",
      parts,
      quick: kw.text === "namespace"
        ? say`Starts the namespace ${code(name, "identifier")}, a named group for the types inside it.`
        : say`Declares a ${kw.text} called ${code(name, "type")}; its members go inside the braces.`,
      whole: say`A ${term(kw.text === "namespace" ? "namespace declaration" : "type declaration")}.`,
      details: [
        kw.text === "class" ? say`A ${term("class")} is a type. Its ${term("members")} (methods and fields) can use each other in any order. In a classic C# program, the ${code("Main", "identifier")} method lives inside a class; programs that use top-level statements don't write one.` : null,
        hasBase ? say`The part after ${code(":", "operator")} (a base class or interface) isn't explained by ISeeCode yet.` : null,
        closeItem ? say`Its body ends at the ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`,
      ].filter(Boolean),
      block: { title: `${kw.text} ${name}` },
      coverageNote: (kw.text !== "namespace" && kw.text !== "class") || hasBase,
    };
  },
  theory: [say`A ${term("class")} groups data and methods. A ${term("namespace")} groups classes.`],
  example: { code: "namespace Demo {\n    class Program {\n        static void Main() {\n        }\n    }\n}", note: "A classic layout: namespace → class → Main method." },
  commonMistakes: [{ mistake: say`Writing statements directly in a class body, outside any method.`, hint: say`Inside a class, statements such as ${code("Console.WriteLine(…);", "identifier")} go inside a method.` }],
  lessonRefs: ["program-structure"],
  verification: [
    { source: "class Program {\n}", expect: { state: "recognized", quick: "Declares a class called Program; its members go inside the braces." } },
    { source: "namespace Demo;", expect: { state: "recognized", quick: "Puts everything in this file into the namespace Demo." } },
  ],
};

const PARAM_MODIFIER_TERMS = {
  params: "params: the caller can pass any number of arguments here (they arrive as an array)",
  ref: "ref: the method works on the caller's own variable, not a copy",
  out: "out: the method must give this variable a value for the caller",
  in: "in: passed by reference but read-only",
  this: "this: makes the method an extension method",
};

const VALID_MAIN_RETURNS = new Set(["void", "int", "Task", "Task<int>"]);

const methodDeclaration = {
  id: "csharp.method",
  conceptId: "functions",
  title: "Method declaration",
  kinds: ["header", "statement"],
  coverage: {
    supported: ["static void Main(string[] args) {", "static void Main() {", "static int Add(int a, int b) {", "public static void Greet(string name, string greeting = \"Hi\") {"],
    limitations: ["Generic methods and expression-bodied methods (=>) are not taught yet.", "ref, out, in and params parameters are named, but calls to such methods aren't checked."],
  },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const modifiers = [];
    while (c.isType("keyword") && MODIFIERS.has(c.peek().text)) modifiers.push(c.next());
    const returnType = c.is("void") ? { tokens: [c.next()], text: "void", key: "void" } : parseType(c);
    if (!returnType) return null;
    const name = c.acceptType("identifier");
    if (!name || !c.is("(")) return null;
    const open = c.next();
    const paramTokens = [];
    for (let depth = 0; !c.atEnd(); ) {
      if (c.is(")") && depth === 0) break;
      const t = c.next();
      if (t.type === "punctuation" && t.text === "(") depth += 1;
      if (t.type === "punctuation" && t.text === ")") depth -= 1;
      paramTokens.push(t);
    }
    const close = c.accept(")");
    const brace = c.accept("{");
    if (!c.atEnd()) return null;

    const isMain = name.text === "Main";
    const closeItem = closeItemOf(item, ctx);
    const params = [];
    const paramParts = [];
    let paramsOk = true;
    const groups = splitTopLevel(paramTokens);
    groups.forEach((group, gi) => {
      const pc = new Cursor(group);
      const mods = [];
      while (pc.peek() && PARAM_MODIFIER_TERMS[pc.peek().text]) mods.push(pc.next());
      const pType = parseType(pc);
      const pName = pc.acceptType("identifier");
      const eq = pc.accept("=");
      const def = eq ? pc.rest() : [];
      if (!pType || !pName || (eq && !def.length) || !pc.atEnd()) paramsOk = false;
      paramParts.push(...mods.map((m) => part(m, { role: "keyword", label: "Modifier", term: PARAM_MODIFIER_TERMS[m.text] })));
      if (pType) paramParts.push(...typeParts(pType, "Parameter type"));
      if (pName) {
        params.push({ token: pName, hasDefault: Boolean(eq), def, type: pType });
        paramParts.push(part(pName, { role: "identifier", label: "Parameter", term: eq ? `Parameter ${pName.text}: an optional parameter; it receives the caller's argument, or its default value when the call leaves it out` : `Parameter ${pName.text}: receives a value (an argument) when the method is called` }));
      }
      if (eq) {
        paramParts.push(part(eq, { role: "operator", label: "Default", term: `Gives ${pName ? pName.text : "the parameter"} a default value, making it optional` }), ...exprParts(def, ctx));
      }
      if (gi < groups.length - 1) {
        const comma = paramTokens[paramTokens.indexOf(group[group.length - 1]) + 1];
        if (comma && comma.text === ",") paramParts.push(part(comma, { role: "delimiter", label: "Separator", term: "Comma separating parameters" }));
      }
    });
    ctx.declare({ name: name.text, kind: "function", line: item.startLine, offset: item.start, params: params.map((p) => p.token.text) });
    const isVoid = returnType.text === "void";
    const isStatic = modifiers.some((m) => m.text === "static");
    const parts = [
      ...modifiers.map((m) => part(m, { role: "keyword", label: "Modifier", term: m.text === "static" ? "static: belongs to the class itself, so no object is needed to call it" : `Access modifier ${m.text}` })),
      part(returnType.tokens, { role: "type", label: "Return type", term: isVoid ? "void: this method gives back no value" : `${(TYPE_INFO[returnType.text] || [null, returnType.text])[1]}; the type of value the method gives back` }),
      part(name, { role: "identifier", label: "Method name", term: isMain ? "Main: where a classic C# program starts" : `Names the method ${name.text}` }),
      part([open, close].filter(Boolean), { role: "delimiter", label: "Parameter list", term: params.length ? "Parentheses holding the parameters" : "Empty parentheses: no parameters" }),
      ...paramParts,
      brace && part(brace, { role: "delimiter", label: "Body starts", term: "Opening brace: the method body starts here" }),
    ];
    if (item.kind !== "header" || !close) {
      return { state: "incomplete", parts, quick: close ? say`Add ${code("{", "delimiter")} to start the body of ${ref(name, "identifier")}.` : say`List the parameters and close with ${code(")", "delimiter")}.`, whole: say`An unfinished method header.`, details: [] };
    }
    if (!paramsOk) {
      return { state: "malformed", parts, quick: say`Each parameter needs a type and a name, such as ${code("int count", "type")}, separated by commas.`, whole: say`A method header with an unclear parameter list.`, details: [] };
    }
    const firstDefault = params.findIndex((p) => p.hasDefault);
    if (firstDefault >= 0 && params.slice(firstDefault).some((p) => !p.hasDefault)) {
      const req = params.slice(firstDefault).find((p) => !p.hasDefault);
      return { state: "malformed", parts, quick: say`${ref(req.token, "identifier")} has no default value but comes after the optional parameter ${ref(params[firstDefault].token, "identifier")}. In C#, optional parameters must come after all required ones.`, whole: say`Parameter order matters for optional parameters.`, details: [] };
    }
    const paramPhrase = params.length ? say` It takes ${list(params.map((p) => ref(p.token, "identifier")))} as ${params.length === 1 ? "a parameter" : "parameters"}.` : "";
    const details = [];
    let missingReturn = null;
    const validMainParams = params.length === 0 || (params.length === 1 && params[0].type && params[0].type.text === "string[]");
    const entryPoint = isMain && isStatic && VALID_MAIN_RETURNS.has(returnType.text) && validMainParams;
    if (isMain && !entryPoint) {
      details.push(!isStatic
        ? say`To be the program's entry point, ${code("Main", "identifier")} must be ${code("static", "keyword")}. Without it, this is an ordinary method called Main, and the program has no starting point unless another one exists.`
        : say`An entry point ${code("Main", "identifier")} is ${code("static", "keyword")}, returns ${code("void", "type")} or ${code("int", "type")} (or a Task, with async), and takes either nothing or ${code("string[] args", "type")}. With this signature it is an ordinary method called Main, not the entry point.`);
    } else if (isMain) {
      details.push(params.length
        ? say`${code("Main", "identifier")} is the entry point of a classic C# program. Its parameter ${ref(params[0].token, "identifier")} receives the command-line arguments (an empty array if there are none).`
        : say`${code("Main", "identifier")} is the entry point of a classic C# program. This one takes no parameters, so it doesn't use command-line arguments; both forms are valid.`);
      if (returnType.text === "int") details.push(say`Returning ${code("int", "type")} lets ${code("Main", "identifier")} hand an exit code to the operating system; ${code("0", "literal")} usually means success.`);
    } else {
      details.push(say`Declaring a method does not run it; ${code(`${name.text}(${params.map(() => "…").join(", ")})`, "identifier")} calls it, passing one ${term("argument")} for each ${term("parameter")}.`);
      details.push(isVoid
        ? say`${code("void", "type")} means ${ref(name, "identifier")} gives back no value: a call to it is a statement on its own, and can't be stored, as in ${code(`int x = ${name.text}(…);`, "type")}.`
        : say`${ref(name, "identifier")} must give back ${article(returnType.text)} with ${code("return", "keyword")} on every path through its body.`);
      if (!isVoid && closeItem) {
        const bodyTokens = ctx.tokens.filter((t) => t.start >= item.end && t.end <= closeItem.start && t.type !== "whitespace" && t.type !== "newline" && t.type !== "comment");
        const exits = bodyTokens.some((t) => t.text === "return" || t.text === "throw") || /while\s*\(\s*true\s*\)|for\s*\(\s*;\s*;\s*\)/.test(ctx.source.slice(item.end, closeItem.start));
        if (!exits) {
          missingReturn = bodyTokens.length
            ? say`${ref(name, "identifier")} must give back ${article(returnType.text)}, but its body has no ${code("return", "keyword")} statement. C# reports an error (not all code paths return a value).`
            : null;
          details.push(bodyTokens.length
            ? say`Add ${code("return", "keyword")} followed by ${article(returnType.text)} value, for example at the end of the body.`
            : say`The body is empty so far. C# requires a ${code("return", "keyword")} with ${article(returnType.text)} value before the closing ${code("}", "delimiter")}.`);
        }
      }
      if (params.some((p) => p.hasDefault)) details.push(say`${list(params.filter((p) => p.hasDefault).map((p) => ref(p.token, "identifier")))} ${params.filter((p) => p.hasDefault).length === 1 ? "is an" : "are"} ${term("optional parameter")}${params.filter((p) => p.hasDefault).length === 1 ? "" : "s"}: a call can leave ${params.filter((p) => p.hasDefault).length === 1 ? "it" : "them"} out, and the default value is used.`);
      const others = scopeModel(ctx).methods.filter((x) => x.name === name.text && x.item !== item.id && x.classItem === scopeModel(ctx).methodByItem.get(item.id)?.classItem && !x.isLocal);
      if (others.length) details.push(say`There ${others.length === 1 ? "is another method" : `are ${others.length} other methods`} named ${ref(name, "identifier")} (line ${linesOf(others)}). C# allows this (${term("overloading")}) when the parameter lists differ; a call is matched by its arguments.`);
    }
    details.push(closeItem ? say`The body ends at the ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`);
    if (missingReturn) return { state: "malformed", fn: { name: name.text, isMain: entryPoint, returnType: returnType.text }, parts, quick: missingReturn, whole: say`A ${term("method declaration")} whose body never returns a value.`, details, block: undefined };
    return {
      state: "recognized",
      fn: { name: name.text, isMain: entryPoint, returnType: returnType.text },
      parts,
      quick: entryPoint
        ? say`Starts the ${code("Main", "identifier", name.index)} method, where the program begins running.`
        : isMain
          ? say`Declares a method called ${ref(name, "identifier")}, but this signature doesn't make it the program's starting point.`
          : isVoid
            ? say`Declares a method called ${ref(name, "identifier")} that does not return a value.${paramPhrase}`
            : say`Declares a method called ${ref(name, "identifier")} that returns ${(TYPE_INFO[returnType.text] || [article(returnType.text)])[0]} value.${paramPhrase}`,
      whole: say`A ${term("method declaration")}: modifiers, return type, name, parameters, then a body.`,
      details,
    };
  },
  theory: [
    say`A ${term("method")} is a named block of code that belongs to a class. Its header lists the ${term("return type")}, ${term("name")} and ${term("parameters")}.`,
    say`Each parameter has a type. A call gives one ${term("argument")} per parameter, in order, unless a parameter has a default value or the argument is named (${code("greeting: \"Hi\"", "identifier")}).`,
  ],
  example: { code: "static int Add(int a, int b) {\n    return a + b;\n}", note: "a and b are parameters; Add(2, 3) passes arguments 2 and 3." },
  commonMistakes: [
    { mistake: say`Lower-case ${code("main", "identifier")}.`, hint: say`C# names are case-sensitive; the entry point is ${code("Main", "identifier")}.` },
    { mistake: say`Leaving out a parameter's type: ${code("static int Add(a, b)", "type")}.`, hint: say`Every C# parameter needs a type: ${code("static int Add(int a, int b)", "type")}.` },
  ],
  lessonRefs: ["functions", "program-structure"],
  verification: [
    { source: "static void Main(string[] args) {\n}", expect: { state: "recognized", quick: "Starts the Main method, where the program begins running." } },
    { source: "static int Add(int a, int b) {\n}", expect: { state: "recognized", quick: "Declares a method called Add that returns a whole-number value. It takes a and b as parameters." } },
    { source: "static void Greet(string name, string greeting = \"Hi\") {\n}", expect: { state: "recognized", labels: { greeting: "Parameter", "=": "Default", '"Hi"': "Literal" } } },
    { source: "static void F(int a = 1, int b) {\n}", expect: { state: "malformed" } },
  ],
};

// Does a declaration clash with another local or parameter of the same
// method (C#: a nested block can't reuse a name from an enclosing one)?
function declarationConflict(decl, ctx) {
  const others = conflictsOf(ctx, decl);
  const earlier = others.filter((d) => d.offset < decl.offset).sort((a, b) => a.offset - b.offset)[0];
  if (earlier) return { earlier };
  const enclosingLater = others.find((d) => d.offset > decl.offset && scopeEncloses(ctx, d.scope, decl.scope));
  return enclosingLater ? { enclosingLater } : null;
}

function conflictResult(name, decl, conflict, parts, ctx) {
  if (conflict.earlier) {
    const e = conflict.earlier;
    if (e.kind !== "parameter" && scopeEncloses(ctx, decl.scope, e.scope)) {
      return {
        state: "malformed",
        parts,
        quick: say`${ref(name, "identifier")} is also declared in an inner block (line ${e.line}). This declaration's scope is its whole block, including that inner block, so C# reports a clash. Use a different name.`,
        whole: say`Reusing a local name in a block nested inside its scope is a compile error in C#.`,
        details: [say`Two blocks side by side (not one inside the other) may each declare their own ${ref(name, "identifier")}.`],
      };
    }
    const where = e.kind === "parameter"
      ? say`as a parameter of this method (line ${e.line})`
      : e.scope !== decl.scope
        ? say`in an enclosing block on line ${e.line}`
        : say`on line ${e.line}`;
    return {
      state: "malformed",
      parts,
      quick: say`${ref(name, "identifier")} is already declared ${where}. C# doesn't allow a second local variable with that name here; to change it, write ${code(`${name.text} = …;`, "identifier")}.`,
      whole: say`Reusing a local name in the same block, or in a block nested inside it, is a compile error in C#.`,
      details: [say`Unlike C++ or JavaScript, C# doesn't let an inner block hide a local variable or parameter of the same method. Two blocks side by side (not one inside the other) may each declare their own ${ref(name, "identifier")}.`],
    };
  }
  const l = conflict.enclosingLater;
  return {
    state: "malformed",
    parts,
    quick: say`An enclosing block also declares ${ref(name, "identifier")} (line ${l.line}). That variable's scope is its whole block, including this line, so C# reports a clash even though it is written later. Use a different name.`,
    whole: say`Reusing a local name in a nested block is a compile error in C#.`,
    details: [],
  };
}

function constantProblem(value, ctx) {
  for (let i = 0; i < value.length; i += 1) {
    const t = value[i];
    if (t.type === "keyword" && t.text === "new") return say`${code("new", "keyword")} creates an object when the program runs`;
    if (t.type === "identifier" && value[i + 1]?.text === "(" && t.text !== "nameof") return say`${ref(t, "identifier")}${code("(…)", null)} is a method call, which runs only when the program runs`;
    if (t.type === "identifier" && value[i - 1]?.text !== ".") {
      const r = resolveName(ctx, t.text, t.start);
      if (["local", "parameter", "for", "foreach"].includes(r.status)) return say`${ref(t, "identifier")} is a variable, whose value is known only when the program runs`;
    }
  }
  return null;
}

const declaration = {
  id: "csharp.variable-declaration",
  conceptId: "variables.declaration",
  title: "Variable declaration",
  kinds: ["statement"],
  coverage: {
    supported: ["int age = 45;", "int age;", "int a = 1, b = 2;", "string name = \"Ana\";", "var total = 10;", "const int Max = 5;", "string name = Console.ReadLine();", "int age = int.Parse(Console.ReadLine());", "int[] nums = { 1, 2, 3 };", "static int count = 0; (a field)", "static readonly int Limit = 3; (a field)"],
    limitations: ["Nullable reference warnings are not explained.", "Definite assignment is checked only in simple cases: a variable read in its own starting value, or read when no line between its declaration and the use mentions it.", "Only a single literal is checked against the declared type, and number ranges (byte b = 300) are not checked."],
  },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const modifiers = [];
    while (c.isType("keyword") && MODIFIERS.has(c.peek().text)) modifiers.push(c.next());
    const type = parseType(c);
    if (!type) return null;
    const name = c.acceptType("identifier");
    const constTok = modifiers.find((m) => m.text === "const");
    const parts = [
      ...modifiers.map((m) => part(m, {
        role: "keyword",
        label: m.text === "const" ? "Constant" : "Modifier",
        term: m.text === "const" ? "const: the value is fixed when the program is compiled and can never change"
          : m.text === "readonly" ? "readonly: this field can be given its value only in its declaration or in a constructor"
            : m.text === "static" ? "static: the field belongs to the class itself (one copy shared by the whole class)"
              : `Access modifier ${m.text}`,
      })),
      ...typeParts(type),
    ];
    const typeKey = type.tokens[0].text;
    // let x = 5; is JavaScript: C# has no type called let.
    if (type.tokens.length === 1 && typeKey === "let" && ![...scopeModel(ctx).classes.values()].some((x) => x.name === "let")) return null;
    if (!name) {
      if (!c.atEnd()) return null;
      return { state: "incomplete", parts, quick: say`${ref(type.tokens[0], "type")} is a type. Next, write a name for the variable.`, whole: say`A declaration needs a name.`, details: [] };
    }
    if (c.is("(")) return null;
    const m = scopeModel(ctx);
    if (splitTopLevel(body.slice(body.indexOf(name))).length > 1) {
      const several = severalDeclarators({ item, ctx, type, typeKey, modifiers, constTok, tail: body.slice(body.indexOf(name)), semi, parts });
      if (several) return several;
    }
    const decl = m.decls.find((d) => d.token.start === name.start) || null;
    const isField = decl?.kind === "field";
    ctx.declare({ name: name.text, kind: "variable", type: type.text, line: item.startLine, offset: name.start, scopeEnd: ctx.scopeEndOf(item), parent: item.parent, fn: enclosingFunction(item, ctx)?.name ?? null });
    parts.push(part(name, { role: "identifier", label: "Identifier", term: isField ? `Names a field of the class` : constTok ? "Names a local constant" : "Names a variable", conceptId: "identifiers" }));
    let eq = null;
    let value = [];
    if (c.is("=")) {
      eq = c.next();
      value = c.rest();
      parts.push(part(eq, { role: "operator", label: "Introduces initializer", term: "The = here introduces the initializer: the variable's starting value" }), ...exprParts(value, ctx));
    } else if (c.is(",")) {
      const sepParts = exprParts(c.rest(), ctx);
      return { state: "recognized", parts: [...parts, ...sepParts, semi && terminatorPart(semi, "declaration statement")], quick: say`Declares several ${type.text} variables, starting with ${ref(name, "identifier")}.`, whole: say`A declaration of more than one variable.`, details: [], coverageNote: true };
    } else if (!c.atEnd()) {
      return null;
    }
    if (semi) parts.push(terminatorPart(semi, "declaration statement"));

    const next = newDeclarationAfter(eq, value, ctx, CS_DECLARATION_STARTERS);
    if (next) return { state: "incomplete", parts: parts.filter((p) => p && p.start < next.start), quick: say`The declaration of ${ref(name, "identifier")} is still waiting for its starting value after ${code("=", "operator")}: line ${ctx.source.slice(0, next.start).split("\n").length} starts a new declaration.`, whole: say`An unfinished declaration.`, details: [], missing: "value" };
    if (eq && !value.length) return { state: "incomplete", parts, quick: say`The declaration of ${ref(name, "identifier")} is still being written: a starting value is needed after ${code("=", "operator")}.`, whole: say`An unfinished declaration.`, details: [], missing: "value" };
    const open = unclosedBracket(value);
    if (open && !semi) return { state: "incomplete", parts, quick: say`Still being written: this ${code(open.text, "delimiter")} needs its matching ${code({ "(": ")", "[": "]", "{": "}" }[open.text], "delimiter")}.`, whole: say`An unfinished declaration.`, details: [] };
    if (typeKey === "var" && isField) return { state: "malformed", parts, quick: say`${code("var", "type")} works only for local variables inside a method. A field needs its type written out, such as ${code(`int ${name.text}`, "type")}.`, whole: say`var can't declare a field.`, details: [] };
    if (typeKey === "var" && !eq) return { state: semi ? "malformed" : "incomplete", parts, quick: say`${code("var", "type")} needs a starting value so the compiler can work out the type.`, whole: say`An implicitly typed variable must be initialized.`, details: [] };
    if (constTok && !eq) return { state: semi ? "malformed" : "incomplete", parts, quick: say`A ${code("const", "keyword")} must be given its value where it is declared, for example ${code(`const ${type.text} ${name.text} = 10;`, "keyword")}.`, whole: say`A constant needs a value.`, details: [] };
    const localMods = !isField ? modifiers.filter((mod) => mod.text !== "const") : [];
    const inMethod = m.nearestMethod(item) !== null;
    if (localMods.length && inMethod) {
      return { state: "malformed", parts, quick: say`${list(localMods.map((mod) => ref(mod, "keyword")))} can't be used on a local variable inside a method. ${localMods.some((mod) => mod.text === "readonly") ? say`For a value that never changes here, use ${code("const", "keyword")}; ` : ""}modifiers like these belong on fields, declared directly in a class.`, whole: say`Local variables take no access or static modifiers.`, details: [] };
    }
    if (!semi && textProblem(item)) return { state: "incomplete", parts, quick: stillBeingWritten(textProblem(item)), whole: say`An unfinished declaration.`, details: [] };
    if (!semi) {
      return {
        state: "incomplete",
        parts,
        quick: eq ? say`Almost done: end the declaration with ${code(";", "delimiter")}.` : say`Declares a ${type.text} variable called ${ref(name, "identifier")}. Add ${code(";", "delimiter")}, or ${code("=", "operator")} and a starting value.`,
        whole: say`C# needs a semicolon at the end of a declaration.`,
        details: [],
        missing: "terminator",
      };
    }
    if (decl) {
      const conflict = declarationConflict(decl, ctx);
      if (conflict) return conflictResult(name, decl, conflict, parts, ctx);
    }
    if (constTok) {
      const problem = constantProblem(value, ctx);
      if (problem) return { state: "malformed", parts, quick: say`A ${code("const", "keyword")} needs a value the compiler knows, but ${problem}. Use an ordinary variable instead, or a constant value such as a literal.`, whole: say`A constant's value must be known when compiling.`, details: [] };
    }
    // Reading the variable in its own starting value: it has no value yet.
    // (Assigning to it there first, as in "int j = (j = 1);", is allowed.)
    const selfAt = value.findIndex((t) => t.type === "identifier" && t.text === name.text && value[value.indexOf(t) - 1]?.text !== ".");
    if (selfAt >= 0 && !isField && value[selfAt + 1]?.text !== "=") {
      return { state: "malformed", parts, quick: say`${ref(value[selfAt], "identifier")} is read in its own starting value, before it has a value. C# reports “use of unassigned local variable”.`, whole: say`A variable can't be read until it has been given a value.`, details: [say`Give it a value first, for example ${code(`${type.text} ${name.text} = 0;`, "type")}, or use a different name on the right.`] };
    }
    const mismatch = eq && !type.isArray && type.tokens.length === 1 ? literalMismatch(typeKey, value) : null;
    if (mismatch) return mismatchResult(mismatch, value, name, typeKey, parts, say`The whole statement is a ${term("variable declaration with initialization")}, but its value doesn't fit the type.`);

    const phrase = (TYPE_INFO[typeKey] || [article(type.text)])[0];
    const noun = constTok ? "constant" : isField ? "field" : "variable";
    const shape = readLineShape(value);
    const details = [];
    let quick;
    if (shape) {
      quick = shape.conversion
        ? say`When the program runs, waits for the user to type a line, converts it to ${shape.conversion === "int" || shape.conversion === "long" ? "a whole number" : "a number"} and stores it in ${ref(name, "identifier")}.`
        : say`When the program runs, waits for the user to type a line and stores the text in ${ref(name, "identifier")}.`;
    } else if (type.isArray) {
      quick = say`Creates an array called ${ref(name, "identifier")} holding ${code(type.tokens[0].text, "type")} values.`;
    } else if (!eq && isField) {
      quick = say`Creates ${phrase} ${noun} called ${ref(name, "identifier")}; until something assigns it, it holds the default value ${code(defaultValueOf(typeKey), "literal")}.`;
    } else if (!eq) {
      quick = say`Creates ${phrase} ${noun} called ${ref(name, "identifier")}, without giving it a starting value yet.`;
    } else if (typeKey === "var") {
      const v = valuePhrase(value, ctx);
      quick = say`Creates a variable called ${ref(name, "identifier")}, ${startingWith(v, value)}; ${code("var", "type")} lets the compiler work out its type.`;
    } else {
      const v = valuePhrase(value, ctx);
      quick = say`Creates ${phrase} ${noun} called ${ref(name, "identifier")}, ${startingWith(v, value)}.`;
    }
    if (eq && value.length === 1 && value[0].type !== "identifier" && !(value[0].type === "string" && value[0].text.startsWith("$"))) {
      details.push(say`${code(value[0].text, "literal", value[0].index)} is a ${term("literal")}, and here it is also the whole ${term("initializer")} expression; the statement as a whole is a ${term("declaration with initialization")}.`);
    }
    const joinNote = eq ? textJoinNote(value) : null;
    if (joinNote) details.push(joinNote);
    if (TYPE_INFO[typeKey] && typeKey !== "var") details.push(type.isArray ? say`${code(typeKey, "type")} is a C# keyword: ${TYPE_INFO[typeKey][1]}. Every element of ${ref(name, "identifier")} is ${article(typeKey)}.` : say`${code(typeKey, "type")} is a C# keyword: ${TYPE_INFO[typeKey][1]}. The type is fixed: ${ref(name, "identifier")} can only ever hold ${typeKey} values.`);
    if (typeKey === "var") {
      const inferred = decl ? decl.typeKey : null;
      details.push(inferred
        ? say`${code("var", "type")} doesn't mean “any type”: the compiler works out the type from the starting value (here ${code(inferred, "type")}) when it compiles, and ${ref(name, "identifier")} keeps that type. Storing a value of another type later is a compile error.`
        : say`${code("var", "type")} doesn't mean “any type”: the compiler works out one fixed type from the starting value when it compiles, and ${ref(name, "identifier")} keeps that type.`);
    }
    if (type.isArray) details.push(say`An array has a fixed number of elements; ${code(`${name.text}[0]`, "identifier")} is the first one (counting starts at 0).`);
    if (isField) {
      details.push(say`Declared directly in the class (not inside a method), this is a ${term("field")}: every method of the class can use it, wherever it is written.`);
      if (modifiers.some((mod) => mod.text === "static")) details.push(say`${code("static", "keyword")} means there is one ${ref(name, "identifier")} for the class itself, so static methods such as ${code("Main", "identifier")} can use it.`);
    }
    if (constTok) {
      details.push(say`${code("const", "keyword")} means ${ref(name, "identifier")} is fixed when the program is compiled: its value must be known then (such as a literal), and assigning to it later is an error.`);
      details.push(say`${code("readonly", "keyword")} is different: it is for fields, and the value can be worked out when the program runs, then set once (in the declaration or a constructor).`);
    } else if (modifiers.some((mod) => mod.text === "readonly")) {
      details.push(say`${code("readonly", "keyword")}: ${ref(name, "identifier")} can be given its value only here or in a constructor; after that it can't change. Unlike ${code("const", "keyword")}, the value doesn't have to be known when compiling.`);
    } else if (eq) {
      details.push(say`Later, ${code(`${name.text} = …;`, "identifier")} without the type is an ${term("assignment")} to this same variable.`);
    } else if (!isField) {
      details.push(say`C# won't let you read ${ref(name, "identifier")} until it has definitely been given a value.`);
    }
    if (shape) {
      if (!shape.conversion) details.push(say`${code("Console.ReadLine()", "identifier")} gives back text (a ${code("string", "type")}), even when the user types digits; use ${code("int.Parse(...)", "identifier")} to turn it into a number. It can give back ${code("null", "literal")} when there is no more input.`);
      else details.push(say`If the typed text isn't a valid number, ${code("Parse", "identifier")} stops the program with an error (a FormatException) when it runs.`);
      details.push(NO_INPUT_NOTE);
    }
    details.push(...divisionDetails(value, ctx, knownType(decl), name.text));
    const untaught = value.some((t) => t.text === "=>") || type.tokens.some((t) => t.text === "<");
    if (untaught) details.push(say`Generic types (with ${code("<…>", "type")}) and lambdas (${code("=>", "operator")}) are named here but not taught by ISeeCode yet.`);
    return {
      state: "recognized",
      coverageNote: untaught,
      parts,
      quick,
      whole: eq ? say`The whole statement is a ${term(isField ? "field declaration with initialization" : "variable declaration with initialization")}.` : say`The whole statement is a ${term(isField ? "field declaration" : "variable declaration")}.`,
      details,
    };
  },
  theory: [
    say`In C# every variable has a type, fixed when it is declared. ${code("var", "type")} still has a fixed type; the compiler infers it.`,
    say`Identifiers use letters, digits and _, must not start with a digit, and are case-sensitive. By convention local variables use camelCase (${code("playerScore", "identifier")}).`,
    say`A local variable's ${term("scope")} is the whole block it is declared in. It can't be used above its declaration, and a block inside it can't declare another variable with the same name.`,
  ],
  example: { code: "int age = 45;\nage = 46;", note: "Line 1 declares and initializes age; line 2 assigns a new value." },
  commonMistakes: [
    { mistake: say`${code('int age = "45";', "type")}`, hint: say`Quotes make a string. Write ${code("int age = 45;", "type")}.` },
    { mistake: say`Reading a variable before assigning it.`, hint: say`C# reports “use of unassigned local variable”.` },
    { mistake: say`${code("double half = 7 / 2;", "type")} expecting 3.5.`, hint: say`Both sides are int, so the division gives 3. Write ${code("7 / 2.0", "literal")}.` },
  ],
  lessonRefs: ["variables", "parts-of-code", "code-structure"],
  verification: [
    { source: "int age = 45;", expect: { state: "recognized", quick: "Creates a whole-number variable called age, starting at 45.", roles: { int: "type", age: "identifier", "=": "operator", 45: "literal", ";": "delimiter" }, labels: { int: "Type", age: "Identifier", "=": "Introduces initializer", 45: "Literal", ";": "Terminator" } } },
    { source: "string name = Console.ReadLine();", expect: { state: "recognized", quick: "When the program runs, waits for the user to type a line and stores the text in name.", labels: { Console: "Class", ReadLine: "Method name" } } },
    { source: "int age = int.Parse(Console.ReadLine());", expect: { state: "recognized", quick: "When the program runs, waits for the user to type a line, converts it to a whole number and stores it in age." } },
    { source: "var x;", expect: { state: "malformed" } },
    { source: "int age = 45", expect: { state: "incomplete" } },
    { source: "int a = 1;\nint a = 2;", item: 1, expect: { state: "malformed" } },
    { source: "const int Max = 5;", expect: { state: "recognized", quick: "Creates a whole-number constant called Max, starting at 5.", labels: { const: "Constant" } } },
  ],
};

// The value a field has before anything assigns it.
function defaultValueOf(typeKey) {
  if (INTEGRAL.has(typeKey) || FLOATING.has(typeKey)) return "0";
  if (typeKey === "bool") return "false";
  if (typeKey === "char") return "'\\0'";
  return "null";
}

// int a = 1, b = 2;  or  int a, b;  (one type, several variables)
function severalDeclarators({ item, ctx, type, typeKey, modifiers, constTok, tail, semi, parts }) {
  const m = scopeModel(ctx);
  const isField = m.decls.find((x) => x.token.start === tail[0].start)?.kind === "field";
  // Modifiers on locals are reported by the single-variable path.
  if (!isField && modifiers.some((mod) => mod.text !== "const") && m.nearestMethod(item) !== null) return null;
  const declarators = [];
  for (const group of splitTopLevel(tail)) {
    const [nameToken, eq, ...value] = group;
    if (!nameToken || nameToken.type !== "identifier") return null;
    if (eq && (eq.text !== "=" || !value.length)) return null;
    declarators.push({ name: nameToken, eq: eq || null, value });
  }
  const commas = topLevel(tail).filter((t) => t.text === "," && t.type === "punctuation");
  for (const d of declarators) {
    ctx.declare({ name: d.name.text, kind: "variable", type: type.text, line: item.startLine, offset: d.name.start, scopeEnd: ctx.scopeEndOf(item), parent: item.parent, fn: enclosingFunction(item, ctx)?.name ?? null });
    parts.push(part(d.name, { role: "identifier", label: "Identifier", term: constTok ? "Names one of the constants declared here" : "Names one of the variables declared here", conceptId: "identifiers" }));
    if (d.eq) parts.push(part(d.eq, { role: "operator", label: "Introduces initializer", term: "The = here introduces this variable's starting value" }), ...exprParts(d.value, ctx));
  }
  for (const comma of commas) parts.push(part(comma, { role: "delimiter", label: "Separator", term: "Comma separating the variables declared here" }));
  if (semi) parts.push(terminatorPart(semi, "declaration statement"));
  const whole = say`A ${term("declaration")} of several variables: each name after the type is a separate variable of type ${code(type.text, "type")}.`;
  if (!semi) return { state: "incomplete", parts, quick: textProblem(item) ? stillBeingWritten(textProblem(item)) : say`Almost done: end the declaration with ${code(";", "delimiter")}.`, whole, details: [], missing: "terminator" };
  if (typeKey === "var") return { state: "malformed", parts, quick: say`${code("var", "type")} can declare only one variable at a time, so C# reports an error. Write the type (such as ${code("int", "type")}), or one ${code("var", "type")} declaration per variable.`, whole, details: [] };
  const missing = declarators.find((d) => !d.eq);
  if (constTok && missing) return { state: "malformed", parts, quick: say`Every name in a ${code("const", "keyword")} declaration needs a value, and ${ref(missing.name, "identifier")} has none. C# reports an error.`, whole, details: [] };
  for (const d of declarators) {
    const decl = m.decls.find((x) => x.token.start === d.name.start);
    const conflict = decl ? declarationConflict(decl, ctx) : null;
    if (conflict) return conflictResult(d.name, decl, conflict, parts, ctx);
    const mismatch = d.eq && !type.isArray && type.tokens.length === 1 ? literalMismatch(typeKey, d.value) : null;
    if (mismatch) return mismatchResult(mismatch, d.value, d.name, typeKey, parts, whole);
  }
  const count = ["", "one", "two", "three", "four", "five"][declarators.length] || String(declarators.length);
  const phrase = TYPE_INFO[typeKey] && typeKey !== "var" ? `${TYPE_INFO[typeKey][0].replace(/^an? /, "")} ` : "";
  const noun = constTok ? "constants" : isField ? "fields" : "variables";
  const each = declarators.map((d) => (d.value.length
    ? say`${ref(d.name, "identifier")} ${startingWith(valuePhrase(d.value, ctx), d.value)}`
    : isField ? say`${ref(d.name, "identifier")} with the default value ${code(defaultValueOf(typeKey), "literal")}` : say`${ref(d.name, "identifier")} with no value yet`));
  const prefix = [...modifiers.map((mod) => mod.text), type.text].join(" ");
  const details = [say`It means the same as writing one declaration for each variable, for example ${code(declarators.slice(0, 2).map((d) => `${prefix} ${d.name.text}${d.value.length ? ` = ${shorten(compactText(d.value), 12) || "…"}` : ""};`).join(" "), "type")}`];
  if (!isField && declarators.some((d) => !d.eq)) details.push(say`C# won't let you read a variable until it has definitely been given a value.`);
  return {
    state: "recognized",
    parts,
    quick: say`Creates ${count} ${phrase}${noun} in one statement${phrase ? "" : say` of type ${code(type.text, "type")}`}: ${list(each)}.`,
    whole,
    details,
  };
}

// A variable that can't be assigned: a constant or a foreach variable.
function readOnlyTarget(r) {
  if (r.status === "const") return say`it is a ${code("const", "keyword")} (line ${r.decl.line}), so its value can never change`;
  if (r.status === "foreach") return say`it is the ${code("foreach", "keyword")} loop variable (line ${r.decl.line}), which is read-only inside the loop`;
  if (r.status === "field" && r.decl.modifiers?.includes("const")) return say`it is a ${code("const", "keyword")} field (line ${r.decl.line}), so its value can never change`;
  return null;
}

// The name on the left of an assignment receives a value; it isn't read.
function targetTerm(name, r, isElement) {
  if (!r.decl || isElement) return null;
  const t = knownType(r.decl);
  const what = r.status === "parameter" ? "parameter" : r.status === "field" ? "field" : "variable";
  return `Names the existing ${t ? `${t} ` : ""}${what} ${name.text} (declared on line ${r.decl.line}): the ${what} that receives the new value`;
}

const assignment = {
  id: "csharp.assignment",
  conceptId: "variables.assignment",
  title: "Assignment",
  kinds: ["statement"],
  coverage: { supported: ["age = 46;", "total += 5;", "s *= 2;", "nums[0] = 1;"], limitations: ["Only a single literal is checked against the variable's type."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const name = c.acceptType("identifier");
    if (!name) return null;
    const extra = [];
    while (c.is("[") || (c.is(".") && c.isType("identifier", 1))) {
      if (c.is("[")) {
        extra.push(c.next(), ...c.until(["]"]));
        const close = c.accept("]");
        if (close) extra.push(close);
      } else extra.push(c.next(), c.next());
    }
    const op = c.peek();
    if (!op || op.type !== "operator" || !/^(=|\+=|-=|\*=|\/=|%=)$/.test(op.text)) return null;
    c.next();
    const value = c.rest();
    const r = resolveName(ctx, name.text, name.start);
    const isElement = extra.length > 0 && extra[0].text === "[";
    const describedName = describe(ctx).name(name, { isMemberName: false, isObject: extra[0]?.text === ".", isCall: false, prev: null });
    const parts = [
      part(name, { role: describedName.role || "identifier", label: describedName.label, term: targetTerm(name, r, isElement) || describedName.term }),
      ...exprParts(extra, ctx),
      part(op, { role: "operator", label: OPERATORS[op.text][0], term: op.text === "=" ? "Assignment operator: replaces the current value with the value on the right" : OPERATORS[op.text][1] }),
      ...exprParts(value, ctx),
      semi && terminatorPart(semi, "assignment statement"),
    ];
    if (!value.length) return { state: "incomplete", parts, quick: say`Write the new value after ${code(op.text, "operator")}.`, whole: say`An unfinished assignment.`, details: [] };
    if (!semi) return { state: "incomplete", parts, quick: say`Almost done: end this assignment with ${code(";", "delimiter")}.`, whole: say`C# needs a semicolon here.`, details: [], missing: "terminator" };
    const target = extra.length ? refTokens([name, ...extra], "identifier", ctx.source) : ref(name, "identifier");
    const readOnly = !extra.length ? readOnlyTarget(r) : null;
    if (readOnly) {
      return { state: "malformed", parts, quick: say`${ref(name, "identifier")} can't be assigned: ${readOnly}.`, whole: say`Assigning to a read-only name is a compile error in C#.`, details: [r.status === "foreach" ? say`To change the values, use a ${code("for", "keyword")} loop with an index, such as ${code(`nums[i] = …;`, "identifier")}.` : say`If the value needs to change, declare it as an ordinary variable instead of a constant.`] };
    }
    const mismatch = op.text === "=" && !extra.length && r.decl ? literalMismatch(knownType(r.decl) || "", value) : null;
    if (mismatch) return mismatchResult(mismatch, value, name, knownType(r.decl), parts, say`The whole statement is an ${term("assignment")}, but its value doesn't fit the variable's type.`);
    const v = valuePhrase(value, ctx);
    const isText = value.length === 1 && value[0].type === "string";
    const quick = {
      "=": () => say`Changes ${target} to ${v}.`,
      "+=": () => (isText ? say`Adds the text ${v} to the end of ${target}.` : say`Adds ${v} to ${target}.`),
      "-=": () => say`Subtracts ${v} from ${target}.`,
      "*=": () => say`Multiplies ${target} by ${v}.`,
      "/=": () => say`Divides ${target} by ${v}.`,
      "%=": () => say`Replaces ${target} with the remainder after dividing it by ${v}.`,
    }[op.text]();
    const details = [];
    if (r.status === "before") details.push(say`${ref(name, "identifier")} is declared later in this block (line ${r.decl.line}); C# doesn't allow using it before that.`);
    else if (isElement && r.decl) details.push(say`This changes one element of the array ${ref(name, "identifier")} (declared on line ${r.decl.line}); the other elements stay the same. An index outside the array stops the program with an error when it runs.`);
    else if (r.status === "parameter") details.push(say`${ref(name, "identifier")} is a parameter (line ${r.decl.line}). Changing it changes this method's own copy; the caller's variable is not affected.`);
    else if (r.decl) details.push(say`${ref(name, "identifier")} was declared on line ${r.decl.line}; this replaces its value. The new value must fit its type.`);
    else if (!extra.length) details.push(undeclaredNote(name, ctx));
    else details.push(say`ISeeCode can't see a declaration of ${ref(name, "identifier")}. In C# it must be declared (for example ${code(`int ${name.text};`, "type")}) first.`);
    details.push(...divisionDetails(value, ctx, !extra.length ? knownType(r.decl) : null, name.text));
    const joinNote = op.text === "=" ? textJoinNote(value) : null;
    if (joinNote) details.push(joinNote);
    return { state: "recognized", parts, quick, whole: say`The whole statement is an ${term("assignment")}.`, details };
  },
  theory: [say`${term("Assignment")} stores a new value in a variable that already exists; the old value is replaced. ${code("=", "operator")} assigns; ${code("==", "operator")} compares.`],
  example: { code: "int score = 0;\nscore = 10;\nscore += 5;", note: "score ends as 15: assigned 10, then 5 is added." },
  commonMistakes: [{ mistake: say`Repeating the type when changing a value.`, hint: say`${code("int score = 10;", "type")} again would declare a second variable.` }],
  lessonRefs: ["assignment", "variables", "code-structure"],
  verification: [
    { source: "int age = 45;\nage = 46;", item: 1, expect: { state: "recognized", quick: "Changes age to 46.", labels: { "=": "Assignment" } } },
    { source: "const int Max = 5;\nMax = 6;", item: 1, expect: { state: "malformed" } },
  ],
};

const increment = {
  id: "csharp.increment",
  conceptId: "variables.assignment",
  title: "Increment or decrement",
  kinds: ["statement"],
  coverage: { supported: ["i++;", "count--;"], limitations: ["The difference between i++ and ++i inside a larger expression is not taught."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    if (body.length !== 2) return null;
    const op = body.find((t) => t.type === "operator" && (t.text === "++" || t.text === "--"));
    const name = body.find((t) => t.type === "identifier");
    if (!op || !name) return null;
    const d = describe(ctx).name(name, { isMemberName: false, isObject: false, isCall: false, prev: null });
    const r = resolveName(ctx, name.text, name.start);
    const readOnly = readOnlyTarget(r);
    const parts = [part(name, { role: "identifier", label: d.label, term: d.term }), part(op, { role: "operator", label: OPERATORS[op.text][0], term: OPERATORS[op.text][1] }), semi && terminatorPart(semi, "statement")];
    if (semi && readOnly) return { state: "malformed", parts, quick: say`${ref(name, "identifier")} can't be changed: ${readOnly}.`, whole: say`Changing a read-only name is a compile error in C#.`, details: [] };
    return {
      state: semi ? "recognized" : "incomplete",
      parts,
      quick: semi ? say`${op.text === "++" ? "Adds 1 to" : "Subtracts 1 from"} ${ref(name, "identifier")}.` : say`End this statement with ${code(";", "delimiter")}.`,
      whole: say`Shorthand for ${code(`${name.text} = ${name.text} ${op.text[0]} 1;`, "identifier")}.`,
      details: semi && r.status === "unknown" ? [undeclaredNote(name, ctx)] : [],
    };
  },
  theory: [say`${code("i++", "identifier")} adds 1 to ${code("i", "identifier")}, and ${code("i--", "identifier")} subtracts 1. Both change the variable itself.`],
  example: { code: "int lives = 3;\nlives--;", note: "lives becomes 2." },
  commonMistakes: [],
  lessonRefs: ["assignment"],
  verification: [{ source: "int i = 0;\ni++;", item: 1, expect: { state: "recognized", quick: "Adds 1 to i." } }],
};

function argPhrases(groups, ctx) {
  return groups.map((g) => {
    if (g.length === 1 && g[0].type === "string") return g[0].text.startsWith("$") ? say`the text built from ${ref(g[0], "literal")}` : ref(g[0], "literal");
    if (g.length === 1 && g[0].type === "number") return say`the number ${ref(g[0], "literal")}`;
    if (g.length === 1 && g[0].type === "char") return say`the character ${ref(g[0], "literal")}`;
    if (g.length === 1 && (g[0].text === "true" || g[0].text === "false")) return say`the value ${ref(g[0], "literal")}`;
    if (g.length === 1 && g[0].type === "identifier") return say`the value of ${ref(g[0], "identifier")}`;
    const short = shorten(textOf(g, ctx.source), 24);
    return short ? say`the result of ${code(short, null, g[0].index)}` : say`a value`;
  });
}

const consoleOutput = {
  id: "csharp.console-write",
  conceptId: "output",
  title: "Console.WriteLine / Console.Write",
  kinds: ["statement"],
  coverage: { supported: ["Console.WriteLine(\"Hi\");", "Console.Write(age);", "Console.WriteLine($\"Age: {age}\");", "Console.WriteLine(\"Age: \" + age);", "Console.WriteLine(Twice(age));"], limitations: ["Composite formatting with {0} placeholders is explained briefly."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const cls = c.accept("Console");
    if (!cls) return null;
    const dot = c.accept(".");
    const method = c.acceptType("identifier");
    if (!method) {
      return { state: "incomplete", parts: [part(cls, { role: "type", label: "Class", term: KNOWN_TYPES.Console }), dot && part(dot, { role: "operator", label: "Member access", term: OPERATORS["."][1] })], quick: say`Continue with ${code("Console.WriteLine(…);", "identifier")} to print a line.`, whole: say`An unfinished Console call.`, details: [] };
    }
    if (!["WriteLine", "Write"].includes(method.text)) return null;
    const loose = !c.is("(") ? c.peek() : null;
    if (loose && ["string", "number", "identifier", "char"].includes(loose.type)) {
      return {
        state: "malformed",
        parts: exprParts([cls, dot, method].filter(Boolean), ctx),
        quick: say`${code(`Console.${method.text}`, "identifier")} needs parentheses around what it writes: ${code(`Console.${method.text}(${compactText(c.rest().filter((t) => t.text !== ";"))});`, "identifier")}. Without them C# reports an error.`,
        whole: say`A Console call without its parentheses.`,
        details: [],
      };
    }
    const open = c.accept("(");
    const inner = [];
    for (let depth = 0; open && !c.atEnd(); ) {
      if (c.is(")") && depth === 0) break;
      const t = c.next();
      if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
      if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
      inner.push(t);
    }
    const close = open ? c.accept(")") : null;
    if (!c.atEnd()) return null;
    const parts = [...exprParts([cls, dot, method, open, ...inner, close].filter(Boolean), ctx)];
    if (semi) parts.push(terminatorPart(semi, "statement"));
    if (!close || unclosedBracket(inner) || item.problems.some((p) => p.kind === "unclosed" || p.kind === "unterminatedString")) return { state: "incomplete", parts, quick: say`Still being written: close the parentheses with ${code(")", "delimiter")}.`, whole: say`An unfinished call.`, details: [] };
    if (!semi) return { state: "incomplete", parts, quick: say`Almost done: end this statement with ${code(";", "delimiter")}.`, whole: say`C# needs a semicolon here.`, details: [], missing: "terminator" };
    const groups = splitTopLevel(inner);
    const phrases = argPhrases(groups, ctx);
    const newline = method.text === "WriteLine";
    let quick;
    if (!phrases.length) quick = newline ? say`Writes an empty line.` : say`Writes nothing.`;
    else if (groups.length === 1) quick = say`Writes ${phrases[0]}${newline ? ", then moves to a new line" : " without moving to a new line"}.`;
    else quick = say`Writes text built from ${groups.length} values${newline ? ", then moves to a new line" : ""}.`;
    const details = [
      say`${code("Console", "type")} is a ${term("class")} (a type) and ${code(method.text, "identifier")} is one of its ${term("methods")}; the dot reaches the method, and the parentheses hold its ${term("argument")}${groups.length === 1 ? "" : "s"}.`,
      groups.length > 1 ? say`With several arguments, the first is a format string and ${code("{0}", "literal")}, ${code("{1}", "literal")}… are replaced by the other values.` : say`${code(method.text, "identifier")} converts the value to text.`,
      ...groups.flatMap((g) => divisionDetails(g, ctx)),
      say`Explain reads this line without running it, so it doesn't show the printed text; Run shows what the program actually prints.`,
    ];
    const joinNote = groups.map(textJoinNote).find(Boolean);
    if (joinNote) details.push(joinNote);
    for (const g of groups) {
      if (g.length !== 1 || g[0].type !== "identifier") continue;
      if (resolveName(ctx, g[0].text, g[0].start).status === "unknown" && !scopeModel(ctx).classes.size) { details.push(undeclaredNote(g[0], ctx)); break; }
    }
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`A ${term("method call")}: ${code(method.text, "identifier")} is a method of the ${code("Console", "type")} class.`,
      details,
    };
  },
  theory: [say`${code("Console.WriteLine", "identifier")} writes text and ends the line; ${code("Console.Write", "identifier")} stays on the same line.`],
  example: { code: "int age = 45;\nConsole.WriteLine($\"Age: {age}\");", note: "When the program runs, this prints Age: 45 and ends the line." },
  commonMistakes: [{ mistake: say`Lower-case ${code("console.writeline", "identifier")}.`, hint: say`C# is case-sensitive: ${code("Console.WriteLine", "identifier")}.` }],
  lessonRefs: ["parts-of-code"],
  verification: [
    { source: "Console.WriteLine(\"Hello\");", expect: { state: "recognized", quick: "Writes \"Hello\", then moves to a new line.", labels: { Console: "Class", WriteLine: "Method name", '"Hello"': "Argument" } } },
    { source: "Console.WriteLine(\"Hi\")", expect: { state: "incomplete" } },
  ],
};

// A condition that is certainly not a bool (C# has no truthiness), or an
// assignment used as a condition. Returns null when nothing is certain.
const TRUTHINESS = say`C# conditions must be ${code("bool", "type")} (true or false). Unlike JavaScript or Python, C# doesn't treat numbers, text or null as true or false.`;

function conditionCheck(inner, ctx) {
  let depth = 0;
  let eqAt = -1;
  inner.forEach((t, i) => {
    if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
    else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
    else if (depth === 0 && t.type === "operator" && t.text === "=" && eqAt < 0) eqAt = i;
  });
  if (eqAt === 1 && inner[0].type === "identifier" && inner.length > 2) {
    const target = inner[0];
    const value = inner.slice(2);
    const type = knownType(resolveName(ctx, target.text, target.start).decl);
    const v = valuePhrase(value, ctx);
    if (type === "bool") {
      const constant = value.length === 1 && (value[0].text === "true" || value[0].text === "false");
      return {
        state: constant ? "malformed" : "recognized",
        quick: say`This condition stores ${v} in ${ref(target, "identifier")} and then uses that value: ${code("=", "operator")} assigns. To compare, write ${code("==", "operator")}.`,
        details: [constant
          ? say`It is valid C# because ${ref(target, "identifier")} is a ${code("bool", "type")}, but the condition then always has the same value, and the compiler warns about it.`
          : say`It is valid C# because ${ref(target, "identifier")} is a ${code("bool", "type")}.`],
      };
    }
    if (type) {
      return {
        state: "malformed",
        quick: say`This condition stores ${v} in ${ref(target, "identifier")} instead of comparing them: ${code("=", "operator")} assigns. ${ref(target, "identifier")} is ${article(type)}, not a ${code("bool", "type")}, so C# reports an error. To compare, write ${code("==", "operator")}.`,
        details: [TRUTHINESS],
      };
    }
    return {
      state: "recognized",
      quick: say`This condition stores ${v} in ${ref(target, "identifier")}, then uses that value: ${code("=", "operator")} assigns. That is only valid C# if ${ref(target, "identifier")} is a ${code("bool", "type")}; to compare, write ${code("==", "operator")}.`,
      details: [TRUTHINESS],
    };
  }
  if (inner.length === 1) {
    const [t] = inner;
    let type = null;
    if (t.type === "number") type = literalNumberType(t);
    else if (t.type === "string") type = "string";
    else if (t.type === "char") type = "char";
    else if (t.text === "null") type = "null";
    else if (t.type === "identifier") type = knownType(resolveName(ctx, t.text, t.start).decl);
    if (type && type !== "bool") {
      return {
        state: "malformed",
        quick: say`${ref(t, t.type === "identifier" ? "identifier" : "literal")} is ${type === "null" ? "null" : article(type)}, not a ${code("bool", "type")}. C# conditions must be true or false; ${t.type === "identifier" && INTEGRAL.has(type) ? say`write a comparison, such as ${code(`${t.text} > 0`, null)}` : t.type === "identifier" ? "write a comparison" : say`write ${code("true", "literal")} or a comparison`}.`,
        details: [TRUTHINESS],
      };
    }
  }
  return null;
}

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
      if (!needsCondition && (h.open || ctx.sig(item)[1]?.text === "if")) return null;
      const parts = h.keywords.map((k) => part(k, { role: "keyword", label: "Keyword", term: `Keyword ${k.text}` }));
      if (h.open) parts.push(part([h.open, h.close].filter(Boolean), { role: "delimiter", label: "Condition", term: "Parentheses around the condition" }));
      parts.push(...exprParts(h.inner, ctx));
      if (h.brace) parts.push(part(h.brace, { role: "delimiter", label: "Block starts", term: "Opening brace: the block starts here" }));
      if (keywordTexts[0] === "else" && !followsIf(item, ctx)) {
        return {
          state: "malformed",
          parts,
          quick: say`This ${code(keywordTexts.join(" "), "keyword")} has no ${code("if", "keyword")} before it. It must come straight after the block (or single statement) of an if; otherwise C# reports an error.`,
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
      const check = needsCondition ? conditionCheck(h.inner, ctx) : null;
      const extra = detailsFor ? detailsFor(h, ctx) : [];
      if (item.kind !== "header") {
        if (id === "csharp.while" && endsDoBlock(item, ctx)) {
          return {
            state: "unsupported",
            parts,
            quick: say`This ends a ${code("do … while", "keyword")} loop, which ISeeCode's C# lessons don't cover yet. The block above runs once, then again each time ${condSummary(h.inner, ctx)} is true.`,
            whole: say`The end of a do-while loop: its condition is checked after each run of the block, not before.`,
            details: [],
          };
        }
        const body = bracelessBody(item, ctx, h.rest);
        if (!body && h.rest.length && !item.terminated) {
          return { state: "incomplete", parts, quick: textProblem(item) ? stillBeingWritten(textProblem(item)) : say`Almost done: end the statement after the condition with ${code(";", "delimiter")}.`, whole: say`An unfinished ${title}.`, details: [], missing: "terminator" };
        }
        if (!body) return { state: "incomplete", parts, quick: say`Add ${code("{", "delimiter")} to start the block that runs ${needsCondition ? "when the condition is true" : "otherwise"}.`, whole: say`An unfinished ${title}.`, details: [] };
        if (body.kind === "empty") {
          return {
            state: "malformed",
            parts,
            quick: id === "csharp.while"
              ? say`The ${code(";", "delimiter")} straight after the condition gives this loop an empty body: it repeats nothing, so if ${condSummary(h.inner, ctx)} is true and nothing changes it, the loop never finishes. Remove the ${code(";", "delimiter")} to make the block below its body.`
              : say`The ${code(";", "delimiter")} straight after the condition ends this ${code(keywordTexts.join(" "), "keyword")} with an empty statement, so nothing depends on ${needsCondition ? condSummary(h.inner, ctx) : "it"}: the lines below run every time. Remove the ${code(";", "delimiter")} to make the block below its body.`,
            whole: whole(),
            details: [id === "csharp.while"
              ? say`C# accepts this, so it isn't a compile error.`
              : say`C# accepts this, but the compiler warns: “Possible mistaken empty statement”.`],
          };
        }
        if (check) return { state: check.state, parts, quick: check.quick, whole: whole(), details: check.details, coverageNote: true };
        return { state: "recognized", parts, quick: quick(h, ctx, bracelessWhat(body, ctx)), whole: whole(), details: [...extra, id === "csharp.while" ? BRACELESS_LOOP_NOTE : BRACELESS_NOTE], coverageNote: true };
      }
      const closeItem = closeItemOf(item, ctx);
      const blockDetail = closeItem ? say`Its block runs to the matching ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`;
      if (check) return { state: check.state, parts, quick: check.quick, whole: whole(), details: [...check.details, blockDetail], block: { title } };
      return {
        state: "recognized",
        parts,
        quick: quick(h, ctx),
        whole: whole(),
        details: [...extra, blockDetail, ...divisionDetails(h.inner, ctx)],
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

const csConditionMistakes = [
  { mistake: say`${code("if (age = 18)", "keyword")}`, hint: say`C# reports an error because an int is not a bool. Compare with ${code("==", "operator")}.` },
  { mistake: say`${code("if (count)", "keyword")} for an int ${code("count", "identifier")}`, hint: say`C# has no “truthy” numbers: write ${code("if (count > 0)", "keyword")}.` },
  { mistake: say`A semicolon after the condition: ${code("if (x > 0);", "keyword")}.`, hint: say`That ends the if with an empty statement, so the block below always runs. The compiler warns about it.` },
];

const fixedCondition = (h) => (isBooleanLiteral(h.inner) ? h.inner[0] : null);

const ifStatement = conditional({
  id: "csharp.if", title: "if statement", conceptId: "conditions", keywordTexts: ["if"], needsCondition: true,
  quick: (h, ctx, what = "the block below") => {
    const fixed = fixedCondition(h);
    if (fixed) return fixed.text === "true"
      ? say`The condition is the value ${ref(fixed, "literal")}, so ${what} always runs.`
      : say`The condition is the value ${ref(fixed, "literal")}, so ${what} never runs.`;
    return say`Checks whether ${condSummary(h.inner, ctx)} is true. If it is, ${what} runs.`;
  },
  whole: () => say`An ${term("if statement")}: a ${term("condition")} in parentheses, then a ${term("body")} that runs only when the condition is true. In C# the condition must be a ${code("bool", "type")}.`,
  detailsFor: (h, ctx) => conditionDetails(h.inner, ctx),
  theory: [
    say`An ${term("if statement")} chooses whether to run its body. The ${term("condition")} is worked out each time the line is reached.`,
    say`C# requires a true/false (${code("bool", "type")}) condition; a number is not accepted as a condition.`,
  ],
  example: { code: "if (age >= 18) {\n    Console.WriteLine(\"Adult\");\n}", note: "The line runs only when age is 18 or more." },
  mistakes: csConditionMistakes, lessonRefs: ["conditions"],
  verification: [
    { source: "int age = 20;\nif (age >= 18) {\n}", item: 1, expect: { state: "recognized", quick: "Checks whether age >= 18 is true. If it is, the block below runs." } },
    { source: "int age = 20;\nif (age = 18) {\n}", item: 1, expect: { state: "malformed" } },
  ],
});

const elseIfStatement = conditional({
  id: "csharp.else-if", title: "else if", conceptId: "conditions", keywordTexts: ["else", "if"], needsCondition: true,
  quick: (h, ctx, what = "the block below") => say`If the earlier conditions were false, checks ${condSummary(h.inner, ctx)}; when it is true, ${what} runs.`,
  whole: () => say`An ${term("else if")} branch: tried only when every condition before it in the chain was false.`,
  detailsFor: (h, ctx) => conditionDetails(h.inner, ctx),
  theory: [say`A chain of ${code("if", "keyword")} / ${code("else if", "keyword")} / ${code("else", "keyword")} runs at most one branch: the first whose condition is true.`],
  example: { code: "if (x > 10) {\n} else if (x > 0) {\n}", note: "For a whole number x, the second block runs only when x is from 1 to 10." },
  mistakes: csConditionMistakes, lessonRefs: ["conditions"],
  verification: [{ source: "if (x > 1) {\n} else if (x > 0) {\n}", item: 2, expect: { state: "recognized" } }],
});

const elseStatement = conditional({
  id: "csharp.else", title: "else", conceptId: "conditions", keywordTexts: ["else"], needsCondition: false,
  quick: (h, ctx, what = "the block below") => say`Runs ${what} when the condition of the ${code("if", "keyword")} before it was false.`,
  whole: () => say`An ${term("else")} branch: the fallback for the preceding if.`,
  theory: [say`${code("else", "keyword")} has no condition of its own. It belongs to the nearest ${code("if", "keyword")} before it that doesn't already have an else.`],
  example: { code: "if (ok) {\n} else {\n}", note: "Exactly one block runs." },
  mistakes: [{ mistake: say`Giving else a condition: ${code("else (x > 0)", "keyword")}.`, hint: say`Use ${code("else if (x > 0)", "keyword")} instead.` }], lessonRefs: ["conditions"],
  verification: [{ source: "if (x) {\n} else {\n}", item: 2, expect: { state: "recognized", quick: "Runs the block below when the condition of the if before it was false." } }],
});

const whileLoop = conditional({
  id: "csharp.while", title: "while loop", conceptId: "loops", keywordTexts: ["while"], needsCondition: true,
  quick: (h, ctx, what = "the block below") =>
    h.inner.length === 1 && h.inner[0].text === "true"
      ? say`Repeats ${what} again and again: the condition ${code("true", "literal", h.inner[0].index)} never becomes false, so only something inside the loop (such as ${code("break", "keyword")} or ${code("return", "keyword")}) can end it.`
      : say`Repeats ${what} while ${condSummary(h.inner, ctx)} stays true.`,
  whole: () => say`A ${term("while loop")}: the condition is checked before every repetition (iteration).`,
  detailsFor: (h, ctx) =>
    h.inner.length === 1 && h.inner[0].text === "true"
      ? []
      : [...conditionDetails(h.inner, ctx), say`Something inside the loop should eventually make the condition false; otherwise the loop keeps repeating until something else, such as ${code("break", "keyword")} or ${code("return", "keyword")}, ends it.`],
  theory: [
    say`A ${term("loop")} repeats statements. Each repetition is an ${term("iteration")}.`,
    say`A ${code("while", "keyword")} loop checks its condition before each repetition, so the body may run zero times.`,
  ],
  example: { code: "int i = 0;\nwhile (i < 3) {\n    i++;\n}", note: "The body runs three times; then i < 3 is false." },
  mistakes: [
    { mistake: say`Never changing the condition's variable.`, hint: say`The loop never ends (an infinite loop). Run in ISeeCode stops a program that runs for more than 2 seconds.` },
    { mistake: say`A semicolon after the condition: ${code("while (i < 3);", "keyword")}.`, hint: say`That gives the loop an empty body, so the block below isn't repeated. Remove the ${code(";", "delimiter")}.` },
  ], lessonRefs: ["loops"],
  verification: [{ source: "int i = 0;\nwhile (i < 3) {\n}", item: 1, expect: { state: "recognized", quick: "Repeats the block below while i < 3 stays true." } }],
});

const forLoop = {
  id: "csharp.for",
  conceptId: "loops",
  title: "for and foreach loops",
  kinds: ["header", "statement"],
  coverage: { supported: ["for (int i = 0; i < 5; i++) {", "foreach (int n in nums) {"], limitations: [] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const isForeach = sig[0]?.text === "foreach";
    const h = parseKeywordHeader(sig, [isForeach ? "foreach" : "for"]);
    if (!h) return null;
    const closeItem = closeItemOf(item, ctx);
    const parts = [part(h.keywords[0], { role: "keyword", label: "Keyword", term: isForeach ? "Keyword foreach: repeats once for each item of a collection" : "Keyword for: starts a counting loop" })];
    if (h.open) parts.push(part([h.open, h.close].filter(Boolean), { role: "delimiter", label: "Loop header", term: "Parentheses holding the loop header" }));
    if (h.brace) parts.push(part(h.brace, { role: "delimiter", label: "Body starts", term: "Opening brace: the loop body starts here" }));
    const braceless = h.close && !h.brace && item.kind !== "header" ? bracelessBody(item, ctx, h.rest) : null;
    const what = braceless && braceless.kind !== "empty" ? bracelessWhat(braceless, ctx) : "the block below";
    const emptyBody = (whatHappens) => ({
      state: "malformed",
      parts,
      quick: say`The ${code(";", "delimiter")} straight after the header gives this loop an empty body: ${whatHappens}. Remove the ${code(";", "delimiter")} to make the block below its body.`,
      whole: say`A loop with an empty body.`,
      details: [say`C# accepts this, so it isn't a compile error, but it is almost never what was meant.`],
    });
    const scopeNote = (name) => say`${ref(name, "identifier")} exists only inside this loop; after ${braceless ? "the loop's one statement" : say`the closing ${code("}", "delimiter")}`} it can't be used, and the loop body can't declare another variable called ${ref(name, "identifier")}.`;
    if (isForeach) {
      const inAt = h.inner.findIndex((t) => t.text === "in");
      const ic = new Cursor(inAt > 0 ? h.inner.slice(0, inAt) : h.inner);
      const type = parseType(ic);
      const name = ic.acceptType("identifier");
      const collection = inAt > 0 ? h.inner.slice(inAt + 1) : [];
      if (type) parts.push(...typeParts(type));
      if (name) {
        parts.push(part(name, { role: "identifier", label: "Loop variable", term: "Holds the current item on each repetition (read-only)" }));
        ctx.declare({ name: name.text, kind: "variable", line: item.startLine, offset: name.start, scopeEnd: closeItem ? closeItem.end : null, parent: item.id, fn: enclosingFunction(item, ctx)?.name ?? null });
      }
      if (inAt > 0) parts.push(part(h.inner[inAt], { role: "keyword", label: "in", term: "in: separates the loop variable from the collection" }));
      parts.push(...exprParts(collection, ctx));
      if (!name || !collection.length || !h.close || (!h.brace && !braceless)) return { state: "incomplete", parts, quick: say`A foreach loop reads ${code("foreach (type item in collection) {", "keyword")}.`, whole: say`An unfinished foreach loop.`, details: [] };
      if (braceless && braceless.kind === "empty") return emptyBody("nothing is repeated for each item");
      const ofText = collection.length === 1 && collection[0].type === "string";
      return {
        state: "recognized",
        parts,
        quick: say`Repeats ${what} once for each ${ofText ? "character" : "item"} in ${refTokens(collection, "identifier", ctx.source)}, storing it in ${ref(name, "identifier")}.`,
        whole: say`A ${term("foreach loop")}.`,
        details: [say`The loop variable is read-only inside the loop; assigning to it is a compile error.`, scopeNote(name), ...(braceless ? [BRACELESS_LOOP_NOTE] : [])],
        block: braceless ? undefined : { title: "foreach loop" },
        coverageNote: Boolean(braceless) || undefined,
      };
    }
    const sections = [[]];
    const semis = [];
    for (const token of h.inner) {
      if (token.text === ";" && token.type === "punctuation") { semis.push(token); sections.push([]); } else sections[sections.length - 1].push(token);
    }
    const [init = [], cond = [], update = []] = sections;
    semis.forEach((semi, i) => parts.push(part(semi, { role: "delimiter", label: "Separator", term: i === 0 ? "Semicolon separating the initialization from the condition (not the end of a statement)" : "Semicolon separating the condition from the update" })));
    const ic = new Cursor(init);
    const type = parseType(ic);
    const counter = type ? ic.acceptType("identifier") : null;
    if (type) parts.push(...typeParts(type));
    if (counter) {
      parts.push(part(counter, { role: "identifier", label: "Loop counter", term: "Names the loop variable" }));
      ctx.declare({ name: counter.text, kind: "variable", line: item.startLine, offset: counter.start, scopeEnd: closeItem ? closeItem.end : null, parent: item.id, fn: enclosingFunction(item, ctx)?.name ?? null });
    }
    const eq = ic.accept("=");
    if (eq) parts.push(part(eq, { role: "operator", label: "Introduces initializer", term: "Gives the loop counter its starting value" }));
    const startValue = ic.rest();
    parts.push(...exprParts(startValue, ctx), ...exprParts(cond, ctx), ...exprParts(update, ctx));
    if (!h.close || semis.length < 2 || (!h.brace && !braceless)) return { state: "incomplete", parts, quick: semis.length < 2 ? say`A for loop header has three parts separated by ${code(";", "delimiter")}: start; condition; update.` : say`Close the header with ${code(")", "delimiter")} and start the body with ${code("{", "delimiter")}.`, whole: say`An unfinished for loop.`, details: [] };
    const check = cond.length ? conditionCheck(cond, ctx) : null;
    if (check && check.state === "malformed") return { state: "malformed", parts, quick: check.quick, whole: say`A ${term("for loop")} whose condition isn't a bool.`, details: check.details, block: { title: "for loop" } };
    if (counter) {
      const decl = scopeModel(ctx).decls.find((d) => d.token.start === counter.start);
      const conflict = decl ? declarationConflict(decl, ctx) : null;
      if (conflict) return { ...conflictResult(counter, decl, conflict, parts, ctx), block: { title: "for loop" } };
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
        cond.length ? say`The initialization runs once. Before each repetition the condition is checked; after each repetition the update runs.` : say`The condition part is empty, so nothing in the header can stop the loop.`,
        say`The two semicolons inside the parentheses separate the three parts; they do not end statements.`,
        counter ? scopeNote(counter) : null,
        braceless ? BRACELESS_LOOP_NOTE : null,
      ].filter(Boolean),
      block: braceless ? undefined : { title: "for loop" },
      coverageNote: Boolean(braceless) || undefined,
    };
  },
  theory: [say`Use ${code("for", "keyword")} to count and ${code("foreach", "keyword")} to visit every item of an array or list.`],
  example: { code: "int[] nums = { 1, 2, 3 };\nforeach (int n in nums) {\n    Console.WriteLine(n);\n}", note: "When the program runs, this prints 1, 2 and 3, each on its own line." },
  commonMistakes: [{ mistake: say`Using the loop counter after the loop.`, hint: say`A variable declared in the ${code("for", "keyword")} header exists only inside the loop.` }],
  lessonRefs: ["loops"],
  verification: [
    { source: "for (int i = 0; i < 3; i++) {\n}", expect: { state: "recognized", quick: "Repeats the block below, starting i at 0, while i < 3 is true, running i++ after each repetition." } },
    { source: "int[] nums = { 1 };\nforeach (int n in nums) {\n}", item: 1, expect: { state: "recognized", quick: "Repeats the block below once for each item in nums, storing it in n." } },
  ],
};

const returnStatement = {
  id: "csharp.return",
  conceptId: "functions",
  title: "return statement",
  kinds: ["statement"],
  coverage: { supported: ["return;", "return a + b;"], limitations: ["Whether every path returns a value is not checked."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const ret = c.accept("return");
    if (!ret) return null;
    const value = c.rest();
    const fn = enclosingFunction(item, ctx);
    const parts = [part(ret, { role: "keyword", label: "Keyword", term: "Keyword return: ends the method and hands back a value" }), ...exprParts(value, ctx), semi && terminatorPart(semi, "return statement")];
    if (!semi) return { state: "incomplete", parts, quick: say`End the return statement with ${code(";", "delimiter")}.`, whole: say`An unfinished return statement.`, details: [] };
    if (fn && fn.returnType === "void" && value.length) {
      return { state: "malformed", parts, quick: say`${code(fn.name, "identifier")} is declared ${code("void", "type")}, so it can't give back a value. Write ${code("return;", "keyword")}, or change the return type.`, whole: say`A void method's return has no value.`, details: [say`${code("void", "type")} means “gives back nothing”; it doesn't mean null.`] };
    }
    if (fn && fn.returnType !== "void" && !value.length) {
      return { state: "malformed", parts, quick: say`${code(fn.name, "identifier")} must give back ${article(fn.returnType)}, so its ${code("return", "keyword")} needs a value, such as ${code("return 0;", "keyword")}.`, whole: say`A non-void method's return needs a value.`, details: [] };
    }
    const short = value.length ? shorten(textOf(value, ctx.source)) : null;
    return {
      state: "recognized",
      parts,
      quick: !fn
        ? value.length
          ? say`Ends the method this line belongs to, or the whole program when it is written at the top level, and gives back ${short ? code(short, value.length === 1 && value[0].type !== "identifier" ? "literal" : null, value[0].index) : "the value of the expression"}.`
          : say`Ends the method this line belongs to, or the whole program when it is written at the top level.`
        : value.length
          ? say`Ends the method ${code(fn.name, "identifier")} and gives back ${short ? code(short, value.length === 1 && value[0].type !== "identifier" ? "literal" : null, value[0].index) : "the value of the expression"} to the caller.`
          : say`Ends the method here without returning a value.`,
      whole: say`A ${term("return statement")}.`,
      details: [
        fn && value.length ? say`The value must fit the method's return type, ${code(fn.returnType, "type")}.` : null,
        !fn ? say`ISeeCode can't see a method around this line. In a program written with top-level statements, ${code("return", "keyword")} ends the program${value.length ? ", and the returned whole number (an int) becomes the program's exit code; 0 usually means success" : ""}.` : null,
        ...divisionDetails(value, ctx, fn ? fn.returnType : null),
      ].filter(Boolean),
    };
  },
  theory: [say`A non-void method must return a value of its return type on every path. A ${code("void", "type")} method returns nothing (not null); ${code("return;", "keyword")} ends it early.`],
  example: { code: "static int Square(int n) {\n    return n * n;\n}", note: "Square(4) evaluates to 16." },
  commonMistakes: [{ mistake: say`${code("return x;", "keyword")} in a ${code("void", "type")} method.`, hint: say`Change the return type to the value's type, or drop the value.` }],
  lessonRefs: ["functions"],
  verification: [
    { source: "static int F(int a) {\n    return a + 1;\n}", item: 1, expect: { state: "recognized", quick: "Ends the method F and gives back a + 1 to the caller.", labels: { a: "Parameter" } } },
    { source: "static void F() {\n    return 1;\n}", item: 1, expect: { state: "malformed" } },
  ],
};

const UNCERTAIN_REASONS = {
  base: "the class has a base class, which may add methods with the same name",
  partial: "the class is partial, so more of it may be in another file",
  usingStatic: "a using static directive may bring in methods with the same name",
  params: "the method has a params, generic or unusual parameter",
  local: "more than one local function has this name",
};

const callStatement = {
  id: "csharp.call",
  conceptId: "functions.call",
  title: "Method call",
  kinds: ["statement"],
  coverage: {
    supported: ["Greet();", "Greet(\"Sam\");", "Greet(\"Sam\", greeting: \"Hello\");", "Program.Greet(\"Sam\");", "Console.ReadKey();"],
    limitations: [
      "The argument count is checked only when every method the call can mean is declared in the same class (no base class, partial class, using static, params or generic parameters).",
      "With overloads, ISeeCode checks only that some version takes this many arguments; it doesn't decide which version runs, and argument types aren't checked.",
    ],
  },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const nameTokens = [];
    const first = c.acceptType("identifier");
    if (!first) return null;
    nameTokens.push(first);
    while (c.is(".") && c.isType("identifier", 1)) nameTokens.push(c.next(), c.next());
    if (!c.is("(")) return null;
    const open = c.next();
    const args = [];
    for (let depth = 0; !c.atEnd(); ) {
      if (c.is(")") && depth === 0) break;
      const t = c.next();
      if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
      if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
      args.push(t);
    }
    const close = c.accept(")");
    if (!c.atEnd()) return null;
    const callee = nameTokens[nameTokens.length - 1];
    const isMember = nameTokens.length > 1;
    const qualifier = nameTokens.length === 3 ? nameTokens[0].text : null;
    const userQualified = qualifier && scopeModel(ctx).classes.size && [...scopeModel(ctx).classes.values()].some((x) => x.name === qualifier);
    const groups = splitTopLevel(args);
    const parts = [...exprParts([...nameTokens, open, ...args, close].filter(Boolean), ctx), semi && terminatorPart(semi, "call statement")];
    if (!close || unclosedBracket(args)) return { state: "incomplete", parts, quick: say`Still being written: close the argument list with ${code(")", "delimiter")}.`, whole: say`An unfinished call.`, details: [] };
    if (!semi) return { state: "incomplete", parts, quick: say`End the call with ${code(";", "delimiter")}.`, whole: say`C# needs a semicolon here.`, details: [], missing: "terminator" };
    const KNOWN_CLASSES = ["Console", "Math", "Convert"];
    const wrongCase = isMember && nameTokens.length === 3 ? (() => {
      const cls = KNOWN_CLASSES.find((k) => k.toLowerCase() === nameTokens[0].text.toLowerCase());
      if (!cls) return null;
      const method = Object.keys(KNOWN_METHODS).map((k) => k.split(".")).find(([k, mth]) => k === cls && mth.toLowerCase() === callee.text.toLowerCase());
      if (nameTokens[0].text === cls && (!method || method[1] === callee.text)) return null;
      if (nameTokens[0].text !== cls && resolveName(ctx, nameTokens[0].text, nameTokens[0].start).status !== "unknown") return null;
      return `${cls}.${method ? method[1] : callee.text}`;
    })() : null;
    if (wrongCase) {
      return { state: "malformed", parts, quick: say`C# is case-sensitive: write ${code(wrongCase, "identifier")}. As written, ${refTokens(nameTokens, "identifier", ctx.source)} names something that doesn't exist, so C# reports an error.`, whole: say`A ${term("method call")} with a misspelt name.`, details: [] };
    }
    const info = !isMember || userQualified ? callInfo(callee, groups, ctx, userQualified ? qualifier : null) : null;
    const target = isMember ? refTokens(nameTokens, "identifier", ctx.source) : ref(callee, "identifier");
    const argText = (g) => code(compactText(g), g.length === 1 && g[0].type === "identifier" ? "identifier" : g.length === 1 ? "literal" : null, g[0].index);
    const n = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
    const whole = say`A ${term("method call")} used as a statement: the method's body runs, then the next statement.`;

    if (info && info.problem) {
      if (info.problem.single) {
        const { method, fit } = info.problem.single;
        const p = fit.problems[0];
        const paramList = method.params.length ? say`: ${list(method.params.map((x) => code(x.name, "identifier")))}` : "";
        let quick;
        if (p.kind === "tooMany") quick = say`Calls ${target} with ${n(p.given, "argument")}, but ${code(method.name, "identifier")} (line ${method.line}) has ${n(p.max, "parameter")}${paramList}. C# reports an error.`;
        else if (p.kind === "missing") quick = say`Calls ${target} without an argument for ${list(p.params.map((x) => code(x.name, "identifier")))}. ${code(method.name, "identifier")} (line ${method.line}) needs ${p.params.length === 1 ? "it" : "them"}, because ${p.params.length === 1 ? "it has" : "they have"} no default value. C# reports an error.`;
        else if (p.kind === "unknownName") quick = say`${code(method.name, "identifier")} (line ${method.line}) has no parameter called ${ref(p.arg.nameToken, "identifier")}${paramList}. A named argument must use a parameter's name.`;
        else quick = say`Two arguments give a value to the same parameter of ${code(method.name, "identifier")}. Each parameter gets one argument.`;
        return { state: "malformed", parts, quick, whole, details: [say`In C#, a call gives one ${term("argument")} for each ${term("parameter")}, in order; only parameters with a default value may be left out. Named arguments (${code("name: value", "identifier")}) can pick a parameter by name.`] };
      }
      const fits = info.problem.overloads;
      const countOnly = fits.every((f) => f.fit.problems.every((p) => p.kind === "tooMany" || p.kind === "missing"));
      return {
        state: "malformed",
        parts,
        quick: countOnly
          ? say`No method named ${ref(callee, "identifier")} takes ${n(groups.length, "argument")}: the versions on lines ${linesOf(fits.map((f) => f.method))} take ${list(fits.map((f) => code(String(f.method.params.length), "literal")))}.`
          : say`None of the ${fits.length} methods named ${ref(callee, "identifier")} (lines ${linesOf(fits.map((f) => f.method))}) fits these arguments.`,
        whole,
        details: [say`C# picks among methods with the same name (${term("overloads")}) by their arguments. A call must fit at least one of them.`],
      };
    }

    const details = [];
    if (isMember && !userQualified) {
      const known = KNOWN_METHODS[`${nameTokens[0].text}.${callee.text}`];
      details.push(known ? say`${known}.` : say`The part before the dot names the class or object the method belongs to.`);
      if (nameTokens[0].text === "Console" && callee.text === "ReadLine") details.push(say`Used as a statement, the line it reads is not stored anywhere; programs often use this to wait for Enter.`, NO_INPUT_NOTE);
      if (nameTokens[0].text === "Console" && callee.text === "ReadKey") details.push(NO_KEY_NOTE);
    } else if (info && info.candidates.length > 1) {
      details.push(say`There are ${info.candidates.length} methods named ${ref(callee, "identifier")} (lines ${linesOf(info.candidates)}). C# chooses one by the number and types of the arguments (${term("overload resolution")}); ISeeCode doesn't work out which one runs.`);
    } else if (info && info.method) {
      const { method, fit } = info;
      const pairText = ({ arg, param }) => say`${argText(arg.value)} → ${code(param.name, "identifier")}`;
      details.push(fit.pairs.length
        ? say`${ref(callee, "identifier")} is declared on line ${method.line}. Each ${term("argument")} gives its value to a ${term("parameter")}: ${list(fit.pairs.filter((p) => p.arg.value.length).map(pairText))}.`
        : say`${ref(callee, "identifier")} is declared on line ${method.line}${method.params.length ? "" : " with no parameters"}.`);
      if (fit.named.length) details.push(say`${list(fit.named.map((a) => code(`${a.name}:`, "identifier")))} ${fit.named.length === 1 ? "is a" : "are"} ${term("named argument")}${fit.named.length === 1 ? "" : "s"}: ${fit.named.length === 1 ? "it picks" : "they pick"} the parameter by name, whatever the position.`);
      if (fit.defaults.length) details.push(say`${list(fit.defaults.map((p) => code(p.name, "identifier")))} ${fit.defaults.length === 1 ? "is" : "are"} left out, so ${fit.defaults.length === 1 ? "it uses its" : "they use their"} ${term("default value")}${fit.defaults.length === 1 && fit.defaults[0].defaultTokens.length ? say` (${code(compactText(fit.defaults[0].defaultTokens), "literal")})` : ""}.`);
      if (!info.certain) details.push(say`ISeeCode doesn't check this call's arguments against the declaration, because ${UNCERTAIN_REASONS[info.reason] || "it can't see every method the call could mean"}.`);
      if (method.returnType !== "void") details.push(say`${ref(callee, "identifier")} gives back ${article(method.returnType)}, which this statement doesn't use.`);
    } else if (callee.text === "print") {
      details.push(say`ISeeCode can't see a declaration of ${ref(callee, "identifier")} in this code. C# has no built-in ${code("print", "identifier")}; to write text, use ${code("Console.WriteLine(…);", "identifier")}.`);
    } else {
      details.push(say`ISeeCode can't see a declaration of ${ref(callee, "identifier")} in this code. It may come from a library, or still need to be written.`);
    }
    for (const g of groups) details.push(...divisionDetails(g, ctx));
    return {
      state: "recognized",
      parts,
      quick: groups.length ? say`Calls ${target}, passing ${list(callArguments(groups).map((a) => (a.name ? say`${argText(a.value)} as ${code(a.name, "identifier")}` : argText(a.value))))}.` : say`Calls ${target}.`,
      whole,
      details,
    };
  },
  theory: [
    say`A call runs a method with the given ${term("arguments")}. The values in the parentheses are arguments; the names in the method's declaration are its ${term("parameters")}.`,
    say`C# checks every call when compiling: each parameter without a default value needs an argument, and there can't be more arguments than parameters.`,
  ],
  example: { code: "static void Greet(string name, string greeting = \"Hi\") {\n    Console.WriteLine(greeting + \", \" + name);\n}\n\nGreet(\"Sam\");\nGreet(\"Ana\", greeting: \"Hello\");", note: "\"Sam\" is the argument for name; greeting uses its default in the first call." },
  commonMistakes: [
    { mistake: say`Leaving out an argument, such as ${code("Add(1);", "identifier")} for ${code("int Add(int a, int b)", "type")}.`, hint: say`C# reports an error: give one argument per parameter, unless the parameter has a default value.` },
    { mistake: say`Forgetting the parentheses.`, hint: say`${code("Greet;", "identifier")} doesn't call the method.` },
  ],
  lessonRefs: ["functions"],
  verification: [
    { source: "static void Greet() {\n}\nGreet();", item: 2, expect: { state: "recognized", quick: "Calls Greet.", labels: { Greet: "Method name" } } },
    { source: "static int Add(int a, int b) {\n    return a + b;\n}\nAdd(1);", item: 3, expect: { state: "malformed", quick: "Calls Add without an argument for b. Add (line 1) needs it, because it has no default value. C# reports an error." } },
    { source: "static void Show(int a, int b = 2) {\n}\nShow(1);", item: 2, expect: { state: "recognized", quick: "Calls Show, passing 1.", labels: { 1: "Argument" } } },
  ],
};

const LOOP_TITLES = { for: "for loop", foreach: "foreach loop", while: "while loop", do: "do-while loop", switch: "switch" };

const breakContinue = {
  id: "csharp.break-continue",
  conceptId: "loops",
  title: "break and continue",
  kinds: ["statement"],
  coverage: { supported: ["break;", "continue;"], limitations: ["break inside switch is linked to the switch, but switch itself isn't taught yet."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const kw = body[0];
    if (body.length !== 1 || (kw.text !== "break" && kw.text !== "continue")) return null;
    const isBreak = kw.text === "break";
    const parts = [part(kw, { role: "keyword", label: "Keyword", term: isBreak ? "Keyword break: leaves the loop (or switch) straight away" : "Keyword continue: skips the rest of this repetition of the loop" }), semi && terminatorPart(semi, "statement")];
    if (!semi) return { state: "incomplete", parts, quick: say`End this statement with ${code(";", "delimiter")}.`, whole: say`C# needs a semicolon here.`, details: [], missing: "terminator" };
    const { loop, braceless, crossedMethod } = enclosingLoop(item, ctx, isBreak);
    if (!loop) {
      return {
        state: "malformed",
        parts,
        quick: isBreak
          ? say`${ref(kw, "keyword")} has no loop (or ${code("switch", "keyword")}) around it to leave, so C# reports an error.`
          : say`${ref(kw, "keyword")} has no loop around it, so C# reports an error.`,
        whole: say`A ${term(isBreak ? "break statement" : "continue statement")} outside a loop.`,
        details: crossedMethod ? [say`A loop outside the method doesn't count: ${code(kw.text, "keyword")} works only in a loop inside the same method.`] : [],
      };
    }
    const first = ctx.sig(loop)[0].text;
    const loopName = say`the ${LOOP_TITLES[first]} on line ${loop.startLine}`;
    const details = [];
    if (!isBreak) {
      details.push(first === "for"
        ? say`In a ${code("for", "keyword")} loop, the update (such as ${code("i++", "identifier")}) still runs before the condition is checked again.`
        : first === "foreach" ? say`The loop goes on with the next item, if there is one.` : say`The loop's condition is checked again before the next repetition.`);
    }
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
  example: { code: "for (int i = 0; i < 10; i++) {\n    if (i == 3) {\n        break;\n    }\n    Console.WriteLine(i);\n}", note: "When the program runs, this prints 0, 1 and 2; when i is 3, break ends the loop." },
  commonMistakes: [{ mistake: say`Using ${code("break", "keyword")} to leave an if.`, hint: say`${code("break", "keyword")} leaves the loop around the if, not just the if.` }],
  lessonRefs: ["loops"],
  verification: [
    { source: "while (true) {\n    break;\n}", item: 1, expect: { state: "recognized", quick: "Leaves the while loop on line 1 straight away; the program continues after its closing }." } },
    { source: "break;", expect: { state: "malformed" } },
  ],
};

// A block on its own: { … } grouping statements and limiting the scope of
// the variables declared in it.
const plainBlock = {
  id: "csharp.block",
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
      details: [say`A variable declared inside the block exists only until its closing ${code("}", "delimiter")}. In C#, it can't reuse the name of a variable from the code around the block.`],
      block: { title: "block", plain: true },
    };
  },
  theory: [say`A ${term("block")} groups statements between ${code("{", "delimiter")} and ${code("}", "delimiter")}. Variables declared inside it can be used only inside it (its ${term("scope")}).`],
  example: { code: "{\n    int temp = 5;\n}", note: "temp exists only inside the block." },
  commonMistakes: [{ mistake: say`Using a variable after the block that declared it has closed.`, hint: say`Declare it before the block if the code after the block needs it.` }],
  lessonRefs: ["code-structure"],
  verification: [{ source: "{\n    int x = 1;\n}", expect: { state: "recognized", quick: "Starts a block: the statements up to the matching } on line 3 are grouped together." } }],
};

const blockClose = {
  id: "csharp.block-close",
  conceptId: "blocks",
  title: "Closing brace",
  kinds: ["close"],
  coverage: { supported: ["}"], limitations: [] },
  match(item, ctx) {
    const header = item.opens !== null && item.opens !== undefined ? ctx.item(item.opens) : null;
    if (!header) return null;
    const m = ctx.matchOf(header.id);
    const what = m && m.fn ? (m.fn.isMain ? say`the ${code("Main", "identifier")} method` : say`the method ${code(m.fn.name, "identifier")}`) : m && m.block ? say`the ${m.block.title}` : say`the block`;
    const semi = item.endsStatement ? ctx.sig(item)[1] : null;
    return {
      state: "recognized",
      parts: [part(ctx.sig(item)[0], { role: "delimiter", label: "Block ends", term: `Closing brace matching the { on line ${header.startLine}` }), semi && terminatorPart(semi, "statement")],
      quick: m && m.block && m.block.plain ? say`Closes the block that starts on line ${header.startLine}.` : say`Closes the body of ${what} that starts on line ${header.startLine}.`,
      whole: say`A closing brace ends a ${term("block")}. Statements after it are outside that block.`,
      details: m && m.block && /^(class|struct|record|namespace) /.test(m.block.title) ? [] : [say`Variables declared inside this block can't be used after it.`],
    };
  },
  theory: [say`Every ${code("{", "delimiter")} needs a matching ${code("}", "delimiter")}. A block ends with ${code("}", "delimiter")} and no semicolon.`],
  example: { code: "if (ok) {\n    Go();\n}", note: "The } closes the if block." },
  commonMistakes: [],
  lessonRefs: ["code-structure"],
  verification: [{ source: "class Program {\n}", item: 1, expect: { state: "recognized", quick: "Closes the body of the class Program that starts on line 1." } }],
};

// A local variable used before its declaration (in the same block or an
// enclosing one) is a compile-time error in C#. This is reliable without
// running anything: the scope is the whole block, and the rule is textual.
function useBeforeDeclaration(item, ctx) {
  const sig = ctx.sig(item);
  for (let i = 0; i < sig.length; i += 1) {
    const t = sig[i];
    if (t.type !== "identifier") continue;
    const prev = sig[i - 1];
    const next = sig[i + 1];
    if (prev && prev.text === ".") continue;
    if (next && next.text === "(") continue;
    if (next && next.text === ":" && prev && (prev.text === "(" || prev.text === ",")) continue;
    const r = resolveName(ctx, t.text, t.start);
    if (r.status === "before") return { token: t, decl: r.decl };
  }
  return null;
}

function withUseBeforeDeclarationCheck(entry) {
  return {
    ...entry,
    match(item, ctx) {
      const result = entry.match(item, ctx);
      if (!result || result.state === "incomplete" || result.state === "malformed") return result;
      const use = useBeforeDeclaration(item, ctx);
      if (!use) {
        const unassigned = unassignedUse(item, ctx);
        if (!unassigned) return result;
        return {
          ...result,
          state: "malformed",
          quick: say`${ref(unassigned.token, "identifier")} has no value yet: it was declared on line ${unassigned.decl.line} without a starting value, and nothing gives it one before this line. C# reports an error (use of unassigned local variable).`,
          details: [say`Give it a value first, for example ${code(`${unassigned.decl.type} ${unassigned.token.text} = 0;`, "type")} or ${code(`${unassigned.token.text} = …;`, "identifier")} on an earlier line.`, ...(result.details || [])],
        };
      }
      return {
        ...result,
        state: "malformed",
        quick: say`${ref(use.token, "identifier")} is declared later in this block (line ${use.decl.line}). C# doesn't allow using a local variable before its declaration; move the declaration above this line.`,
        details: [say`A local variable's scope is its whole block, so the name already refers to the later declaration here, even if a field or an earlier variable elsewhere has the same name.`, ...(result.details || [])],
      };
    },
  };
}

const FOREIGN_SIGNS = [
  { pattern: /^\s*#include\b|\bcout\s*<<|\bstd::/, hint: "C++" },
  { pattern: /^\s*(def|elif)\b|^\s*print\s*\(|:\s*$/, hint: "Python" },
  { pattern: /\bconsole\.log\b|^\s*(let|const)\s+\w+\s*=/, hint: "JavaScript" },
];

export const csharpCatalogue = {
  version: CATALOGUE_VERSION,
  entries: [
    comment,
    usingDirective,
    typeDeclaration,
    ifStatement,
    elseIfStatement,
    elseStatement,
    whileLoop,
    forLoop,
    returnStatement,
    breakContinue,
    consoleOutput,
    methodDeclaration,
    declaration,
    increment,
    assignment,
    callStatement,
    plainBlock,
    blockClose,
  ].map((entry) => (["csharp.comment", "csharp.using", "csharp.type-declaration", "csharp.method", "csharp.block", "csharp.block-close"].includes(entry.id) ? entry : withUseBeforeDeclarationCheck(entry))),
  foreignHint(item, ctx) {
    const text = ctx.text(item);
    const sign = FOREIGN_SIGNS.find((s) => s.pattern.test(text));
    if (!sign) return null;
    return say`This doesn't look like C# (it resembles ${sign.hint}). ISeeCode explains code only in the language you select, so it can't explain this line as C#.`;
  },
};
