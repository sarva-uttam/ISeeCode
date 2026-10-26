// The companion's state model and routes (HOME-COMPANION). Pure: no DOM, so
// the rules can be tested on their own (Tests/unit/companion-motion.test.mjs)
// and the page (stage.js) only measures, draws and forwards input.
//
// One state at a time, with a fixed priority (highest first):
//   static/paused > disposed > dragging > boop/presenting > travelling >
//   peeking > idle
// A request from a lower-priority source never interrupts a higher one:
// a section change during a drag or a boop waits until it ends; a drag or a
// boop is not accepted in flight (the figure takes no input while it
// travels, which lasts about a second); a peek only starts from idle and
// stops on any input. Reduced motion and Pause win over everything.

export const CONFIG = Object.freeze({
  routeMs: 650,
  maxRouteMs: 1250,
  holdMs: 380,
  fadeMs: 140,
  boopMs: 550,
  dragThreshold: 6,
  peekIdleMs: 12000,
  peekMs: 1100,
  peekCooldownMs: 60000,
  hoverDwellMs: 180,
  hoverGraceMs: 350,
  // Reading line for choosing a section, as a fraction of the viewport
  // height, and how far past a boundary it must be before the section
  // changes (so a section edge resting on the line doesn't flicker).
  readingLine: 0.4,
  lastSectionLine: 0.6,
  hysteresisPx: 48,
  bottomSlackPx: 64,
  // A scroll faster than this (px per ms) waits until the scrolling slows,
  // then settles at the destination instead of travelling.
  fastScroll: 3,
  fastSettleMs: 160,
});

export const STATES = ["staticFallback", "paused", "disposed", "dragging", "boop", "presentingLeft", "presentingRight", "travelling", "peeking", "idle"];

const RANK = { staticFallback: 6, paused: 6, disposed: 5, dragging: 4, boop: 3, presentingLeft: 3, presentingRight: 3, travelling: 2, peeking: 1, idle: 0 };

export const rankOf = (state) => RANK[state] ?? 0;

// The state controller. `request` returns whether the event was accepted;
// a section change that has to wait is kept as `pending` and handed back by
// the event that ends the blocking state.
export function createMachine({ onChange = () => {}, logSize = 60 } = {}) {
  let state = "idle";
  let pending = null;
  const log = [];

  function set(next, reason) {
    if (next === state) return;
    log.push({ from: state, to: next, reason });
    if (log.length > logSize) log.shift();
    const previous = state;
    state = next;
    onChange(next, previous, reason);
  }

  const settledish = () => state === "idle" || state === "peeking";

  return {
    get state() {
      return state;
    },
    get pending() {
      return pending;
    },
    log,
    // Returns { accepted, travel } where travel is a section id to go to now.
    request(event, detail) {
      switch (event) {
        case "static":
          pending = null;
          set("staticFallback", event);
          return { accepted: true };
        case "pause":
          pending = null;
          set("paused", event);
          return { accepted: true };
        case "resume":
        case "live":
          if (state !== "paused" && state !== "staticFallback") return { accepted: false };
          set("idle", event);
          return { accepted: true };
        case "dispose":
          pending = null;
          set("disposed", event);
          return { accepted: true };
        case "mount":
          if (state !== "disposed") return { accepted: false };
          set("idle", event);
          return { accepted: true };
        case "dragStart":
          if (!(settledish() || state === "boop" || state === "presentingLeft" || state === "presentingRight")) return { accepted: false };
          set("dragging", event);
          return { accepted: true };
        case "boop":
          if (!(settledish() || state === "presentingLeft" || state === "presentingRight")) return { accepted: false };
          set("boop", event);
          return { accepted: true };
        case "present":
          if (!settledish() && state !== "presentingLeft" && state !== "presentingRight") return { accepted: false };
          set(detail === "right" ? "presentingRight" : "presentingLeft", event);
          return { accepted: true };
        case "peek":
          if (state !== "idle") return { accepted: false };
          set("peeking", event);
          return { accepted: true };
        case "travel":
          if (rankOf(state) > RANK.travelling && state !== "presentingLeft" && state !== "presentingRight") {
            if (state === "dragging" || state === "boop") pending = detail;
            return { accepted: false };
          }
          pending = null;
          set("travelling", event);
          return { accepted: true, travel: detail };
        // The end of a drag, boop, presentation, peek or journey: back to
        // idle, then any section change that waited.
        case "dragEnd":
        case "boopEnd":
        case "presentEnd":
        case "peekEnd":
        case "arrived": {
          const ends = { dragEnd: ["dragging"], boopEnd: ["boop"], presentEnd: ["presentingLeft", "presentingRight"], peekEnd: ["peeking"], arrived: ["travelling"] }[event];
          if (!ends.includes(state)) return { accepted: false };
          set("idle", event);
          const waiting = pending;
          pending = null;
          if (waiting !== null && waiting !== undefined) {
            set("travelling", "pending");
            return { accepted: true, travel: waiting };
          }
          return { accepted: true };
        }
        default:
          return { accepted: false };
      }
    },
  };
}

