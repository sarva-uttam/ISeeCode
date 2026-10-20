// Lessons view (R2): a course sidebar (the selected language's lessons by
// short numbered name, and Back to workspace) and one lesson at a time: a
// breadcrumb and position, the full title, the goal and prerequisite, the
// annotated examples with their meaning and (expandable) part-by-part
// theory, the lesson's further theory, common mistakes, the complete Try it
// program and previous/next. Try it goes through the normal source pipeline.

import { analyzeSource } from "../analysis/analyze.js";
import { getLanguage, runAvailability } from "../catalogues/index.js";
import { toPlainText } from "../catalogues/shared/text.js";
import { getLesson, listLessons } from "../content/lessons/index.js";
import { createLessonFigure } from "./lessonFigure.js";
import { clear, h, paragraph, renderCode, renderSegments } from "./render.js";


// Intro paragraphs that state the goal or what to know first become a short
// brief; the label is shown separately, the rest of the text unchanged.
const BRIEF = [
  ["Goal:", "Goal"],
  ["Before you start:", "Before you start"],
];

function briefItem(segments) {
  const text = toPlainText(segments);
  const found = BRIEF.find(([prefix]) => text.startsWith(prefix));
  if (!found) return null;
  const [prefix, label] = found;
  const rest = [...segments];
  rest[0] = String(rest[0]).slice(prefix.length).trimStart();
  return { label, rest };
}

const isMistakes = (s) => /^common mistakes/i.test(s.heading);
const isTryIt = (s) => /^try it/i.test(s.heading);

