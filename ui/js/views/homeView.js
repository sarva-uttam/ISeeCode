// Home (HOME-JOURNEY; earlier HOME-SCROLL-JOURNEY, R5–HOME-COMPANION): the
// site's root URL. The static text is in index.html; this module adds the
// parts that respond to the visitor or must stay true to the app:
// - the mode circles round the eye: they turn slowly at rest; choosing one
//   turns it to the top of the eye and opens it into the pupil with its
//   description and a real action (only Normal exists today; Kid and Pro
//   say so and open the current workspace, named as such);
// - the How it works card: it comes in through a slit at its right as the
//   footage arrives at the steps, stays put between them, and leaves to
//   the left for Lessons;
// - the lessons and languages floating round the brain, each tied to it by
//   a grey connector: real lessons and ideas their titles name, each
//   opening its lesson; the four languages, each opening the workspace
//   with it (app.js decides how, without replacing any code); and a few
//   decorative symbols;
// - the journey (journey/journey.js), started while Home is shown and
//   released when it is left. The orbit and the bubbles move only while
//   their scene is held, the card only as its scene arrives or leaves, and
//   only while the page is the journey and the tab is visible.
// Nothing here loads a runtime.

import { LANGUAGES } from "../catalogues/index.js";
import { LESSON_SEQUENCE, listLessons } from "../content/lessons/index.js";
import { createJourney } from "./journey/journey.js";
import { BRAIN_SLOTS, BUBBLES, CARD, DECOR_SLOTS, ORBIT, easeInOut } from "./journey/timeline.js";
import { LANGUAGE_LOGOS } from "./languageLogos.js";
import { clear, h } from "./render.js";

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
// - enter: from beyond the slit at the right, leading edge first, turned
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
    { transform: `translate3d(${(-dx * 0.22).toFixed(1)}px, -8px, 0) rotateY(12deg)`, transformOrigin: "0% 50%", opacity: 0.85, offset: 0.45 },
    { transform: `translate3d(${(-dx * 0.55).toFixed(1)}px, 6px, 0) rotateY(30deg)`, transformOrigin: "0% 50%", opacity: 0, offset: 1 },
  ],
};

