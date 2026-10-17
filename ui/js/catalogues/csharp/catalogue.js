// C# teaching catalogue. Owns C# syntax recognition and terminology. In C#,
// int and string are keywords (aliases of System.Int32 and System.String),
// and both the classic Main method and top-level statements are valid.

import { say, code, term, list } from "../shared/text.js";
import {
  Cursor, part, ref, refTokens, splitTopLevel, textOf,
  parseKeywordHeader, closeItemOf, enclosingFunction, newDeclarationAfter,
} from "../shared/match.js";
import { expressionParts } from "../shared/expression.js";

// Words that can begin a new declaration (besides type keywords).
const CS_DECLARATION_STARTERS = new Set(["var", "const", "static"]);

export const CATALOGUE_VERSION = "csharp-1.0.0";

const TYPE_INFO = {
  int: ["a whole-number", "Keyword for the 32-bit integer type (System.Int32)"],
  long: ["a large whole-number", "Keyword for the 64-bit integer type (System.Int64)"],
  short: ["a small whole-number", "Keyword for the 16-bit integer type"],
  byte: ["a small whole-number", "Keyword for the 8-bit unsigned integer type"],
  double: ["a decimal-number", "Keyword for the double-precision floating-point type (System.Double)"],
  float: ["a decimal-number", "Keyword for the single-precision floating-point type (values end with f)"],
  decimal: ["a precise decimal-number", "Keyword for the decimal type, used for money (values end with m)"],
  bool: ["a true/false", "Keyword for the Boolean type (System.Boolean)"],
  char: ["a single-character", "Keyword for the character type (System.Char)"],
  string: ["a text", "Keyword for the text type (System.String)"],
  object: ["an object", "Keyword for System.Object"],
  var: ["a", "Contextual keyword var: the compiler works out the type from the starting value"],
};

const MODIFIERS = new Set(["public", "private", "protected", "internal", "static", "readonly", "const", "abstract", "sealed", "override", "virtual", "async"]);

const OPERATORS = {
  "+": ["Addition", "Adds numbers, or joins strings"],
  "-": ["Subtraction", "Arithmetic operator: subtracts the right operand from the left"],
  "*": ["Multiplication", "Arithmetic operator: multiplies"],
  "/": ["Division", "Division: with two integers the result is a whole number (7 / 2 is 3)"],
  "%": ["Remainder", "Remainder after division (7 % 2 is 1)"],
  "==": ["Equal to", "Comparison operator: true when both sides are equal"],
  "!=": ["Not equal", "Comparison operator: true when the sides differ"],
  "<": ["Less than", "Comparison operator: true when the left is smaller"],
  ">": ["Greater than", "Comparison operator: true when the left is larger"],
  "<=": ["At most", "Comparison operator: less than or equal to"],
  ">=": ["At least", "Comparison operator: greater than or equal to"],
  "&&": ["Logical AND", "Logical operator: true only when both sides are true"],
  "||": ["Logical OR", "Logical operator: true when at least one side is true"],
  "!": ["Logical NOT", "Logical operator: reverses true and false"],
  "=": ["Assignment", "Assignment operator: stores the right-hand value in the variable on the left"],
  "+=": ["Add and assign", "Adds the right value to the variable"],
  "-=": ["Subtract and assign", "Subtracts the right value from the variable"],
  "*=": ["Multiply and assign", "Multiplies the variable by the right value"],
  "/=": ["Divide and assign", "Divides the variable by the right value"],
  "%=": ["Remainder and assign", "Stores the remainder"],
  "++": ["Increment", "Adds 1 to the variable"],
  "--": ["Decrement", "Subtracts 1 from the variable"],
  ".": ["Member access", "Dot: reaches a member of a type or object, as in Console.WriteLine"],
  "??": ["Null default", "Uses the right value when the left is null"],
  "=>": ["Arrow", "Arrow: introduces an expression body or lambda"],
  "?": ["Conditional", "Conditional operator: condition ? valueIfTrue : valueIfFalse"],
  ":": ["Conditional", "Separates the two choices of the conditional operator"],
};

