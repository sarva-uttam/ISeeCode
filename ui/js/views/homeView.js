// Home (HOME-JOURNEY; earlier HOME-SCROLL-JOURNEY, R5–HOME-COMPANION): the
// site's root URL. The static text is in index.html; this module adds the
// parts that respond to the visitor or must stay true to the app:
// - the mode circles round the eye: they turn slowly at rest; choosing one
//   turns it to the top of the eye and opens it into the pupil with its
//   description and a real action (only Normal exists today; Kid and Pro
//   say so and open the current workspace, named as such);
// - the How it works card: hidden until the footage has stopped at a step
//   and drawn its frame, then in through a slit at its right; it stays put
//   between the steps, and leaves to the left for Lessons;
// - the lessons and languages floating at the brain, inside the owner's
//   marked region, each tied to it by a grey connector: real lessons and
//   ideas their titles name, each opening its lesson; the four languages,
//   each opening the workspace with it (app.js decides how, without
//   replacing any code); and a few decorative symbols in bubbles;
// - a mode chosen in the header's Modes list (openMode), opened at the eye;
// - the journey (journey/journey.js), started while Home is shown and
//   released when it is left. The orbit and the bubbles move only while
//   their scene is held, the card only as its scene arrives or leaves, and
//   only while the page is the journey and the tab is visible.
// Nothing here loads a runtime.

import { LANGUAGES } from "../catalogues/index.js";
import { LESSON_SEQUENCE, listLessons } from "../content/lessons/index.js";
import { createJourney } from "./journey/journey.js";
import { BRAIN_ANCHORS, BRAIN_GRID, BUBBLES, CARD, ORBIT, boxInRegion, easeInOut, needleBase, needlePath, regionOnStage } from "./journey/timeline.js";
import { LANGUAGE_LOGOS } from "./languageLogos.js";
import { clear, h } from "./render.js";

const STEP_IDS = ["write", "understand", "run"];

const listOf = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

// A plain click is handled in the page; a modified one (new tab or window)
// is left to the browser.
const plainClick = (event) => !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0);

const isJourney = () => document.documentElement.dataset.homeMode === "journey";
const reduced = () => document.documentElement.dataset.motion === "reduce";
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const rad = (deg) => (deg * Math.PI) / 180;

// --- Modes ---------------------------------------------------------------------

// What each mode is. Only Normal exists in the app today: Kid and Pro
// describe the learning style they are meant for, say plainly that they
// aren't built yet, and their action opens the current workspace under
// that name (never presented as the mode itself). Normal's languages come
// from the registry, so they stay true.
const runnable = listOf(LANGUAGES.filter((l) => l.capabilities.run).map((l) => l.label));
const MODES = {
  normal: { name: "Normal", text: `Plain-English explanations of each line, short lessons, and running ${runnable}.`, action: "Open workspace" },
  kiddy: { name: "Kid", text: "Short, playful steps for younger learners. Kid mode isn't built yet; the current workspace is open to everyone.", action: "Open current workspace" },
  pro: { name: "Pro", text: "Deeper explanations for confident coders. Pro mode isn't built yet; the current workspace is open to everyone.", action: "Open current workspace" },
};

