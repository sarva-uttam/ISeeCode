// Home's journey (HOME-JOURNEY; earlier HOME-SCROLL-JOURNEY): the scene configuration.
// Every frame number, stop, transition rule and alignment measure is here,
// so the controller (journey.js) and the page's event handlers hold none
// of their own.
//
// The footage is the owner's supplied video (assets/source/
// home-journey-original.mp4: 1280 × 720, 24 fps, 240 frames, 10 s),
// played as its own 240 frames (assets/home/journey/000–239.webp). The
// boundaries below were found by inspecting it frame by frame (contact
// sheets, the mean difference between neighbouring frames, and where the
// objects sit in each held frame; see docs/product/HOME-SCROLL-JOURNEY.md,
// section 2).

export const SOURCE = { frames: 240, fps: 24, width: 1280, height: 720 };

export const frameUrl = (i) => `assets/home/journey/${String(i).padStart(3, "0")}.webp`;

// What happens in the footage, by zero-based index (inclusive ranges).
export const SCENES = {
  // The spectacles fall, bounce and come to rest.
  fall: [0, 21],
  // The camera approaches the lens and passes through it.
  lens: [23, 73],
  // The abstract eye, facing the camera, centred; steady from about 84.
  eye: [74, 103],
  // The eye turns side-on and the strands grow from it.
  turn: [104, 125],
  // Sideways along the strands; the edge-on eye leaves the left edge at
  // about 152.
  strands: [126, 165],
  // The brain enters at the right at 166 and settles from about 225.
  brain: [166, 239],
};

// The owner's frame schedule (HOME-JOURNEY), in the owner's one-based
// frame numbers: frame 1 is assets/home/journey/000.webp. Converted to
// zero-based indices once, here; nothing else uses one-based numbers.
//   1–22 the fall and landing; 23 Hero; 24–95 to Modes; 96 Modes;
//   97–140 to How it works; 141 Write; 151 Understand; 161 Run;
//   162–239 to Lessons; 240 Lessons.
export const STOP_FRAMES = { hero: 23, modes: 96, write: 141, understand: 151, run: 161, lessons: 240 };
export const toIndex = (frameNumber) => frameNumber - 1;

// Played once per visit (this tab's session) on entering Home at the top:
// the fall and the landing (frames 1–22) at the footage's own speed,
// ending on the hero's frame.
export const SETTLED_FRAME = toIndex(STOP_FRAMES.hero);
export const ARRIVAL = { from: 0, to: SETTLED_FRAME };
export const ARRIVAL_MS = ((ARRIVAL.to - ARRIVAL.from) / SOURCE.fps) * 1000;

// The places the journey stops at, in order. The four major stops are
// hero, modes, how and lessons; How it works has three steps, each with
// its own frame along the strands. The footer follows the stage in the
// ordinary page, reached by scrolling on from Lessons.
//
// Held frames (zero-based index; measured as fractions of the frame):
// - 22: the settled spectacles, x 0.46–0.88, y 0.58–0.82 (to the right of
//   the introduction).
// - 95: the eye, centred: outline x 0.27–0.73, y 0.26–0.69.
// - 140: the eye edge-on at the left edge, the strands across the frame,
//   y 0.2–0.62 (Write).
// - 150: the eye leaving the left edge (Understand).
// - 160: strands only (Run).
// - 239: the brain at x 0.55–0.88, y 0.33–0.80, strands entering it from
//   the left (Lessons).
export const PLACES = [
  { id: "hero", stop: "hero", frame: toIndex(STOP_FRAMES.hero) },
  { id: "modes", stop: "modes", frame: toIndex(STOP_FRAMES.modes) },
  { id: "write", stop: "how", step: 0, frame: toIndex(STOP_FRAMES.write) },
  { id: "understand", stop: "how", step: 1, frame: toIndex(STOP_FRAMES.understand) },
  { id: "run", stop: "how", step: 2, frame: toIndex(STOP_FRAMES.run) },
  { id: "lessons", stop: "lessons", frame: toIndex(STOP_FRAMES.lessons) },
];

