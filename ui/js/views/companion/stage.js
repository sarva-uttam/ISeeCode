// The travelling companion on Home (HOME-COMPANION): one figure that rests
// in reserved places beside the page's sections and moves between them
// through open space as the visitor scrolls. The rules (states, priority,
// section choice, routes) are in motion.js; this module measures the page,
// draws and forwards input. The drawing is behind figure.js.
//
// Markup it expects inside `root` (a positioned element holding every
// section):
//   [data-companion]                     the figure, with .companion-figure,
//                                        .companion-body (boop button) and
//                                        two [data-hand] buttons whose
//                                        aria-controls name their messages
//   [data-companion-slot="hero"]         the hero's reserved place, holding
//     [data-companion-place]             the box the figure fills there
//   [data-companion-section="id"]        each section's column, in order,
//     data-companion-side="left|right|slot"
//   [data-companion-gap]                 the open band after each section
//   [data-companion-slot="footer"] [data-companion-place]  the last rest
//   [data-companion-pause]               the Pause animation toggle
//
// Places are measured after layout and again on every resize; nothing uses
// fixed viewport coordinates. When the side lanes are too narrow for the
// figure (a narrow window, browser zoom, enlarged text), or motion is
// reduced, it stays in the hero's place, in the page flow.

import { CONFIG, createMachine, pickSection, planRoute, planLaneRoute, evaluate, routeIsClear } from "./motion.js";
import { createFallbackFigure } from "./figure.js";

// What counts as content the figure must never cover on its way.
const OBSTACLES = "h1,h2,h3,h4,p,li,a,button,input,select,textarea,img,svg,figure,pre,table,[role=radio],[data-companion-avoid]";
const LANE_MARGIN = 16;
const LANE_SCALE_MAX = 0.5;
const MIN_LANE_HEIGHT = 96;
// The hold in the middle of a gap happens once, between these sections.
const HOLD_BETWEEN = ["how", "languages"];

const safeSession = {
  get(key) {
    try {
      return sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value === null) sessionStorage.removeItem(key);
      else sessionStorage.setItem(key, value);
    } catch {}
  },
};

