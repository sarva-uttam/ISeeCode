// C++ teaching catalogue. Owns C++ syntax recognition, terminology and
// beginner guidance. It explains standard C++ source; it is unrelated to the
// ISeeCode teaching-language interpreter in src/.

import { say, code, term, list } from "../shared/text.js";
import { Cursor, part, ref, refTokens, splitTopLevel, textOf, newDeclarationAfter } from "../shared/match.js";

// Words that can begin a new declaration (besides type keywords).
const CPP_DECLARATION_STARTERS = new Set(["auto", "const", "unsigned", "signed", "static", "string", "std"]);
import { expressionParts } from "../shared/expression.js";

export const CATALOGUE_VERSION = "cpp-1.1.0";

const LIB_HEADERS = {
  iostream: "input and output with streams such as cout and cin",
  string: "the std::string text type",
  cmath: "maths functions such as sqrt and pow",
  vector: "the std::vector resizable list",
  iomanip: "output formatting helpers such as setprecision",
  cstdlib: "general utilities such as rand",
  array: "the fixed-size std::array",
};

const STREAMS = {
  cout: { label: "Output stream", term: "std::cout, the standard output stream (usually the screen)" },
  cin: { label: "Input stream", term: "std::cin, the standard input stream (usually the keyboard)" },
  cerr: { label: "Error stream", term: "std::cerr, the standard error stream" },
  endl: { label: "End line", term: "std::endl: writes a new line and flushes the output" },
};

const TYPE_PHRASES = {
  int: "a whole-number",
  long: "a large whole-number",
  short: "a small whole-number",
  unsigned: "a non-negative whole-number",
  double: "a decimal-number",
  float: "a decimal-number",
  char: "a single-character",
  bool: "a true/false",
  string: "a text",
  "std::string": "a text",
  auto: "a",
};

const TYPE_TERMS = {
  int: "Keyword naming the integer (whole-number) type",
  long: "Keyword naming a larger integer type",
  short: "Keyword naming a smaller integer type",
  unsigned: "Keyword making an integer type non-negative",
  double: "Keyword naming the double-precision floating-point type",
  float: "Keyword naming the single-precision floating-point type",
  char: "Keyword naming the character type",
  bool: "Keyword naming the Boolean (true/false) type",
  void: "Keyword meaning “no value”",
  auto: "Keyword asking the compiler to work out the type from the starting value",
  string: "Standard library type name for text (std::string); not a keyword",
  "std::string": "Standard library type for text",
};

// ---------------------------------------------------------------------------
// Shared C++ parsing helpers

function parseType(c) {
  const start = c.pos;
  const tokens = [];
  const constTok = c.accept("const");
  if (constTok) tokens.push(constTok);

  const lexicon = { typeKeywords: new Set(["int", "double", "float", "char", "bool", "void", "long", "short", "unsigned", "signed", "auto", "wchar_t"]) };
  if (c.isType("keyword") && lexicon.typeKeywords.has(c.peek().text)) {
    while (c.isType("keyword") && lexicon.typeKeywords.has(c.peek().text)) tokens.push(c.next());
  } else if (c.isType("identifier") && c.peek().text === "std" && c.is("::", 1) && c.isType("identifier", 2)) {
    tokens.push(c.next(), c.next(), c.next());
  } else if (c.isType("identifier") && c.isType("identifier", 1)) {
    tokens.push(c.next());
  } else {
    c.pos = start;
    return null;
  }
  if (c.is("&") || c.is("*")) tokens.push(c.next());
  const names = tokens.filter((t) => t.text !== "const").map((t) => t.text);
  return { tokens, text: names.join(names.includes("::") ? "" : " "), isConst: Boolean(constTok) };
}

function typeKey(type) {
  const text = type.text.replace(/\s+/g, " ");
  if (TYPE_PHRASES[text]) return text;
  const lastWord = type.tokens[type.tokens.length - 1].text;
  if (text.startsWith("unsigned")) return "unsigned";
  if (text.startsWith("long")) return "long";
  return TYPE_PHRASES[lastWord] ? lastWord : text;
}

function typePhrase(type) {
  if (isPointerOrReference(type)) return "a";
  return TYPE_PHRASES[typeKey(type)] || `a ${type.text}`;
}

// Pointers and references are recognised but not taught yet.
function isPointerOrReference(type) {
  return type.tokens.some((t) => t.text === "&" || t.text === "*" || t.text === "&&");
}

function typeParts(type) {
  const parts = [];
  for (const token of type.tokens) {
    if (token.text === "const") {
      parts.push(part(token, { role: "keyword", label: "Constant", term: "Keyword: the value cannot be changed after initialization" }));
    }
  }
  const core = type.tokens.filter((t) => t.text !== "const" && t.text !== "&" && t.text !== "*");
  const key = typeKey(type);
  parts.push(
    part(core, {
      role: "type",
      label: "Type",
      term: TYPE_TERMS[key] || `Type name ${type.text}`,
      conceptId: "types",
    })
  );
  const modifier = type.tokens.find((t) => t.text === "&" || t.text === "*");
  if (modifier) {
    parts.push(
      part(modifier, {
        role: "operator",
        label: modifier.text === "&" ? "Reference" : "Pointer",
        term: modifier.text === "&" ? "Makes this a reference to another variable" : "Makes this a pointer (stores an address)",
      })
    );
  }
  return parts;
}

function terminatorPart(token, what) {
  return part(token, { role: "delimiter", label: "Terminator", term: `Semicolon ending this ${what}` });
}

function lastIsSemicolon(tokens) {
  const last = tokens[tokens.length - 1];
  return Boolean(last && last.text === ";" && last.type === "punctuation");
}

function lineOf(ctx, item) {
  return item.startLine;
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

const COMPARISONS = new Set(["==", "!=", "<", ">", "<=", ">="]);
const INTEGER_TYPES = new Set(["int", "long", "short", "unsigned", "long long", "unsigned int", "long int", "short int", "unsigned long"]);

// What makes a condition true or false, for the condition actually written.
function conditionDetails(cond, ctx) {
  const top = [];
  let depth = 0;
  for (const t of cond) {
    if (t.type === "punctuation" && "([".includes(t.text)) depth += 1;
    else if (t.type === "punctuation" && ")]".includes(t.text)) depth -= 1;
    else if (depth === 0) top.push(t);
  }
  const details = [];
  const comparison = top.find((t) => t.type === "operator" && COMPARISONS.has(t.text));
  if (comparison) details.push(say`${code(comparison.text, "operator", comparison.index)} compares two values and gives ${code("true", "literal")} or ${code("false", "literal")}.`);
  const and = top.some((t) => t.text === "&&");
  const or = top.some((t) => t.text === "||");
  if (and || or) details.push(say`${and ? say`${code("&&", "operator")} is true only when both sides are true` : ""}${and && or ? "; " : ""}${or ? say`${code("||", "operator")} is true when at least one side is` : ""}.`);
  if (!comparison && !and && !or) {
    const single = cond.length === 1 && cond[0].type === "identifier" ? ctx.lookup(cond[0].text, cond[0].start) : null;
    if (single && single.type === "bool") details.push(say`${ref(cond[0], "identifier")} is a true/false (${code("bool", "type")}) variable, so its value is the condition.`);
    else if (!(cond.length === 1 && ["true", "false"].includes(cond[0].text))) details.push(say`C++ turns this value into true or false: zero is false, and any other value is true.`);
  }
  return details;
}

const BRACELESS_NOTE = say`Without braces, only that one statement depends on the condition. Braces around it make the body clear and stay correct when more lines are added.`;
const BRACELESS_LOOP_NOTE = say`Without braces, only that one statement is repeated. Braces around it make the loop body clear and stay correct when more lines are added.`;

function functionOfItem(item, ctx) {
  let parentId = item.parent;
  while (parentId !== null && parentId !== undefined) {
    const parent = ctx.item(parentId);
    const match = ctx.matchOf(parentId);
    if (match && match.fn) return match.fn;
    parentId = parent ? parent.parent : null;
  }
  return null;
}

const OPERATORS = {
  "+": ["Addition", "Arithmetic operator: adds the two operands"],
  "-": ["Subtraction", "Arithmetic operator: subtracts the right operand from the left"],
  "*": ["Multiplication", "Arithmetic operator: multiplies the operands"],
  "/": ["Division", "Arithmetic operator: divides. With two integers the result is a whole number (7 / 2 is 3)"],
  "%": ["Remainder", "Arithmetic operator: the remainder after integer division (7 % 2 is 1)"],
  "==": ["Equal to", "Comparison operator: true when both sides are equal"],
  "!=": ["Not equal", "Comparison operator: true when the sides differ"],
  "<": ["Less than", "Comparison operator: true when the left is smaller"],
  ">": ["Greater than", "Comparison operator: true when the left is larger"],
  "<=": ["At most", "Comparison operator: less than or equal to"],
  ">=": ["At least", "Comparison operator: greater than or equal to"],
  "&&": ["Logical AND", "Logical operator: true only when both conditions are true"],
  "||": ["Logical OR", "Logical operator: true when at least one condition is true"],
  "!": ["Logical NOT", "Logical operator: reverses true and false"],
  "=": ["Assignment", "Assignment operator: stores the right-hand value in the left-hand variable"],
  "+=": ["Add and assign", "Compound assignment: adds the right value to the variable"],
  "-=": ["Subtract and assign", "Compound assignment: subtracts the right value from the variable"],
  "*=": ["Multiply and assign", "Compound assignment: multiplies the variable by the right value"],
  "/=": ["Divide and assign", "Compound assignment: divides the variable by the right value"],
  "%=": ["Remainder and assign", "Compound assignment: stores the remainder"],
  "++": ["Increment", "Increment operator: adds 1 to the variable"],
  "--": ["Decrement", "Decrement operator: subtracts 1 from the variable"],
  "::": ["Scope", "Scope resolution operator: names something inside a namespace, as in std::cout"],
  ".": ["Member access", "Member access operator: reaches a member of an object"],
  "<<": ["Shift left", "Bitwise left shift (moves bits left). With cout it means insertion instead"],
  ">>": ["Shift right", "Bitwise right shift. With cin it means extraction instead"],
  "?": ["Conditional", "Conditional operator: condition ? value-if-true : value-if-false"],
  ":": ["Conditional", "Separates the two choices of the conditional operator"],
};

function describe(ctx) {
  return {
    operator(token, info) {
      if (token.text === "-" && info.unary) return { label: "Negative", term: "Unary minus: makes the value negative" };
      if (token.text === "+" && info.unary) return { label: "Positive", term: "Unary plus" };
      const entry = OPERATORS[token.text];
      if (!entry) return { label: "Operator", term: `Operator ${token.text}` };
      return { label: entry[0], term: entry[1] };
    },
    literal(token) {
      if (token.type === "number") {
        return /[.eE]/.test(token.text) && !/^0[xX]/.test(token.text)
          ? { label: "Literal", term: "Floating-point literal (a number with a decimal part)" }
          : { label: "Literal", term: "Integer literal (a whole number written directly in the code)" };
      }
      if (token.type === "string") return { label: "Literal", term: "String literal: text in double quotes" };
      if (token.type === "char") return { label: "Literal", term: "Character literal: one character in single quotes" };
      if (token.text === "nullptr") return { label: "Literal", term: "Null pointer literal" };
      return { label: "Literal", term: "Boolean literal (true or false)" };
    },
    name(token, info) {
      if (token.text === "std" && info.isObject) {
        return { label: "Namespace", term: "std, the namespace that holds the C++ standard library" };
      }
      if (STREAMS[token.text]) return { ...STREAMS[token.text] };
      if (info.isCall) {
        const defs = functionsNamed(token.text, ctx);
        if (defs.length > 1) return { label: "Function name", term: `Calls a function named ${token.text}. There are ${defs.length} functions with this name (lines ${defs.map((d) => d.line).join(", ")}); the argument types decide which one runs, which ISeeCode doesn't work out` };
        return defs.length
          ? { label: "Function name", term: `Calls the function ${token.text} (defined on line ${defs[0].line})` }
          : { label: "Function name", term: `Calls a function named ${token.text}; ISeeCode can't see its definition in this code` };
      }
      if (info.isMemberName) return { label: "Member", term: `Member named ${token.text}` };
      const decl = ctx.lookup(token.text, token.start);
      if (decl && decl.kind === "parameter") {
        return { label: "Parameter", term: `Uses the parameter ${token.text} of ${decl.fn ? `the function ${decl.fn}` : "this function"} (line ${decl.line}): the value given by the caller` };
      }
      if (decl) {
        return { label: "Identifier", term: `Names the variable ${token.text} (declared on line ${decl.line}); reads its value` };
      }
      return { label: "Identifier", term: `Names ${token.text}; ISeeCode can't see where it is declared` };
    },
  };
}

function exprParts(tokens, ctx) {
  return labelCalls(expressionParts(tokens, describe(ctx), ctx), tokens, ctx);
}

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

// "Still being written" guidance for an unclosed bracket, or null.
function unclosedGuidance(tokens) {
  const open = unclosedBracket(tokens);
  if (!open) return null;
  const closer = { "(": ")", "[": "]", "{": "}" }[open.text];
  const i = tokens.indexOf(open);
  const callee = open.text === "(" && tokens[i - 1]?.type === "identifier" ? tokens[i - 1] : null;
  return callee
    ? say`Still being written: the call to ${ref(callee, "identifier")} needs its closing ${code(closer, "delimiter")}.`
    : say`Still being written: this ${code(open.text, "delimiter")} needs a matching ${code(closer, "delimiter")}.`;
}

// What a call refers to. Pairs arguments with parameters only when exactly
// one definition with a known parameter list is visible; reports a count
// mismatch only when no parameter has a default and there is no "...".
// Functions a name can refer to. A prototype (declaration without a body)
// and the definition of the same function are one function, so prototypes
// count only when no definition is visible.
function functionsNamed(nameText, ctx) {
  const all = ctx.lookupFunctions(nameText);
  const definitions = all.filter((d) => !d.unknownParams);
  return definitions.length ? definitions : all.slice(0, 1);
}

function callInfo(nameText, argGroups, ctx) {
  const defs = functionsNamed(nameText, ctx);
  if (defs.length !== 1) return { fn: defs[0] || null, ambiguous: defs.length > 1, defs, pairs: [], mismatch: null };
  const fn = defs[0];
  const known = Array.isArray(fn.params) && !fn.unknownParams;
  const pairs = known ? argGroups.slice(0, fn.params.length).map((group, i) => ({ group, param: fn.params[i] })) : [];
  const mismatch = known && !fn.hasDefaults && !fn.variadic && argGroups.length !== fn.params.length ? { expected: fn.params.length, given: argGroups.length } : null;
  return { fn, ambiguous: false, defs, pairs, mismatch };
}

// Single spaces between tokens that were separated in the source; text
// inside a token (such as a string) is kept exactly.
function compactText(tokens, source) {
  return tokens.map((t, i) => (i && source.slice(tokens[i - 1].end, t.start).trim() === "" && t.start > tokens[i - 1].end ? " " : "") + t.text).join("");
}

// Every call in an expression: its parentheses hold "Arguments", and each
// argument that is a single name or value is labelled "Argument" (and paired
// with its parameter when that is certain). Longer arguments keep their
// component labels; the parentheses say what they hold.
function labelCalls(parts, tokens, ctx) {
  const byToken = new Map();
  parts.forEach((p, i) => { if (p) byToken.set(p.tokens[0], i); });
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    const name = tokens[i];
    const open = tokens[i + 1];
    if (name.type !== "identifier" || open.type !== "punctuation" || open.text !== "(") continue;
    let depth = 0;
    let end = tokens.length;
    for (let j = i + 1; j < tokens.length; j += 1) {
      if (tokens[j].type !== "punctuation") continue;
      if ("([{".includes(tokens[j].text)) depth += 1;
      else if (")]}".includes(tokens[j].text) && --depth === 0) { end = j; break; }
    }
    const groups = splitTopLevel(tokens.slice(i + 2, end));
    const info = callInfo(name.text, groups, ctx);
    const parenIndex = byToken.get(open.index);
    if (parenIndex !== undefined) {
      const holding = groups.length ? `the ${groups.length === 1 ? "argument" : `${groups.length} arguments`}` : "no arguments";
      parts[parenIndex] = { ...parts[parenIndex], label: "Arguments", term: `Parentheses holding ${holding} of the call to ${name.text}` };
    }
    groups.forEach((group, k) => {
      if (group.length !== 1) return;
      const at = byToken.get(group[0].index);
      if (at === undefined) return;
      const param = info.pairs[k]?.param;
      parts[at] = { ...parts[at], label: "Argument", term: `Argument ${k + 1} of the call to ${name.text}${param ? `, given to the parameter ${param}` : ""}. ${parts[at].term}` };
    });
  }
  return parts;
}