// How the HTML on the stage follows the footage: the content of a stop
// that is being left fades out as travel begins (outMs); the destination's
// fades in over the last part of the transition (inMs, ending as it
// settles). Short, so the page never feels delayed.
export const CONTENT = { outMs: 160, inMs: 300 };

export const STOPS = ["hero", "modes", "how", "lessons"];
export const STEPS = PLACES.filter((p) => p.stop === "how").map((p) => p.id);

export const placeIndex = (id) => PLACES.findIndex((p) => p.id === id || (p.stop === id && (p.step ?? 0) === 0));

// Where an object is in its held frame, for placing controls on and around
// it (fractions of the frame: x and w of its width, y, h and pupil of its
// height; x, y its centre, w and h half its width and height).
export const ANCHORS = {
  eye: { frame: toIndex(STOP_FRAMES.modes), x: 0.4985, y: 0.475, w: 0.233, h: 0.218, pupil: 0.07 },
  strands: { frame: toIndex(STOP_FRAMES.write), x: 0.5, y: 0.41, w: 0.5, h: 0.21 },
  brain: { frame: toIndex(STOP_FRAMES.lessons), x: 0.715, y: 0.565, w: 0.165, h: 0.235 },
};

// The How it works card (homeView.js): how long it takes to come in
// through the slit at its right (enterMs) and to leave to the left
// (leaveMs). It comes in only once the footage has stopped at a step and
// that step's frame has been drawn (journey.js's onHeld), never while the
// footage is still moving; leaving starts with the footage.
export const CARD = {
  enterMs: 860,
  leaveMs: 520,
  enterEasing: "cubic-bezier(0.22, 0.61, 0.36, 1)",
  leaveEasing: "cubic-bezier(0.55, 0, 0.75, 0.45)",
};

// The mode circles around the eye (Modes). Sizes are in the eye's
// half-height (--eye-h), so they follow the footage at any window size.
// At rest the circles sit 120° apart on a circle round the pupil (Normal
// at the top, Pro at the lower right, Kid at the lower left, as the
// owner's layout marks) and turn very slowly, labels upright. Choosing one
// turns the set until it is at the top, then a surface opens from it into
// the pupil, where its description appears.
export const ORBIT = {
  radius: 1.2,
  size: 0.62,
  pupil: 0.86,
  // Degrees, clockwise from three o'clock (screen y points down).
  // (Kid's identifier is "kiddy", as before.)
  angles: { normal: -90, pro: 30, kiddy: 150 },
  // One turn in two minutes: movement you notice, never chase.
  periodMs: 120000,
  // Turning the chosen circle to the top, then opening it into the pupil.
  turnMs: 520,
  openMs: 420,
};

// Where the bubbles float at the brain (Lessons). BRAIN_REGION is the
// owner's marked area round the brain's upper, main mass (not its stem,
// and not the strands at its left): a polygon in the brain's half-width
// and half-height from its centre (ANCHORS.brain), so it follows the
// footage's scale and place. It is never drawn. Every bubble (topics,
// languages and the symbols' bubbles) is placed so that the whole of it,
// plus everything that can move it (`margin`: floating, the pointer and
// its focus ring), lies inside, below the header and clear of the section
// dots; a bubble that doesn't fit anywhere free waits for a later turn.
// Traced from the owner's annotated screenshot (1845 × 877).
export const BRAIN_REGION = [
  [-0.03, -1.39], [0.43, -1.35], [0.86, -1.23], [1.15, -1.13], [1.27, -0.96], [1.31, -0.74],
  [1.33, -0.33], [1.3, -0.08], [1.22, 0.12], [1.09, 0.37], [0.97, 0.55], [0.89, 0.59],
  [0.69, 0.56], [0.4, 0.49], [0.1, 0.42], [-0.1, 0.37], [-0.31, 0.36], [-0.42, 0.29],
  [-0.51, 0.18], [-0.67, 0.04], [-0.85, -0.12], [-1.02, -0.33], [-1.08, -0.53], [-1.07, -0.74],
  [-0.95, -0.94], [-0.79, -1.07], [-0.59, -1.17], [-0.39, -1.27], [-0.18, -1.35],
];

