// Helpers for writing language-owned catalogue matchers. These helpers only
// walk tokens; every decision about what a token means belongs to the
// language catalogue that calls them.

import { code } from "./text.js";

export class Cursor {
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  peek(offset = 0) {
    return this.tokens[this.pos + offset] || null;
  }

  atEnd() {
    return this.pos >= this.tokens.length;
  }

  next() {
    const token = this.tokens[this.pos] || null;
    if (token) this.pos += 1;
    return token;
  }

  is(text, offset = 0) {
    const token = this.peek(offset);
    return Boolean(token && token.text === text && token.type !== "string" && token.type !== "comment");
  }

  isType(type, offset = 0) {
    const token = this.peek(offset);
    return Boolean(token && token.type === type);
  }

  // Consume a token with this exact text, or return null.
  accept(text) {
    return this.is(text) ? this.next() : null;
  }

  acceptType(type) {
    return this.isType(type) ? this.next() : null;
  }

  // Consume tokens up to (not including) a top-level token with one of the
  // given texts. Returns the consumed tokens.
  // Tokens up to (not including) the first stop text outside any brackets.
  // The stop is checked before brackets are counted, so an opening "{" can
  // be a stop, and a nested call's ")" never ends the outer one.
  until(stopTexts) {
    const taken = [];
    let depth = 0;
    while (!this.atEnd()) {
      const token = this.peek();
      if (depth === 0 && stopTexts.includes(token.text) && token.type !== "string") break;
      if (token.type === "punctuation" && "([{".includes(token.text)) depth += 1;
      else if (token.type === "punctuation" && ")]}".includes(token.text)) depth -= 1;
      taken.push(this.next());
    }
    return taken;
  }

  rest() {
    const taken = this.tokens.slice(this.pos);
    this.pos = this.tokens.length;
    return taken;
  }
}

// Split tokens at top-level commas (for argument and parameter lists).
export function splitTopLevel(tokens, separator = ",") {
  const groups = [[]];
  let depth = 0;
  for (const token of tokens) {
    if (token.type === "punctuation" && "([{".includes(token.text)) depth += 1;
    if (token.type === "punctuation" && ")]}".includes(token.text)) depth -= 1;
    if (depth === 0 && token.text === separator && token.type === "punctuation") {
      groups.push([]);
      continue;
    }
    groups[groups.length - 1].push(token);
  }
  return groups.length === 1 && groups[0].length === 0 ? [] : groups;
}

// A component of a construct: one or more adjacent tokens with a contextual
// role, a short label (shown next to arrows) and fuller terminology.
export function part(tokens, { role, label, term, explain = [], conceptId = null }) {
  const list = (Array.isArray(tokens) ? tokens : [tokens]).filter(Boolean);
  if (!list.length) return null;
  const first = list[0];
  const last = list[list.length - 1];
  return {
    tokens: list.map((token) => token.index),
    start: first.start,
    end: last.end,
    text: list.map((token) => token.text).join(list.length > 1 && joinsWithSpace(list) ? " " : ""),
    role,
    label,
    term,
    explain,
    conceptId,
  };
}

function joinsWithSpace(list) {
  // Source text between first and last token is reproduced by the renderer;
  // for the label we keep it compact and readable.
  return list.some((token, index) => index > 0 && token.start > list[index - 1].end);
}

export function ref(token, role) {
  if (!token) return "";
  return code(token.text, role, token.index);
}

export function refTokens(tokens, role, source) {
  if (!tokens || !tokens.length) return "";
  const text = source.slice(tokens[0].start, tokens[tokens.length - 1].end);
  return code(text, role, tokens[0].index);
}

export function textOf(tokens, source) {
  if (!tokens || !tokens.length) return "";
  return source.slice(tokens[0].start, tokens[tokens.length - 1].end);
}

export function isIdentifier(token) {
  return Boolean(token && token.type === "identifier");
}

export function isLiteralToken(token, lexicon) {
  if (!token) return false;
  if (["number", "string", "char"].includes(token.type)) return true;
  return token.type === "keyword" && lexicon.literalKeywords.has(token.text);
}

// Token walk for "keyword (inside) {" headers such as if/while in brace
// languages. Returns null when the keywords do not match.
export function parseKeywordHeader(tokens, keywordTexts) {
  const c = new Cursor(tokens);
  const keywords = [];
  for (const text of keywordTexts) {
    const token = c.accept(text);
    if (!token) return null;
    keywords.push(token);
  }
  const open = c.accept("(");
  const inner = open ? c.until([")"]) : [];
  const close = open ? c.accept(")") : null;
  const brace = c.accept("{");
  return { keywords, open, inner, close, brace, rest: c.rest() };
}

export function closeItemOf(item, ctx) {
  return item.closeItem !== null && item.closeItem !== undefined ? ctx.item(item.closeItem) : null;
}

// Walk up the enclosing blocks to the nearest function header's match.
export function enclosingFunction(item, ctx) {
  let parentId = item.parent;
  while (parentId !== null && parentId !== undefined) {
    const match = ctx.matchOf(parentId);
    if (match && match.fn) return match.fn;
    parentId = ctx.item(parentId)?.parent ?? null;
  }
  return null;
}

// An unfinished "x =" followed, on a later line, by the start of another
// declaration is not an initializer: the learner moved on before writing the
// value. Returns the token that starts the new declaration, or null.
export function newDeclarationAfter(eq, value, ctx, starters) {
  const first = value[0];
  if (!eq || !first) return null;
  if (!ctx.source.slice(eq.end, first.start).includes("\n")) return null;
  const startsDeclaration = starters.has(first.text) || ctx.lexicon.typeKeywords.has(first.text);
  return startsDeclaration && value[1] && value[1].type === "identifier" ? first : null;
}