function shorten(text, max = 32) {
  const oneLine = text.replace(/\s+/g, " ");
  return oneLine.length > max ? null : oneLine;
}

// ---------------------------------------------------------------------------
// Entries

const comment = {
  id: "cpp.comment",
  conceptId: "comments",
  title: "Comment",
  kinds: ["comment"],
  coverage: { supported: ["// line comment", "/* block comment */"], limitations: [] },
  match(item, ctx) {
    const token = ctx.sig(item)[0];
    const isBlock = token.commentStyle === "block";
    return {
      state: token.unterminated ? "incomplete" : "recognized",
      parts: [
        part(token, {
          role: "comment",
          label: "Comment",
          term: isBlock ? "Block comment between /* and */" : "Line comment starting with //",
        }),
      ],
      quick: token.unterminated
        ? say`This comment is still open. Close it with ${code("*/", "comment")}.`
        : say`A comment: a note for people reading the code. The compiler ignores it.`,
      whole: say`${isBlock ? "A block comment can span several lines." : "A line comment runs from // to the end of the line."}`,
      details: [],
    };
  },
  theory: [
    say`Comments explain intent to human readers. They do not change what the program does.`,
    say`Use ${code("//", "comment")} for a short note and ${code("/* … */", "comment")} for a longer one.`,
  ],
  example: { code: "// Store the player's score\nint score = 0;", note: "The comment describes the line below it." },
  commonMistakes: [
    { mistake: say`Forgetting the closing ${code("*/", "comment")}.`, hint: say`Everything after an unclosed ${code("/*", "comment")} becomes part of the comment.` },
  ],
  lessonRefs: ["code-structure"],
  verification: [
    { source: "// hello", expect: { state: "recognized", quick: "A comment: a note for people reading the code. The compiler ignores it." } },
    { source: "/* open", expect: { state: "incomplete" } },
  ],
};

const include = {
  id: "cpp.include",
  conceptId: "program-structure",
  title: "#include directive",
  kinds: ["directive"],
  coverage: {
    supported: ["#include <header>", '#include "file.h"'],
    limitations: ["Other preprocessor directives such as #define are not explained yet."],
  },
  match(item, ctx) {
    const [directive, target] = ctx.sig(item);
    if (directive.text.replace(/\s+/g, "") !== "#include") return null;
    const parts = [
      part(directive, { role: "keyword", label: "Directive", term: "Preprocessor directive that copies in a header before compiling" }),
    ];
    if (!target) {
      return {
        state: "incomplete",
        parts,
        quick: say`An include directive. Next, name the header, for example ${code("<iostream>", "literal")}.`,
        whole: say`${code("#include", "keyword")} needs a header name after it.`,
        details: [],
      };
    }
    const name = target.text.replace(/^[<"]|[>"]$/g, "");
    parts.push(
      part(target, {
        role: "literal",
        label: "Header",
        term: target.text.startsWith("<") ? "Standard or system header name in angle brackets" : "Your own header file in quotes",
      })
    );
    if (target.unterminated) {
      return {
        state: "incomplete",
        parts,
        quick: say`Close the header name with ${code(">", "delimiter")}.`,
        whole: say`The header name is not closed yet.`,
        details: [],
      };
    }
    const purpose = LIB_HEADERS[name];
    return {
      state: "recognized",
      parts,
      quick: purpose
        ? say`Includes the ${code(name, "literal", target.index)} library, which provides ${purpose}.`
        : say`Includes the header ${code(name, "literal", target.index)} so this file can use what it declares.`,
      whole: say`A preprocessor directive. Before compiling, the contents of the ${code(name, "literal")} header are made available to this file.`,
      details: [say`Lines starting with ${code("#", "keyword")} are handled by the preprocessor, before the compiler reads the rest. They do not end with a semicolon.`],
    };
  },
  theory: [
    say`A ${term("header")} declares names you can use, such as ${code("cout", "identifier")} from ${code("<iostream>", "literal")}.`,
    say`Directives are not statements, so no semicolon follows them.`,
  ],
  example: { code: "#include <iostream>\n\nint main() {\n    std::cout << \"Hi\";\n}", note: "cout comes from <iostream>." },
  commonMistakes: [
    { mistake: say`Adding a semicolon: ${code("#include <iostream>;", "keyword")}.`, hint: say`Directives end at the end of the line; most compilers warn about the extra ;.` },
    { mistake: say`Using ${code("cout", "identifier")} without including ${code("<iostream>", "literal")}.`, hint: say`The compiler will not know the name cout.` },
  ],
  lessonRefs: ["program-structure"],
  verification: [
    { source: "#include <iostream>", expect: { state: "recognized", quick: "Includes the iostream library, which provides input and output with streams such as cout and cin." } },
    { source: "#include <iostream", expect: { state: "incomplete" } },
  ],
};

const usingNamespace = {
  id: "cpp.using-namespace",
  conceptId: "program-structure",
  title: "using namespace",
  kinds: ["statement"],
  coverage: { supported: ["using namespace std;"], limitations: ["using-declarations such as using std::cout; are not explained separately."] },
  match(item, ctx) {
    const c = new Cursor(ctx.sig(item));
    const usingTok = c.accept("using");
    if (!usingTok) return null;
    const nsTok = c.accept("namespace");
    if (!nsTok) return null;
    const name = c.acceptType("identifier");
    const semi = c.accept(";");
    const parts = [
      part(usingTok, { role: "keyword", label: "Keyword", term: "using: brings names into view" }),
      part(nsTok, { role: "keyword", label: "Keyword", term: "namespace: refers to a named group of declarations" }),
      name && part(name, { role: "identifier", label: "Namespace", term: name.text === "std" ? "std, the standard library namespace" : `Namespace ${name.text}` }),
      semi && terminatorPart(semi, "using-directive"),
    ];
    if (!name || !semi) {
      return {
        state: "incomplete",
        parts,
        quick: name
          ? say`Finish with ${code(";", "delimiter")}.`
          : say`Name the namespace, usually ${code("std", "identifier")}, then ${code(";", "delimiter")}.`,
        whole: say`A using-directive that is not finished yet.`,
        details: [],
      };
    }
    return {
      state: "recognized",
      parts,
      quick:
        name.text === "std"
          ? say`Lets you write ${code("cout", "identifier")} instead of ${code("std::cout", "identifier")} for standard library names.`
          : say`Makes the names in the namespace ${ref(name, "identifier")} usable without a prefix.`,
      whole: say`A using-directive: names from ${ref(name, "identifier")} can now be written without ${code(`${name.text}::`, "identifier")}.`,
      details: [],
    };
  },
  theory: [
    say`The C++ standard library lives in the namespace ${code("std", "identifier")}. Its full names look like ${code("std::cout", "identifier")}.`,
    say`Many beginner examples use ${code("using namespace std;", "keyword")} for brevity. Larger programs often write ${code("std::", "identifier")} explicitly to avoid name clashes.`,
  ],
  example: { code: "using namespace std;\ncout << \"Hi\";", note: "Without the using-directive you would write std::cout." },
  commonMistakes: [{ mistake: say`Writing ${code("using namespace std", "keyword")} without ;.`, hint: say`A using-directive is a declaration, and it ends with ${code(";", "delimiter")}.` }],
  lessonRefs: ["program-structure"],
  verification: [
    { source: "using namespace std;", expect: { state: "recognized", quick: "Lets you write cout instead of std::cout for standard library names." } },
    { source: "using namespace", expect: { state: "incomplete" } },
  ],
};

function parseParams(tokens, ctx) {
  const groups = splitTopLevel(tokens);
  const params = [];
  const parts = [];
  let hasDefaults = false;
  let variadic = false;
  for (const group of groups) {
    if (group.some((t) => t.text === "...")) {
      variadic = true;
      continue;
    }
    if (group.length === 1 && group[0].text === "void") {
      parts.push(part(group[0], { role: "type", label: "No parameters", term: "void here means the function takes no parameters" }));
      continue;
    }
    const c = new Cursor(group);
    const type = parseType(c);
    const name = c.acceptType("identifier");
    if (type) parts.push(...typeParts(type).map((p) => p && { ...p, label: "Parameter type" }));
    if (name) {
      params.push({ name: name.text, type: type ? type.text : null, token: name });
      parts.push(part(name, { role: "identifier", label: "Parameter", term: `Parameter ${name.text}: a variable that receives a value (an argument) when the function is called` }));
    }
    const rest = c.rest();
    if (rest.length && rest[0].text === "=") {
      hasDefaults = true;
      parts.push(part(rest[0], { role: "operator", label: "Default argument", term: "= here gives the parameter a default value, used when a call leaves this argument out" }), ...exprParts(rest.slice(1), ctx));
    } else if (rest.length) parts.push(...exprParts(rest, ctx));
  }
  const commas = tokens.filter((t) => t.text === "," && t.type === "punctuation");
  for (const comma of commas) parts.push(part(comma, { role: "delimiter", label: "Separator", term: "Comma separating parameters" }));
  return { params, parts, hasDefaults, variadic };
}

