// An annotated code example, set like an open textbook figure
// (LESSON-VISUAL-DECOMPOSITION, revising R5.4). The real code sits on the
// lesson's reading surface, with no box, and each labelled part is marked
// where it is:
//
// A. One token: a short underline on the token, with its term right under
//    it in neutral annotation text. A one-character operator or punctuation
//    mark gets a thin circle instead (equal width and height, centred on the
//    character's ink), but only where the circle stays clear of the
//    characters beside it; otherwise it keeps the underline. Longer
//    operators (::, <<, ==, **) are always underlined.
//    Terms that would collide drop to a lower row, joined to their token by a
//    short arrow that crosses no code, term or other arrow.
// B. Part of a statement on one line (an expression, a condition, a call, a
//    header): a bracket under exactly its text, with its term under the
//    bracket. Nested ones step down, the smallest nearest the code.
// C. A complete statement (as the analysis recognises it: a declaration
//    statement, an assignment, an output statement, a return) on one line
//    or several, and anything over several lines (a block, a body, an
//    expression): a right-facing brace beside exactly those lines, its term
//    to the right of the brace's point. Nested structures get separate
//    lanes, the innermost nearest the code. A range that starts or ends
//    inside a line (two statements on one line, an expression continued on
//    the next line) also shades its exact text on each line. Two statements
//    sharing one line each take a bracket instead (B), since two braces
//    beside one line can't show which is which.
//
// Line numbers sit in a gutter at the left (lessons.css); terms are kept
// right of it.
//
// Marks are placed from the code's measured position (its source offsets,
// via the tokens), never from fixed coordinates, so they follow the font
// size, zoom and window. The marked-up figure is centred in the lesson's
// width; the code inside it stays left-aligned. The source's spacing is never changed to make room:
// terms go into rows under the line instead. When the marked-up code doesn't
// fit (a narrow window, enlarged text), the figure becomes a list: the code
// exactly as written, then each part as its source text and its term, in
// reading order.
//
// A figure shows its essential terms; the rest ("level: more" in the lesson)
// appear with "Show all terms", and every part is always in the parts list,
// in the list arrangement and reachable from the code. Selecting a term or
// tapping a token shows that part's explanation right under the figure, with
// buttons for the larger parts it belongs to ("Part of: Expression,
// Statement"). Tokens with a name show it as a tip on hover and keyboard
// focus (termTip.js); Escape hides the tip, then the explanation.

import { analyzeSource } from "../analysis/analyze.js";
import { arithmeticOperator, resolveAnnotations } from "../content/lessons/resolve.js";
import { h, renderCode, renderSegments } from "./render.js";
import { attachTermTips, hideTip } from "./termTip.js";

// Spacing (px): between a token and the term under it, between rows of terms,
// between terms on one row, between the code and its brace lanes.
const TERM_GAP = 5;
// Above the line, room for a short arrow down to the token.
const ABOVE_GAP = 11;
const ROW_GAP = 4;
const TERM_SPACE = 8;
const LANE_GAP = 18;
const BRACE_WIDTH = 10;
// Rows of terms under one line, and above it. More would need long arrows.
const MAX_ROWS = 3;
const MAX_ABOVE = 2;
const SVG = "http://www.w3.org/2000/svg";
let figureCount = 0;

// The ink of some text in an element's font (canvas metrics), relative to
// the text's box: { left, right, top, bottom } in px. The box of an inline
// span is the font's content area, so its baseline is the font's ascent
// below the box's top.
let measureContext = null;
export function inkOf(text, el) {
  measureContext ||= document.createElement("canvas").getContext("2d");
  const style = getComputedStyle(el);
  measureContext.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const m = measureContext.measureText(text);
  const ascent = m.fontBoundingBoxAscent ?? m.actualBoundingBoxAscent;
  return { left: -m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight, top: ascent - m.actualBoundingBoxAscent, bottom: ascent + m.actualBoundingBoxDescent };
}

// A circle round a one-character token: centred on the character's ink,
// holding it with CIRCLE_CLEAR px to spare, its ring CIRCLE_BORDER px wide.
// It is clean when it keeps NEIGHBOUR_GAP px from the ink of the characters
// beside it (the 0 in "10;") and fits in its line's height. limits:
// { left, right } (how far it may reach, from the neighbours' ink) and
// maxHeight; all in the token's coordinates.
export const CIRCLE_BORDER = 1.25;
const CIRCLE_CLEAR = 1.5;
export const NEIGHBOUR_GAP = 1;

