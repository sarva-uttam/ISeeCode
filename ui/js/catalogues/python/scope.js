// Python name resolution for teaching (a deliberate subset of Python's
// execution model; see docs/product/PYTHON-COVERAGE.md).
//
// - Scopes are the module and function bodies. if/for/while bodies are part
//   of the enclosing scope (they are not blocks in Python).
// - Names are bound by parameters, assignment and augmented-assignment
//   targets, for-loop targets, def and import. A binding anywhere in a
//   function makes the name local to the whole function, unless the function
//   declares it global or nonlocal.
// - A binding takes effect when its statement finishes, so in
//   "count = count + 1" the right side reads count before this binding.
// - Uses before a local binding are only called errors when the use and the
//   binding don't share a loop (a loop can run a later line first).
//
// Not modelled: classes, comprehensions, lambdas, walrus (:=), with/except
// targets, del, star-imports. Names bound only by those are "unknown".

import { splitTopLevel } from "../shared/match.js";

const cache = new WeakMap();
const AUGMENTED = new Set(["+=", "-=", "*=", "/=", "//=", "%=", "**="]);

export const PY_BUILTINS = new Set(["print", "input", "int", "float", "str", "bool", "len", "range", "round", "abs", "max", "min", "sum", "list", "dict", "set", "tuple", "type", "sorted", "enumerate", "zip", "open", "isinstance"]);

function depthZero(tokens) {
  const out = [];
  let depth = 0;
  for (const t of tokens) {
    if (t.type === "punctuation" && "([{".includes(t.text)) depth += 1;
    else if (t.type === "punctuation" && ")]}".includes(t.text)) depth -= 1;
    else if (depth === 0) out.push(t);
  }
  return out;
}

// Plain names in a target list such as "a", "a, b" or "x: int" (not
// x[0] or obj.attr, which don't bind a name).
function targetNames(segment) {
  const flat = depthZero(segment);
  if (flat.length === 1 && flat[0].type === "identifier") return [flat[0]];
  if (flat.length >= 2 && flat[0].type === "identifier" && flat[1].text === ":") return [flat[0]];
  if (flat.length && flat.every((t, i) => (i % 2 === 0 ? t.type === "identifier" : t.text === ","))) {
    return flat.filter((t) => t.type === "identifier");
  }
  return [];
}

function build(ctx) {
  const { items } = ctx;
  const firstText = (it) => ctx.sig(it)[0]?.text;
  const isDef = (it) => it.kind === "header" && firstText(it) === "def";
  const scopeOf = (it) => {
    for (let p = it.parent; p !== null && p !== undefined; p = items[p].parent) if (isDef(items[p])) return p;
    return "module";
  };
  const loopsOf = (it) => {
    const loops = [];
    for (let p = it.parent; p !== null && p !== undefined; p = items[p].parent) {
      if (isDef(items[p])) break;
      if (["for", "while"].includes(firstText(items[p]))) loops.push(p);
    }
    return loops;
  };

  const bindings = [];
  const globals = new Map();
  const nonlocals = new Map();
  const functions = new Map();

  items.forEach((it, index) => {
    const sig = ctx.sig(it);
    if (!sig.length) return;
    const scope = scopeOf(it);
    const loops = loopsOf(it);
    const add = (token, kind, offset, extra = {}) => bindings.push({ name: token.text, scope, kind, line: it.startLine, offset, token, item: it.id, loops, ...extra });
    const head = sig[0].text;

    if (head === "def" && sig[1]?.type === "identifier") {
      add(sig[1], "function", it.end);
      const open = sig.findIndex((t) => t.text === "(");
      let close = -1;
      for (let i = open, depth = 0; open >= 0 && i < sig.length; i += 1) {
        if (sig[i].text === "(") depth += 1;
        if (sig[i].text === ")" && --depth === 0) { close = i; break; }
      }
      const groups = open >= 0 && close > open ? splitTopLevel(sig.slice(open + 1, close)) : [];
      const params = [];
      let simple = close > open;
      for (const g of groups) {
        if (g[0].text === "*" || g[0].text === "**" || g[0].text === "/") {
          simple = false;
          if (g[1]?.type === "identifier") bindings.push({ name: g[1].text, scope: it.id, kind: "parameter", line: it.startLine, offset: it.start, token: g[1], item: it.id, loops: [] });
          continue;
        }
        if (g[0].type !== "identifier") { simple = false; continue; }
        if (g[1] && g[1].text !== "=") simple = false; // annotations and other forms
        params.push({ name: g[0].text, hasDefault: g[1]?.text === "=" });
        bindings.push({ name: g[0].text, scope: it.id, kind: "parameter", line: it.startLine, offset: it.start, token: g[0], item: it.id, loops: [] });
      }
      const previous = items[index - 1];
      const decorated = Boolean(previous && previous.parent === it.parent && ctx.sig(previous)[0]?.text === "@");
      functions.set(it.id, { name: sig[1].text, line: it.startLine, params, simple, decorated, scope });
      return;
    }
    if (head === "for") {
      const inAt = sig.findIndex((t) => t.text === "in" && t.type === "keyword");
      if (inAt > 1) for (const t of targetNames(sig.slice(1, inAt))) add(t, "loop", it.end);
      return;
    }
    if (head === "import") {
      for (const g of splitTopLevel(sig.slice(1))) {
        const as = g.findIndex((t) => t.text === "as");
        const name = as >= 0 ? g[as + 1] : g[0];
        if (name?.type === "identifier") add(name, "import", it.end);
      }
      return;
    }
    if (head === "from") {
      const imp = sig.findIndex((t) => t.text === "import");
      if (imp > 0) {
        for (const g of splitTopLevel(sig.slice(imp + 1).filter((t) => !["(", ")"].includes(t.text)))) {
          const as = g.findIndex((t) => t.text === "as");
          const name = as >= 0 ? g[as + 1] : g[0];
          if (name?.type === "identifier") add(name, "import", it.end);
        }
      }
      return;
    }
    if (head === "global" || head === "nonlocal") {
      const map = head === "global" ? globals : nonlocals;
      if (!map.has(scope)) map.set(scope, new Set());
      for (const t of sig.slice(1)) if (t.type === "identifier") map.get(scope).add(t.text);
      return;
    }
    // Assignment (including chained a = b = 1) and augmented assignment.
    const flat = depthZero(sig);
    const eqs = flat.filter((t) => t.type === "operator" && t.text === "=");
    if (eqs.length) {
      let start = 0;
      for (const eq of eqs) {
        const at = sig.indexOf(eq);
        for (const t of targetNames(sig.slice(start, at))) add(t, "variable", it.end);
        start = at + 1;
      }
      return;
    }
    const aug = flat.find((t) => t.type === "operator" && AUGMENTED.has(t.text));
    if (aug) {
      const target = sig.slice(0, sig.indexOf(aug));
      if (target.length === 1 && target[0].type === "identifier") add(target[0], "variable", it.end, { augmented: true });
    }
  });

  return { items, bindings, globals, nonlocals, functions, scopeOf, loopsOf, isDef };
}

