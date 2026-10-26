// HOME-COMPANION: the companion's state model, section choice and routes
// (ui/js/views/companion/motion.js), without a browser.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CONFIG, createMachine, pickSection, planRoute, planLaneRoute, evaluate, boxAt, intersects, routeIsClear } from "../../ui/js/views/companion/motion.js";

test("priority: a section change waits for a drag or a boop, then happens", () => {
  const m = createMachine();
  assert.equal(m.request("dragStart").accepted, true);
  assert.equal(m.state, "dragging");
  // Travel is lower priority than an active drag: kept as pending.
  assert.deepEqual(m.request("travel", "modes"), { accepted: false });
  assert.equal(m.pending, "modes");
  // A boop doesn't interrupt a drag.
  assert.equal(m.request("boop").accepted, false);
  const end = m.request("dragEnd");
  assert.equal(end.travel, "modes");
  assert.equal(m.state, "travelling");
  m.request("arrived");
  assert.equal(m.state, "idle");
  m.request("boop");
  assert.equal(m.request("travel", "how").accepted, false);
  assert.equal(m.request("boopEnd").travel, "how");
});

test("priority: no drag, boop or peek in flight; presenting gives way to travel", () => {
  const m = createMachine();
  m.request("travel", "modes");
  assert.equal(m.request("dragStart").accepted, false);
  assert.equal(m.request("boop").accepted, false);
  assert.equal(m.request("peek").accepted, false);
  m.request("arrived");
  m.request("present", "left");
  assert.equal(m.state, "presentingLeft");
  assert.equal(m.request("travel", "how").accepted, true);
  assert.equal(m.state, "travelling");
});

test("priority: pause and static win over everything and drop pending travel", () => {
  const m = createMachine();
  m.request("dragStart");
  m.request("travel", "modes");
  m.request("pause");
  assert.equal(m.state, "paused");
  assert.equal(m.pending, null);
  assert.equal(m.request("travel", "how").accepted, false);
  assert.equal(m.request("boop").accepted, false);
  assert.equal(m.request("peek").accepted, false);
  m.request("resume");
  assert.equal(m.state, "idle");
  m.request("static");
  assert.equal(m.request("dragStart").accepted, false);
  m.request("live");
  assert.equal(m.state, "idle");
});

test("peek only from idle, and every transition is recorded", () => {
  const m = createMachine();
  assert.equal(m.request("peek").accepted, true);
  assert.equal(m.request("peek").accepted, false);
  m.request("peekEnd");
  m.request("dispose");
  assert.equal(m.request("peek").accepted, false);
  m.request("mount");
  assert.deepEqual(
    m.log.map((l) => `${l.from}>${l.to}`),
    ["idle>peeking", "peeking>idle", "idle>disposed", "disposed>idle"]
  );
});

const SECTIONS = [
  { id: "hero", top: 0, bottom: 600 },
  { id: "modes", top: 760, bottom: 1300 },
  { id: "how", top: 1460, bottom: 2600 },
  { id: "footer", top: 2760, bottom: 3100 },
];
const pick = (scrollY, current, heroVisible = false) => pickSection({ sections: SECTIONS, scrollY, viewportH: 800, docH: 3100, current, heroVisible });

test("sections: the hero is kept while its figure shows; then the section under the reading line", () => {
  assert.equal(pick(500, "hero", true), "hero");
  // Hero out of view, line (40%) still in the hero: the next section.
  assert.equal(pick(200, "hero", false), "modes");
  assert.equal(pick(700, "modes"), "modes");
  assert.equal(pick(1300, "modes"), "how");
  // At the end of the page: the footer, and not the hero while reading it.
  assert.equal(pick(2300, "how"), "footer");
  assert.equal(pick(2260, "footer"), "footer");
  assert.equal(pick(2100, "footer"), "how");
});

test("sections: hysteresis near a boundary keeps the current section", () => {
  // Line at 1430 (in the gap, 30px from modes' bottom +48 margin): kept.
  assert.equal(pick(1110, "modes"), "modes");
  // Coming from below, the line 30px above how's top: still how.
  assert.equal(pick(1110, "how"), "how");
  assert.equal(pick(1000, "how"), "modes");
});