function setUpModes(root, { onOpenWorkspace }) {
  const section = root.querySelector(".home-modes");
  const orbit = root.querySelector("#modeOrbit");
  const circles = [...orbit.querySelectorAll(".mode-circle")];
  const surface = root.querySelector(".mode-surface");
  const pupil = root.querySelector("#modePupil");

  let eye = null;
  // The set's turn, in degrees, added to each circle's resting angle.
  let phase = 0;
  let turn = null;
  let selected = null;
  let hovering = false;
  let focusWithin = false;
  let active = false;
  let raf = 0;
  let last = 0;
  // Each choice gets a number: a later one cancels what an earlier one
  // had still to do.
  let token = 0;
  let opening = null;

  const ids = circles.map((c) => c.dataset.mode);
  const size = () => clamp(ORBIT.size * eye.h, 64, 132);
  const pointAt = (angle) => ({ x: eye.x + Math.cos(rad(angle)) * ORBIT.radius * eye.h, y: eye.y + Math.sin(rad(angle)) * ORBIT.radius * eye.h });

  // Circles are placed with transforms only; labels are never rotated.
  function place() {
    if (!eye || !isJourney()) return;
    const d = size();
    circles.forEach((circle, i) => {
      const p = pointAt(ORBIT.angles[ids[i]] + phase);
      circle.style.transform = `translate(${(p.x - d / 2).toFixed(1)}px, ${(p.y - d / 2).toFixed(1)}px)`;
    });
  }

  function layout(next) {
    eye = next;
    if (!eye) {
      for (const c of circles) c.style.transform = "";
      return;
    }
    // The heading's column ends before the circles' widest reach.
    section.style.setProperty("--mode-size", `${Math.round(size())}px`);
    section.style.setProperty("--orbit-r", `${Math.round(ORBIT.radius * eye.h)}px`);
    section.style.setProperty("--pupil-size", `${Math.round(2 * ORBIT.pupil * eye.h)}px`);
    place();
  }

  function frame(now) {
    raf = 0;
    if (!active || document.hidden || !eye) return;
    const dt = last ? Math.min(64, now - last) : 0;
    last = now;
    if (turn) {
      const t = (now - turn.start) / ORBIT.turnMs;
      phase = t >= 1 ? turn.to : turn.from + (turn.to - turn.from) * easeInOut(t);
      if (t >= 1) {
        const done = turn.done;
        turn = null;
        done();
      }
    } else if (!selected && !hovering && !focusWithin && !reduced()) {
      phase = (phase + (dt / ORBIT.periodMs) * 360) % 360;
    }
    place();
    run();
  }

  function run() {
    if (active && !raf && !document.hidden && isJourney()) raf = requestAnimationFrame(frame);
  }

  function renderPupil(id) {
    const mode = MODES[id];
    clear(pupil);
    pupil.append(
      h("h3", { class: "mode-pupil-title", text: mode.name }),
      h("p", { class: "mode-pupil-text", text: mode.text }),
      h("a", {
        class: "primary-btn mode-pupil-action",
        href: "#/workspace",
        text: mode.action,
        onclick: (event) => {
          if (!plainClick(event)) return;
          event.preventDefault();
          onOpenWorkspace();
        },
      })
    );
    pupil.dataset.mode = id;
    pupil.hidden = false;
  }

  function markSelected() {
    for (const c of circles) {
      c.setAttribute("aria-expanded", String(c.dataset.mode === selected));
      c.classList.toggle("is-selected", c.dataset.mode === selected);
    }
  }

  // Opens the surface from the circle at the top of the eye into the
  // pupil, then shows the description.
  function open(id, mine) {
    if (mine !== token) return;
    const top = pointAt(-90);
    const scale = size() / (2 * ORBIT.pupil * eye.h);
    surface.dataset.mode = id;
    surface.classList.add("is-on");
    opening?.cancel();
    opening = surface.animate(
      [
        { transform: `translate(${(top.x - eye.x).toFixed(1)}px, ${(top.y - eye.y).toFixed(1)}px) scale(${scale.toFixed(3)})`, opacity: 0.6 },
        { transform: "translate(0px, 0px) scale(1)", opacity: 1 },
      ],
      { duration: ORBIT.openMs, easing: "cubic-bezier(0.3, 0.7, 0.2, 1)", fill: "both" }
    );
    opening.finished
      .then(() => {
        if (mine !== token) return;
        renderPupil(id);
        requestAnimationFrame(() => mine === token && pupil.classList.add("is-open"));
      })
      .catch(() => {});
  }

  function select(id) {
    if (!MODES[id]) return;
    const mine = ++token;
    selected = id;
    markSelected();
    pupil.classList.remove("is-open");
    // Still page, or no animation: the description at once.
    if (!isJourney() || reduced() || !eye) {
      turn = null;
      opening?.cancel();
      opening = null;
      surface.classList.toggle("is-on", isJourney());
      if (isJourney() && eye) {
        phase = -90 - ORBIT.angles[id];
        place();
      }
      renderPupil(id);
      pupil.classList.add("is-open");
      return;
    }
    pupil.hidden = true;
    opening?.cancel();
    opening = null;
    surface.classList.remove("is-on");
    // Turn the set the short way round until the chosen circle is at the
    // top of the eye.
    let to = -90 - ORBIT.angles[id];
    to += Math.round((phase - to) / 360) * 360;
    if (Math.abs(to - phase) < 0.5) {
      phase = to;
      place();
      open(id, mine);
      return;
    }
    turn = { from: phase, to, start: performance.now(), done: () => open(id, mine) };
    last = 0;
    run();
  }

  // Back to rest: nothing chosen, the surface and the description closed
  // (the set stays where it is and turns on from there).
  function reset() {
    token++;
    turn = null;
    selected = null;
    opening?.cancel();
    opening = null;
    surface.classList.remove("is-on");
    delete surface.dataset.mode;
    pupil.classList.remove("is-open");
    pupil.hidden = true;
    delete pupil.dataset.mode;
    clear(pupil);
    markSelected();
    place();
  }

  for (const circle of circles) {
    circle.addEventListener("click", () => select(circle.dataset.mode));
    // Under the pointer or keyboard focus the circles hold still.
    circle.addEventListener("pointerenter", () => (hovering = true));
    circle.addEventListener("pointerleave", () => (hovering = false));
  }
  orbit.addEventListener("focusin", () => (focusWithin = true));
  orbit.addEventListener("focusout", (event) => (focusWithin = orbit.contains(event.relatedTarget)));

  return {
    layout,
    reset,
    select,
    start() {
      active = true;
      last = 0;
      run();
    },
    stop() {
      active = false;
      hovering = false;
      cancelAnimationFrame(raf);
      raf = 0;
      // A turn that was under way finishes where it was going.
      if (turn) {
        phase = turn.to;
        turn = null;
      }
    },
    resume: () => run(),
  };
}

// --- How it works: the card through the slit ------------------------------------------

// The card's movements (CARD in timeline.js has the timings). Each is a
// list of keyframes for .how-panel; dx is the distance from the card's
// place to beyond the slit (the presentation area's width).
// - enter: from beyond the slit at its right, leading edge first, turned
//   away (a narrow edge shows), along a slight curve, turning to face the
//   front and settling with the smallest overshoot. Played backwards, it
//   goes back through the slit (up to Modes).
// - exit: out to the left, turning the other way and fading as the
//   footage sets off for Lessons. Played backwards, it comes back (from
//   Lessons to Run).
const CARD_FRAMES = {
  enter: (dx) => [
    { transform: `translate3d(${dx}px, 14px, 0) rotateY(-42deg)`, transformOrigin: "100% 50%", offset: 0 },
    { transform: `translate3d(${(dx * 0.58).toFixed(1)}px, -9px, 0) rotateY(-30deg)`, transformOrigin: "100% 50%", offset: 0.38 },
    { transform: "translate3d(-5px, -2px, 0) rotateY(2.5deg)", transformOrigin: "100% 50%", offset: 0.8 },
    { transform: "translate3d(0, 0, 0) rotateY(0deg)", transformOrigin: "100% 50%", offset: 1 },
  ],
  exit: (dx) => [
    { transform: "translate3d(0, 0, 0) rotateY(0deg)", transformOrigin: "0% 50%", opacity: 1, offset: 0 },
    { transform: `translate3d(${(-dx * 0.18).toFixed(1)}px, -8px, 0) rotateY(12deg)`, transformOrigin: "0% 50%", opacity: 0.8, offset: 0.45 },
    { transform: `translate3d(${(-dx * 0.4).toFixed(1)}px, 6px, 0) rotateY(30deg)`, transformOrigin: "0% 50%", opacity: 0, offset: 1 },
  ],
};