// Whether a point is inside a polygon (even-odd rule).
export function insidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// The region in stage pixels, for a brain measured there ({ x, y, w, h }).
export const regionOnStage = (brain, region = BRAIN_REGION) => region.map(([u, v]) => [brain.x + u * brain.w, brain.y + v * brain.h]);

// Whether a box (centre cx, cy; half-size hw, hh; stage pixels) lies
// wholly inside the region: its corners and points along its edges (the
// region is nearly convex, so these settle it), and within `limits`
// ({ top, right }: the header's foot and the section dots' edge).
export function boxInRegion(cx, cy, hw, hh, polygon, limits = {}) {
  if (limits.top !== undefined && cy - hh < limits.top) return false;
  if (limits.right !== undefined && cx + hw > limits.right) return false;
  for (const fx of [-1, -0.5, 0, 0.5, 1]) {
    for (const fy of [-1, 0, 1]) {
      if ((fx === -1 || fx === 1 || fy !== 0) && !insidePolygon(cx + fx * hw, cy + fy * hh, polygon)) return false;
    }
  }
  return true;
}

// Where the needles are planted (the owner's red dots, traced from the
// annotated screenshot at 1842 × 877), in the same units: on the brain's
// upper mass, each the tip of at most one bubble's needle at a time.
// Never drawn.
export const BRAIN_ANCHORS = [
  [0.04, -0.96], [0.52, -0.86], [-0.25, -0.74], [0.25, -0.75], [-0.62, -0.63], [0.35, -0.49],
  [0.9, -0.46], [-0.9, -0.37], [-0.13, -0.41], [-0.66, -0.21], [-0.36, -0.2], [0.59, -0.26],
  [0.22, -0.13], [1.02, 0.04], [-0.55, 0.2], [-0.15, 0.29], [0.58, 0.21], [0.87, 0.35],
];

// A bubble's needle: from the point of its outline (a stadium: a pill, or
// a circle for a language or a symbol) nearest the anchor, to the anchor.
// Returns that edge point and the gap from it to the anchor (negative
// when the anchor is under the bubble). cx, cy: its centre; hw, hh: its
// half-size; ax, ay: the anchor (all in stage pixels).
export function needleBase(cx, cy, hw, hh, ax, ay) {
  const r = hh;
  const sx = Math.min(cx + Math.max(0, hw - r), Math.max(cx - Math.max(0, hw - r), ax));
  const dx = ax - sx;
  const dy = ay - cy;
  const d = Math.hypot(dx, dy) || 1e-6;
  return { x: sx + (dx / d) * r, y: cy + (dy / d) * r, gap: d - r, ux: dx / d, uy: dy / d };
}

// The needle's outline (a filled SVG path): a narrow shaft from just
// under the bubble's edge, tapering to a point at the anchor.
export function needlePath(base, ax, ay, { widthPx, tipPx, tuckPx }) {
  const bx = base.x - base.ux * tuckPx;
  const by = base.y - base.uy * tuckPx;
  const len = Math.hypot(ax - bx, ay - by) || 1e-6;
  const ux = (ax - bx) / len;
  const uy = (ay - by) / len;
  const nx = -uy * (widthPx / 2);
  const ny = ux * (widthPx / 2);
  const taper = Math.min(tipPx, len * 0.5);
  const tx = ax - ux * taper;
  const ty = ay - uy * taper;
  const f = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;
  return `M${f(bx + nx, by + ny)}L${f(tx + nx, ty + ny)}L${f(ax, ay)}L${f(tx - nx, ty - ny)}L${f(bx - nx, by - ny)}Z`;
}