export function circleBox(token, ink, limits) {
  const cx = token.left + (ink.left + ink.right) / 2;
  const cy = token.top + (ink.top + ink.bottom) / 2;
  // The ink's corners on the inside of the ring.
  const inner = Math.hypot((ink.right - ink.left) / 2, (ink.bottom - ink.top) / 2) + CIRCLE_CLEAR;
  const size = Math.ceil(2 * (inner + CIRCLE_BORDER) * 2) / 2;
  const left = cx - size / 2;
  // Less up to a quarter pixel for sub-pixel cell widths (Firefox's cells
  // are 13.92px where Chromium's are 14).
  const clean = left >= limits.left - 0.25 && left + size <= limits.right + 0.25 && size <= limits.maxHeight;
  return { left, top: cy - size / 2, width: size, height: size, clean };
}

// One block per source line; each keeps its newline, so the code's text is
// exactly the example's source.
function renderLines(analysis) {
  const fragment = document.createDocumentFragment();
  const lines = analysis.source.split("\n");
  let start = 0;
  lines.forEach((text, index) => {
    const line = h("span", { class: "code-line", dataset: { line: String(index + 1) }, style: `--indent: ${text.match(/^[ \t]*/)[0].length}` }, renderCode(analysis, start, start + text.length));
    if (index < lines.length - 1) line.append("\n");
    fragment.append(line);
    start += text.length + 1;
  });
  return fragment;
}

// A right-facing curly brace, height px tall, drawn in the current colour.
function braceSvg(height) {
  const w = BRACE_WIDTH;
  const r = Math.min(5, height / 4);
  const mid = height / 2;
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("width", String(w));
  svg.setAttribute("height", String(height));
  svg.setAttribute("viewBox", `0 0 ${w} ${height}`);
  svg.setAttribute("focusable", "false");
  const path = document.createElementNS(SVG, "path");
  const x = w / 2;
  path.setAttribute("d", `M1 1 Q${x} 1 ${x} ${1 + r} L${x} ${mid - r} Q${x} ${mid} ${w - 1} ${mid} Q${x} ${mid} ${x} ${mid + r} L${x} ${height - 1 - r} Q${x} ${height - 1} 1 ${height - 1}`);
  svg.append(path);
  return svg;
}

// Places one line's token terms, in the order given: for each, the first
// side and row (below row 0, above row 0, below row 1, …) and left edge
// where the term spans its token's centre, overlaps no other term on that
// row, its arrow passes no term on the rows between it and the code, and no
// arrow already drawn passes through it. Returns index → { side, row, left },
// or null when some term has no place.
function arrangeTerms(order, centreOf, widthOf, width, minLeft = 0) {
  const placed = [];
  const plan = new Map();
  const slots = [];
  for (let row = 0; row < Math.max(MAX_ROWS, MAX_ABOVE); row += 1) {
    if (row < MAX_ROWS) slots.push(["below", row]);
    if (row < MAX_ABOVE) slots.push(["above", row]);
  }
  for (const index of order) {
    const c = centreOf(index);
    const w = widthOf(index);
    // Centred first, then shifted either way while still spanning the centre.
    const lefts = [c - w / 2];
    for (let d = 6; d < w / 2; d += 6) lefts.push(c - w / 2 + d, c - w / 2 - d);
    let found = null;
    for (const [side, row] of slots) {
      for (const raw of lefts) {
        const left = Math.max(minLeft, Math.min(raw, width - w));
        const right = left + w;
        if (c < left + 4 || c > right - 4) continue;
        const same = placed.filter((p) => p.side === side);
        if (same.some((p) => p.row === row && left < p.right + TERM_SPACE && p.left < right + TERM_SPACE)) continue;
        // Arrows (above, or rows after the first) pass the rows nearer the code.
        if (same.some((p) => p.row < row && c > p.left - 3 && c < p.right + 3)) continue;
        if (same.some((p) => p.row > row && p.x > left - 3 && p.x < right + 3)) continue;
        found = { side, row, left, right, x: c };
        break;
      }
      if (found) break;
    }
    if (!found) return null;
    placed.push(found);
    plan.set(index, found);
  }
  return plan;
}

