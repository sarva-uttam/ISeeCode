// Home's scroll journey (HOME-SCROLL-JOURNEY): the scene timeline. Every
// frame number, hold and content range is here, so the controller
// (journey.js) and the page's event handlers hold none of their own.
//
// The footage is the owner's supplied video (assets/source/
// home-journey-original.mp4: 1280 × 720, 24 fps, 240 frames, 10 s),
// played as its own 240 frames (assets/home/journey/000–239.webp). The
// boundaries below were found by inspecting it frame by frame (contact
// sheets and the mean difference between neighbouring frames; see
// docs/product/HOME-SCROLL-JOURNEY.md, section 2).

export const SOURCE = { frames: 240, fps: 24, width: 1280, height: 720 };

export const frameUrl = (i) => `assets/home/journey/${String(i).padStart(3, "0")}.webp`;

// What happens in the footage, by frame (inclusive ranges).
export const SCENES = {
  // The spectacles fall, bounce and come to rest.
  fall: [0, 19],
  // Frame 20 is the first settled frame: from 20 to 31 neighbouring frames
  // differ by at most 0.36 (out of 255) on average, against 0.73 between
  // 19 and 20. The camera starts moving at 32.
  settled: [20, 31],
  // The camera approaches the lens and passes through it. The eye shows
  // in the lens from about 44, earlier than ideal (a source limitation).
  lens: [32, 73],
  // The abstract eye, facing the camera; steady from about 84.
  eye: [74, 103],
  // The eye turns side-on and the strands appear.
  turn: [104, 119],
  // Sideways along the strands; the eye leaves the left edge at about 152.
  strands: [120, 165],
  // The brain enters at the right at 166 and settles from about 225.
  brain: [166, 239],
};

// Played on a fresh entry to Home: the fall and the landing only.
export const ARRIVAL = { from: 0, to: 20 };
export const SETTLED_FRAME = 20;
export const ARRIVAL_MS = ((ARRIVAL.to - ARRIVAL.from) / SOURCE.fps) * 1000;

// Where the footage sits on screen while a frame is held.
//
// light: the footage fills the window (zoom 1 = just covering it) or, when
//   zoom is below 1, sits smaller beside the text with its open edges
//   faded into the page colour, which matches the footage's own. focus
//   is a point of the frame (0–1) placed at the window point `at` (0–1).
// dark: the footage is a framed light panel beside the text (the page
//   stays dark; the footage is never inverted); focus is placed at `at`
//   in the panel (its centre by default), the same way.
//
// eye (modes only): where the eye is in the frame, for placing the mode
//   choices around it: centre, half-width and half-height of its outline,
//   and the radius of its pupil opening, as fractions of the frame's
//   width (x, w) and height (y, h, pupil), measured on frame 96.
const HERO_VIEW = { light: { focus: [0.67, 0.69], at: [0.67, 0.62], zoom: 1 }, dark: { focus: [0.67, 0.66], zoom: 1 } };
const EYE_VIEW = { light: { focus: [0.5, 0.47], at: [0.67, 0.5], zoom: 0.8 }, dark: { focus: [0.5, 0.47], zoom: 1 } };
const STRAND_VIEW = { light: { focus: [0.5, 0.48], at: [0.7, 0.52], zoom: 0.78 }, dark: { focus: [0.5, 0.48], zoom: 1 } };
const BRAIN_VIEW = { light: { focus: [0.72, 0.57], at: [0.76, 0.54], zoom: 0.68 }, dark: { focus: [0.72, 0.57], at: [0.6, 0.55], zoom: 0.72 } };

// The holds, in reading order. Each holds one frame while its content is
// read. range: [edge, line, edge, line] says when: the hold starts when
// the content's first edge reaches that line of the window (0 = top,
// 1 = bottom) and ends when its second edge reaches the second line. So a
// longer section (more text, larger text) holds its frame for longer; the
// footage's ten seconds don't set the reading time. Between two holds the
// footage plays from one frame to the next as the page scrolls, forwards
// or backwards.
//
// covered: the section has its own background (a quiet reading interval)
//   and hides the footage while it passes.
// dim: how far the footage is subdued (0–1).
// reveal: the content's controls are placed on the held frame and shown
//   only while it is held.
export const HOLDS = [
  { id: "hero", frame: SETTLED_FRAME, range: ["top", 0, "top", 0], ...HERO_VIEW },
  { id: "modes", frame: 96, range: ["top", 0, "bottom", 1], reveal: true, eye: { x: 0.4985, y: 0.475, w: 0.233, h: 0.218, pupil: 0.07 }, ...EYE_VIEW },
  { id: "write", frame: 124, range: ["top", 0.55, "bottom", 0.45], ...STRAND_VIEW },
  { id: "understand", frame: 142, range: ["top", 0.55, "bottom", 0.45], ...STRAND_VIEW },
  { id: "run", frame: 160, range: ["top", 0.55, "bottom", 0.45], ...STRAND_VIEW },
  { id: "languages", frame: 166, range: ["top", 0.6, "bottom", 0.4], covered: true, ...STRAND_VIEW },
  { id: "lessons", frame: 239, range: ["top", 0.55, "bottom", 1], dim: 0.45, ...BRAIN_VIEW },
];

