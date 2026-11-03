// Lessons view (R2): a course sidebar (the selected language's lessons by
// short numbered name, and Back to workspace) and one lesson at a time: a
// breadcrumb and position, the full title, the goal and prerequisite, the
// annotated examples with their meaning and (expandable) part-by-part
// theory, the lesson's further theory, common mistakes, the complete Try it
// program and previous/next. Try it goes through the normal source pipeline.
// The current lesson's main headings are listed as topics under it in the
// sidebar (an expandable list; choosing one scrolls to it).

import { analyzeSource } from "../analysis/analyze.js";
import { getLanguage, runAvailability } from "../catalogues/index.js";
import { toPlainText } from "../catalogues/shared/text.js";
import { getLesson, listLessons } from "../content/lessons/index.js";
import { createLessonFigure } from "./lessonFigure.js";
import { clear, h, paragraph, renderCode, renderSegments } from "./render.js";
import { hideTip } from "./termTip.js";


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

// The same chevron as the header's menus.
function chevron() {
  const ns = "http://www.w3.org/2000/svg";
  const icon = document.createElementNS(ns, "svg");
  for (const [k, v] of Object.entries({ class: "chevron", viewBox: "0 0 16 16", "aria-hidden": "true", focusable: "false" })) icon.setAttribute(k, v);
  const path = document.createElementNS(ns, "path");
  for (const [k, v] of Object.entries({ d: "M4 6l4 4 4-4", fill: "none", stroke: "currentColor", "stroke-width": "1.8", "stroke-linecap": "round", "stroke-linejoin": "round" })) path.setAttribute(k, v);
  icon.append(path);
  return icon;
}

// The lesson's topics, for the sidebar: its main headings in page order
// (each example with a heading, the further theory, common mistakes, Try
// it). Ids come from the lesson id and each part's place in the lesson data,
// never from heading text, so two headings with the same words still get
// different targets.
function topicsOf(lesson) {
  const id = (part) => `lesson-${lesson.id}-${part}`;
  const topics = [];
  lesson.examples.forEach((example, i) => {
    if (example.heading) topics.push({ id: id(`example-${i + 1}`), label: example.heading });
  });
  lesson.sections.forEach((s, i) => {
    if (!isTryIt(s)) topics.push({ id: id(`section-${i + 1}`), label: s.heading, section: s });
  });
  // Mistakes come after the rest of the theory on the page.
  topics.sort((a, b) => Number(Boolean(a.section && isMistakes(a.section))) - Number(Boolean(b.section && isMistakes(b.section))));
  topics.push({ id: id("try"), label: "Try it" });
  return topics;
}

