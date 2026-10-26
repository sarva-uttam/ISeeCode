// Home's scroll journey (HOME-SCROLL-JOURNEY): the owner's footage behind
// Home's sections, played by ordinary scrolling.
//
// - Arrival: on a fresh entry at the top of Home, the spectacles fall and
//   land (frames 0–20, once, at the footage's own speed); the settled
//   frame then stays until the visitor scrolls. Text and controls work
//   from the start; nothing waits for the animation.
// - Scrolling: the page scrolls normally (no captured wheel, no snapping,
//   no locks). The scroll offset maps to a position on the timeline
//   (timeline.js): a held frame while a section is read, the footage in
//   between, forwards or backwards. When scrolling stops, the frame stops.
//   A large jump catches up in a few hundred milliseconds instead of
//   playing every frame; scrolling during the arrival takes over from
//   where the arrival is, never going back.
// - Drawing: one canvas behind the content (pointer-events: none),
//   redrawn only when the frame or its placement changes, at most at the
//   footage's own resolution (never at the device pixel ratio for its own
//   sake). While a frame is still loading the last one stays.
// - Still pages: reduced motion (the system or Settings), Skip animation
//   (for this session), windows too small for the composition (narrow,
//   zoomed or with enlarged text) and footage that fails to load all get
//   the ordinary stacked page with still pictures (<html data-home-mode=
//   "still">; "journey" otherwise).
// - Only while Home is shown: mount() starts it once (a second call does
//   nothing); unmount() removes every listener and observer, cancels
//   pending downloads and frames, and releases decoded frames. A hidden
//   tab stops drawing and downloading.

import { ARRIVAL, ARRIVAL_MS, HOLDS, SOURCE, buildTrack, frameUrl, holdRange, placeFrame, positionAt, sample, scrollForHold } from "./timeline.js";
import { createFrameStore } from "./frames.js";