// The scroll range of a hold, from its content's place in the document.
export function holdRange(hold, box, viewportHeight) {
  const [startEdge, startLine, endEdge, endLine] = hold.range;
  const start = box[startEdge] - startLine * viewportHeight;
  const end = box[endEdge] - endLine * viewportHeight;
  return [start, Math.max(start, end)];
}

// The holds' ranges, kept in order (a hold never starts before the one
// before it ends), so scrolling maps to one position.
export function buildTrack(ranges) {
  const track = [];
  let floor = -Infinity;
  for (const [start, end] of ranges) {
    const a = Math.max(start, floor);
    const b = Math.max(end, a);
    track.push([a, b]);
    floor = b;
  }
  return track;
}

// Position on the journey for a scroll offset: i while hold i is held,
// i + t (0 < t < 1) between holds i and i + 1.
export function positionAt(track, scrollY) {
  if (!track.length || scrollY <= track[0][1]) return 0;
  for (let i = 0; i < track.length; i++) {
    const [a, b] = track[i];
    if (scrollY <= b) {
      if (scrollY >= a) return i;
      const [, previousEnd] = track[i - 1];
      return i - 1 + (scrollY - previousEnd) / (a - previousEnd);
    }
  }
  return track.length - 1;
}

// The scroll offset at which hold i starts (for jumping to a section).
export const scrollForHold = (track, i) => track[i]?.[0] ?? 0;

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

function mixView(a, b, t) {
  const view = { focus: [lerp(a.focus[0], b.focus[0], t), lerp(a.focus[1], b.focus[1], t)], zoom: lerp(a.zoom, b.zoom, t) };
  if (a.at && b.at) view.at = [lerp(a.at[0], b.at[0], t), lerp(a.at[1], b.at[1], t)];
  return view;
}

// What to show at a journey position. Positions below 0 are the arrival:
// -1 is its first frame, 0 the settled spectacles.
export function sample(position, theme = "light", holds = HOLDS) {
  const last = holds.length - 1;
  if (position <= 0) {
    const t = Math.max(0, position + 1);
    return { frame: lerp(ARRIVAL.from, ARRIVAL.to, t), view: holds[0][theme], dim: holds[0].dim || 0, held: position === 0 ? 0 : -1, covered: false };
  }
  if (position >= last) return { frame: holds[last].frame, view: holds[last][theme], dim: holds[last].dim || 0, held: last, covered: !!holds[last].covered };
  const i = Math.floor(position);
  const t = position - i;
  const a = holds[i];
  const b = holds[i + 1];
  if (t === 0) return { frame: a.frame, view: a[theme], dim: a.dim || 0, held: i, covered: !!a.covered };
  return {
    frame: lerp(a.frame, b.frame, t),
    view: mixView(a[theme], b[theme], smooth(t)),
    dim: lerp(a.dim || 0, b.dim || 0, smooth(t)),
    held: -1,
    covered: false,
  };
}

// Where to draw the frame (CSS pixels) in a stage of width × height
// (light: the whole window; dark: the panel rectangle).
export function placeFrame(view, width, height, source = SOURCE) {
  const cover = Math.max(width / source.width, height / source.height);
  const scale = cover * view.zoom;
  const w = source.width * scale;
  const h = source.height * scale;
  const at = view.at || [0.5, 0.5];
  let x = at[0] * width - view.focus[0] * w;
  let y = at[1] * height - view.focus[1] * h;
  // When the frame covers the stage, keep it covering (no open edge).
  if (w >= width) x = Math.min(0, Math.max(width - w, x));
  if (h >= height) y = Math.min(0, Math.max(height - h, y));
  return { x, y, w, h, scale };
}
