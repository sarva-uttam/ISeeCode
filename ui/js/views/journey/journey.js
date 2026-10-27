// Home's journey (HOME-SCROLL-JOURNEY, revised): the owner's footage on one
// stage, moving between stops.
//
// - Stops: the spectacles (hero), the eye (Modes), the strands (How it
//   works: Write, Understand and Run) and the brain (Lessons); frames and
//   rules are in timeline.js. A stop holds its frame until the visitor
//   acts. Only the stop being shown is visible and focusable (the others
//   are inert); its content fades in as the footage arrives.
// - Moving: a small deliberate scroll (wheel or touchpad), a swipe, Page
//   Down/Up, the arrow keys or Space, the section buttons, the cue at the
//   bottom and the step arrows. Once started, a transition plays to its
//   stop by itself. Each gesture moves at most one stop; a further gesture
//   while moving goes on from where the transition is heading (no queue),
//   and one in the opposite direction reverses at once from the frame on
//   show. Buttons and links are never blocked.
// - The page: the stage is the first screen of Home. While it fills the
//   window the journey takes the scroll; from Lessons a scroll down is
//   ordinary scrolling, on to Languages and the footer, and back at the
//   top a new gesture up hands over again. No scroll lock: a scroll is
//   only held back while the journey is using that gesture.
// - Arrival: once per visit (this tab's session), entering Home at the top
//   plays the fall and the landing (frames 0–20); the settled frame then
//   holds. A gesture during it moves on from the frame on show, never
//   back.
// - Drawing: one canvas, redrawn only when the frame or its placement
//   changes, at most at the footage's own resolution. While a frame is
//   still loading the last one drawn stays (never a blank stage).
// - Still page: reduced motion (the system or Settings), Skip animation
//   (for this session), windows too small for the composition (narrow,
//   short, zoomed or with enlarged text) and footage that fails to load
//   all get the ordinary stacked page with still pictures (<html
//   data-home-mode="still">; "journey" otherwise).
// - Only while Home is shown: mount() starts it once (a second call does
//   nothing); unmount() removes every listener and observer, cancels
//   pending downloads and animation, and releases decoded frames. A hidden
//   tab stops drawing and downloading.

import {
  ANCHORS,
  ARRIVAL,
  ARRIVAL_MS,
  PLACES,
  SETTLED_FRAME,
  SOURCE,
  STEPS,
  anchorOnStage,
  createGestureReader,
  easeInOut,
  easeOut,
  frameUrl,
  isSwiftGesture,
  nextPlace,
  placeFrame,
  placeIndex,
  previousPlace,
  stepPlace,
  transitionMs,
  viewAt,
  wheelPixels,
} from "./timeline.js";
import { createFrameStore } from "./frames.js";

const STILL_KEY = "iseecode.home.still";
const LANDED_KEY = "iseecode.home.landed";
// Frames the arrival needs, then the held ones; the rest follow.
const FIRST = [...Array.from({ length: ARRIVAL.to - ARRIVAL.from + 1 }, (_, i) => ARRIVAL.from + i), ...PLACES.map((p) => p.frame)];
const ESSENTIAL = new Set(FIRST);
// How long the arrival may wait for its frames before it is skipped.
const ARRIVAL_WAIT_MS = 1200;
// The smallest window (in rem) the composition stays clear in (boot.js
// has the same numbers).
export const MIN_REM = { width: 64, height: 40 };
// How far a swipe moves before it counts.
const SWIPE_PX = 40;

const LABELS = { hero: "Introduction", modes: "Modes", how: "How it works", lessons: "Lessons" };
const CUES = { hero: "Scroll to explore", modes: "Scroll for how it works", how: "Scroll to continue to Lessons", lessons: "Scroll for languages" };
const STEP_NAMES = { write: "Write", understand: "Understand", run: "Run" };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function readSession(key) {
  try {
    return sessionStorage.getItem(key) === "1";
  } catch {
    return false;
  }
}

