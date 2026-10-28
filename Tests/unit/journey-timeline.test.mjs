// HOME-JOURNEY (earlier HOME-SCROLL-JOURNEY): the scene configuration (ui/js/views/
// journey/timeline.js), without a browser: the inspected frames, the
// stops and the moves between them, transition times, gestures and where
// a frame is drawn.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ANCHORS,
  ARRIVAL,
  BRAIN_ANCHORS,
  BRAIN_GRID,
  BRAIN_REGION,
  BUBBLES,
  CARD,
  COMPOSITION,
  CONTENT,
  ORBIT,
  STOP_FRAMES,
  ARRIVAL_MS,
  PACE,
  PLACES,
  SCENES,
  SETTLED_FRAME,
  SOURCE,
  STEPS,
  STOPS,
  anchorOnStage,
  boxInRegion,
  createGestureReader,
  easeInOut,
  easeOut,
  eyeShift,
  insidePolygon,
  needleBase,
  needlePath,
  regionOnStage,
  frameUrl,
  isSwiftGesture,
  nextPlace,
  placeFrame,
  placeIndex,
  previousPlace,
  stepPlace,
  toIndex,
  transitionMs,
  viewAt,
  wheelPixels,
} from "../../ui/js/views/journey/timeline.js";

const id = (i) => (i === null ? null : PLACES[i].id);
const at = (name) => placeIndex(name);

test("the owner's frame schedule: one-based frame numbers, converted once to zero-based indices", () => {
  assert.deepEqual(STOP_FRAMES, { hero: 23, modes: 96, write: 141, understand: 151, run: 161, lessons: 240 });
  assert.equal(toIndex(1), 0);
  assert.equal(toIndex(240), 239);
  assert.deepEqual(Object.fromEntries(PLACES.map((p) => [p.id, p.frame])), { hero: 22, modes: 95, write: 140, understand: 150, run: 160, lessons: 239 });
  // Frame 23 is 022.webp; frame 240, the last file, 239.webp.
  assert.equal(frameUrl(PLACES[0].frame), "assets/home/journey/022.webp");
  assert.equal(frameUrl(PLACES.at(-1).frame), "assets/home/journey/239.webp");
  // Content fades: short.
  assert.ok(CONTENT.outMs <= 200 && CONTENT.inMs <= 400);
});

test("the source and its scenes: 240 frames, the arrival (frames 1–22) ending on the hero's frame 23", () => {
  assert.deepEqual(SOURCE, { frames: 240, fps: 24, width: 1280, height: 720 });
  const ranges = Object.values(SCENES);
  assert.equal(ranges[0][0], 0);
  assert.equal(ranges.at(-1)[1], SOURCE.frames - 1);
  for (let i = 1; i < ranges.length; i++) assert.ok(ranges[i][0] > ranges[i - 1][1], `scene ${i} follows on`);
  assert.equal(SETTLED_FRAME, 22);
  assert.deepEqual(ARRIVAL, { from: 0, to: SETTLED_FRAME });
  // 22 frames at 24 fps.
  assert.ok(Math.abs(ARRIVAL_MS - 916.67) < 0.01);
  assert.equal(frameUrl(7), "assets/home/journey/007.webp");
  assert.equal(frameUrl(239), "assets/home/journey/239.webp");
});

test("the stops: four, in order, each place on a frame of its own scene, moving forward through the footage", () => {
  assert.deepEqual(STOPS, ["hero", "modes", "how", "lessons"]);
  assert.deepEqual(PLACES.map((p) => p.id), ["hero", "modes", "write", "understand", "run", "lessons"]);
  assert.deepEqual(STEPS, ["write", "understand", "run"]);
  const inScene = (frame, [a, b]) => frame >= a && frame <= b;
  assert.equal(PLACES[0].frame, SETTLED_FRAME);
  assert.ok(inScene(PLACES[1].frame, SCENES.eye));
  for (const step of STEPS) assert.ok(inScene(PLACES[at(step)].frame, SCENES.strands), step);
  assert.ok(inScene(PLACES.at(-1).frame, SCENES.brain));
  assert.equal(PLACES.at(-1).frame, 239);
  for (let i = 1; i < PLACES.length; i++) assert.ok(PLACES[i].frame > PLACES[i - 1].frame, `${PLACES[i].id} after ${PLACES[i - 1].id}`);
  // A stop's id finds its first place.
  assert.equal(id(at("how")), "write");
  assert.equal(at("nowhere"), -1);
  // Each anchor is measured on a held frame.
  for (const anchor of Object.values(ANCHORS)) assert.ok(PLACES.some((p) => p.frame === anchor.frame));
});

