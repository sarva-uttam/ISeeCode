// Home (HOME-COMPANION; earlier layouts R5–HOME-CHARACTER): the site's root
// URL. The static text is in index.html; this module adds the parts that
// must stay true to the app or respond to the visitor:
// - the mode wheel (Normal available; Kiddy and Pro only described, with
//   their status);
// - the language slider and the sentence under it, from the language
//   registry; choosing a language opens the workspace with it (app.js
//   decides how, without replacing any code);
// - the lesson example, drawn by the lessons' own figure renderer;
// - the travelling companion (companion/stage.js), started while Home is
//   shown and released when it is left.
// Nothing here loads a runtime.

import { LANGUAGES } from "../catalogues/index.js";
import { createCompanionStage } from "./companion/stage.js";
import { LANGUAGE_LOGOS } from "./languageLogos.js";
import { createLessonFigure } from "./lessonFigure.js";
import { clear, h } from "./render.js";

const listOf = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

// A plain click is handled in the page; a modified one (new tab or window)
// is left to the browser.
const plainClick = (event) => !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0);

const reducedMotion = () => document.documentElement.dataset.motion === "reduce";

// --- Modes ---------------------------------------------------------------------

// What each mode is and its status, from the owner's plans
// (kid-mode/README.md for Kiddy; Pro has no specification yet). No dates,
// prices or features that haven't been decided, and no button that would
// suggest a planned mode can be used.
const MODES = [
  {
    id: "normal",
    name: "Normal",
    status: "Available",
    text: "The full workspace: write code, read what each part means, and run Python, JavaScript and C#.",
    action: "Open workspace",
  },
  {
    id: "kiddy",
    name: "Kiddy",
    status: "In development",
    text: "A guided mode for young children learning with a parent. It isn't available yet.",
    listTitle: "Planned features",
    list: ["Short, picture-led steps", "Tools introduced one at a time, through tutorials", "Brief, friendly feedback", "Guidance for the parent"],
  },
  {
    id: "pro",
    name: "Pro",
    status: "Concept",
    text: "A mode for more experienced learners. It isn't available yet.",
    listTitle: "Proposed features",
    list: [],
    empty: "None have been decided yet.",
  },
];

function setUpModes(root, { onOpenWorkspace }) {
  const ring = root.querySelector("#modeRing");
  const options = [...ring.querySelectorAll(".mode-option")];
  const centre = root.querySelector("#modeCentre");
  const centreName = root.querySelector("#modeCentreName");
  const details = root.querySelector("#modeDetails");
  let selected = 0;
  // The ring's turn accumulates, so it always takes the short way round.
  let turn = 0;

  options.forEach((option, i) => option.style.setProperty("--a", `${i * 120}deg`));

  function renderDetails() {
    const mode = MODES[selected];
    clear(details);
    details.append(
      h("h3", { id: "modeDetailsTitle" }, mode.name, " ", h("span", { class: `mode-status${mode.id === "normal" ? " is-available" : ""}`, text: mode.status })),
      h("p", { text: mode.text })
    );
    if (mode.action) {
      details.append(
        h(
          "p",
          {},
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
    } else {
      details.append(h("h4", { text: mode.listTitle }), mode.list.length ? h("ul", {}, mode.list.map((item) => h("li", { text: item }))) : h("p", { class: "home-note", text: mode.empty }));
    }
  }

  function select(index, { focus = false } = {}) {
    const next = (index + MODES.length) % MODES.length;
    // Shortest way to put the chosen option at the top.
    let delta = (next - selected) % 3;
    if (delta === 2) delta = -1;
    if (delta === -2) delta = 1;
    turn -= delta * 120;
    selected = next;
    ring.style.setProperty("--turn", `${turn}deg`);
    options.forEach((option, i) => {
      option.setAttribute("aria-checked", String(i === selected));
      option.tabIndex = i === selected ? 0 : -1;
    });
    centreName.textContent = ` for ${MODES[selected].name}`;
    if (focus) options[selected].focus({ preventScroll: true });
    // A planned mode shows what it is and its status as soon as it is chosen.
    if (MODES[selected].id !== "normal") setOpen(true);
    if (!details.hidden) renderDetails();
  }

  function setOpen(open) {
    details.hidden = !open;
    centre.setAttribute("aria-expanded", String(open));
    if (open) renderDetails();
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
  for (const step of root.querySelectorAll("[data-mode-step]")) step.addEventListener("click", () => select(selected + Number(step.dataset.modeStep)));
  centre.addEventListener("click", () => setOpen(details.hidden));
  ring.style.setProperty("--turn", "0deg");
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
          h("span", { class: `lang-support${language.capabilities.run ? " is-run" : ""}`, text: language.capabilities.run ? "Explain and Run" : "Explain only" })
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

// --- Lesson example --------------------------------------------------------------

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

export function createHomeView({ root, onChooseLanguage, onOpenWorkspace, onHelpTopic }) {
  for (const button of root.querySelectorAll("[data-home-help]")) button.addEventListener("click", () => onHelpTopic(button.dataset.homeHelp));
  setUpModes(root, { onOpenWorkspace });
  const languages = setUpLanguages(root, { onChooseLanguage });

  // The example figure is made on the first visit and is in the page only
  // while Home is shown, so the Lessons view's figures are the only ones
  // in the page there.
  const lessonBox = root.querySelector("#homeLesson");
  let figure = null;
  let lessonContent = null;
  function attachLesson() {
    if (!lessonContent) {
      try {
        figure = createLessonFigure({ languageId: "python", example: LESSON_EXAMPLE });
        lessonContent = figure.element;
      } catch {
        // The analysis didn't recognise the example: show the code as text.
        lessonContent = h("pre", { class: "home-lesson-code" }, h("code", { text: LESSON_EXAMPLE.code }));
      }
    }
    if (!lessonContent.isConnected) lessonBox.append(lessonContent);
  }

  const companion = createCompanionStage({ root });
  let shown = false;

  return {
    // Shown: the figure is laid out (it needs to be visible to measure) and
    // the companion starts (once: showing Home again doesn't add another).
    show() {
      shown = true;
      attachLesson();
      requestAnimationFrame(() => {
        if (!shown) return;
        figure?.layout();
        languages.sync();
        companion.mount();
      });
    },
    // Left: the companion's listeners, observers and timers are released.
    hide() {
      shown = false;
      lessonContent?.remove();
      companion.unmount();
    },
    companion,
  };
}
