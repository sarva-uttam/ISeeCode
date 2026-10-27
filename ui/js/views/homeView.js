// Home (HOME-SCROLL-JOURNEY, revised; earlier layouts R5–HOME-COMPANION):
// the site's root URL. The static text is in index.html; this module adds
// the parts that must stay true to the app or respond to the visitor:
// - the mode choices on the eye (Normal available; Kiddy and Pro only
//   described, with their status);
// - the lesson topics around the brain, one explained at a time, with
//   Variables drawn by the lessons' own figure renderer;
// - the language slider and the sentence under it, from the language
//   registry; choosing a language opens the workspace with it (app.js
//   decides how, without replacing any code);
// - the journey (journey/journey.js), started while Home is shown and
//   released when it is left.
// Nothing here loads a runtime.

import { LANGUAGES } from "../catalogues/index.js";
import { lessonShortTitle } from "../content/lessons/index.js";
import { createJourney } from "./journey/journey.js";
import { LANGUAGE_LOGOS } from "./languageLogos.js";
import { createLessonFigure } from "./lessonFigure.js";
import { clear, h } from "./render.js";

const listOf = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

// A plain click is handled in the page; a modified one (new tab or window)
// is left to the browser.
const plainClick = (event) => !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0);

const reducedMotion = () => document.documentElement.dataset.motion === "reduce";

// --- Modes ---------------------------------------------------------------------

// What each mode is and its status, in the owner's words. Kiddy's and Pro's
// points say they are planned or proposed; no dates, prices, or buttons
// that would suggest a planned mode can be used. Normal's languages come
// from the registry, so they stay true.
const runnable = listOf(LANGUAGES.filter((l) => l.capabilities.run).map((l) => l.label));
const MODES = [
  { id: "normal", name: "Normal", status: "Available", points: ["Plain-English explanations.", `Run ${runnable}.`, "Lessons and work saved in this browser."], action: "Open workspace" },
  { id: "kiddy", name: "Kiddy", status: "In development", points: ["Planned guided activities.", "Planned visual learning.", "Planned voice support."] },
  { id: "pro", name: "Pro", status: "Concept", points: ["Proposed deeper explanations.", "Proposed advanced workflows."] },
];

function setUpModes(root, { onOpenWorkspace }) {
  const ring = root.querySelector("#modeRing");
  const options = [...ring.querySelectorAll(".mode-option")];
  const centre = root.querySelector("#modeCentre");
  const centreName = root.querySelector("#modeCentreName");
  const details = root.querySelector("#modeDetails");
  let selected = 0;

  // The selected mode's description, always shown beside the eye.
  function renderDetails() {
    const mode = MODES[selected];
    clear(details);
    details.append(
      h("h3", { id: "modeDetailsTitle" }, mode.name, " ", h("span", { class: `mode-status${mode.id === "normal" ? " is-available" : ""}`, text: mode.status })),
      h("ul", {}, mode.points.map((point) => h("li", { text: point })))
    );
    if (mode.action) {
      details.append(
        h(
          "p",
          { class: "mode-action" },
          h("a", {
            class: "primary-btn",
            href: "#/workspace",
            text: mode.action,
            onclick: (event) => {
              if (!plainClick(event)) return;
              event.preventDefault();
              onOpenWorkspace();
            },
          })
        )
      );
    }
  }

  function select(index, { focus = false } = {}) {
    selected = (index + MODES.length) % MODES.length;
    options.forEach((option, i) => {
      option.setAttribute("aria-checked", String(i === selected));
      option.tabIndex = i === selected ? 0 : -1;
    });
    centreName.textContent = ` for ${MODES[selected].name}`;
    if (focus) options[selected].focus();
    renderDetails();
  }

  options.forEach((option, i) => option.addEventListener("click", () => select(i)));
  ring.addEventListener("keydown", (event) => {
    const moves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    if (event.key in moves) select(selected + moves[event.key], { focus: true });
    else if (event.key === "Home") select(0, { focus: true });
    else if (event.key === "End") select(MODES.length - 1, { focus: true });
    else return;
    event.preventDefault();
  });
  // Details, at the eye's centre, takes the reader to the description.
  centre.addEventListener("click", () => {
    details.focus({ preventScroll: true });
    if (!details.matches(":focus")) return;
    const box = details.getBoundingClientRect();
    if (box.top < 0 || box.bottom > innerHeight) details.scrollIntoView({ block: "nearest" });
  });
  renderDetails();
}

// --- Languages -----------------------------------------------------------------

const SLIDER_ORDER = ["python", "javascript", "csharp", "cpp"];