const functionDefinition = {
  id: "cpp.function-definition",
  conceptId: "functions",
  title: "Function definition",
  kinds: ["header", "statement"],
  coverage: {
    supported: ["int main() {", "type name(type a, type b) {", "void name() {", "type name(type a, type b = value) {", "type name(type a);"],
    limitations: [
      "Parameters are simple value parameters; references, pointers and arrays as parameters are not taught yet.",
      "Templates and member functions are not explained yet. With overloads, calls are not resolved to one definition.",
    ],
  },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const type = parseType(c);
    if (!type) return null;
    const name = c.acceptType("identifier");
    if (!name) return null;
    const open = c.accept("(");
    if (!open) return null;
    const paramTokens = c.until([")"]);
    const close = c.accept(")");
    const brace = c.accept("{");
    const semi = !brace ? c.accept(";") : null;
    if (!c.atEnd()) return null;

    const isMain = name.text === "main";
    if (item.kind === "statement") {
      // A parameter list with values (add(2, 3)) is a call, not a header.
      if (paramTokens.some((t) => ["number", "string", "char"].includes(t.type))) return null;
      const headerParts = [
        ...typeParts(type).map((p) => p && { ...p, label: "Return type" }),
        part(name, { role: "identifier", label: "Function name", term: `Identifier naming the function ${name.text}` }),
        part([open, close].filter(Boolean), { role: "delimiter", label: "Parameter list", term: "Parentheses holding the parameter list" }),
      ];
      if (semi && close) {
        ctx.declare({ name: name.text, kind: "function", line: item.startLine, offset: item.start, params: [], unknownParams: true, returnType: type.text });
        return {
          state: "recognized",
          parts: [...headerParts, terminatorPart(semi, "function declaration")],
          quick: say`Declares that a function called ${ref(name, "identifier")} exists (a prototype); its body is defined elsewhere.`,
          whole: say`A ${term("function declaration")} (prototype): the header followed by ${code(";", "delimiter")} instead of a body.`,
          details: [],
          coverageNote: true,
        };
      }
      return {
        state: "incomplete",
        parts: headerParts,
        quick: close
          ? say`Defining ${isMain ? code("main", "identifier", name.index) : say`the function ${ref(name, "identifier")}`}: add ${code("{", "delimiter")} to start its body.`
          : say`Defining ${ref(name, "identifier")}: list any parameters, then close with ${code(")", "delimiter")}.`,
        whole: say`An unfinished function header.`,
        details: [],
      };
    }
    if (!close || !brace) return null;
    const { params, parts: paramParts, hasDefaults, variadic } = parseParams(paramTokens, ctx);
    const closeItem = item.closeItem !== null && item.closeItem !== undefined ? ctx.item(item.closeItem) : null;
    const scopeEnd = closeItem ? closeItem.end : null;
    ctx.declare({ name: name.text, kind: "function", line: item.startLine, offset: item.start, params: params.map((p) => p.name), hasDefaults, variadic, returnType: type.text });
    for (const p of params) {
      ctx.declare({ name: p.name, kind: "parameter", type: p.type, fn: name.text, line: item.startLine, offset: p.token.start, scopeEnd });
    }

    const returnsNothing = type.text === "void";
    const parts = [
      ...typeParts(type).map((p) => p && { ...p, label: "Return type", term: returnsNothing ? "void: this function does not return a value" : `${p.term}; the type of value this function returns` }),
      part(name, {
        role: "identifier",
        label: isMain ? "Function name" : "Function name",
        term: isMain ? "main: the function where every C++ program starts" : `Identifier naming the function ${name.text}`,
      }),
      part([open, close], { role: "delimiter", label: "Parameter list", term: params.length ? "Parentheses holding the parameter list" : "Empty parentheses: no parameters" }),
      ...paramParts,
      part(brace, { role: "delimiter", label: "Body starts", term: "Opening brace: the function body (its statements) starts here" }),
    ];
    const paramPhrase = params.length
      ? say` It takes ${list(params.map((p) => code(p.name, "identifier", p.token.index)))} as ${params.length === 1 ? "a parameter" : "parameters"}.`
      : "";
    const closesAt = closeItem ? say` The body ends at the matching ${code("}", "delimiter")} on line ${closeItem.startLine}.` : "";

    if (isMain && type.text !== "int") {
      return {
        state: "malformed",
        fn: { name: name.text, isMain, returnType: type.text, line: item.startLine },
        parts,
        quick: say`In standard C++, ${code("main", "identifier", name.index)} must return ${code("int", "type")}: write ${code("int main()", "type")}. ${code(`${type.text} main`, "type")} is a compile error (GCC: “'::main' must return 'int'”).`,
        whole: say`A function definition for ${code("main", "identifier")} with the wrong return type.`,
        details: [],
      };
    }
    return {
      state: "recognized",
      fn: { name: name.text, isMain, returnType: type.text, line: item.startLine },
      parts,
      quick: isMain
        ? say`Starts the ${code("main", "identifier", name.index)} function, where the program begins running.`
        : returnsNothing
          ? say`Defines a function called ${ref(name, "identifier")} that does not return a value.${paramPhrase}`
          : isPointerOrReference(type)
            ? say`Defines a function called ${ref(name, "identifier")} that returns a value of type ${refTokens(type.tokens, "type", ctx.source)} (pointers and references aren't taught yet).${paramPhrase}`
            : say`Defines a function called ${ref(name, "identifier")} that returns ${typePhrase(type)} value.${paramPhrase}`,
      whole: say`A function definition: the header (return type, name, parameters) followed by a body in braces.${closesAt}`,
      details: isMain
        ? [say`Every C++ program has exactly one ${code("main", "identifier")} function. When it finishes, the program ends. Its ${code("int", "type")} return type lets it report success (${code("0", "literal")}) to the operating system.`]
        : [say`Writing a definition does not run the function. It runs when another statement ${term("calls")} it, for example ${code(`${name.text}(${params.map(() => "…").join(", ")});`, "identifier")}.`],
    };
  },
  theory: [
    say`A ${term("function")} is a named group of statements. Its header gives the ${term("return type")}, the ${term("name")} and the ${term("parameters")}.`,
    say`${term("Parameters")} are variables listed in the definition. ${term("Arguments")} are the actual values given in a call.`,
    say`The ${term("body")} between ${code("{", "delimiter")} and ${code("}", "delimiter")} runs each time the function is called.`,
  ],
  example: { code: "int add(int a, int b) {\n    return a + b;\n}", note: "a and b are parameters; add(2, 3) passes the arguments 2 and 3." },
  commonMistakes: [
    { mistake: say`Putting a semicolon before the body: ${code("int main(); {", "identifier")}.`, hint: say`The ${code(";", "delimiter")} turns the header into a separate declaration, and the ${code("{ … }", "delimiter")} after it no longer belongs to the function. Remove the ${code(";", "delimiter")}.` },
    { mistake: say`Forgetting the return type.`, hint: say`C++ requires a return type; use ${code("void", "type")} when nothing is returned.` },
  ],
  lessonRefs: ["functions", "program-structure"],
  verification: [
    { source: "int main() {\n}", expect: { state: "recognized", quick: "Starts the main function, where the program begins running." } },
    { source: "void greet(std::string name) {\n}", expect: { state: "recognized", quick: "Defines a function called greet that does not return a value. It takes name as a parameter." } },
    { source: "int add(int a, int b) {\n}", expect: { state: "recognized", quick: "Defines a function called add that returns a whole-number value. It takes a and b as parameters." } },
    { source: "int main()", expect: { state: "incomplete", quick: "Defining main: add { to start its body." } },
  ],
};

// How a starting or assigned value reads in a quick explanation: a literal
// is quoted as written; a name or expression is described, because static
// analysis does not know its value.
function declarationQuickValue(initTokens, ctx) {
  if (initTokens.length === 1) {
    const [token] = initTokens;
    if (token.type === "identifier") return say`the value of ${ref(token, "identifier")}`;
    return code(token.text, "literal", token.index);
  }
  if (initTokens.length === 2 && initTokens[0].text === "-" && initTokens[1].type === "number") {
    return code(`-${initTokens[1].text}`, "literal", initTokens[0].index);
  }
  const short = shorten(textOf(initTokens, ctx.source));
  return short ? say`the result of ${code(short, null, initTokens[0].index)}` : null;
}

// "starting at 45", "with the starting value "Ana"", "starting with the
// result of a + b": numbers start at a value; other literals are given one.
function startingWith(value, initTokens) {
  if (!value) return null;
  const numeric = initTokens.length === 1 ? initTokens[0].type === "number" : initTokens.length === 2 && initTokens[0].text === "-" && initTokens[1].type === "number";
  if (numeric) return say`starting at ${value}`;
  if (value.code !== undefined) return say`with the starting value ${value}`;
  return say`starting with ${value}`;
}

// int x = 5.7; stores 5. Only for a number written directly in the code.
function narrowedValue(type, initTokens) {
  if (!INTEGER_TYPES.has(typeKey(type)) && !INTEGER_TYPES.has(type.text)) return null;
  const negative = initTokens.length === 2 && initTokens[0].text === "-";
  const number = negative ? initTokens[1] : initTokens.length === 1 ? initTokens[0] : null;
  if (!number || number.type !== "number" || !/[.eE]/.test(number.text) || /^0[xX]/.test(number.text)) return null;
  const parsed = parseFloat(number.text.replace(/[fFlL]$/, ""));
  if (!Number.isFinite(parsed) || Number.isInteger(parsed)) return null;
  const written = `${negative ? "-" : ""}${number.text}`;
  return { written, stored: String(Math.trunc(negative ? -parsed : parsed)), token: negative ? initTokens[0] : number };
}

// a / b where both sides are whole numbers: integer division.
function integerDivision(initTokens, ctx) {
  if (initTokens.length !== 3 || initTokens[1].text !== "/") return null;
  const whole = (t) => (t.type === "number" && !/[.eE]/.test(t.text)) || (t.type === "identifier" && INTEGER_TYPES.has(ctx.lookup(t.text, t.start)?.type));
  return whole(initTokens[0]) && whole(initTokens[2]) ? initTokens : null;
}

// int a = 1, b = 2;  or  int a, b;  (one type, several variables)
function severalDeclarators({ item, ctx, type, phrase, first, tail, semi, parts }) {
  const groups = splitTopLevel(tail);
  const declarators = [];
  for (const [i, group] of groups.entries()) {
    const nameToken = i === 0 ? first : group[0];
    const rest = i === 0 ? group : group.slice(1);
    if (!nameToken || nameToken.type !== "identifier") return null;
    if (rest.length && (rest[0].text !== "=" || rest.length === 1)) return null;
    declarators.push({ name: nameToken, eq: rest[0] || null, value: rest.slice(1) });
  }
  let depth = 0;
  const commas = [];
  for (const t of tail) {
    if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
    else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
    else if (depth === 0 && t.text === ",") commas.push(t);
  }
  for (const d of declarators) {
    ctx.declare({ name: d.name.text, kind: "variable", type: type.text, line: item.startLine, offset: d.name.start, scopeEnd: ctx.scopeEndOf(item), parent: item.parent });
    parts.push(part(d.name, { role: "identifier", label: "Identifier", term: "Identifier naming one of the variables", conceptId: "identifiers" }));
    if (d.eq) parts.push(part(d.eq, { role: "operator", label: "Introduces initializer", term: "The = here introduces this variable's starting value", conceptId: "initialization" }));
    parts.push(...exprParts(d.value, ctx));
  }
  for (const comma of commas) parts.push(part(comma, { role: "delimiter", label: "Separator", term: "Comma separating the variables declared here" }));
  if (semi) parts.push(terminatorPart(semi, "declaration statement"));
  const count = ["", "one", "two", "three", "four", "five"][declarators.length] || String(declarators.length);
  const plural = phrase.replace(/^an? /, "");
  const each = declarators.map((d) => (d.value.length ? say`${ref(d.name, "identifier")} ${startingWith(declarationQuickValue(d.value, ctx), d.value)}` : say`${ref(d.name, "identifier")} with no starting value yet`));
  return {
    state: "recognized",
    parts,
    quick: say`Creates ${count} ${plural ? `${plural} ` : ""}variables in one statement: ${list(each)}.`,
    whole: say`A ${term("declaration")} of several variables: each name after the type is a separate variable of type ${refTokens(type.tokens.filter((t) => t.text !== "const"), "type", ctx.source)}.`,
    details: [say`It means the same as writing one declaration for each variable, for example ${code(declarators.slice(0, 2).map((d) => `${type.text} ${d.name.text}${d.value.length ? ` = ${shorten(textOf(d.value, ctx.source), 12)}` : ""};`).join(" "), "type")}`],
  };
}