export function createLessonsView({ root, getLanguageId, onTry, onBack }) {
  const list = root.querySelector("#lessonList");
  const body = root.querySelector("#lessonBody");
  const heading = root.querySelector("#lessonsHeading");
  const meta = root.querySelector("#lessonsMeta");
  let currentId = "variables";
  let figures = [];

  function renderList() {
    clear(list);
    for (const lesson of listLessons(getLanguageId())) {
      const current = lesson.id === currentId;
      list.append(
        h(
          "li",
          {},
          h(
            "button",
            {
              type: "button",
              class: "lesson-link",
              "aria-current": current ? "page" : null,
              title: lesson.title,
              // The name starts with the visible short name and gives the full
              // title ("Variables: declaration and initialization").
              "aria-label": lesson.title.startsWith(lesson.short) ? lesson.title : `${lesson.short}: ${lesson.title}`,
              onclick: () => open(lesson.id, { focus: true }),
            },
            h("span", { class: "lesson-link-number", "aria-hidden": "true" }),
            h("span", { class: "lesson-link-name", text: lesson.short })
          )
        )
      );
    }
  }

  // A small table: a caption, column headings, and rows whose first cell
  // heads the row (for example, which argument goes to which parameter).
  const table = (t) =>
    h(
      "div",
      { class: "lesson-table-wrap" },
      h(
        "table",
        { class: "lesson-table" },
        h("caption", {}, renderSegments(t.caption)),
        h("thead", {}, h("tr", {}, ...t.head.map((cell) => h("th", { scope: "col" }, renderSegments(cell))))),
        h("tbody", {}, ...t.rows.map((row) => h("tr", {}, h("th", { scope: "row" }, renderSegments(row[0])), ...row.slice(1).map((cell) => h("td", {}, renderSegments(cell))))))
      )
    );

  // A section may end with numbered steps (a teaching walkthrough) or a table.
  const section = (s, { level = "h2", className = "" } = {}) =>
    h(
      "section",
      { class: `lesson-section${className ? ` ${className}` : ""}` },
      h(level, { text: s.heading }),
      ...(s.body || []).map((p) => paragraph(p)),
      s.steps ? h("ol", { class: "lesson-steps" }, ...s.steps.map((step) => h("li", {}, renderSegments(step)))) : null,
      s.table ? table(s.table) : null
    );

  function renderLesson({ focus = false } = {}) {
    const languageId = getLanguageId();
    const lesson = getLesson(languageId, currentId);
    const lessons = listLessons(languageId);
    const position = lessons.findIndex((l) => l.id === currentId);
    const label = getLanguage(languageId).label;
    heading.textContent = `${label} lessons`;
    meta.textContent = `${lessons.length} lessons`;
    clear(body);
    figures = [];
    if (!lesson) {
      body.append(h("p", { text: "This lesson is not available for this language yet." }));
      return;
    }

    // Breadcrumb and position, then the title.
    const title = h("h1", { id: "lessonTitle", tabindex: "-1", text: lesson.title });
    body.append(
      h(
        "div",
        { class: "lesson-head" },
        h(
          "nav",
          { class: "breadcrumb", "aria-label": "Breadcrumb" },
          h(
            "ol",
            {},
            h("li", {}, "Lessons"),
            h("li", {}, `${label}`),
            h("li", { "aria-current": "page" }, lessons[position]?.short || lesson.title)
          )
        ),
        h("p", { class: "lesson-position", text: `Lesson ${position + 1} of ${lessons.length}` })
      ),
      title
    );

    // Goal and prerequisite as a brief; the rest of the intro as prose.
    const brief = [];
    const prose = [];
    for (const p of lesson.intro) {
      const item = briefItem(p);
      if (item) brief.push(item);
      else prose.push(p);
    }
    if (brief.length) {
      body.append(
        h(
          "dl",
          { class: "lesson-brief" },
          ...brief.flatMap(({ label: term, rest }) => [h("dt", { text: term }), h("dd", {}, renderSegments(rest))])
        )
      );
    }
    if (prose.length) body.append(h("div", { class: "lesson-intro" }, ...prose.map((p) => paragraph(p))));

    // The examples, each with the sections that belong right after it.
    for (const example of lesson.examples) {
      const figure = createLessonFigure({ languageId, example });
      figures.push(figure);
      body.append(figure.element, ...(example.after || []).map((s) => section(s, { level: "h3" })));
    }

    // Further theory, then common mistakes, then Try it.
    const theory = lesson.sections.filter((s) => !isMistakes(s) && !isTryIt(s));
    const mistakes = lesson.sections.filter(isMistakes);
    const tryNotes = lesson.sections.filter(isTryIt);
    body.append(...theory.map((s) => section(s)));
    body.append(...mistakes.map((s) => section(s, { className: "lesson-mistakes" })));

    const tryAnalysis = analyzeSource({ languageId, source: lesson.tryCode });
    body.append(
      h(
        "section",
        { class: "lesson-try", "aria-labelledby": "lessonTryTitle" },
        h("h2", { id: "lessonTryTitle", text: "Try it" }),
        ...tryNotes.flatMap((s) => [
          ...(s.heading.toLowerCase() === "try it" ? [] : [h("h3", { text: s.heading })]),
          ...(s.body || []).map((p) => paragraph(p)),
          s.steps ? h("ol", { class: "lesson-steps" }, ...s.steps.map((step) => h("li", {}, renderSegments(step)))) : null,
        ]),
        h("p", { class: "lesson-try-intro", text: "The complete program, ready to open in the editor:" }),
        h("pre", { class: "lesson-try-code", role: "region", tabindex: "0", "aria-label": `${label} program` }, h("code", {}, renderCode(tryAnalysis, 0, lesson.tryCode.length, { linkable: false }))),
        h(
          "div",
          { class: "lesson-actions" },
          h("button", { type: "button", class: "primary-btn", onclick: () => onTry(lesson.tryCode, lesson.languageId), text: "Try it in the editor" })
        ),
        // Figures are explanations, never recordings of a run; say what Run can do here.
        h("p", { class: "muted small lesson-execution-note" }, renderSegments([runAvailability(languageId).available
          ? "The figures explain what the code would do; they are not recorded executions. Use Try it, then Run in the editor, to execute supported code."
          : `The figures explain what the code would do; they are not recorded executions. Running ${label} code is not available in ISeeCode yet.`]))
      )
    );

    // Previous and next.
    const previous = lessons[position - 1];
    const next = lessons[position + 1];
    body.append(
      h(
        "nav",
        { class: "lesson-pager", "aria-label": "Previous and next lesson" },
        previous
          ? h("button", { type: "button", class: "secondary-btn pager-prev", onclick: () => open(previous.id, { focus: true }) }, h("span", { class: "pager-dir", text: "Previous" }), h("span", { class: "pager-name", text: previous.short }))
          : h("span"),
        next
          ? h("button", { type: "button", class: "secondary-btn pager-next", onclick: () => open(next.id, { focus: true }) }, h("span", { class: "pager-dir", text: "Next" }), h("span", { class: "pager-name", text: next.short }))
          : h("button", { type: "button", class: "secondary-btn pager-next", onclick: onBack }, h("span", { class: "pager-dir", text: "Done" }), h("span", { class: "pager-name", text: "Back to workspace" }))
      ),
      h("p", { class: "muted small lesson-language-note" }, renderSegments([`Lesson content is written for ${label}. Choose another language with the language menu at the top right to see the same lesson in that language.`]))
    );
    requestAnimationFrame(() => figures.forEach((f) => f.layout()));
    if (focus) {
      title.focus();
      root.closest("main")?.scrollIntoView?.({ block: "start" });
      window.scrollTo(0, 0);
    }
  }

  function open(id, options = {}) {
    if (id) currentId = id;
    renderList();
    renderLesson(options);
  }

  return {
    open,
    refresh: () => open(currentId),
    get figures() {
      return figures;
    },
  };
}
