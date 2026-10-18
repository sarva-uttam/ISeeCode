// Lessons view: the lesson list for the selected language and one lesson at
// a time, with annotated examples, theory and a "Try it in the editor"
// action that goes through the normal source pipeline.

import { getLanguage, runAvailability } from "../catalogues/index.js";
import { getLesson, listLessons } from "../content/lessons/index.js";
import { createLessonFigure } from "./lessonFigure.js";
import { clear, h, paragraph, renderSegments } from "./render.js";

export function createLessonsView({ root, getLanguageId, onTry, onBack }) {
  const list = root.querySelector("#lessonList");
  const body = root.querySelector("#lessonBody");
  const heading = root.querySelector("#lessonsHeading");
  let currentId = "variables";
  let figures = [];

  function renderList() {
    clear(list);
    for (const lesson of listLessons(getLanguageId())) {
      list.append(
        h(
          "li",
          {},
          h("button", {
            type: "button",
            class: "lesson-link",
            "aria-current": lesson.id === currentId ? "true" : null,
            onclick: () => open(lesson.id, { focus: true }),
            text: lesson.title,
          })
        )
      );
    }
  }

  function renderLesson({ focus = false } = {}) {
    const languageId = getLanguageId();
    const lesson = getLesson(languageId, currentId);
    const label = getLanguage(languageId).label;
    heading.textContent = `Lessons · ${label}`;
    clear(body);
    figures = [];
    if (!lesson) {
      body.append(h("p", { text: "This lesson is not available for this language yet." }));
      return;
    }
    const title = h("h3", { id: "lessonTitle", tabindex: "-1", text: lesson.title });
    body.append(title, ...lesson.intro.map((p) => paragraph(p)));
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
    const section = (s) =>
      h(
        "section",
        { class: "lesson-section" },
        h("h4", { text: s.heading }),
        ...(s.body || []).map((p) => paragraph(p)),
        s.steps ? h("ol", { class: "lesson-steps" }, ...s.steps.map((step) => h("li", {}, renderSegments(step)))) : null,
        s.table ? table(s.table) : null
      );
    for (const example of lesson.examples) {
      const figure = createLessonFigure({ languageId, example });
      figures.push(figure);
      body.append(figure.element, ...(example.after || []).map(section));
    }
    body.append(...lesson.sections.map(section));
    body.append(
      h(
        "div",
        { class: "lesson-actions" },
        h("button", { type: "button", class: "primary-btn", onclick: () => onTry(lesson.tryCode, lesson.languageId), text: "Try it in the editor" }),
        h("button", { type: "button", class: "secondary-btn", onclick: onBack, text: "Back to editor" })
      ),
      // Figures are explanations, never recordings of a run; say what Run can do here.
      h("p", { class: "muted small lesson-execution-note" }, renderSegments([runAvailability(languageId).available
        ? "The figures explain what the code would do; they are not recorded executions. Use Try it, then Run in the editor, to execute supported code."
        : `The figures explain what the code would do; they are not recorded executions. Running ${label} code is not available in ISeeCode yet.`])),
      h("p", { class: "muted small" }, renderSegments([`Lesson content is written for ${label}. Switch language from Languages to see the same lesson in another language.`]))
    );
    requestAnimationFrame(() => figures.forEach((f) => f.layout()));
    if (focus) title.focus();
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