test("scrolling down and up: one stop at a time; from a step straight on to Lessons; from Lessons back to Run", () => {
  assert.equal(id(nextPlace(at("hero"))), "modes");
  assert.equal(id(nextPlace(at("modes"))), "write");
  for (const step of STEPS) assert.equal(id(nextPlace(at(step))), "lessons", step);
  // From Lessons the page scrolls on: nothing for the journey.
  assert.equal(nextPlace(at("lessons")), null);

  assert.equal(previousPlace(at("hero")), null);
  assert.equal(id(previousPlace(at("modes"))), "hero");
  for (const step of STEPS) assert.equal(id(previousPlace(at(step))), "modes", step);
  assert.equal(id(previousPlace(at("lessons"))), "run");

  // Only a scroll from How it works is swift (it passes the other steps).
  assert.deepEqual(PLACES.map((_, i) => isSwiftGesture(i)), [false, false, true, true, true, false]);
});

test("the step arrows: between the three steps; Previous does nothing at Write; Next from Run continues to Lessons", () => {
  assert.equal(stepPlace(at("write"), -1), null);
  assert.equal(id(stepPlace(at("write"), 1)), "understand");
  assert.equal(id(stepPlace(at("understand"), -1)), "write");
  assert.equal(id(stepPlace(at("understand"), 1)), "run");
  assert.equal(id(stepPlace(at("run"), -1)), "understand");
  assert.equal(id(stepPlace(at("run"), 1)), "lessons");
  // Not on How it works: no steps.
  assert.equal(stepPlace(at("modes"), 1), null);
  assert.equal(stepPlace(at("lessons"), -1), null);
});

test("transition times: set by the distance, within limits; swift is quicker; easing starts and ends where it should", () => {
  const hero = PLACES[0].frame;
  const modes = PLACES[1].frame;
  const lessons = PLACES.at(-1).frame;
  // Hero to Modes: 73 frames at 60 a second.
  assert.equal(transitionMs(hero, modes), Math.round((73 / 60) * 1000));
  // Never abrupt, never slow.
  assert.equal(transitionMs(140, 150), PACE.minMs);
  assert.equal(transitionMs(0, 239), PACE.maxMs);
  // The same both ways.
  assert.equal(transitionMs(modes, hero), transitionMs(hero, modes));
  // Swift: from Write to the brain.
  const swift = transitionMs(PLACES[at("write")].frame, lessons, { swift: true });
  assert.ok(swift < transitionMs(PLACES[at("write")].frame, lessons));
  assert.ok(swift <= PACE.swiftMaxMs && swift >= PACE.minMs);
  for (const ease of [easeInOut, easeOut]) {
    assert.equal(ease(0), 0);
    assert.equal(ease(1), 1);
    assert.equal(ease(-1), 0);
    assert.equal(ease(2), 1);
    for (let t = 0.1; t < 1; t += 0.1) assert.ok(ease(t) > ease(t - 0.1), "always forwards");
  }
  // A replacement transition starts at speed.
  assert.ok(easeOut(0.1) > easeInOut(0.1));
});