const contains = (a, b) => a !== b && a.start <= b.start && a.end >= b.end && a.end - a.start > b.end - b.start;
const SMALL_PUNCTUATION = new Set(["operator", "delimiter"]);
const MARK_CLASS = { underline: "figure-underline", oval: "figure-circle", circle: "figure-circle" };

export function createLessonFigure({ languageId, example, onSelect }) {
  const analysis = analyzeSource({ languageId, source: example.code });
  const notes = resolveAnnotations(analysis, example.annotate);
  const id = `fig${(figureCount += 1)}`;
  let selected = -1;
  let showAll = false;

  // What kind of mark each note gets.
  const lineOf = (offset) => example.code.slice(0, offset).split("\n").length;
  const statements = new Set(analysis.results.map((r) => `${r.item.start}:${r.item.end}`));
  const kindOf = (note) => {
    if (note.mark === "brace") return "block";
    if (note.mark === "bracket") return "range";
    if (note.tokens.length === 1 && !note.span) return "token";
    if (statements.has(`${note.start}:${note.end}`)) return "block";
    return lineOf(note.start) === lineOf(note.end - 1) ? "range" : "block";
  };
  const kinds = notes.map(kindOf);
  // Two statements on one line would get two braces beside the same line,
  // which can't show which is which: there each takes a bracket under its
  // own text instead (the readable fallback).
  notes.forEach((note, i) => {
    if (kinds[i] !== "block" || note.mark === "brace" || lineOf(note.start) !== lineOf(note.end - 1)) return;
    const sharing = notes.some((other, j) => j !== i && kinds[j] === "block" && !contains(other, note) && !contains(note, other) && lineOf(other.start) <= lineOf(note.start) && lineOf(other.end - 1) >= lineOf(note.start));
    if (sharing) kinds[i] = "range";
  });
  // One-character operators and punctuation get a circle where it fits
  // (they are small to underline); other tokens an underline.
  const tokenMark = (i) => notes[i].mark || (SMALL_PUNCTUATION.has(analysis.tokenRoles[notes[i].tokens[0]]) && notes[i].text.length === 1 ? "circle" : "underline");
  const byKind = (kind) => notes.map((_, i) => i).filter((i) => kinds[i] === kind);
  const size = (i) => notes[i].end - notes[i].start;
  const tokenNotes = byKind("token").sort((a, b) => notes[a].start - notes[b].start || a - b);
  // Larger parts in source order, each after the parts inside it (ordered
  // by where they end; of two ending together, the inner one first).
  const sourceOrder = (a, b) => notes[a].end - notes[b].end || notes[b].start - notes[a].start || a - b;
  const rangeNotes = byKind("range").sort(sourceOrder);
  const blockNotes = byKind("block").sort(sourceOrder);
  // Reading order: the tokens, then the larger parts in source order
  // (whether they take a bracket or a brace).
  const labelOrder = [...tokenNotes, ...[...rangeNotes, ...blockNotes].sort(sourceOrder)];
  // The larger parts each note belongs to, smallest first.
  const parentsOf = (i) => notes.map((_, j) => j).filter((j) => contains(notes[j], notes[i])).sort((a, b) => size(a) - size(b));
  const hasMore = notes.some((n) => n.level === "more");
  const shown = (i) => showAll || notes[i].level !== "more";

  const codeEl = h("code", {}, renderLines(analysis));
  const multiLine = example.code.includes("\n");
  const pre = h("pre", { class: `lesson-code${multiLine ? " has-gutter" : ""}`, "aria-label": `${analysis.languageLabel} example` }, codeEl);

  // The smallest note each token belongs to (for selecting from the code).
  const noteOfToken = new Map();
  notes.forEach((note, index) => note.tokens.forEach((t) => {
    const current = noteOfToken.get(t);
    if (current === undefined || size(current) > size(index)) noteOfToken.set(t, index);
  }));
  // A token's own name: its one-token note, else the catalogue's part.
  const parts = analysis.results.flatMap((r) => r.parts);
  function tokenInfo(t) {
    const note = notes.find((n, i) => kinds[i] === "token" && n.tokens[0] === t);
    if (note) return { label: note.label, term: note.term };
    const operator = arithmeticOperator(analysis, t);
    if (operator) return operator;
    const part = parts.find((p) => p.tokens.length === 1 && p.tokens[0] === t);
    return part ? { label: part.label, term: part.term || "" } : null;
  }
  // "Operator. Multiplies the values on either side."
  const tipText = (info) => (info.term && info.term !== info.label ? `${info.label}. ${info.term}` : info.label);

  const tipTokens = [];
  for (const span of codeEl.querySelectorAll("[data-token]")) {
    const t = Number(span.dataset.token);
    if (noteOfToken.has(t)) span.classList.add("is-annotated");
    if (!span.textContent.trim() || !tokenInfo(t)) continue;
    span.classList.add("has-term");
    span.setAttribute("role", "button");
    tipTokens.push(span);
  }
  attachTermTips(codeEl, { tokens: tipTokens, describe: (span) => tipText(tokenInfo(Number(span.dataset.token))) });

  const labels = h("ol", { class: "lesson-labels", id: `${id}-labels`, "aria-label": "Labelled parts of the example" });
  const theory = h("ol", { class: "lesson-theory" });
  const marks = h("div", { class: "figure-marks", "aria-hidden": "true" });
  const detail = h("div", { class: "figure-detail", id: `${id}-detail`, hidden: true });

  const labelItems = [];
  const markOf = [];
  notes.forEach((note, index) => {
    const kind = kinds[index];
    const button = h(
      "button",
      {
        type: "button",
        class: `lesson-label role-${note.role} is-${kind}${kind !== "token" ? " is-group" : ""}`,
        "aria-pressed": "false",
        "aria-controls": `${id}-detail`,
        dataset: { index: String(index), id: note.id, tokens: note.tokens.join(","), kind, level: note.level },
        onclick: () => select(index),
      },
      h("span", { class: "label-number", text: String(note.number) }),
      h("code", { class: `role-${note.role}`, text: note.display }),
      h("span", { class: "label-text", text: note.label })
    );
    labelItems[index] = h("li", { dataset: { level: note.level } }, button);
    theory.append(
      h(
        "li",
        { id: `${id}-t${index}`, class: "theory-item", dataset: { index: String(index) } },
        h("p", { class: "theory-head" }, h("span", { class: "label-number", text: String(note.number) }), h("code", { class: `ref role-${note.role}`, text: note.display }), " ", h("strong", { text: note.label })),
        note.term ? h("p", { class: "theory-term", text: note.term }) : null,
        note.theory ? h("p", {}, renderSegments(note.theory)) : null
      )
    );
    // The mark itself: an underline or circle on a token, a bracket under a
    // range, a brace beside a block (and a shade on a partial-line range).
    const mark =
      kind === "token"
        ? h("span", { class: `${MARK_CLASS[tokenMark(index)]} role-${note.role}` })
        : kind === "range"
          ? h("span", { class: "figure-bracket" })
          : h("span", { class: "figure-brace" });
    mark.dataset.index = String(index);
    marks.append(mark);
    markOf[index] = mark;
  });
  labels.append(...labelOrder.map((index) => labelItems[index]));
  // Short arrows from terms on lower rows, and shades of partial-line ranges,
  // are made by each layout pass.
  const extras = h("div", { class: "figure-extras" });
  marks.append(extras);

  // Pointer and touch: tapping code or theory selects its part, unless the
  // learner is selecting text to copy.
  const selectingText = () => {
    const s = window.getSelection?.();
    return Boolean(s && !s.isCollapsed && s.toString().trim());
  };
  function chooseToken(span) {
    const t = Number(span.dataset.token);
    const index = noteOfToken.get(t);
    if (index !== undefined) select(index);
    else if (tokenInfo(t)) showTokenOnly(t);
  }
  codeEl.addEventListener("click", (event) => {
    const span = event.target.closest?.("[data-token]");
    if (!span || selectingText()) return;
    chooseToken(span);
  });
  codeEl.addEventListener("keydown", (event) => {
    const span = event.target.closest?.(".has-term");
    if (!span || (event.key !== "Enter" && event.key !== " ")) return;
    event.preventDefault();
    chooseToken(span);
  });
  theory.addEventListener("click", (event) => {
    const item = event.target.closest?.(".theory-item");
    if (!item || selectingText() || event.target.closest("a,button")) return;
    const index = Number(item.dataset.index);
    if (index !== selected) select(index);
  });

  const stage = h("div", { class: "lesson-stage" }, pre, marks, labels);
  // Every term is one button press away: the essential ones are shown, the
  // rest join them on request.
  const moreCount = notes.filter((n) => n.level === "more").length;
  const moreButton = hasMore
    ? h("button", { type: "button", class: "link-btn figure-more", "aria-expanded": "false", "aria-controls": `${id}-labels`, onclick: () => setShowAll(!showAll) })
    : null;
  function setShowAll(on) {
    showAll = on;
    moreButton.setAttribute("aria-expanded", String(on));
    moreButton.textContent = on ? "Show fewer terms" : `Show all terms (${moreCount} more)`;
    applyLevels();
    laidOutFor = "";
    layout();
  }
  // The part-by-part theory: closed at first (each part's name is already on
  // the figure, and a selected part's explanation shows right under it).
  const theoryDetails = h(
    "details",
    { class: "theory-details" },
    h("summary", { class: "theory-title" }, example.theoryTitle || "What each part is", h("span", { class: "theory-count", text: ` (${notes.length} part${notes.length === 1 ? "" : "s"})` })),
    theory
  );
  const figure = h(
    "figure",
    { class: "lesson-figure", dataset: { language: languageId, format: "annotated" } },
    example.heading ? h("h2", { class: "figure-heading", text: example.heading }) : null,
    example.intro ? h("p", { class: "figure-intro" }, renderSegments(example.intro)) : null,
    stage,
    moreButton ? h("p", { class: "figure-more-line" }, moreButton) : null,
    detail,
    example.caption ? h("figcaption", {}, renderSegments(example.caption)) : null,
    theoryDetails
  );
  // Escape: first the tip, then the selected part's explanation.
  figure.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (hideTip()) return event.stopPropagation();
    if (selected >= 0 || !detail.hidden) {
      event.stopPropagation();
      select(-1);
    }
  });

  const tokenSpans = (note) => note.tokens.map((t) => codeEl.querySelector(`[data-token="${t}"]`)).filter(Boolean);

  // The explanation for a selected part: its code and name, its term and
  // theory, and the larger parts it belongs to.
  function renderDetail(index) {
    detail.replaceChildren();
    if (index < 0) {
      detail.hidden = true;
      return;
    }
    const note = notes[index];
    const parents = parentsOf(index);
    detail.append(
      h("p", { class: "figure-detail-head" }, h("code", { class: `ref role-${note.role}`, text: note.display }), " ", h("strong", { text: note.label })),
      note.term && note.term !== note.label ? h("p", { class: "figure-detail-term", text: note.term }) : null,
      note.theory ? h("p", {}, renderSegments(note.theory)) : null,
      parents.length
        ? h(
            "p",
            { class: "figure-detail-parents" },
            "Part of: ",
            ...parents.map((j) => h("button", { type: "button", class: `figure-parent role-${notes[j].role}`, onclick: () => select(j, { toggle: false }), text: notes[j].label }))
          )
        : null
    );
    detail.hidden = false;
  }

  // A token named only by the catalogue (no part of the lesson's labels).
  function showTokenOnly(t) {
    select(-1);
    const info = tokenInfo(t);
    const span = codeEl.querySelector(`[data-token="${t}"]`);
    span.classList.add("is-linked");
    detail.replaceChildren(h("p", { class: "figure-detail-head" }, h("code", { class: `ref role-${analysis.tokenRoles[t]}`, text: span.textContent }), " ", h("strong", { text: info.label })), info.term && info.term !== info.label ? h("p", { class: "figure-detail-term", text: info.term }) : null);
    detail.hidden = false;
  }

  function select(index, { toggle = true } = {}) {
    selected = toggle && selected === index ? -1 : index;
    labels.querySelectorAll(".lesson-label").forEach((b) => {
      const on = Number(b.dataset.index) === selected;
      b.setAttribute("aria-pressed", String(on));
      b.classList.toggle("is-selected", on);
    });
    marks.querySelectorAll("[data-index]").forEach((m) => m.classList.toggle("is-selected", Number(m.dataset.index) === selected));
    theory.querySelectorAll(".theory-item").forEach((t, i) => t.classList.toggle("is-selected", i === selected));
    codeEl.querySelectorAll(".tok").forEach((t) => t.classList.remove("is-linked"));
    if (selected >= 0) tokenSpans(notes[selected]).forEach((t) => t.classList.add("is-linked"));
    renderDetail(selected);
    onSelect?.(selected);
  }

  // Which terms are on the figure: the essential ones, or all of them. The
  // list arrangement always lists every part.
  function applyLevels() {
    const all = showAll || stage.classList.contains("is-list");
    notes.forEach((note, index) => {
      const on = all || note.level !== "more";
      labelItems[index].hidden = !on;
      markOf[index].hidden = !on;
    });
    // The list always shows every part, so the toggle is hidden there,
    // except to go back to the essential terms (which may fit as a figure).
    if (moreButton) moreButton.parentElement.hidden = stage.classList.contains("is-list") && !showAll;
  }

  // --- Layout -----------------------------------------------------------

  const lines = [...codeEl.querySelectorAll(".code-line")];
  const lineEl = (note) => lines[lineOf(note.start) - 1];

  function reset() {
    stage.classList.remove("is-annotated", "is-list", "is-compact");
    stage.style.width = stage.style.marginInline = "";
    for (const line of lines) line.style.paddingBottom = line.style.paddingTop = "";
    for (const li of labelItems) li.style.left = li.style.top = "";
    for (const mark of marks.querySelectorAll("[data-index]")) {
      mark.style.cssText = "";
      mark.replaceChildren();
    }
    extras.replaceChildren();
  }

  const place = (el, box) => Object.assign(el.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });

  // Lays out the marked-up figure; false when it doesn't fit.
  function annotate() {
    stage.classList.add("is-annotated");
    applyLevels();
    // The stage's position, read afresh each time: while a figure above the
    // window changes height, the browser's scroll anchoring can move the
    // page between two measurements.
    const box = {
      get left() {
        return stage.getBoundingClientRect().left;
      },
      get top() {
        return stage.getBoundingClientRect().top;
      },
    };
    const width = stage.getBoundingClientRect().width;
    const rel = (r) => ({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top, width: r.width, height: r.height });
    const visible = [...codeEl.querySelectorAll("[data-token]")].filter((s) => s.textContent.trim());
    if (!visible.length) return true;
    if (pre.scrollWidth > pre.clientWidth + 1) return false;
    const codeRight = Math.max(...visible.map((s) => s.getBoundingClientRect().right)) - box.left;
    if (codeRight > width) return false;
    // Terms stay right of the line-number gutter.
    const first = lines[0];
    const codeLeft = first.getBoundingClientRect().left - box.left + (parseFloat(getComputedStyle(first).paddingLeft) || 0);
    let rightmost = codeRight;

    // A and B, one line at a time from the top (each line's terms push the
    // lines below it down; the source's own spacing is never changed).
    for (const line of lines) {
      const here = (i) => shown(i) && lineEl(notes[i]) === line;
      const lineTokens = tokenNotes.filter(here);
      const lineRanges = rangeNotes.filter(here);
      if (!lineTokens.length && !lineRanges.length) continue;
      // Where each term goes: a side of the line (below, or above it), a
      // row on that side and a left edge, decided from the tokens' x
      // positions only. A term always spans its token's centre, so its
      // arrow is a short vertical line crossing nothing.
      const centreOf = (i) => {
        const r = tokenSpans(notes[i])[0].getBoundingClientRect();
        return r.left - box.left + r.width / 2;
      };
      const termWidth = (i) => labelItems[i].getBoundingClientRect().width;
      const plan = arrangeTerms(lineTokens, centreOf, termWidth, width, codeLeft) || arrangeTerms([...lineTokens].reverse(), centreOf, termWidth, width, codeLeft);
      if (!plan) return false;
      const rowHeight = Math.max(0, ...lineTokens.map((i) => labelItems[i].getBoundingClientRect().height));
      const aboveRows = Math.max(0, ...[...plan.values()].filter((p) => p.side === "above").map((p) => p.row + 1));
      line.style.paddingTop = aboveRows ? `${Math.ceil(aboveRows * (rowHeight + ROW_GAP) + ABOVE_GAP)}px` : "";
      const spans = [...line.querySelectorAll("[data-token]")].filter((s) => s.textContent.trim());
      const lineBottom = Math.max(...spans.map((s) => s.getBoundingClientRect().bottom)) - box.top;
      const lineTop = Math.min(...spans.map((s) => s.getBoundingClientRect().top)) - box.top;
      let bottom = lineBottom;
      for (const index of lineTokens) {
        const token = rel(tokenSpans(notes[index])[0].getBoundingClientRect());
        const mark = markOf[index];
        let circle = null;
        if (tokenMark(index) === "circle") {
          // How far the circle may reach: into a space beside the token (not
          // past half of it), or to just short of the ink of a character.
          const { text, start, end } = notes[index];
          const span = tokenSpans(notes[index])[0];
          const cell = token.width / text.length;
          const before = example.code[start - 1];
          const after = example.code[end];
          const clear = (c) => c === undefined || /\s/.test(c);
          const limits = {
            left: clear(before) ? token.left - cell * 0.45 : token.left - cell + inkOf(before, span).right + NEIGHBOUR_GAP,
            right: clear(after) ? token.right + cell * 0.45 : token.right + inkOf(after, span).left - NEIGHBOUR_GAP,
            // Up to the line's own height (its leading), so it never reaches
            // the next line or a row of terms.
            maxHeight: Math.max(token.height, parseFloat(getComputedStyle(span).lineHeight) || token.height + 4),
          };
          circle = circleBox(token, inkOf(text, span), limits);
          // Too close to a neighbour: an underline, never an overlap.
          if (!circle.clean) circle = null;
        }
        mark.classList.toggle("figure-circle", Boolean(circle));
        mark.classList.toggle("figure-underline", !circle);
        if (circle) place(mark, circle);
        else place(mark, { left: token.left, top: token.bottom - 1, width: token.width, height: 2 });
        const { side, row, left } = plan.get(index);
        const li = labelItems[index];
        const height = li.getBoundingClientRect().height;
        const centre = token.left + token.width / 2;
        const top = side === "below" ? lineBottom + TERM_GAP + row * (rowHeight + ROW_GAP) : lineTop - ABOVE_GAP - (row + 1) * rowHeight - row * ROW_GAP;
        li.style.left = `${left}px`;
        li.style.top = `${top}px`;
        // A term under its token on the first row touches it; any other has
        // a short arrow to it.
        if (side === "above" || row > 0) {
          const arrow = h("span", { class: `figure-arrow${side === "above" ? " is-down" : ""}`, dataset: { for: String(index) } });
          if (side === "below") place(arrow, { left: centre - 4, top: token.bottom + 2, width: 8, height: top - token.bottom - 3 });
          else place(arrow, { left: centre - 4, top: top + height + 1, width: 8, height: token.top - (top + height) - 2 });
          extras.append(arrow);
        }
        if (side === "below") bottom = Math.max(bottom, top + height);
        rightmost = Math.max(rightmost, left + termWidth(index));
      }
      // Brackets, smallest first; each goes below anything it would touch.
      const placed = [];
      const overlaps = (a, b) => a.left < b.right + 4 && b.left < a.right + 4;
      for (const index of lineRanges) {
        const rects = tokenSpans(notes[index]).map((s) => rel(s.getBoundingClientRect()));
        const left = Math.min(...rects.map((r) => r.left));
        const right = Math.max(...rects.map((r) => r.right));
        const li = labelItems[index];
        const w = li.getBoundingClientRect().width;
        const height = li.getBoundingClientRect().height;
        const labelLeft = Math.max(codeLeft, Math.min((left + right) / 2 - w / 2, width - w));
        const extent = { left: Math.min(left, labelLeft), right: Math.max(right, labelLeft + w) };
        const y = Math.max(bottom + 6, ...placed.filter((p) => overlaps(p, extent)).map((p) => p.bottom + 6));
        place(markOf[index], { left, top: y, width: right - left, height: 7 });
        li.style.left = `${labelLeft}px`;
        li.style.top = `${y + 9}px`;
        placed.push({ ...extent, bottom: y + 9 + height });
        rightmost = Math.max(rightmost, labelLeft + w);
      }
      const lowest = Math.max(bottom, ...placed.map((p) => p.bottom));
      line.style.paddingBottom = `${Math.ceil(lowest - lineBottom + 10)}px`;
    }

    // C: lanes right of the code and its terms. A structure goes outside
    // every structure it contains; structures on different lines share one.
    const shownBlocks = blockNotes.filter(shown);
    const lanes = [];
    const laneOf = new Map();
    const lineSpan = (i) => [lineOf(notes[i].start), lineOf(notes[i].end - 1)];
    for (const index of shownBlocks) {
      const inner = shownBlocks.filter((j) => laneOf.has(j) && contains(notes[index], notes[j]));
      let lane = inner.length ? Math.max(...inner.map((j) => laneOf.get(j))) + 1 : 0;
      const [from, to] = lineSpan(index);
      while (lanes[lane]?.some((j) => lineSpan(j)[0] <= to && from <= lineSpan(j)[1])) lane += 1;
      (lanes[lane] ||= []).push(index);
      laneOf.set(index, lane);
    }
    let x = rightmost + LANE_GAP;
    for (const lane of lanes) {
      const labelWidth = Math.max(...lane.map((i) => labelItems[i].getBoundingClientRect().width));
      for (const index of lane) {
        const spans = tokenSpans(notes[index]);
        const [from, to] = lineSpan(index);
        const top = rel(lines[from - 1].querySelector("[data-token]")?.getBoundingClientRect() || lines[from - 1].getBoundingClientRect()).top;
        const lastLine = spans.filter((s) => lineOf(analysis.tokens[Number(s.dataset.token)].start) === to);
        const bottom = Math.max(...lastLine.map((s) => s.getBoundingClientRect().bottom)) - box.top;
        const height = Math.max(12, bottom - top);
        const brace = markOf[index];
        place(brace, { left: x, top, width: BRACE_WIDTH, height });
        brace.append(braceSvg(height));
        const li = labelItems[index];
        const lh = li.getBoundingClientRect().height;
        li.style.left = `${x + BRACE_WIDTH + 6}px`;
        li.style.top = `${top + height / 2 - lh / 2}px`;
        // A range that starts or ends inside a line: shade its text on the
        // lines it only partly covers, so the brace's lines aren't mistaken
        // for the range itself (an expression continued on the next line, a
        // block that opens after an if's condition).
        const text = example.code;
        let lineStart = 0;
        text.split("\n").forEach((content, k) => {
          const n = k + 1;
          const begin = lineStart + (content.length - content.trimStart().length);
          const finish = lineStart + content.trimEnd().length;
          lineStart += content.length + 1;
          if (n < from || n > to || (notes[index].start <= begin && notes[index].end >= finish)) return;
          const onLine = spans.filter((s) => lineOf(analysis.tokens[Number(s.dataset.token)].start) === n).map((s) => rel(s.getBoundingClientRect()));
          if (!onLine.length) return;
          const shade = h("span", { class: "figure-shade", dataset: { for: String(index) } });
          const left = Math.min(...onLine.map((r) => r.left)) - 2;
          place(shade, { left, top: Math.min(...onLine.map((r) => r.top)), width: Math.max(...onLine.map((r) => r.right)) + 2 - left, height: Math.max(...onLine.map((r) => r.height)) });
          extras.append(shade);
        });
      }
      x += BRACE_WIDTH + 6 + labelWidth + LANE_GAP;
    }
    const used = Math.max(rightmost, x - LANE_GAP);
    if (used > width) return false;
    // Centred: the stage shrinks to what the figure uses (marks and terms
    // are placed from its left edge, so they move with it).
    stage.style.width = `${Math.ceil(used) + 2}px`;
    stage.style.marginInline = "auto";
    return true;
  }

  // Every pass starts from a clean state, so the result depends only on the
  // figure's size and content: the full size, then a smaller code size, then
  // the list.
  function layout() {
    if (!stage.getBoundingClientRect().width) return;
    reset();
    if (annotate()) return void (figure.dataset.arrangement = "annotated");
    reset();
    stage.classList.add("is-compact");
    if (annotate()) return void (figure.dataset.arrangement = "annotated");
    reset();
    stage.classList.add("is-list");
    applyLevels();
    figure.dataset.arrangement = "list";
  }

  // Laid out again when the width, text size or fonts change (not when its
  // own marks change the figure's height).
  let frame = 0;
  let laidOutFor = "";
  function scheduleLayout() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const key = `${figure.clientWidth}/${getComputedStyle(document.documentElement).fontSize}/${getComputedStyle(pre).fontSize}/${document.fonts?.status}`;
      if (key === laidOutFor) return;
      laidOutFor = key;
      layout();
    });
  }
  if (typeof ResizeObserver === "function") new ResizeObserver(scheduleLayout).observe(figure);
  window.addEventListener("resize", scheduleLayout);
  document.fonts?.ready?.then(scheduleLayout);
  document.fonts?.addEventListener?.("loadingdone", scheduleLayout);
  if (moreButton) setShowAll(false);
  else applyLevels();

  return { element: figure, layout, select, notes, analysis, setShowAll };
}