function setUpHow(root) {
  const scene = root.querySelector(".home-how");
  const slit = root.querySelector(".how-slit");
  const card = root.querySelector(".how-panel");
  // The movement under way: { name, backwards, leaving, animation }.
  let current = null;

  // Back at rest: no movement, no transform at all (sharp text).
  function finish() {
    current?.animation.cancel();
    current = null;
    scene.classList.remove("is-leaving");
    delete slit.dataset.slit;
  }

  // Plays a movement; the same movement already under way the other way
  // round is reversed from where it is (an interrupted entrance goes back
  // the way it came), anything else is replaced. leaving: it ends out of
  // view, and is held there until the card is shown again.
  function play(name, { backwards = false, delay = 0, leaving = false }) {
    scene.classList.toggle("is-leaving", leaving);
    if (current && current.name === name && current.backwards !== backwards && current.animation.playState === "running") {
      Object.assign(current, { backwards, leaving });
      current.animation.reverse();
      return;
    }
    current?.animation.cancel();
    const forwards = name === "enter" ? !backwards : backwards;
    const animation = card.animate(CARD_FRAMES[name](slit.clientWidth), {
      duration: forwards ? CARD.enterMs : CARD.leaveMs,
      delay,
      easing: forwards ? CARD.enterEasing : CARD.leaveEasing,
      direction: backwards ? "reverse" : "normal",
      // Out of view until it starts, and where it went once it ends.
      fill: "both",
    });
    const mine = { name, backwards, leaving, animation };
    current = mine;
    if (name === "enter") slit.dataset.slit = "open";
    animation.finished
      .then(() => {
        if (current !== mine) return;
        if (!mine.leaving) return finish();
        scene.classList.remove("is-leaving");
        delete slit.dataset.slit;
      })
      .catch(() => {});
  }

  return {
    // The footage is setting off for a step from another stop (ms: how
    // long it takes): the card comes in, timed to settle with it. From
    // Lessons it comes back from the left.
    arrive(from, ms) {
      if (!isJourney() || reduced() || !ms) return finish();
      const delay = Math.max(0, ms - CARD.leadMs);
      if (from === "lessons") play("exit", { backwards: true, delay });
      else play("enter", { delay });
    },
    // Leaving How it works for another stop: out to the left for Lessons,
    // back through the slit for Modes; at once otherwise.
    leave(to, moving) {
      if (!isJourney() || reduced() || !moving) return finish();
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
// Small symbols for learning, decoration only (never a control).
const BRAIN_DECOR = ["📚", "🐛", "💻", "💡"];

const SVG = "http://www.w3.org/2000/svg";

function setUpBrain(root, { getLanguageId, onOpenLesson, onChooseLanguage }) {
  const wrap = root.querySelector("#brainIdeas");
  const topicList = root.querySelector("#brainTopics");
  const languageList = root.querySelector("#brainLanguages");
  const scene = root.querySelector(".home-lessons");
  // Behind the bubbles: the connectors (decoration, no pointer), and the
  // symbols.
  const links = document.createElementNS(SVG, "svg");
  links.setAttribute("class", "brain-links");
  links.setAttribute("aria-hidden", "true");
  links.setAttribute("focusable", "false");
  const decorLayer = h("div", { class: "brain-decor", "aria-hidden": "true" });
  wrap.prepend(links, decorLayer);

  const items = [];
  const add = (item, li) => {
    const link = document.createElementNS(SVG, "g");
    link.setAttribute("class", "brain-link");
    link.append(document.createElementNS(SVG, "line"), document.createElementNS(SVG, "circle"));
    links.append(link);
    // Each bubble and its connector share a number.
    li.dataset.link = link.dataset.link = String(items.length);
    items.push({ ...item, li, el: li.firstChild, link, slot: -1, shown: false, since: items.length, ox: 0, oy: 0, kick: null, seed: items.length * 1.7, hw: 0, hh: 0 });
  };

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

  const decor = BRAIN_DECOR.map((symbol, i) => {
    const el = h("span", { class: "brain-symbol", text: symbol });
    decorLayer.append(el);
    return { el, slot: -1, shown: false, since: i, seed: i * 2.3 + 0.5 };
  });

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
  let active = false;
  let still = true;
  let raf = 0;
  let timer = 0;
  let staggerTimer = 0;
  let ticks = 0;
  let pointer = null;
  let near = false;
  let box = null;
  const slotsFreeSince = BRAIN_SLOTS.map((_, i) => -i);
  const available = () => items.filter((i) => !i.li.hidden);
  const busy = (item) => item.el.matches(":hover") || item.el === document.activeElement;
  const useDecor = () => !!brain && brain.w >= BUBBLES.decorMinPx;

  const slotPoint = (slots, slot) => ({ x: brain.x + slots[slot][0] * brain.w, y: brain.y + slots[slot][1] * brain.h });

  // Each bubble's half-size, read when the layout or the names change
  // (never on pointer movement), for its connector.
  function measure() {
    for (const item of items) {
      item.hw = item.el.offsetWidth / 2;
      item.hh = item.el.offsetHeight / 2;
    }
  }

  function place(item) {
    if (!brain || item.slot < 0) return;
    const p = slotPoint(BRAIN_SLOTS, item.slot);
    item.li.style.setProperty("--slot-x", `${Math.round(p.x)}px`);
    item.li.style.setProperty("--slot-y", `${Math.round(p.y)}px`);
  }

  function placeDecor(d) {
    if (!brain || d.slot < 0) return;
    const p = slotPoint(DECOR_SLOTS, d.slot);
    d.el.style.left = `${Math.round(p.x)}px`;
    d.el.style.top = `${Math.round(p.y)}px`;
  }

  // The connector: a short grey stem from a small circle at the bubble's
  // edge, towards the brain's centre, ending inside the silhouette. Its
  // brain end is fixed by the slot; its bubble end follows the bubble.
  function drawLink(item) {
    if (!brain || item.slot < 0) return;
    const [sx, sy] = BRAIN_SLOTS[item.slot];
    // Towards the centre (down, for a slot at the middle), in the brain's
    // own units.
    let ux = -sx;
    let uy = -sy;
    let n = Math.hypot(ux, uy);
    if (n < 0.3) [ux, uy, n] = [0, 1, 1];
    ux /= n;
    uy /= n;
    const cx = brain.x + sx * brain.w + item.ox;
    const cy = brain.y + sy * brain.h + item.oy;
    // Where the stem leaves the bubble: its edge in that direction (a
    // circle for a language, a pill for a topic).
    const dx = ux * brain.w;
    const dy = uy * brain.h;
    const len = Math.hypot(dx, dy);
    const ex = dx / len;
    const ey = dy / len;
    const t = item.kind === "language" ? item.hw : Math.min(item.hw / Math.abs(ex || 1e-6), item.hh / Math.abs(ey || 1e-6));
    const x1 = cx + ex * t;
    const y1 = cy + ey * t;
    let ax = x1 + ex * BUBBLES.stem * brain.h;
    let ay = y1 + ey * BUBBLES.stem * brain.h;
    // Never out past the silhouette's inner part.
    const r = Math.hypot((ax - brain.x) / brain.w, (ay - brain.y) / brain.h);
    if (r > BUBBLES.inside) {
      ax = brain.x + ((ax - brain.x) / r) * BUBBLES.inside;
      ay = brain.y + ((ay - brain.y) / r) * BUBBLES.inside;
    }
    const [line, dot] = item.link.children;
    line.setAttribute("x1", x1.toFixed(1));
    line.setAttribute("y1", y1.toFixed(1));
    line.setAttribute("x2", ax.toFixed(1));
    line.setAttribute("y2", ay.toFixed(1));
    dot.setAttribute("cx", x1.toFixed(1));
    dot.setAttribute("cy", y1.toFixed(1));
    dot.setAttribute("r", "3.5");
  }

  function layout(next) {
    brain = next;
    box = null;
    if (!brain) {
      for (const item of items) {
        item.li.style.removeProperty("--slot-x");
        item.li.style.removeProperty("--slot-y");
      }
      return;
    }
    // Bubbles are sized from the brain, so the slots never crowd them.
    wrap.style.setProperty("--bubble-font", `${clamp(brain.w * 0.062, 12, 16).toFixed(1)}px`);
    measure();
    for (const item of items) {
      place(item);
      drawLink(item);
    }
    for (const d of decor) placeDecor(d);
    wrap.classList.toggle("no-decor", !useDecor());
  }

  function show(item, on, slot = item.slot) {
    item.shown = on;
    item.since = performance.now();
    if (on) {
      item.slot = slot;
      place(item);
      drawLink(item);
    } else if (item.slot >= 0) {
      slotsFreeSince[item.slot] = performance.now();
    }
    item.li.classList.toggle("is-shown", on);
    item.link.classList.toggle("is-shown", on);
  }

  function showDecor(d, on, slot = d.slot) {
    d.shown = on;
    d.since = performance.now();
    if (on) {
      d.slot = slot;
      placeDecor(d);
    }
    d.el.classList.toggle("is-shown", on);
  }

  function rest(item) {
    item.ox = item.oy = 0;
    item.kick = null;
    item.li.style.removeProperty("--float");
  }

  // The free slot that has been free longest (so a newcomer appears
  // somewhere new).
  function freeSlot() {
    const taken = new Set(items.filter((i) => i.shown).map((i) => i.slot));
    let best = -1;
    for (let s = 0; s < BRAIN_SLOTS.length; s++) if (!taken.has(s) && (best < 0 || slotsFreeSince[s] < slotsFreeSince[best])) best = s;
    return best;
  }

  // Every cycleMs one bubble goes (the one shown longest, never one under
  // the pointer or focused) and, a moment later, the one of its kind
  // hidden longest comes, at the slot free longest: in turn every topic
  // and language appears. Every other time a symbol changes too.
  function cycle() {
    timer = setTimeout(cycle, BUBBLES.cycleMs);
    if (!active || still || document.hidden) return;
    ticks++;
    const list = available();
    const going = list.filter((i) => i.shown && !busy(i)).sort((a, b) => a.since - b.since)[0];
    const coming = going && list.filter((i) => !i.shown && i.kind === going.kind).sort((a, b) => a.since - b.since)[0];
    if (going && coming) {
      show(going, false);
      clearTimeout(staggerTimer);
      staggerTimer = setTimeout(() => {
        if (!active || still) return;
        const slot = freeSlot();
        if (slot < 0) return;
        rest(coming);
        show(coming, true, slot);
      }, BUBBLES.staggerMs);
    }
    if (ticks % 2 === 0 && useDecor()) {
      const out = decor.filter((d) => d.shown).sort((a, b) => a.since - b.since)[0];
      const into = decor.filter((d) => !d.shown).sort((a, b) => a.since - b.since)[0];
      if (out && into) {
        const taken = new Set(decor.filter((d) => d.shown).map((d) => d.slot));
        const slot = DECOR_SLOTS.findIndex((_, s) => !taken.has(s) && s !== out.slot);
        showDecor(out, false);
        if (slot >= 0) setTimeout(() => active && !still && showDecor(into, true, slot), BUBBLES.staggerMs);
      }
    }
  }

  // Floating: a few pixels round the slot; near the pointer a small start
  // away from it (once, as the pointer arrives), then a soft lean towards
  // it. A bubble under the pointer or focused holds where it is. Movement
  // is capped (startlePx + followPx), and kept inside the brain's region
  // (bound). The connectors follow.
  function frame(now) {
    raf = 0;
    if (!active || still || document.hidden || !brain) return;
    const reach = BUBBLES.reach * brain.h;
    const cap = BUBBLES.startlePx + BUBBLES.followPx;
    for (const item of items) {
      if (!item.shown || busy(item)) continue;
      const [dx, dy] = BRAIN_SLOTS[item.slot];
      const sx = brain.x + dx * brain.w;
      const sy = brain.y + dy * brain.h;
      const phase = (now / BUBBLES.floatMs) * Math.PI * 2 + item.seed;
      let tx = Math.sin(phase) * BUBBLES.floatPx;
      let ty = Math.cos(phase * 0.8) * BUBBLES.floatPx;
      if (pointer) {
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
      if (m > cap) {
        tx = (tx / m) * cap;
        ty = (ty / m) * cap;
      }
      item.ox += (tx - item.ox) * 0.12;
      item.oy += (ty - item.oy) * 0.12;
      // Inside the region round the brain.
      const r = Math.hypot((sx + item.ox - brain.x) / brain.w, (sy + item.oy - brain.y) / brain.h);
      if (r > BUBBLES.bound) {
        const k = BUBBLES.bound / r;
        item.ox = brain.x + (sx + item.ox - brain.x) * k - sx;
        item.oy = brain.y + (sy + item.oy - brain.y) * k - sy;
      }
      item.li.style.setProperty("--float", `translate(${item.ox.toFixed(1)}px, ${item.oy.toFixed(1)}px)`);
      drawLink(item);
    }
    for (const d of decor) {
      if (!d.shown) continue;
      const phase = (now / BUBBLES.floatMs) * Math.PI * 2 + d.seed;
      d.el.style.transform = `translate(-50%, -50%) translate(${(Math.sin(phase) * BUBBLES.floatPx).toFixed(1)}px, ${(Math.cos(phase * 0.7) * BUBBLES.floatPx * 1.5).toFixed(1)}px)`;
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
        if (!item.shown || busy(item)) continue;
        const s = slotPoint(BRAIN_SLOTS, item.slot);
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

  // In place and still: once the keyboard is used among the bubbles, every
  // lesson and language at a slot of its own (the ideas and symbols rest
  // hidden; the ideas' lessons are all there), and on the still page,
  // every lesson and language in its list.
  function becomeStill() {
    still = true;
    wrap.dataset.still = "true";
    const steady = available().filter((i) => !i.term);
    for (const item of items) {
      rest(item);
      if (!steady.includes(item)) show(item, false);
    }
    steady.forEach((item, i) => show(item, true, i < BRAIN_SLOTS.length ? i : -1));
    for (const d of decor) showDecor(d, false);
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
    timer = staggerTimer = 0;
    pointer = null;
    near = false;
    removeEventListener("pointermove", onPointerMove);
    document.documentElement.removeEventListener("pointerleave", onPointerLeave);
  }

  return {
    layout,
    render: renderTitles,
    // Arriving at Lessons: a fresh set at rest in its slots (the first
    // languages and topics of the pool, mixed over the slots), and the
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
      for (const item of items) {
        rest(item);
        show(item, false);
        item.slot = -1;
      }
      const list = pool.filter((i) => !i.li.hidden);
      const first = [...list.filter((i) => i.kind === "language").slice(0, BUBBLES.languages), ...list.filter((i) => i.kind === "topic").slice(0, BUBBLES.visible - BUBBLES.languages)];
      // Spread over the slots: the languages at opposite sides.
      const order = [0, 10, 3, 6, 8, 1, 5, 11, 2, 4, 7, 9];
      first.forEach((item, i) => show(item, true, order[i]));
      // The ones not shown come back in the pool's order.
      list.filter((i) => !i.shown).forEach((item, i) => (item.since = -1000 + i));
      decor.forEach((d, i) => showDecor(d, i < BUBBLES.decor, i < BUBBLES.decor ? i * 2 : -1));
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
  const STEP_IDS = ["write", "understand", "run"];
  const isStep = (id) => STEP_IDS.includes(id);
  function onPlace(id, { moving = false, ms = 0 } = {}) {
    const was = placeId;
    placeId = id;
    // The card comes in on arriving at How it works and leaves with it; it
    // stays put between the steps.
    if (isStep(id) && !isStep(was)) how.arrive(was, moving ? ms : 0);
    else if (isStep(was) && !isStep(id)) how.leave(id, moving);
    else if (!isStep(id)) how.finish();
    how.stepping(isStep(id) && isStep(was) && moving);
    if (id !== "modes") {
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
    if (id === "modes") modes.start();
    if (id === "lessons") brain.start();
    keepPlace();
  }
  function onLayout(anchors) {
    modes.layout(anchors.eye);
    brain.layout(anchors.brain);
  }

  const journey = createJourney({ root, onSettle, onPlace, onLayout });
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
  };
}
