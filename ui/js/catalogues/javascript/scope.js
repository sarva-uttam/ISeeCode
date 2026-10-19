// JavaScript name resolution for teaching (a deliberate subset; see
// docs/product/JAVASCRIPT-COVERAGE.md).
//
// - let and const belong to the nearest enclosing block ({ … }, including a
//   for header's own let); var belongs to the nearest enclosing function (or
//   the top level). Function declarations belong to the block they are in;
//   parameters belong to their function.
// - let/const can't be used before their declaration in the same block
//   (the temporal dead zone). That is only reported when no function
//   boundary sits between the use and the declaration's block: the block's
//   code then runs top to bottom, so the use really comes first. A function
//   body is different: when it runs depends on when it is called.
// - var and function declarations are hoisted (no "before declaration"
//   error is ever claimed for them).
//
// Not modelled: classes, destructuring patterns, catch parameters, labels,
// with, eval, and the global object. Arrow functions are treated as
// functions only for their parameters.

const cache = new WeakMap();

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

export const JS_GLOBALS = new Set(["console", "Math", "undefined", "NaN", "Infinity", "prompt", "alert", "parseInt", "parseFloat", "Number", "String", "Boolean", "Array", "Object", "JSON", "Date", "document", "window", "globalThis", "setTimeout", "isNaN"]);

function build(ctx) {
  const { items } = ctx;
  const sigOf = (it) => ctx.sig(it);
  const isFunctionHeader = (it) => {
    if (it.kind !== "header") return false;
    const sig = sigOf(it);
    return sig.some((t) => t.text === "function" && t.type === "keyword") || sig.some((t) => t.text === "=>");
  };
  const ancestors = (it) => {
    const out = [];
    for (let p = it.parent; p !== null && p !== undefined; p = items[p].parent) out.push(p);
    return out;
  };
  const nearestFunction = (it) => ancestors(it).find((id) => isFunctionHeader(items[id])) ?? "module";

  const decls = [];
  const assignedNames = new Set();
  const functions = new Map();

  for (const it of items) {
    const sig = sigOf(it);
    if (!sig.length) continue;
    const blockOfStatement = it.parent ?? "module";

    // let / const / var (also inside a for header).
    const kwAt = sig.findIndex((t, i) => ["let", "const", "var"].includes(t.text) && t.type === "keyword" && (i === 0 || (sig[0].text === "for" && sig[i - 1].text === "(")));
    if (kwAt >= 0 && sig[kwAt + 1]?.type === "identifier") {
      const kw = sig[kwAt];
      const inForHeader = sig[0].text === "for";
      const scope = kw.text === "var" ? nearestFunction(it) : inForHeader ? it.id : blockOfStatement;
      const names = [sig[kwAt + 1]];
      // let a = 1, b = 2: further names after top-level commas.
      let depth = 0;
      for (let i = kwAt + 2; i < sig.length; i += 1) {
        const t = sig[i];
        if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
        else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
        else if (depth === 0 && t.text === ";") break;
        else if (depth === 0 && t.text === "," && sig[i + 1]?.type === "identifier") names.push(sig[i + 1]);
      }
      for (const name of names) {
        decls.push({ name: name.text, kind: kw.text, scope, line: it.startLine, offset: inForHeader ? name.end : it.end, token: name, item: it.id });
      }
    }

    // function NAME(params) { — also async function.
    const fnAt = sig.findIndex((t) => t.text === "function" && t.type === "keyword");
    if (fnAt >= 0 && fnAt <= 1 && sig[fnAt + 1]?.type === "identifier") {
      decls.push({ name: sig[fnAt + 1].text, kind: "function", scope: blockOfStatement, line: it.startLine, offset: it.start, token: sig[fnAt + 1], item: it.id });
    }

    // Parameters of a function header or an arrow function.
    if (fnAt >= 0 || sig.some((t) => t.text === "=>")) {
      const arrowAt = sig.findIndex((t) => t.text === "=>");
      const open = sig.findIndex((t, i) => t.text === "(" && (fnAt < 0 || i > fnAt) && (arrowAt < 0 || i < arrowAt));
      let close = -1;
      for (let i = open, d = 0; open >= 0 && i < sig.length; i += 1) {
        if (sig[i].text === "(") d += 1;
        if (sig[i].text === ")" && --d === 0) { close = i; break; }
      }
      let paramTokens = [];
      if (open >= 0 && close > open) paramTokens = sig.slice(open + 1, close);
      else if (arrowAt > 0 && sig[arrowAt - 1].type === "identifier") paramTokens = [sig[arrowAt - 1]];
      const params = [];
      let simple = true;
      let groupStart = true;
      for (let i = 0; i < paramTokens.length; i += 1) {
        const t = paramTokens[i];
        if (t.text === ",") { groupStart = true; continue; }
        if (!groupStart) continue;
        groupStart = false;
        if (t.text === "...") {
          simple = false;
          const rest = paramTokens[i + 1];
          if (rest?.type === "identifier") params.push({ name: rest.text, rest: true, token: rest });
          continue;
        }
        if (t.type !== "identifier") { simple = false; continue; }
        params.push({ name: t.text, hasDefault: paramTokens[i + 1]?.text === "=", token: t });
      }
      // Parameters belong to the function: a header's body, or for an arrow
      // written within one statement, that statement.
      const paramScope = it.id;
      for (const p of params) decls.push({ name: p.name, kind: "parameter", scope: paramScope, line: it.startLine, offset: it.start, token: p.token, item: it.id, arrowOnly: it.kind !== "header" });
      if (fnAt >= 0 && sig[fnAt + 1]?.type === "identifier") {
        functions.set(it.id, { name: sig[fnAt + 1].text, line: it.startLine, params, simple, item: it.id });
      }
    }

    // Plain assignments to a name (used to tell whether a function name was
    // later replaced).
    if (sig[0]?.type === "identifier" && sig[1]?.type === "operator" && /^(=|\+=|-=|\*=|\/=|%=)$/.test(sig[1].text)) assignedNames.add(sig[0].text);
  }

  // A for header's let/const are visible in the header itself.
  const ownsHeaderScope = (it) => sigOf(it)[0]?.text === "for";
  const loopOwners = bracelessLoopOwners(items, sigOf, ["for"]);
  return { items, decls, functions, assignedNames, isFunctionHeader, ancestors, ownsHeaderScope, loopOwners };
}

