// An annotated code example (R5.4: arrow-free). The real code text, with
// each labelled part marked where it is, never joined to a distant card:
//
// A. One token: its term directly under it, in the token's colour (the token
//    is widened just enough for the term; the text is unchanged, so copying
//    gives the exact source).
// B. An expression or statement on one line: a short bracket under exactly
//    its text, with its term right under the bracket. Nested ones step
//    down, the smallest nearest the code.
// C. A structure over several lines (a block, a body, a whole statement):
//    a quiet rule beside exactly those lines, right of the code, with its
//    term at the rule's top. Nested structures get separate lanes, the
//    innermost nearest the code; structures that don't overlap share one.
//
// Every line is laid out from the measured page, so it follows the code's
// font size, wrapping and zoom. When the marked-up code doesn't fit (a
// narrow window, enlarged text), the figure becomes a list: the code exactly
// as written, then each part as its source text and its term, in reading
// order. Names are never split, brackets never overlap, and nothing is drawn
// with arrows.
//
// The terms are buttons in reading order (tokens left to right, then the
// larger parts in source order, each after the parts it contains). Selecting one, or tapping a
// token in the code, shows that part's explanation in a panel right under
// the figure, with buttons for the larger parts it belongs to ("Part of:
// Expression, Statement"), so a pointer on the smallest part never hides
// the larger ones. Tokens with a name show it as a tip on hover and on
// keyboard focus (termTip.js); Escape hides the tip, then the panel.

import { analyzeSource } from "../analysis/analyze.js";
import { resolveAnnotations } from "../content/lessons/resolve.js";
import { h, renderCode, renderSegments } from "./render.js";
import { attachTermTips, hideTip } from "./termTip.js";

// Space between widened tokens, and between the code and its lanes.
const ALIGN_GAP = 12;
const LANE_GAP = 16;
let figureCount = 0;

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

const contains = (a, b) => a !== b && a.start <= b.start && a.end >= b.end && a.end - a.start > b.end - b.start;