// The card's state is on .how-slit as data-card: "hidden" (nothing of it
// shows: not the card, its shadow, the slit or the controls, and nothing
// in it can be focused or clicked), "entering", "shown" or "leaving".
// Arriving at How it works, it is hidden until the footage has stopped at
// the step and that step's frame has been drawn (held); only then does it
// come in. Leaving (or turning back) before that, it never comes in.
function setUpHow(root) {
  const scene = root.querySelector(".home-how");
  const slit = root.querySelector(".how-slit");
  const card = root.querySelector(".how-panel");
  // The movement under way: { name, backwards, leaving, animation }.
  let current = null;
  // Waiting for a step's frame to be drawn: where the footage came from.
  let pending = null;

  function mark(state) {
    slit.dataset.card = state;
    // Only a card at rest takes focus and clicks.
    slit.inert = state !== "shown";
  }

  // Back at rest: no movement, no transform at all (sharp text).
  function finish() {
    pending = null;
    current?.animation.cancel();
    current = null;
    scene.classList.remove("is-leaving");
    delete slit.dataset.slit;
    mark("shown");
  }

  function hide() {
    current?.animation.cancel();
    current = null;
    scene.classList.remove("is-leaving");
    delete slit.dataset.slit;
    mark("hidden");
  }

  // Plays a movement; the same movement already under way the other way
  // round is reversed from where it is (a card turned back while leaving
  // returns the way it went), anything else is replaced. leaving: it ends
  // out of view, and is hidden there until the card is shown again.
  function play(name, { backwards = false, leaving = false } = {}) {
    scene.classList.toggle("is-leaving", leaving);
    mark(leaving ? "leaving" : "entering");
    if (current && current.name === name && current.backwards !== backwards && current.animation.playState === "running") {
      Object.assign(current, { backwards, leaving });
      current.animation.reverse();
      return;
    }
    current?.animation.cancel();
    const forwards = name === "enter" ? !backwards : backwards;
    const animation = card.animate(CARD_FRAMES[name](slit.clientWidth), {
      duration: forwards ? CARD.enterMs : CARD.leaveMs,
      easing: forwards ? CARD.enterEasing : CARD.leaveEasing,
      direction: backwards ? "reverse" : "normal",
      // Held where it went once it ends (until hidden or at rest).
      fill: "forwards",
    });
    const mine = { name, backwards, leaving, animation };
    current = mine;
    if (name === "enter") {
      slit.style.setProperty("--card-h", `${card.offsetHeight}px`);
      slit.dataset.slit = "open";
    }
    animation.finished
      .then(() => {
        if (current !== mine) return;
        if (mine.leaving) hide();
        else finish();
      })
      .catch(() => {});
  }

  const moving = () => current?.animation.playState === "running";

  return {
    // Arriving at a step from another stop (or opening Home at one): the
    // card is hidden until held() — unless it was still on its way out,
    // when it turns back from where it is.
    arrive(from) {
      if (!isJourney() || reduced()) return finish();
      if (moving() && current.leaving) {
        pending = null;
        if (current.name === "exit") play("exit", { backwards: true });
        else play("enter");
        return;
      }
      hide();
      pending = from ?? "";
    },
    // The step's frame has been drawn: the card comes in through the slit
    // (from Lessons, back from the left).
    held(id) {
      if (pending === null || !STEP_IDS.includes(id)) return;
      const from = pending;
      pending = null;
      if (!isJourney() || reduced()) return finish();
      if (from === "lessons") play("exit", { backwards: true });
      else play("enter");
    },
    // Leaving How it works for another stop: a card still waiting never
    // comes; one on show goes out to the left for Lessons, back through
    // the slit for Modes; at once otherwise.
    leave(to, movingAway) {
      pending = null;
      if (!isJourney()) return finish();
      if (slit.dataset.card === "hidden") return hide();
      if (reduced() || !movingAway) return hide();
      if (to === "lessons") play("exit", { leaving: true });
      else play("enter", { backwards: true, leaving: true });
    },
    finish,
    // Moving between the steps: the card stays; its step fades meanwhile.
    stepping(on) {
      if (on) scene.dataset.stepping = "";
      else delete scene.dataset.stepping;
    },
  };
}

// --- Lessons and languages at the brain ------------------------------------------------

// What floats at the brain: every lesson, some of the ideas their titles
// name (each opening its own lesson, in the language selected), and the
// four languages. The lessons come first (the still page lists them and
// the languages only); the ideas join them in the cycling pool.
const BRAIN_TERMS = [
  { term: "Expressions", lesson: "code-structure" },
  { term: "Statements", lesson: "code-structure" },
  { term: "Blocks", lesson: "code-structure" },
  { term: "Keywords", lesson: "parts-of-code" },
  { term: "Literals", lesson: "parts-of-code" },
  { term: "Operators", lesson: "parts-of-code" },
  { term: "Comparisons", lesson: "conditions" },
  { term: "Parameters", lesson: "functions" },
  { term: "Arguments", lesson: "functions" },
];
const BRAIN_LANGUAGES = ["python", "javascript", "csharp", "cpp"];
// Small symbols for learning, decoration only (never a control), each in a
// bubble like the languages'.
const BRAIN_DECOR = ["📚", "🐛", "💻", "💡"];

const SVG = "http://www.w3.org/2000/svg";