const STILL_KEY = "iseecode.home.still";
// Frames the arrival needs, then the held ones; the rest follow.
const FIRST = [...Array.from({ length: ARRIVAL.to - ARRIVAL.from + 1 }, (_, i) => ARRIVAL.from + i), ...HOLDS.map((h) => h.frame)];
const ESSENTIAL = new Set(FIRST);
// How long the arrival may wait for its frames before it is skipped.
const ARRIVAL_WAIT_MS = 1200;
// The smallest window (in rem) the composition stays clear in.
const MIN_REM = { width: 64, height: 36 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

function readStill() {
  try {
    return sessionStorage.getItem(STILL_KEY) === "1";
  } catch {
    return false;
  }
}

function writeStill(still) {
  try {
    if (still) sessionStorage.setItem(STILL_KEY, "1");
    else sessionStorage.removeItem(STILL_KEY);
  } catch {}
}

export function createJourney({ root }) {
  const journey = root.querySelector("[data-journey]");
  const stage = journey.querySelector(".journey-stage");
  const canvas = stage.querySelector("canvas");
  const skip = root.querySelector("[data-journey-skip]");
  const modesPin = journey.querySelector("[data-eye-anchor]");
  const sceneEls = HOLDS.map((hold) => journey.querySelector(`[data-scene="${hold.id}"]`));
  const topbar = document.querySelector(".topbar");
  const supported = typeof createImageBitmap === "function" && !!canvas.getContext;
  const ctx = supported ? canvas.getContext("2d", { alpha: true }) : null;

  let mediaFailed = !supported || !ctx;
  let mounted = false;
  let mode = "still";
  let track = [];
  let raf = 0;
  let lastTime = 0;
  let displayed = 0;
  let target = 0;
  let direction = 1;
  let shown = -1;
  let drawnKey = "";
  let size = { w: 0, h: 0, ratio: 1 };
  // Arrival: "idle" (none), "waiting" (for its frames), "playing", "done".
  let arrival = { state: "idle", start: 0, waitUntil: 0 };
  let cleanup = [];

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

  const theme = () => (document.documentElement.dataset.theme === "light" ? "light" : "dark");
  const reduced = () => document.documentElement.dataset.motion === "reduce";

  function fits() {
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    return innerWidth >= MIN_REM.width * rem && innerHeight >= MIN_REM.height * rem;
  }

  function wantedMode() {
    if (mediaFailed || reduced() || readStill() || !fits()) return "still";
    return "journey";
  }

  // --- Measuring ---------------------------------------------------------------

  function measure() {
    if (mode !== "journey") return;
    root.style.setProperty("--journey-top", `${topbar ? topbar.offsetHeight : 0}px`);
    const vh = innerHeight;
    const ranges = HOLDS.map((hold, i) => {
      const r = sceneEls[i].getBoundingClientRect();
      return holdRange(hold, { top: r.top + scrollY, bottom: r.bottom + scrollY }, vh);
    });
    track = buildTrack(ranges);
    placeEyeAnchor();
    resizeCanvas();
    drawnKey = "";
    schedule();
  }

  function stageBox(themeName, w, h) {
    if (themeName === "light") return { x: 0, y: 0, w, h };
    const top = Math.max(h * 0.1, (topbar ? topbar.offsetHeight : 0) + 16);
    const x = Math.round(w * 0.45);
    return { x, y: Math.round(top), w: Math.round(w * 0.97) - x, h: Math.round(h * 0.94 - top) };
  }

  // The mode choices sit around the eye of the held frame: its centre,
  // outline and pupil, in window pixels, as CSS variables on the pinned
  // panel (which is the window's size while it is pinned).
  function placeEyeAnchor() {
    if (!modesPin) return;
    const hold = HOLDS.find((h) => h.eye);
    const name = theme();
    const { w, h } = stageSize();
    const box = stageBox(name, w, h);
    const at = placeFrame(hold[name], box.w, box.h);
    const set = (k, v) => modesPin.style.setProperty(k, `${Math.round(v)}px`);
    set("--eye-x", box.x + at.x + hold.eye.x * at.w);
    set("--eye-y", box.y + at.y + hold.eye.y * at.h);
    set("--eye-w", hold.eye.w * at.w);
    set("--eye-h", hold.eye.h * at.h);
    set("--eye-pupil", hold.eye.pupil * at.h);
    if (name === "dark") set("--stage-left", box.x);
    else modesPin.style.removeProperty("--stage-left");
  }

  // The stage's own size (the window less any scroll bar), so the frame
  // is never stretched.
  const stageSize = () => ({ w: stage.clientWidth || innerWidth, h: stage.clientHeight || innerHeight });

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

  function draw(bitmap, state) {
    const name = theme();
    const { w, h, ratio } = size;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const box = stageBox(name, w, h);
    const at = placeFrame(state.view, box.w, box.h);
    const bg = getComputedStyle(stage).getPropertyValue("--stage-bg").trim() || "#e7e1d7";
    ctx.save();
    if (name === "dark") {
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(box.x, box.y, box.w, box.h, 18);
      else ctx.rect(box.x, box.y, box.w, box.h);
      ctx.clip();
    }
    ctx.fillStyle = bg;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    const x = box.x + at.x;
    const y = box.y + at.y;
    ctx.drawImage(bitmap, x, y, at.w, at.h);
    // Open edges (a frame smaller than the window) fade into the page
    // colour, which is the footage's own.
    fadeEdges(bg, { x, y, w: at.w, h: at.h }, box);
    // Subdued: blended towards the page colour (light) or dimmed (dark).
    if (state.dim > 0) {
      ctx.globalAlpha = name === "light" ? state.dim : state.dim * 0.55;
      ctx.fillStyle = name === "light" ? bg : getComputedStyle(stage).getPropertyValue("--stage-dim").trim() || "#1d1f22";
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  function fadeEdges(bg, img, box) {
    // A band along each open edge, from the page colour to the same
    // colour fully transparent (so no grey creeps into the blend).
    const clear = transparentOf(bg);
    const across = Math.min(img.w * 0.18, 220);
    const down = Math.min(img.h * 0.14, 120);
    const bands = [];
    if (img.x > box.x + 0.5) bands.push([img.x, 0, img.x + across, 0, img.x, img.y, across, img.h]);
    if (img.x + img.w < box.x + box.w - 0.5) bands.push([img.x + img.w, 0, img.x + img.w - across, 0, img.x + img.w - across, img.y, across, img.h]);
    if (img.y > box.y + 0.5) bands.push([0, img.y, 0, img.y + down, img.x, img.y, img.w, down]);
    if (img.y + img.h < box.y + box.h - 0.5) bands.push([0, img.y + img.h, 0, img.y + img.h - down, img.x, img.y + img.h - down, img.w, down]);
    for (const [x0, y0, x1, y1, rx, ry, rw, rh] of bands) {
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, bg);
      g.addColorStop(1, clear);
      ctx.fillStyle = g;
      ctx.fillRect(rx - 0.5, ry - 0.5, rw + 1, rh + 1);
    }
  }

  // --- The loop ---------------------------------------------------------------

  function schedule() {
    if (!mounted || mode !== "journey" || raf || document.hidden) return;
    raf = requestAnimationFrame(tick);
  }

  function tick(now) {
    raf = 0;
    const dt = lastTime ? Math.min(100, now - lastTime) : 16.7;
    lastTime = now;
    target = positionAt(track, scrollY);
    let moving = false;

    if (arrival.state === "waiting") {
      const ready = FIRST.slice(0, ARRIVAL.to + 1).every((i) => store.has(i));
      if (target > 0 || now > arrival.waitUntil) arrival.state = "done";
      else if (ready) arrival = { state: "playing", start: now, waitUntil: 0 };
      else moving = true;
    }
    if (arrival.state === "playing") {
      const at = -1 + (now - arrival.start) / ARRIVAL_MS;
      if (target > 0) {
        // Scrolled during the arrival: carry on from here towards the
        // scroll position.
        arrival.state = "done";
        displayed = Math.min(0, at);
      } else if (at >= 0) {
        arrival.state = "done";
        displayed = 0;
      } else {
        displayed = at;
        moving = true;
      }
    }
    if (arrival.state === "waiting") {
      // Nothing to show yet: the page colour, as before the footage.
    } else if (arrival.state !== "playing") {
      const from = sample(displayed, "light").frame;
      const to = sample(target, "light").frame;
      if (Math.abs(to - from) <= 2) displayed = target;
      else {
        // Catch up quickly instead of queueing every frame.
        displayed += (target - displayed) * (1 - Math.pow(0.6, dt / 16.7));
        moving = true;
      }
    }
    if (journey.dataset.arrival !== arrival.state) journey.dataset.arrival = arrival.state;
    if (target !== displayed) direction = target > displayed ? 1 : -1;
    if (arrival.state !== "waiting") render();
    if (moving) schedule();
    else lastTime = 0;
  }

  function render() {
    const state = sample(displayed, theme());
    const index = clamp(Math.round(state.frame), 0, SOURCE.frames - 1);
    store.want(index, direction);
    const held = state.held >= 0 ? HOLDS[state.held].id : "";
    if (journey.dataset.held !== held) journey.dataset.held = held;
    let bitmap = store.get(index);
    let drawIndex = index;
    // Not decoded yet: keep the last frame, but after a resize (which
    // clears the canvas) draw the nearest decoded one rather than nothing.
    if (!bitmap && drawnKey === "" && shown >= 0) {
      bitmap = store.get(shown);
      drawIndex = shown;
    }
    if (!bitmap) return;
    const key = `${drawIndex}|${theme()}|${size.w}x${size.h}@${size.ratio}|${state.view.focus.join()}|${state.view.zoom}|${state.view.at?.join()}|${state.dim.toFixed(3)}`;
    if (key === drawnKey) return;
    draw(bitmap, state);
    drawnKey = key;
    shown = drawIndex;
    store.pin(shown);
    journey.dataset.frame = String(shown);
  }

  // --- Modes ------------------------------------------------------------------

  function setMode(next, { keepPlace = true } = {}) {
    if (next === mode) return;
    // Keep the section being read in view across the change of layout.
    const reading = keepPlace && mounted ? readingScene() : null;
    mode = next;
    // home.css lays Home out from this (boot.js set it before the first
    // paint).
    document.documentElement.dataset.homeMode = next;
    if (skip) {
      const still = readStill();
      skip.hidden = reduced() || mediaFailed || (!still && !fits());
      skip.textContent = still ? "Play animation" : "Skip animation";
    }
    if (next === "journey") {
      store.start();
      measure();
    } else {
      cancelAnimationFrame(raf);
      raf = 0;
      arrival.state = "done";
      delete journey.dataset.held;
    }
    if (reading) requestAnimationFrame(() => reading.scrollIntoView({ block: "start" }));
  }

  // The section most in view (none near the top of the page).
  function readingScene() {
    if (scrollY < innerHeight * 0.5) return null;
    let best = null;
    let most = 0;
    for (const el of sceneEls) {
      const r = el.getBoundingClientRect();
      const seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (seen > most) {
        most = seen;
        best = el;
      }
    }
    return best;
  }

  function update() {
    if (!mounted) return;
    setMode(wantedMode());
  }

  // --- Lifecycle --------------------------------------------------------------

  function listen(target, type, handler, options) {
    target.addEventListener(type, handler, options);
    cleanup.push(() => target.removeEventListener(type, handler, options));
  }

  function mount({ restoreY = null } = {}) {
    if (mounted) return;
    mounted = true;
    mode = "";
    setMode(wantedMode(), { keepPlace: false });
    if (restoreY !== null) scrollTo(0, restoreY);
    if (mode === "journey") {
      measure();
      // A fresh entry at the top plays the arrival; anywhere else starts
      // where the page is.
      displayed = positionAt(track, scrollY);
      target = displayed;
      if (displayed === 0 && scrollY < 2) arrival = { state: "waiting", start: 0, waitUntil: performance.now() + ARRIVAL_WAIT_MS };
      else arrival = { state: "done", start: 0, waitUntil: 0 };
      schedule();
    }

    listen(window, "scroll", schedule, { passive: true });
    listen(window, "resize", () => {
      update();
      measure();
    });
    listen(document, "visibilitychange", () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        // Nothing is seen: finish the arrival rather than resume it later.
        if (arrival.state === "playing" || arrival.state === "waiting") {
          arrival.state = "done";
          displayed = Math.max(displayed, 0);
        }
        store.pause();
      } else {
        if (mode === "journey") store.resume();
        drawnKey = "";
        schedule();
      }
    });
    // Mode choices: focusing one while its frame isn't held brings the
    // eye scene into view, so focus is never on something unseen.
    if (modesPin) {
      listen(modesPin, "focusin", (event) => {
        if (mode !== "journey" || journey.dataset.held === "modes" || !event.target.closest("[data-eye-control]")) return;
        goTo("modes", { focus: false });
      });
    }
    if (skip) {
      listen(skip, "click", () => {
        writeStill(!readStill());
        update();
      });
    }
    const settings = new MutationObserver(() => {
      update();
      placeEyeAnchor();
      drawnKey = "";
      schedule();
    });
    settings.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion", "data-theme"] });
    cleanup.push(() => settings.disconnect());
    if (typeof ResizeObserver === "function") {
      // Content that changes height (fonts, pictures, opened details)
      // moves the holds.
      const content = new ResizeObserver(() => measure());
      content.observe(journey);
      cleanup.push(() => content.disconnect());
    }
  }

  function unmount() {
    if (!mounted) return;
    mounted = false;
    cancelAnimationFrame(raf);
    raf = 0;
    lastTime = 0;
    for (const off of cleanup.splice(0)) off();
    store.release();
    arrival.state = "idle";
    shown = -1;
    drawnKey = "";
    mode = "";
  }

  // Scrolls to a section (the Modes link); in the journey, to where its
  // frame is held.
  function goTo(id, { focus = true } = {}) {
    const i = HOLDS.findIndex((h) => h.id === id);
    const el = sceneEls[i];
    if (!el) return;
    arrival.state = "done";
    if (mode === "journey") {
      measure();
      scrollTo(0, Math.ceil(scrollForHold(track, i)) + 1);
    } else el.scrollIntoView({ block: "start" });
    if (focus) el.querySelector("h2, h1")?.focus({ preventScroll: true });
    schedule();
  }

  return {
    mount,
    unmount,
    goTo,
    get mode() {
      return mode;
    },
  };
}

// "#e7e1d7" or "rgb(…)" → the same colour, fully transparent.
function transparentOf(colour) {
  const hex = /^#([0-9a-f]{6})$/i.exec(colour);
  if (hex) {
    const n = parseInt(hex[1], 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},0)`;
  }
  const rgb = /^rgba?\(([^)]+)\)$/.exec(colour);
  if (rgb) {
    const [r, g, b] = rgb[1].split(",").map((v) => parseFloat(v));
    return `rgba(${r},${g},${b},0)`;
  }
  return "rgba(0,0,0,0)";
}