const variableDeclaration = {
  id: "cpp.variable-declaration",
  conceptId: "variables.declaration",
  title: "Variable declaration",
  kinds: ["statement"],
  coverage: {
    supported: ["int age;", "int age = 45;", "double price = 2.5;", "std::string name = \"Ana\";", "const int MAX = 10;", "int x{5};", "int nums[3] = {1, 2, 3};", "int a = 1, b = 2;"],
    limitations: ["Pointers, references and templates are only named, not taught."],
  },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    if (c.is("return") || c.is("using")) return null;
    const type = parseType(c);
    if (!type) return null;
    const name = c.acceptType("identifier");
    const parts = [...typeParts(type)];
    const phrase = typePhrase(type);

    if (!name) {
      if (!c.atEnd()) return null;
      return {
        state: "incomplete",
        parts,
        quick: say`${refTokens(type.tokens.filter((t) => t.text !== "const"), "type", ctx.source)} is a type. Next, write a name for the variable.`,
        whole: say`A declaration starts with a type and then needs a name.`,
        details: [],
      };
    }
    if (c.is("(")) return null; // function header or call-style construction
    if (name.text === "main" || ctx.lookupFunction(name.text)?.offset === item.start) return null;

    // Several variables in one declaration: int a = 1, b = 2;
    const tail = sig.slice(c.pos);
    const tailSemi = lastIsSemicolon(tail) ? tail[tail.length - 1] : null;
    const tailBody = tailSemi ? tail.slice(0, -1) : tail;
    if (tailSemi && !c.is("[") && !c.is("{") && !isPointerOrReference(type) && splitTopLevel(tailBody).length > 1) {
      const several = severalDeclarators({ item, ctx, type, phrase, first: name, tail: tailBody, semi: tailSemi, parts });
      if (several) return several;
    }

    let arrayParts = [];
    let isArray = false;
    if (c.is("[")) {
      const open = c.next();
      const size = c.until(["]"]);
      const close = c.accept("]");
      isArray = true;
      arrayParts = [
        part([open, close].filter(Boolean), { role: "delimiter", label: "Array size", term: "Square brackets: this variable is an array (a fixed-length row of values)" }),
        ...exprParts(size, ctx),
      ];
    }

    const nameDecl = { name: name.text, kind: "variable", type: type.text, line: item.startLine, offset: name.start, scopeEnd: ctx.scopeEndOf(item), parent: item.parent };
    const earlier = ctx.lookup(name.text, name.start);
    ctx.declare(nameDecl);

    parts.push(part(name, { role: "identifier", label: "Identifier", term: "Identifier naming a variable", conceptId: "identifiers" }), ...arrayParts);

    let initTokens = null;
    let initStyle = null;
    let assignTok = null;
    let braceTokens = null;
    if (c.is("=")) {
      assignTok = c.next();
      initStyle = "equals";
      initTokens = c.until([";"]);
      parts.push(part(assignTok, { role: "operator", label: "Introduces initializer", term: "The = here introduces the initializer: the variable's starting value", conceptId: "initialization" }));
    } else if (c.is("{")) {
      const open = c.next();
      initTokens = c.until(["}"]);
      const close = c.accept("}");
      braceTokens = [open, close].filter(Boolean);
      initStyle = "braces";
      parts.push(part(braceTokens, { role: "delimiter", label: "Initializer", term: "Braces around the starting value (brace initialization)" }));
    } else if (c.is(",")) {
      return {
        state: "recognized",
        parts,
        quick: say`Declares several ${type.text} variables in one statement, starting with ${ref(name, "identifier")}.`,
        whole: say`A declaration of more than one variable. ISeeCode explains the first name in detail; the others follow the same pattern.`,
        details: [],
        coverageNote: true,
      };
    }

    if (initTokens && initTokens.length) {
      const valueParts = exprParts(initTokens, ctx);
      if (valueParts.length === 1 && valueParts[0].role === "literal") valueParts[0] = { ...valueParts[0], label: "Literal" };
      parts.push(...valueParts);
    }

    const semi = c.accept(";");
    if (semi) parts.push(terminatorPart(semi, "declaration statement"));
    const leftovers = c.rest();
    if (leftovers.length) return null;

    // Stages of an unfinished declaration.
    const next = initStyle === "equals" && initTokens ? newDeclarationAfter(assignTok, initTokens, ctx, CPP_DECLARATION_STARTERS) : null;
    if (next) {
      return {
        state: "incomplete",
        parts: parts.filter((p) => p && p.start < next.start),
        quick: say`The declaration of ${ref(name, "identifier")} is still waiting for its starting value after ${code("=", "operator")}: line ${ctx.source.slice(0, next.start).split("\n").length} starts a new declaration.`,
        whole: say`A declaration with an initializer, waiting for its value.`,
        details: [],
        missing: "value",
      };
    }
    if (initStyle === "equals" && (!initTokens || !initTokens.length)) {
      return {
        state: "incomplete",
        parts,
        quick: say`The declaration of ${ref(name, "identifier")} is still being written: a starting value is needed after ${code("=", "operator")}.`,
        whole: say`A declaration with an initializer, waiting for its value.`,
        details: [],
        missing: "value",
      };
    }
    const openString = initTokens && initTokens.find((t) => t.type === "string" && t.unterminated);
    if (!semi && openString) {
      return {
        state: "incomplete",
        parts,
        quick: say`The text in quotes isn't closed yet: add the closing ${code('"', "delimiter")}${openString.text.includes(";") ? say`. The ${code(";", "delimiter")} you typed is still inside the quotes, so it doesn't end the statement` : ""}.`,
        whole: say`An unfinished declaration: its text value has no closing quote.`,
        details: [],
        missing: "terminator",
      };
    }
    if (!semi) {
      const sofar = initTokens
        ? say`${phrase} variable ${ref(name, "identifier")} ${startingWith(declarationQuickValue(initTokens, ctx), initTokens) || "starting with the value on the right"}`
        : say`${phrase} variable called ${ref(name, "identifier")}`;
      return {
        state: "incomplete",
        parts,
        quick: initTokens
          ? unclosedGuidance(ctx.sig(item)) || say`Almost done: this declares ${sofar}. End the statement with ${code(";", "delimiter")}.`
          : say`Declares ${sofar}. Add ${code(";", "delimiter")} to finish, or ${code("=", "operator")} and a starting value.`,
        whole: say`An unfinished declaration: C++ needs a semicolon at the end of the statement.`,
        details: [],
        missing: "terminator",
      };
    }

    const sameScopeRedeclaration = earlier && earlier.kind === "variable" && earlier.parent === item.parent;
    if (sameScopeRedeclaration) {
      return {
        state: "malformed",
        parts,
        quick: say`${ref(name, "identifier")} is already declared on line ${earlier.line} in this block. To change its value, write ${code(`${name.text} = …;`, "identifier")} without the type.`,
        whole: say`Declaring the same name twice in one block is a compile error in C++.`,
        details: [],
      };
    }

    const value = initTokens ? declarationQuickValue(initTokens, ctx) : null;
    const constWord = type.isConst ? "constant " : "";
    let quick;
    if (isArray) {
      quick = say`Creates an array called ${ref(name, "identifier")} holding ${type.text} values${initTokens ? ", with starting values in braces" : ""}.`;
    } else if (!initTokens) {
      quick = say`Creates ${phrase} ${constWord}variable called ${ref(name, "identifier")}, without giving it a starting value yet.`;
    } else if (value) {
      quick = say`Creates ${phrase} ${constWord}variable called ${ref(name, "identifier")}, ${startingWith(value, initTokens)}.`;
    } else {
      quick = say`Creates ${phrase} ${constWord}variable called ${ref(name, "identifier")}, starting with the value of the expression after ${code("=", "operator")}.`;
    }
    if (type.text === "auto" && value) {
      quick = say`Creates a variable called ${ref(name, "identifier")}, ${startingWith(value, initTokens)}; ${code("auto", "type")} lets the compiler work out its type from that value.`;
    }
    const narrowed = initTokens && !isArray ? narrowedValue(type, initTokens) : null;
    if (narrowed) {
      quick = say`Creates ${phrase} ${constWord}variable called ${ref(name, "identifier")}. It starts at ${code(narrowed.stored, "literal")}, not ${code(narrowed.written, "literal", narrowed.token.index)}: the type ${refTokens(type.tokens.filter((t) => t.text !== "const"), "type", ctx.source)} holds only whole numbers, so the fraction is dropped.`;
    }
    const pointerOrReference = isPointerOrReference(type);
    if (pointerOrReference) {
      quick = say`Creates a variable called ${ref(name, "identifier")} of type ${refTokens(type.tokens, "type", ctx.source)}${value ? say`, starting with ${value}` : ""}. Pointers and references aren't taught in ISeeCode yet.`;
    }

    const details = [];
    if (initTokens) {
      const literalOnly = initTokens.length === 1;
      details.push(
        literalOnly
          ? say`${code(initTokens[0].text, "literal", initTokens[0].index)} is a ${term("literal")}, and here it is also the whole ${term("initializer")} expression; the statement as a whole is a ${term("declaration with initialization")}.`
          : say`The expression after ${code(initStyle === "braces" ? "{" : "=", initStyle === "braces" ? "delimiter" : "operator")} is the ${term("initializer")}: it is worked out once and becomes the starting value.`
      );
      if (narrowed) details.push(say`C++ allows this conversion but loses information; compilers can warn about it (GCC with ${code("-Wconversion", null)}). Write ${code(narrowed.stored, "literal")} if a whole number is meant, or use ${code("double", "type")} to keep the fraction.`);
      const division = integerDivision(initTokens, ctx);
      if (division) details.push(say`Both sides of ${code("/", "operator", division[1].index)} are whole numbers, so this is ${term("integer division")}: the remainder is dropped (7 / 2 gives 3)${["double", "float"].includes(typeKey(type)) ? say`, before the result is stored in ${ref(name, "identifier")}` : ""}. To keep the fraction, make one side a decimal number, for example ${code("7.0 / 2", "literal")}.`);
      if (!pointerOrReference) details.push(initStyle === "braces"
        ? say`The braces hold the starting value (${term("brace initialization")}). Later, ${code(`${name.text} = …;`, "identifier")} without a type is an ${term("assignment")}: it changes the value of the variable that already exists.`
        : say`This ${code("=", "operator")} is part of the declaration. Later, ${code(`${name.text} = …;`, "identifier")} without a type is an ${term("assignment")}: it changes the value of the variable that already exists.`);
    } else {
      details.push(say`Until it is assigned, a local ${type.text} variable has no reliable value. Give it one before reading it, for example ${code(`${name.text} = …;`, "identifier")}.`);
    }
    if (type.isConst) details.push(say`${code("const", "keyword")} means the value can't change after this line, so a starting value is required.`);
    if (earlier && !sameScopeRedeclaration) details.push(say`An outer ${ref(name, "identifier")} was declared on line ${earlier.line}; this new one hides it inside this block.`);

    return {
      state: "recognized",
      coverageNote: pointerOrReference,
      parts,
      quick,
      whole: initTokens
        ? say`The whole statement is a ${term("variable declaration with initialization")}: it creates ${ref(name, "identifier")} and gives it its first value.`
        : say`The whole statement is a ${term("variable declaration")}: it creates ${ref(name, "identifier")} and gives it the type ${refTokens(type.tokens, "type", ctx.source)}.`,
      details,
    };
  },
  theory: [
    say`A ${term("variable")} is a named storage place for a value. In C++ every variable has a ${term("type")} that is fixed when it is declared.`,
    say`An ${term("identifier")} is a name chosen by the programmer. It may use letters, digits and _, must not start with a digit, must not be a keyword, and is case-sensitive (${code("age", "identifier")} and ${code("Age", "identifier")} differ).`,
    say`${term("Initialization")} gives the starting value as part of the declaration. ${term("Assignment")} changes the value later.`,
  ],
  example: { code: "int age = 45;\nage = 46;", note: "Line 1 declares and initializes age; line 2 assigns a new value to the same variable." },
  commonMistakes: [
    { mistake: say`${code('int age = "45";', "type")}: the quotes make text, not a number.`, hint: say`Write the number without quotes: ${code("int age = 45;", "type")}.` },
    { mistake: say`Declaring the same name twice in one block.`, hint: say`Declare once, then assign: ${code("age = 46;", "identifier")}.` },
    { mistake: say`Forgetting the semicolon.`, hint: say`Every C++ declaration statement ends with ${code(";", "delimiter")}.` },
  ],
  lessonRefs: ["variables", "parts-of-code", "code-structure"],
  verification: [
    { source: "int age = 45;", expect: { state: "recognized", quick: "Creates a whole-number variable called age, starting at 45.", roles: { int: "type", age: "identifier", "=": "operator", 45: "literal", ";": "delimiter" }, labels: { int: "Type", age: "Identifier", "=": "Introduces initializer", 45: "Literal", ";": "Terminator" } } },
    { source: "int age;", expect: { state: "recognized", quick: "Creates a whole-number variable called age, without giving it a starting value yet." } },
    { source: "std::string name = \"Ana\";", expect: { state: "recognized", quick: "Creates a text variable called name, with the starting value \"Ana\"." } },
    { source: "int age =", expect: { state: "incomplete", quick: "The declaration of age is still being written: a starting value is needed after =." } },
    { source: "int age = 45", expect: { state: "incomplete" } },
    { source: "int", expect: { state: "incomplete" } },
    { source: "int age = 1;\nint age = 2;", item: 1, expect: { state: "malformed" } },
  ],
};