export function createLessonFigure({ languageId, example, onSelect }) {
  const analysis = analyzeSource({ languageId, source: example.code });
  const notes = resolveAnnotations(analysis, example.annotate);
  const id = `fig${(figureCount += 1)}`;
  let selected = -1;

  // What kind of mark each note gets.
  const lineOf = (offset) => example.code.slice(0, offset).split("\n").length;
  const kindOf = (note) => (note.tokens.length === 1 && !note.span ? "token" : lineOf(note.start) === lineOf(note.end - 1) ? "range" : "block");
  const kinds = notes.map(kindOf);
  const byKind = (kind) => notes.map((_, i) => i).filter((i) => kinds[i] === kind);
  const size = (i) => notes[i].end - notes[i].start;
  const tokenNotes = byKind("token").sort((a, b) => notes[a].start - notes[b].start || a - b);
  // Larger parts in source order, each after the parts inside it (ordered
  // by where they end; of two ending together, the inner one first).
  const sourceOrder = (a, b) => notes[a].end - notes[b].end || notes[b].start - notes[a].start || a - b;
  const rangeNotes = byKind("range").sort(sourceOrder);
  const blockNotes = byKind("block").sort(sourceOrder);
  const labelOrder = [...tokenNotes, ...rangeNotes, ...blockNotes];
  // The larger parts each note belongs to, smallest first.
  const parentsOf = (i) => notes.map((_, j) => j).filter((j) => contains(notes[j], notes[i])).sort((a, b) => size(a) - size(b));

  const codeEl = h("code", {}, renderLines(analysis));
  const pre = h("pre", { class: "lesson-code", "aria-label": `${analysis.languageLabel} example` }, codeEl);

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
    const part = parts.find((p) => p.tokens.length === 1 && p.tokens[0] === t);
    return part ? { label: part.label, term: part.term || "" } : null;
  }
  const tipText = (info) => (info.term && info.term !== info.label ? `${info.label} — ${info.term}` : info.label);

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

  const labels = h("ol", { class: "lesson-labels", "aria-label": "Labelled parts of the example" });
  const theory = h("ol", { class: "lesson-theory" });
  const marks = h("div", { class: "figure-marks", "aria-hidden": "true" });
  const detail = h("div", { class: "figure-detail", id: `${id}-detail`, hidden: true });

  const labelItems = [];
  notes.forEach((note, index) => {
    const button = h(
      "button",
      {
        type: "button",
        class: `lesson-label role-${note.role} is-${kinds[index]}${kinds[index] !== "token" ? " is-group" : ""}`,
        "aria-pressed": "false",
        "aria-controls": `${id}-detail`,
        dataset: { index: String(index), tokens: note.tokens.join(","), kind: kinds[index] },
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
    // The mark itself: a bracket under a range, a rule beside a block.
    if (kinds[index] === "range") marks.append(h("span", { class: `figure-bracket role-${note.role}`, dataset: { index: String(index) } }));
    if (kinds[index] === "block") marks.append(h("span", { class: `figure-rule role-${note.role}`, dataset: { index: String(index) } }));
  });
  labels.append(...labelOrder.map((index) => labelItems[index]));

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
    detail,
    example.caption ? h("figcaption", {}, renderSegments(example.caption)) : null,
    theoryDetails
  );
  // Escape: first the tip, then the selected part's panel.
  figure.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (hideTip()) return event.stopPropagation();
    if (selected >= 0 || !detail.hidden) {
      event.stopPropagation();
      select(-1);
    }
  });

  const tokenSpans = (note) => note.tokens.map((t) => codeEl.querySelector(`[data-token="${t}"]`)).filter(Boolean);

  // The explanation panel for a selected part: its code and name, its term
  // and theory, and the larger parts it belongs to.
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

  // --- Layout -----------------------------------------------------------

  const lines = [...codeEl.querySelectorAll(".code-line")];
  const lineEl = (note) => lines[lineOf(note.start) - 1];

  function reset() {
    stage.classList.remove("is-annotated", "is-list", "is-compact");
    for (const line of lines) line.style.paddingBottom = "";
    for (const span of codeEl.querySelectorAll("[data-token]")) span.style.minWidth = "";
    for (const li of labelItems) li.style.left = li.style.top = "";
    for (const mark of marks.children) mark.style.cssText = "";
  }

  // Lays out the marked-up figure; false when it doesn't fit.
  function annotate() {
    stage.classList.add("is-annotated");
    // A: widen each token that has its own term to the term's width.
    const widths = new Map();
    for (const index of tokenNotes) {
      const span = tokenSpans(notes[index])[0];
      const want = labelItems[index].getBoundingClientRect().width + ALIGN_GAP;
      widths.set(span, Math.max(widths.get(span) || 0, want));
    }
    for (const [span, width] of widths) span.style.minWidth = `${Math.ceil(width)}px`;
    const style = getComputedStyle(pre);
    const preBox = pre.getBoundingClientRect();
    const contentRight = preBox.right - parseFloat(style.paddingRight) - parseFloat(style.borderRightWidth) + 0.5;
    const visible = [...codeEl.querySelectorAll("[data-token]")].filter((s) => s.textContent.trim());
    if (!visible.length) return true;
    if (visible.some((s) => s.getBoundingClientRect().right > contentRight)) return false;
    const box = stage.getBoundingClientRect();
    const codeRight = Math.max(...visible.map((s) => s.getBoundingClientRect().right)) - box.left;

    // A and B, one line at a time from the top (each line's marks push the
    // lines below it down).
    for (const line of lines) {
      const here = (i) => lineEl(notes[i]) === line;
      const lineTokens = tokenNotes.filter(here);
      const lineRanges = rangeNotes.filter(here);
      if (!lineTokens.length && !lineRanges.length) continue;
      const spans = [...line.querySelectorAll("[data-token]")].filter((s) => s.textContent.trim());
      const lineBottom = Math.max(...spans.map((s) => s.getBoundingClientRect().bottom)) - box.top;
      const nextY = new Map();
      let bottom = lineBottom;
      for (const index of lineTokens) {
        const r = tokenSpans(notes[index])[0].getBoundingClientRect();
        const li = labelItems[index];
        const w = li.getBoundingClientRect().width;
        const y = nextY.get(r.left) ?? lineBottom + 2;
        li.style.left = `${r.left + r.width / 2 - w / 2 - box.left}px`;
        li.style.top = `${y}px`;
        const height = li.getBoundingClientRect().height;
        nextY.set(r.left, y + height + 2);
        bottom = Math.max(bottom, y + height);
      }
      // Brackets, smallest first; each goes below anything it would touch.
      const placed = [];
      const overlaps = (a, b) => a.left < b.right + 4 && b.left < a.right + 4;
      for (const index of lineRanges) {
        const rects = tokenSpans(notes[index]).map((s) => s.getBoundingClientRect());
        const left = Math.min(...rects.map((r) => r.left)) - box.left;
        const right = Math.max(...rects.map((r) => r.right)) - box.left;
        const li = labelItems[index];
        const w = li.getBoundingClientRect().width;
        const height = li.getBoundingClientRect().height;
        // The term stays under the code, clear of the lanes at the right.
        const labelLeft = Math.max(0, Math.min((left + right) / 2 - w / 2, codeRight - w));
        const extent = { left: Math.min(left, labelLeft), right: Math.max(right, labelLeft + w) };
        const y = Math.max(bottom + 6, ...placed.filter((p) => overlaps(p, extent)).map((p) => p.bottom + 6));
        const bracket = marks.querySelector(`[data-index="${index}"]`);
        Object.assign(bracket.style, { left: `${left}px`, width: `${right - left}px`, top: `${y}px` });
        li.style.left = `${labelLeft}px`;
        li.style.top = `${y + 9}px`;
        placed.push({ ...extent, bottom: y + 9 + height });
      }
      const lowest = Math.max(bottom, ...placed.map((p) => p.bottom));
      line.style.paddingBottom = `${Math.ceil(lowest - lineBottom + 8)}px`;
    }

    // C: lanes right of the code. A structure goes outside every structure
    // it contains; structures on different lines share a lane.
    const lanes = [];
    const laneOf = new Map();
    const lineSpan = (i) => [lineOf(notes[i].start), lineOf(notes[i].end - 1)];
    for (const index of blockNotes) {
      const inner = blockNotes.filter((j) => laneOf.has(j) && contains(notes[index], notes[j]));
      let lane = inner.length ? Math.max(...inner.map((j) => laneOf.get(j))) + 1 : 0;
      const [from, to] = lineSpan(index);
      while (lanes[lane]?.some((j) => lineSpan(j)[0] <= to && from <= lineSpan(j)[1])) lane += 1;
      (lanes[lane] ||= []).push(index);
      laneOf.set(index, lane);
    }
    let x = codeRight + LANE_GAP;
    for (const lane of lanes) {
      const labelWidth = Math.max(...lane.map((i) => labelItems[i].getBoundingClientRect().width));
      for (const index of lane) {
        const spans = tokenSpans(notes[index]);
        const [from, to] = lineSpan(index);
        const top = lines[from - 1].getBoundingClientRect().top - box.top + 2;
        const lastLine = spans.filter((s) => lineOf(Number(analysis.tokens[Number(s.dataset.token)].start)) === to);
        const bottom = Math.max(...lastLine.map((s) => s.getBoundingClientRect().bottom)) - box.top - 2;
        Object.assign(marks.querySelector(`[data-index="${index}"]`).style, { left: `${x}px`, top: `${top}px`, height: `${bottom - top}px` });
        Object.assign(labelItems[index].style, { left: `${x + 14}px`, top: `${top - 2}px` });
      }
      x += 14 + labelWidth + LANE_GAP;
    }
    return x - LANE_GAP <= contentRight - box.left;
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
    figure.dataset.arrangement = "list";
  }

  // Laid out again when the width or text size changes (not when its own
  // marks change the figure's height).
  let frame = 0;
  let laidOutFor = "";
  function scheduleLayout() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const key = `${figure.clientWidth}/${getComputedStyle(document.documentElement).fontSize}/${document.fonts?.status}`;
      if (key === laidOutFor) return;
      laidOutFor = key;
      layout();
    });
  }
  if (typeof ResizeObserver === "function") new ResizeObserver(scheduleLayout).observe(figure);
  window.addEventListener("resize", scheduleLayout);
  document.fonts?.ready?.then(scheduleLayout);

  return { element: figure, layout, select, notes, analysis };
}