function setUpLanguages(root, { onChooseLanguage }) {
  const track = root.querySelector("#homeLanguages");
  const note = root.querySelector("#homeLanguageNote");
  const [previous, next] = root.querySelectorAll("[data-lang-step]");
  const languages = SLIDER_ORDER.map((id) => LANGUAGES.find((l) => l.id === id)).filter(Boolean);
  const runs = languages.filter((l) => l.capabilities.run);
  const explainedOnly = languages.filter((l) => !l.capabilities.run);

  clear(track);
  for (const language of languages) {
    const logo = h("span", { class: "lang-logo" });
    // A fixed, trusted SVG string (languageLogos.js), never data.
    logo.innerHTML = LANGUAGE_LOGOS[language.id] || "";
    track.append(
      h(
        "li",
        { class: "lang-item" },
        h(
          "button",
          { type: "button", class: "lang-card", dataset: { language: language.id }, onclick: () => onChooseLanguage(language.id) },
          logo,
          h("span", { class: "lang-name", text: language.label }),
          h("span", { class: `lang-support${language.capabilities.run ? " is-run" : ""}`, text: language.capabilities.run ? "Explain + Run" : "Explain only" })
        )
      )
    );
  }
  const sentences = [];
  if (runs.length) sentences.push(`${listOf(runs.map((l) => l.label))} can be explained and run here.`);
  if (explainedOnly.length) sentences.push(`${listOf(explainedOnly.map((l) => l.label))} can be explained; running it isn't available yet.`);
  note.textContent = sentences.join(" ");

  const cards = () => [...track.querySelectorAll(".lang-card")];
  function syncSteps() {
    const max = track.scrollWidth - track.clientWidth;
    previous.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
    track.parentElement.classList.toggle("is-scrollable", max > 1);
  }
  function stepBy(direction) {
    const card = track.querySelector(".lang-item");
    if (!card) return;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: direction * (card.getBoundingClientRect().width + gap), behavior: reducedMotion() ? "auto" : "smooth" });
  }
  previous.addEventListener("click", () => stepBy(-1));
  next.addEventListener("click", () => stepBy(1));
  track.addEventListener("scroll", syncSteps, { passive: true });
  // Left and Right move between the languages; the slider follows focus.
  track.addEventListener("keydown", (event) => {
    const list = cards();
    const at = list.indexOf(document.activeElement);
    if (at < 0) return;
    const to = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: list.length - 1 }[event.key];
    if (to === undefined || to < 0 || to >= list.length) return;
    event.preventDefault();
    list[to].focus();
    list[to].scrollIntoView({ block: "nearest", inline: "nearest", behavior: reducedMotion() ? "auto" : "smooth" });
  });
  if (typeof ResizeObserver === "function") new ResizeObserver(syncSteps).observe(track);
  return { sync: syncSteps };
}

// --- Lessons at the brain ------------------------------------------------------

// The lessons' first idea, drawn as a lesson figure would be: the
// catalogue's names for each part, with short theory.
const LESSON_EXAMPLE = {
  code: "age = 5",
  theoryTitle: "What each part is",
  annotate: [
    { id: "age", at: [0, 3], find: "age", theory: ["The name. Later lines use it to reach the value."] },
    { id: "equals", at: [4, 5], find: "=", theory: ["Makes the name on the left refer to the value on the right."] },
    { id: "five", at: [6, 7], find: "5", theory: ["The value, written directly in the code."] },
  ],
};

// Five of the real lessons (content/lessons; titles from the lesson
// list), each with a sentence saying what it covers and an example taken
// from its Python version. Variables is selected first, with the figure.
const LESSON_PREVIEWS = [
  { id: "code-structure", summary: "How lines, expressions, statements and blocks fit together.", code: "if score > 10:\n    level = 2\n    score = 0\nprint(level)" },
  { id: "variables", summary: "A variable is a name that refers to a value.", figure: true },
  { id: "conditions", summary: "A comparison works out to True or False, and if chooses what runs.", code: "age = 20\nadult = age >= 18" },
  { id: "loops", summary: "A loop writes an action once and repeats it.", code: "for n in range(1, 4):\n    print(n)" },
  { id: "functions", summary: "A function is a named piece of work: define it once, then call it.", code: "def add(a, b):\n    result = a + b\n    return result" },
];