test("gestures: one move per flick (momentum included); a pause or a change of direction starts another; a page gesture moves nothing", () => {
  const reader = createGestureReader({ gap: 180, threshold: 40 });
  let moves = [];
  const wheel = (delta, time) => {
    const r = reader.read(delta, time);
    if (r.fresh && reader.own("journey")) moves.push(r.direction);
    else if (r.trigger) moves.push(r.direction);
  };
  // A touchpad flick: small then large then decaying deltas, every 16 ms.
  let t = 0;
  for (const d of [4, 12, 30, 60, 55, 40, 30, 20, 12, 8, 5, 3, 2, 1, 1]) wheel(d, (t += 16));
  assert.deepEqual(moves, [1], "one flick, one move");
  // A long momentum tail still counts as the same gesture.
  for (let i = 0; i < 60; i++) wheel(1, (t += 16));
  assert.deepEqual(moves, [1]);
  // After a pause, another flick.
  t += 400;
  for (const d of [20, 40, 20]) wheel(d, (t += 16));
  assert.deepEqual(moves, [1, 1]);
  // A reversal at once is a new gesture.
  for (const d of [-30, -30]) wheel(d, (t += 16));
  assert.deepEqual(moves, [1, 1, -1]);
  // A single mouse-wheel notch (100 px) counts on its own.
  t += 400;
  wheel(100, (t += 16));
  assert.deepEqual(moves, [1, 1, -1, 1]);
  // Too small to count.
  t += 400;
  wheel(10, (t += 16));
  assert.deepEqual(moves, [1, 1, -1, 1]);

  // A gesture the page owns never moves the journey.
  moves = [];
  t += 400;
  for (const d of [30, 60, 60]) {
    const r = reader.read(d, (t += 16));
    if (r.fresh) reader.own("page");
    if (r.trigger) moves.push(1);
  }
  assert.deepEqual(moves, []);
  assert.equal(reader.owner, "page");
  // spend(): the rest of a journey gesture moves nothing.
  t += 400;
  let r = reader.read(10, (t += 16));
  reader.own("journey");
  reader.spend();
  r = reader.read(60, (t += 16));
  assert.equal(r.trigger, false);
  reader.reset();
  assert.equal(reader.owner, null);
});

test("wheel deltas in pixels: lines and pages scaled", () => {
  assert.equal(wheelPixels({ deltaMode: 0, deltaY: 53 }), 53);
  assert.equal(wheelPixels({ deltaMode: 1, deltaY: 3 }), 48);
  assert.equal(wheelPixels({ deltaMode: 2, deltaY: 1 }, 900), 900);
});

test("drawing: the frame always covers the stage at its own aspect ratio, never stretched or with an open edge (but Modes' band at the left)", () => {
  for (const [w, h] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 640], [2560, 1080], [1400, 1050]]) {
    for (const place of PLACES) {
      const at = placeFrame(viewAt(place.frame), w, h);
      assert.ok(Math.abs(at.w / at.h - 16 / 9) < 1e-9, "aspect kept");
      // Modes moves the frame right: the band it opens at the left is
      // filled from the frame's edge by the renderer; nothing else opens.
      const band = place.id === "modes" ? eyeShift(w, h) : 0;
      assert.ok(at.x <= band + 0.001 && at.y <= 0.001, `${place.id} ${w}×${h}: no open edge at the top left`);
      assert.ok(at.x + at.w >= w - 0.001 && at.y + at.h >= h - 0.001, `${place.id} ${w}×${h}: none at the bottom right`);
    }
  }
  // A frame exactly as tall as the stage (Dark's framed stage at 1440 ×
  // 900 is 1416 × 832) is held to its top, despite floating point.
  for (const place of PLACES) assert.ok(Math.abs(placeFrame(viewAt(place.frame), 1416, 832).y) < 0.01, `${place.id}: no band at the top`);
  // Views follow the footage between held frames.
  const a = viewAt(PLACES[1].frame);
  const b = viewAt(PLACES[2].frame);
  const mid = viewAt((PLACES[1].frame + PLACES[2].frame) / 2);
  assert.ok(mid.focus[1] > a.focus[1] && mid.focus[1] < b.focus[1]);
  assert.deepEqual(viewAt(-5), viewAt(0));
  assert.deepEqual(viewAt(500), viewAt(239));
});