// Places a bubble may be centred at, in the same units: a grid over the
// region, read in an order that spreads the first bubbles out.
export const BRAIN_GRID = (() => {
  const points = [];
  for (let v = -1.36; v <= 0.58; v += 0.08) for (let u = -1.06; u <= 1.32; u += 0.08) if (insidePolygon(u, v, BRAIN_REGION)) points.push([+u.toFixed(2), +v.toFixed(2)]);
  return points;
})();

// How the bubbles behave: how many are shown at a time (some languages,
// the rest topics, and a couple of decorative symbols, each in a bubble of
// its own), how they cycle (one goes every cycleMs and another appears
// staggerMs later), and how they float: a few pixels round their place;
// near the pointer a small start away, then a soft lean towards it. All
// movement is capped at startlePx + followPx, and `margin` keeps that
// movement and the focus ring (edgePx) inside the region; bubbles keep
// `gapPx` apart.
export const BUBBLES = {
  visible: 8,
  languages: 2,
  decor: 2,
  cycleMs: 3000,
  staggerMs: 450,
  floatPx: 3,
  floatMs: 7000,
  startlePx: 6,
  followPx: 5,
  edgePx: 5,
  gapPx: 10,
  // How near (in brain half-heights) the pointer must be to stir a bubble.
  reach: 1.1,
  // The needles: a bubble rests so that the gap from its edge to its
  // anchor is between minPx (plus however far it can float, so the tip
  // never goes under it) and maxFrac of the brain's half-height (plus the
  // float), nearest idealPx; the shaft is widthPx wide, tapering over
  // tipPx to the point, and starts tuckPx under the bubble's edge.
  needle: { minPx: 7, idealPx: 20, maxFrac: 0.2, widthPx: 3, tipPx: 8, tuckPx: 4 },
  // Below this brain half-width (CSS pixels) the symbols are left out: the
  // real controls have the room.
  decorMinPx: 200,
};
BUBBLES.margin = BUBBLES.startlePx + BUBBLES.followPx + BUBBLES.edgePx;

// A scroll or key down from a place, and up from it.
//
// Down: hero → modes → write; from any step of How it works straight on
// to Lessons (a swift pass along the rest of the strands); from Lessons
// nothing here: the page scrolls on to the footer.
// Up: Lessons → Run (the nearest step, reached by the same strands in
// reverse); from any step → Modes; Modes → hero; from the hero nothing.
// The step arrows move between the steps (and from Run, Continue to
// Lessons), so every step is reachable both ways.
export function nextPlace(i) {
  const place = PLACES[i];
  if (!place || place.stop === "lessons") return null;
  if (place.stop === "how") return placeIndex("lessons");
  return i + 1;
}

export function previousPlace(i) {
  const place = PLACES[i];
  if (!place || i === 0) return null;
  if (place.stop === "lessons") return placeIndex("run");
  if (place.stop === "how") return placeIndex("modes");
  return i - 1;
}

export function stepPlace(i, direction) {
  const place = PLACES[i];
  if (place?.stop !== "how") return null;
  const to = i + direction;
  if (direction < 0 && PLACES[to]?.stop !== "how") return null;
  return to < PLACES.length ? to : null;
}

// How long the footage takes from one frame to another. A transition plays
// the footage faster than its own speed (the visitor asked to move on),
// within limits that keep it neither abrupt nor slow; a swift pass (from a
// step of How it works straight to Lessons, or back) is quicker still.
export const PACE = { framesPerSecond: 60, swiftFramesPerSecond: 130, minMs: 550, maxMs: 1500, swiftMaxMs: 950 };

export function transitionMs(fromFrame, toFrame, { swift = false } = {}) {
  const frames = Math.abs(toFrame - fromFrame);
  const rate = swift ? PACE.swiftFramesPerSecond : PACE.framesPerSecond;
  const ms = (frames / rate) * 1000;
  return Math.round(Math.min(swift ? PACE.swiftMaxMs : PACE.maxMs, Math.max(PACE.minMs, ms)));
}