export function createCompanionStage({ root, config = CONFIG, pauseKey = "iseecode.companion.paused", onState = () => {}, now = () => performance.now() }) {
  const el = root.querySelector("[data-companion]");
  const body = el.querySelector(".companion-body");
  const hands = { left: el.querySelector('[data-hand="left"]'), right: el.querySelector('[data-hand="right"]') };
  const messages = { left: document.getElementById(hands.left.getAttribute("aria-controls")), right: document.getElementById(hands.right.getAttribute("aria-controls")) };
  const pauseButton = root.querySelector("[data-companion-pause]");
  const heroPlace = root.querySelector('[data-companion-slot="hero"] [data-companion-place]');
  const figure = createFallbackFigure(el);
  el.dataset.renderer = figure.kind;

  const machine = createMachine({
    onChange(next) {
      el.dataset.state = next;
      onState(next);
    },
  });
  el.dataset.state = machine.state;

  // Geometry, from measure().
  let base = { w: 0, h: 0 };
  let anchors = new Map();
  let order = [];
  let gaps = [];
  let lanes = false;

  // Where the figure is (settled anchor or the route being followed).
  let at = null; // section id it rests at (or left from)
  let goal = null; // section id it is going to (or rests at)
  let point = null; // { x, y, s, facing } now
  let route = null; // { kind: "path" | "fade", from, to, legs/duration }
  let clock = 0;
  let direction = 1;

  // Effects layered on the figure.
  let boopStart = -1;
  let peekStart = -1;
  let sway = 0;
  let swayTarget = 0;
  let pose = null;

  let frame = 0;
  let lastFrame = 0;
  let mounted = false;
  let mode = "live"; // "live" | "inline" (narrow) | "static" (reduced)
  let paused = safeSession.get(pauseKey) === "1";

  // Scroll speed, for settling directly on a fast scroll.
  let lastScroll = { y: 0, t: 0 };
  let scrollSpeed = 0;

  // Idle peek.
  let lastActivity = 0;
  let lastPeek = -Infinity;
  let peekedIn = null;
  let peekTimer = 0;

  // Hand messages.
  const openedBy = { left: null, right: null };
  const timers = { left: 0, right: 0, dwellLeft: 0, dwellRight: 0 };

  // Drag.
  let drag = null;
  let suppressClick = false;

  const cleanups = [];
  const listen = (target, type, handler, options) => {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  const reduced = () => document.documentElement.dataset.motion === "reduce";

  // --- Measuring --------------------------------------------------------------

  function rel(rect, origin) {
    return { left: rect.left - origin.left, top: rect.top - origin.top, right: rect.right - origin.left, bottom: rect.bottom - origin.top };
  }

  function measure() {
    const origin = root.getBoundingClientRect();
    const hero = rel(heroPlace.getBoundingClientRect(), origin);
    base = { w: hero.right - hero.left, h: hero.bottom - hero.top };
    const sections = [...root.querySelectorAll("[data-companion-section]")];
    order = sections.map((s) => s.dataset.companionSection);
    gaps = [...root.querySelectorAll("[data-companion-gap]")].map((g) => rel(g.getBoundingClientRect(), origin));
    const width = origin.right - origin.left;
    const boxes = sections.map((s) => rel(s.getBoundingClientRect(), origin));
    // One scale for every lane, from the narrowest lane.
    const laneWidths = sections.flatMap((s, i) => (s.dataset.companionSide === "left" ? [boxes[i].left] : s.dataset.companionSide === "right" ? [width - boxes[i].right] : []));
    const laneScale = Math.min(LANE_SCALE_MAX, (Math.min(...laneWidths) - 2 * LANE_MARGIN) / base.w);
    lanes = base.w > 0 && laneWidths.length > 0 && laneScale * base.h >= MIN_LANE_HEIGHT;
    anchors = new Map();
    sections.forEach((section, i) => {
      const id = order[i];
      const box = boxes[i];
      const side = section.dataset.companionSide;
      if (side === "slot") {
        const place = rel(section.querySelector("[data-companion-place]").getBoundingClientRect(), origin);
        anchors.set(id, {
          id,
          x: (place.left + place.right) / 2,
          y: (place.top + place.bottom) / 2,
          s: base.h ? (place.bottom - place.top) / base.h : 1,
          facing: section.dataset.companionFacing || "left",
          section: box,
        });
        return;
      }
      const s = laneScale;
      const h = base.h * s;
      const x = side === "left" ? box.left / 2 : (box.right + width) / 2;
      const y = Math.min(box.top + h / 2 + 4, Math.max(box.top + h / 2, box.bottom - h / 2));
      anchors.set(id, { id, x, y, s, facing: side === "left" ? "right" : "left", pose: section.dataset.companionPose || null, section: box });
    });
  }

  function obstacles() {
    const origin = root.getBoundingClientRect();
    const list = [];
    for (const node of root.querySelectorAll(OBSTACLES)) {
      if (el.contains(node) || node.closest("[data-companion-place]")) continue;
      const r = node.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      list.push(rel(r, origin));
    }
    return list;
  }

  // --- Drawing ----------------------------------------------------------------

  function place(p, opacity = 1) {
    point = p;
    if (mode !== "live") {
      el.style.transform = "";
      el.style.opacity = "";
      return;
    }
    el.style.width = `${base.w}px`;
    el.style.height = `${base.h}px`;
    el.style.transform = `translate(${(p.x - base.w / 2).toFixed(2)}px, ${(p.y - base.h / 2).toFixed(2)}px) scale(${p.s.toFixed(4)})`;
    el.style.opacity = opacity === 1 ? "" : opacity.toFixed(3);
  }

  function drawFigure(t) {
    let lift = 0;
    let squash = 0;
    let scale = 1;
    let rotate = sway;
    if (boopStart >= 0) {
      const p = Math.min(1, (t - boopStart) / config.boopMs);
      // Squash, a small hop and a settle.
      squash = p < 0.25 ? 0.09 * (p / 0.25) : 0.09 * Math.cos(((p - 0.25) / 0.75) * Math.PI * 1.5) * (1 - p);
      lift = -14 * Math.sin(Math.min(1, p / 0.7) * Math.PI);
    }
    if (peekStart >= 0) {
      const p = Math.min(1, (t - peekStart) / config.peekMs);
      const k = Math.sin(p * Math.PI);
      scale = 1 + 0.04 * k;
      lift += -5 * k;
      rotate += (point?.facing === "right" ? 3 : -3) * k;
    }
    const current = pose || anchors.get(goal)?.pose;
    if (current === "lookDown") {
      lift += 5;
      squash += 0.02;
    } else if (current === "lean" && !route) {
      rotate += point?.facing === "right" ? 4 : -4;
    }
    figure.apply({ facing: point?.facing || "left", rotate, lift, squash, scale });
  }

  // --- The loop: runs only while something moves ------------------------------

  function needsFrames() {
    return route || boopStart >= 0 || peekStart >= 0 || drag || Math.abs(sway) > 0.05 || Math.abs(swayTarget) > 0.05;
  }

  function kick() {
    if (frame || !mounted) return;
    lastFrame = now();
    frame = requestAnimationFrame(tick);
  }

  function tick() {
    frame = 0;
    const t = now();
    const dt = Math.min(64, t - lastFrame);
    lastFrame = t;
    if (route) {
      clock += dt * direction;
      if (route.kind === "fade") {
        const half = route.duration / 2;
        const c = Math.max(0, Math.min(route.duration, clock));
        place(c < half ? route.from : route.to, c < half ? 1 - c / half : (c - half) / half);
        pose = null;
      } else {
        const p = evaluate(route, clock);
        pose = p.pose;
        place(p);
      }
      if ((direction > 0 && clock >= route.duration) || (direction < 0 && clock <= 0)) arrive();
    }
    if (boopStart >= 0 && t - boopStart >= config.boopMs) {
      boopStart = -1;
      const result = machine.request("boopEnd");
      if (result.travel) travelTo(result.travel);
    }
    if (peekStart >= 0 && t - peekStart >= config.peekMs) {
      peekStart = -1;
      machine.request("peekEnd");
      update();
    }
    if (!drag) swayTarget *= Math.exp(-dt / 140);
    sway += (swayTarget - sway) * Math.min(1, dt / 70);
    if (!drag && Math.abs(swayTarget) < 0.05 && Math.abs(sway) < 0.05) sway = swayTarget = 0;
    drawFigure(t);
    if (needsFrames()) kick();
  }

  // --- Sections and travel ----------------------------------------------------

  const anchorPoint = (id) => {
    const a = anchors.get(id);
    return a ? { x: a.x, y: a.y, s: a.s, facing: a.facing } : null;
  };

  function heroVisible() {
    const r = heroPlace.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight;
  }

  function sectionsForPicking() {
    const origin = root.getBoundingClientRect();
    const top = origin.top + window.scrollY;
    return order.map((id) => {
      const box = anchors.get(id).section;
      return { id, top: box.top + top, bottom: box.bottom + top };
    });
  }

  function target() {
    return pickSection({
      sections: sectionsForPicking(),
      scrollY: window.scrollY,
      viewportH: window.innerHeight,
      docH: document.documentElement.scrollHeight,
      current: goal,
      heroVisible: heroVisible(),
      config,
    });
  }

  function settleAt(id) {
    at = goal = id;
    el.dataset.at = id;
    delete el.dataset.route;
    route = null;
    clock = 0;
    direction = 1;
    pose = null;
    const p = anchorPoint(id);
    if (p) place(p);
    el.classList.toggle("is-at-hero", id === order[0] || mode !== "live");
    syncFocusability();
  }

  function arrive() {
    const reached = direction > 0 ? route.toId : route.fromId;
    if (measureAfterJourney) {
      measureAfterJourney = false;
      measure();
    }
    settleAt(reached);
    peekedIn = peekedIn === reached ? peekedIn : null;
    const result = machine.request("arrived");
    if (result.travel && result.travel !== reached) travelTo(result.travel);
    else update();
  }

  function travelTo(id) {
    if (mode !== "live" || paused) return;
    if (id === goal && !route) return;
    // Reversing on the same path: run the clock back.
    if (route && route.kind === "path" && id === route.fromId && direction > 0) {
      direction = -1;
      goal = id;
      return;
    }
    if (route && route.kind === "path" && id === route.toId && direction < 0) {
      direction = 1;
      goal = id;
      return;
    }
    // Another section while on the way: finish this journey first; arriving
    // looks again (and fades if the visitor has gone further than the next
    // section), so a fast scroll doesn't race through every leg.
    if (route) return;
    const from = point || anchorPoint(at);
    const to = anchorPoint(id);
    if (!from || !to) return;
    closeMessages();
    if (machine.state !== "travelling") {
      const result = machine.request("travel", id);
      if (!result.accepted) return;
    }
    const fromId = at;
    const i = order.indexOf(fromId);
    const j = order.indexOf(id);
    const fast = Math.abs(i - j) !== 1 || document.hidden;
    let path = null;
    if (!fast) {
      const gap = gaps[Math.min(i, j)];
      const fromAnchor = anchors.get(fromId);
      const sameSide = fromAnchor && Math.abs(fromAnchor.x - to.x) < 1;
      const hold = HOLD_BETWEEN.includes(fromId) && HOLD_BETWEEN.includes(id);
      path = sameSide ? planLaneRoute({ from, to, config }) : planRoute({ from, to, gap, hold, figureH: base.h, config });
      if (path && !routeIsClear(path, obstacles(), base.w, base.h)) path = null;
    }
    route = path ? { kind: "path", ...path, fromId, toId: id } : { kind: "fade", from, to, duration: config.fadeMs * 2, fromId, toId: id };
    clock = 0;
    direction = 1;
    goal = id;
    // Observable by the prototype and the tests.
    el.dataset.route = `${route.kind}:${fromId}>${id}`;
    el.classList.remove("is-at-hero");
    syncFocusability();
    kick();
  }

  let settleTimer = 0;
  let jumping = false;
  let jumpStart = 0;
  let jumpFrom = 0;
  function update() {
    if (!mounted || mode !== "live" || paused) return;
    // A fast scroll or a jump (End, Home, Page Up/Down, Space): decide once
    // the scrolling stops, so the companion goes straight to where the
    // reader lands.
    clearTimeout(settleTimer);
    const quiet = now() - lastScroll.t >= config.fastSettleMs;
    // A jump key: wait for its scroll to begin (some browsers start it a
    // little later) and then to stop.
    const waitingForJump = jumping && ((window.scrollY === jumpFrom && now() - jumpStart < 600) || (window.scrollY !== jumpFrom && !quiet));
    if (waitingForJump || (scrollSpeed > config.fastScroll && !quiet)) {
      settleTimer = setTimeout(update, config.fastSettleMs);
      return;
    }
    jumping = false;
    const next = target();
    if (!next) return;
    if (route) {
      if (next !== goal) travelTo(next);
      return;
    }
    if (next === at) return;
    const result = machine.request("travel", next);
    if (!result.accepted) return;
    travelTo(next);
  }

  let updateFrame = 0;
  function onScroll() {
    const t = now();
    const y = window.scrollY;
    if (lastScroll.t) scrollSpeed = Math.abs(y - lastScroll.y) / Math.max(1, t - lastScroll.t);
    lastScroll = { y, t };
    activity();
    if (updateFrame) return;
    updateFrame = requestAnimationFrame(() => {
      updateFrame = 0;
      update();
      // The speed decays when scrolling stops.
      setTimeout(() => {
        if (now() - lastScroll.t > 90) scrollSpeed = 0;
      }, 100);
    });
  }

  // --- Modes: live, inline (narrow), static (reduced motion) -------------------

  // restAt: where to rest after measuring again (a resize keeps the
  // companion at its place; normal travel then decides whether to move).
  function chooseMode({ restAt = null } = {}) {
    measure();
    const next = reduced() ? "static" : lanes ? "live" : "inline";
    const changed = next !== mode;
    mode = next;
    el.classList.toggle("is-floating", mode === "live");
    el.classList.toggle("is-static", mode === "static");
    root.classList.toggle("companion-static", mode === "static");
    root.classList.toggle("companion-lanes", mode === "live");
    if (mode === "static") {
      if (machine.state !== "staticFallback") machine.request("static");
      cancelEffects();
      route = null;
      showMessagesStatically(true);
    } else {
      showMessagesStatically(false);
      if (machine.state === "staticFallback") machine.request("live");
      if (paused && machine.state !== "paused") machine.request("pause");
    }
    if (mode !== "live") {
      route = null;
      settleAt(order[0]);
      el.style.width = el.style.height = "";
      return changed;
    }
    // Live: rest at the kept place, or where the page is (no journey on
    // arrival or return).
    if (route) route = null;
    if (machine.state === "travelling") machine.request("arrived");
    const keep = !changed && restAt && anchors.has(restAt) ? restAt : null;
    const id = keep || (paused && at && anchors.has(at) ? at : target() || order[0]);
    settleAt(id);
    return changed;
  }

  function showMessagesStatically(on) {
    for (const side of ["left", "right"]) {
      messages[side].hidden = !on;
      hands[side].setAttribute("aria-expanded", "false");
    }
  }

  // The body is a button only where the figure rests in the hero (or stays
  // in the page flow); elsewhere it is pointer-only, so the Tab order never
  // jumps to a figure far down the page.
  function syncFocusability() {
    const atHero = mode === "inline" || (mode === "live" && !route && at === order[0]);
    const interactive = mode !== "static";
    body.tabIndex = interactive && atHero ? 0 : -1;
    body.hidden = !interactive;
    for (const side of ["left", "right"]) {
      hands[side].hidden = !interactive || !atHero;
      if (hands[side].hidden) closeMessage(side, { focus: false });
    }
  }

  // --- Pause ------------------------------------------------------------------

  function setPaused(on) {
    paused = on;
    safeSession.set(pauseKey, on ? "1" : null);
    pauseButton?.setAttribute("aria-pressed", String(on));
    root.classList.toggle("companion-paused", on);
    if (mode === "static") return;
    if (on) {
      if (route) {
        // Stop where the journey was heading.
        const id = direction > 0 ? route.toId : route.fromId;
        route = null;
        settleAt(id);
      }
      cancelEffects();
      machine.request("pause");
    } else {
      machine.request("resume");
      update();
    }
  }

  function cancelEffects() {
    boopStart = peekStart = -1;
    sway = swayTarget = 0;
    drag = null;
    pose = null;
    drawFigure(now());
  }

  // --- Boop, drag and wheel ---------------------------------------------------

  function boop() {
    if (paused || mode === "static") return;
    const result = machine.request("boop");
    if (!result.accepted) return;
    peekStart = -1;
    boopStart = now();
    kick();
  }

  function onPointerDown(event) {
    if (event.button !== 0 || paused || mode === "static" || route) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, active: false };
    suppressClick = false;
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.active) {
      if (Math.hypot(dx, dy) <= config.dragThreshold) return;
      // Mostly vertical: a scroll (touch keeps pan-y), not a drag.
      if (Math.abs(dy) > Math.abs(dx)) {
        drag = null;
        return;
      }
      if (!machine.request("dragStart").accepted) {
        drag = null;
        return;
      }
      drag.active = true;
      suppressClick = true;
      try {
        body.setPointerCapture(event.pointerId);
      } catch {}
    }
    // The picture can't turn; it tilts a little in its own plane instead.
    swayTarget = Math.max(-7, Math.min(7, dx * 0.06));
    kick();
  }

  function endDrag(event) {
    if (!drag || (event && event.pointerId !== drag.id)) return;
    const wasActive = drag.active;
    drag = null;
    if (wasActive) {
      const result = machine.request("dragEnd");
      if (result.travel) travelTo(result.travel);
      else update();
      kick();
    }
  }

  function onClick(event) {
    if (suppressClick) {
      suppressClick = false;
      event.preventDefault();
      return;
    }
    boop();
  }

  function onWheel(event) {
    // Passive: the page scrolls as usual; the figure only tilts a little.
    if (paused || mode === "static" || route) return;
    swayTarget = Math.max(-5, Math.min(5, swayTarget + Math.sign(event.deltaY || event.deltaX) * 1.2));
    kick();
  }

  // --- Hand messages ----------------------------------------------------------

  function openMessage(side, by) {
    if (mode === "static") return;
    const other = side === "left" ? "right" : "left";
    closeMessage(other, { focus: false });
    clearTimeout(timers[side]);
    if (!machine.request("present", side).accepted && machine.state !== "staticFallback") return;
    openedBy[side] = by;
    messages[side].hidden = false;
    hands[side].setAttribute("aria-expanded", "true");
  }

  function closeMessage(side, { focus = false } = {}) {
    clearTimeout(timers[side]);
    if (messages[side].hidden || mode === "static") return;
    messages[side].hidden = true;
    hands[side].setAttribute("aria-expanded", "false");
    openedBy[side] = null;
    if (focus) hands[side].focus();
    if (messages.left.hidden && messages.right.hidden) {
      const result = machine.request("presentEnd");
      if (result.travel) travelTo(result.travel);
    }
  }

  function closeMessages() {
    closeMessage("left");
    closeMessage("right");
  }

  function handHandlers(side) {
    const dwell = side === "left" ? "dwellLeft" : "dwellRight";
    const leave = () => {
      clearTimeout(timers[dwell]);
      if (openedBy[side] !== "hover") return;
      clearTimeout(timers[side]);
      timers[side] = setTimeout(() => closeMessage(side), config.hoverGraceMs);
    };
    listen(hands[side], "pointerenter", (event) => {
      if (event.pointerType === "touch") return;
      clearTimeout(timers[side]);
      if (!messages[side].hidden) return;
      timers[dwell] = setTimeout(() => openMessage(side, "hover"), config.hoverDwellMs);
    });
    listen(hands[side], "pointerleave", leave);
    listen(messages[side], "pointerenter", () => clearTimeout(timers[side]));
    listen(messages[side], "pointerleave", leave);
    listen(hands[side], "click", () => {
      clearTimeout(timers[dwell]);
      if (!messages[side].hidden && openedBy[side] !== "hover") closeMessage(side);
      else openMessage(side, "click");
    });
  }

  const JUMP_KEYS = new Set(["Home", "End", "PageUp", "PageDown", " "]);

  function onKeyDown(event) {
    if (JUMP_KEYS.has(event.key) && !event.target.closest?.("input, textarea, select, [contenteditable]")) {
      jumping = true;
      jumpStart = now();
      jumpFrom = window.scrollY;
      clearTimeout(settleTimer);
      settleTimer = setTimeout(update, config.fastSettleMs);
    }
    if (event.key !== "Escape") return;
    for (const side of ["left", "right"]) {
      if (!messages[side].hidden && mode !== "static") {
        const inside = el.contains(document.activeElement);
        closeMessage(side, { focus: inside });
      }
    }
  }

  function onDocumentPointerDown(event) {
    if (el.contains(event.target)) return;
    for (const side of ["left", "right"]) if (openedBy[side] === "click") closeMessage(side);
  }

  // --- Peekaboo ---------------------------------------------------------------

  function activity() {
    lastActivity = now();
    if (peekStart >= 0) {
      // Stop at once; the lean eases back over a few frames.
      peekStart = -1;
      machine.request("peekEnd");
      drawFigure(now());
    }
    schedulePeek();
  }

  function schedulePeek() {
    clearTimeout(peekTimer);
    if (!mounted || mode === "static" || paused) return;
    peekTimer = setTimeout(tryPeek, config.peekIdleMs + 50);
  }

  function inView() {
    const r = el.getBoundingClientRect();
    return r.top >= 0 && r.bottom <= window.innerHeight;
  }

  function tryPeek() {
    const t = now();
    if (document.hidden || paused || mode === "static" || route) return;
    if (t - lastActivity < config.peekIdleMs) return schedulePeek();
    if (t - lastPeek < config.peekCooldownMs || peekedIn === at || !inView()) return;
    // Not while a control on the page has focus (someone is using it).
    const active = document.activeElement;
    if (active && active !== document.body && root.contains(active) && !el.contains(active)) return;
    if (!machine.request("peek").accepted) return;
    lastPeek = t;
    peekedIn = at;
    peekStart = t;
    kick();
  }

  // --- Visibility, resize, motion preference ----------------------------------

  function onVisibility() {
    if (!document.hidden) return;
    // Hidden: finish any journey at once and stop drawing.
    if (route) {
      direction > 0 ? (clock = route.duration) : (clock = 0);
      arrive();
    }
    cancelEffects();
    if (machine.state === "peeking") machine.request("peekEnd");
    if (machine.state === "boop") machine.request("boopEnd");
    cancelAnimationFrame(frame);
    frame = 0;
  }

  let resizeFrame = 0;
  let measuredWidth = 0;
  let measureAfterJourney = false;
  function onResize() {
    if (resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      const width = root.getBoundingClientRect().width;
      // Only the page's height changed (pictures loading, a details panel
      // opening) during a journey: finish it, then measure.
      if (route && Math.abs(width - measuredWidth) < 1) {
        measureAfterJourney = true;
        return;
      }
      measuredWidth = width;
      // A journey in progress used stale geometry: rest at its destination.
      // Otherwise stay at the current place, measured again.
      const restAt = route ? (direction > 0 ? route.toId : route.fromId) : at;
      chooseMode({ restAt });
      if (mode === "live" && !paused) update();
    });
  }

  // --- Public -----------------------------------------------------------------

  function mount() {
    if (mounted) return;
    mounted = true;
    if (machine.state === "disposed") machine.request("mount");
    pauseButton?.setAttribute("aria-pressed", String(paused));
    root.classList.toggle("companion-paused", paused);
    listen(window, "scroll", onScroll, { passive: true });
    listen(window, "resize", onResize);
    listen(document, "visibilitychange", onVisibility);
    listen(document, "keydown", onKeyDown);
    listen(document, "pointerdown", onDocumentPointerDown, true);
    listen(root, "pointermove", activity, { passive: true });
    listen(root, "pointerdown", activity, { passive: true });
    listen(root, "focusin", activity);
    listen(document, "keydown", activity);
    listen(body, "pointerdown", onPointerDown);
    listen(body, "pointermove", onPointerMove);
    listen(body, "pointerup", endDrag);
    listen(body, "pointercancel", endDrag);
    listen(body, "lostpointercapture", endDrag);
    listen(body, "click", onClick);
    listen(el, "wheel", onWheel, { passive: true });
    if (pauseButton) listen(pauseButton, "click", () => setPaused(!paused));
    handHandlers("left");
    handHandlers("right");
    const ro = typeof ResizeObserver === "function" ? new ResizeObserver(onResize) : null;
    ro?.observe(root);
    if (ro) cleanups.push(() => ro.disconnect());
    const mo = new MutationObserver(() => chooseMode());
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion"] });
    cleanups.push(() => mo.disconnect());
    mode = null;
    measuredWidth = root.getBoundingClientRect().width;
    chooseMode();
    lastActivity = now();
    schedulePeek();
    drawFigure(now());
  }

  function unmount() {
    if (!mounted) return;
    mounted = false;
    for (const off of cleanups.splice(0)) off();
    cancelAnimationFrame(frame);
    cancelAnimationFrame(updateFrame);
    cancelAnimationFrame(resizeFrame);
    frame = updateFrame = resizeFrame = 0;
    clearTimeout(peekTimer);
    clearTimeout(settleTimer);
    for (const key of Object.keys(timers)) clearTimeout(timers[key]);
    if (mode !== "static") for (const side of ["left", "right"]) closeMessage(side);
    route = null;
    cancelEffects();
    machine.request("dispose");
  }

  return {
    mount,
    unmount,
    // For the prototype and tests.
    debug: () => ({ state: machine.state, mode, at, goal, paused, lanes, route: route ? { kind: route.kind, from: route.fromId, to: route.toId, direction, clock, duration: route.duration } : null, frame, capabilities: figure.capabilities, renderer: figure.kind, log: machine.log.slice(), anchors: [...anchors.values()].map(({ id, x, y, s, facing }) => ({ id, x, y, s, facing })), base }),
  };
}
