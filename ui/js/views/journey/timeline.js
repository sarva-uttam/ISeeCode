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
//   97–140 to How it works; 141 Write; 151 Run; 161 Understand;
//   162–239 to Lessons; 240 Lessons.
export const STOP_FRAMES = { hero: 23, modes: 96, write: 141, run: 151, understand: 161, lessons: 240 };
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
// - 150: the eye leaving the left edge (Run).
// - 160: strands only (Understand).
// - 239: the brain at x 0.55–0.88, y 0.33–0.80, strands entering it from
//   the left (Lessons).
export const PLACES = [
  { id: "hero", stop: "hero", frame: toIndex(STOP_FRAMES.hero) },
  { id: "modes", stop: "modes", frame: toIndex(STOP_FRAMES.modes) },
  { id: "write", stop: "how", step: 0, frame: toIndex(STOP_FRAMES.write) },
  { id: "run", stop: "how", step: 1, frame: toIndex(STOP_FRAMES.run) },
  { id: "understand", stop: "how", step: 2, frame: toIndex(STOP_FRAMES.understand) },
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

// Where the topic and language bubbles float at the brain (Lessons):
// fixed slots, in the brain's half-width and half-height from its centre,
// spaced so that no two bubbles can touch (bubbles are at most about 0.6
// of a half-width wide; neighbouring slots are 0.75 or more apart). Some
// are shown at a time; every cycleMs one is retired and another appears
// (staggered). Each floats a few pixels round its slot; near the pointer
// it starts away a little, then follows it softly; all movement is capped.
export const BRAIN_SLOTS = [
  [-0.62, -1.18], [0.18, -1.2], [0.95, -0.92],
  [-1.3, -0.45], [-0.32, -0.42], [0.5, -0.36],
  [-1.42, 0.3], [-0.5, 0.3], [0.38, 0.32],
  [-1.0, 1.02], [-0.1, 1.08], [0.8, 0.92],
];

export const BUBBLES = {
  visible: 8,
  cycleMs: 3000,
  staggerMs: 450,
  floatPx: 5,
  floatMs: 7000,
  startlePx: 14,
  followPx: 10,
  // How near (in brain half-heights) the pointer must be to stir a bubble.
  reach: 1.1,
};

// A scroll or key down from a place, and up from it.
//
// Down: hero → modes → write; from any step of How it works straight on
// to Lessons (a swift pass along the rest of the strands); from Lessons
// nothing here: the page scrolls on to the footer.
// Up: Lessons → Understand (the nearest step, reached by the same strands in
// reverse); from any step → Modes; Modes → hero; from the hero nothing.
// The step arrows move between the steps (and from Understand, Continue to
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
  if (place.stop === "lessons") return placeIndex("understand");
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
// the footage.
const CENTRE = { focus: [0.5, 0.5], at: [0.5, 0.5], zoom: 1 };
export const VIEWS = [
  [0, CENTRE],
  [SETTLED_FRAME, CENTRE],
  // The eye at the middle: its mode circles orbit it and its pupil opens.
  [PLACES[1].frame, { focus: [0.5, 0.475], at: [0.5, 0.5], zoom: 1 }],
  [PLACES[2].frame, CENTRE],
  [PLACES[4].frame, CENTRE],
  [PLACES[5].frame, { focus: [0.6, 0.55], at: [0.6, 0.53], zoom: 1 }],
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
      };
    }
  }
  return views.at(-1)[1];
}

// Where to draw the frame (CSS pixels) in a stage of width × height.
export function placeFrame(view, width, height, source = SOURCE) {
  const cover = Math.max(width / source.width, height / source.height);
  const scale = cover * view.zoom;
  const w = source.width * scale;
  const h = source.height * scale;
  const at = view.at || [0.5, 0.5];
  let x = at[0] * width - view.focus[0] * w;
  let y = at[1] * height - view.focus[1] * h;
  // Keep the frame covering the stage (no open edge).
  if (w >= width) x = Math.min(0, Math.max(width - w, x));
  if (h >= height) y = Math.min(0, Math.max(height - h, y));
  return { x, y, w, h, scale };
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