function setUpBrain(root, { getLanguageId, onOpenLesson, onChooseLanguage }) {
  const wrap = root.querySelector("#brainIdeas");
  const topicList = root.querySelector("#brainTopics");
  const languageList = root.querySelector("#brainLanguages");
  const scene = root.querySelector(".home-lessons");
  const topbar = document.querySelector(".topbar");
  const stageEl = root.querySelector(".journey-frame");
  const railDot = root.querySelector(".journey-rail .rail-dot");
  // Behind the bubbles: the needles (decoration, no pointer), and the
  // symbols.
  const links = document.createElementNS(SVG, "svg");
  links.setAttribute("class", "brain-links");
  links.setAttribute("aria-hidden", "true");
  links.setAttribute("focusable", "false");
  const decorLayer = h("div", { class: "brain-decor", "aria-hidden": "true" });
  wrap.prepend(links, decorLayer);

  // Every floating thing: { kind, li (the element placed), el (the
  // bubble), link (its needle), at ([u, v]: its resting centre, in the
  // brain's units, or null), anchor (its needle's tip: an index into
  // BRAIN_ANCHORS, or -1), shown, since, ox, oy (its float), kick, seed,
  // hw, hh (its half-size) }.
  const items = [];
  const add = (item, li) => {
    const link = document.createElementNS(SVG, "path");
    link.setAttribute("class", "brain-link");
    links.append(link);
    // Each bubble and its needle share a number.
    li.dataset.link = link.dataset.link = String(items.length);
    items.push({ ...item, li, el: li.firstChild, link, at: null, anchor: -1, shown: false, since: items.length, ox: 0, oy: 0, kick: null, seed: items.length * 1.7, hw: 0, hh: 0 });
  };
  // When each anchor was last let go (the one free longest is used next).
  const anchorFreeSince = BRAIN_ANCHORS.map((_, i) => -i);

  // The languages: logo, name and what they support (in the button's
  // text; beside the logo on hover and focus).
  for (const id of BRAIN_LANGUAGES) {
    const language = LANGUAGES.find((l) => l.id === id);
    if (!language) continue;
    const logo = h("span", { class: "brain-lang-logo", "aria-hidden": "true" });
    // A fixed, trusted SVG string (languageLogos.js), never data.
    logo.innerHTML = LANGUAGE_LOGOS[language.id] || "";
    const button = h(
      "button",
      { type: "button", class: "brain-bubble brain-lang", dataset: { language: language.id }, onclick: () => onChooseLanguage(language.id) },
      logo,
      h(
        "span",
        { class: "brain-lang-text" },
        h("span", { class: "brain-lang-name", text: language.label }),
        h("span", { class: `brain-lang-support${language.capabilities.run ? " is-run" : ""}`, text: language.capabilities.run ? "Explain + Run" : "Explain only" })
      )
    );
    const li = h("li", { class: "brain-item" }, button);
    languageList.append(li);
    add({ kind: "language", language: language.id }, li);
  }
  // Lessons in the course's order (the still page's list reads in it),
  // then the ideas.
  const topic = (lesson, term = null) => {
    const link = h("a", {
      class: `brain-bubble brain-topic${term ? " brain-term" : ""}`,
      href: "#/lessons",
      dataset: { lesson },
      onclick: (event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        onOpenLesson(lesson);
      },
    });
    const li = h("li", { class: `brain-item${term ? " is-term" : ""}` }, link);
    topicList.append(li);
    add({ kind: "topic", lesson, term }, li);
  };
  for (const lesson of LESSON_SEQUENCE) topic(lesson.id);
  for (const { term, lesson } of BRAIN_TERMS) topic(lesson, term);
  // The order they first appear in: lessons and ideas alternating, each
  // idea away from its own lesson.
  const topics = items.filter((i) => i.kind === "topic");
  const lessonsFirst = topics.filter((i) => !i.term);
  const ideas = topics.filter((i) => i.term);
  const ideaOrder = [6, 7, 0, 3, 8, 5, 1, 4, 2].map((k) => ideas[k]).filter(Boolean);
  const pool = [...items.filter((i) => i.kind === "language")];
  for (let k = 0; k < Math.max(lessonsFirst.length, ideaOrder.length); k++) pool.push(...[lessonsFirst[k], ideaOrder[k]].filter(Boolean));

  // The symbols: a bubble each, with no role, name or focus (the layer is
  // hidden from assistive technology).
  for (const symbol of BRAIN_DECOR) {
    const li = h("span", { class: "brain-decor-item" }, h("span", { class: "brain-symbol", text: symbol }));
    decorLayer.append(li);
    add({ kind: "decor" }, li);
  }
  const decor = items.filter((i) => i.kind === "decor");

  // The names in the selected language (C# calls functions methods); a
  // lesson it lacks is left out, with the ideas that open it. An idea's
  // link also names its lesson.
  function renderTitles() {
    const lessons = listLessons(getLanguageId());
    for (const item of items.filter((i) => i.kind === "topic")) {
      const lesson = lessons.find((l) => l.id === item.lesson);
      item.li.hidden = !lesson;
      if (!lesson) continue;
      if (!item.term) item.el.textContent = lesson.short;
      else {
        clear(item.el);
        item.el.append(item.term, h("span", { class: "sr-only", text: ` (lesson: ${lesson.short})` }));
      }
    }
    measure();
  }

  let brain = null;
  // The region in stage pixels, and the header's foot and the section
  // dots' edge (limits).
  let polygon = null;
  let limits = {};
  let active = false;
  let still = true;
  let raf = 0;
  let timer = 0;
  let staggerTimer = 0;
  let decorTimer = 0;
  let ticks = 0;
  let pointer = null;
  let near = false;
  let box = null;
  const available = () => items.filter((i) => !i.li.hidden && (i.kind !== "decor" || useDecor()));
  const busy = (item) => item.kind !== "decor" && (item.el.matches(":hover") || item.el === document.activeElement);
  const useDecor = () => !!brain && brain.w >= BUBBLES.decorMinPx;
  // How far a bubble may move from its place, and the room kept round it.
  const reachPx = BUBBLES.startlePx + BUBBLES.followPx;
  const margin = () => (still ? BUBBLES.edgePx : BUBBLES.margin);

  const centre = (item) => ({ x: brain.x + item.at[0] * brain.w, y: brain.y + item.at[1] * brain.h });
  const anchorAt = (i) => ({ x: brain.x + BRAIN_ANCHORS[i][0] * brain.w, y: brain.y + BRAIN_ANCHORS[i][1] * brain.h });
  const N = BUBBLES.needle;
  // The gap from a bubble's edge to its anchor, at rest: never so short
  // that floating takes the tip under it, never long.
  const gapRange = () => {
    const move = still ? 0 : reachPx;
    return { min: N.minPx + move, max: Math.max(N.minPx + move + 12, N.maxFrac * brain.h), ideal: N.idealPx + move };
  };

  // Each bubble's half-size, read when the layout or the names change
  // (never on pointer movement).
  function measure() {
    for (const item of items) {
      item.hw = item.el.offsetWidth / 2;
      item.hh = item.el.offsetHeight / 2;
    }
  }

  const fits = (item, x, y, room = margin()) => boxInRegion(x, y, item.hw + room, item.hh + room, polygon, limits);

  // How much room there is between a bubble at (x, y) and the others
  // shown (negative: they would overlap, allowing for their movement:
  // neighbours mostly move the same way, from and towards the pointer).
  function clearance(item, x, y) {
    let least = Infinity;
    const move = still ? 0 : reachPx;
    for (const other of items) {
      if (other === item || !other.shown || !other.at) continue;
      const c = centre(other);
      const gx = Math.abs(x - c.x) - item.hw - other.hw - move;
      const gy = Math.abs(y - c.y) - item.hh - other.hh - move;
      least = Math.min(least, Math.max(gx, gy) - BUBBLES.gapPx);
    }
    return least;
  }

  // Whether a point is under a bubble at (x, y) (with room for its float).
  const under = (item, x, y, px, py, room) => Math.abs(px - x) < item.hw + room && Math.abs(py - y) < item.hh + room;

  // Whether a needle from (x1, y1) to (x2, y2) passes under a bubble.
  function crosses(item, x, y, x1, y1, x2, y2, room) {
    for (let t = 0.15; t < 1; t += 0.15) if (under(item, x, y, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, room)) return true;
    return false;
  }

  // A place for a bubble: a free anchor for its needle's tip (the one let
  // go longest, among those that work) and a resting centre near it,
  // inside the region with its room, clear of the other bubbles, the
  // anchor at a short gap from its edge (best a little below it: the
  // bubble held up by its pin), and no needle passing under another
  // bubble. Some chance, while moving, so that bubbles appear in new
  // places. { at, anchor }, or null when there is none.
  function choose(item, { anchored = true } = {}) {
    if (!brain || !polygon || !item.hw) return null;
    const range = gapRange();
    const room = still ? 2 : reachPx;
    const others = items.filter((o) => o !== item && o.shown && o.at);
    const taken = new Set(others.map((o) => o.anchor));
    const anchors = anchored ? BRAIN_ANCHORS.map((_, i) => i).filter((i) => !taken.has(i)) : [-1];
    let best = null;
    let bestScore = -Infinity;
    for (const [u, v] of BRAIN_GRID) {
      const x = brain.x + u * brain.w;
      const y = brain.y + v * brain.h;
      const space = clearance(item, x, y);
      if (space < 0 || !fits(item, x, y)) continue;
      // No other bubble's tip under this one, nor its needle.
      let blocked = false;
      for (const o of others) {
        if (o.anchor < 0) continue;
        const a = anchorAt(o.anchor);
        const c = centre(o);
        const base = needleBase(c.x, c.y, o.hw, o.hh, a.x, a.y);
        if (under(item, x, y, a.x, a.y, room + 4) || crosses(item, x, y, base.x, base.y, a.x, a.y, room)) {
          blocked = true;
          break;
        }
      }
      if (blocked) continue;
      for (const i of anchors) {
        let score = Math.min(space, 60) + (still ? 0 : Math.random() * 30);
        if (i >= 0) {
          const a = anchorAt(i);
          const base = needleBase(x, y, item.hw, item.hh, a.x, a.y);
          if (base.gap < range.min || base.gap > range.max) continue;
          // Its needle under no other bubble.
          if (others.some((o) => crosses(o, centre(o).x, centre(o).y, base.x, base.y, a.x, a.y, room))) continue;
          score += 40 - Math.abs(base.gap - range.ideal) + (base.uy > 0.3 ? 25 : 0) + Math.min(20, (performance.now() - anchorFreeSince[i]) / 1000);
        }
        if (score > bestScore) {
          bestScore = score;
          best = { at: [u, v], anchor: i };
        }
      }
    }
    return best;
  }

  function place(item) {
    if (!brain || !item.at) return;
    const p = centre(item);
    item.li.style.setProperty("--slot-x", `${Math.round(p.x)}px`);
    item.li.style.setProperty("--slot-y", `${Math.round(p.y)}px`);
    // A language's name shows on the side towards the brain's middle.
    if (item.kind === "language") item.li.classList.toggle("is-right", p.x > brain.x);
  }

  // The needle: a narrow grey shaft from under the bubble's nearest edge,
  // tapering to its point at the anchor, which never moves; the shaft
  // turns and stretches as the bubble floats.
  function drawLink(item) {
    if (!brain || !item.at || item.anchor < 0) {
      item.link.removeAttribute("d");
      return;
    }
    const c = centre(item);
    const a = anchorAt(item.anchor);
    const base = needleBase(c.x + item.ox, c.y + item.oy, item.hw, item.hh, a.x, a.y);
    item.link.setAttribute("d", needlePath(base, a.x, a.y, N));
    item.link.dataset.anchor = String(item.anchor);
  }

  function show(item, on, at = item.at, anchor = item.anchor) {
    if (!on && item.shown && item.anchor >= 0) anchorFreeSince[item.anchor] = performance.now();
    item.shown = on;
    item.since = performance.now();
    if (on) {
      item.at = at;
      item.anchor = anchor;
      place(item);
      drawLink(item);
    }
    item.li.classList.toggle("is-shown", on);
    item.link.classList.toggle("is-shown", on);
  }

  // Shows a bubble at a free place, if there is one (otherwise it waits for
  // a later turn, and fewer are shown meanwhile).
  function appear(item, options) {
    rest(item);
    item.at = null;
    item.anchor = -1;
    const place = choose(item, options);
    if (place) show(item, true, place.at, place.anchor);
    else item.since = performance.now();
    return !!place;
  }

  function rest(item) {
    item.ox = item.oy = 0;
    item.kick = null;
    item.li.style.removeProperty("--float");
  }

  // The region and the limits, measured with the brain.
  function measureRegion() {
    polygon = regionOnStage(brain);
    const stage = stageEl.getBoundingClientRect();
    const dot = railDot?.getBoundingClientRect();
    limits = {
      top: topbar ? topbar.getBoundingClientRect().bottom - stage.top + 8 : undefined,
      right: dot?.width ? dot.left - stage.left - 16 : undefined,
    };
  }

  function layout(next) {
    brain = next;
    box = null;
    if (!brain) {
      polygon = null;
      for (const item of items) {
        item.li.style.removeProperty("--slot-x");
        item.li.style.removeProperty("--slot-y");
      }
      return;
    }
    // Bubbles are sized from the brain, so the region never crowds them.
    wrap.style.setProperty("--bubble-font", `${clamp(brain.w * 0.062, 12, 16).toFixed(1)}px`);
    wrap.classList.toggle("no-decor", !useDecor());
    measureRegion();
    measure();
    if (still) {
      if (wrap.dataset.still) arrangeStill();
      return;
    }
    // The bubbles on show keep their places where they still fit; the
    // others find new ones, or wait.
    const shown = items.filter((i) => i.shown);
    for (const item of shown) show(item, false);
    // All that still fit first, so that a bubble finding a new place
    // never takes an anchor another still holds.
    const range = gapRange();
    const moving = [];
    for (const item of shown) {
      if (item.kind === "decor" && !useDecor()) continue;
      const c = item.at && centre(item);
      const a = item.anchor >= 0 && anchorAt(item.anchor);
      const gap = a && needleBase(c.x, c.y, item.hw, item.hh, a.x, a.y).gap;
      if (c && a && gap >= range.min && gap <= range.max && clearance(item, c.x, c.y) >= 0 && fits(item, c.x, c.y)) show(item, true, item.at, item.anchor);
      else moving.push(item);
    }
    for (const item of moving) appear(item);
  }

  // Every cycleMs one bubble goes (the one shown longest, never one under
  // the pointer or focused) and, a moment later, the one of its kind
  // hidden longest comes, at a free place: in turn every topic and
  // language appears. Every other time a symbol changes too.
  function cycle() {
    timer = setTimeout(cycle, BUBBLES.cycleMs);
    if (!active || still || document.hidden) return;
    ticks++;
    const list = available().filter((i) => i.kind !== "decor");
    const going = list.filter((i) => i.shown && !busy(i)).sort((a, b) => a.since - b.since)[0];
    const coming = going && list.filter((i) => !i.shown && i.kind === going.kind).sort((a, b) => a.since - b.since)[0];
    if (going && coming) {
      show(going, false);
      clearTimeout(staggerTimer);
      staggerTimer = setTimeout(() => active && !still && appear(coming), BUBBLES.staggerMs);
    }
    // Fewer shown than intended (a bubble that found no place): another
    // try.
    const wanted = Math.min(BUBBLES.visible, list.length);
    if (list.filter((i) => i.shown).length < wanted - (going ? 1 : 0)) {
      const waiting = list.filter((i) => !i.shown && i !== coming).sort((a, b) => a.since - b.since)[0];
      if (waiting) appear(waiting);
    }
    // A symbol that found no place earlier: another try.
    if (useDecor() && decor.filter((d) => d.shown).length < BUBBLES.decor) {
      const waiting = decor.filter((d) => !d.shown).sort((a, b) => a.since - b.since)[0];
      if (waiting) appear(waiting);
    }
    if (ticks % 2 === 0 && useDecor()) {
      const out = decor.filter((d) => d.shown).sort((a, b) => a.since - b.since)[0];
      const into = decor.filter((d) => !d.shown).sort((a, b) => a.since - b.since)[0];
      if (out && into) {
        show(out, false);
        clearTimeout(decorTimer);
        decorTimer = setTimeout(() => active && !still && appear(into), BUBBLES.staggerMs);
      }
    }
  }

  // The float from (x, y) kept inside the region, and off its needle's
  // tip: a move that would take the bubble's edge (and its focus ring) out,
  // or bring its edge within minPx of the tip, is shortened until it
  // doesn't.
  function keepInside(item, x, y) {
    const a = item.anchor >= 0 && anchorAt(item.anchor);
    const ok = (k) => fits(item, x + item.ox * k, y + item.oy * k, BUBBLES.edgePx) && (!a || needleBase(x + item.ox * k, y + item.oy * k, item.hw, item.hh, a.x, a.y).gap >= N.minPx);
    for (const k of [1, 0.6, 0.3, 0]) {
      if (k === 0 || ok(k)) {
        item.ox *= k;
        item.oy *= k;
        return;
      }
    }
  }

  // Floating: a few pixels round the place; near the pointer a small start
  // away from it (once, as the pointer arrives), then a soft lean towards
  // it. A bubble under the pointer or focused holds where it is. Movement
  // is capped (startlePx + followPx) and kept inside the region. The
  // connectors follow.
  function frame(now) {
    raf = 0;
    if (!active || still || document.hidden || !brain) return;
    const reach = BUBBLES.reach * brain.h;
    for (const item of items) {
      if (!item.shown || !item.at || busy(item)) continue;
      const { x: sx, y: sy } = centre(item);
      const phase = (now / BUBBLES.floatMs) * Math.PI * 2 + item.seed;
      let tx = Math.sin(phase) * BUBBLES.floatPx;
      let ty = Math.cos(phase * 0.8) * BUBBLES.floatPx;
      if (pointer && item.kind !== "decor") {
        const px = pointer.x - sx;
        const py = pointer.y - sy;
        const d = Math.hypot(px, py) || 1;
        if (d < reach) {
          const pull = (1 - d / reach) * BUBBLES.followPx;
          tx += (px / d) * pull;
          ty += (py / d) * pull;
        }
      }
      if (item.kick) {
        const k = 1 - (now - item.kick.at) / 700;
        if (k <= 0) item.kick = null;
        else {
          tx += item.kick.x * k;
          ty += item.kick.y * k;
        }
      }
      const m = Math.hypot(tx, ty);
      if (m > reachPx) {
        tx = (tx / m) * reachPx;
        ty = (ty / m) * reachPx;
      }
      item.ox += (tx - item.ox) * 0.12;
      item.oy += (ty - item.oy) * 0.12;
      keepInside(item, sx, sy);
      item.li.style.setProperty("--float", `translate(${item.ox.toFixed(1)}px, ${item.oy.toFixed(1)}px)`);
      drawLink(item);
    }
    run();
  }

  function run() {
    if (active && !still && !raf && !document.hidden) raf = requestAnimationFrame(frame);
  }

  function onPointerMove(event) {
    if (!active || still || !brain || event.pointerType === "touch") return;
    // The stage's place is read once, not on every move (a scroll or a
    // new layout clears it).
    if (!box) box = scene.getBoundingClientRect();
    const p = { x: event.clientX - box.left, y: event.clientY - box.top };
    const inside = Math.hypot((p.x - brain.x) / (brain.w * 1.6), (p.y - brain.y) / (brain.h * 1.4)) < 1;
    if (inside && !near) {
      // Arriving: the nearby bubbles start away a little.
      const now = performance.now();
      const reach = BUBBLES.reach * brain.h;
      for (const item of items) {
        if (!item.shown || !item.at || item.kind === "decor" || busy(item)) continue;
        const s = centre(item);
        const vx = s.x - p.x;
        const vy = s.y - p.y;
        const d = Math.hypot(vx, vy) || 1;
        if (d < reach) item.kick = { at: now, x: (vx / d) * BUBBLES.startlePx, y: (vy / d) * BUBBLES.startlePx };
      }
    }
    near = inside;
    pointer = inside ? p : null;
  }

  function onPointerLeave() {
    pointer = null;
    near = false;
  }

  // In place and still, every lesson and language in the region, each on
  // its needle (the ideas and symbols rest hidden; the ideas' lessons are
  // all there), the bubbles made a little smaller if that is what it
  // takes; if even that isn't enough, the rest without needles, so that
  // every one can be reached.
  function arrangeStill() {
    const steady = available().filter((i) => i.kind !== "decor" && !i.term);
    for (const item of items) {
      rest(item);
      show(item, false);
      item.at = null;
    }
    if (!brain) {
      for (const item of steady) show(item, true, null);
      return;
    }
    // Widest first: they are the hardest to fit.
    const order = [...steady].sort((a, b) => b.hw * b.hh - a.hw * a.hh);
    for (const scale of [1, 0.92, 0.85, 0.78, 0.72]) {
      wrap.style.setProperty("--bubble-scale", String(scale));
      measure();
      for (const item of order) show(item, false);
      if (order.every((item) => appear(item))) return;
    }
    for (const item of order) if (!item.shown) appear(item, { anchored: false });
  }

  // Still: once the keyboard is used among the bubbles, and on the still
  // page (where they are two plain lists).
  function becomeStill() {
    still = true;
    wrap.dataset.still = "true";
    clearTimeout(staggerTimer);
    clearTimeout(decorTimer);
    arrangeStill();
  }

  wrap.addEventListener("focusin", (event) => {
    if (!still && event.target.matches?.(":focus-visible")) becomeStill();
  });

  function stop() {
    active = false;
    cancelAnimationFrame(raf);
    raf = 0;
    clearTimeout(timer);
    clearTimeout(staggerTimer);
    clearTimeout(decorTimer);
    timer = staggerTimer = decorTimer = 0;
    pointer = null;
    near = false;
    removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
  }

  return {
    layout,
    render: renderTitles,
    // Arriving at Lessons: a fresh set at rest in the region (the first
    // languages and topics of the pool, the largest placed first), and the
    // first symbols.
    prepare() {
      stop();
      if (reduced() || !isJourney()) {
        becomeStill();
        return;
      }
      still = false;
      ticks = 0;
      delete wrap.dataset.still;
      wrap.style.removeProperty("--bubble-scale");
      measure();
      for (const item of items) {
        rest(item);
        show(item, false);
        item.at = null;
      }
      const list = pool.filter((i) => !i.li.hidden);
      const first = [...list.filter((i) => i.kind === "language").slice(0, BUBBLES.languages), ...list.filter((i) => i.kind === "topic").slice(0, BUBBLES.visible - BUBBLES.languages)];
      // The real controls first, largest first, then the symbols
      // (decoration gives way when space is tight; the cycle tries again);
      // the places are chosen with some chance, so a few tries, keeping
      // the one that fits the most.
      const wanted = [...[...first].sort((a, b) => b.hw - a.hw), ...(useDecor() ? decor.slice(0, BUBBLES.decor) : [])];
      let best = null;
      for (let attempt = 0; attempt < 6 && (!best || best.size < wanted.length); attempt++) {
        for (const item of wanted) show(item, false);
        const placed = new Map();
        for (const item of wanted) if (appear(item)) placed.set(item, [item.at, item.anchor]);
        if (!best || placed.size > best.size) best = placed;
      }
      for (const item of wanted) show(item, false);
      for (const [item, [at, anchor]] of best) show(item, true, at, anchor);
      // The ones not shown come back in the pool's order.
      list.filter((i) => !i.shown).forEach((item, i) => (item.since = -1000 + i));
    },
    start() {
      if (active) return;
      active = true;
      if (still) return;
      addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave);
      timer = setTimeout(cycle, BUBBLES.cycleMs);
      run();
    },
    stop,
    resume: () => run(),
    // The still page: every lesson and language, in place.
    showAll() {
      stop();
      becomeStill();
    },
    // The page scrolled: the stage's place is read again.
    moved() {
      box = null;
    },
  };
}

