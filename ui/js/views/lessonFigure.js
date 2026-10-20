// An annotated code example: real code text, numbered labels below it, and
// SVG arrows from each label to its token. Arrows are recomputed from live
// element positions whenever the figure resizes (zoom, font size, wrapping,
// responsive layout), so they stay anchored to the right text.
//
// Two arrangements, chosen from the measured layout:
// - Row: when every label fits on one row, curved arrows run from the top
//   of each label up to its token.
// - Stacked: when the labels would wrap (narrow screens, long labels, large
//   text), they become a column of cards and each arrow is a leader line
//   that leaves its card on the right, runs up a gutter in its own lane and
//   across to its token. Lanes are ordered by token position so no two lines
//   cross and no line passes behind a label.
//
// Notes about larger structures (an expression, a whole statement, a block)
// get a range marker: a bracket under their exact text, or a brace to the
// right of the lines they occupy. Their arrow points at the marker, so a
// statement's arrow never seems to point at one of its tokens. Nested
// structures get deeper brackets or outer braces, and each brace has its
// own column so no arrow runs along another brace.
//
// Long lines wrap inside the figure instead of scrolling, so every arrow
// target stays visible. A wrapped part is indented under its own line, and
// line numbers plus a short note appear, so a wrapped row is never mistaken
// for a new line. When the code would reach into the space needed for range
// braces or (stacked) the leader-line lanes, that space is reserved and the
// code wraps narrower; the label column then widens to reach the furthest
// target, so every leader line runs right to left and the lanes never cross.
//
// If even that leaves the code narrower than MIN_CODE_CHARS characters, or
// would break a single name, number or string across rows (a phone, large
// text), the figure falls back to a list: no arrows or markers, the code at
// full width, and the numbered labels and theory, which still highlight the
// code when selected.
//
// Aligned (R2, the primary format for single-line syntax): when every note
// is on one source line and none marks whole lines, that line is laid out
// as columns: each annotated token keeps its place in the real code text
// (only widened, so copying gives the exact source) with its term directly
// below it in the same colour. Notes covering several tokens (an
// expression, a statement) get a bracket under their columns with their
// term beneath; nested ones sit lower. If the widened line can't fit (a
// narrow window, large text), it falls back to a two-column list of token
// and term under the unchanged code, rather than squeezing labels or
// splitting a name.
//
// The SVG is decorative (aria-hidden). The labels are buttons in reading
// order and each names its code text, so the same mapping is available
// without arrows or colour. Code tokens and theory items can also be
// clicked or tapped to select a component.

import { analyzeSource } from "../analysis/analyze.js";
import { resolveAnnotations } from "../content/lessons/resolve.js";
import { h, renderCode, renderSegments } from "./render.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const MIN_CODE_CHARS = 14;
// Spacing of range braces beside the code and of leader-line lanes.
const BRACE_OFFSET = 12;
const BRACE_STEP = 10;
const LANE_STEP = 8;
// The furthest a row-arrangement curve may run sideways (R2).
const MAX_CURVE_RUN = 140;
let figureCount = 0;

// One block per source line, carrying its indentation so a wrapped part can
// hang under the line's own text. Each line keeps its newline, so the code's
// text is exactly the example's source.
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

function svg(tag, attrs) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