const assignment = {
  id: "cpp.assignment",
  conceptId: "variables.assignment",
  title: "Assignment",
  kinds: ["statement"],
  coverage: {
    supported: ["age = 46;", "total += price;", "nums[0] = 5;"],
    limitations: ["Assignments inside larger expressions are not explained separately."],
  },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const name = c.acceptType("identifier");
    if (!name) return null;
    let indexParts = [];
    if (c.is("[")) {
      const open = c.next();
      const index = c.until(["]"]);
      const close = c.accept("]");
      indexParts = [part([open, close].filter(Boolean), { role: "delimiter", label: "Index", term: "Square brackets choosing one element of the array" }), ...exprParts(index, ctx)];
    }
    const op = c.peek();
    if (!op || op.type !== "operator" || !/^(=|\+=|-=|\*=|\/=|%=)$/.test(op.text)) return null;
    c.next();
    const valueTokens = c.until([";"]);
    const semi = c.accept(";");
    if (!c.atEnd()) return null;

    const decl = ctx.lookup(name.text, name.start);
    const compound = op.text !== "=";
    const parts = [
      part(name, {
        role: "identifier",
        label: "Identifier",
        term: decl ? `Names the existing ${decl.kind === "parameter" ? "parameter" : "variable"} ${name.text} (declared on line ${decl.line})` : `Names the variable ${name.text}`,
      }),
      ...indexParts,
      part(op, {
        role: "operator",
        label: compound ? OPERATORS[op.text][0] : "Assignment",
        term: compound ? OPERATORS[op.text][1] : "Assignment operator: replaces the current value with the value on the right",
      }),
      ...exprParts(valueTokens, ctx),
      semi && terminatorPart(semi, "assignment statement"),
    ];
    const value = valueTokens.length ? declarationQuickValue(valueTokens, ctx) : null;
    if (!valueTokens.length) {
      return {
        state: "incomplete",
        parts,
        quick: say`Assigning to ${ref(name, "identifier")}: write the new value after ${code(op.text, "operator")}.`,
        whole: say`An unfinished assignment.`,
        details: [],
      };
    }
    if (!semi) {
      return {
        state: "incomplete",
        parts,
        quick: unclosedGuidance(ctx.sig(item)) || say`Almost done: end this assignment with ${code(";", "delimiter")}.`,
        whole: say`An assignment needs a semicolon at the end.`,
        details: [],
        missing: "terminator",
      };
    }
    const target = indexParts.length ? say`an element of ${ref(name, "identifier")}` : ref(name, "identifier");
    const verbs = { "+=": "Adds", "-=": "Subtracts", "*=": "Multiplies", "/=": "Divides" };
    let quick;
    if (op.text === "%=") {
      quick = say`Replaces ${target} with the remainder after dividing it by ${value || "the value on the right"}.`;
    } else if (op.text === "=") {
      quick = value ? say`Changes ${target} to ${value}.` : say`Changes ${target} to the result of the expression on the right.`;
    } else if (op.text === "+=" && valueTokens.length === 1 && valueTokens[0].type === "string") {
      quick = say`Adds the text ${value} to the end of ${target}.`;
    } else if (op.text === "+=" || op.text === "-=") {
      quick = say`${verbs[op.text]} ${value || "the value on the right"} ${op.text === "+=" ? "to" : "from"} ${target}.`;
    } else {
      quick = say`${verbs[op.text]} ${target} by ${value || "the value on the right"}.`;
    }
    const details = [];
    if (decl) {
      details.push(say`${ref(name, "identifier")} already exists (declared on line ${decl.line}). This statement does not create a new variable; it replaces the stored value.`);
    } else {
      details.push(...undeclaredNote(name, ctx));
    }
    if (compound) {
      const rhs = shorten(compactText(valueTokens, ctx.source), 24);
      // The whole right side is worked out first: x *= y + 1 is x = x * (y + 1).
      const grouped = valueTokens.length > 1 ? `(${rhs})` : rhs;
      details.push(rhs
        ? say`${code(`${name.text} ${op.text} ${rhs}`, "identifier")} works like ${code(`${name.text} = ${name.text} ${op.text.slice(0, -1)} ${grouped}`, "identifier")}.`
        : say`${code(`${name.text} ${op.text} value`, "identifier")} works like ${code(`${name.text} = ${name.text} ${op.text.slice(0, -1)} value`, "identifier")}.`);
    }
    return {
      state: decl || indexParts.length ? "recognized" : "recognized",
      parts,
      quick,
      whole: say`The whole statement is an ${term("assignment")}: the right side is worked out, then stored in ${target}.`,
      details,
    };
  },
  theory: [
    say`${term("Assignment")} stores a new value in a variable that already exists. The old value is replaced.`,
    say`The right side is evaluated first, so ${code("count = count + 1;", "identifier")} reads the old value, adds 1 and stores the result.`,
    say`${code("=", "operator")} assigns. ${code("==", "operator")} compares two values.`,
  ],
  example: { code: "int score = 0;\nscore = 10;\nscore += 5;", note: "score ends as 15: assigned 10, then 5 is added." },
  commonMistakes: [
    { mistake: say`Repeating the type: ${code("int score = 10;", "type")} again.`, hint: say`That declares a new variable. Assign with ${code("score = 10;", "identifier")}.` },
    { mistake: say`Writing ${code("10 = score;", "literal")}.`, hint: say`The variable being changed goes on the left.` },
  ],
  lessonRefs: ["assignment", "variables", "code-structure"],
  verification: [
    { source: "int age = 45;\nage = 46;", item: 1, expect: { state: "recognized", quick: "Changes age to 46.", labels: { age: "Identifier", "=": "Assignment" } } },
    { source: "int total = 0;\ntotal += 5;", item: 1, expect: { state: "recognized", quick: "Adds 5 to total." } },
    { source: "age =", expect: { state: "incomplete" } },
  ],
};

// No declaration in scope: either one in a block that has already ended, or
// none that ISeeCode can see (the code may be part of a larger program).
function undeclaredNote(name, ctx) {
  if (ctx.lookup(name.text, name.start)) return [];
  const ended = ctx._declarations.filter((d) => d.name === name.text && d.kind !== "function" && d.offset < name.start && d.scopeEnd !== null && d.scopeEnd !== undefined && d.scopeEnd < name.start).pop();
  if (ended) {
    const endLine = ctx.source.slice(0, ended.scopeEnd).split("\n").length;
    return [say`${ref(name, "identifier")} was declared on line ${ended.line}, inside a block that ended on line ${endLine}, so it no longer exists here: in C++ this is a compile error. Declare it before that block if both places need it.`];
  }
  return [say`ISeeCode can't see a declaration of ${ref(name, "identifier")} before this line. In C++ a variable must be declared (for example ${code(`int ${name.text};`, "type")}) before it is used.`];
}

const incrementStatement = {
  id: "cpp.increment",
  conceptId: "variables.assignment",
  title: "Increment or decrement",
  kinds: ["statement"],
  coverage: { supported: ["i++;", "++i;", "i--;"], limitations: [] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const withoutSemi = lastIsSemicolon(sig) ? sig.slice(0, -1) : sig;
    if (withoutSemi.length !== 2) return null;
    const [a, b] = withoutSemi;
    const op = a.type === "operator" && (a.text === "++" || a.text === "--") ? a : b.type === "operator" && (b.text === "++" || b.text === "--") ? b : null;
    const name = op === a ? b : a;
    if (!op || name.type !== "identifier") return null;
    const semi = lastIsSemicolon(sig) ? sig[sig.length - 1] : null;
    const parts = [
      part(name, { role: "identifier", label: "Identifier", term: `Names the variable ${name.text}` }),
      part(op, { role: "operator", label: OPERATORS[op.text][0], term: OPERATORS[op.text][1] }),
      semi && terminatorPart(semi, "statement"),
    ];
    return {
      state: semi ? "recognized" : "incomplete",
      parts,
      quick: semi
        ? say`${op.text === "++" ? "Adds 1 to" : "Subtracts 1 from"} ${ref(name, "identifier")}.`
        : say`End this statement with ${code(";", "delimiter")}.`,
      whole: say`An ${op.text === "++" ? "increment" : "decrement"} statement: shorthand for ${code(`${name.text} = ${name.text} ${op.text[0]} 1;`, "identifier")}.`,
      details: semi ? undeclaredNote(name, ctx) : [],
    };
  },
  theory: [say`${code("i++", "identifier")} and ${code("++i", "identifier")} both add 1. They differ only when used inside a larger expression.`],
  example: { code: "int lives = 3;\nlives--;", note: "lives becomes 2." },
  commonMistakes: [],
  lessonRefs: ["assignment"],
  verification: [{ source: "int i = 0;\ni++;", item: 1, expect: { state: "recognized", quick: "Adds 1 to i." } }],
};

// endl or std::endl
function isEndl(tokens) {
  const words = tokens.map((t) => t.text);
  return (words.length === 1 && words[0] === "endl") || (words.length === 3 && words[0] === "std" && words[1] === "::" && words[2] === "endl");
}

function streamStatement(item, ctx, streamName, opText) {
  const sig = ctx.sig(item);
  const c = new Cursor(sig);
  const streamTokens = [];
  if (c.is("std") && c.is("::", 1)) streamTokens.push(c.next(), c.next());
  if (!c.is(streamName)) return null;
  streamTokens.push(c.next());
  return { c, streamTokens, sig };
}

const output = {
  id: "cpp.output",
  conceptId: "output",
  title: "Output with cout",
  kinds: ["statement"],
  coverage: {
    supported: ['cout << "Hi";', "cout << age << endl;", 'std::cout << "Total: " << total << "\\n";'],
    limitations: ["Formatting manipulators other than endl are named but not taught."],
  },
  match(item, ctx) {
    const start = streamStatement(item, ctx, "cout", "<<");
    if (!start) return null;
    const { c, streamTokens } = start;
    const parts = [
      part(streamTokens, { role: "identifier", label: "Output stream", term: "std::cout, the standard output stream (usually the screen)" }),
    ];
    const values = [];
    while (c.is("<<")) {
      const op = c.next();
      parts.push(part(op, { role: "operator", label: "Insertion", term: "Stream insertion operator: sends the value on its right to the stream" }));
      const valueTokens = [];
      let depth = 0;
      while (!c.atEnd() && !(depth === 0 && (c.is("<<") || c.is(";")))) {
        const token = c.next();
        if (token.type === "punctuation" && "([".includes(token.text)) depth += 1;
        if (token.type === "punctuation" && ")]".includes(token.text)) depth -= 1;
        valueTokens.push(token);
      }
      values.push({ op, tokens: valueTokens });
      if (isEndl(valueTokens)) {
        parts.push(part(valueTokens, { role: "identifier", label: "End line", term: "std::endl: ends the line and flushes the output" }));
      } else if (valueTokens.length === 1 && valueTokens[0].type === "string") {
        parts.push(part(valueTokens[0], { role: "literal", label: "Text", term: "String literal: this text is printed exactly (without the quotes)" }));
      } else {
        parts.push(...exprParts(valueTokens, ctx));
      }
    }
    const semi = c.accept(";");
    if (semi) parts.push(terminatorPart(semi, "output statement"));
    if (!c.atEnd()) return null;

    if (!values.length || values.some((v) => !v.tokens.length)) {
      return {
        state: "incomplete",
        parts,
        quick: say`Printing with ${code("cout", "identifier")}: after ${code("<<", "operator")}, write what to print.`,
        whole: say`An unfinished output statement.`,
        details: [],
      };
    }
    if (!semi) {
      return {
        state: "incomplete",
        parts,
        quick: unclosedGuidance(ctx.sig(item)) || say`Almost done: end this output statement with ${code(";", "delimiter")}.`,
        whole: say`An output statement needs a semicolon at the end.`,
        details: [],
        missing: "terminator",
      };
    }

    const described = values.map(({ tokens }) => {
      if (isEndl(tokens)) return { endl: true };
      if (tokens.length === 1 && tokens[0].type === "string") {
        const raw = tokens[0].text;
        if (raw === '"\\n"') return { endl: true, newline: true };
        if (raw.endsWith('\\n"')) return { seg: code(raw, "literal", tokens[0].index), endl: true };
        return { seg: code(raw, "literal", tokens[0].index) };
      }
      if (tokens.length === 1 && tokens[0].type === "identifier") {
        return { seg: say`the value of ${ref(tokens[0], "identifier")}` };
      }
      // Values written directly are described, not quoted as printed text:
      // cout formats numbers (2.50 shows as 2.5) and shows true/false as 1/0
      // unless std::boolalpha is set.
      if (tokens.length === 1 && tokens[0].type === "number") return { seg: say`the number ${code(tokens[0].text, "literal", tokens[0].index)}` };
      if (tokens.length === 1 && tokens[0].type === "char") return { seg: say`the character ${code(tokens[0].text, "literal", tokens[0].index)}` };
      if (tokens.length === 1 && ["true", "false"].includes(tokens[0].text)) {
        return { seg: say`the value ${code(tokens[0].text, "literal", tokens[0].index)} (which cout shows as ${tokens[0].text === "true" ? "1" : "0"} by default)` };
      }
      const short = shorten(textOf(tokens, ctx.source), 24);
      return { seg: short ? say`the result of ${code(short, null, tokens[0].index)}` : say`the result of an expression` };
    });
    const printed = described.filter((d) => d.seg).map((d) => d.seg);
    const endsLine = Boolean(described.length && described[described.length - 1].endl);
    let quick;
    if (!printed.length) quick = say`Moves the output to a new line.`;
    else if (printed.length <= 3) quick = say`Prints ${list(printed)}${endsLine ? ", then moves to a new line" : ""}.`;
    else quick = say`Prints ${printed.length} values one after another${endsLine ? ", then moves to a new line" : ""}.`;

    return {
      state: "recognized",
      parts,
      quick,
      whole: say`An ${term("output statement")}: each ${code("<<", "operator")} sends the next value to ${code("cout", "identifier")}, in order from left to right.`,
      details: [
        say`Here ${code("<<", "operator")} is the ${term("stream insertion operator")}. With numbers outside a stream it would mean a bit shift, so its meaning depends on context.`,
        say`ISeeCode explains what this statement does; it has not run the program, so it does not show the printed values.`,
      ],
    };
  },
  theory: [
    say`${code("cout", "identifier")} (from ${code("<iostream>", "literal")}) is the standard output stream. ${code("<<", "operator")} inserts values into it.`,
    say`Text in double quotes is printed exactly. A variable name prints the value stored in it when the line runs.`,
    say`${code("endl", "identifier")} or ${code('"\\n"', "literal")} moves to a new line.`,
  ],
  example: { code: 'int age = 45;\ncout << "Age: " << age << endl;', note: "When the program runs, this prints Age: 45 and ends the line." },
  commonMistakes: [
    { mistake: say`Using ${code(">>", "operator")} with cout.`, hint: say`Output uses ${code("<<", "operator")}; input with cin uses ${code(">>", "operator")}.` },
    { mistake: say`Putting a variable in quotes: ${code('cout << "age";', "literal")}.`, hint: say`That prints the word age, not the value.` },
  ],
  lessonRefs: ["parts-of-code"],
  verification: [
    { source: 'cout << "Hello, world!" << endl;', expect: { state: "recognized", quick: "Prints \"Hello, world!\", then moves to a new line.", labels: { cout: "Output stream", "<<": "Insertion" } } },
    { source: "int age = 1;\nstd::cout << age;", item: 1, expect: { state: "recognized", quick: "Prints the value of age." } },
    { source: "cout <<", expect: { state: "incomplete" } },
  ],
};