export function scopeModel(ctx) {
  let model = cache.get(ctx.items);
  if (!model) {
    model = build(ctx);
    cache.set(ctx.items, model);
  }
  return model;
}

// Scopes searched for a use inside `item`, innermost first. A header's own
// tokens (an if condition, a function name) belong to the enclosing block,
// except a for header (its let) and a function/arrow (its parameters).
function chainFor(m, item) {
  const ownScope = item.kind !== "header" || m.isFunctionHeader(item) || m.items[item.id] && m.ownsHeaderScope(item);
  return [...new Set(withLoopOwners(m, [...(ownScope ? [item.id] : []), ...m.ancestors(item), "module"]))];
}

// Resolve a name used at `offset` within `item`.
// status: parameter | variable | function | tdz | global | unknown
export function resolveName(ctx, name, item, offset) {
  const m = scopeModel(ctx);
  if (!item) return { status: JS_GLOBALS.has(name) ? "global" : "unknown" };
  let crossedFunction = false;
  for (const scope of chainFor(m, item)) {
    const found = m.decls.filter((d) => d.scope === scope && d.name === name && !(d.arrowOnly && d.item !== item.id));
    if (found.length) {
      const decl = found.find((d) => d.kind === "parameter") || found[0];
      if ((decl.kind === "let" || decl.kind === "const") && !crossedFunction && decl.offset > offset) return { status: "tdz", decl };
      if (decl.kind === "parameter") return { status: "parameter", decl, fn: m.functions.get(decl.item) };
      if (decl.kind === "function") return { status: "function", decl, fn: m.functions.get(decl.item) };
      return { status: "variable", decl };
    }
    if (scope !== "module" && m.isFunctionHeader(m.items[scope])) crossedFunction = true;
  }
  return { status: JS_GLOBALS.has(name) ? "global" : "unknown" };
}

// The function declaration a call refers to, and whether it is certain
// enough to pair arguments: exactly one declaration of the name in the
// resolving scope, the name never assigned elsewhere, simple parameters.
export function calledFunction(ctx, name, item, offset) {
  const m = scopeModel(ctx);
  const r = resolveName(ctx, name, item, offset);
  if (r.status !== "function" || !r.fn) return { resolution: r, fn: null, certain: false };
  const sameScope = m.decls.filter((d) => d.scope === r.decl.scope && d.name === name);
  const certain = sameScope.length === 1 && !m.assignedNames.has(name);
  return { resolution: r, fn: r.fn, certain };
}

// Does a function header's own body contain "return <value>"?
export function returnsValue(ctx, headerItem) {
  const m = scopeModel(ctx);
  return m.items.some((it) => {
    const sig = ctx.sig(it);
    if (sig[0]?.text !== "return" || sig.length < 2 || sig[1].text === ";") return false;
    const fnAncestor = m.ancestors(it).find((id) => m.isFunctionHeader(m.items[id]));
    return fnAncestor === headerItem.id;
  });
}