function writeSession(key, on) {
  try {
    if (on) sessionStorage.setItem(key, "1");
    else sessionStorage.removeItem(key);
  } catch {}
}

export function createJourney({ root, onSettle = () => {} }) {
  const journey = root.querySelector("[data-journey]");
  const frameEl = journey.querySelector(".journey-frame");
  const canvas = frameEl.querySelector("canvas");
  const scenes = [...journey.querySelectorAll("[data-stop]")];
  const sceneOf = (stop) => scenes.find((s) => s.dataset.stop === stop);
  const steps = [...journey.querySelectorAll("[data-step]")];
  const [stepPrevious, stepNext] = journey.querySelectorAll("[data-step-move]");
  const stepNextLabel = journey.querySelector(".step-next-label");
  const stepCount = journey.querySelector("#stepCount");
  const rail = journey.querySelector(".journey-rail");
  const railButtons = [...journey.querySelectorAll("[data-journey-go]")];
  const cue = journey.querySelector("[data-journey-next]");
  const cueText = cue?.querySelector(".journey-cue-text");
  const skips = [...root.querySelectorAll("[data-journey-skip]")];
  const heroSkip = skips.find((b) => !b.closest(".journey-rail"));
  const railSkip = skips.find((b) => b.closest(".journey-rail"));
  const status = journey.querySelector("#journeyStatus");
  const lessonLines = journey.querySelector(".lesson-lines");
  const languages = root.querySelector("#languages");
  const topbar = document.querySelector(".topbar");
  const supported = typeof createImageBitmap === "function" && !!canvas.getContext;
  const ctx = supported ? canvas.getContext("2d", { alpha: false }) : null;

  let mediaFailed = !supported || !ctx;
  let mounted = false;
  let mode = "";
  let raf = 0;
  // The place reached or being travelled to (the latest intent).
  let at = 0;
  // The frame on show (fractional while moving) and the transition, if
  // any: { from, to, start, ms, ease } (the arrival also: waiting,
  // waitUntil).
  let displayed = SETTLED_FRAME;
  let anim = null;
  let direction = 1;
  let shown = -1;
  let drawnKey = "";
  let size = { w: 0, h: 0, ratio: 1 };
  let touch = null;
  // On the still page: the section being read, noted as the page scrolls
  // (a resize can clamp the scroll position before the layout changes).
  let reading = null;
  let cleanup = [];
  const reader = createGestureReader();

  const store = createFrameStore({
    count: SOURCE.frames,
    url: frameUrl,
    first: FIRST,
    onReady: () => schedule(),
    onFailure: (i) => {
      if (ESSENTIAL.has(i) || store.stats().failed > 4) {
        mediaFailed = true;
        journey.dataset.failed = "media";
        update();
      }
    },
  });

  const reduced = () => document.documentElement.dataset.motion === "reduce";

  function fits() {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return innerWidth >= MIN_REM.width * rem && innerHeight >= MIN_REM.height * rem;
  }

  function wantedMode() {
    if (mediaFailed || reduced() || readSession(STILL_KEY) || !fits()) return "still";
    return "journey";
  }

  // --- Measuring ---------------------------------------------------------------

  const stageSize = () => ({ w: frameEl.clientWidth || innerWidth, h: frameEl.clientHeight || innerHeight });

  function measure() {
    if (mode !== "journey") return;
    root.style.setProperty("--journey-top", `${topbar ? topbar.getBoundingClientRect().height : 0}px`);
    resizeCanvas();
    placeAnchors();
    schedule();
  }

  // The eye, the strands and the brain of their held frames, in stage
  // pixels, as CSS variables: the controls are placed on and around them
  // (home.css).
  function placeAnchors() {
    const { w, h } = stageSize();
    const set = (k, v) => frameEl.style.setProperty(k, `${Math.round(v)}px`);
    const eye = anchorOnStage(ANCHORS.eye, w, h);
    set("--eye-x", eye.x);
    set("--eye-y", eye.y);
    set("--eye-w", eye.w);
    set("--eye-h", eye.h);
    set("--eye-pupil", eye.pupil);
    const strands = anchorOnStage(ANCHORS.strands, w, h);
    set("--strands-top", strands.y - strands.h);
    set("--strands-bottom", strands.y + strands.h);
    const brain = anchorOnStage(ANCHORS.brain, w, h);
    set("--brain-x", brain.x);
    set("--brain-y", brain.y);
    set("--brain-w", brain.w);
    set("--brain-h", brain.h);
    requestAnimationFrame(drawLessonLines);
  }

  // Short lines from each lesson topic towards the brain.
  function drawLessonLines() {
    if (!lessonLines || mode !== "journey") return;
    const box = frameEl.getBoundingClientRect();
    const { w, h } = stageSize();
    const brain = anchorOnStage(ANCHORS.brain, w, h);
    const parts = [];
    for (const chip of journey.querySelectorAll(".lesson-chip")) {
      const r = chip.getBoundingClientRect();
      if (!r.width) continue;
      const cx = r.left - box.left + r.width / 2;
      const cy = r.top - box.top + r.height / 2;
      const dx = brain.x - cx;
      const dy = brain.y - cy;
      // Where the line leaves the chip, and where it meets the brain's
      // outline (an ellipse a little inside its measured box).
      const out = Math.min(r.width / 2 / Math.abs(dx || 1e-6), r.height / 2 / Math.abs(dy || 1e-6));
      const x1 = cx + dx * out;
      const y1 = cy + dy * out;
      const inside = 1 / Math.hypot(dx / (brain.w * 0.88), dy / (brain.h * 0.88));
      const x2 = brain.x - dx * inside;
      const y2 = brain.y - dy * inside;
      const length = Math.hypot(x2 - x1, y2 - y1);
      if (length < 12) continue;
      const gap = 6 / length;
      const a = [x1 + (x2 - x1) * gap, y1 + (y2 - y1) * gap];
      const b = [x2 - (x2 - x1) * gap, y2 - (y2 - y1) * gap];
      parts.push(`<line x1="${a[0].toFixed(1)}" y1="${a[1].toFixed(1)}" x2="${b[0].toFixed(1)}" y2="${b[1].toFixed(1)}"/><circle cx="${b[0].toFixed(1)}" cy="${b[1].toFixed(1)}" r="2.5"/>`);
    }
    lessonLines.setAttribute("viewBox", `0 0 ${Math.round(w)} ${Math.round(h)}`);
    // Markup made from numbers only.
    lessonLines.innerHTML = parts.join("");
  }

  function resizeCanvas() {
    const { w, h } = stageSize();
    // The footage has 1280 × 720 pixels: drawing it with more device
    // pixels than that adds nothing. Use the device's ratio only while the
    // frame's covering size is below the footage's own.
    const cover = Math.max(w / SOURCE.width, h / SOURCE.height);
    const ratio = clamp(Math.min(devicePixelRatio || 1, 1 / cover), 1, 2);
    if (w === size.w && h === size.h && ratio === size.ratio) return;
    size = { w, h, ratio };
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    // Resizing clears the canvas: draw the last frame again at once.
    drawnKey = "";
  }

  // --- Drawing ----------------------------------------------------------------

  function render() {
    const index = clamp(Math.round(displayed), 0, SOURCE.frames - 1);
    // Frames the footage moves per drawn frame (60 a second) while moving.
    const stride = anim && !anim.waiting ? (Math.abs(anim.to - anim.from) / anim.ms) * 16.7 : 1;
    store.want(index, direction, stride);
    let bitmap = store.get(index);
    let drawIndex = index;
    // Not decoded yet (a fast transition can outrun decoding): the decoded
    // frame nearest to it on the way from the one on show, so the footage
    // keeps moving rather than holding.
    if (!bitmap && shown >= 0 && shown !== index) {
      const back = Math.sign(shown - index);
      for (let k = index + back; k !== shown; k += back) {
        const near = store.get(k);
        if (near) {
          bitmap = near;
          drawIndex = k;
          break;
        }
      }
    }
    // Still nothing: keep the last frame, but after a resize (which clears
    // the canvas) draw the last one shown rather than nothing.
    if (!bitmap && drawnKey === "" && shown >= 0) {
      bitmap = store.get(shown);
      drawIndex = shown;
    }
    if (!bitmap) return;
    const key = `${drawIndex}|${size.w}x${size.h}@${size.ratio}`;
    if (key === drawnKey) return;
    const { w, h, ratio } = size;
    const place = placeFrame(viewAt(drawIndex), w, h);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.drawImage(bitmap, place.x, place.y, place.w, place.h);
    drawnKey = key;
    shown = drawIndex;
    store.pin(shown);
    journey.dataset.frame = String(shown);
    markHeld();
  }

  // data-held: the place whose frame is on show and still (for tests and
  // the page's own styles).
  function markHeld() {
    const held = !anim && shown === PLACES[at].frame ? PLACES[at].id : "";
    if (journey.dataset.held !== held) journey.dataset.held = held;
  }

  // --- The loop ---------------------------------------------------------------

  function schedule() {
    if (!mounted || mode !== "journey" || raf || document.hidden) return;
    raf = requestAnimationFrame(tick);
  }

  function tick(now) {
    raf = 0;
    if (anim?.waiting) {
      const ready = FIRST.slice(0, ARRIVAL.to + 1).every((i) => store.has(i));
      if (ready) {
        anim.waiting = false;
        anim.start = now;
      } else if (now > anim.waitUntil) {
        // The frames are slow: show the settled spectacles instead.
        anim = null;
        displayed = SETTLED_FRAME;
        settle();
      }
    }
    if (anim && !anim.waiting) {
      const t = (now - anim.start) / anim.ms;
      displayed = t >= 1 ? anim.to : anim.from + (anim.to - anim.from) * anim.ease(t);
      if (t >= 1) {
        anim = null;
        settle();
      }
    }
    if (!anim?.waiting) render();
    // Keep going while moving, or until the frame to hold has been drawn.
    if (anim || (shown !== Math.round(displayed) && !store.failed(Math.round(displayed)))) schedule();
  }

  // --- Moving ---------------------------------------------------------------------

  // Travels to a place from the frame on show, at a pace set by the
  // distance (timeline.js). A transition already moving is replaced from
  // where it is (a reversal or a further stop), never queued. cut: straight
  // there, without the footage in between.
  function go(to, { swift = false, cut = false } = {}) {
    if (mode !== "journey" || to === null || !PLACES[to]) return;
    const target = PLACES[to].frame;
    // The arrival hadn't started (its frames were loading): begin from the
    // settled spectacles, not the fall.
    if (anim?.waiting) displayed = SETTLED_FRAME;
    const moving = !!anim;
    at = to;
    if (cut || Math.abs(target - displayed) < 0.5) {
      anim = null;
      displayed = target;
      applyPlace();
      schedule();
      settle();
      return;
    }
    direction = target > displayed ? 1 : -1;
    const ms = transitionMs(displayed, target, { swift });
    anim = { from: displayed, to: target, start: performance.now(), ms, ease: moving ? easeOut : easeInOut };
    journey.dataset.moving = "true";
    markHeld();
    applyPlace({ revealMs: ms });
    schedule();
  }

  // A scroll, swipe, key or the cue: one place on (or back).
  function move(step) {
    const to = step > 0 ? nextPlace(at) : previousPlace(at);
    if (to !== null) go(to, { swift: isSwiftGesture(at) });
  }

  function stepBy(dir) {
    const to = stepPlace(at, dir);
    if (to !== null) go(to);
  }

  function settle() {
    delete journey.dataset.moving;
    markHeld();
    const place = PLACES[at];
    const label = place.stop === "how" ? `${LABELS.how}, step ${place.step + 1} of ${STEPS.length}: ${STEP_NAMES[place.id]}` : LABELS[place.stop];
    if (status && status.textContent !== label) status.textContent = label;
    onSettle(place.id);
  }

  // Shows the place's stop and step: the other stops are hidden and inert;
  // focus inside one that is leaving goes to the new stop's heading.
  function applyPlace({ revealMs = 0 } = {}) {
    const place = PLACES[at];
    journey.dataset.place = place.id;
    journey.style.setProperty("--reveal-delay", `${Math.max(0, revealMs - 320)}ms`);
    const focused = document.activeElement;
    let lostFocus = false;
    for (const scene of scenes) {
      const active = scene.dataset.stop === place.stop;
      if (!active && scene.contains(focused)) lostFocus = true;
      scene.classList.toggle("is-active", active);
      scene.inert = !active;
    }
    if (place.stop === "how") showStep(place.step);
    for (const button of railButtons) {
      if (button.dataset.journeyGo === place.stop) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
    if (cueText) cueText.textContent = CUES[place.stop];
    if (railSkip) railSkip.hidden = place.stop === "hero";
    if (lostFocus) sceneOf(place.stop)?.querySelector("h1, h2")?.focus({ preventScroll: true });
  }

  function showStep(index) {
    steps.forEach((li, i) => {
      li.hidden = mode === "journey" && i !== index;
      if (i === index) li.setAttribute("aria-current", "step");
      else li.removeAttribute("aria-current");
    });
    if (stepCount) stepCount.textContent = `Step ${index + 1} of ${STEPS.length}`;
    if (stepPrevious) stepPrevious.setAttribute("aria-disabled", String(index === 0));
    if (stepNextLabel) stepNextLabel.textContent = index === STEPS.length - 1 ? "Continue to Lessons" : "Next step";
  }

  // --- Modes ------------------------------------------------------------------

  function setMode(next, { keepPlace = true } = {}) {
    if (next === mode) return;
    const previous = mode;
    // The section being read, kept in view across the change of layout.
    const kept = keepPlace && mounted ? (mode === "still" ? reading : readingStop()) : null;
    mode = next;
    // home.css lays Home out from this (boot.js set it before the first
    // paint).
    document.documentElement.dataset.homeMode = next;
    const still = readSession(STILL_KEY);
    for (const skip of skips) skip.textContent = still ? "Play animation" : "Skip animation";
    if (heroSkip) heroSkip.hidden = reduced() || mediaFailed || (!still && !fits());
    if (rail) rail.hidden = next !== "journey";
    if (cue) cue.hidden = next !== "journey";
    if (next === "journey") {
      store.start();
      if (kept && kept !== "page") at = placeIndex(kept);
      anim = null;
      displayed = PLACES[at].frame;
      applyPlace();
      measure();
      settle();
      if (previous && kept !== "page") scrollTo(0, 0);
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
      anim = null;
      delete journey.dataset.moving;
      delete journey.dataset.held;
      for (const scene of scenes) {
        scene.inert = false;
        scene.classList.remove("is-active");
      }
      for (const li of steps) li.hidden = false;
      reading = kept;
      if (previous === "journey" && kept && kept !== "page" && kept !== "hero") requestAnimationFrame(() => sceneOf(kept)?.scrollIntoView({ block: "start" }));
    }
  }

  // What is being read: a stop's id, "page" (Languages or the footer) or
  // null (the top of the still page).
  function readingStop() {
    if (mode === "journey") return scrollY > frameEl.offsetHeight * 0.5 ? "page" : PLACES[at].stop;
    if (scrollY < innerHeight * 0.5) return null;
    let best = null;
    let most = 0;
    for (const el of [...scenes, languages]) {
      if (!el) continue;
      const r = el.getBoundingClientRect();
      const seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (seen > most) {
        most = seen;
        best = el === languages ? "page" : el.dataset.stop;
      }
    }
    return best;
  }

  function update() {
    if (!mounted) return;
    setMode(wantedMode());
  }

  // --- Input ----------------------------------------------------------------

  // Whether the journey takes a gesture in this direction now: only while
  // the stage fills the window, and not a scroll down from Lessons (that
  // scrolls the page on) or up from the hero.
  function journeyTakes(dir) {
    if (mode !== "journey" || scrollY > 1) return false;
    if (dir > 0 && !anim && PLACES[at].stop === "lessons") return false;
    if (dir < 0 && at === 0) return false;
    return true;
  }

  function onWheel(event) {
    if (mode !== "journey" || event.ctrlKey) return;
    const read = reader.read(wheelPixels(event, innerHeight), event.timeStamp);
    if (read.fresh) {
      if (reader.own(journeyTakes(read.direction) ? "journey" : "page")) move(read.direction);
    } else if (read.trigger) move(read.direction);
    if (reader.owner === "journey" && event.cancelable) event.preventDefault();
  }

  function onTouchStart(event) {
    touch = mode === "journey" && event.touches.length === 1 ? { y: event.touches[0].clientY, owner: null, used: false } : null;
  }

  function onTouchMove(event) {
    if (!touch || event.touches.length !== 1) return;
    // A finger moving up scrolls down.
    const dy = touch.y - event.touches[0].clientY;
    if (touch.owner === null && Math.abs(dy) > 8) touch.owner = journeyTakes(Math.sign(dy)) ? "journey" : "page";
    if (touch.owner !== "journey") return;
    if (event.cancelable) event.preventDefault();
    if (!touch.used && Math.abs(dy) >= SWIPE_PX) {
      touch.used = true;
      move(Math.sign(dy));
    }
  }

  const KEYS = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 };

  function onKeyDown(event) {
    if (mode !== "journey" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    // Keys keep their own meaning in fields and in groups that use them.
    if (target?.closest("input, textarea, select, [contenteditable], [role='radiogroup'], .lang-track, dialog")) return;
    // Only on the stage, or with focus nowhere in particular.
    if (target && target !== document.body && target !== document.documentElement && !journey.contains(target)) return;
    // Left and Right move between the steps of How it works.
    if ((event.key === "ArrowLeft" || event.key === "ArrowRight") && PLACES[at].stop === "how" && scrollY <= 1) {
      event.preventDefault();
      if (!event.repeat) stepBy(event.key === "ArrowRight" ? 1 : -1);
      return;
    }
    let dir = KEYS[event.key];
    if (event.key === " ") {
      if (target?.closest("button, a, summary, [role='button']")) return;
      dir = event.shiftKey ? -1 : 1;
    }
    if (!dir || !journeyTakes(dir)) return;
    event.preventDefault();
    if (!event.repeat) move(dir);
  }

  // --- Lifecycle --------------------------------------------------------------

  function listen(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    cleanup.push(() => target.removeEventListener(type, handler, options));
  }

  // restorePlace: Back or Forward to Home returns to the place it was at
  // (no arrival, no transition); restoreY: and to its scroll position.
  function mount({ restoreY = null, restorePlace = null } = {}) {
    if (mounted) return;
    mounted = true;
    mode = "";
    reader.reset();
    const restored = restorePlace !== null && placeIndex(restorePlace) >= 0;
    at = restored ? placeIndex(restorePlace) : 0;
    setMode(wantedMode(), { keepPlace: false });
    if (restoreY !== null) scrollTo(0, restoreY);
    if (mode === "journey") {
      if (!restored && !readSession(LANDED_KEY) && scrollY < 2) {
        writeSession(LANDED_KEY, true);
        displayed = ARRIVAL.from;
        anim = { waiting: true, waitUntil: performance.now() + ARRIVAL_WAIT_MS, from: ARRIVAL.from, to: ARRIVAL.to, start: 0, ms: ARRIVAL_MS, ease: (t) => t };
        journey.dataset.moving = "true";
        markHeld();
      }
      schedule();
    } else if (restored && PLACES[at].stop !== "hero" && restoreY === null) {
      sceneOf(PLACES[at].stop)?.scrollIntoView({ block: "start" });
    }

    listen(window, "wheel", onWheel, { passive: false });
    listen(
      window,
      "scroll",
      () => {
        if (mode === "still") reading = readingStop();
      },
      { passive: true }
    );
    listen(frameEl, "touchstart", onTouchStart, { passive: true });
    listen(frameEl, "touchmove", onTouchMove, { passive: false });
    listen(frameEl, "touchend", () => (touch = null), { passive: true });
    listen(document, "keydown", onKeyDown);
    listen(window, "resize", () => {
      update();
      measure();
    });
    listen(document, "visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        // Nothing is seen: finish the transition rather than resume it.
        if (anim) {
          anim = null;
          displayed = PLACES[at].frame;
          settle();
        }
        store.pause();
      } else {
        if (mode === "journey") store.resume();
        drawnKey = "";
        schedule();
      }
    });
    for (const button of railButtons) listen(button, "click", () => goTo(button.dataset.journeyGo, { focus: false }));
    if (cue) {
      listen(cue, "click", () => {
        if (PLACES[at].stop === "lessons" && !anim) languages?.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
        else move(1);
      });
    }
    if (stepPrevious) listen(stepPrevious, "click", () => stepBy(-1));
    if (stepNext) listen(stepNext, "click", () => stepBy(1));
    for (const skip of skips) {
      listen(skip, "click", () => {
        writeSession(STILL_KEY, !readSession(STILL_KEY));
        update();
        // The rail's button goes with the journey: keep focus on the one
        // that is shown.
        if (heroSkip && !heroSkip.hidden && !skip.checkVisibility?.()) heroSkip.focus({ preventScroll: true });
      });
    }
    const settings = new MutationObserver(() => {
      update();
      drawnKey = "";
      schedule();
    });
    settings.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion", "data-theme"] });
    cleanup.push(() => settings.disconnect());
    if (typeof ResizeObserver === "function") {
      // The stage changes size with the window and the theme (the dark
      // frame).
      const stage = new ResizeObserver(() => measure());
      stage.observe(frameEl);
      cleanup.push(() => stage.disconnect());
    }
  }

  function unmount() {
    if (!mounted) return;
    mounted = false;
    cancelAnimationFrame(raf);
    raf = 0;
    for (const off of cleanup.splice(0)) off();
    store.release();
    anim = null;
    touch = null;
    shown = -1;
    drawnKey = "";
    mode = "";
    delete journey.dataset.moving;
  }

  // Goes to a stop or step (the Modes link, the section buttons). Next to
  // the current place it plays the footage; further away it goes straight
  // there, without playing every transition on the way.
  // cut: straight there even next door (arriving from another view).
  function goTo(id, { focus = true, cut = false } = {}) {
    const i = placeIndex(id);
    if (i < 0) return;
    const stop = PLACES[i].stop;
    if (mode === "journey") {
      if (scrollY > 0) scrollTo(0, 0);
      const near = Math.abs(i - at) <= 1 && !anim?.waiting;
      if (PLACES[i].stop !== PLACES[at].stop || anim) go(i, { cut: cut || !near });
    } else {
      at = i;
      sceneOf(stop)?.scrollIntoView({ block: "start" });
    }
    if (focus) sceneOf(stop)?.querySelector("h1, h2")?.focus({ preventScroll: true });
  }

  return {
    mount,
    unmount,
    goTo,
    get mode() {
      return mode;
    },
    get place() {
      return PLACES[at].id;
    },
    // After the lesson topics are filled in (their size sets the lines).
    relayout: () => requestAnimationFrame(drawLessonLines),
  };
}
