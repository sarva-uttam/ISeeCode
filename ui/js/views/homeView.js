// Home (HOME-JOURNEY; earlier HOME-SCROLL-JOURNEY, R5–HOME-COMPANION): the
// site's root URL. The static text is in index.html; this module adds the
// parts that respond to the visitor or must stay true to the app:
// - the mode circles round the eye: they turn slowly at rest; choosing one
//   turns it to the top of the eye and opens it into the pupil with its
//   description and a real action (only Normal exists today; Kid and Pro
//   say so and open the current workspace, named as such);
// - the lessons and languages floating round the brain: real lessons, each
//   opening that lesson; the four languages, each opening the workspace
//   with it (app.js decides how, without replacing any code);
// - the journey (journey/journey.js), started while Home is shown and
//   released when it is left. The orbit and the bubbles move only while
//   their scene is held, the page is the journey and the tab is visible.
// Nothing here loads a runtime.

import { LANGUAGES } from "../catalogues/index.js";
import { LESSON_SEQUENCE, listLessons } from "../content/lessons/index.js";
import { createJourney } from "./journey/journey.js";
import { BRAIN_SLOTS, BUBBLES, ORBIT, easeInOut } from "./journey/timeline.js";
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

// --- Lessons and languages at the brain ------------------------------------------------

// Which item floats at which slot (BRAIN_SLOTS, timeline.js): lessons and
// languages mixed, the languages spread round the brain.
const BRAIN_ITEMS = [
  { lesson: "code-structure" },
  { language: "python" },
  { lesson: "variables" },
  { lesson: "parts-of-code" },
  { lesson: "assignment" },
  { lesson: "conditions" },
  { language: "javascript" },
  { lesson: "loops" },
  { language: "csharp" },
  { lesson: "functions" },
  { language: "cpp" },
  { lesson: "program-structure" },
];