const input = {
  id: "cpp.input",
  conceptId: "input",
  title: "Input with cin",
  kinds: ["statement"],
  coverage: { supported: ["cin >> age;", "cin >> a >> b;"], limitations: ["getline is not explained yet."] },
  match(item, ctx) {
    const start = streamStatement(item, ctx, "cin", ">>");
    if (!start) return null;
    const { c, streamTokens } = start;
    const parts = [part(streamTokens, { role: "identifier", label: "Input stream", term: "std::cin, the standard input stream (usually the keyboard)" })];
    const targets = [];
    while (c.is(">>")) {
      const op = c.next();
      parts.push(part(op, { role: "operator", label: "Extraction", term: "Stream extraction operator: reads a value from the stream into the variable on its right" }));
      const target = c.acceptType("identifier");
      if (target) {
        targets.push(target);
        const decl = ctx.lookup(target.text, target.start);
        parts.push(part(target, { role: "identifier", label: "Identifier", term: decl ? `Variable ${target.text} (declared on line ${decl.line}) receives the value` : `Variable ${target.text} receives the value` }));
      }
    }
    const semi = c.accept(";");
    if (semi) parts.push(terminatorPart(semi, "input statement"));
    if (!c.atEnd()) return null;
    if (!targets.length || !semi) {
      return {
        state: "incomplete",
        parts,
        quick: targets.length
          ? say`Almost done: end this input statement with ${code(";", "delimiter")}.`
          : say`Reading input with ${code("cin", "identifier")}: after ${code(">>", "operator")}, name the variable that will store the value.`,
        whole: say`An unfinished input statement.`,
        details: [],
      };
    }
    return {
      state: "recognized",
      parts,
      quick: say`When the program runs, reads ${targets.length === 1 ? "a value" : `${targets.length} values`} typed by the user and stores ${targets.length === 1 ? "it" : "them"} in ${list(targets.map((t) => ref(t, "identifier")))}.`,
      whole: say`An ${term("input statement")}: ${code(">>", "operator")} (the ${term("stream extraction")} operator) takes a value from ${code("cin", "identifier")} into each variable, left to right.`,
      details: [
        say`The variable must already be declared. Its type decides how the typed text is read (for example, ${code("int", "type")} reads a whole number).`,
        say`ISeeCode explains the code without running it, so there is no place to type input here.`,
      ],
    };
  },
  theory: [
    say`${code("cin", "identifier")} reads what the user types. ${code(">>", "operator")} points from the stream into the variable.`,
    say`${code(">>", "operator")} skips spaces and line breaks, then reads one value: into a ${code("std::string", "type")} it reads a single word, stopping at the next space.`,
  ],
  example: { code: "int age;\ncin >> age;", note: "When this program runs, it pauses until the user types a number." },
  commonMistakes: [
    { mistake: say`Using ${code("<<", "operator")} with cin.`, hint: say`Input uses ${code(">>", "operator")}.` },
    { mistake: say`Typing letters when the variable is an ${code("int", "type")}.`, hint: say`The read fails: the variable is set to 0 and ${code("cin", "identifier")} stops reading until the error is cleared. Check with ${code("if (cin >> age)", "keyword")} before using the value.` },
  ],
  lessonRefs: ["parts-of-code"],
  verification: [{ source: "int age;\ncin >> age;", item: 1, expect: { state: "recognized", quick: "When the program runs, reads a value typed by the user and stores it in age." } }],
};

function conditionHeader(item, ctx, keywordTexts) {
  const sig = ctx.sig(item);
  const c = new Cursor(sig);
  const keywords = [];
  for (const text of keywordTexts) {
    const token = c.accept(text);
    if (!token) return null;
    keywords.push(token);
  }
  const open = c.accept("(");
  const cond = open ? c.until([")"]) : [];
  const close = open ? c.accept(")") : null;
  const brace = c.accept("{");
  return { keywords, open, cond, close, brace, rest: c.rest(), sig };
}

// A single = at the top level of a condition: valid C++, but it assigns
// instead of comparing. Returns { target, op, value } or null.
function assignmentInCondition(cond) {
  let depth = 0;
  for (let i = 0; i < cond.length; i += 1) {
    const t = cond[i];
    if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
    else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
    else if (depth === 0 && t.type === "operator" && t.text === "=") return { target: cond.slice(0, i), op: t, value: cond.slice(i + 1) };
  }
  return null;
}

function conditionSummary(cond, ctx) {
  const short = shorten(textOf(cond, ctx.source), 40);
  return short ? code(short, null, cond[0].index) : say`the condition`;
}

function makeConditional({ id, title, keywordTexts, conceptId, quick, whole, detailsFor, theory, example, mistakes, verification }) {
  return {
    id,
    conceptId,
    title,
    kinds: ["header", "statement"],
    coverage: { supported: [`${keywordTexts.join(" ")} (condition) {`], limitations: ["Bodies without braces are only partly explained."] },
    match(item, ctx) {
      const h = conditionHeader(item, ctx, keywordTexts);
      if (!h) return null;
      if (keywordTexts[0] === "else" && keywordTexts.length === 1 && h.keywords.length === 1 && ctx.sig(item)[1]?.text === "if") return null;
      const parts = h.keywords.map((k) => part(k, { role: "keyword", label: "Keyword", term: `Keyword ${k.text}` }));
      if (h.open) parts.push(part([h.open, h.close].filter(Boolean), { role: "delimiter", label: "Condition", term: "Parentheses around the condition" }));
      parts.push(...exprParts(h.cond, ctx));
      if (h.brace) parts.push(part(h.brace, { role: "delimiter", label: "Block starts", term: "Opening brace: the block that depends on this line starts here" }));
      const needsCondition = keywordTexts[keywordTexts.length - 1] !== "else";
      if (keywordTexts[0] === "else" && !followsIf(item, ctx)) {
        return {
          state: "malformed",
          parts,
          quick: say`This ${code(keywordTexts.join(" "), "keyword")} has no ${code("if", "keyword")} before it. It must come straight after the block (or single statement) of an if; otherwise C++ reports an error.`,
          whole: whole(h, ctx, item),
          details: [],
        };
      }
      if (needsCondition && h.open && h.cond.length && !h.close) {
        const braceAt = h.cond.findIndex((t) => t.text === "{" && t.type === "punctuation");
        const written = braceAt >= 0 ? h.cond.slice(0, braceAt) : h.cond;
        return {
          state: "incomplete",
          parts,
          quick: written.length
            ? say`Close the condition ${conditionSummary(written, ctx)} with ${code(")", "delimiter")}${braceAt >= 0 ? say` before ${code("{", "delimiter")}` : ""}.`
            : say`Write the condition after ${code("(", "delimiter")}, then close it with ${code(")", "delimiter")}.`,
          whole: say`An unfinished ${title.toLowerCase()}.`,
          details: [],
        };
      }
      if (needsCondition && (!h.open || !h.cond.length || !h.close)) {
        return {
          state: "incomplete",
          parts,
          quick: say`Write the condition in parentheses after ${code(keywordTexts.join(" "), "keyword")}, for example ${code(`${keywordTexts.join(" ")} (age >= 18)`, "keyword")}.`,
          whole: say`An unfinished ${title.toLowerCase()}.`,
          details: [],
        };
      }
      if (item.kind !== "header") {
        if (h.brace) return null;
        if (id === "cpp.while" && endsDoBlock(item, ctx)) {
          return {
            state: "unsupported",
            parts,
            quick: say`This ends a ${code("do … while", "keyword")} loop, which ISeeCode's C++ lessons don't cover yet. The block above runs once, then again each time ${conditionSummary(h.cond, ctx)} is true.`,
            whole: say`The end of a do-while loop: its condition is checked after each run of the block, not before.`,
            details: [],
          };
        }
        const body = bracelessBody(item, ctx, h.rest);
        if (body && body.kind === "empty") {
          return {
            state: "malformed",
            parts,
            quick: id === "cpp.while"
              ? say`The ${code(";", "delimiter")} straight after the condition gives this loop an empty body: it repeats nothing, so if ${conditionSummary(h.cond, ctx)} is true and nothing changes it, the loop never finishes. Remove the ${code(";", "delimiter")} to make the block below its body.`
              : say`The ${code(";", "delimiter")} straight after the condition ends this ${code(keywordTexts.join(" "), "keyword")} with an empty statement, so nothing depends on ${needsCondition ? conditionSummary(h.cond, ctx) : "it"}: the lines below run every time. Remove the ${code(";", "delimiter")} to make the block below its body.`,
            whole: whole(h, ctx, item),
            details: [say`C++ accepts this, so it isn't a compile error; compilers such as GCC warn about the empty body.`],
          };
        }
        if (body) {
          return {
            state: "recognized",
            parts,
            quick: quick(h, ctx, body.kind === "next-line" ? say`the statement on line ${body.body.startLine}` : "the statement after it"),
            whole: whole(h, ctx, item),
            details: [...(detailsFor ? detailsFor(h, ctx) : []), id === "cpp.while" ? BRACELESS_LOOP_NOTE : BRACELESS_NOTE],
            coverageNote: true,
          };
        }
        return {
          state: "incomplete",
          parts,
          quick: say`Add ${code("{", "delimiter")} to start the block that runs ${needsCondition ? "when the condition is true" : "otherwise"}.`,
          whole: whole(h, ctx, item),
          details: [],
        };
      }
      const closeItem = item.closeItem !== null && item.closeItem !== undefined ? ctx.item(item.closeItem) : null;
      const assigned = needsCondition ? assignmentInCondition(h.cond) : null;
      if (assigned && assigned.target.length && assigned.value.length) {
        const target = code(compactText(assigned.target, ctx.source), "identifier", assigned.target[0].index);
        const value = code(compactText(assigned.value, ctx.source), null, assigned.value[0].index);
        return {
          state: "malformed",
          parts,
          quick: say`This condition stores ${value} in ${target} instead of comparing them: ${code("=", "operator")} assigns. To compare, write ${code("==", "operator")}.`,
          whole: whole(h, ctx, item),
          details: [
            say`C++ accepts this: the assignment happens first, then the stored value is used as the condition, and any value other than 0 counts as true.`,
            closeItem
              ? say`Its block runs from this ${code("{", "delimiter")} to the matching ${code("}", "delimiter")} on line ${closeItem.startLine}.`
              : say`The matching ${code("}", "delimiter")} has not been written yet.`,
          ],
          block: { kind: id, title },
        };
      }
      return {
        state: "recognized",
        parts,
        quick: quick(h, ctx),
        whole: whole(h, ctx, item),
        details: [
          ...(detailsFor ? detailsFor(h, ctx) : []),
          closeItem
            ? say`Its block runs from this ${code("{", "delimiter")} to the matching ${code("}", "delimiter")} on line ${closeItem.startLine}.`
            : say`The matching ${code("}", "delimiter")} has not been written yet.`,
        ],
        block: { kind: id, title },
      };
    },
    theory,
    example,
    commonMistakes: mistakes,
    lessonRefs: ["conditions"],
    verification,
  };
}

const conditionMistakes = [
  { mistake: say`${code("if (age = 18)", "keyword")} uses assignment.`, hint: say`Compare with ${code("==", "operator")}: ${code("if (age == 18)", "keyword")}.` },
  { mistake: say`A semicolon after the condition: ${code("if (x > 0);", "keyword")}.`, hint: say`That ends the if with an empty statement, so the block below always runs.` },
];

const ifStatement = makeConditional({
  id: "cpp.if",
  title: "if statement",
  conceptId: "conditions",
  keywordTexts: ["if"],
  quick: (h, ctx, what = "the block below") => {
    if (h.cond.length === 1 && (h.cond[0].text === "true" || h.cond[0].text === "false")) {
      return h.cond[0].text === "true"
        ? say`The condition is the value ${ref(h.cond[0], "literal")}, so ${what} always runs.`
        : say`The condition is the value ${ref(h.cond[0], "literal")}, so ${what} never runs.`;
    }
    return say`Checks whether ${conditionSummary(h.cond, ctx)} is true. If it is, ${what} runs.`;
  },
  whole: () => say`An ${term("if statement")}: a ${term("condition")} in parentheses, then a ${term("body")} that runs only when the condition is true.`,
  detailsFor: (h, ctx) => conditionDetails(h.cond, ctx),
  theory: [
    say`An ${term("if statement")} chooses whether to run its body. The ${term("condition")} is worked out each time the line is reached.`,
    say`Add ${code("else", "keyword")} after the closing brace for what to do when the condition is false.`,
  ],
  example: { code: "if (age >= 18) {\n    cout << \"Adult\";\n}", note: "The output line runs only when age is 18 or more." },
  mistakes: conditionMistakes,
  verification: [
    { source: "int age = 20;\nif (age >= 18) {\n}", item: 1, expect: { state: "recognized", quick: "Checks whether age >= 18 is true. If it is, the block below runs.", labels: { if: "Keyword", ">=": "At least" } } },
    { source: "if (", expect: { state: "incomplete" } },
  ],
});

const elseIfStatement = makeConditional({
  id: "cpp.else-if",
  title: "else if",
  conceptId: "conditions",
  keywordTexts: ["else", "if"],
  quick: (h, ctx, what = "the block below") => say`If the earlier conditions were false, checks ${conditionSummary(h.cond, ctx)}; when it is true, ${what} runs.`,
  detailsFor: (h, ctx) => conditionDetails(h.cond, ctx),
  whole: () => say`An ${term("else if")} branch: tried only when every condition before it in the chain was false.`,
  theory: [say`A chain of ${code("if", "keyword")} / ${code("else if", "keyword")} / ${code("else", "keyword")} runs at most one branch: the first whose condition is true.`],
  example: { code: "if (score >= 90) {\n} else if (score >= 50) {\n} else {\n}", note: "Only one of the three blocks runs." },
  mistakes: conditionMistakes,
  verification: [{ source: "if (x > 1) {\n} else if (x > 0) {\n}", item: 2, expect: { state: "recognized" } }],
});

const elseStatement = makeConditional({
  id: "cpp.else",
  title: "else",
  conceptId: "conditions",
  keywordTexts: ["else"],
  quick: (h, ctx, what = "the block below") => say`Runs ${what} when the condition of the ${code("if", "keyword")} before it was false.`,
  whole: () => say`An ${term("else")} branch: the fallback for the preceding if.`,
  theory: [say`${code("else", "keyword")} has no condition of its own. It belongs to the nearest ${code("if", "keyword")} before it that doesn't already have an else.`],
  example: { code: "if (age >= 18) {\n    cout << \"Adult\";\n} else {\n    cout << \"Minor\";\n}", note: "Exactly one of the two messages is printed." },
  mistakes: [{ mistake: say`Giving else a condition: ${code("else (x > 0)", "keyword")}.`, hint: say`Use ${code("else if (x > 0)", "keyword")} instead.` }],
  verification: [{ source: "if (x) {\n} else {\n}", item: 2, expect: { state: "recognized", quick: "Runs the block below when the condition of the if before it was false." } }],
});

