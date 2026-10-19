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

// A panel that scrolls must be reachable by keyboard so its content can be
// scrolled without a mouse (WCAG 2.1.1). When it scrolls and holds nothing
// focusable, it becomes a named tab stop; otherwise it stays out of the tab
// order, so panels that don't scroll add no extra stop (DESKTOP-ACCESSIBILITY).
const FOCUSABLE = "a[href], button, input, select, textarea, summary, [tabindex]:not([tabindex='-1'])";

export function keepScrollableReachable(el, name) {
  const update = () => {
    const scrolls = el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1;
    const hasFocusable = [...el.querySelectorAll(FOCUSABLE)].some((child) => child !== el && !child.closest("[hidden]"));
    if (scrolls && !hasFocusable) {
      el.tabIndex = 0;
      el.setAttribute("role", "group");
      el.setAttribute("aria-label", `${name}, scrollable`);
    } else if (el.hasAttribute("tabindex")) {
      el.removeAttribute("tabindex");
      el.removeAttribute("role");
      el.removeAttribute("aria-label");
    }
  };
  new ResizeObserver(update).observe(el);
  new MutationObserver(update).observe(el, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["hidden"] });
  update();
  return update;
}

// Code previews inside a panel (live and walkthrough code, examples) scroll
// sideways when a line is long. One observer per panel gives each preview
// that overflows a named tab stop, and removes it when it no longer does.
export function keepCodeBlocksReachable(container, selector = "pre") {
  const update = () => {
    for (const pre of container.querySelectorAll(selector)) {
      const scrolls = pre.scrollWidth > pre.clientWidth + 1 || pre.scrollHeight > pre.clientHeight + 1;
      if (scrolls && !pre.hasAttribute("tabindex")) {
        pre.tabIndex = 0;
        pre.setAttribute("role", "group");
        pre.setAttribute("aria-label", "Code, scrollable");
      } else if (!scrolls && pre.getAttribute("aria-label") === "Code, scrollable") {
        pre.removeAttribute("tabindex");
        pre.removeAttribute("role");
        pre.removeAttribute("aria-label");
      }
    }
  };
  let queued = false;
  const schedule = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      update();
    });
  };
  new ResizeObserver(schedule).observe(container);
  new MutationObserver(schedule).observe(container, { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "hidden"] });
  update();
}