export function createLessonFigure({ languageId, example, onSelect }) {
  const analysis = analyzeSource({ languageId, source: example.code });
  const notes = resolveAnnotations(analysis, example.annotate);
  const id = `fig${(figureCount += 1)}`;
  let selected = -1;

  // The aligned format: every note on one source line, none marking lines.
  const lineOf = (offset) => example.code.slice(0, offset).split("\n").length;
  const noteLines = new Set(notes.flatMap((note) => [lineOf(note.start), lineOf(note.end)]));
  const alignedLine = noteLines.size === 1 && !notes.some((note) => note.span === "lines") ? [...noteLines][0] : 0;
  // In the aligned format the labels follow the code: one-token notes from
  // left to right, then the larger ones from the smallest outwards.
  const isGroup = (note) => note.tokens.length > 1 || Boolean(note.span);
  const labelOrder = notes.map((_, i) => i);
  if (alignedLine) {
    labelOrder.sort((a, b) => {
      const [x, y] = [notes[a], notes[b]];
      if (isGroup(x) !== isGroup(y)) return isGroup(x) ? 1 : -1;
      if (isGroup(x)) return x.tokens.length - y.tokens.length || x.start - y.start;
      return x.start - y.start || a - b;
    });
  }

  const codeEl = h("code", {}, renderLines(analysis));
  const pre = h("pre", { class: "lesson-code", "aria-label": `${analysis.languageLabel} example` }, codeEl);
  const arrows = svg("svg", { class: "lesson-arrows", "aria-hidden": "true", focusable: "false" });
  const defs = svg("defs", {});
  const marker = svg("marker", { id: `${id}-head`, viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
  marker.append(svg("path", { d: "M 0 0 L 10 5 L 0 10 z", class: "arrow-head" }));
  defs.append(marker);
  arrows.append(defs);

  // Which note each annotated token belongs to (for selecting from the code).
  // A token inside several notes (a literal inside an expression inside a
  // statement) selects the smallest one; the larger ones are selected from
  // their other tokens, their label or their theory.
  const noteOfToken = new Map();
  notes.forEach((note, index) => note.tokens.forEach((t) => {
    const current = noteOfToken.get(t);
    if (current === undefined || notes[current].tokens.length > note.tokens.length) noteOfToken.set(t, index);
  }));
  for (const span of codeEl.querySelectorAll("[data-token]")) {
    if (noteOfToken.has(Number(span.dataset.token))) span.classList.add("is-annotated");
  }

  const labels = h("ol", { class: "lesson-labels", "aria-label": "Labelled parts of the example" });
  const theory = h("ol", { class: "lesson-theory" });

  const labelItems = [];
  notes.forEach((note, index) => {
    const button = h(
      "button",
      {
        type: "button",
        class: `lesson-label role-${note.role}${alignedLine && isGroup(note) ? " is-group" : ""}`,
        "aria-pressed": "false",
        "aria-controls": `${id}-t${index}`,
        dataset: { index: String(index), tokens: note.tokens.join(",") },
        onclick: () => select(index),
      },
      h("span", { class: "label-number", text: String(note.number) }),
      h("code", { class: `role-${note.role}`, text: note.display }),
      h("span", { class: "label-text", text: note.label })
    );
    labelItems[index] = h("li", {}, button);
    theory.append(
      h(
        "li",
        { id: `${id}-t${index}`, class: "theory-item", dataset: { index: String(index) } },
        h("p", { class: "theory-head" }, h("span", { class: "label-number", text: String(note.number) }), h("code", { class: `ref role-${note.role}`, text: note.display }), " ", h("strong", { text: note.label })),
        note.term ? h("p", { class: "theory-term", text: note.term }) : null,
        note.theory ? h("p", {}, renderSegments(note.theory)) : null
      )
    );
  });
  labels.append(...labelOrder.map((index) => labelItems[index]));
  const labelButton = (index) => labelItems[index].firstElementChild;
  // Aligned: the brackets under multi-token notes (decorative, like the SVG).
  const brackets = h("div", { class: "aligned-brackets", "aria-hidden": "true" });
  notes.forEach((note, index) => {
    if (alignedLine && isGroup(note)) brackets.append(h("span", { class: `aligned-bracket role-${note.role}`, dataset: { index: String(index) } }));
  });

  // Pointer and touch: tapping a component's code or its theory selects it,
  // unless the learner is selecting text to copy.
  const selectingText = () => {
    const s = window.getSelection?.();
    return Boolean(s && !s.isCollapsed && s.toString().trim());
  };
  codeEl.addEventListener("click", (event) => {
    const span = event.target.closest?.("[data-token]");
    if (!span || selectingText()) return;
    const index = noteOfToken.get(Number(span.dataset.token));
    if (index !== undefined) select(index, { scroll: false });
  });
  theory.addEventListener("click", (event) => {
    const item = event.target.closest?.(".theory-item");
    if (!item || selectingText() || event.target.closest("a,button")) return;
    const index = Number(item.dataset.index);
    if (index !== selected) select(index, { scroll: false });
  });

  // Room (when stacked) for one leader-line lane per note, in pixels so
  // large text doesn't squeeze the code. The brace gutter is set in layout().
  const stage = h("div", { class: "lesson-stage", style: `--lane-gutter: ${Math.min(56, 10 + notes.length * LANE_STEP)}px` }, pre, labels, arrows, alignedLine ? brackets : null);
  const listNote = h("p", { class: "list-note muted small", text: "The arrows are hidden at this size. Select a numbered label to highlight its part of the code." });
  const wrapNote = h("p", { class: "wrap-note muted small", text: "Long lines are wrapped to fit. Each numbered line continues on the indented rows below it until the next number." });
  // The part-by-part theory: closed at first (each part's name is already on
  // the figure), opened when the learner asks or selects a part.
  const theoryDetails = h(
    "details",
    { class: "theory-details" },
    h("summary", { class: "theory-title" }, example.theoryTitle || "What each part is", h("span", { class: "theory-count", text: ` (${notes.length} part${notes.length === 1 ? "" : "s"})` })),
    theory
  );
  const figure = h(
    "figure",
    { class: `lesson-figure${alignedLine ? " is-aligned-format" : ""}`, dataset: { language: languageId, format: alignedLine ? "aligned" : "arrows" } },
    example.heading ? h("h2", { class: "figure-heading", text: example.heading }) : null,
    example.intro ? h("p", { class: "figure-intro" }, renderSegments(example.intro)) : null,
    stage,
    listNote,
    wrapNote,
    example.caption ? h("figcaption", {}, renderSegments(example.caption)) : null,
    theoryDetails
  );

  function tokenSpans(note) {
    return note.tokens.map((t) => codeEl.querySelector(`[data-token="${t}"]`)).filter(Boolean);
  }

  function select(index, { scroll = true } = {}) {
    selected = selected === index ? -1 : index;
    labels.querySelectorAll(".lesson-label").forEach((b) => {
      const on = Number(b.dataset.index) === selected;
      b.setAttribute("aria-pressed", String(on));
      b.classList.toggle("is-selected", on);
    });
    brackets.querySelectorAll(".aligned-bracket").forEach((b) => b.classList.toggle("is-selected", Number(b.dataset.index) === selected));
    theory.querySelectorAll(".theory-item").forEach((t, i) => t.classList.toggle("is-selected", i === selected));
    codeEl.querySelectorAll(".tok").forEach((t) => t.classList.remove("is-linked"));
    if (selected >= 0) tokenSpans(notes[selected]).forEach((t) => t.classList.add("is-linked"));
    arrows.querySelectorAll(".arrow, .span-mark").forEach((a) => a.classList.toggle("is-selected", Number(a.dataset.index) === selected));
    if (selected >= 0) theoryDetails.open = true;
    if (scroll && selected >= 0) theory.children[selected]?.scrollIntoView?.({ block: "nearest" });
    onSelect?.(selected);
  }

  // The first line of a note's text, relative to the stage.
  function targetOf(note, box) {
    const spans = tokenSpans(note);
    if (!spans.length) return null;
    const firstTop = spans[0].getBoundingClientRect().top;
    const firstLine = spans.map((s) => s.getBoundingClientRect()).filter((r) => Math.abs(r.top - firstTop) < 2);
    const left = Math.min(...firstLine.map((r) => r.left));
    const right = Math.max(...firstLine.map((r) => r.right));
    const bottom = Math.max(...firstLine.map((r) => r.bottom));
    return { x: (left + right) / 2 - box.left, y: bottom - box.top + 2 };
  }

  // Rectangles of a note's text, one per source line.
  function lineRects(note, box) {
    const rows = new Map();
    for (const r of tokenSpans(note).map((s) => s.getBoundingClientRect())) {
      const key = [...rows.keys()].find((top) => Math.abs(top - r.top) < 2) ?? r.top;
      const row = rows.get(key);
      rows.set(key, row ? { left: Math.min(row.left, r.left), right: Math.max(row.right, r.right), top: row.top, bottom: Math.max(row.bottom, r.bottom) } : { left: r.left, right: r.right, top: r.top, bottom: r.bottom });
    }
    return [...rows.values()].sort((a, b) => a.top - b.top).map((r) => ({ left: r.left - box.left, right: r.right - box.left, top: r.top - box.top, bottom: r.bottom - box.top }));
  }

  // A range note's marker: a brace beside its lines, or a bracket under it.
  function kind(note, box) {
    if (!note.span) return null;
    return note.span === "lines" || lineRects(note, box).length > 1 ? "lines" : "text";
  }

  // Range markers for span notes. Returns the arrow target of each span note.
  function drawMarks(box) {
    const targets = new Map();
    const contains = (a, b) => a !== b && b.tokens.every((t) => a.tokens.includes(t)) && a.tokens.length > b.tokens.length;
    const textNotes = notes.filter((n) => kind(n, box) === "text");
    const lineNotes = notes.filter((n) => kind(n, box) === "lines");
    const mark = (note, d) => arrows.append(svg("path", { class: `span-mark role-${note.role}${notes.indexOf(note) === selected ? " is-selected" : ""}`, d, "data-index": String(notes.indexOf(note)) }));
    for (const note of textNotes) {
      const [r] = lineRects(note, box);
      const depth = textNotes.filter((other) => contains(note, other)).length;
      const y = r.bottom + 3 + depth * 6;
      mark(note, `M ${r.left + 1} ${y - 4} V ${y} H ${r.right - 1} V ${y - 4}`);
      targets.set(note, { x: (r.left + r.right) / 2, y: y + 1.5, kind: "text" });
    }
    // Braces sit right of the widest line. A brace that contains others sits
    // further out than they do; otherwise braces follow the labels' order, so
    // their leader lines don't cross.
    const codeRight = Math.max(...[...codeEl.querySelectorAll("[data-token]")].filter((s) => s.textContent.trim()).map((s) => s.getBoundingClientRect().right)) - box.left;
    const nested = (note) => lineNotes.filter((other) => contains(note, other)).length;
    [...lineNotes].sort((a, b) => nested(a) - nested(b) || notes.indexOf(a) - notes.indexOf(b)).forEach((note, column) => {
      const rows = lineRects(note, box);
      const x = codeRight + BRACE_OFFSET + column * BRACE_STEP;
      const top = rows[0].top + 3;
      const bottom = rows[rows.length - 1].bottom - 3;
      mark(note, `M ${x - 6} ${top} H ${x} V ${bottom} H ${x - 6}`);
      targets.set(note, { x, y: bottom + 1.5, kind: "lines" });
    });
    return targets;
  }

  // Labels wrap onto more than one row in the row arrangement?
  function wouldWrap() {
    stage.classList.remove("is-stacked");
    const tops = [...labels.children].map((li) => Math.round(li.getBoundingClientRect().top));
    return new Set(tops).size > 1;
  }

  function addArrow(index, d, target) {
    arrows.append(svg("path", {
      class: `arrow role-${notes[index].role}${index === selected ? " is-selected" : ""}`,
      d,
      "marker-end": `url(#${id}-head)`,
      "data-index": String(index),
      "data-kind": target.kind || "token",
      "data-x": target.x.toFixed(1),
      "data-y": target.y.toFixed(1),
    }));
  }

  // Some source line takes more than one row (with the figure's current
  // gutters).
  function codeWraps() {
    const rowHeight = parseFloat(getComputedStyle(pre).lineHeight) || 0;
    return [...codeEl.children].some((line) => line.getBoundingClientRect().height > rowHeight * 1.5);
  }

  // Some single token (a name, number or string) is broken across rows that
  // would fit on one row if the code had the figure's full width (a token
  // longer than that splits anyway, so the list wouldn't help).
  function splitsToken() {
    const style = getComputedStyle(pre);
    const full = pre.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.fontSize) * 1.25;
    return [...codeEl.querySelectorAll(".tok")].some((t) => {
      const rects = [...t.getClientRects()];
      return rects.length > 1 && rects.reduce((sum, r) => sum + r.width, 0) <= full;
    });
  }

  // Width left for the code text once the gutters are reserved, in characters.
  function codeChars() {
    const style = getComputedStyle(pre);
    const width = pre.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return width / (parseFloat(style.fontSize) * 0.6);
  }

  // Would the code's right edge plus its braces run into the stage's right
  // edge or, when stacked, past the furthest the label column can reach?
  function needsReserve(stacked) {
    const box = stage.getBoundingClientRect();
    const style = getComputedStyle(stage);
    const codeRight = Math.max(...[...codeEl.querySelectorAll("[data-token]")].filter((s) => s.textContent.trim()).map((s) => s.getBoundingClientRect().right)) - box.left;
    // The outermost brace sits at codeRight + BRACE_OFFSET + (count - 1) * BRACE_STEP (drawMarks).
    const braceCount = notes.filter((note) => kind(note, box) === "lines").length;
    const furthest = codeRight + (braceCount ? BRACE_OFFSET + (braceCount - 1) * BRACE_STEP : 0);
    stage.style.setProperty("--mark-gutter", `${braceCount ? BRACE_OFFSET + braceCount * BRACE_STEP : 0}px`);
    const preRight = pre.getBoundingClientRect().right - box.left - 4;
    const limit = stacked ? Math.min(preRight, box.width - (parseFloat(style.getPropertyValue("--lane-gutter")) || 0) - 6) : preRight;
    return furthest > limit;
  }

  // --- Aligned format -------------------------------------------------------

  const ALIGN_GAP = 12;
  const lineEl = alignedLine ? codeEl.querySelector(`.code-line[data-line="${alignedLine}"]`) : null;
  const tokenNotes = notes.map((note, index) => index).filter((index) => !isGroup(notes[index]));
  const groupNotes = notes.map((note, index) => index).filter((index) => isGroup(notes[index]));

  function resetAligned() {
    stage.classList.remove("is-aligned", "is-aligned-list");
    lineEl.style.paddingBottom = "";
    for (const span of lineEl.querySelectorAll("[data-token]")) span.style.minWidth = "";
    for (const li of labelItems) li.style.left = li.style.top = "";
    for (const b of brackets.children) b.style.cssText = "";
  }

  function layoutAligned() {
    resetAligned();
    stage.classList.add("is-aligned");
    // Widen each annotated token to its term's width, centring the token.
    const widths = new Map();
    for (const index of tokenNotes) {
      const span = tokenSpans(notes[index])[0];
      const want = labelItems[index].getBoundingClientRect().width + ALIGN_GAP;
      widths.set(span, Math.max(widths.get(span) || 0, want));
    }
    for (const [span, width] of widths) span.style.minWidth = `${Math.ceil(width)}px`;
    // Does the widened line still fit on one row of the code box?
    const spans = [...lineEl.querySelectorAll("[data-token]")].filter((s) => s.textContent.trim());
    const preBox = pre.getBoundingClientRect();
    const style = getComputedStyle(pre);
    const contentRight = preBox.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth) + 0.5;
    // (Widened tokens are inline blocks whose boxes are taller than plain
    // tokens', so the line's own height says whether it wrapped.)
    const rowHeight = parseFloat(getComputedStyle(pre).lineHeight) || 0;
    const fits = lineEl.getBoundingClientRect().height < rowHeight * 1.5 && spans.every((s) => s.getBoundingClientRect().right <= contentRight);
    if (!fits) {
      resetAligned();
      stage.classList.add("is-aligned-list");
      figure.dataset.arrangement = "aligned-list";
      return;
    }
    figure.dataset.arrangement = "aligned";
    const box = stage.getBoundingClientRect();
    const lineBottom = Math.max(...spans.map((s) => s.getBoundingClientRect().bottom)) - box.top;
    // Terms directly under their tokens (a second term on the same token
    // goes under the first).
    const nextY = new Map();
    let bottom = lineBottom;
    for (const index of tokenNotes) {
      const r = tokenSpans(notes[index])[0].getBoundingClientRect();
      const li = labelItems[index];
      const w = li.getBoundingClientRect().width;
      const y = nextY.get(r.left) ?? lineBottom + 2;
      li.style.left = `${r.left + r.width / 2 - w / 2 - box.left}px`;
      li.style.top = `${y}px`;
      const h2 = li.getBoundingClientRect().height;
      nextY.set(r.left, y + h2 + 2);
      bottom = Math.max(bottom, y + h2);
    }
    // Brackets for larger notes, smallest first; a bracket goes below every
    // bracket or term it would touch, so nested ones step outwards.
    const placed = [];
    const overlaps = (a, b) => a.left < b.right + 4 && b.left < a.right + 4;
    for (const index of [...groupNotes].sort((a, b) => notes[a].tokens.length - notes[b].tokens.length || a - b)) {
      const rects = tokenSpans(notes[index]).map((s) => s.getBoundingClientRect());
      const left = Math.min(...rects.map((r) => r.left)) - box.left;
      const right = Math.max(...rects.map((r) => r.right)) - box.left;
      const li = labelItems[index];
      const w = li.getBoundingClientRect().width;
      const h2 = li.getBoundingClientRect().height;
      const labelLeft = Math.max(0, Math.min((left + right) / 2 - w / 2, box.width - w));
      const extent = { left: Math.min(left, labelLeft), right: Math.max(right, labelLeft + w) };
      const y = Math.max(bottom + 6, ...placed.filter((p) => overlaps(p, extent)).map((p) => p.bottom + 6));
      const bracket = brackets.querySelector(`[data-index="${index}"]`);
      Object.assign(bracket.style, { left: `${left}px`, width: `${right - left}px`, top: `${y}px` });
      li.style.left = `${labelLeft}px`;
      li.style.top = `${y + 9}px`;
      placed.push({ ...extent, bottom: y + 9 + h2 });
    }
    const lowest = Math.max(bottom, ...placed.map((p) => p.bottom));
    lineEl.style.paddingBottom = `${Math.ceil(lowest - lineBottom + 6)}px`;
  }

  // Every pass starts from a clean state and decides in a fixed order
  // (wrapping, reserved space, wrapping again, list or not), so the result
  // depends only on the figure's size and content, never on the previous
  // pass. (Carrying the line-number gutter over made figures flip between
  // stacked and list on every frame.)
  // forceStacked: the row arrangement's curves would cross (R2), so use the
  // stacked one, whose leader lines each have their own lane.
  function layout(forceStacked = false) {
    if (!stage.getBoundingClientRect().width) return;
    if (alignedLine) return layoutAligned();
    labels.style.gridTemplateColumns = "";
    stage.classList.remove("is-list", "is-reserved");
    figure.classList.remove("is-wrapped");
    const stacked = notes.length > 1 && (wouldWrap() || forceStacked);
    stage.classList.toggle("is-stacked", stacked);
    if (codeWraps()) figure.classList.add("is-wrapped");
    if (needsReserve(stacked)) {
      stage.classList.add("is-reserved");
      if (codeWraps()) figure.classList.add("is-wrapped");
    }
    if (stacked && stage.classList.contains("is-reserved") && (codeChars() < MIN_CODE_CHARS || splitsToken())) {
      stage.classList.add("is-list");
      figure.dataset.arrangement = "list";
      arrows.querySelectorAll(".arrow, .span-mark").forEach((a) => a.remove());
      figure.classList.remove("is-wrapped");
      if (codeWraps()) figure.classList.add("is-wrapped");
      return;
    }
    figure.dataset.arrangement = stacked ? "stacked" : "row";
    const box = stage.getBoundingClientRect();
    arrows.setAttribute("width", String(box.width));
    arrows.setAttribute("height", String(box.height));
    arrows.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    arrows.querySelectorAll(".arrow, .span-mark").forEach((a) => a.remove());
    const spanTargets = drawMarks(box);
    const targets = notes.map((note) => spanTargets.get(note) || targetOf(note, box));
    let buttons = notes.map((_, index) => labelButton(index).getBoundingClientRect());

    if (stacked) {
      // Widen the label column to reach the furthest target (the reserved
      // gutters keep it inside the stage), so no line has to run rightwards.
      const furthest = Math.max(...targets.filter(Boolean).map((t) => t.x));
      const right = Math.max(...buttons.map((b) => b.right)) - box.left;
      if (furthest + 6 > right) {
        // The code sits above the labels, so the targets don't move; only
        // the labels and the stage height change.
        labels.style.gridTemplateColumns = `minmax(0, ${Math.ceil(furthest + 6)}px)`;
        const height = stage.getBoundingClientRect().height;
        arrows.setAttribute("height", String(height));
        arrows.setAttribute("viewBox", `0 0 ${box.width} ${height}`);
        buttons = notes.map((_, index) => labelButton(index).getBoundingClientRect());
      }
    }

    if (!stacked) {
      // Labels are in reading order; if that isn't also the targets' order
      // from left to right, two curves would cross.
      const byLabel = notes.map((_, i) => i).filter((i) => targets[i] && buttons[i]).sort((a, b) => buttons[a].left - buttons[b].left);
      if (byLabel.some((i, k) => k > 0 && targets[i].x < targets[byLabel[k - 1]].x - 1)) return layout(true);
      // Curves should be short: a label far to the side of its target makes a
      // long sweep that runs alongside its neighbours. Then stack instead.
      if (byLabel.some((i) => Math.abs(buttons[i].left + buttons[i].width / 2 - box.left - targets[i].x) > MAX_CURVE_RUN)) return layout(true);
      // Curved arrow from the top-centre of each label to its token.
      notes.forEach((note, index) => {
        const target = targets[index];
        const b = buttons[index];
        if (!target || !b) return;
        const start = { x: b.left + b.width / 2 - box.left, y: b.top - box.top - 1 };
        const midY = (start.y + target.y) / 2;
        addArrow(index, `M ${start.x} ${start.y} C ${start.x} ${midY}, ${target.x} ${midY}, ${target.x} ${target.y}`, target);
      });
      return;
    }

    // Leader lines: right edge of the card → own lane in the gutter → own
    // level in the band under the code → up to the token. The token furthest
    // right gets the outermost lane and the highest level.
    const right = Math.max(...buttons.map((b) => b.right)) - box.left;
    const labelsTop = Math.min(...buttons.map((b) => b.top)) - box.top;
    const codeBottom = pre.getBoundingClientRect().bottom - box.top;
    const order = notes.map((_, i) => i).filter((i) => targets[i]).sort((a, b) => targets[a].x - targets[b].x);
    const gutter = Math.max(8, box.width - right - 4);
    const laneStep = Math.min(LANE_STEP, gutter / (order.length + 1));
    const levelStep = Math.max(3, (labelsTop - codeBottom - 6) / (order.length + 1));
    order.forEach((index, rank) => {
      const target = targets[index];
      const b = buttons[index];
      const startY = b.top + b.height / 2 - box.top;
      const laneX = right + laneStep * (rank + 1);
      const levelY = labelsTop - levelStep * (rank + 1);
      addArrow(index, `M ${right} ${startY} H ${laneX} V ${levelY} H ${target.x} V ${target.y}`, target);
    });
  }

  let frame = 0;
  function scheduleLayout() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => layout());
  }
  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(scheduleLayout);
    observer.observe(stage);
    observer.observe(pre);
  }
  window.addEventListener("resize", scheduleLayout);
  document.fonts?.ready?.then(scheduleLayout);

  return { element: figure, layout, select, notes, analysis };
}