const FIG = { w: 340, h: 260 };
const from = { x: 950, y: 200, s: 1, facing: "left" };
const to = { x: 130, y: 860, s: 0.5, facing: "right" };
const gap = { top: 610, bottom: 750 };

test("routes: down the lane, across the gap at the smaller scale, down to the place", () => {
  const route = planRoute({ from, to, gap, figureH: FIG.h });
  assert.ok(route);
  const start = evaluate(route, 0);
  const end = evaluate(route, route.duration);
  assert.deepEqual([start.x, start.y, start.s], [950, 200, 1]);
  assert.deepEqual([end.x, end.y, end.s], [130, 860, 0.5]);
  assert.equal(end.facing, "right");
  // Across the gap: centred in it, at scale 0.5, facing the way it goes.
  const across = [];
  for (let t = 0; t <= route.duration; t += 10) {
    const p = evaluate(route, t);
    if (p.x < 940 && p.x > 140) across.push(p);
  }
  assert.ok(across.length > 3);
  for (const p of across) {
    assert.equal(p.y, 680);
    assert.equal(p.s, 0.5);
    assert.equal(p.facing, "left");
    const box = boxAt(p, FIG.w, FIG.h);
    assert.ok(box.top >= gap.top && box.bottom <= gap.bottom);
  }
  assert.ok(route.duration >= CONFIG.routeMs && route.duration <= CONFIG.maxRouteMs);
});

test("routes: the hold looks down in the middle of the gap, then goes on", () => {
  const route = planRoute({ from: { ...to, x: 1230, facing: "left" }, to: { ...to, y: 1200 }, gap: { top: 1000, bottom: 1140 }, hold: true, figureH: FIG.h });
  const hold = route.legs.find((l) => l.hold);
  assert.ok(hold);
  const mid = evaluate(route, hold.start + hold.duration / 2);
  assert.equal(mid.pose, "lookDown");
  assert.equal(mid.x, (1230 + 130) / 2);
  assert.equal(hold.duration, CONFIG.holdMs);
});

test("routes: a gap lower than the figure gives no route (the caller fades)", () => {
  assert.equal(planRoute({ from, to, gap: { top: 610, bottom: 700 }, figureH: FIG.h }), null);
});

test("routes run backwards: evaluating at decreasing times retraces the path", () => {
  const route = planRoute({ from, to, gap, figureH: FIG.h });
  const forward = [];
  for (let t = 0; t <= route.duration; t += 50) forward.push(evaluate(route, t));
  const backward = [];
  for (let t = Math.floor(route.duration / 50) * 50; t >= 0; t -= 50) backward.push(evaluate(route, t));
  assert.deepEqual(backward.reverse(), forward);
});

test("routes: obstacles on the way are detected; ones touching the end places are not counted", () => {
  const route = planRoute({ from, to, gap, figureH: FIG.h });
  // A paragraph in the gap's middle blocks it.
  assert.equal(routeIsClear(route, [{ left: 500, top: 660, right: 600, bottom: 700 }], FIG.w, FIG.h), false);
  // A button right above the hero place doesn't.
  assert.equal(routeIsClear(route, [{ left: 900, top: 50, right: 1000, bottom: 68 }], FIG.w, FIG.h), true);
  // Text beside the lane, clear of the figure, doesn't.
  assert.equal(routeIsClear(route, [{ left: 260, top: 760, right: 900, bottom: 800 }], FIG.w, FIG.h), true);
  assert.equal(intersects({ left: 0, top: 0, right: 10, bottom: 10 }, { left: 12, top: 0, right: 20, bottom: 10 }, 4), true);
});

test("lane routes are one straight segment", () => {
  const route = planLaneRoute({ from: to, to: { ...to, y: 1500 } });
  const mid = evaluate(route, route.duration / 2);
  assert.equal(mid.x, 130);
  assert.ok(mid.y > 860 && mid.y < 1500);
});