// getPractice(): the inline practice (R6, lessonPractice.js), once the app
// has created it (its "Try it here" goes in each runnable lesson's Try it).
// The catalogue's language (language checkpoint, 3 November 2026): Lessons
// keeps its own, taken from the active document on entering Lessons and
// changed by choosing a language here (selectLanguage) or by Back/Forward
// between those choices (restore). Neither relabels or replaces a document;
// the workspace's own language handling is app.js's. onLanguageShown tells
// the app which language is on screen (for the page's accent).
// onPlace hears every lesson opened, so the app can keep the history
// entry's record of the place current.
export function createLessonsView({ root, getLanguageId, onTry, onBack, getPractice = () => null, onLanguageShown = () => {}, onPlace = () => {} }) {
  const list = root.querySelector("#lessonList");
  const body = root.querySelector("#lessonBody");
  const heading = root.querySelector("#lessonsHeading");
  const meta = root.querySelector("#lessonsMeta");
  const nav = root.querySelector(".lesson-nav");
  const resumeLine = root.querySelector("#lessonResume");
  const resumeButton = root.querySelector("#lessonResumeBtn");
  const resumeNote = root.querySelector("#lessonResumeNote");
  let languageId = getLanguageId();
  // The first lesson the language's catalogue lists (never a fixed index).
  const firstLesson = (id = languageId) => listLessons(id)[0]?.id || "code-structure";
  let currentId = firstLesson();
  function setShown(id) {
    languageId = id;
    root.dataset.language = id;
    onLanguageShown(id);
  }
  // Where the learner was when they last left Lessons (this page load
  // only): { languageId, lessonId, topic, topicsOpen, scrollY }.
  let resumePoint = null;
  // The reading position: where the lesson last rested for REST_MS. The
  // header isn't sticky, so reaching its links means scrolling back to the
  // top first; that quick trip doesn't replace the place being read.
  const REST_MS = 2000;
  let resting = 0;
  let restTimer = 0;
  addEventListener("scroll", () => {
    if (root.hidden) return;
    clearTimeout(restTimer);
    restTimer = setTimeout(() => {
      if (!root.hidden) resting = window.scrollY;
    }, REST_MS);
  }, { passive: true });
  let figures = [];
  // The current lesson's topic list in the sidebar: whether it is expanded,
  // and the topic last chosen from it (cleared when leaving Lessons).
  let topicsOpen = false;
  let currentTopic = null;

  function renderList() {
    clear(list);
    for (const lesson of listLessons(languageId)) {
      const current = lesson.id === currentId;
      const link = h(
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
      );
      const full = current ? getLesson(languageId, lesson.id) : null;
      if (!full) {
        list.append(h("li", {}, link));
        continue;
      }
      // The current lesson: a disclosure button for its topics, and the
      // topics as short links that scroll to their heading.
      const topics = topicsOf(full);
      const toggle = h(
        "button",
        {
          type: "button",
          class: "lesson-topics-toggle",
          "aria-expanded": String(topicsOpen),
          "aria-controls": "lessonTopics",
          "aria-label": `Topics in ${lesson.short}`,
          title: "Topics in this lesson",
          onclick: () => {
            topicsOpen = !topicsOpen;
            toggle.setAttribute("aria-expanded", String(topicsOpen));
            topicList.hidden = !topicsOpen;
          },
        },
        chevron()
      );
      const topicList = h(
        "ul",
        { class: "lesson-topics", id: "lessonTopics", "aria-label": `Topics in ${lesson.short}`, hidden: !topicsOpen },
        topics.map((topic) =>
          h(
            "li",
            {},
            h("button", {
              type: "button",
              class: "lesson-topic",
              "aria-current": topic.id === currentTopic ? "true" : null,
              dataset: { topic: topic.id },
              text: topic.label,
              onclick: () => goToTopic(topic.id),
            })
          )
        )
      );
      list.append(h("li", { class: "is-current" }, h("div", { class: "lesson-link-row" }, link, toggle), topicList));
    }
  }

  // Scrolls to a topic's heading (clear of the top of the window, see
  // lessons.css) and moves focus there, so reading continues from it.
  function goToTopic(id) {
    const heading = body.querySelector(`#${id}`);
    if (!heading) return;
    currentTopic = id;
    for (const button of list.querySelectorAll(".lesson-topic")) {
      if (button.dataset.topic === id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    heading.scrollIntoView({ block: "start" });
    heading.focus({ preventScroll: true });
    resting = window.scrollY;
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
    const lesson = getLesson(languageId, currentId);
    const lessons = listLessons(languageId);
    const position = lessons.findIndex((l) => l.id === currentId);
    const label = getLanguage(languageId).label;
    heading.textContent = `${label} lessons`;
    meta.textContent = `${lessons.length} lessons`;
    // The example shown so far is left: its run (if any) stops.
    getPractice()?.leave();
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
    const topicIds = new Map(topicsOf(lesson).map((topic) => [topic.section || topic.label, topic.id]));
    lesson.examples.forEach((example, i) => {
      const figure = createLessonFigure({ languageId, example });
      figures.push(figure);
      const figureHeading = figure.element.querySelector(".figure-heading");
      if (figureHeading) Object.assign(figureHeading, { id: `lesson-${lesson.id}-example-${i + 1}`, tabIndex: -1 });
      body.append(figure.element, ...(example.after || []).map((s) => section(s, { level: "h3" })));
    });

    // Further theory, then common mistakes, then Try it. Each heading is a
    // topic in the sidebar.
    const theory = lesson.sections.filter((s) => !isMistakes(s) && !isTryIt(s));
    const mistakes = lesson.sections.filter(isMistakes);
    const tryNotes = lesson.sections.filter(isTryIt);
    const withTopic = (el, s) => {
      Object.assign(el.querySelector("h2"), { id: topicIds.get(s), tabIndex: -1 });
      return el;
    };
    body.append(...theory.map((s) => withTopic(section(s), s)));
    body.append(...mistakes.map((s) => withTopic(section(s, { className: "lesson-mistakes" }), s)));

    const tryAnalysis = analyzeSource({ languageId, source: lesson.tryCode });
    const practice = getPractice()?.section(languageId, { id: lesson.id, short: lessons[position]?.short || lesson.title }) || null;
    body.append(
      h(
        "section",
        { class: "lesson-try", "aria-labelledby": `lesson-${lesson.id}-try` },
        h("h2", { id: `lesson-${lesson.id}-try`, tabindex: "-1", text: "Try it" }),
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
          ? practice
            ? "The figures explain what the code would do. They are not recordings of a real run. To run the code, use Try it here below, or press Try it in the editor, then Run."
            : "The figures explain what the code would do. They are not recordings of a real run. To run the code, press Try it in the editor, then Run."
          : `The figures explain what the code would do. They are not recordings of a real run. Running ${label} code is not available in ISeeCode yet. You can edit this example in the workspace with Try it in the editor.`])),
        practice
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
      h("p", { class: "muted small lesson-language-note" }, renderSegments([`This lesson is written for ${label}. To read it in another language, choose one from Languages at the top of the page.`]))
    );
    requestAnimationFrame(() => figures.forEach((f) => f.layout()));
    if (focus) {
      title.focus();
      root.closest("main")?.scrollIntoView?.({ block: "start" });
      window.scrollTo(0, 0);
    }
  }

  function open(id, options = {}) {
    resting = 0;
    // Another lesson starts with its topics closed and none chosen.
    if (id && id !== currentId) {
      topicsOpen = false;
      currentTopic = null;
    }
    if (id) currentId = id;
    renderList();
    renderLesson(options);
    onPlace({ languageId, lessonId: currentId });
  }

  // Resume: shown only when the learner left somewhere other than the very
  // start of the first lesson.
  function renderResume() {
    if (!resumePoint) {
      resumeLine.hidden = true;
      return;
    }
    const { languageId, lessonId } = resumePoint;
    const name = listLessons(languageId).find((l) => l.id === lessonId)?.short || lessonId;
    resumeNote.textContent = `Go back to ${name} (${getLanguage(languageId).label}), where you were reading.`;
    resumeLine.hidden = false;
  }

  // Back to the place remembered by leave(): language, lesson, topic list
  // and reading position. It changes nothing in the workspace except the
  // selected language.
  resumeButton.addEventListener("click", () => {
    const point = resumePoint;
    if (!point) return;
    resumePoint = null;
    currentId = point.lessonId;
    // The catalogue's language only: the active document keeps its own.
    if (point.languageId !== languageId) setShown(point.languageId);
    topicsOpen = point.topicsOpen;
    currentTopic = point.topic;
    renderList();
    renderLesson();
    renderResume();
    const title = body.querySelector("#lessonTitle");
    title?.focus({ preventScroll: true });
    // After the figures' layout (which sets their heights).
    requestAnimationFrame(() => requestAnimationFrame(() => {
      window.scrollTo(0, point.scrollY);
      resting = point.scrollY;
    }));
  });

  return {
    open,
    // Coming back to Lessons from another page: the start of the first
    // lesson in the selected language, with the sidebar at the top and
    // nothing selected or expanded (Resume returns to the earlier place).
    enter() {
      setShown(getLanguageId());
      currentId = firstLesson();
      topicsOpen = false;
      currentTopic = null;
      renderList();
      renderLesson({ focus: true });
      resting = 0;
      if (nav) nav.scrollTop = 0;
      renderResume();
    },
    // Leaving Lessons: remember the place (while it is still shown, so the
    // scroll position is real) unless it is just the untouched start.
    leave() {
      clearTimeout(restTimer);
      const point = { languageId, lessonId: currentId, topic: currentTopic, topicsOpen, scrollY: window.scrollY > 0 ? window.scrollY : resting };
      const atStart = point.lessonId === firstLesson() && point.scrollY < 120 && !point.topic;
      if (!atStart) resumePoint = point;
      hideTip();
      topicsOpen = false;
      currentTopic = null;
      // Leaving Lessons stops an example's run (never a workspace run).
      getPractice()?.leave();
    },
    refresh: () => open(currentId),
    // A language chosen while reading (the header's Languages): that
    // language's first lesson, from the top, focused on its title. The
    // language already shown changes nothing. Returns whether it changed.
    selectLanguage(id) {
      if (id === languageId) return false;
      setShown(id);
      resting = 0;
      open(firstLesson(id), { focus: true });
      if (nav) nav.scrollTop = 0;
      return true;
    },
    // Back/Forward to an earlier choice: that language and lesson, as they
    // were recorded (a lesson the catalogue no longer has falls back to the
    // language's first). Never counts as choosing a language.
    restore({ languageId: id, lessonId }) {
      if (!listLessons(id).length) return;
      if (id !== languageId) setShown(id);
      const known = listLessons(id).some((l) => l.id === lessonId);
      resting = 0;
      open(known ? lessonId : firstLesson(id), { focus: true });
      if (nav) nav.scrollTop = 0;
    },
    get place() {
      return { languageId, lessonId: currentId };
    },
    get languageId() {
      return languageId;
    },
    get figures() {
      return figures;
    },
  };
}