// A scroll gesture away from How it works passes along the strands without
// stopping at the other steps: it is swift.
export const isSwiftGesture = (from) => PLACES[from]?.stop === "how";

// Easing. A transition from rest eases in and out; one that replaces a
// transition already moving (a reversal or a further step) starts at speed
// and eases out.
export const easeInOut = (t) => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));
export const easeOut = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

// Where the footage sits on the stage: the frame covers the stage (zoom 1;
// never stretched, never with an open edge) and the point `focus` of the
// frame (0–1) is placed at the point `at` of the stage as nearly as the
// covering allows. Views are set per held frame; between them they follow
// the footage. `shift` (0–1) applies the Modes composition offset
// (COMPOSITION below) in that proportion.
const CENTRE = { focus: [0.5, 0.5], at: [0.5, 0.5], zoom: 1, shift: 0 };
const EYE = { focus: [0.5, 0.475], at: [0.5, 0.5], zoom: 1, shift: 0 };

// Modes (HOME-JOURNEY composition corrections): the eye, and every control
// placed on it, sit to the right of the stage's centre, clear of the
// heading at the left, as the owner's layout marks. The whole frame is
// moved (never a cut-out or a second eye): its centre at `x` of the
// stage's width, but never so far that the eye's right tip comes within
// `clearRight` (of the width) of the stage's right edge, where the section
// dots are. The band this opens at the left is filled by the renderer
// with the frame's own edge, drawn out (journey.js), which matches the
// studio background row by row. The offset blends in as the footage
// approaches the eye (`blendIn`, zero-based frames: from 83, once the
// spectacles' arm has left the picture, to the held frame 95), holds
// while the eye faces the camera, and blends out as the eye turns and the
// strands grow (`blendOut`), so the edge band only ever shows the plain
// studio background. Being a function of the frame, it is the same
// played backwards.
export const COMPOSITION = {
  eye: { x: 0.63, clearRight: 0.045, blendIn: [83, toIndex(STOP_FRAMES.modes)], blendOut: [101, 117] },
};

export const VIEWS = [
  [0, CENTRE],
  [SETTLED_FRAME, CENTRE],
  [COMPOSITION.eye.blendIn[0], EYE],
  // The eye: its mode circles orbit it and its pupil opens.
  [COMPOSITION.eye.blendIn[1], { ...EYE, shift: 1 }],
  [COMPOSITION.eye.blendOut[0], { ...EYE, shift: 1 }],
  [COMPOSITION.eye.blendOut[1], EYE],
  [PLACES[2].frame, CENTRE],
  [PLACES[4].frame, CENTRE],
  [PLACES[5].frame, { focus: [0.6, 0.55], at: [0.6, 0.53], zoom: 1, shift: 0 }],
];

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

export function viewAt(frame, views = VIEWS) {
  if (frame <= views[0][0]) return views[0][1];
  for (let i = 1; i < views.length; i++) {
    const [f1, b] = views[i];
    if (frame <= f1) {
      const [f0, a] = views[i - 1];
      const t = smooth((frame - f0) / (f1 - f0 || 1));
      return {
        focus: [lerp(a.focus[0], b.focus[0], t), lerp(a.focus[1], b.focus[1], t)],
        at: [lerp(a.at[0], b.at[0], t), lerp(a.at[1], b.at[1], t)],
        zoom: lerp(a.zoom, b.zoom, t),
        shift: lerp(a.shift || 0, b.shift || 0, t),
      };
    }
  }
  return views.at(-1)[1];
}