export function createHomeView({ root, getLanguageId = () => "python", onChooseLanguage, onOpenWorkspace, onOpenLesson }) {
  const modes = setUpModes(root, { onOpenWorkspace });
  const how = setUpHow(root);
  const brain = setUpBrain(root, { getLanguageId, onOpenLesson, onChooseLanguage });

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
    brain.moved();
    clearTimeout(placeTimer);
    placeTimer = setTimeout(keepPlace, 300);
  };

  // The scenes' own movement follows the journey: the mode circles and the
  // bubbles start when their scene has arrived, and stop (the pupil
  // closing) as soon as the footage leaves it. On the still page (place
  // null) nothing moves and every bubble is shown.
  let placeId;
  // A mode chosen in the header's Modes list, opened once Modes arrives.
  let wantedMode = null;
  function openWanted() {
    const id = wantedMode;
    wantedMode = null;
    modes.select(id);
    root.querySelector(`.mode-circle[data-mode="${id}"]`)?.focus({ preventScroll: true });
  }
  const isStep = (id) => STEP_IDS.includes(id);
  function onPlace(id, { moving = false } = {}) {
    const was = placeId;
    placeId = id;
    // The card comes in once How it works has arrived (onHeld) and leaves
    // with it; it stays put between the steps.
    if (isStep(id) && !isStep(was)) how.arrive(was);
    else if (isStep(was) && !isStep(id)) how.leave(id, moving);
    else if (!isStep(id)) how.finish();
    how.stepping(isStep(id) && isStep(was) && moving);
    if (id !== "modes") {
      // Went elsewhere before Modes arrived: the mode chosen in the header
      // isn't opened later.
      wantedMode = null;
      modes.stop();
      if (was === "modes" || id === null) modes.reset();
    }
    if (id !== "lessons") brain.stop();
    if (id === "lessons" && was !== "lessons") brain.prepare();
    if (id === null) {
      modes.layout(null);
      brain.layout(null);
      brain.showAll();
    }
  }
  function onSettle(id) {
    how.stepping(false);
    if (id === "modes") {
      modes.start();
      if (wantedMode) openWanted();
    }
    if (id === "lessons") brain.start();
    keepPlace();
  }
  function onLayout(anchors) {
    modes.layout(anchors.eye);
    brain.layout(anchors.brain);
  }

  const journey = createJourney({ root, onSettle, onHeld: (id) => how.held(id), onPlace, onLayout });
  let shown = false;
  // True in the frame Home is shown in: a link to one of its sections
  // then goes straight there (the visitor came from another view).
  let entering = false;

  // A hidden tab moves nothing; back in view, the scene held picks up.
  const onVisibility = () => {
    if (document.hidden) return;
    modes.resume();
    brain.resume();
  };

  return {
    // Shown: the journey starts (once: showing Home again doesn't add
    // another). restore: Back or Forward to Home returns to where it was
    // left ({ homeY, homePlace } from its history entry).
    show({ restore = null } = {}) {
      shown = true;
      entering = true;
      brain.render();
      requestAnimationFrame(() => {
        if (!shown) return;
        journey.mount({ restoreY: restore?.homeY ?? null, restorePlace: restore?.homePlace ?? null });
        requestAnimationFrame(() => (entering = false));
      });
      addEventListener("scroll", onScroll, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
    },
    // Left: the journey's listeners, observers, downloads and frames are
    // released, and the orbit and bubbles stop.
    hide() {
      if (placeTimer) keepPlace();
      shown = false;
      removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVisibility);
      journey.unmount();
    },
    // The Modes link: Home's Modes stop.
    goTo(id) {
      if (!shown) return;
      requestAnimationFrame(() => journey.goTo(id, { cut: entering }));
    },
    // A mode from the header's Modes list: Home's Modes stop, with that
    // mode open in the pupil, using this journey (never another). From
    // another view Home is shown first (and mounts its journey in the
    // frame before this).
    openMode(id) {
      if (!shown) return;
      requestAnimationFrame(() => {
        if (!shown) return;
        wantedMode = id;
        if (journey.mode === "journey" && (journey.place !== "modes" || journey.moving)) journey.goTo("modes", { cut: entering, focus: false });
        else {
          if (journey.mode !== "journey") journey.goTo("modes", { focus: false });
          openWanted();
        }
      });
    },
  };
}
