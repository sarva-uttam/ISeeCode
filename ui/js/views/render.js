// DOM rendering helpers. Text is always assigned with textContent; no
// learner source, catalogue text or output is ever parsed as HTML.

export const ROLE_LABELS = {
  type: "Type",
  keyword: "Keyword",
  identifier: "Identifier",
  operator: "Operator",
  literal: "Literal",
  delimiter: "Punctuation",
  comment: "Comment",
};

export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") el.className = value;
    else if (key === "text") el.textContent = value;
    else if (key === "dataset") Object.assign(el.dataset, value);
    else if (key.startsWith("on") && typeof value === "function") el.addEventListener(key.slice(2), value);
    else if (value === true) el.setAttribute(key, "");
    else el.setAttribute(key, String(value));
  }
  append(el, children);
  return el;
}

export function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
  return el;
}

// Rich text segments → inline nodes. Code references carry the same role
// class as the matching tokens in the editor, and data-token links them.
export function renderSegments(segments) {
  const fragment = document.createDocumentFragment();
  for (const segment of segments || []) {
    if (typeof segment === "string") {
      fragment.append(document.createTextNode(segment));
    } else if (segment && segment.code !== undefined) {
      fragment.append(
        h("code", {
          class: `ref${segment.role ? ` role-${segment.role}` : ""}`,
          dataset: segment.token !== null && segment.token !== undefined ? { token: String(segment.token) } : undefined,
          text: segment.code,
        })
      );
    } else if (segment && segment.term !== undefined) {
      fragment.append(h("strong", { class: "term", text: segment.term }));
    }
  }
  return fragment;
}

export function paragraph(segments, attrs = {}) {
  return h("p", attrs, renderSegments(segments));
}

// Render a source range as role-coloured tokens. Whitespace is preserved.
export function renderCode(analysis, start, end, { highlightTokens = new Set(), linkable = true } = {}) {
  const fragment = document.createDocumentFragment();
  let cursor = start;
  for (const token of analysis.tokens) {
    if (token.end <= start) continue;
    if (token.start >= end) break;
    if (token.start > cursor) fragment.append(document.createTextNode(analysis.source.slice(cursor, token.start)));
    const text = analysis.source.slice(Math.max(token.start, start), Math.min(token.end, end));
    const role = analysis.tokenRoles[token.index];
    if (role) {
      const span = h("span", {
        class: `tok role-${role}${highlightTokens.has(token.index) ? " is-current" : ""}`,
        dataset: linkable ? { token: String(token.index) } : undefined,
        text,
      });
      fragment.append(span);
    } else {
      fragment.append(document.createTextNode(text));
    }
    cursor = Math.min(token.end, end);
  }
  if (cursor < end) fragment.append(document.createTextNode(analysis.source.slice(cursor, end)));
  return fragment;
}

export const STATE_LABELS = {
  recognized: "Explained",
  incomplete: "Still being written",
  malformed: "Check this",
  unsupported: "Not covered yet",
  empty: "Empty",
};