function setUpBrain(root, { getLanguageId, onOpenLesson, onChooseLanguage }) {
  const wrap = root.querySelector("#brainIdeas");
  const topicList = root.querySelector("#brainTopics");
  const languageList = root.querySelector("#brainLanguages");
  const scene = root.querySelector(".home-lessons");

  const items = BRAIN_ITEMS.map((item, slot) => ({ ...item, slot, li: null, el: null, shown: false, since: 0, ox: 0, oy: 0, kick: null, seed: slot * 1.7 }));

  // The languages: logo, name and what they support (in the button's
  // text; beside the logo on hover and focus).
  for (const item of items.filter((i) => i.language)) {
    const language = LANGUAGES.find((l) => l.id === item.language);
    if (!language) continue;
    const logo = h("span", { class: "brain-lang-logo", "aria-hidden": "true" });
    // A fixed, trusted SVG string (languageLogos.js), never data.
    logo.innerHTML = LANGUAGE_LOGOS[language.id] || "";
    item.el = h(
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
    item.li = h("li", { class: "brain-item", dataset: { slot: String(item.slot) } }, item.el);
    languageList.append(item.li);
  }
  // Lessons in the course's order (the still page's list reads in it).
  const order = LESSON_SEQUENCE.map((l) => l.id);
  for (const item of items.filter((i) => i.lesson).sort((a, b) => order.indexOf(a.lesson) - order.indexOf(b.lesson))) {
    item.el = h("a", {
      class: "brain-bubble brain-topic",
      href: "#/lessons",
      dataset: { lesson: item.lesson },
      onclick: (event) => {
        if (!plainClick(event)) return;
        event.preventDefault();
        onOpenLesson(item.lesson);
      },
    });
    item.li = h("li", { class: "brain-item", dataset: { slot: String(item.slot) } }, item.el);
    topicList.append(item.li);
  }
  const live = items.filter((i) => i.el);

  // The lessons' names in the selected language (C# calls functions
  // methods); an item whose lesson isn't in it is left out.
  function renderTitles() {
    const lessons = listLessons(getLanguageId());
    for (const item of live.filter((i) => i.lesson)) {
      const lesson = lessons.find((l) => l.id === item.lesson);
      item.li.hidden = !lesson;
      if (lesson) item.el.textContent = lesson.short;
    }
  }

  let brain = null;
  let active = false;
  let still = true;
  let raf = 0;
  let timer = 0;
  let staggerTimer = 0;
  let pointer = null;
  let near = false;
  let box = null;
  const available = () => live.filter((i) => !i.li.hidden);
  const busy = (item) => item.el.matches(":hover") || item.el === document.activeElement;

  function layout(next) {
    brain = next;
    box = null;
    if (!brain) {
      for (const item of live) {
        item.li.style.removeProperty("--slot-x");
        item.li.style.removeProperty("--slot-y");
      }
      return;
    }
    // Bubbles are sized from the brain, so the slots never crowd them.
    wrap.style.setProperty("--bubble-font", `${clamp(brain.w * 0.062, 12, 16).toFixed(1)}px`);
    for (const item of live) {
      const [dx, dy] = BRAIN_SLOTS[item.slot];
      item.li.style.setProperty("--slot-x", `${Math.round(brain.x + dx * brain.w)}px`);
      item.li.style.setProperty("--slot-y", `${Math.round(brain.y + dy * brain.h)}px`);
    }
  }

  function show(item, on) {
    item.shown = on;
    item.since = performance.now();
    item.li.classList.toggle("is-shown", on);
  }

  function rest(item) {
    item.ox = item.oy = 0;
    item.kick = null;
    item.li.style.removeProperty("--float");
  }

  // Every cycleMs one bubble goes (the one shown longest, never one under
  // the pointer or focused) and, a moment later, the one hidden longest
  // comes back: in turn every lesson and language appears.
  function cycle() {
    timer = setTimeout(cycle, BUBBLES.cycleMs);
    if (!active || still || document.hidden) return;
    const list = available();
    const going = list.filter((i) => i.shown && !busy(i)).sort((a, b) => a.since - b.since)[0];
    const coming = list.filter((i) => !i.shown).sort((a, b) => a.since - b.since)[0];
    if (!going || !coming) return;
    show(going, false);
    clearTimeout(staggerTimer);
    staggerTimer = setTimeout(() => {
      if (active && !still) {
        rest(coming);
        show(coming, true);
      }
    }, BUBBLES.staggerMs);
  }

  // Floating: a few pixels round the slot; near the pointer a small start
  // away from it (once, as the pointer arrives), then a soft lean towards
  // it. A bubble under the pointer or focused holds where it is. Movement
  // is capped (startlePx + followPx).
  function frame(now) {
    raf = 0;
    if (!active || still || document.hidden || !brain) return;
    const reach = BUBBLES.reach * brain.h;
    const cap = BUBBLES.startlePx + BUBBLES.followPx;
    for (const item of live) {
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
      item.li.style.setProperty("--float", `translate(${item.ox.toFixed(1)}px, ${item.oy.toFixed(1)}px)`);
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
      for (const item of live) {
        if (!item.shown || busy(item)) continue;
        const [dx, dy] = BRAIN_SLOTS[item.slot];
        const vx = brain.x + dx * brain.w - p.x;
        const vy = brain.y + dy * brain.h - p.y;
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

  // Everything shown, in place, still: the still page, and once the
  // keyboard is used among the bubbles.
  function becomeStill() {
    still = true;
    wrap.dataset.still = "true";
    for (const item of available()) {
      show(item, true);
      rest(item);
    }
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
    // `visible` in order, so two languages are among them).
    prepare() {
      stop();
      if (reduced() || !isJourney()) {
        becomeStill();
        return;
      }
      still = false;
      delete wrap.dataset.still;
      available().forEach((item, i) => {
        rest(item);
        show(item, i < BUBBLES.visible);
      });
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
  function onPlace(id) {
    const was = placeId;
    placeId = id;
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