function describe(ctx) {
  return {
    operator(token, info) {
      if (token.text === "-" && info.unary) return { label: "Negative", term: "Unary minus: makes the value negative" };
      const entry = OPERATORS[token.text];
      return entry ? { label: entry[0], term: entry[1] } : { label: "Operator", term: `Operator ${token.text}` };
    },
    keyword(token, info) {
      if (TYPE_INFO[token.text]) {
        return info.isObject
          ? { role: "type", label: "Type", term: `${token.text}: ${TYPE_INFO[token.text][1]}` }
          : { role: "type", label: "Type", term: TYPE_INFO[token.text][1] };
      }
      if (token.text === "new") return { label: "Keyword", term: "new: creates an object or array" };
      return null;
    },
    literal(token) {
      if (token.type === "number") {
        if (/[mM]$/.test(token.text)) return { label: "Literal", term: "Decimal literal (ends with m)" };
        if (/[fF]$/.test(token.text)) return { label: "Literal", term: "Float literal (ends with f)" };
        return /[.eE]/.test(token.text) ? { label: "Literal", term: "Floating-point literal (a double)" } : { label: "Literal", term: "Integer literal (a whole number)" };
      }
      if (token.type === "string") {
        return token.text.startsWith("$")
          ? { label: "Interpolated string", term: "Interpolated string: the parts in {braces} are replaced by values" }
          : { label: "Literal", term: "String literal: text in double quotes" };
      }
      if (token.type === "char") return { label: "Literal", term: "Character literal: one character in single quotes" };
      if (token.text === "null") return { label: "Literal", term: "null: no object" };
      return { label: "Literal", term: "Boolean literal (true or false)" };
    },
    name(token, info) {
      if (token.text === "Console" && info.isObject) return { role: "type", label: "Class", term: "Console: the System class for text input and output" };
      if (info.isMemberName) {
        const known = { WriteLine: "WriteLine: writes the value and then a new line", Write: "Write: writes the value without a new line", ReadLine: "ReadLine: reads a line of text the user types", Parse: "Parse: converts text to this type" };
        return { label: info.isCall ? "Method" : "Member", term: known[token.text] || `${info.isCall ? "Method" : "Member"} ${token.text}` };
      }
      if (info.isCall) {
        const fn = ctx.lookupFunction(token.text);
        return fn ? { label: "Method name", term: `Calls the method ${token.text} (defined on line ${fn.line})` } : { label: "Method name", term: `Calls a method named ${token.text}` };
      }
      const decl = ctx.lookup(token.text, token.start);
      if (decl) return { label: "Identifier", term: `Names the ${decl.kind === "parameter" ? "parameter" : "variable"} ${token.text} (declared on line ${decl.line}); reads its value` };
      return { label: "Identifier", term: `Names ${token.text}; ISeeCode can't see where it is declared` };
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

function terminatorPart(token, what) {
  return part(token, { role: "delimiter", label: "Terminator", term: `Semicolon ending this ${what}` });
}

function splitSemicolon(tokens) {
  const last = tokens[tokens.length - 1];
  if (last && last.text === ";" && last.type === "punctuation") return { body: tokens.slice(0, -1), semi: last };
  return { body: tokens, semi: null };
}

function parseType(c) {
  const start = c.pos;
  const tokens = [];
  if (c.isType("keyword") && TYPE_INFO[c.peek().text]) {
    tokens.push(c.next());
  } else if (c.isType("identifier") && c.isType("identifier", 1)) {
    tokens.push(c.next());
  } else if (c.isType("identifier") && c.is("<", 1)) {
    tokens.push(c.next(), c.next());
    while (!c.atEnd() && !c.is(">")) tokens.push(c.next());
    const close = c.accept(">");
    if (!close) { c.pos = start; return null; }
    tokens.push(close);
  } else {
    return null;
  }
  if (c.is("[") && c.is("]", 1)) tokens.push(c.next(), c.next());
  if (c.is("?")) tokens.push(c.next());
  return { tokens, text: tokens.map((t) => t.text).join(""), isArray: tokens.some((t) => t.text === "[") };
}

function typeParts(type) {
  const main = type.tokens[0];
  const info = TYPE_INFO[main.text];
  const parts = [part(type.tokens.filter((t) => t.text !== "[" && t.text !== "]"), { role: "type", label: "Type", term: info ? info[1] : `Type name ${main.text}`, conceptId: "types" })];
  const brackets = type.tokens.filter((t) => t.text === "[" || t.text === "]");
  if (brackets.length) parts.push(part(brackets, { role: "delimiter", label: "Array", term: "[] after a type means an array of that type" }));
  return parts;
}

function valuePhrase(tokens, ctx) {
  if (tokens.length === 1) {
    const [token] = tokens;
    if (token.type === "identifier") return say`the value of ${ref(token, "identifier")}`;
    return code(token.text, "literal", token.index);
  }
  if (tokens.length === 2 && tokens[0].text === "-" && tokens[1].type === "number") return code(`-${tokens[1].text}`, "literal", tokens[0].index);
  const short = shorten(textOf(tokens, ctx.source));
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
  theory: [say`Comments explain intent and are ignored by the compiler.`],
  example: { code: "// Player's score\nint score = 0;", note: "The comment explains the line below." },
  commonMistakes: [],
  lessonRefs: ["code-structure"],
  verification: [{ source: "// hi", expect: { state: "recognized", quick: "A comment: a note for people reading the code. The compiler ignores it." } }],
};

const usingDirective = {
  id: "csharp.using",
  conceptId: "program-structure",
  title: "using directive",
  kinds: ["statement"],
  coverage: { supported: ["using System;", "using System.Collections.Generic;"], limitations: ["using statements for disposing resources are not explained yet."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const usingTok = c.accept("using");
    if (!usingTok || c.is("(") || c.is("var")) return null;
    const nameTokens = c.rest();
    if (nameTokens.some((t) => t.text === "=")) return null;
    const parts = [
      part(usingTok, { role: "keyword", label: "Directive", term: "using directive: lets this file use the names in a namespace without writing it each time" }),
      nameTokens.length && part(nameTokens, { role: "identifier", label: "Namespace", term: `Namespace ${textOf(nameTokens, ctx.source)}` }),
      semi && terminatorPart(semi, "using directive"),
    ];
    if (!nameTokens.length || !semi) return { state: "incomplete", parts, quick: nameTokens.length ? say`End the directive with ${code(";", "delimiter")}.` : say`Name the namespace, for example ${code("using System;", "keyword")}.`, whole: say`An unfinished using directive.`, details: [] };
    const ns = textOf(nameTokens, ctx.source);
    return {
      state: "recognized",
      parts,
      quick: ns === "System"
        ? say`Lets this file write ${code("Console", "type")} instead of ${code("System.Console", "type")}.`
        : say`Lets this file use the names in the ${refTokens(nameTokens, "identifier", ctx.source)} namespace without the prefix.`,
      whole: say`A ${term("using directive")}.`,
      details: [say`Newer project templates enable common usings automatically (“implicit usings”), so you may not see this line in every program.`],
    };
  },
  theory: [say`A ${term("namespace")} groups related types. ${code("System", "identifier")} contains ${code("Console", "type")}.`],
  example: { code: "using System;\n\nConsole.WriteLine(\"Hi\");", note: "Console comes from the System namespace." },
  commonMistakes: [],
  lessonRefs: ["program-structure"],
  verification: [{ source: "using System;", expect: { state: "recognized", quick: "Lets this file write Console instead of System.Console." } }],
};

const typeDeclaration = {
  id: "csharp.type-declaration",
  conceptId: "program-structure",
  title: "namespace or class",
  kinds: ["header", "statement"],
  coverage: { supported: ["namespace Demo {", "namespace Demo;", "class Program {", "public static class Helpers {"], limitations: ["Fields, properties, inheritance and interfaces are not taught yet."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const modifiers = [];
    while (c.isType("keyword") && MODIFIERS.has(c.peek().text)) modifiers.push(c.next());
    const kw = c.accept("namespace") || c.accept("class") || c.accept("struct") || c.accept("record");
    if (!kw) return null;
    const nameTokens = c.until(["{", ":"]);
    const rest = c.rest();
    const name = nameTokens.filter((t) => t.type === "identifier").map((t) => t.text).join(".");
    const parts = [
      ...modifiers.map((m) => part(m, { role: "keyword", label: "Modifier", term: `Modifier ${m.text}` })),
      part(kw, { role: "keyword", label: "Keyword", term: kw.text === "namespace" ? "namespace: a named group for types" : `${kw.text}: declares a type` }),
      nameTokens.length && part(nameTokens, { role: "identifier", label: kw.text === "namespace" ? "Namespace name" : "Type name", term: `Identifier naming the ${kw.text} ${name}` }),
      ...rest.filter((t) => t.text === "{").map((t) => part(t, { role: "delimiter", label: "Body starts", term: `Opening brace: the ${kw.text} body starts here` })),
      semi && terminatorPart(semi, "file-scoped namespace declaration"),
    ];
    if (!name) return { state: "incomplete", parts, quick: say`Name the ${ref(kw, "keyword")}.`, whole: say`An unfinished declaration.`, details: [] };
    if (kw.text === "namespace" && semi) {
      return { state: "recognized", parts, quick: say`Puts everything in this file into the namespace ${code(name, "identifier")}.`, whole: say`A ${term("file-scoped namespace")} declaration.`, details: [] };
    }
    if (item.kind !== "header") return { state: "incomplete", parts, quick: say`Add ${code("{", "delimiter")} to start the ${kw.text} body.`, whole: say`An unfinished declaration.`, details: [] };
    const closeItem = closeItemOf(item, ctx);
    return {
      state: "recognized",
      parts,
      quick: kw.text === "namespace"
        ? say`Starts the namespace ${code(name, "identifier")}, a named group for the types inside it.`
        : say`Declares a ${kw.text} called ${code(name, "identifier")}; its members go inside the braces.`,
      whole: say`A ${term(kw.text === "namespace" ? "namespace declaration" : "type declaration")}.`,
      details: [
        kw.text === "class" ? say`In a classic C# program, the ${code("Main", "identifier")} method lives inside a class. Newer programs may use top-level statements instead.` : null,
        closeItem ? say`Its body ends at the ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`,
      ].filter(Boolean),
      block: { title: `${kw.text} ${name}` },
      coverageNote: kw.text !== "namespace" && kw.text !== "class",
    };
  },
  theory: [say`A ${term("class")} groups data and methods. A ${term("namespace")} groups classes.`],
  example: { code: "namespace Demo {\n    class Program {\n        static void Main() {\n        }\n    }\n}", note: "A classic layout: namespace → class → Main method." },
  commonMistakes: [],
  lessonRefs: ["program-structure"],
  verification: [
    { source: "class Program {\n}", expect: { state: "recognized", quick: "Declares a class called Program; its members go inside the braces." } },
    { source: "namespace Demo;", expect: { state: "recognized", quick: "Puts everything in this file into the namespace Demo." } },
  ],
};

const methodDeclaration = {
  id: "csharp.method",
  conceptId: "functions",
  title: "Method declaration",
  kinds: ["header", "statement"],
  coverage: { supported: ["static void Main(string[] args) {", "static int Add(int a, int b) {", "public static void Greet(string name) {"], limitations: ["Generic methods, ref/out parameters and expression-bodied methods are not taught yet."] },
  match(item, ctx) {
    const sig = ctx.sig(item);
    const c = new Cursor(sig);
    const modifiers = [];
    while (c.isType("keyword") && MODIFIERS.has(c.peek().text)) modifiers.push(c.next());
    const returnType = parseType(c) || (c.is("void") ? { tokens: [c.next()], text: "void" } : null);
    if (!returnType) return null;
    const name = c.acceptType("identifier");
    if (!name || !c.is("(")) return null;
    const open = c.next();
    const paramTokens = c.until([")"]);
    const close = c.accept(")");
    const brace = c.accept("{");
    if (!c.atEnd()) return null;
    if (paramTokens.some((t) => ["number", "string", "char"].includes(t.type))) return null;

    const isMain = name.text === "Main";
    const closeItem = closeItemOf(item, ctx);
    const params = [];
    const paramParts = [];
    for (const group of splitTopLevel(paramTokens)) {
      const pc = new Cursor(group);
      const pType = parseType(pc);
      const pName = pc.acceptType("identifier");
      if (pType) paramParts.push(...typeParts(pType).map((p) => p && { ...p, label: p.label === "Type" ? "Parameter type" : p.label }));
      if (pName) {
        params.push(pName);
        paramParts.push(part(pName, { role: "identifier", label: "Parameter", term: `Parameter ${pName.text}: receives a value (an argument) when the method is called` }));
      }
    }
    ctx.declare({ name: name.text, kind: "function", line: item.startLine, offset: item.start, params: params.map((p) => p.text) });
    params.forEach((p) => ctx.declare({ name: p.text, kind: "parameter", line: item.startLine, offset: p.start, scopeEnd: closeItem ? closeItem.end : null }));
    const isVoid = returnType.text === "void";
    const parts = [
      ...modifiers.map((m) => part(m, { role: "keyword", label: "Modifier", term: m.text === "static" ? "static: belongs to the class itself, so no object is needed to call it" : `Access modifier ${m.text}` })),
      part(returnType.tokens, { role: "type", label: "Return type", term: isVoid ? "void: this method does not return a value" : `${(TYPE_INFO[returnType.text] || [null, returnType.text])[1]}; the type of value returned` }),
      part(name, { role: "identifier", label: "Method name", term: isMain ? "Main: where a classic C# program starts" : `Identifier naming the method ${name.text}` }),
      part([open, close].filter(Boolean), { role: "delimiter", label: "Parameter list", term: params.length ? "Parentheses holding the parameters" : "Empty parentheses: no parameters" }),
      ...paramParts,
      brace && part(brace, { role: "delimiter", label: "Body starts", term: "Opening brace: the method body starts here" }),
    ];
    if (item.kind !== "header" || !close) {
      return { state: "incomplete", parts, quick: close ? say`Add ${code("{", "delimiter")} to start the body of ${ref(name, "identifier")}.` : say`List the parameters and close with ${code(")", "delimiter")}.`, whole: say`An unfinished method header.`, details: [] };
    }
    const paramPhrase = params.length ? say` It takes ${list(params.map((p) => ref(p, "identifier")))} as ${params.length === 1 ? "a parameter" : "parameters"}.` : "";
    return {
      state: "recognized",
      fn: { name: name.text, isMain, returnType: returnType.text },
      parts,
      quick: isMain
        ? say`Starts the ${code("Main", "identifier", name.index)} method, where the program begins running.`
        : isVoid
          ? say`Declares a method called ${ref(name, "identifier")} that does not return a value.${paramPhrase}`
          : say`Declares a method called ${ref(name, "identifier")} that returns ${(TYPE_INFO[returnType.text] || [`a ${returnType.text}`])[0]} value.${paramPhrase}`,
      whole: say`A ${term("method declaration")}: modifiers, return type, name, parameters, then a body.`,
      details: [
        isMain
          ? params.length
            ? say`${code("Main", "identifier")} is the entry point of a classic C# program. Its parameter ${ref(params[0], "identifier")} receives the command-line arguments.`
            : say`${code("Main", "identifier")} is the entry point of a classic C# program. This one takes no parameters, so it doesn't use command-line arguments.`
          : say`Declaring a method does not run it; ${code(`${name.text}(…)`, "identifier")} calls it.`,
        closeItem ? say`The body ends at the ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`,
      ],
    };
  },
  theory: [say`A ${term("method")} is a function that belongs to a class. Its header lists the ${term("return type")}, ${term("name")} and ${term("parameters")}.`],
  example: { code: "static int Add(int a, int b) {\n    return a + b;\n}", note: "a and b are parameters; Add(2, 3) passes arguments 2 and 3." },
  commonMistakes: [{ mistake: say`Lower-case ${code("main", "identifier")}.`, hint: say`C# names are case-sensitive; the entry point is ${code("Main", "identifier")}.` }],
  lessonRefs: ["functions", "program-structure"],
  verification: [
    { source: "static void Main(string[] args) {\n}", expect: { state: "recognized", quick: "Starts the Main method, where the program begins running." } },
    { source: "static int Add(int a, int b) {\n}", expect: { state: "recognized", quick: "Declares a method called Add that returns a whole-number value. It takes a and b as parameters." } },
  ],
};

const declaration = {
  id: "csharp.variable-declaration",
  conceptId: "variables.declaration",
  title: "Variable declaration",
  kinds: ["statement"],
  coverage: {
    supported: ["int age = 45;", "int age;", "string name = \"Ana\";", "var total = 10;", "const int Max = 5;", "string name = Console.ReadLine();", "int age = int.Parse(Console.ReadLine());", "int[] nums = { 1, 2, 3 };"],
    limitations: ["Several variables in one declaration are only briefly explained.", "Nullable reference warnings are not explained."],
  },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const constTok = c.accept("const");
    const type = parseType(c);
    if (!type) return null;
    const name = c.acceptType("identifier");
    const parts = [constTok && part(constTok, { role: "keyword", label: "Constant", term: "const: the value is fixed when the program is compiled" }), ...typeParts(type)];
    const typeKey = type.tokens[0].text;
    if (!name) {
      if (!c.atEnd()) return null;
      return { state: "incomplete", parts, quick: say`${ref(type.tokens[0], "type")} is a type. Next, write a name for the variable.`, whole: say`A declaration needs a name.`, details: [] };
    }
    if (c.is("(")) return null;
    const scopeFn = enclosingFunction(item, ctx);
    const earlier = ctx.lookup(name.text, name.start);
    ctx.declare({ name: name.text, kind: "variable", type: type.text, line: item.startLine, offset: name.start, scopeEnd: ctx.scopeEndOf(item), parent: item.parent, fn: scopeFn?.name ?? null });
    parts.push(part(name, { role: "identifier", label: "Identifier", term: "Identifier naming a variable", conceptId: "identifiers" }));
    let eq = null;
    let value = [];
    if (c.is("=")) {
      eq = c.next();
      value = c.rest();
      parts.push(part(eq, { role: "operator", label: "Initializer", term: "The = here introduces the initializer: the variable's starting value" }), ...exprParts(value, ctx));
    } else if (c.is(",")) {
      return { state: "recognized", parts, quick: say`Declares several ${type.text} variables, starting with ${ref(name, "identifier")}.`, whole: say`A declaration of more than one variable.`, details: [], coverageNote: true };
    } else if (!c.atEnd()) {
      return null;
    }
    if (semi) parts.push(terminatorPart(semi, "declaration statement"));

    const next = newDeclarationAfter(eq, value, ctx, CS_DECLARATION_STARTERS);
    if (next) return { state: "incomplete", parts: parts.filter((p) => p && p.start < next.start), quick: say`The declaration of ${ref(name, "identifier")} is still waiting for its starting value after ${code("=", "operator")}: line ${ctx.source.slice(0, next.start).split("\n").length} starts a new declaration.`, whole: say`An unfinished declaration.`, details: [], missing: "value" };
    if (eq && !value.length) return { state: "incomplete", parts, quick: say`The declaration of ${ref(name, "identifier")} is still being written: a starting value is needed after ${code("=", "operator")}.`, whole: say`An unfinished declaration.`, details: [], missing: "value" };
    if (typeKey === "var" && !eq) return { state: semi ? "malformed" : "incomplete", parts, quick: say`${code("var", "type")} needs a starting value so the compiler can work out the type.`, whole: say`An implicitly typed variable must be initialized.`, details: [] };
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
    if (earlier && earlier.kind === "variable" && (earlier.fn ?? null) === (scopeFn?.name ?? null)) {
      return {
        state: "malformed",
        parts,
        quick: say`${ref(name, "identifier")} is already declared on line ${earlier.line}. C# doesn't allow a second local variable with that name here; to change it, write ${code(`${name.text} = …;`, "identifier")}.`,
        whole: say`Reusing a local variable name in the same or an inner scope is a compile error in C#.`,
        details: [],
      };
    }

    const phrase = (TYPE_INFO[typeKey] || [`a ${type.text}`])[0];
    const noun = constTok ? "constant" : "variable";
    const shape = readLineShape(value);
    let quick;
    if (shape) {
      quick = shape.conversion
        ? say`Waits for the user to type a line, converts it to ${shape.conversion === "int" || shape.conversion === "long" ? "a whole number" : "a number"} and stores it in ${ref(name, "identifier")}.`
        : say`Waits for the user to type a line and stores the text in ${ref(name, "identifier")}.`;
    } else if (type.isArray) {
      quick = say`Creates an array called ${ref(name, "identifier")} holding ${code(type.tokens[0].text, "type")} values.`;
    } else if (!eq) {
      quick = say`Creates ${phrase} variable called ${ref(name, "identifier")}, without giving it a starting value yet.`;
    } else if (typeKey === "var") {
      const v = valuePhrase(value, ctx);
      quick = say`Creates a variable called ${ref(name, "identifier")}, starting ${v.code !== undefined ? "at" : "with"} ${v}; ${code("var", "type")} lets the compiler work out its type.`;
    } else {
      const v = valuePhrase(value, ctx);
      quick = say`Creates ${phrase} ${noun} called ${ref(name, "identifier")}, starting ${v.code !== undefined ? "at" : "with"} ${v}.`;
    }
    const details = [];
    if (eq && value.length === 1 && value[0].type !== "identifier") {
      details.push(say`Three levels of description: ${code(value[0].text, "literal", value[0].index)} is a ${term("literal")}; here it is also the whole ${term("initializer")}; the entire statement is a ${term("declaration with initialization")}.`);
    }
    if (TYPE_INFO[typeKey] && typeKey !== "var") details.push(say`${code(typeKey, "type")} is a C# keyword: ${TYPE_INFO[typeKey][1]}.`);
    if (eq) details.push(say`Later, ${code(`${name.text} = …;`, "identifier")} without the type is an ${term("assignment")} to this same variable.`);
    else details.push(say`C# won't let you read ${ref(name, "identifier")} until it has definitely been assigned a value.`);
    if (shape && !shape.conversion) details.push(say`${code("Console.ReadLine()", "identifier")} returns text (a ${code("string", "type")}); use ${code("int.Parse(...)", "identifier")} to turn it into a number.`);
    return {
      state: "recognized",
      parts,
      quick,
      whole: eq ? say`The whole statement is a ${term("variable declaration with initialization")}.` : say`The whole statement is a ${term("variable declaration")}.`,
      details,
    };
  },
  theory: [
    say`In C# every variable has a type, fixed when it is declared. ${code("var", "type")} still has a fixed type; the compiler infers it.`,
    say`Identifiers use letters, digits and _, must not start with a digit, and are case-sensitive. By convention local variables use camelCase (${code("playerScore", "identifier")}).`,
  ],
  example: { code: "int age = 45;\nage = 46;", note: "Line 1 declares and initializes age; line 2 assigns a new value." },
  commonMistakes: [
    { mistake: say`${code('int age = "45";', "type")}`, hint: say`Quotes make a string. Write ${code("int age = 45;", "type")}.` },
    { mistake: say`Reading a variable before assigning it.`, hint: say`C# reports “use of unassigned local variable”.` },
  ],
  lessonRefs: ["variables", "parts-of-code"],
  verification: [
    { source: "int age = 45;", expect: { state: "recognized", quick: "Creates a whole-number variable called age, starting at 45.", roles: { int: "type", age: "identifier", "=": "operator", 45: "literal", ";": "delimiter" }, labels: { int: "Type", age: "Identifier", "=": "Initializer", 45: "Literal", ";": "Terminator" } } },
    { source: "string name = Console.ReadLine();", expect: { state: "recognized", quick: "Waits for the user to type a line and stores the text in name." } },
    { source: "int age = int.Parse(Console.ReadLine());", expect: { state: "recognized", quick: "Waits for the user to type a line, converts it to a whole number and stores it in age." } },
    { source: "var x;", expect: { state: "malformed" } },
    { source: "int age = 45", expect: { state: "incomplete" } },
    { source: "int a = 1;\nint a = 2;", item: 1, expect: { state: "malformed" } },
  ],
};

const assignment = {
  id: "csharp.assignment",
  conceptId: "variables.assignment",
  title: "Assignment",
  kinds: ["statement"],
  coverage: { supported: ["age = 46;", "total += 5;", "nums[0] = 1;"], limitations: [] },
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
    const decl = ctx.lookup(name.text, name.start);
    const parts = [
      part(name, { role: "identifier", label: "Identifier", term: decl ? `Names the existing ${decl.kind === "parameter" ? "parameter" : "variable"} ${name.text} (declared on line ${decl.line})` : `Names ${name.text}` }),
      ...exprParts(extra, ctx),
      part(op, { role: "operator", label: OPERATORS[op.text][0], term: op.text === "=" ? "Assignment operator: replaces the current value with the value on the right" : OPERATORS[op.text][1] }),
      ...exprParts(value, ctx),
      semi && terminatorPart(semi, "assignment statement"),
    ];
    if (!value.length) return { state: "incomplete", parts, quick: say`Write the new value after ${code(op.text, "operator")}.`, whole: say`An unfinished assignment.`, details: [] };
    if (!semi) return { state: "incomplete", parts, quick: say`Almost done: end this assignment with ${code(";", "delimiter")}.`, whole: say`C# needs a semicolon here.`, details: [], missing: "terminator" };
    const target = extra.length ? refTokens([name, ...extra], "identifier", ctx.source) : ref(name, "identifier");
    const v = valuePhrase(value, ctx);
    const quick = op.text === "=" ? say`Changes ${target} to ${v}.` : op.text === "+=" ? say`Adds ${v} to ${target}.` : op.text === "-=" ? say`Subtracts ${v} from ${target}.` : say`Updates ${target} using ${code(op.text, "operator")} with ${v}.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`The whole statement is an ${term("assignment")}.`,
      details: [decl ? say`${ref(name, "identifier")} was declared on line ${decl.line}; this replaces its value.` : say`ISeeCode can't see a declaration of ${ref(name, "identifier")}. In C# it must be declared (for example ${code(`int ${name.text};`, "type")}) first.`],
    };
  },
  theory: [say`${code("=", "operator")} assigns; ${code("==", "operator")} compares.`],
  example: { code: "int score = 0;\nscore = 10;\nscore += 5;", note: "score ends as 15." },
  commonMistakes: [{ mistake: say`Repeating the type when changing a value.`, hint: say`${code("int score = 10;", "type")} again would declare a second variable.` }],
  lessonRefs: ["assignment", "variables"],
  verification: [{ source: "int age = 45;\nage = 46;", item: 1, expect: { state: "recognized", quick: "Changes age to 46.", labels: { "=": "Assignment" } } }],
};

const increment = {
  id: "csharp.increment",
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
    return {
      state: semi ? "recognized" : "incomplete",
      parts: [part(name, { role: "identifier", label: "Identifier", term: `Names the variable ${name.text}` }), part(op, { role: "operator", label: OPERATORS[op.text][0], term: OPERATORS[op.text][1] }), semi && terminatorPart(semi, "statement")],
      quick: semi ? say`${op.text === "++" ? "Adds 1 to" : "Subtracts 1 from"} ${ref(name, "identifier")}.` : say`End this statement with ${code(";", "delimiter")}.`,
      whole: say`Shorthand for ${code(`${name.text} = ${name.text} ${op.text[0]} 1;`, "identifier")}.`,
      details: [],
    };
  },
  theory: [say`${code("i++", "identifier")} adds one to i.`],
  example: { code: "int lives = 3;\nlives--;", note: "lives becomes 2." },
  commonMistakes: [],
  lessonRefs: ["assignment"],
  verification: [{ source: "int i = 0;\ni++;", item: 1, expect: { state: "recognized", quick: "Adds 1 to i." } }],
};

function argPhrases(groups, ctx) {
  return groups.map((g) => {
    if (g.length === 1 && g[0].type === "string") return g[0].text.startsWith("$") ? say`the interpolated text ${ref(g[0], "literal")}` : ref(g[0], "literal");
    if (g.length === 1 && (g[0].type === "number" || g[0].type === "char")) return ref(g[0], "literal");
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
  coverage: { supported: ["Console.WriteLine(\"Hi\");", "Console.Write(age);", "Console.WriteLine($\"Age: {age}\");", "Console.WriteLine(\"Age: \" + age);"], limitations: ["Composite formatting with {0} placeholders is explained briefly."] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const cls = c.accept("Console");
    if (!cls) return null;
    const dot = c.accept(".");
    const method = c.acceptType("identifier");
    const parts = [part(cls, { role: "type", label: "Class", term: "Console: the System class for text input and output" }), dot && part(dot, { role: "operator", label: "Member access", term: OPERATORS["."][1] })];
    if (!method) return { state: "incomplete", parts, quick: say`Continue with ${code("Console.WriteLine(…);", "identifier")} to print a line.`, whole: say`An unfinished Console call.`, details: [] };
    if (!["WriteLine", "Write"].includes(method.text)) return null;
    parts.push(part(method, { role: "identifier", label: "Method", term: method.text === "WriteLine" ? "WriteLine: writes the value and then a new line" : "Write: writes the value without a new line" }));
    const open = c.accept("(");
    const inner = open ? c.until([")"]) : [];
    const close = open ? c.accept(")") : null;
    if (!c.atEnd()) return null;
    if (open) parts.push(part([open, close].filter(Boolean), { role: "delimiter", label: "Arguments", term: "Parentheses holding what to write" }));
    parts.push(...exprParts(inner, ctx));
    if (semi) parts.push(terminatorPart(semi, "statement"));
    if (!close || item.problems.some((p) => p.kind === "unclosed" || p.kind === "unterminatedString")) return { state: "incomplete", parts, quick: say`Still being written: close the parentheses with ${code(")", "delimiter")}.`, whole: say`An unfinished call.`, details: [] };
    if (!semi) return { state: "incomplete", parts, quick: say`Almost done: end this statement with ${code(";", "delimiter")}.`, whole: say`C# needs a semicolon here.`, details: [], missing: "terminator" };
    const groups = splitTopLevel(inner);
    const phrases = argPhrases(groups, ctx);
    const newline = method.text === "WriteLine";
    let quick;
    if (!phrases.length) quick = newline ? say`Writes an empty line.` : say`Writes nothing.`;
    else if (groups.length === 1) quick = say`Writes ${phrases[0]}${newline ? ", then moves to a new line" : " without moving to a new line"}.`;
    else quick = say`Writes text built from ${groups.length} values${newline ? ", then moves to a new line" : ""}.`;
    return {
      state: "recognized",
      parts,
      quick,
      whole: say`A ${term("method call")}: ${code(method.text, "identifier")} is a method of the ${code("Console", "type")} class.`,
      details: [
        groups.length > 1 ? say`With several arguments, the first is a format string and ${code("{0}", "literal")}, ${code("{1}", "literal")}… are replaced by the other values.` : say`${code(method.text, "identifier")} converts the value to text.`,
        say`ISeeCode explains this line without running it, so it doesn't show the printed text.`,
      ],
    };
  },
  theory: [say`${code("Console.WriteLine", "identifier")} writes text and ends the line; ${code("Console.Write", "identifier")} stays on the same line.`],
  example: { code: "int age = 45;\nConsole.WriteLine($\"Age: {age}\");", note: "When run, prints Age: 45 (documented expectation)." },
  commonMistakes: [{ mistake: say`Lower-case ${code("console.writeline", "identifier")}.`, hint: say`C# is case-sensitive: ${code("Console.WriteLine", "identifier")}.` }],
  lessonRefs: ["parts-of-code"],
  verification: [
    { source: "Console.WriteLine(\"Hello\");", expect: { state: "recognized", quick: "Writes \"Hello\", then moves to a new line.", labels: { Console: "Class", WriteLine: "Method" } } },
    { source: "Console.WriteLine(\"Hi\")", expect: { state: "incomplete" } },
  ],
};

function conditional({ id, title, keywordTexts, needsCondition, quick, whole, theory, example, mistakes, verification, lessonRefs, conceptId }) {
  return {
    id,
    conceptId,
    title,
    kinds: ["header", "statement"],
    coverage: { supported: [`${keywordTexts.join(" ")}${needsCondition ? " (condition)" : ""} {`], limitations: ["Bodies without braces are only briefly explained."] },
    match(item, ctx) {
      const h = parseKeywordHeader(ctx.sig(item), keywordTexts);
      if (!h) return null;
      if (!needsCondition && (h.open || ctx.sig(item)[1]?.text === "if")) return null;
      const parts = h.keywords.map((k) => part(k, { role: "keyword", label: "Keyword", term: `Keyword ${k.text}` }));
      if (h.open) parts.push(part([h.open, h.close].filter(Boolean), { role: "delimiter", label: "Condition", term: "Parentheses around the condition" }));
      parts.push(...exprParts(h.inner, ctx));
      if (h.brace) parts.push(part(h.brace, { role: "delimiter", label: "Block starts", term: "Opening brace: the block starts here" }));
      if (needsCondition && (!h.open || !h.inner.length || !h.close)) {
        return { state: "incomplete", parts, quick: say`Write the condition in parentheses after ${code(keywordTexts.join(" "), "keyword")}, for example ${code(`${keywordTexts.join(" ")} (age >= 18)`, "keyword")}.`, whole: say`An unfinished ${title}.`, details: [] };
      }
      if (item.kind !== "header") {
        if (!h.rest.length) return { state: "incomplete", parts, quick: say`Add ${code("{", "delimiter")} to start the block.`, whole: say`An unfinished ${title}.`, details: [] };
        return { state: "recognized", parts, quick: say`${quick(h, ctx)} (Its body is a single statement without braces.)`, whole: whole(), details: [], coverageNote: true };
      }
      const closeItem = closeItemOf(item, ctx);
      return {
        state: "recognized",
        parts,
        quick: quick(h, ctx),
        whole: whole(),
        details: [closeItem ? say`Its block runs to the matching ${code("}", "delimiter")} on line ${closeItem.startLine}.` : say`The matching ${code("}", "delimiter")} has not been written yet.`],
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
];

const ifStatement = conditional({
  id: "csharp.if", title: "if statement", conceptId: "conditions", keywordTexts: ["if"], needsCondition: true,
  quick: (h, ctx) => say`Checks whether ${condSummary(h.inner, ctx)} is true. If it is, the block below runs.`,
  whole: () => say`An ${term("if statement")}. In C# the condition must be a ${code("bool", "type")}.`,
  theory: [say`C# requires a true/false (${code("bool", "type")}) condition; a number is not accepted as a condition.`],
  example: { code: "if (age >= 18) {\n    Console.WriteLine(\"Adult\");\n}", note: "The line runs only when age is 18 or more." },
  mistakes: csConditionMistakes, lessonRefs: ["conditions"],
  verification: [{ source: "int age = 20;\nif (age >= 18) {\n}", item: 1, expect: { state: "recognized", quick: "Checks whether age >= 18 is true. If it is, the block below runs." } }],
});

const elseIfStatement = conditional({
  id: "csharp.else-if", title: "else if", conceptId: "conditions", keywordTexts: ["else", "if"], needsCondition: true,
  quick: (h, ctx) => say`If the earlier conditions were false, checks ${condSummary(h.inner, ctx)}; when it is true, the block below runs.`,
  whole: () => say`An ${term("else if")} branch.`,
  theory: [say`Only the first branch whose condition is true runs.`],
  example: { code: "if (x > 10) {\n} else if (x > 0) {\n}", note: "The second block runs only for 1 to 10." },
  mistakes: csConditionMistakes, lessonRefs: ["conditions"],
  verification: [{ source: "if (x > 1) {\n} else if (x > 0) {\n}", item: 2, expect: { state: "recognized" } }],
});

const elseStatement = conditional({
  id: "csharp.else", title: "else", conceptId: "conditions", keywordTexts: ["else"], needsCondition: false,
  quick: () => say`Runs the block below when the condition of the ${code("if", "keyword")} before it was false.`,
  whole: () => say`An ${term("else")} branch.`,
  theory: [say`${code("else", "keyword")} has no condition of its own.`],
  example: { code: "if (ok) {\n} else {\n}", note: "Exactly one block runs." },
  mistakes: [], lessonRefs: ["conditions"],
  verification: [{ source: "if (x) {\n} else {\n}", item: 2, expect: { state: "recognized", quick: "Runs the block below when the condition of the if before it was false." } }],
});

const whileLoop = conditional({
  id: "csharp.while", title: "while loop", conceptId: "loops", keywordTexts: ["while"], needsCondition: true,
  quick: (h, ctx) => say`Repeats the block below while ${condSummary(h.inner, ctx)} stays true.`,
  whole: () => say`A ${term("while loop")}.`,
  theory: [say`The condition is checked before each repetition.`],
  example: { code: "int i = 0;\nwhile (i < 3) {\n    i++;\n}", note: "The body runs three times." },
  mistakes: [{ mistake: say`Never changing the condition's variable.`, hint: say`The loop would never end.` }], lessonRefs: ["loops"],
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
    if (isForeach) {
      const inAt = h.inner.findIndex((t) => t.text === "in");
      const ic = new Cursor(inAt > 0 ? h.inner.slice(0, inAt) : h.inner);
      const type = parseType(ic);
      const name = ic.acceptType("identifier");
      const collection = inAt > 0 ? h.inner.slice(inAt + 1) : [];
      if (type) parts.push(...typeParts(type));
      if (name) {
        parts.push(part(name, { role: "identifier", label: "Loop variable", term: "Holds the current item on each repetition" }));
        ctx.declare({ name: name.text, kind: "variable", line: item.startLine, offset: name.start, scopeEnd: closeItem ? closeItem.end : null, parent: item.id, fn: enclosingFunction(item, ctx)?.name ?? null });
      }
      if (inAt > 0) parts.push(part(h.inner[inAt], { role: "keyword", label: "in", term: "in: separates the loop variable from the collection" }));
      parts.push(...exprParts(collection, ctx));
      if (!name || !collection.length || !h.close || !h.brace) return { state: "incomplete", parts, quick: say`A foreach loop reads ${code("foreach (type item in collection) {", "keyword")}.`, whole: say`An unfinished foreach loop.`, details: [] };
      return {
        state: "recognized",
        parts,
        quick: say`Repeats the block below once for each item in ${refTokens(collection, "identifier", ctx.source)}, storing it in ${ref(name, "identifier")}.`,
        whole: say`A ${term("foreach loop")}.`,
        details: [say`The loop variable is read-only inside the loop; assigning to it is a compile error.`],
        block: { title: "foreach loop" },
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
      parts.push(part(counter, { role: "identifier", label: "Loop counter", term: "Identifier naming the loop variable" }));
      ctx.declare({ name: counter.text, kind: "variable", line: item.startLine, offset: counter.start, scopeEnd: closeItem ? closeItem.end : null, parent: item.id, fn: enclosingFunction(item, ctx)?.name ?? null });
    }
    const eq = ic.accept("=");
    if (eq) parts.push(part(eq, { role: "operator", label: "Initializer", term: "Gives the loop counter its starting value" }));
    const startValue = ic.rest();
    parts.push(...exprParts(startValue, ctx), ...exprParts(cond, ctx), ...exprParts(update, ctx));
    if (!h.close || semis.length < 2 || !h.brace) return { state: "incomplete", parts, quick: semis.length < 2 ? say`A for loop header has three parts separated by ${code(";", "delimiter")}: start; condition; update.` : say`Close the header with ${code(")", "delimiter")} and start the body with ${code("{", "delimiter")}.`, whole: say`An unfinished for loop.`, details: [] };
    return {
      state: "recognized",
      parts,
      quick: counter && startValue.length
        ? say`Repeats the block below, starting ${ref(counter, "identifier")} at ${refTokens(startValue, "literal", ctx.source)}, while ${condSummary(cond, ctx)} is true, running ${refTokens(update, null, ctx.source)} after each repetition.`
        : say`Repeats the block below while ${cond.length ? condSummary(cond, ctx) : "the condition"} is true.`,
      whole: say`A ${term("for loop")}: initialization; condition; update — then the body.`,
      details: [say`The two semicolons inside the parentheses separate the three parts; they do not end statements.`],
      block: { title: "for loop" },
    };
  },
  theory: [say`Use ${code("for", "keyword")} to count and ${code("foreach", "keyword")} to visit every item of an array or list.`],
  example: { code: "int[] nums = { 1, 2, 3 };\nforeach (int n in nums) {\n    Console.WriteLine(n);\n}", note: "Prints 1, 2 and 3 (documented expectation)." },
  commonMistakes: [],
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
  coverage: { supported: ["return;", "return a + b;"], limitations: [] },
  match(item, ctx) {
    const { body, semi } = splitSemicolon(ctx.sig(item));
    const c = new Cursor(body);
    const ret = c.accept("return");
    if (!ret) return null;
    const value = c.rest();
    const fn = enclosingFunction(item, ctx);
    const parts = [part(ret, { role: "keyword", label: "Keyword", term: "Keyword return: ends the method and hands back a value" }), ...exprParts(value, ctx), semi && terminatorPart(semi, "return statement")];
    if (!semi) return { state: "incomplete", parts, quick: say`End the return statement with ${code(";", "delimiter")}.`, whole: say`An unfinished return statement.`, details: [] };
    const short = value.length ? shorten(textOf(value, ctx.source)) : null;
    return {
      state: "recognized",
      parts,
      quick: value.length
        ? say`Ends ${fn ? say`the method ${code(fn.name, "identifier")}` : "the method"} and gives back ${short ? code(short, value.length === 1 && value[0].type !== "identifier" ? "literal" : null, value[0].index) : "the value of the expression"} to the caller.`
        : say`Ends the method here without returning a value.`,
      whole: say`A ${term("return statement")}.`,
      details: fn && fn.returnType === "void" && value.length ? [say`${code(fn.name, "identifier")} is declared ${code("void", "type")}, so returning a value is a compile error.`] : [],
    };
  },
  theory: [say`A non-void method must return a value of its return type on every path.`],
  example: { code: "static int Square(int n) {\n    return n * n;\n}", note: "Square(4) evaluates to 16." },
  commonMistakes: [],
  lessonRefs: ["functions"],
  verification: [{ source: "static int F(int a) {\n    return a + 1;\n}", item: 1, expect: { state: "recognized", quick: "Ends the method F and gives back a + 1 to the caller." } }],
};

const callStatement = {
  id: "csharp.call",
  conceptId: "functions.call",
  title: "Method call",
  kinds: ["statement"],
  coverage: { supported: ["Greet();", "Greet(\"Sam\");", "Console.ReadKey();"], limitations: [] },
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
    const args = c.until([")"]);
    const close = c.accept(")");
    if (!c.atEnd()) return null;
    const callee = nameTokens[nameTokens.length - 1];
    const isMember = nameTokens.length > 1;
    const fn = !isMember ? ctx.lookupFunction(callee.text) : null;
    const groups = splitTopLevel(args);
    const parts = [...exprParts(nameTokens, ctx), part([open, close].filter(Boolean), { role: "delimiter", label: "Arguments", term: "Parentheses holding the arguments" }), ...exprParts(args, ctx), semi && terminatorPart(semi, "call statement")];
    if (!close) return { state: "incomplete", parts, quick: say`Close the argument list with ${code(")", "delimiter")}.`, whole: say`An unfinished call.`, details: [] };
    if (!semi) return { state: "incomplete", parts, quick: say`End the call with ${code(";", "delimiter")}.`, whole: say`C# needs a semicolon here.`, details: [], missing: "terminator" };
    const target = isMember ? refTokens(nameTokens, "identifier", ctx.source) : ref(callee, "identifier");
    return {
      state: "recognized",
      parts,
      quick: groups.length ? say`Calls ${target}, passing ${list(argPhrases(groups, ctx))}.` : say`Calls ${target}.`,
      whole: say`A ${term("method call")} used as a statement.`,
      details: [fn ? say`${ref(callee, "identifier")} is declared on line ${fn.line}.` : isMember ? say`The part before the dot names the class or object the method belongs to.` : say`ISeeCode can't see a declaration of ${ref(callee, "identifier")} in this code.`],
    };
  },
  theory: [say`A call runs a method with the given ${term("arguments")}.`],
  example: { code: "static void Greet(string name) {\n    Console.WriteLine(\"Hi \" + name);\n}\n\nGreet(\"Sam\");", note: "\"Sam\" is the argument." },
  commonMistakes: [],
  lessonRefs: ["functions"],
  verification: [{ source: "static void Greet() {\n}\nGreet();", item: 2, expect: { state: "recognized", quick: "Calls Greet." } }],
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
      quick: say`Closes the body of ${what} that starts on line ${header.startLine}.`,
      whole: say`A closing brace ends a ${term("block")}.`,
      details: [],
    };
  },
  theory: [say`Every ${code("{", "delimiter")} needs a matching ${code("}", "delimiter")}.`],
  example: { code: "if (ok) {\n    Go();\n}", note: "The } closes the if block." },
  commonMistakes: [],
  lessonRefs: ["code-structure"],
  verification: [{ source: "class Program {\n}", item: 1, expect: { state: "recognized", quick: "Closes the body of the class Program that starts on line 1." } }],
};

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
    consoleOutput,
    methodDeclaration,
    declaration,
    increment,
    assignment,
    callStatement,
    blockClose,
  ],
  foreignHint(item, ctx) {
    const text = ctx.text(item);
    const sign = FOREIGN_SIGNS.find((s) => s.pattern.test(text));
    if (!sign) return null;
    return say`This doesn't look like C# (it resembles ${sign.hint}). ISeeCode explains code only in the language you select, so it can't explain this line as C#.`;
  },
};