const whileLoop = makeConditional({
  id: "cpp.while",
  title: "while loop",
  conceptId: "loops",
  keywordTexts: ["while"],
  quick: (h, ctx, what = "the block below") =>
    h.cond.length === 1 && h.cond[0].text === "true"
      ? say`Repeats ${what} again and again: the condition ${code("true", "literal", h.cond[0].index)} never becomes false, so only something inside the loop (such as ${code("break", "keyword")} or ${code("return", "keyword")}) can end it.`
      : say`Repeats ${what} while ${conditionSummary(h.cond, ctx)} stays true.`,
  whole: () => say`A ${term("while loop")}: the condition is checked before every repetition (iteration).`,
  detailsFor: (h, ctx) =>
    h.cond.length === 1 && h.cond[0].text === "true"
      ? []
      : [...conditionDetails(h.cond, ctx), say`Something inside the loop should eventually make the condition false; otherwise the loop keeps repeating until something else, such as ${code("break", "keyword")} or ${code("return", "keyword")}, ends it.`],
  theory: [
    say`A ${term("loop")} repeats statements. Each repetition is an ${term("iteration")}.`,
    say`A ${code("while", "keyword")} loop checks its condition first, so the body may run zero times.`,
  ],
  example: { code: "int i = 0;\nwhile (i < 3) {\n    i++;\n}", note: "The body runs three times; then i < 3 is false." },
  mistakes: [
    { mistake: say`Forgetting to change the variable in the condition.`, hint: say`Without ${code("i++;", "identifier")} the condition stays true, so the loop keeps repeating (an infinite loop).` },
    { mistake: say`A semicolon after the condition: ${code("while (i < 3);", "keyword")}.`, hint: say`That gives the loop an empty body, so the block below isn't repeated. Remove the ${code(";", "delimiter")}.` },
  ],
  verification: [{ source: "int i = 0;\nwhile (i < 3) {\n}", item: 1, expect: { state: "recognized", quick: "Repeats the block below while i < 3 stays true." } }],
});
whileLoop.lessonRefs = ["loops"];

const forLoop = {
  id: "cpp.for",
  conceptId: "loops",
  title: "for loop",
  kinds: ["header", "statement"],
  coverage: {
    supported: ["for (int i = 0; i < 5; i++) {"],
    limitations: ["Range-based for (for (int x : nums)) is recognised but explained briefly."],
  },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const forTok = c.accept("for");
    if (!forTok) return null;
    const open = c.accept("(");
    const inner = open ? c.until([")"]) : [];
    const close = open ? c.accept(")") : null;
    const brace = c.accept("{");
    const parts = [part(forTok, { role: "keyword", label: "Keyword", term: "Keyword for: starts a for loop (often used for counting)" })];
    if (open) parts.push(part([open, close].filter(Boolean), { role: "delimiter", label: "Loop header", term: "Parentheses holding the three parts of the loop header" }));
    if (brace) parts.push(part(brace, { role: "delimiter", label: "Body starts", term: "Opening brace: the loop body starts here" }));

    const colon = inner.find((t) => t.text === ":");
    if (colon && !inner.some((t) => t.text === ";")) {
      const before = inner.slice(0, inner.indexOf(colon));
      const after = inner.slice(inner.indexOf(colon) + 1);
      const name = before[before.length - 1];
      parts.push(part(colon, { role: "operator", label: "In", term: "In a range-based for, : means “each element of”" }));
      parts.push(...exprParts(after, ctx));
      if (name) parts.push(part(name, { role: "identifier", label: "Loop variable", term: "Holds each element in turn" }));
      return {
        state: close && brace ? "recognized" : "incomplete",
        parts,
        quick: say`Repeats the block below once for each element of ${refTokens(after, "identifier", ctx.source)}, storing it in ${name ? ref(name, "identifier") : "the loop variable"}.`,
        whole: say`A ${term("range-based for loop")}: the loop variable takes each element in turn.`,
        details: [],
        coverageNote: true,
        block: { kind: "cpp.for", title: "for loop" },
      };
    }

    const sections = [];
    let currentSection = [];
    const semis = [];
    for (const token of inner) {
      if (token.text === ";" && token.type === "punctuation") {
        sections.push(currentSection);
        semis.push(token);
        currentSection = [];
      } else {
        currentSection.push(token);
      }
    }
    sections.push(currentSection);
    const [init = [], cond = [], update = []] = sections;
    semis.forEach((semi, index) =>
      parts.push(part(semi, { role: "delimiter", label: "Separator", term: index === 0 ? "Semicolon separating the initialization from the condition (here it does not end a statement)" : "Semicolon separating the condition from the update" }))
    );

    // The initialization usually declares the loop counter.
    const ic = new Cursor(init);
    const type = parseType(ic);
    const counter = type ? ic.acceptType("identifier") : null;
    if (type && counter) {
      parts.push(...typeParts(type));
      parts.push(part(counter, { role: "identifier", label: "Loop counter", term: "Identifier naming the loop variable" }));
      const eq = ic.accept("=");
      if (eq) parts.push(part(eq, { role: "operator", label: "Introduces initializer", term: "Gives the loop counter its starting value" }));
      parts.push(...exprParts(ic.rest(), ctx));
      const closeItem = item.closeItem !== null && item.closeItem !== undefined ? ctx.item(item.closeItem) : null;
      ctx.declare({ name: counter.text, kind: "variable", type: type.text, line: item.startLine, offset: counter.start, scopeEnd: closeItem ? closeItem.end : null, parent: item.id });
    } else {
      parts.push(...exprParts(init, ctx));
    }
    parts.push(...exprParts(cond, ctx), ...exprParts(update, ctx));

    const bodyless = close && semis.length >= 2 && !brace ? bracelessBody(item, ctx, sig.slice(sig.indexOf(close) + 1)) : null;
    if (bodyless && bodyless.kind === "empty") {
      return {
        state: "malformed",
        parts,
        quick: say`The ${code(";", "delimiter")} straight after the header gives this loop an empty body, so the lines below are not repeated. Remove the ${code(";", "delimiter")}.`,
        whole: say`A ${term("for loop")} with an empty body.`,
        details: [say`C++ accepts this, so it isn't a compile error; it is almost always a mistake.`],
      };
    }
    if (!close || semis.length < 2 || (!brace && !bodyless)) {
      return {
        state: "incomplete",
        parts,
        quick: semis.length < 2
          ? say`A for loop header has three parts separated by ${code(";", "delimiter")}: start; condition; update.`
          : say`Close the header with ${code(")", "delimiter")} and start the body with ${code("{", "delimiter")}.`,
        whole: say`An unfinished for loop.`,
        details: [],
      };
    }

    const closeItem = item.closeItem !== null && item.closeItem !== undefined ? ctx.item(item.closeItem) : null;
    const what = bodyless ? (bodyless.kind === "next-line" ? say`the statement on line ${bodyless.body.startLine}` : "the statement after it") : "the block below";
    let quick;
    if (!cond.length) quick = say`Repeats ${what} with no condition, so it keeps going until something inside it (such as ${code("break", "keyword")} or ${code("return", "keyword")}) ends the loop.`;
    else if (counter) quick = say`Repeats ${what}, starting ${ref(counter, "identifier")} at ${refTokens(init.slice(init.findIndex((t) => t.text === "=") + 1), "literal", ctx.source)}, while ${conditionSummary(cond, ctx)} is true, running ${refTokens(update, null, ctx.source)} after each repetition.`;
    else quick = say`Repeats ${what} while ${conditionSummary(cond, ctx)} is true.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`A ${term("for loop")}: the ${term("initialization")}, ${term("condition")} and ${term("update")}, then the body.`,
      details: [
        say`Order: the initialization runs once; then the condition is checked; if true, the body runs, then the update; then the condition is checked again.`,
        say`The two semicolons inside the parentheses are separators between the three parts; they do not end statements.`,
        bodyless ? BRACELESS_LOOP_NOTE : closeItem ? say`The loop body ends at the ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`,
      ],
      coverageNote: Boolean(bodyless),
      block: { kind: "cpp.for", title: "for loop" },
    };
  },
  theory: [
    say`A ${code("for", "keyword")} loop keeps its counter's start, test and step together in one header.`,
    say`${code("for (int i = 0; i < 3; i++)", "keyword")} runs its body with i equal to 0, 1 and 2.`,
  ],
  example: { code: "for (int i = 0; i < 3; i++) {\n    cout << i << endl;\n}", note: "When the program runs, this prints 0, 1 and 2 on separate lines." },
  commonMistakes: [
    { mistake: say`Using commas instead of semicolons in the header.`, hint: say`The three parts are separated by ${code(";", "delimiter")}.` },
    { mistake: say`${code("i <= 3", "operator")} when you meant three repetitions starting at 0.`, hint: say`That runs four times (0, 1, 2, 3).` },
  ],
  lessonRefs: ["loops"],
  verification: [
    { source: "for (int i = 0; i < 3; i++) {\n}", expect: { state: "recognized", quick: "Repeats the block below, starting i at 0, while i < 3 is true, running i++ after each repetition." } },
    { source: "for (int i = 0", expect: { state: "incomplete" } },
  ],
};

const returnStatement = {
  id: "cpp.return",
  conceptId: "functions",
  title: "return statement",
  kinds: ["statement"],
  coverage: { supported: ["return 0;", "return a + b;", "return;"], limitations: [] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const ret = c.accept("return");
    if (!ret) return null;
    const value = c.until([";"]);
    const semi = c.accept(";");
    const fn = functionOfItem(item, ctx);
    const parts = [
      part(ret, { role: "keyword", label: "Keyword", term: "Keyword return: ends the function and hands back a value" }),
      ...exprParts(value, ctx),
      semi && terminatorPart(semi, "return statement"),
    ];
    if (!semi) {
      return { state: "incomplete", parts, quick: say`End the return statement with ${code(";", "delimiter")}.`, whole: say`An unfinished return statement.`, details: [] };
    }
    const valueText = value.length ? shorten(textOf(value, ctx.source)) : null;
    if (fn && fn.returnType === "void" && value.length) {
      return {
        state: "malformed",
        parts,
        quick: say`${code(fn.name, "identifier")} is declared ${code("void", "type")}, so it can't return a value: this is a compile error. Remove ${code(valueText, null, value[0].index)}, or change the return type.`,
        whole: say`A ${term("return statement")} with a value, in a function that returns nothing.`,
        details: [],
      };
    }
    if (fn && fn.returnType && fn.returnType !== "void" && !value.length) {
      return {
        state: "malformed",
        parts,
        quick: say`${code(fn.name, "identifier")} must return a value of type ${code(fn.returnType, "type")}, but this ${code("return;", "keyword")} gives none: this is a compile error. Write the value after ${code("return", "keyword")}.`,
        whole: say`A ${term("return statement")} without a value, in a function that must return one.`,
        details: [],
      };
    }
    let quick;
    if (fn && fn.isMain && valueText === "0") quick = say`Ends ${code("main", "identifier")} and reports that the program finished successfully (${code("0", "literal", value[0].index)}).`;
    else if (fn && fn.isMain && value.length) quick = say`Ends ${code("main", "identifier")}, and with it the program, reporting ${code(valueText, null, value[0].index)} as its exit status to the operating system (0 means success).`;
    else if (!value.length) quick = say`Ends the function here without returning a value.`;
    else quick = say`Ends ${fn ? say`the function ${code(fn.name, "identifier")}` : "the function"} and gives back ${valueText ? code(valueText, value.length === 1 && value[0].type === "number" ? "literal" : null, value[0].index) : "the value of the expression"} to the caller.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`A ${term("return statement")}: the function stops here and its ${term("return value")} goes back to where it was called.`,
      details: fn ? [] : [say`ISeeCode can't see a function around this line. In a complete program, ${code("return", "keyword")} must be inside a function.`],
    };
  },
  theory: [say`${code("return", "keyword")} ends a function immediately. Statements after it in the same block do not run.`],
  example: { code: "int square(int n) {\n    return n * n;\n}", note: "square(4) evaluates to 16." },
  commonMistakes: [{ mistake: say`Returning a value from a ${code("void", "type")} function.`, hint: say`Either change the return type or remove the value.` }],
  lessonRefs: ["functions"],
  verification: [
    { source: "int main() {\n    return 0;\n}", item: 1, expect: { state: "recognized", quick: "Ends main and reports that the program finished successfully (0)." } },
    { source: "int twice(int n) {\n    return n * 2;\n}", item: 1, expect: { state: "recognized", quick: "Ends the function twice and gives back n * 2 to the caller.", roles: { n: "identifier" }, labels: { n: "Parameter" } } },
  ],
};

