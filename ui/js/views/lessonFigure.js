// An annotated code example: real code text, numbered labels below it, and
// SVG arrows from each label to its token. Arrows are recomputed from live
// element positions whenever the figure resizes (zoom, font size, wrapping,
// responsive layout), so they stay anchored to the right text.
//
// The SVG is decorative (aria-hidden). The labels are buttons in reading
// order and each names its code text, so the same mapping is available
// without arrows or colour.

import { analyzeSource } from "../analysis/analyze.js";
import { resolveAnnotations } from "../content/lessons/resolve.js";
import { h, renderCode, renderSegments } from "./render.js";

const SVG_NS = "http://www.w3.org/2000/svg";
let figureCount = 0;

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

  const codeEl = h("code", {}, renderCode(analysis, 0, analysis.source.length));
  const pre = h("pre", { class: "lesson-code", "aria-label": `${analysis.languageLabel} example` }, codeEl);
  const arrows = svg("svg", { class: "lesson-arrows", "aria-hidden": "true", focusable: "false" });
  const defs = svg("defs", {});
  const marker = svg("marker", { id: `${id}-head`, viewBox: "0 0 10 10", refX: "8", refY: "5", markerWidth: "7", markerHeight: "7", orient: "auto-start-reverse" });
  marker.append(svg("path", { d: "M 0 0 L 10 5 L 0 10 z", class: "arrow-head" }));
  defs.append(marker);
  arrows.append(defs);

  const labels = h("ol", { class: "lesson-labels", "aria-label": "Labelled parts of the example" });
  const theory = h("ol", { class: "lesson-theory" });

  notes.forEach((note, index) => {
    const button = h(
      "button",
      {
        type: "button",
        class: `lesson-label role-${note.role}`,
        "aria-pressed": "false",
        "aria-controls": `${id}-t${index}`,
        dataset: { index: String(index), tokens: note.tokens.join(",") },
        onclick: () => select(index),
      },
      h("span", { class: "label-number", text: String(note.number) }),
      h("code", { class: `role-${note.role}`, text: note.text }),
      h("span", { class: "label-text", text: note.label })
    );
    labels.append(h("li", {}, button));
    theory.append(
      h(
        "li",
        { id: `${id}-t${index}`, class: "theory-item", dataset: { index: String(index) } },
        h("p", { class: "theory-head" }, h("span", { class: "label-number", text: String(note.number) }), h("code", { class: `ref role-${note.role}`, text: note.text }), " ", h("strong", { text: note.label })),
        note.term ? h("p", { class: "theory-term", text: note.term }) : null,
        note.theory ? h("p", {}, renderSegments(note.theory)) : null
      )
    );
  });

  const stage = h("div", { class: "lesson-stage" }, pre, labels, arrows);
  const figure = h(
    "figure",
    { class: "lesson-figure", dataset: { language: languageId } },
    stage,
    example.caption ? h("figcaption", {}, renderSegments(example.caption)) : null,
    h("h4", { class: "theory-title", text: "What each part is" }),
    theory
  );

  function tokenSpans(note) {
    return note.tokens.map((t) => codeEl.querySelector(`[data-token="${t}"]`)).filter(Boolean);
  }

  function select(index) {
    selected = selected === index ? -1 : index;
    labels.querySelectorAll(".lesson-label").forEach((b, i) => {
      b.setAttribute("aria-pressed", String(i === selected));
      b.classList.toggle("is-selected", i === selected);
    });
    theory.querySelectorAll(".theory-item").forEach((t, i) => t.classList.toggle("is-selected", i === selected));
    codeEl.querySelectorAll(".tok").forEach((t) => t.classList.remove("is-linked"));
    if (selected >= 0) tokenSpans(notes[selected]).forEach((t) => t.classList.add("is-linked"));
    arrows.querySelectorAll(".arrow").forEach((a, i) => a.classList.toggle("is-selected", i === selected));
    if (selected >= 0) theory.children[selected]?.scrollIntoView?.({ block: "nearest" });
    onSelect?.(selected);
  }

  // Arrow from the top-centre of a label to the bottom-centre of the first
  // line of its target text.
  function layout() {
    const box = stage.getBoundingClientRect();
    if (!box.width) return;
    arrows.setAttribute("width", String(box.width));
    arrows.setAttribute("height", String(box.height));
    arrows.setAttribute("viewBox", `0 0 ${box.width} ${box.height}`);
    arrows.querySelectorAll(".arrow").forEach((a) => a.remove());
    notes.forEach((note, index) => {
      const spans = tokenSpans(note);
      const button = labels.children[index]?.firstElementChild;
      if (!spans.length || !button) return;
      const firstLine = spans.filter((s) => Math.abs(s.getBoundingClientRect().top - spans[0].getBoundingClientRect().top) < 2);
      const left = Math.min(...firstLine.map((s) => s.getBoundingClientRect().left));
      const right = Math.max(...firstLine.map((s) => s.getBoundingClientRect().right));
      const bottom = Math.max(...firstLine.map((s) => s.getBoundingClientRect().bottom));
      const target = { x: (left + right) / 2 - box.left, y: bottom - box.top + 2 };
      const b = button.getBoundingClientRect();
      const start = { x: b.left + b.width / 2 - box.left, y: b.top - box.top - 1 };
      const midY = (start.y + target.y) / 2;
      const path = svg("path", {
        class: `arrow role-${note.role}${index === selected ? " is-selected" : ""}`,
        d: `M ${start.x} ${start.y} C ${start.x} ${midY}, ${target.x} ${midY}, ${target.x} ${target.y}`,
        "marker-end": `url(#${id}-head)`,
        "data-index": String(index),
        "data-x": target.x.toFixed(1),
        "data-y": target.y.toFixed(1),
      });
      arrows.append(path);
    });
  }

  let frame = 0;
  function scheduleLayout() {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(layout);
  }
  if (typeof ResizeObserver === "function") {
    const observer = new ResizeObserver(scheduleLayout);
    observer.observe(stage);
    observer.observe(pre);
    observer.observe(labels);
  }
  window.addEventListener("resize", scheduleLayout);
  document.fonts?.ready?.then(scheduleLayout);

  return { element: figure, layout, select, notes, analysis };
}