export function scopeModel(ctx) {
  let model = cache.get(ctx.items);
  if (!model) {
    model = build(ctx);
    cache.set(ctx.items, model);
  }
  return model;
}

function enclosingFunctionBinding(m, name, scope) {
  for (let s = m.scopeOf(m.items[scope]); s !== "module"; s = m.scopeOf(m.items[s])) {
    if (m.globals.get(s)?.has(name)) return null;
    const found = m.bindings.find((b) => b.scope === s && b.name === name);
    if (found) return { status: "enclosing", binding: found, fn: m.functions.get(s) };
  }
  return null;
}

function moduleBinding(m, name) {
  const found = m.bindings.find((b) => b.scope === "module" && b.name === name);
  return found ? { status: "global", binding: found } : null;
}

// Resolve a name used at `offset` in `item`. Returns { status, binding?, fn? }
// with status one of: parameter, local, unbound-local, enclosing, global,
// module, later, builtin, unknown.
export function resolveName(ctx, name, item, offset) {
  const m = scopeModel(ctx);
  const scope = m.scopeOf(item);
  const fallback = () => (PY_BUILTINS.has(name) ? { status: "builtin" } : { status: "unknown" });
  if (scope !== "module") {
    const fn = m.functions.get(scope);
    if (m.globals.get(scope)?.has(name)) return { ...(moduleBinding(m, name) || fallback()), declaredGlobal: true, fn };
    if (m.nonlocals.get(scope)?.has(name)) return enclosingFunctionBinding(m, name, scope) || fallback();
    const local = m.bindings.filter((b) => b.scope === scope && b.name === name);
    if (local.length) {
      const param = local.find((b) => b.kind === "parameter");
      if (param) return { status: "parameter", binding: param, fn };
      const before = local.filter((b) => b.offset <= offset);
      if (before.length) return { status: "local", binding: before[0], fn };
      const useLoops = m.loopsOf(item);
      const sharesLoop = local.some((b) => b.loops.some((l) => useLoops.includes(l)));
      return { status: sharesLoop ? "local" : "unbound-local", binding: local[0], fn };
    }
    return enclosingFunctionBinding(m, name, scope) || moduleBinding(m, name) || fallback();
  }
  const mod = m.bindings.filter((b) => b.scope === "module" && b.name === name);
  const before = mod.filter((b) => b.offset <= offset);
  if (before.length) return { status: "module", binding: before[0] };
  if (mod.length) {
    const useLoops = m.loopsOf(item);
    const sharesLoop = mod.some((b) => b.loops.some((l) => useLoops.includes(l)));
    return { status: sharesLoop ? "module" : "later", binding: mod[0] };
  }
  return fallback();
}

// The function a call refers to, when that is certain enough to pair
// arguments and check counts: the name resolves to exactly one def in its
// scope, is bound by nothing else there, and the def is not decorated.
export function calledFunction(ctx, name, item, offset) {
  const m = scopeModel(ctx);
  const r = resolveName(ctx, name, item, offset);
  if (!r.binding || r.binding.kind !== "function") return { resolution: r, fn: null, certain: false };
  const fn = m.functions.get(r.binding.item);
  const sameScope = m.bindings.filter((b) => b.scope === r.binding.scope && b.name === name);
  const certain = Boolean(fn && sameScope.length === 1 && !fn.decorated && fn.simple);
  return { resolution: r, fn, certain };
}

// Whether a def has any "return <value>" in its own body (not nested defs),
// or a yield (generators are not taught; callers should then say nothing).
export function returnShape(ctx, defItem) {
  const m = scopeModel(ctx);
  let value = false;
  let yields = false;
  for (const it of m.items) {
    if (m.scopeOf(it) !== defItem.id) continue;
    const sig = ctx.sig(it);
    if (sig[0]?.text === "return" && sig.length > 1) value = true;
    if (sig.some((t) => t.text === "yield")) yields = true;
  }
  return { value, yields };
}