const callStatement = {
  id: "cpp.call",
  conceptId: "functions.call",
  title: "Function call",
  kinds: ["statement"],
  coverage: {
    supported: ["greet();", "greet(\"Sam\");", "add(2, 3);", "show(\"sum\", add(x, 2));"],
    limitations: [
      "Calls on objects (obj.method()) are explained briefly.",
      "With several functions of the same name (overloads), ISeeCode doesn't decide which one is called.",
      "Arguments made of more than one token are described by their parts, not labelled as one argument.",
    ],
  },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const name = c.acceptType("identifier");
    if (!name || !c.is("(")) return null;
    const open = c.next();
    const args = c.until([")"]);
    const close = c.accept(")");
    const semi = c.accept(";");
    if (!c.atEnd()) return null;
    const argGroups = splitTopLevel(args);
    const info = callInfo(name.text, argGroups, ctx);
    const parts = [...exprParts([name, open, ...args, close].filter(Boolean), ctx), semi && terminatorPart(semi, "call statement")];
    if (!close || !semi) {
      return { state: "incomplete", parts, quick: close ? say`End the call with ${code(";", "delimiter")}.` : say`Close the argument list with ${code(")", "delimiter")}.`, whole: say`An unfinished function call.`, details: [] };
    }
    const argText = (g) => code(compactText(g, ctx.source), g.length === 1 && g[0].type !== "identifier" ? "literal" : g.length === 1 ? "identifier" : null, g[0].index);
    const whole = say`A ${term("function call")}: the program runs the body of ${ref(name, "identifier")}, then continues with the next statement.`;
    const n = (count, word) => `${count} ${word}${count === 1 ? "" : "s"}`;
    if (info.mismatch) {
      return {
        state: "malformed",
        parts,
        quick: say`Calls ${ref(name, "identifier")} with ${n(info.mismatch.given, "argument")}, but ${code(name.text, "identifier")} (line ${info.fn.line}) has ${n(info.mismatch.expected, "parameter")}${info.fn.params.length ? say`: ${list(info.fn.params.map((p) => code(p, "identifier")))}` : ""}.`,
        whole,
        details: [say`A call gives one ${term("argument")} for each ${term("parameter")}, in order. Add or remove arguments so the numbers match.`],
      };
    }
    const details = [];
    if (info.ambiguous) {
      details.push(say`There are ${info.defs.length} functions named ${code(name.text, "identifier")} (lines ${info.defs.map((d) => d.line).join(", ")}). C++ picks one by the argument types (${term("overload resolution")}); ISeeCode doesn't work out which.`);
    } else if (info.fn) {
      details.push(info.pairs.length
        ? say`${ref(name, "identifier")} is defined on line ${info.fn.line}. Each ${term("argument")} gives its value to the matching ${term("parameter")}: ${list(info.pairs.map(({ group, param }) => say`${argText(group)} → ${code(param, "identifier")}`))}.`
        : info.fn.unknownParams
          ? say`${ref(name, "identifier")} is declared on line ${info.fn.line} (a prototype); its definition isn't in this code, so ISeeCode doesn't check the arguments against it.`
          : say`${ref(name, "identifier")} is defined on line ${info.fn.line}${info.fn.params?.length ? say` with parameters ${list(info.fn.params.map((p) => code(p, "identifier")))}` : ""}.`);
      if (info.fn.hasDefaults && argGroups.length < info.fn.params.length) details.push(say`Parameters left out use their ${term("default arguments")}.`);
    } else {
      details.push(say`ISeeCode can't see a definition of ${ref(name, "identifier")} in this code. It may come from a library, or still need to be written.`);
    }
    return {
      state: "recognized",
      parts,
      quick: argGroups.length
        ? say`Calls ${ref(name, "identifier")}, passing ${list(argGroups.map(argText))} as ${argGroups.length === 1 ? "the argument" : "arguments"}.`
        : say`Calls the function ${ref(name, "identifier")}.`,
      whole,
      details,
    };
  },
  theory: [
    say`A ${term("call")} runs a function. The values in the parentheses are ${term("arguments")}; the names in the function's definition are its ${term("parameters")}.`,
    say`Arguments are matched to parameters by position: the first argument goes to the first parameter, and so on. For the parameter types taught here, each parameter starts as a copy of its argument.`,
  ],
  example: { code: "void greet(std::string name) {\n    std::cout << \"Hi \" << name;\n}\n\nint main() {\n    greet(\"Sam\");\n}", note: "\"Sam\" is the argument; name is the parameter." },
  commonMistakes: [
    { mistake: say`Forgetting the parentheses: ${code("greet;", "identifier")}.`, hint: say`Without ${code("()", "delimiter")} the function is not called.` },
    { mistake: say`Passing the wrong number of arguments, such as ${code("add(1);", "identifier")} for ${code("int add(int a, int b)", "type")}.`, hint: say`Give one argument per parameter, unless a parameter has a default value.` },
  ],
  lessonRefs: ["functions"],
  verification: [
    { source: "void greet() {\n}\ngreet();", item: 2, expect: { state: "recognized", quick: "Calls the function greet." } },
    { source: "int add(int a, int b) {\n    return a + b;\n}\nadd(1);", item: 3, expect: { state: "malformed", quick: "Calls add with 1 argument, but add (line 1) has 2 parameters: a and b." } },
    { source: "void show(int a, int b = 2) {\n}\nshow(1);", item: 2, expect: { state: "recognized", quick: "Calls show, passing 1 as the argument." } },
  ],
};

// The loop (or, for break, switch) a break or continue belongs to: the
// nearest enclosing for, while or do. if, else, try, catch and plain blocks
// are passed through; any other header (a function, a lambda, a class) is a
// boundary.
const LOOP_TITLES = { for: "for loop", while: "while loop", do: "do-while loop", switch: "switch" };
function enclosingLoop(item, ctx, allowSwitch) {
  const words = ["for", "while", "do", ...(allowSwitch ? ["switch"] : [])];
  const first = (it) => ctx.sig(it)[0]?.text;
  const prev = neighbour(item, ctx, -1);
  if (prev && prev.kind === "statement" && !prev.terminated && prev.implicitEnd && prev.endLine < item.startLine && words.includes(first(prev))) return { loop: prev, braceless: true };
  let boundary = false;
  for (let id = item.parent; id !== null && id !== undefined; id = ctx.item(id).parent) {
    const header = ctx.item(id);
    if (words.includes(first(header))) return boundary ? { loop: null, crossedFunction: true } : { loop: header, braceless: false };
    if (!["if", "else", "try", "catch", "{", "switch"].includes(first(header))) boundary = true;
  }
  return { loop: null, crossedFunction: false };
}

const breakContinue = {
  id: "cpp.break-continue",
  conceptId: "loops",
  title: "break and continue",
  kinds: ["statement"],
  coverage: { supported: ["break;", "continue;"], limitations: ["break inside switch is linked to the switch, but switch itself isn't taught yet."] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const semi = lastIsSemicolon(sig) ? sig[sig.length - 1] : null;
    const body = semi ? sig.slice(0, -1) : sig;
    const kw = body[0];
    if (body.length !== 1 || (kw.text !== "break" && kw.text !== "continue")) return null;
    const isBreak = kw.text === "break";
    const parts = [part(kw, { role: "keyword", label: "Keyword", term: isBreak ? "Keyword break: leaves the loop (or switch) straight away" : "Keyword continue: skips the rest of this repetition of the loop" })];
    if (semi) parts.push(terminatorPart(semi, "statement"));
    if (!semi) return { state: "incomplete", parts, quick: say`Almost done: end this statement with ${code(";", "delimiter")}.`, whole: say`C++ needs a semicolon here.`, details: [], missing: "terminator" };
    const { loop, braceless, crossedFunction } = enclosingLoop(item, ctx, isBreak);
    if (!loop) {
      return {
        state: "malformed",
        parts,
        quick: isBreak
          ? say`${ref(kw, "keyword")} has no loop (or ${code("switch", "keyword")}) around it to leave, so the compiler reports an error.`
          : say`${ref(kw, "keyword")} has no loop around it, so the compiler reports an error.`,
        whole: say`A ${term(isBreak ? "break statement" : "continue statement")} outside a loop.`,
        details: crossedFunction ? [say`A loop outside the function (or lambda) doesn't count: ${code(kw.text, "keyword")} works only in a loop inside the same function.`] : [],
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
  example: { code: "for (int i = 0; i < 10; i++) {\n    if (i == 3) {\n        break;\n    }\n    std::cout << i << \"\\n\";\n}", note: "When the program runs, this prints 0, 1 and 2; when i is 3, break ends the loop." },
  commonMistakes: [{ mistake: say`Using ${code("break", "keyword")} to leave an if.`, hint: say`${code("break", "keyword")} leaves the loop around the if, not just the if.` }],
  lessonRefs: ["loops"],
  verification: [
    { source: "int main() {\n    while (true) {\n        break;\n    }\n}", item: 2, expect: { state: "recognized", quick: "Leaves the while loop on line 2 straight away; the program continues after its closing }." } },
    { source: "int main() {\n    break;\n}", item: 1, expect: { state: "malformed" } },
  ],
};

// A block on its own: { … } inside a function, grouping statements and
// limiting the scope of the names declared in it.
const plainBlock = {
  id: "cpp.block",
  conceptId: "blocks",
  title: "Block",
  kinds: ["header"],
  coverage: { supported: ["{ … } on its own line"], limitations: [] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    if (sig.length !== 1 || sig[0].text !== "{") return null;
    const closeItem = item.closeItem !== null && item.closeItem !== undefined ? ctx.item(item.closeItem) : null;
    return {
      state: "recognized",
      parts: [part(sig[0], { role: "delimiter", label: "Block starts", term: "Opening brace of a block (a compound statement)" })],
      quick: closeItem
        ? say`Starts a block: the statements up to the matching ${code("}", "delimiter")} on line ${closeItem.startLine} are grouped together.`
        : say`Starts a block; the matching ${code("}", "delimiter")} has not been written yet.`,
      whole: say`A ${term("block")} (C++ calls it a ${term("compound statement")}): braces around a group of statements, which together count as one statement.`,
      details: [say`A variable declared inside the block exists only until its closing ${code("}", "delimiter")}.`],
      block: { kind: "cpp.block", title: "block" },
    };
  },
  theory: [say`A ${term("block")} groups statements between ${code("{", "delimiter")} and ${code("}", "delimiter")}. Names declared inside it can be used only inside it (its ${term("scope")}).`],
  example: { code: "int main() {\n    {\n        int temp = 5;\n    }\n    return 0;\n}", note: "temp exists only inside the inner block." },
  commonMistakes: [{ mistake: say`Using a variable after the block that declared it has closed.`, hint: say`Declare it before the block if the code after the block needs it.` }],
  lessonRefs: ["code-structure"],
  verification: [{ source: "int main() {\n    {\n        int x = 1;\n    }\n}", item: 1, expect: { state: "recognized", quick: "Starts a block: the statements up to the matching } on line 4 are grouped together." } }],
};

const blockClose = {
  id: "cpp.block-close",
  conceptId: "blocks",
  title: "Closing brace",
  kinds: ["close"],
  coverage: { supported: ["}"], limitations: [] },
  match(item, ctx) {
    const brace = ctx.sig(item)[0];
    const header = item.opens !== null && item.opens !== undefined ? ctx.item(item.opens) : null;
    const headerMatch = header ? ctx.matchOf(header.id) : null;
    let what;
    if (headerMatch && headerMatch.fn) what = headerMatch.fn.isMain ? say`the ${code("main", "identifier")} function` : say`the function ${code(headerMatch.fn.name, "identifier")}`;
    else if (headerMatch && headerMatch.block) what = say`the ${headerMatch.block.title}`;
    else what = say`the block`;
    const plain = headerMatch && headerMatch.block && headerMatch.block.kind === "cpp.block";
    const parts = [part(brace, { role: "delimiter", label: "Block ends", term: header ? `Closing brace matching the { on line ${header.startLine}` : "Closing brace" })];
    if (!header) return null;
    const semi = item.endsStatement ? ctx.sig(item)[1] : null;
    if (semi) parts.push(terminatorPart(semi, `statement that starts on line ${header.startLine}`));
    return {
      state: "recognized",
      parts,
      quick: plain ? say`Closes the block that starts on line ${header.startLine}.` : say`Closes the body of ${what} that starts on line ${header.startLine}.`,
      whole: say`A closing brace ends a ${term("block")}. Statements after it are outside that block.`,
      details: headerMatch && headerMatch.fn && headerMatch.fn.isMain
        ? [say`When ${code("main", "identifier")} reaches this brace, the program ends.`]
        : plain ? [say`Variables declared inside the block no longer exist after this brace.`] : [],
    };
  },
  theory: [say`Braces come in pairs. Indenting the lines between them makes the pairs easy to see.`],
  example: { code: "if (x > 0) {\n    x--;\n}", note: "The } closes the if block." },
  commonMistakes: [{ mistake: say`A missing or extra ${code("}", "delimiter")}.`, hint: say`Each ${code("{", "delimiter")} needs exactly one matching ${code("}", "delimiter")}.` }],
  lessonRefs: ["code-structure"],
  verification: [{ source: "int main() {\n}", item: 1, expect: { state: "recognized", quick: "Closes the body of the main function that starts on line 1." } }],
};

const FOREIGN_SIGNS = [
  { pattern: /^\s*(def|elif)\b|:\s*$/, hint: "Python" },
  { pattern: /\bconsole\.log\b|^\s*(let|const)\s+\w+\s*=/, hint: "JavaScript" },
  { pattern: /\bConsole\.Write(Line)?\b/, hint: "C#" },
  { pattern: /^\s*print\s*\(.*\)\s*$/, hint: "Python" },
];

export const cppCatalogue = {
  version: CATALOGUE_VERSION,
  entries: [
    comment,
    include,
    usingNamespace,
    functionDefinition,
    ifStatement,
    elseIfStatement,
    elseStatement,
    whileLoop,
    forLoop,
    returnStatement,
    breakContinue,
    output,
    input,
    incrementStatement,
    callStatement,
    variableDeclaration,
    assignment,
    plainBlock,
    blockClose,
  ],
  foreignHint(item, ctx) {
    const text = ctx.text(item);
    const sign = FOREIGN_SIGNS.find((s) => s.pattern.test(text));
    if (!sign) return null;
    return say`This doesn't look like C++ (it resembles ${sign.hint}). ISeeCode explains code only in the language you select, so it can't explain this line as C++.`;
  },
};
