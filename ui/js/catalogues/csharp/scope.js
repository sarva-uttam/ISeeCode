// C# name resolution for teaching (a deliberate subset; see
// docs/product/CSHARP-COVERAGE.md). Rules follow the C# language
// specification, "Basic concepts: scopes and declarations":
//
// - The scope of a local variable or local constant is the whole block it is
//   declared in, and it is a compile-time error to refer to it in a textual
//   position before its declarator. A for header's variable belongs to the
//   for statement; a foreach variable to the foreach statement; a parameter
//   to its method.
// - A nested block can't declare a local with the same name as a local or
//   parameter of an enclosing block of the same method. Two blocks side by
//   side may reuse a name.
// - Class members (fields, methods) can be used anywhere in the class,
//   whatever their order.
// - Local functions (methods declared inside a method) start their own
//   declaration space; names used across that boundary are not checked.
//
// Not modelled: definite assignment (except reading a variable in its own
// starting value), lambdas, pattern variables, out variables, switch
// sections, catch variables, properties, inheritance, partial classes and
// using static imports.

import { Cursor, splitTopLevel } from "../shared/match.js";

const cache = new WeakMap();

export const MODIFIERS = new Set(["public", "private", "protected", "internal", "static", "readonly", "const", "abstract", "sealed", "override", "virtual", "async", "extern", "unsafe", "new"]);
export const INTEGRAL = new Set(["int", "long", "short", "byte", "sbyte", "uint", "ulong", "ushort"]);
export const FLOATING = new Set(["double", "float", "decimal"]);
const PARAM_MODIFIERS = new Set(["params", "ref", "out", "in", "this"]);

// Known library types used in beginner code, by name.
export const KNOWN_TYPES = {
  Console: "Console: a class (a type) in the System namespace, for reading and writing text in a console window",
  Math: "Math: a class (a type) in the System namespace with mathematical methods such as Math.Max",
  Convert: "Convert: a class (a type) in the System namespace with methods that convert between types",
  String: "String: the System.String class, the type behind the string keyword",
};