// Which section the companion belongs to.
//   sections: [{ id, top, bottom }] in page coordinates, in page order;
//   heroVisible: any part of the hero's figure box is on screen;
//   current: the section it belongs to now.
// The hero is kept while its figure can still be seen; the last section
// (the footer) when the page is scrolled to the end; otherwise the section
// under the reading line, with hysteresis at the boundaries.
export function pickSection({ sections, scrollY, viewportH, docH, current, heroVisible, config = CONFIG }) {
  if (!sections.length) return null;
  const first = sections[0].id;
  const last = sections.at(-1).id;
  if (heroVisible) return first;
  const atBottom = scrollY + viewportH >= docH - 2;
  // The last section (the footer) once it fills the lower part of the
  // window, or at the end of the page.
  if (atBottom || sections.at(-1).top <= scrollY + viewportH * config.lastSectionLine) return last;
  if (current === last && scrollY + viewportH >= docH - config.bottomSlackPx) return last;
  const line = scrollY + viewportH * config.readingLine;
  let candidate = sections.find((s) => line >= s.top && line < s.bottom) || null;
  if (!candidate) {
    // Between sections (in a gap) or past the last one: the last section
    // whose top is above the line.
    const above = sections.filter((s) => s.top <= line);
    candidate = above.at(-1) || sections[0];
  }
  // Leaving the hero for the section below it, never the other way here
  // (heroVisible decides the hero).
  if (candidate.id === first) candidate = sections[1] || candidate;
  if (current && current !== candidate.id && current !== first) {
    const now = sections.find((s) => s.id === current);
    if (now && line >= now.top - config.hysteresisPx && line < now.bottom + config.hysteresisPx) return current;
  }
  return candidate.id;
}

// A route between two anchors through open space: down (or up) the side
// lane, across the gap between the two sections, then to the destination,
// with an optional stop in the middle of the gap (`hold`, where the figure
// looks down). Points are centres in page coordinates; `s` is the scale.
// In the gap the figure keeps the smaller of the two scales, so it fits;
// growing or shrinking happens on the vertical leg at the larger anchor.
//
// from, to: { x, y, s, facing }   facing: "left" | "right"
// gap:      { top, bottom }        the crossing band
// Returns null when the gap is too low for the figure (the caller then
// fades between the anchors instead of forcing a path).
export function planRoute({ from, to, gap, hold = false, figureH, config = CONFIG }) {
  const s = Math.min(from.s, to.s);
  if (!gap || gap.bottom - gap.top < figureH * s) return null;
  const y = (gap.top + gap.bottom) / 2;
  const cx = (from.x + to.x) / 2;
  const facingAcross = to.x >= from.x ? "right" : "left";
  const legs = [];
  const first = [
    { x: from.x, y: from.y, s: from.s },
    { x: from.x, y, s },
  ];
  if (hold) {
    first.push({ x: cx, y, s });
    legs.push({ points: first, facing: [from.facing, facingAcross] });
    legs.push({ hold: config.holdMs, at: { x: cx, y, s }, pose: "lookDown", facing: facingAcross });
    legs.push({
      points: [
        { x: cx, y, s },
        { x: to.x, y, s },
        { x: to.x, y: to.y, s: to.s },
      ],
      facing: [facingAcross, to.facing],
    });
  } else {
    first.push({ x: to.x, y, s }, { x: to.x, y: to.y, s: to.s });
    legs.push({ points: first, facing: [from.facing, facingAcross, to.facing] });
  }
  return finishRoute(legs, config);
}