function setUpLessons(root) {
  const list = root.querySelector("#lessonChips");
  const preview = root.querySelector("#lessonPreview");
  let selected = LESSON_PREVIEWS.findIndex((l) => l.figure);
  let figure = null;
  let figureContent = null;

  // The figure is made on the first visit and is in the page only while
  // Home is shown, so the Lessons view's figures are the only ones in the
  // page there.
  function figureElement() {
    if (!figureContent) {
      try {
        figure = createLessonFigure({ languageId: "python", example: LESSON_EXAMPLE });
        figureContent = figure.element;
      } catch {
        // The analysis didn't recognise the example: show the code as text.
        figureContent = h("pre", { class: "home-lesson-code" }, h("code", { text: LESSON_EXAMPLE.code }));
      }
    }
    return figureContent;
  }

  const chips = LESSON_PREVIEWS.map((lesson, i) => {
    const button = h("button", { type: "button", class: "lesson-chip", "aria-controls": "lessonPreview", onclick: () => select(i) }, lessonShortTitle(lesson.id));
    list.append(h("li", { class: "lesson-chip-item", dataset: { lesson: lesson.id } }, button));
    return button;
  });

  function render() {
    const lesson = LESSON_PREVIEWS[selected];
    chips.forEach((chip, i) => chip.setAttribute("aria-pressed", String(i === selected)));
    figureContent?.remove();
    clear(preview);
    preview.append(h("h3", { id: "lessonPreviewTitle", text: lessonShortTitle(lesson.id) }), h("p", { class: "lesson-preview-summary", text: lesson.summary }));
    if (lesson.figure) {
      preview.append(
        h("div", { class: "home-lesson", id: "homeLesson" }, figureElement()),
        h("p", { class: "home-lesson-explain" }, h("code", { text: "age" }), " is a name. This line makes it refer to the number ", h("code", { text: "5" }), ".")
      );
      figure?.layout();
    } else {
      preview.append(h("pre", { class: "home-lesson-code" }, h("code", { text: lesson.code })));
    }
  }

  function select(i) {
    selected = i;
    render();
  }

  return {
    // The figure needs to be visible to measure.
    show() {
      render();
    },
    hide() {
      figureContent?.remove();
    },
  };
}

export function createHomeView({ root, onChooseLanguage, onOpenWorkspace, onHelpTopic }) {
  for (const button of root.querySelectorAll("[data-home-help]")) button.addEventListener("click", () => onHelpTopic(button.dataset.homeHelp));
  setUpModes(root, { onOpenWorkspace });
  const lessons = setUpLessons(root);
  const languages = setUpLanguages(root, { onChooseLanguage });

  // A still picture that can't be loaded is hidden rather than shown
  // broken.
  for (const img of root.querySelectorAll(".scene-still")) img.addEventListener("error", () => (img.hidden = true), { once: true });

  // Home's place (the journey's stop and the scroll position) is kept on
  // its history entry, so Back and Forward return to it. Written when the
  // journey settles and once scrolling has settled, and only while the
  // address is still Home's (leaving by Back has already changed it).
  const atHome = () => location.hash === "" || location.hash === "#";
  function keepPlace() {
    clearTimeout(placeTimer);
    placeTimer = 0;
    if (!atHome() || !shown) return;
    const place = { homeY: Math.round(scrollY), homePlace: journey.place };
    if (history.state?.homeY !== place.homeY || history.state?.homePlace !== place.homePlace) history.replaceState({ ...(history.state || {}), ...place }, "");
  }
  let placeTimer = 0;
  const onScroll = () => {
    clearTimeout(placeTimer);
    placeTimer = setTimeout(keepPlace, 300);
  };

  const journey = createJourney({ root, onSettle: () => keepPlace() });
  let shown = false;
  // True in the frame Home is shown in: a link to one of its sections
  // then goes straight there (the visitor came from another view).
  let entering = false;

  return {
    // Shown: the lesson figure is laid out (it needs to be visible to
    // measure) and the journey starts (once: showing Home again doesn't
    // add another). restore: Back or Forward to Home returns to where it
    // was left ({ homeY, homePlace } from its history entry).
    show({ restore = null } = {}) {
      shown = true;
      entering = true;
      lessons.show();
      requestAnimationFrame(() => {
        if (!shown) return;
        languages.sync();
        journey.mount({ restoreY: restore?.homeY ?? null, restorePlace: restore?.homePlace ?? null });
        journey.relayout();
        requestAnimationFrame(() => (entering = false));
      });
      addEventListener("scroll", onScroll, { passive: true });
    },
    // Left: the journey's listeners, observers, downloads and frames are
    // released.
    hide() {
      if (placeTimer) keepPlace();
      shown = false;
      removeEventListener("scroll", onScroll);
      lessons.hide();
      journey.unmount();
    },
    // The Modes link: Home's Modes stop.
    goTo(id) {
      if (!shown) return;
      requestAnimationFrame(() => journey.goTo(id, { cut: entering }));
    },
  };
}
