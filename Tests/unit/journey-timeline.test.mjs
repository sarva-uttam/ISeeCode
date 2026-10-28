// HOME-JOURNEY (earlier HOME-SCROLL-JOURNEY): the scene configuration (ui/js/views/
// journey/timeline.js), without a browser: the inspected frames, the
// stops and the moves between them, transition times, gestures and where
// a frame is drawn.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  ANCHORS,
  ARRIVAL,
  BRAIN_SLOTS,
  BUBBLES,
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
  toIndex,
  transitionMs,
  viewAt,
  wheelPixels,
} from "../../ui/js/views/journey/timeline.js";

const id = (i) => (i === null ? null : PLACES[i].id);
const at = (name) => placeIndex(name);

test("the owner's frame schedule: one-based frame numbers, converted once to zero-based indices", () => {
  assert.deepEqual(STOP_FRAMES, { hero: 23, modes: 96, write: 141, run: 151, understand: 161, lessons: 240 });
  assert.equal(toIndex(1), 0);
  assert.equal(toIndex(240), 239);
  assert.deepEqual(Object.fromEntries(PLACES.map((p) => [p.id, p.frame])), { hero: 22, modes: 95, write: 140, run: 150, understand: 160, lessons: 239 });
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
  assert.deepEqual(PLACES.map((p) => p.id), ["hero", "modes", "write", "run", "understand", "lessons"]);
  assert.deepEqual(STEPS, ["write", "run", "understand"]);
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

test("scrolling down and up: one stop at a time; from a step straight on to Lessons; from Lessons back to Understand", () => {
  assert.equal(id(nextPlace(at("hero"))), "modes");
  assert.equal(id(nextPlace(at("modes"))), "write");
  for (const step of STEPS) assert.equal(id(nextPlace(at(step))), "lessons", step);
  // From Lessons the page scrolls on: nothing for the journey.
  assert.equal(nextPlace(at("lessons")), null);

  assert.equal(previousPlace(at("hero")), null);
  assert.equal(id(previousPlace(at("modes"))), "hero");
  for (const step of STEPS) assert.equal(id(previousPlace(at(step))), "modes", step);
  assert.equal(id(previousPlace(at("lessons"))), "understand");

  // Only a scroll from How it works is swift (it passes the other steps).
  assert.deepEqual(PLACES.map((_, i) => isSwiftGesture(i)), [false, false, true, true, true, false]);
});

test("the step arrows: between the three steps; Previous does nothing at Write; Next from Understand continues to Lessons", () => {
  assert.equal(stepPlace(at("write"), -1), null);
  assert.equal(id(stepPlace(at("write"), 1)), "run");
  assert.equal(id(stepPlace(at("run"), -1)), "write");
  assert.equal(id(stepPlace(at("run"), 1)), "understand");
  assert.equal(id(stepPlace(at("understand"), -1)), "run");
  assert.equal(id(stepPlace(at("understand"), 1)), "lessons");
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

test("drawing: the frame always covers the stage at its own aspect ratio, never stretched or with an open edge", () => {
  for (const [w, h] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 640], [2560, 1080], [1400, 1050]]) {
    for (const place of PLACES) {
      const at = placeFrame(viewAt(place.frame), w, h);
      assert.ok(Math.abs(at.w / at.h - 16 / 9) < 1e-9, "aspect kept");
      assert.ok(at.x <= 0.001 && at.y <= 0.001, `${place.id} ${w}×${h}: no open edge at the top left`);
      assert.ok(at.x + at.w >= w - 0.001 && at.y + at.h >= h - 0.001, `${place.id} ${w}×${h}: none at the bottom right`);
    }
  }
  // Views follow the footage between held frames.
  const a = viewAt(PLACES[1].frame);
  const b = viewAt(PLACES[2].frame);
  const mid = viewAt((PLACES[1].frame + PLACES[2].frame) / 2);
  assert.ok(mid.focus[1] > a.focus[1] && mid.focus[1] < b.focus[1]);
  assert.deepEqual(viewAt(-5), viewAt(0));
  assert.deepEqual(viewAt(500), viewAt(239));
});

test("anchors on the stage: the eye centred, the brain to the right; they scale with the stage", () => {
  const eye = anchorOnStage(ANCHORS.eye, 1440, 900);
  assert.ok(Math.abs(eye.x - 720) < 4, `eye centred (${eye.x})`);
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
  // The bubbles: a 3 s cycle; fewer shown than there are slots. A bubble is
  // at most 0.6 of the brain's half-width wide and 0.25 of its half-height
  // tall, so no two slots may be closer than that both ways.
  assert.equal(BUBBLES.cycleMs, 3000);
  assert.ok(BUBBLES.visible < BRAIN_SLOTS.length);
  assert.equal(BRAIN_SLOTS.length, 12);
  for (let i = 0; i < BRAIN_SLOTS.length; i++) {
    for (let j = i + 1; j < BRAIN_SLOTS.length; j++) {
      const [ax, ay] = BRAIN_SLOTS[i];
      const [bx, by] = BRAIN_SLOTS[j];
      assert.ok(Math.abs(ax - bx) >= 0.6 || Math.abs(ay - by) >= 0.25, `slots ${i} and ${j}`);
    }
  }
  // Movement is capped at a few pixels.
  assert.ok(BUBBLES.floatPx + BUBBLES.startlePx + BUBBLES.followPx <= 30);
});