test("Modes' composition: the eye moved right, clear of the dots, blended in and out with the footage", () => {
  for (const [w, h] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 640], [1024, 768], [2560, 1080], [1400, 1050]]) {
    const eye = anchorOnStage(ANCHORS.eye, w, h);
    const shift = eyeShift(w, h);
    assert.ok(shift > 0.08 * w, `${w}×${h}: the eye moves right (${shift.toFixed(0)} px)`);
    assert.ok(eye.x <= COMPOSITION.eye.x * w + 0.5, `${w}×${h}: no further than the composition's place`);
    assert.ok(eye.x + eye.w <= w * (1 - COMPOSITION.eye.clearRight) + 0.5, `${w}×${h}: the eye's tip clear of the dots`);
    // Not stretched: the same size as without the offset.
    const plain = placeFrame({ ...viewAt(ANCHORS.eye.frame), shift: 0 }, w, h);
    assert.ok(Math.abs(plain.w - placeFrame(viewAt(ANCHORS.eye.frame), w, h).w) < 1e-9);
  }
  // At the owner's screenshot's proportions, about where the red ellipse is.
  const eye = anchorOnStage(ANCHORS.eye, 1852, 890);
  assert.ok(Math.abs(eye.x / 1852 - 0.632) < 0.01, `eye at ${(eye.x / 1852).toFixed(3)} of the width`);
  // Blending: none until the spectacles have gone, all of it at the eye,
  // none once the eye has turned; smooth in between, and a function of the
  // frame only (so the same played backwards).
  const [i0, i1] = COMPOSITION.eye.blendIn;
  const [o0, o1] = COMPOSITION.eye.blendOut;
  assert.equal(i1, PLACES[1].frame);
  assert.equal(viewAt(SETTLED_FRAME).shift, 0);
  assert.equal(viewAt(i0).shift, 0);
  assert.equal(viewAt(i1).shift, 1);
  assert.equal(viewAt(o0).shift, 1);
  assert.equal(viewAt(o1).shift, 0);
  assert.equal(viewAt(PLACES[2].frame).shift, 0);
  let last = 0;
  for (let f = i0; f <= i1; f += 0.5) {
    const s = viewAt(f).shift;
    assert.ok(s >= last - 1e-9 && s - last < 0.1, `smooth at ${f}`);
    last = s;
  }
  // The band it opens only ever shows plain background: the arm of the
  // spectacles has left (zero-based 78 is its last frame at the left edge)
  // and the eye hasn't yet reached the left edge.
  assert.ok(i0 > 78 && o1 < SCENES.strands[0]);
});

test("the How it works card: comes in after the footage has stopped, leaves as it sets off", () => {
  assert.ok(CARD.enterMs >= 600 && CARD.enterMs <= 1000);
  assert.ok(CARD.leaveMs >= 350 && CARD.leaveMs <= 650);
  // No head start: the card waits for the step's frame to be drawn (the
  // controller's signal), never for a time.
  assert.equal(CARD.leadMs, undefined);
  // Leaving for Lessons is over before the swift pass is.
  assert.ok(CARD.leaveMs <= transitionMs(PLACES[4].frame, PLACES[5].frame, { swift: true }));
});

test("anchors on the stage: the eye right of centre, the brain to the right; they scale with the stage", () => {
  const eye = anchorOnStage(ANCHORS.eye, 1440, 900);
  assert.ok(eye.x > 820 && eye.x < 960, `eye right of centre (${eye.x})`);
  assert.ok(eye.y > 300 && eye.y < 450);
  const small = anchorOnStage(ANCHORS.eye, 1024, 640);
  assert.ok(small.w < eye.w && small.h < eye.h);
  const brain = anchorOnStage(ANCHORS.brain, 1440, 900);
  assert.ok(brain.x > 900 && brain.x + brain.w < 1440, "the brain is in the right half, inside the stage");
  assert.ok(brain.y - brain.h > 100 && brain.y + brain.h < 900);
});

test("the mode orbit and the brain's bubbles: bounded, slow, and never crowding", () => {
  // Three circles 120° apart, Normal at the top.
  assert.deepEqual(ORBIT.angles, { normal: -90, pro: 30, kiddy: 150 });
  // Very slow: at least a minute a turn; the opening is short.
  assert.ok(ORBIT.periodMs >= 60000);
  assert.ok(ORBIT.turnMs + ORBIT.openMs <= 1200);
  // Neighbouring circles never touch (chord between them against their
  // size, both in the eye's half-height).
  assert.ok(2 * ORBIT.radius * Math.sin(Math.PI / 3) > ORBIT.size * 1.5);
  // The bubbles: a 3 s cycle; a few languages among them; movement capped
  // at a few pixels, and the room kept round each bubble covers it.
  assert.equal(BUBBLES.cycleMs, 3000);
  assert.ok(BUBBLES.languages < BUBBLES.visible);
  assert.ok(BUBBLES.floatPx <= BUBBLES.startlePx + BUBBLES.followPx && BUBBLES.startlePx + BUBBLES.followPx <= 14);
  assert.equal(BUBBLES.margin, BUBBLES.startlePx + BUBBLES.followPx + BUBBLES.edgePx);
  // Needles: short and narrow, with a tip.
  const N = BUBBLES.needle;
  assert.ok(N.minPx > 0 && N.minPx < N.idealPx && N.maxFrac <= 0.25 && N.widthPx <= 4 && N.tipPx > N.widthPx);
});

