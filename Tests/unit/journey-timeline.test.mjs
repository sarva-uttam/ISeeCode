// HOME-SCROLL-JOURNEY: the scene timeline (ui/js/views/journey/timeline.js),
// without a browser: the inspected frames, the holds, the scroll mapping,
// the arrival and where a frame is drawn.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARRIVAL, ARRIVAL_MS, HOLDS, SCENES, SETTLED_FRAME, SOURCE, buildTrack, frameUrl, holdRange, placeFrame, positionAt, sample, scrollForHold } from "../../ui/js/views/journey/timeline.js";

test("the source and its scenes: 240 frames, contiguous, the arrival ending on the first settled frame", () => {
  assert.deepEqual(SOURCE, { frames: 240, fps: 24, width: 1280, height: 720 });
  const ranges = Object.values(SCENES);
  assert.equal(ranges[0][0], 0);
  assert.equal(ranges.at(-1)[1], SOURCE.frames - 1);
  for (let i = 1; i < ranges.length; i++) assert.equal(ranges[i][0], ranges[i - 1][1] + 1, `scene ${i} follows on`);
  assert.equal(SETTLED_FRAME, SCENES.settled[0]);
  assert.deepEqual(ARRIVAL, { from: 0, to: SETTLED_FRAME });
  // 20 frames at 24 fps.
  assert.ok(Math.abs(ARRIVAL_MS - 833.33) < 0.01);
  assert.equal(frameUrl(7), "assets/home/journey/007.webp");
  assert.equal(frameUrl(239), "assets/home/journey/239.webp");
});

test("the holds: in reading order, each on a frame of its own scene, moving forward through the footage", () => {
  assert.deepEqual(HOLDS.map((h) => h.id), ["hero", "modes", "write", "understand", "run", "languages", "lessons"]);
  const inScene = (frame, [a, b]) => frame >= a && frame <= b;
  assert.ok(inScene(HOLDS[0].frame, SCENES.settled));
  assert.ok(inScene(HOLDS[1].frame, SCENES.eye));
  for (const id of ["write", "understand", "run"]) assert.ok(inScene(HOLDS.find((h) => h.id === id).frame, [SCENES.turn[0], SCENES.strands[1]]), id);
  assert.ok(inScene(HOLDS.at(-1).frame, SCENES.brain));
  for (let i = 1; i < HOLDS.length; i++) assert.ok(HOLDS[i].frame > HOLDS[i - 1].frame, `${HOLDS[i].id} after ${HOLDS[i - 1].id}`);
  for (const hold of HOLDS) for (const theme of ["light", "dark"]) assert.ok(hold[theme]?.focus && hold[theme].zoom > 0, `${hold.id} ${theme}`);
  // Only the eye places controls on the footage; only Languages covers it.
  assert.deepEqual(HOLDS.filter((h) => h.reveal).map((h) => h.id), ["modes"]);
  assert.deepEqual(HOLDS.filter((h) => h.covered).map((h) => h.id), ["languages"]);
});

test("holdRange: from the content's edges and the window's lines; longer content holds longer", () => {
  const hold = { range: ["top", 0.55, "bottom", 0.45] };
  assert.deepEqual(holdRange(hold, { top: 1000, bottom: 1700 }, 1000), [450, 1250]);
  assert.deepEqual(holdRange(hold, { top: 1000, bottom: 2100 }, 1000), [450, 1650]);
  // Content shorter than the lines: an instant hold, never a negative one.
  assert.deepEqual(holdRange(hold, { top: 1000, bottom: 1050 }, 1000), [450, 600]);
  assert.deepEqual(holdRange({ range: ["top", 0, "top", 0] }, { top: 0, bottom: 900 }, 900), [0, 0]);
});

test("buildTrack keeps holds in order, never overlapping", () => {
  assert.deepEqual(buildTrack([[0, 0], [1000, 1600], [1400, 1900], [2500, 2400]]), [[0, 0], [1000, 1600], [1600, 1900], [2500, 2500]]);
});

const TRACK = buildTrack([[0, 0], [1000, 1600], [2000, 2500], [3000, 3300]]);

test("positionAt: holds are whole numbers; between holds the position moves evenly; it never goes back on its own", () => {
  assert.equal(positionAt(TRACK, -50), 0);
  assert.equal(positionAt(TRACK, 0), 0);
  assert.equal(positionAt(TRACK, 500), 0.5);
  assert.equal(positionAt(TRACK, 1000), 1);
  assert.equal(positionAt(TRACK, 1300), 1);
  assert.equal(positionAt(TRACK, 1800), 1.5);
  assert.equal(positionAt(TRACK, 2750), 2.5);
  assert.equal(positionAt(TRACK, 9999), 3);
  let previous = -1;
  for (let y = -100; y <= 3500; y += 7) {
    const p = positionAt(TRACK, y);
    assert.ok(p >= previous, `monotonic at ${y}`);
    previous = p;
  }
  assert.equal(scrollForHold(TRACK, 2), 2000);
});

test("sample: held frames while held, the footage in between (forwards and backwards alike), the arrival below 0", () => {
  for (const [i, hold] of HOLDS.entries()) {
    const s = sample(i, "light");
    assert.equal(s.frame, hold.frame);
    assert.equal(s.held, i);
  }
  // Halfway between the hero and Modes: halfway between their frames.
  const half = sample(0.5, "light");
  assert.equal(half.frame, (HOLDS[0].frame + HOLDS[1].frame) / 2);
  assert.equal(half.held, -1);
  // Going up gives the same picture as coming down.
  assert.deepEqual(sample(2.25, "dark"), sample(2.25, "dark"));
  // The arrival: from the first frame to the settled one.
  assert.equal(sample(-1, "light").frame, ARRIVAL.from);
  assert.equal(sample(-0.5, "light").frame, (ARRIVAL.from + ARRIVAL.to) / 2);
  assert.equal(sample(0, "light").frame, SETTLED_FRAME);
  // The camera's framing moves smoothly: the midpoint lies between.
  const a = HOLDS[0].light.zoom;
  const b = HOLDS[1].light.zoom;
  assert.ok(half.view.zoom <= Math.max(a, b) && half.view.zoom >= Math.min(a, b));
  // Subdued only towards the brain.
  assert.equal(sample(0, "light").dim, 0);
  assert.equal(sample(HOLDS.length - 1, "light").dim, HOLDS.at(-1).dim);
});

test("placeFrame: never stretched; covering frames keep covering; smaller frames sit where asked", () => {
  for (const [w, h] of [[1440, 900], [1280, 720], [1920, 1080], [1024, 768], [2560, 1080]]) {
    for (const hold of HOLDS) {
      for (const theme of ["light", "dark"]) {
        const at = placeFrame(hold[theme], w, h);
        assert.ok(Math.abs(at.w / at.h - SOURCE.width / SOURCE.height) < 1e-9, "aspect kept");
        if (hold[theme].zoom >= 1) {
          assert.ok(at.x <= 1e-9 && at.x + at.w >= w - 1e-9, `${hold.id} ${theme} covers across at ${w}×${h}`);
          assert.ok(at.y <= 1e-9 && at.y + at.h >= h - 1e-9, `${hold.id} ${theme} covers down at ${w}×${h}`);
        }
      }
    }
  }
  const view = { focus: [0.5, 0.5], at: [0.7, 0.5], zoom: 0.5 };
  const at = placeFrame(view, 1000, 1000);
  assert.equal(at.x + at.w / 2, 700);
  assert.equal(at.y + at.h / 2, 500);
});