// Same-side anchors: one straight leg along the lane.
export function planLaneRoute({ from, to, config = CONFIG }) {
  return finishRoute([{ points: [{ x: from.x, y: from.y, s: from.s }, { x: to.x, y: to.y, s: to.s }], facing: [from.facing, to.facing] }], config);
}

const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);

function finishRoute(legs, config) {
  let moving = 0;
  for (const leg of legs) {
    if (leg.hold) continue;
    leg.lengths = [];
    leg.length = 0;
    for (let i = 1; i < leg.points.length; i++) {
      const d = dist(leg.points[i - 1], leg.points[i]);
      leg.lengths.push(d);
      leg.length += d;
    }
    moving += leg.length;
  }
  const movingMs = Math.min(config.maxRouteMs, config.routeMs + moving * 0.35);
  let duration = 0;
  for (const leg of legs) {
    leg.duration = leg.hold ? leg.hold : moving ? Math.max(120, (movingMs * leg.length) / moving) : 120;
    leg.start = duration;
    duration += leg.duration;
  }
  return { legs, duration };
}

// Smooth start and stop for each leg.
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Where the figure is at time t (ms) on a route; t may run backwards when
// the visitor reverses. Facing changes at the start of each segment that
// moves sideways, and to the destination's facing on the final segment.
export function evaluate(route, t) {
  const time = Math.max(0, Math.min(route.duration, t));
  const leg = route.legs.find((l) => time <= l.start + l.duration) || route.legs.at(-1);
  if (leg.hold) return { ...leg.at, facing: leg.facing, pose: leg.pose };
  const k = leg.duration ? easeInOut((time - leg.start) / leg.duration) : 1;
  let along = k * leg.length;
  for (let i = 0; i < leg.lengths.length; i++) {
    const d = leg.lengths[i];
    if (along <= d || i === leg.lengths.length - 1) {
      const a = leg.points[i];
      const b = leg.points[i + 1];
      const f = d ? Math.min(1, along / d) : 1;
      // One facing per segment: [first, across, last].
      const facing = leg.facing[Math.min(i, leg.facing.length - 1)];
      return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, s: a.s + (b.s - a.s) * f, facing, pose: null };
    }
    along -= d;
  }
  const end = leg.points.at(-1);
  return { ...end, facing: leg.facing.at(-1), pose: null };
}

// The figure's box at a point: { left, top, right, bottom }.
export function boxAt(point, figureW, figureH) {
  const w = figureW * point.s;
  const h = figureH * point.s;
  return { left: point.x - w / 2, top: point.y - h / 2, right: point.x + w / 2, bottom: point.y + h / 2 };
}

export const intersects = (a, b, margin = 0) => a.left < b.right + margin && a.right > b.left - margin && a.top < b.bottom + margin && a.bottom > b.top - margin;

// Samples a route and reports whether the figure's box ever meets an
// obstacle (text, controls, figures). Used to refuse a path that would
// cover content; the caller fades instead.
// Anything already touching the start or end place (a control right beside
// a reserved place) is not counted: those places are clear by design.
export function routeIsClear(route, obstacles, figureW, figureH, { step = 16, margin = 4 } = {}) {
  const ends = [boxAt(evaluate(route, 0), figureW, figureH), boxAt(evaluate(route, route.duration), figureW, figureH)];
  const relevant = obstacles.filter((o) => !ends.some((end) => intersects(end, o, margin)));
  for (let t = 0; t <= route.duration + step; t += step) {
    const box = boxAt(evaluate(route, t), figureW, figureH);
    if (relevant.some((o) => intersects(box, o, margin))) return false;
  }
  return true;
}