// Where to draw the frame (CSS pixels) in a stage of width × height. With
// a composition offset the frame may leave a band open at one side (the
// renderer fills it from the frame's edge); otherwise it covers the stage.
export function placeFrame(view, width, height, source = SOURCE) {
  const cover = Math.max(width / source.width, height / source.height);
  const scale = cover * view.zoom;
  const w = source.width * scale;
  const h = source.height * scale;
  const at = view.at || [0.5, 0.5];
  let x = at[0] * width - view.focus[0] * w;
  let y = at[1] * height - view.focus[1] * h;
  // Keep the frame covering the stage (no open edge; a frame exactly the
  // stage's size can come out a hair smaller in floating point).
  if (w >= width - 0.01) x = Math.min(0, Math.max(width - w, x));
  if (h >= height - 0.01) y = Math.min(0, Math.max(height - h, y));
  if (view.shift) x += view.shift * eyeShift(width, height, source);
  return { x, y, w, h, scale };
}

// The Modes composition offset, in CSS pixels, for a stage of width ×
// height (COMPOSITION.eye): how far right the eye moves from where the
// covering frame alone would put it.
export function eyeShift(width, height, source = SOURCE) {
  const base = placeFrame({ ...EYE, shift: 0 }, width, height, source);
  const eyeX = base.x + ANCHORS.eye.x * base.w;
  const half = ANCHORS.eye.w * base.w;
  const wanted = COMPOSITION.eye.x * width - eyeX;
  const room = width * (1 - COMPOSITION.eye.clearRight) - (eyeX + half);
  return Math.max(0, Math.min(wanted, room));
}

// An object's place on the stage (CSS pixels) while its frame is held.
export function anchorOnStage(anchor, width, height) {
  const at = placeFrame(viewAt(anchor.frame), width, height);
  return {
    x: at.x + anchor.x * at.w,
    y: at.y + anchor.y * at.h,
    w: anchor.w * at.w,
    h: anchor.h * at.h,
    pupil: (anchor.pupil || 0) * at.h,
  };
}

// Reads wheel (or touch) movement as gestures. A gesture is a run of
// movement in one direction with no pause longer than `gap` ms (a
// touchpad's flick and its momentum are one gesture); a change of
// direction starts a new one. Each gesture is owned by the journey or the
// page when it starts (decided by the caller) and moves the journey at
// most once, when it has moved `threshold` pixels: one flick never skips
// several stops.
export function createGestureReader({ gap = 180, threshold = 40 } = {}) {
  let last = -Infinity;
  let direction = 0;
  let travelled = 0;
  let used = false;
  let owner = null;
  return {
    // Returns { fresh, direction, trigger }: fresh when this movement
    // starts a new gesture (the caller then sets its owner), trigger when
    // the gesture has just gone far enough to move the journey.
    read(delta, time) {
      const d = Math.sign(delta);
      if (!d) return { fresh: false, direction: 0, trigger: false };
      const fresh = time - last > gap || d !== direction;
      if (fresh) {
        direction = d;
        travelled = 0;
        used = false;
        owner = null;
      }
      last = time;
      travelled += Math.abs(delta);
      const trigger = !used && owner === "journey" && travelled >= threshold;
      if (trigger) used = true;
      return { fresh, direction: d, trigger };
    },
    // Called right after a fresh read: "journey" (moves stops; the page
    // doesn't scroll) or "page" (ordinary scrolling for the whole gesture).
    own(who) {
      owner = who;
      if (who === "journey" && !used && travelled >= threshold) {
        used = true;
        return true;
      }
      return false;
    },
    get owner() {
      return owner;
    },
    // The gesture has been used (it scrolled the page to the top, say):
    // the rest of it moves nothing.
    spend() {
      used = true;
    },
    reset() {
      last = -Infinity;
      direction = 0;
      travelled = 0;
      used = false;
      owner = null;
    },
  };
}

// Wheel deltas in pixels (lines and pages scaled to pixels).
export function wheelPixels(event, pageHeight = 800) {
  if (event.deltaMode === 1) return event.deltaY * 16;
  if (event.deltaMode === 2) return event.deltaY * pageHeight;
  return event.deltaY;
}