test("the brain's bubble region: the owner's marked area, round the upper brain and not its stem", () => {
  // A closed outline, no wider than the brain plus a bubble's reach.
  assert.ok(BRAIN_REGION.length >= 12);
  for (const [u, v] of BRAIN_REGION) assert.ok(Math.abs(u) <= 1.4 && v >= -1.45 && v <= 0.65, `${u}, ${v}`);
  // The upper brain is in; the stem (below the centre) and the strands at
  // the left are out, as is everything far above.
  assert.ok(insidePolygon(0, -0.5, BRAIN_REGION));
  assert.ok(insidePolygon(0.9, -0.2, BRAIN_REGION));
  assert.ok(!insidePolygon(0.2, 0.9, BRAIN_REGION), "the stem");
  assert.ok(!insidePolygon(-1.1, 0.2, BRAIN_REGION), "the strands at the left");
  assert.ok(!insidePolygon(0, -1.6, BRAIN_REGION));
  // Every place a bubble may be centred at is inside.
  assert.ok(BRAIN_GRID.length > 100);
  for (const [u, v] of BRAIN_GRID) assert.ok(insidePolygon(u, v, BRAIN_REGION));
});

test("a bubble fits the region only as a whole, below the header and clear of the section dots", () => {
  const brain = anchorOnStage(ANCHORS.brain, 1440, 900);
  const polygon = regionOnStage(brain);
  // A small box at the centre fits; one as wide as the brain doesn't.
  assert.ok(boxInRegion(brain.x, brain.y - 0.4 * brain.h, 40, 15, polygon));
  assert.ok(!boxInRegion(brain.x, brain.y - 0.4 * brain.h, brain.w * 1.5, 15, polygon));
  // A centre inside but an edge out: no.
  const [lx, ly] = polygon[Math.floor(polygon.length * 0.7)];
  assert.ok(!boxInRegion(lx + 2, ly, 40, 15, polygon));
  // The limits.
  assert.ok(!boxInRegion(brain.x, brain.y - 0.4 * brain.h, 40, 15, polygon, { top: brain.y }));
  assert.ok(!boxInRegion(brain.x, brain.y - 0.4 * brain.h, 40, 15, polygon, { right: brain.x }));
});

test("the needles' anchors: the owner's red dots, on the brain's upper mass, all distinct", () => {
  // (Tips, not bubbles: one, at the lower left, is just outside the
  // bubbles' region, which only bounds the bubbles.)
  assert.equal(BRAIN_ANCHORS.length, 18);
  for (const [u, v] of BRAIN_ANCHORS) {
    assert.ok(Math.hypot(u, v) < 1.1 && v < 0.4, `${u}, ${v} on the brain, above the stem`);
  }
  const keys = new Set(BRAIN_ANCHORS.map((a) => a.join()));
  assert.equal(keys.size, BRAIN_ANCHORS.length);
});

test("a needle starts at the bubble's nearest edge and ends in a point at the anchor", () => {
  // A pill 100 × 40 at (200, 100); the anchor 30 px below its middle.
  const base = needleBase(200, 100, 50, 20, 200, 150);
  assert.deepEqual([base.x, base.y, base.gap], [200, 120, 30]);
  // Off to the lower right: the edge point is on the right end's curve.
  const side = needleBase(200, 100, 50, 20, 260, 140);
  assert.ok(Math.abs(Math.hypot(side.x - 230, side.y - 100) - 20) < 1e-9);
  assert.ok(side.gap > 0 && side.gap < Math.hypot(30, 40));
  // Under the bubble: a negative gap.
  assert.ok(needleBase(200, 100, 50, 20, 210, 105).gap < 0);
  // The outline: five points, the third the tip exactly; filled (closed).
  const d = needlePath(base, 200, 150, BUBBLES.needle);
  const points = [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.equal(points.length, 5);
  assert.deepEqual(points[2], [200, 150]);
  assert.ok(d.endsWith("Z"));
  // Narrow: the shaft no wider than widthPx; it starts under the edge.
  assert.ok(Math.abs(points[0][0] - points[4][0]) <= BUBBLES.needle.widthPx + 0.01);
  assert.ok(points[0][1] < 120);
});