// Parse a type at the cursor: a type keyword (not void), Name followed by a
// name, or Name<...>; then optional [] and ?. Returns null (cursor
// unchanged) when there is no type here.
export function parseType(c, typeKeywords) {
  const start = c.pos;
  const tokens = [];
  if (c.isType("keyword") && typeKeywords.has(c.peek().text) && c.peek().text !== "void") {
    tokens.push(c.next());
  } else if (c.isType("identifier") && (c.isType("identifier", 1) || (c.is("[", 1) && c.is("]", 2)) || (c.is("?", 1) && c.isType("identifier", 2)))) {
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
  return { tokens, text: tokens.map((t) => t.text).join(""), isArray: tokens.some((t) => t.text === "["), key: tokens[0].text };
}

// The type the compiler infers for var from a simple starting value.
export function inferredType(value) {
  if (value.length === 1) {
    const [t] = value;
    if (t.type === "number") return literalNumberType(t);
    if (t.type === "string") return "string";
    if (t.type === "char") return "char";
    if (t.text === "true" || t.text === "false") return "bool";
  }
  const text = value.map((t) => t.text).join("");
  if (text === "Console.ReadLine()") return "string";
  const parse = /^(int|double|decimal|long|bool)\.Parse\(.*\)$/.exec(text);
  if (parse) return parse[1];
  return null;
}

export function literalNumberType(token) {
  const text = token.text.replace(/_/g, "");
  if (/^0[xXbB]/.test(text)) return /[lL]$/.test(text) ? "long" : "int";
  if (/[mM]$/.test(text)) return "decimal";
  if (/[fF]$/.test(text)) return "float";
  if (/[dD]$/.test(text) || /[.eE]/.test(text)) return "double";
  if (/[uU][lL]?$|[lL][uU]$/.test(text)) return /[lL]/.test(text) ? "ulong" : "uint";
  if (/[lL]$/.test(text)) return "long";
  return "int";
}

function matchingClose(sig, openAt) {
  for (let i = openAt, d = 0; i < sig.length; i += 1) {
    if (sig[i].type !== "punctuation") continue;
    if ("([{".includes(sig[i].text)) d += 1;
    else if (")]}".includes(sig[i].text) && --d === 0) return i;
  }
  return -1;
}

// A loop written without braces, with its body on the next line: that body
// statement (and anything inside it) can use the loop's own variable.
function bracelessLoopOwners(items, sigOf, words) {
  const owners = new Map();
  for (const it of items) {
    if (it.kind !== "statement" || it.terminated || !it.implicitEnd || !words.includes(sigOf(it)[0]?.text)) continue;
    let next = it.id + 1;
    while (next < items.length && items[next].kind === "comment") next += 1;
    if (next < items.length && items[next].startLine > it.endLine && items[next].parent === it.parent) owners.set(next, it.id);
  }
  return owners;
}

function withLoopOwners(m, chain) {
  return chain.flatMap((scope) => (m.loopOwners.has(scope) ? [scope, m.loopOwners.get(scope)] : [scope]));
}

function build(ctx) {
  const { items } = ctx;
  const typeKeywords = ctx.lexicon.typeKeywords;
  const sigOf = (it) => ctx.sig(it);
  const ancestors = (it) => {
    const out = [];
    for (let p = it.parent; p !== null && p !== undefined; p = items[p].parent) out.push(p);
    return out;
  };

  const classes = new Map(); // item id -> { name, item, line, hasBase, partial }
  const methods = []; // { name, item, line, classItem, isLocal, params, simple, returnType }
  const methodByItem = new Map();
  const decls = [];
  let usingStatic = false;

  // Classes first: methods and fields need to know their class.
  for (const it of items) {
    const sig = sigOf(it);
    if (!sig.length) continue;
    if (sig[0].text === "using" && sig[1]?.text === "static") usingStatic = true;
    let i = 0;
    let partial = false;
    while (i < sig.length && ((sig[i].type === "keyword" && MODIFIERS.has(sig[i].text)) || sig[i].text === "partial")) {
      if (sig[i].text === "partial") partial = true;
      i += 1;
    }
    if (it.kind === "header" && ["class", "struct", "record"].includes(sig[i]?.text) && sig[i + 1]?.type === "identifier") {
      classes.set(it.id, { name: sig[i + 1].text, item: it.id, line: it.startLine, hasBase: sig.some((t) => t.text === ":"), partial });
    }
  }
  const classOf = (it) => ancestors(it).find((id) => classes.has(id)) ?? null;

  // Methods: [modifiers] (type | void) Name ( params ) {
  for (const it of items) {
    if (it.kind !== "header") continue;
    const sig = sigOf(it);
    const c = new Cursor(sig);
    while (c.isType("keyword") && MODIFIERS.has(c.peek().text)) c.next();
    const rt = c.is("void") ? { text: "void", key: "void", tokens: [c.next()] } : parseType(c, typeKeywords);
    if (!rt) continue;
    const name = c.acceptType("identifier");
    if (!name || !c.is("(")) continue;
    const openAt = c.pos;
    const closeAt = matchingClose(sig, openAt);
    if (closeAt < 0 || sig[closeAt + 1]?.text !== "{" || closeAt + 2 !== sig.length) continue;
    const params = [];
    let simple = true;
    for (const group of splitTopLevel(sig.slice(openAt + 1, closeAt))) {
      const pc = new Cursor(group);
      let modifier = null;
      while (pc.peek() && PARAM_MODIFIERS.has(pc.peek().text)) modifier = pc.next().text;
      const type = parseType(pc, typeKeywords);
      const pName = pc.acceptType("identifier");
      if (!type || !pName) { simple = false; continue; }
      const eq = pc.accept("=");
      if (modifier === "params" || modifier === "this") simple = false;
      params.push({ name: pName.text, type: type.text, typeKey: type.key, token: pName, hasDefault: Boolean(eq), defaultTokens: eq ? pc.rest() : [], modifier });
    }
    const parentIsMethod = ancestors(it).some((id) => methodByItem.has(id));
    const m = { name: name.text, item: it.id, line: it.startLine, classItem: classOf(it), isLocal: parentIsMethod, params, simple, returnType: rt.text, nameToken: name };
    methods.push(m);
    methodByItem.set(it.id, m);
    for (const p of params) decls.push({ name: p.name, kind: "parameter", type: p.type, typeKey: p.typeKey, scope: it.id, method: it.id, offset: p.token.start, token: p.token, line: it.startLine, item: it.id, modifier: p.modifier });
  }

  const nearestMethod = (it) => ancestors(it).find((id) => methodByItem.has(id)) ?? null;

  // Locals, constants, fields, for and foreach variables.
  for (const it of items) {
    const sig = sigOf(it);
    if (!sig.length) continue;
    if ((it.kind === "header" || it.kind === "statement") && (sig[0].text === "for" || sig[0].text === "foreach") && sig[1]?.text === "(") {
      const c = new Cursor(sig.slice(2));
      const type = parseType(c, typeKeywords);
      const name = type ? c.acceptType("identifier") : null;
      if (name && (sig[0].text === "foreach" ? c.is("in") : c.is("=") || c.is(";"))) {
        const init = sig[0].text === "for" && c.is("=") ? sig.slice(2 + c.pos + 1, sig.findIndex((t) => t.text === ";")) : [];
        const typeKey = type.key === "var" ? (sig[0].text === "for" ? inferredType(init) : null) : type.key;
        decls.push({ name: name.text, kind: sig[0].text, type: type.text, typeKey, scope: it.id, method: nearestMethod(it), offset: name.start, token: name, line: it.startLine, item: it.id });
      }
      continue;
    }
    if (it.kind !== "statement") continue;
    const c = new Cursor(sig);
    const modifiers = [];
    while (c.isType("keyword") && MODIFIERS.has(c.peek().text)) modifiers.push(c.next().text);
    const type = parseType(c, typeKeywords);
    if (!type) continue;
    const first = c.acceptType("identifier");
    if (!first || c.is("(")) continue;
    const method = nearestMethod(it);
    const atClass = method === null && it.parent !== null && it.parent !== undefined && classes.has(it.parent);
    const isConst = modifiers.includes("const");
    const kind = atClass ? "field" : isConst ? "const" : "local";
    // Declarators: name [= value] {, name [= value]}
    const names = [{ token: first, value: [] }];
    let depth = 0;
    let current = names[0];
    let inValue = false;
    for (let i = c.pos; i < sig.length; i += 1) {
      const t = sig[i];
      if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
      else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
      if (depth === 0 && t.text === ";" && t.type === "punctuation") break;
      if (depth === 0 && t.text === "," && sig[i + 1]?.type === "identifier") {
        current = { token: sig[i + 1], value: [] };
        names.push(current);
        inValue = false;
        i += 1;
        continue;
      }
      if (depth === 0 && t.text === "=" && !inValue) { inValue = true; continue; }
      if (inValue) current.value.push(t);
    }
    for (const n of names) {
      const typeKey = type.key === "var" ? inferredType(n.value) : type.isArray ? `${type.key}[]` : type.key;
      decls.push({ name: n.token.text, kind, type: type.text, typeKey, isArray: type.isArray, scope: atClass ? it.parent : (it.parent ?? "top"), method, offset: n.token.start, token: n.token, line: it.startLine, item: it.id, modifiers, value: n.value, isVar: type.key === "var" });
    }
  }

  const loopOwners = bracelessLoopOwners(items, sigOf, ["for", "foreach"]);
  return { items, decls, methods, methodByItem, classes, ancestors, usingStatic, classOf, nearestMethod, loopOwners };
}

export function scopeModel(ctx) {
  let model = cache.get(ctx.items);
  if (!model) {
    model = build(ctx);
    cache.set(ctx.items, model);
  }
  return model;
}

// The deepest item containing an offset.
export function itemAt(ctx, offset) {
  let found = null;
  for (const it of ctx.items) if (it.start <= offset && offset <= it.end && (!found || it.depth >= found.depth)) found = it;
  return found;
}

// Scopes searched for a use inside `item`, innermost first. A method
// header's parameters and a for/foreach header's variable belong to the
// header; an if or while condition belongs to the enclosing block.
function chainFor(m, item) {
  const own = m.methodByItem.has(item.id) || m.decls.some((d) => d.scope === item.id && (d.kind === "for" || d.kind === "foreach"));
  const owner = m.loopOwners.get(item.id);
  return [...new Set(withLoopOwners(m, [...(own ? [item.id] : []), ...(owner !== undefined ? [owner] : []), ...m.ancestors(item), "top"]))];
}

// Resolve a name used at `offset`.
// status: parameter | local | const | for | foreach | field | before | crossed | unknown
export function resolveName(ctx, name, offset) {
  const m = scopeModel(ctx);
  const item = itemAt(ctx, offset);
  if (!item) return { status: "unknown" };
  let crossedLocalFunction = false;
  for (const scope of chainFor(m, item)) {
    const found = m.decls.filter((d) => d.scope === scope && d.name === name).sort((a, b) => a.offset - b.offset);
    if (found.length) {
      const decl = found[0];
      if (decl.kind === "field") return { status: "field", decl, cls: m.classes.get(decl.scope) };
      if (crossedLocalFunction) return { status: "crossed", decl };
      if (decl.offset > offset) return { status: "before", decl };
      const method = decl.method !== null ? m.methodByItem.get(decl.method) : null;
      return { status: decl.kind, decl, method };
    }
    const mh = scope !== "top" ? m.methodByItem.get(scope) : null;
    if (mh && mh.isLocal) crossedLocalFunction = true;
  }
  return { status: "unknown" };
}

// Other locals/parameters of the same method whose scopes nest with this
// one's (the same block, an enclosing one, or an inner one).
export function conflictsOf(ctx, decl) {
  const m = scopeModel(ctx);
  if (decl.kind === "field" || decl.method === null) {
    if (decl.kind === "field") return m.decls.filter((d) => d !== decl && d.kind === "field" && d.scope === decl.scope && d.name === decl.name);
    // Top-level statements: locals of the top level.
    return m.decls.filter((d) => d !== decl && d.kind !== "field" && d.method === null && d.name === decl.name && nests(m, d.scope, decl.scope));
  }
  return m.decls.filter((d) => d !== decl && d.kind !== "field" && d.method === decl.method && d.name === decl.name && nests(m, d.scope, decl.scope));
}

function within(m, inner, outer) {
  if (inner === outer || outer === "top") return true;
  if (inner === "top") return false;
  return m.ancestors(m.items[inner]).includes(outer);
}
function nests(m, a, b) {
  return within(m, a, b) || within(m, b, a);
}
export function scopeEncloses(ctx, outer, inner) {
  return within(scopeModel(ctx), inner, outer) && outer !== inner;
}

// Methods a call can refer to. `qualifier` is the class name before a dot
// (or null). certain: the candidates are all the methods the call could
// mean, so a count that fits none of them is an error.
export function methodCandidates(ctx, name, offset, qualifier = null) {
  const m = scopeModel(ctx);
  const item = itemAt(ctx, offset);
  let cls = null;
  if (qualifier) {
    const matches = [...m.classes.values()].filter((c) => c.name === qualifier);
    if (matches.length !== 1) return { candidates: [], certain: false, known: false };
    cls = matches[0].item;
  } else {
    cls = item ? m.classOf(item) : null;
  }
  const localNamed = m.methods.filter((x) => x.name === name && x.isLocal);
  const candidates = m.methods.filter((x) => x.name === name && !x.isLocal && x.classItem === cls);
  // A local function of the same name, or a call inside a local function,
  // could change which method is meant.
  const all = qualifier ? candidates : localNamed.length ? localNamed : candidates;
  const clsInfo = cls !== null ? m.classes.get(cls) : null;
  let reason = null;
  if (clsInfo && clsInfo.hasBase) reason = "base";
  else if (clsInfo && clsInfo.partial) reason = "partial";
  else if (!qualifier && m.usingStatic) reason = "usingStatic";
  else if (!all.every((x) => x.simple)) reason = "params";
  else if (!qualifier && localNamed.length > 1) reason = "local";
  return { candidates: all, certain: all.length > 0 && !reason, known: all.length > 0, reason };
}

// How a call's arguments fit a method's parameters.
// args: [{ group, name (named argument) | null }]
export function fitArguments(method, args) {
  const params = method.params;
  const positional = [];
  const named = [];
  for (const a of args) (a.name ? named : positional).push(a);
  const firstNamedAt = args.findIndex((a) => a.name);
  const pairs = [];
  const problems = [];
  // Positional arguments fill parameters in order, including those written
  // after a named argument in its own position (C# 7.2).
  args.forEach((a, i) => {
    if (a.name) {
      const p = params.find((x) => x.name === a.name);
      if (!p) problems.push({ kind: "unknownName", arg: a });
      else pairs.push({ arg: a, param: p });
    } else if (i < params.length) {
      pairs.push({ arg: a, param: params[i] });
    }
  });
  if (args.length > params.length) problems.push({ kind: "tooMany", given: args.length, max: params.length });
  const filled = new Set(pairs.map((p) => p.param.name));
  const repeated = pairs.length !== filled.size;
  if (repeated) problems.push({ kind: "repeated" });
  const missing = params.filter((p) => !p.hasDefault && !filled.has(p.name));
  if (missing.length) problems.push({ kind: "missing", params: missing });
  const defaults = params.filter((p) => p.hasDefault && !filled.has(p.name));
  return { pairs, problems, missing, defaults, positional, named, firstNamedAt };
}
