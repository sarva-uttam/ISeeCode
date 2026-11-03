// HOME-JOURNEY (earlier HOME-SCROLL-JOURNEY): Home's footage moving between stops
// (ui/js/views/journey/). Its configuration without a browser is in
// Tests/unit/journey-timeline.test.mjs; Home's content and routing are in
// home.spec.mjs.
import { test, expect } from "@playwright/test";

const home = (page) => page.locator('[data-view="home"]');
const journey = (page) => page.locator("[data-journey]");
// The owner's schedule, one-based frame numbers 23, 96, 141, 151, 161 and
// 240, as the zero-based indices the journey draws (data-frame).
const FRAME = { hero: 22, modes: 95, write: 140, understand: 150, run: 160, lessons: 239 };

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

// Opens Home with these preferences (once per test, not on reloads), and
// records every frame the journey draws (window.__frames: [time, frame]).
async function openHome(page, { prefs = { motion: "allow" }, path = "/", landed = false } = {}) {
  await page.addInitScript(
    ({ entries, landed }) => {
      if (window.top !== window) return;
      if (!sessionStorage.getItem("__seeded")) {
        localStorage.clear();
        for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
        if (landed) sessionStorage.setItem("iseecode.home.landed", "1");
        sessionStorage.setItem("__seeded", "1");
      }
      window.__frames = [];
      addEventListener("DOMContentLoaded", () => {
        const el = document.querySelector("[data-journey]");
        new MutationObserver(() => {
          const f = Number(el.dataset.frame);
          if (window.__frames.at(-1)?.[1] !== f) window.__frames.push([performance.now(), f]);
        }).observe(el, { attributes: true, attributeFilter: ["data-frame"] });
      });
    },
    { entries: { "iseecode.prefs.v1": JSON.stringify(prefs) }, landed }
  );
  await page.goto(path);
  if (!path.includes("#/")) await expect(home(page)).toBeVisible();
}

const frames = (page) => page.evaluate(() => window.__frames.map(([, f]) => f));
const clearFrames = (page) => page.evaluate(() => (window.__frames = []));
const frame = (page) => journey(page).getAttribute("data-frame").then(Number);
const scrollY = (page) => page.evaluate(() => scrollY);
const homeMode = (page) => page.evaluate(() => document.documentElement.dataset.homeMode);
const held = (page, id, timeout = 6000) => expect(journey(page)).toHaveAttribute("data-held", id, { timeout });
const scene = (page, stop) => page.locator(`section[data-stop="${stop}"]`);

// One notch of a mouse wheel (or a short touchpad flick): one gesture.
async function notch(page, dy = 100) {
  await page.mouse.move(700, 450);
  await page.mouse.wheel(0, dy);
}

// A touchpad flick with momentum: many small wheel events 16 ms apart,
// dispatched in the page (one round trip per event can stall for longer
// than a pause between gestures when the machine is busy). Returns the
// largest gap between the events' own time stamps.
//
// TEST-RELIABILITY: these events are stamped when the page creates them, so
// a pause of the page itself (R7 run 3: over 180 ms) spreads one flick into
// two gestures. A real touchpad's events are stamped by the system as they
// happen, so a paused page still reads them as one. When the largest gap
// exceeds the journey's gesture gap, this wasn't a flick and says nothing
// about the journey: the test tries again rather than judging it.
const GESTURE_GAP_MS = 180; // createGestureReader's default gap
async function flick(page, sign = 1) {
  return page.evaluate(
    (sign) =>
      new Promise((resolve) => {
        const deltas = [4, 12, 30, 60, 55, 40, 30, 20, 12, 8, 5, 3, 2, 1, 1, 1, 1];
        const target = document.elementFromPoint(700, 450) || document.body;
        let last = null;
        let largest = 0;
        const next = () => {
          if (!deltas.length) return resolve(Math.round(largest));
          const event = new WheelEvent("wheel", { deltaY: sign * deltas.shift(), deltaMode: 0, bubbles: true, cancelable: true, clientX: 700, clientY: 450 });
          if (last !== null) largest = Math.max(largest, event.timeStamp - last);
          last = event.timeStamp;
          target.dispatchEvent(event);
          setTimeout(next, 16);
        };
        next();
      }),
    sign
  );
}

// Opens Home already settled on the hero (the arrival seen this visit).
async function settledHome(page, options = {}) {
  await openHome(page, { landed: true, ...options });
  await held(page, "hero");
}

async function goDown(page, id) {
  await notch(page, 100);
  await held(page, id);
  // Let the gesture end, so the next one is a new one.
  await page.waitForTimeout(250);
}

// The mode circles turn and the bubbles float: a pointer pauses them (as
// it does for a visitor), so hover before clicking.
async function press(locator) {
  await locator.hover({ force: true });
  await locator.click();
}

// The eye's centre and half-height, and the stage, in page pixels.
const eyeOf = (page) =>
  page.locator(".journey-frame").evaluate((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const v = (k) => parseFloat(s.getPropertyValue(k));
    return { x: r.left + v("--eye-x"), y: r.top + v("--eye-y"), h: v("--eye-h"), stage: r.toJSON() };
  });
const centre = (box) => ({ x: box.x + box.width / 2, y: box.y + box.height / 2 });

// The header's Modes list: open it and choose a mode.
async function chooseMode(page, name) {
  await page.locator("#navModesBtn").click();
  await page.locator("#navModesMenu").getByRole("link", { name: new RegExp(`^${name}`) }).click();
}

const monotonic = (seen, sign) => seen.every((f, i) => i === 0 || Math.sign(f - seen[i - 1]) === sign);

test.describe("arrival", () => {
  test("a fresh visit plays the fall once and holds the settled spectacles; returning in the same visit doesn't replay it", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    // Text and actions work from the start, before the footage.
    await expect(home(page).getByRole("heading", { level: 1 })).toHaveText("Make sense of the code you write.");
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeEnabled();
    await held(page, "hero");
    const seen = await frames(page);
    // The fall (frames 1–22): from the first frames, forwards only, ending
    // on frame 23 (index 22).
    expect(seen[0]).toBeLessThanOrEqual(2);
    expect(seen.at(-1)).toBe(FRAME.hero);
    expect(monotonic(seen, 1)).toBe(true);
    expect(seen.length).toBeGreaterThan(8);
    // At about the footage's own speed (22 frames at 24 fps: 0.92 s).
    const times = await page.evaluate(() => window.__frames.map(([t]) => t));
    expect(times.at(-1) - times[0]).toBeGreaterThan(500);
    expect(times.at(-1) - times[0]).toBeLessThan(2000);
    // It stays: nothing more is drawn while the visitor does nothing.
    await page.waitForTimeout(1200);
    expect((await frames(page)).length).toBe(seen.length);
    // Back to Home in the same visit: the settled spectacles, no fall.
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await clearFrames(page);
    await page.locator(".brand").click();
    await held(page, "hero");
    expect(await frames(page)).toEqual([FRAME.hero]);
    expect(errors).toEqual([]);
  });

  test("a scroll during the fall goes on to Modes from the frame on show, never back, never replaying it", async ({ page }) => {
    await openHome(page);
    await expect.poll(() => frame(page).catch(() => -1)).toBeGreaterThanOrEqual(4);
    await notch(page, 100);
    await held(page, "modes");
    const seen = await frames(page);
    expect(monotonic(seen, 1)).toBe(true);
    expect(seen.at(-1)).toBe(FRAME.modes);
  });

  test("reduced motion never plays it", async ({ page }) => {
    await openHome(page, { prefs: { motion: "reduce" } });
    await page.waitForTimeout(800);
    expect(await homeMode(page)).toBe("still");
    expect(await frames(page)).toEqual([]);
  });
});

test.describe("moving between stops", () => {
  test("one small scroll plays the footage to the next stop, which then holds; the stops arrive in order", async ({ page }) => {
    const errors = trackErrors(page);
    await settledHome(page);
    await clearFrames(page);
    await notch(page, 100);
    // It keeps going by itself to the stop.
    await held(page, "modes");
    const seen = await frames(page);
    expect(monotonic(seen, 1)).toBe(true);
    expect(seen.length).toBeGreaterThan(15);
    expect(seen.at(-1)).toBe(FRAME.modes);
    // The page itself never scrolled.
    expect(await scrollY(page)).toBe(0);
    // Every frame on the way was one of the footage's: the stage is never
    // blank between the held frames.
    expect(seen.every((f) => f > FRAME.hero && f <= FRAME.modes)).toBe(true);
    await expect(scene(page, "modes")).toHaveClass(/is-active/);
    await expect(scene(page, "hero")).not.toHaveClass(/is-active/);
    expect(await scene(page, "hero").evaluate((el) => el.inert)).toBe(true);
    // Holds: nothing more is drawn.
    const count = (await frames(page)).length;
    await page.waitForTimeout(800);
    expect((await frames(page)).length).toBe(count);
    await goDown(page, "write");
    await expect(page.locator("#stepCount")).toHaveText("Step 1 of 3");
    await goDown(page, "lessons");
    expect(errors).toEqual([]);
  });

  test("a touchpad flick with its momentum moves one stop, not several", async ({ page }) => {
    // Up to three attempts, each from a settled hero; an attempt counts only
    // if both flicks really were flicks (see flick()). Any failure on a real
    // flick fails the test at once.
    const gaps = [];
    for (let attempt = 1; ; attempt++) {
      await settledHome(page);
      const first = await flick(page);
      gaps.push(first);
      if (first > GESTURE_GAP_MS && attempt < 3) continue;
      expect(first, `the test's own flick events were ${first} ms apart (the page was paused), so they weren't one flick; gaps per attempt: ${gaps}`).toBeLessThanOrEqual(GESTURE_GAP_MS);
      await held(page, "modes");
      await page.waitForTimeout(400);
      await expect(journey(page)).toHaveAttribute("data-place", "modes");
      const second = await flick(page);
      gaps.push(second);
      if (second > GESTURE_GAP_MS && attempt < 3) continue;
      expect(second, `the test's own flick events were ${second} ms apart (the page was paused), so they weren't one flick; gaps per attempt: ${gaps}`).toBeLessThanOrEqual(GESTURE_GAP_MS);
      await held(page, "write");
      await expect(journey(page)).toHaveAttribute("data-place", "write");
      break;
    }
  });

  test("an opposite scroll during a transition reverses it at once from the frame on show", async ({ page }) => {
    await settledHome(page);
    await clearFrames(page);
    await notch(page, 100);
    await expect.poll(() => frame(page)).toBeGreaterThan(40);
    await notch(page, -100);
    await held(page, "hero");
    const seen = await frames(page);
    const top = Math.max(...seen);
    // It turned back before reaching the eye, and went straight back.
    expect(top).toBeLessThan(FRAME.modes);
    const turn = seen.indexOf(top);
    expect(monotonic(seen.slice(0, turn + 1), 1)).toBe(true);
    expect(monotonic(seen.slice(turn), -1)).toBe(true);
  });

  test("repeated scrolls go on from where the transition is heading, without a queue", async ({ page }) => {
    await settledHome(page);
    const start = Date.now();
    for (let i = 0; i < 2; i++) {
      await notch(page, 100);
      await page.waitForTimeout(260);
    }
    await held(page, "write");
    // Faster than two transitions one after the other (1.27 s + 0.57 s, plus
    // the wait between them).
    expect(Date.now() - start).toBeLessThan(3200);
    // Many more scrolls than there are stops: it ends at Lessons, the page
    // doesn't scroll during the journey's gestures, and then holds.
    for (let i = 0; i < 6; i++) {
      await notch(page, 100);
      await page.waitForTimeout(220);
    }
    await held(page, "lessons");
    await page.waitForTimeout(400);
    await expect(journey(page)).toHaveAttribute("data-place", "lessons");
  });

  test("upwards: Lessons → Run → Modes → hero, with the footage in reverse", async ({ page }) => {
    await settledHome(page);
    await goDown(page, "modes");
    await goDown(page, "write");
    await goDown(page, "lessons");
    await clearFrames(page);
    await notch(page, -100);
    await held(page, "run");
    expect(monotonic(await frames(page), -1)).toBe(true);
    await page.waitForTimeout(250);
    await notch(page, -100);
    await held(page, "modes");
    await page.waitForTimeout(250);
    await notch(page, -100);
    await held(page, "hero");
    // Nothing above the hero: the page stays at the top.
    await notch(page, -100);
    await page.waitForTimeout(300);
    await expect(journey(page)).toHaveAttribute("data-held", "hero");
    expect(await scrollY(page)).toBe(0);
  });

  test("buttons and links work during a transition", async ({ page }) => {
    await settledHome(page);
    await notch(page, 100);
    await expect(journey(page)).toHaveAttribute("data-moving", "true");
    await page.locator(".topbar").getByRole("button", { name: "Lessons", exact: true }).click();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
  });
});

test.describe("how it works", () => {
  test("the arrows explore Write, Understand and Run; Previous is unavailable at Write; Continue to Lessons from Run", async ({ page }) => {
    await settledHome(page);
    await goDown(page, "modes");
    await goDown(page, "write");
    const panel = scene(page, "how");
    const previous = panel.getByRole("button", { name: "Back" });
    const next = panel.locator(".step-next");
    await expect(previous).toHaveAttribute("aria-disabled", "true");
    await expect(panel.locator('[data-step="write"]')).toBeVisible();
    await expect(panel.locator('[data-step="understand"]')).toBeHidden();
    await expect(next).toHaveAccessibleName("Next");
    // Back at Write does nothing (it stays focusable, so focus isn't
    // lost when it becomes unavailable).
    await previous.dispatchEvent("click");
    await page.waitForTimeout(300);
    await expect(journey(page)).toHaveAttribute("data-held", "write");
    await next.click();
    await held(page, "understand");
    await expect(page.locator("#stepCount")).toHaveText("Step 2 of 3");
    await expect(panel.locator('[data-step="understand"] h3')).toHaveText("2Understand each part");
    await expect.poll(() => frame(page)).toBe(FRAME.understand);
    await expect(previous).toHaveAttribute("aria-disabled", "false");
    await next.click();
    await held(page, "run");
    await expect(page.locator("#stepCount")).toHaveText("Step 3 of 3");
    expect(await frame(page)).toBe(FRAME.run);
    await expect(next).toHaveAccessibleName("Continue to Lessons");
    await expect(next).toBeFocused();
    await previous.click();
    await held(page, "understand");
    await expect(page.locator("#stepCount")).toHaveText("Step 2 of 3");
    await next.click();
    await held(page, "run");
    await clearFrames(page);
    await next.click();
    await held(page, "lessons");
    expect(monotonic(await frames(page), 1)).toBe(true);
    expect(await frame(page)).toBe(FRAME.lessons);
    // Focus was in the stop that left: it moves to the new stop's heading.
    await expect(page.locator("#homeLessonsTitle")).toBeFocused();
  });

  for (const step of ["write", "understand", "run"]) {
    test(`a scroll at ${step} goes swiftly along the strands straight to Lessons`, async ({ page }) => {
      await settledHome(page);
      await goDown(page, "modes");
      await goDown(page, "write");
      if (step !== "write") await scene(page, "how").locator(".step-next").click();
      if (step === "run") {
        await held(page, "understand");
        await scene(page, "how").locator(".step-next").click();
      }
      await held(page, step);
      await page.waitForTimeout(250);
      await clearFrames(page);
      const start = await page.evaluate(() => performance.now());
      await notch(page, 100);
      await held(page, "lessons");
      const times = await page.evaluate(() => window.__frames.map(([t]) => t));
      expect(monotonic(await frames(page), 1)).toBe(true);
      // It didn't stop at the other steps, and took about a second at most.
      expect(times.at(-1) - start).toBeLessThan(1400);
    });
  }

  test("the step fades while the strands move; outgoing content fades as travel begins", async ({ page }) => {
    await settledHome(page);
    await goDown(page, "modes");
    await goDown(page, "write");
    await expect(scene(page, "how").getByText("Start with a little code and see what it does.")).toBeVisible();
    await scene(page, "how").locator(".step-next").click();
    await expect(journey(page)).toHaveAttribute("data-moving", "true");
    expect(Number(await page.locator('[data-step="understand"]').evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(1);
    await held(page, "understand");
    await expect.poll(() => page.locator('[data-step="understand"]').evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    // Leaving for Lessons: the heading fades at once (not the footage) and
    // the card sets off to the left.
    await notch(page, 100);
    await expect.poll(() => page.locator(".how-text").evaluate((el) => Number(getComputedStyle(el).opacity))).toBeLessThan(0.5);
    await held(page, "lessons");
    await expect.poll(() => scene(page, "lessons").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });
});

test.describe("the page after the journey", () => {
  test("from Lessons a scroll goes on to the footer; back at the top a new gesture returns to Run", async ({ page }) => {
    await settledHome(page);
    await goDown(page, "modes");
    await goDown(page, "write");
    await goDown(page, "lessons");
    await notch(page, 300);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(100);
    await page.mouse.wheel(0, 5000);
    await expect(home(page).locator(".home-footer")).toBeInViewport();
    await expect(home(page).locator(".home-footer").getByRole("link", { name: "Privacy" })).toBeVisible();
    // Nothing between the stage and the footer.
    expect(await home(page).locator(".journey").evaluate((el) => el.nextElementSibling.className)).toBe("home-footer");
    // Back up to the top: the stage shows Lessons; that gesture doesn't
    // also move the journey.
    await page.mouse.wheel(0, -8000);
    await expect.poll(() => scrollY(page)).toBe(0);
    await page.waitForTimeout(400);
    await expect(journey(page)).toHaveAttribute("data-held", "lessons");
    await notch(page, -100);
    await held(page, "run");
  });

  test("no Skip animation link and no scroll captions anywhere on the journey", async ({ page }) => {
    await settledHome(page);
    for (const stop of ["hero", "modes", "how", "lessons"]) {
      await page.locator(`[data-journey-go="${stop}"]`).click();
      await expect(journey(page)).toHaveAttribute("data-held", /./);
      await expect(home(page).getByText(/Skip animation|Scroll to explore|Scroll for|Scroll to continue/)).toHaveCount(0);
    }
    await expect(page.locator(".journey-cue, [data-journey-skip], #languages")).toHaveCount(0);
  });
});

test.describe("keyboard, touch and links", () => {
  test("keys: Page Down, the arrows and Space move between stops; Left and Right between steps; Enter opens a mode", async ({ page }) => {
    await settledHome(page);
    await page.keyboard.press("PageDown");
    await held(page, "modes");
    await scene(page, "modes").locator('.mode-circle[data-mode="pro"]').focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#modePupil")).toHaveClass(/is-open/);
    await expect(scene(page, "modes").locator('.mode-circle[data-mode="pro"]')).toBeFocused();
    await page.locator("#homeModesTitle").focus();
    await page.keyboard.press("ArrowDown");
    await held(page, "write");
    await page.keyboard.press("ArrowRight");
    await held(page, "understand");
    await page.keyboard.press("ArrowLeft");
    await held(page, "write");
    await page.keyboard.press(" ");
    await held(page, "lessons");
    await page.keyboard.press("PageUp");
    await held(page, "run");
  });

  test("Tab reaches the stop on show, the section buttons and the rest of the page; nothing hidden is focusable", async ({ page }) => {
    await settledHome(page);
    await page.locator(".brand").focus();
    const seen = [];
    for (let i = 0; i < 30; i++) {
      await page.keyboard.press("Tab");
      seen.push(
        await page.evaluate(() => {
          const el = document.activeElement;
          return { text: (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 40), inert: !!el.closest("[inert]"), visible: el.checkVisibility() };
        })
      );
    }
    expect(seen.every((s) => !s.inert && s.visible)).toBe(true);
    const texts = seen.map((s) => s.text);
    for (const name of ["Start coding", "Introduction", "Modes", "How it works", "Lessons"]) expect(texts.some((t) => t.startsWith(name)), name).toBe(true);
    // The other stops' controls are not reached; the footer after is.
    expect(texts.some((t) => t === "Normal" || t === "Next" || t === "Browse lessons")).toBe(false);
    expect(texts.some((t) => t.startsWith("GitHub"))).toBe(true);
  });

  test("the header's Modes list goes straight to the eye from anywhere, without playing every transition", async ({ page }) => {
    await settledHome(page);
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await clearFrames(page);
    await chooseMode(page, "Normal");
    await held(page, "modes");
    await expect(page.locator('.mode-circle[data-mode="normal"]')).toBeFocused();
    expect(await frames(page)).toEqual([FRAME.modes]);
    // From Lessons too.
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await clearFrames(page);
    await chooseMode(page, "Normal");
    await held(page, "modes");
    expect(await frames(page)).toEqual([FRAME.modes]);
    // The section buttons: next door plays the footage; further jumps.
    await clearFrames(page);
    await page.locator('[data-journey-go="how"]').click();
    await held(page, "write");
    expect((await frames(page)).length).toBeGreaterThan(5);
    await expect(page.locator('[data-journey-go="how"]')).toHaveAttribute("aria-current", "step");
  });

  test("touch: a swipe up moves on one stop, a swipe down back", async ({ browserName, page }) => {
    test.skip(browserName === "firefox", "Firefox on the desktop doesn't create touch events.");
    await settledHome(page);
    const swipe = (from, to) =>
      page.locator(".journey-frame").evaluate(
        (el, [from, to]) => {
          const point = (y) => new Touch({ identifier: 1, target: el, clientX: 700, clientY: y });
          el.dispatchEvent(new TouchEvent("touchstart", { touches: [point(from)], bubbles: true, cancelable: true }));
          for (let i = 1; i <= 6; i++) el.dispatchEvent(new TouchEvent("touchmove", { touches: [point(from + ((to - from) * i) / 6)], bubbles: true, cancelable: true }));
          el.dispatchEvent(new TouchEvent("touchend", { touches: [], bubbles: true, cancelable: true }));
        },
        [from, to]
      );
    await swipe(600, 300);
    await held(page, "modes");
    await swipe(300, 600);
    await held(page, "hero");
  });
});

test.describe("modes on the eye", () => {
  for (const [width, height] of [[1400, 900], [1280, 720], [1920, 1080], [1024, 700]]) {
    test(`at ${width}×${height} three circles orbit the eye, moved right with the footage, upright, readable and clear of the heading`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await settledHome(page);
      await page.locator('[data-journey-go="modes"]').click();
      await held(page, "modes");
      await page.waitForTimeout(450);
      const eye = await eyeOf(page);
      // The eye (the footage and every control on it) right of the
      // stage's centre, at about 0.63 of its width as the owner's layout
      // marks, its tip clear of the section dots.
      const at = (eye.x - eye.stage.left) / eye.stage.width;
      expect(at).toBeGreaterThan(0.58);
      expect(at).toBeLessThan(0.64);
      const eyeHalfWidth = await page.locator(".journey-frame").evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue("--eye-w")));
      const dots = Math.min(...(await page.locator(".rail-dot").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().left))));
      expect(eye.x + eyeHalfWidth).toBeLessThan(dots);
      const circles = scene(page, "modes").locator(".mode-circle");
      await expect(circles).toHaveText(["Normal", "Kid", "Pro"]);
      const heading = await page.locator(".modes-text").boundingBox();
      const boxes = [];
      for (const circle of await circles.all()) {
        const b = await circle.boundingBox();
        boxes.push(b);
        // On the orbit round the pupil (1.2 eye half-heights).
        expect(Math.abs(Math.hypot(centre(b).x - eye.x, centre(b).y - eye.y) - 1.2 * eye.h)).toBeLessThan(4);
        // A circle, big enough to use, inside the stage, upright.
        expect(Math.abs(b.width - b.height)).toBeLessThan(1);
        expect(b.height).toBeGreaterThanOrEqual(44);
        expect(b.y).toBeGreaterThanOrEqual(0);
        expect(b.y + b.height).toBeLessThanOrEqual(height);
        const m = await circle.evaluate((el) => new DOMMatrix(getComputedStyle(el).transform));
        expect([m.a, m.b, m.c, m.d]).toEqual([1, 0, 0, 1]);
        // Its whole orbit stays clear of the heading's column.
        expect(eye.x - 1.2 * eye.h - b.width / 2).toBeGreaterThanOrEqual(heading.x + heading.width);
      }
      // Normal at the top, Kid lower left, Pro lower right (they turn very
      // slowly from there).
      expect(centre(boxes[0]).y).toBeLessThan(eye.y);
      expect(centre(boxes[1]).x).toBeLessThan(eye.x);
      expect(centre(boxes[2]).x).toBeGreaterThan(eye.x);
    });
  }

  test("at rest the circles turn very slowly; the pointer or keyboard focus holds them still", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="modes"]').click();
    await held(page, "modes");
    await page.mouse.move(5, 895);
    const normal = scene(page, "modes").locator('.mode-circle[data-mode="normal"]');
    const a = centre(await normal.boundingBox());
    await page.waitForTimeout(1500);
    const b = centre(await normal.boundingBox());
    const moved = Math.hypot(b.x - a.x, b.y - a.y);
    // A turn in two minutes: a few pixels in 1.5 s.
    expect(moved).toBeGreaterThan(0.5);
    expect(moved).toBeLessThan(25);
    await normal.hover({ force: true });
    const c = await normal.boundingBox();
    await page.waitForTimeout(800);
    expect(await normal.boundingBox()).toEqual(c);
    await page.mouse.move(5, 895);
    await scene(page, "modes").locator('.mode-circle[data-mode="kiddy"]').focus();
    const d = await normal.boundingBox();
    await page.waitForTimeout(800);
    expect(await normal.boundingBox()).toEqual(d);
  });

  test("choosing a mode turns it to the top of the eye and opens it into the pupil; another replaces it; scrolling away resets", async ({ page }) => {
    const errors = trackErrors(page);
    await settledHome(page);
    await page.locator('[data-journey-go="modes"]').click();
    await held(page, "modes");
    const modes = scene(page, "modes");
    const pupil = page.locator("#modePupil");
    const circle = (id) => modes.locator(`.mode-circle[data-mode="${id}"]`);
    await expect(pupil).toBeHidden();
    await press(circle("kiddy"));
    await expect(circle("kiddy")).toHaveAttribute("aria-expanded", "true");
    await expect(pupil).toHaveClass(/is-open/);
    const eye = await eyeOf(page);
    // The chosen circle is at the top centre of the eye; the others stay.
    const top = centre(await circle("kiddy").boundingBox());
    expect(Math.abs(top.x - eye.x)).toBeLessThan(3);
    expect(Math.abs(top.y - (eye.y - 1.2 * eye.h))).toBeLessThan(3);
    await expect(circle("normal")).toBeVisible();
    await expect(circle("pro")).toBeVisible();
    // The description inside the pupil, honest about what exists.
    const p = await pupil.boundingBox();
    expect(Math.hypot(centre(p).x - eye.x, centre(p).y - eye.y)).toBeLessThan(3);
    await expect(pupil.getByRole("heading")).toHaveText("Kid");
    await expect(pupil).toContainText("isn't built yet");
    await expect(pupil.getByRole("link")).toHaveText("Open current workspace");
    // Rapid choices: the last one wins, with one description.
    await press(circle("normal"));
    await press(circle("pro"));
    await press(circle("normal"));
    await expect(pupil).toHaveClass(/is-open/);
    await expect(pupil.getByRole("heading")).toHaveText("Normal");
    await expect(pupil.getByRole("link")).toHaveCount(1);
    await expect(pupil.getByRole("link")).toHaveText("Open workspace");
    await expect(modes.locator('[aria-expanded="true"]')).toHaveCount(1);
    await expect(circle("normal")).toBeFocused();
    // No status badges.
    await expect(modes.getByText(/In development|Concept|Available/)).toHaveCount(0);
    // Scrolling away closes it at once and leaves the scene at rest.
    await notch(page, 100);
    await expect(pupil).toBeHidden();
    await expect(modes.locator('[aria-expanded="true"]')).toHaveCount(0);
    await held(page, "write");
    await page.locator('[data-journey-go="modes"]').click();
    await held(page, "modes");
    await expect(pupil).toBeHidden();
    // The action opens the real workspace.
    await press(circle("pro"));
    await pupil.getByRole("link", { name: "Open current workspace" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe("lessons and languages at the brain", () => {
  const bubbles = (page) => scene(page, "lessons").locator(".brain-item.is-shown .brain-bubble");

  test("real lessons and the four languages float round the brain, a few at a time, clear of each other and of the text", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.waitForTimeout(500);
    // Every lesson, and ideas their titles name (each opening its lesson).
    await expect(scene(page, "lessons").locator(".brain-topic:not(.brain-term)")).toHaveText(["Code structure", "Tokens and syntax", "Variables", "Assignment", "Conditions", "Loops", "Functions", "Program layout"]);
    await expect(scene(page, "lessons").locator(".brain-term")).toHaveText([
      /^Expressions \(lesson: Code structure\)$/,
      /^Statements/,
      /^Blocks/,
      /^Keywords \(lesson: Tokens and syntax\)$/,
      /^Literals/,
      /^Operators/,
      /^Comparisons \(lesson: Conditions\)$/,
      /^Parameters \(lesson: Functions\)$/,
      /^Arguments/,
    ]);
    await expect(scene(page, "lessons").locator(".brain-lang")).toHaveCount(4);
    // No old preview at the left.
    await expect(page.locator("#lessonPreview, #lessonChips, .lesson-lines")).toHaveCount(0);
    await expect(bubbles(page)).toHaveCount(8);
    const boxes = await bubbles(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    const text = await page.locator(".lessons-text h2, .lessons-text .home-intro, .home-lesson-more").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i], boxes[j]), `${i} and ${j}`).toBe(false);
      for (const t of text) expect(overlap(boxes[i], t), `bubble ${i} and the text`).toBe(false);
      expect(boxes[i].y).toBeGreaterThan(60);
    }
    // About every 3 s one goes and another comes.
    const names = () => bubbles(page).allTextContents();
    const before = await names();
    await page.mouse.move(5, 895);
    await expect.poll(names, { timeout: 5000 }).not.toEqual(before);
    expect((await names()).length).toBeLessThanOrEqual(8);
  });

  test("a hovered bubble neither leaves nor moves; near the pointer they start away a little and stay bounded", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.waitForTimeout(500);
    const target = bubbles(page).first();
    const name = await target.textContent();
    await target.hover({ force: true });
    const box = await target.boundingBox();
    await page.waitForTimeout(7000);
    await expect(scene(page, "lessons").locator(".brain-item.is-shown").filter({ hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) })).toHaveCount(1);
    const after = await target.boundingBox();
    expect(Math.abs(after.x - box.x) + Math.abs(after.y - box.y)).toBeLessThan(1);
    // The pointer over the brain: displacement stays within the cap.
    const brain = await page.locator(".journey-frame").evaluate((el) => {
      const s = getComputedStyle(el);
      return { x: parseFloat(s.getPropertyValue("--brain-x")), y: parseFloat(s.getPropertyValue("--brain-y")) };
    });
    for (let i = 0; i < 12; i++) {
      await page.mouse.move(brain.x + Math.cos(i) * 120, brain.y + Math.sin(i) * 90);
      await page.waitForTimeout(80);
    }
    const offsets = await scene(page, "lessons").locator(".brain-item").evaluateAll((els) =>
      els.map((el) => {
        const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(el.style.getPropertyValue("--float"));
        return m ? Math.hypot(Number(m[1]), Number(m[2])) : 0;
      })
    );
    expect(Math.max(...offsets)).toBeGreaterThan(0);
    expect(Math.max(...offsets)).toBeLessThanOrEqual(14.5);
  });

  test("a lesson bubble opens that lesson; a language opens the workspace in it; the keyboard gets them all, still", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    // Keyboard: Tab into the bubbles shows them all, in place.
    await page.locator(".home-lesson-more a").focus();
    await page.keyboard.press("Tab");
    await expect(page.locator("#brainIdeas")).toHaveAttribute("data-still", "true");
    await expect(scene(page, "lessons").locator(".brain-item.is-shown")).toHaveCount(12);
    await expect(page.locator("#brainIdeas .brain-bubble:focus")).toHaveCount(1);
    await press(scene(page, "lessons").locator('.brain-topic[data-lesson="loops"]'));
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    await expect(page.locator("#lessonTitle")).toHaveText("Loops");
    await page.goBack();
    await held(page, "lessons");
    const js = scene(page, "lessons").locator('.brain-lang[data-language="javascript"]');
    await expect(js).toHaveAccessibleName(/JavaScript.*Explain \+ Run/);
    await expect(scene(page, "lessons").locator('.brain-lang[data-language="cpp"]')).toHaveAccessibleName(/C\+\+.*Explain only/);
    await page.locator(".home-lesson-more a").focus();
    await page.keyboard.press("Tab");
    await js.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("JavaScript");
  });
});

// HOME-JOURNEY composition corrections: the hero's text, the eye moved
// right with its controls, the card through the slit, and the brain's
// connectors, ideas and symbols.
test.describe("composition corrections", () => {
  for (const [width, height] of [[1400, 900], [1280, 720], [1920, 1080], [1024, 700]]) {
    test(`at ${width}×${height} the hero's headline is high, wide and large in two lines; Start coding at its left edge; clear of the header, the spectacles and the dots`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await settledHome(page);
      const title = home(page).locator("#homeTitle");
      const t = await title.boundingBox();
      const lead = await home(page).locator(".home-lead").boundingBox();
      const cta = await home(page).locator(".home-cta").boundingBox();
      const header = await page.locator(".topbar").boundingBox();
      const dots = Math.min(...(await page.locator(".rail-dot").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().left))));
      const size = await title.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      const shared = await page.locator("#homeModesTitle").evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      expect(size).toBeGreaterThan(shared);
      // Two deliberate lines, each on one line.
      const lines = await title.locator(".title-line").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
      expect(lines).toHaveLength(2);
      expect(lines[1].y).toBeGreaterThan(lines[0].y);
      for (const line of lines) expect(line.height).toBeLessThan(size * 1.3);
      // High (in the upper part, below the header), wide, and the caption
      // and the button at the headline's left edge.
      expect(t.y).toBeGreaterThan(header.y + header.height + 12);
      expect(t.y).toBeLessThan(height * 0.25);
      expect(t.width).toBeGreaterThan(width * 0.36);
      expect(Math.abs(lead.x - t.x)).toBeLessThan(2);
      expect(Math.abs(cta.x - t.x)).toBeLessThan(2);
      expect(cta.y).toBeGreaterThan(lead.y + lead.height);
      // Clear of the settled spectacles (frame 23: x 0.46–0.88, y 0.58–0.82
      // of the footage, which covers the stage) and of the dots.
      const stage = await page.locator(".journey-frame").boundingBox();
      const scale = Math.max(stage.width / 1280, stage.height / 720);
      const fx = stage.x + (stage.width - 1280 * scale) / 2;
      const fy = stage.y + (stage.height - 720 * scale) / 2;
      const glasses = { x: fx + 0.46 * 1280 * scale, y: fy + 0.58 * 720 * scale, width: 0.42 * 1280 * scale, height: 0.24 * 720 * scale };
      const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
      for (const box of [t, lead, cta]) {
        expect(overlap(box, glasses)).toBe(false);
        expect(box.x + box.width).toBeLessThan(dots);
      }
    });
  }

  test("the eye's offset leaves no seam: the band it opens continues the studio background", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="modes"]').click();
    await held(page, "modes");
    // A new size clears the canvas: only the frame on show is drawn again.
    await page.setViewportSize({ width: 1300, height: 860 });
    await page.waitForTimeout(400);
    const { jumps, band, rows } = await page.evaluate(async () => {
      const { eyeShift } = await import("./ui/js/views/journey/timeline.js");
      const canvas = document.querySelector(".journey-canvas");
      const ratio = canvas.width / canvas.clientWidth;
      const band = Math.floor(eyeShift(canvas.clientWidth, canvas.clientHeight) * ratio);
      const w = Math.floor(canvas.width * 0.3);
      const data = canvas.getContext("2d").getImageData(0, 0, w, canvas.height).data;
      const px = (x, y) => [0, 1, 2].map((k) => data[(y * w + x) * 4 + k]);
      // Column to column, the left third of the canvas changes no more
      // than the footage's own background does.
      const jumps = [];
      for (let x = 0; x < w - 1; x++) {
        let sum = 0;
        for (let y = 0; y < canvas.height; y += 2) {
          const a = px(x, y);
          const b = px(x + 1, y);
          sum += Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
        }
        jumps.push(sum / (canvas.height / 2) / 3);
      }
      // Each row of the band is the frame's own edge drawn out: its colour
      // at the stage's edge is the frame's just past the band.
      const rows = [];
      for (let y = 8; y < canvas.height - 8; y += 8) {
        const a = px(1, y);
        const b = px(band + 3, y);
        rows.push((Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2])) / 3);
      }
      return { jumps, band, rows };
    });
    expect(band).toBeGreaterThan(40);
    expect(Math.max(...jumps)).toBeLessThan(2.5);
    // (Within the footage's own compression noise.)
    expect(rows.reduce((a, b) => a + b, 0) / rows.length).toBeLessThan(2);
    expect(Math.max(...rows)).toBeLessThan(6);
  });

  test("the card comes in through the slit at its right and settles front-facing; the steps change inside it; it leaves to the left for Lessons", async ({ page }) => {
    const errors = trackErrors(page);
    await settledHome(page);
    await goDown(page, "modes");
    const how = scene(page, "how");
    const card = page.locator(".how-panel");
    const slit = page.locator(".how-slit");
    const s = await slit.boundingBox();
    await notch(page, 100);
    // On its way in, once the footage has stopped: beyond the slit at
    // first (only the right edge is clipped), turned, and the opening
    // shows.
    await expect.poll(() => card.evaluate((el) => el.getAnimations().length)).toBe(1);
    await expect(slit).toHaveAttribute("data-slit", "open");
    const first = await card.evaluate((el) => el.getAnimations()[0].effect.getKeyframes()[0].transform);
    expect(first).toMatch(/^translate3d\((\d+(\.\d+)?)px, [^)]*\) rotateY\(-\d+deg\)$/);
    expect(parseFloat(/translate3d\(([\d.]+)px/.exec(first)[1])).toBeGreaterThanOrEqual(s.width - 1);
    expect(await slit.evaluate((el) => getComputedStyle(el).clipPath)).toMatch(/^inset\(-\S+ 0px -\S+ -\S+\)$/);
    await held(page, "write");
    // At rest: no movement, no transform (sharp text), usable.
    await expect.poll(() => card.evaluate((el) => el.getAnimations().length)).toBe(0);
    expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    await expect(slit).not.toHaveAttribute("data-slit", "open");
    const settled = await card.boundingBox();
    const heading = await page.locator(".how-text").boundingBox();
    // The card at the right of the heading, the slit just past its right
    // edge.
    expect(Math.abs(settled.x - s.x)).toBeLessThan(1);
    expect(settled.x + settled.width).toBeLessThan(s.x + s.width);
    expect(s.x).toBeGreaterThanOrEqual(heading.x + heading.width);
    // Between the steps the card stays where it is, the same size.
    const next = how.locator(".step-next");
    await next.click();
    await held(page, "understand");
    expect(await card.boundingBox()).toEqual(settled);
    expect(await card.evaluate((el) => el.getAnimations().length)).toBe(0);
    await next.click();
    await held(page, "run");
    expect(await card.boundingBox()).toEqual(settled);
    // Continue to Lessons: out to the left, fading, as the footage sets off.
    await next.click();
    await expect(how).toHaveClass(/is-leaving/);
    await expect.poll(() => card.evaluate((el) => el.getBoundingClientRect().left)).toBeLessThan(settled.x - 20);
    await held(page, "lessons");
    await expect(how).not.toHaveClass(/is-leaving/);
    await expect(how).toBeHidden();
    // Nothing invisible left in the way.
    const c = centre(settled);
    expect(await page.evaluate(({ x, y }) => !!document.elementFromPoint(x, y)?.closest(".how-panel"), c)).toBe(false);
    await expect(page.locator("#homeLessonsTitle")).toBeFocused();
    expect(errors).toEqual([]);
  });

  test("interrupted entrances and exits, and rapid steps, leave one step, a card at rest and nothing stuck", async ({ page }) => {
    const errors = trackErrors(page);
    await settledHome(page);
    await goDown(page, "modes");
    const how = scene(page, "how");
    const card = page.locator(".how-panel");
    // Back up while the card is coming in: it goes back the way it came.
    await notch(page, 100);
    await page.waitForTimeout(200);
    await notch(page, -100);
    await held(page, "modes");
    await expect(how).toBeHidden();
    await expect(how).not.toHaveClass(/is-leaving/);
    await page.waitForTimeout(300);
    await goDown(page, "write");
    await expect.poll(() => card.evaluate((el) => el.getAnimations().length)).toBe(0);
    const settled = await card.boundingBox();
    // Rapid Next and Back: the last one wins, with one step shown.
    const next = how.locator(".step-next");
    const back = how.locator(".step-back");
    await next.click();
    await next.click();
    await back.click();
    await next.click();
    await back.click();
    await held(page, "understand");
    await expect(how.locator(".home-step:not([hidden])")).toHaveCount(1);
    await expect(how.locator('.home-step:not([hidden])')).toHaveAttribute("data-step", "understand");
    await expect(page.locator("#stepCount")).toHaveText("Step 2 of 3");
    expect(await card.evaluate((el) => el.getAnimations().length)).toBe(0);
    await expect.poll(() => page.locator('[data-step="understand"]').evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    // Leaving for Lessons, then back at once: the card returns from the
    // left and rests in place.
    await notch(page, 100);
    await page.waitForTimeout(150);
    await notch(page, -100);
    await held(page, "run");
    await expect.poll(() => card.evaluate((el) => el.getAnimations().length)).toBe(0);
    expect(await card.evaluate((el) => getComputedStyle(el).transform)).toBe("none");
    expect(await card.boundingBox()).toEqual(settled);
    await expect(how).not.toHaveClass(/is-leaving/);
    await expect(how.locator(".step-next")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("grey needles pin each bubble to a fixed anchor on the brain; the tips stay put while the bubbles float; symbols are decoration only", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.waitForTimeout(600);
    const check = () =>
      page.evaluate(async () => {
        const { BRAIN_ANCHORS, BUBBLES } = await import("./ui/js/views/journey/timeline.js");
        const s = getComputedStyle(document.querySelector(".journey-frame"));
        const v = (k) => parseFloat(s.getPropertyValue(k));
        const brain = { x: v("--brain-x"), y: v("--brain-y"), w: v("--brain-w"), h: v("--brain-h") };
        const origin = document.querySelector("#brainIdeas").getBoundingClientRect();
        const report = [];
        for (const li of document.querySelectorAll(".home-lessons :is(.brain-item, .brain-decor-item).is-shown")) {
          const link = document.querySelector(`.brain-link[data-link="${li.dataset.link}"]`);
          const r = li.firstChild.getBoundingClientRect();
          const box = { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
          const points = [...(link.getAttribute("d") || "").matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
          const [u, w] = BRAIN_ANCHORS[Number(link.dataset.anchor)];
          const anchor = [brain.x + u * brain.w, brain.y + w * brain.h];
          const tip = points[2];
          const base = [(points[0][0] + points[4][0]) / 2, (points[0][1] + points[4][1]) / 2];
          const width = Math.hypot(points[0][0] - points[4][0], points[0][1] - points[4][1]);
          // The base under the bubble: inside its box.
          const inside = base[0] > box.x && base[0] < box.x + box.w && base[1] > box.y && base[1] < box.y + box.h;
          // The tip outside the bubble (the pin shows).
          const tipClear = !(tip[0] > box.x && tip[0] < box.x + box.w && tip[1] > box.y && tip[1] < box.y + box.h);
          const cs = getComputedStyle(link);
          report.push({
            name: li.textContent.trim(),
            shown: link.classList.contains("is-shown"),
            points: points.length,
            closed: (link.getAttribute("d") || "").endsWith("Z"),
            anchorIndex: link.dataset.anchor,
            tip,
            tipOff: Math.hypot(tip[0] - anchor[0], tip[1] - anchor[1]),
            inside,
            tipClear,
            width,
            length: Math.hypot(tip[0] - base[0], tip[1] - base[1]),
            max: BUBBLES.needle.maxFrac * brain.h + BUBBLES.startlePx + BUBBLES.followPx + BUBBLES.needle.tuckPx + 20,
            fill: cs.fill,
            stroke: cs.stroke,
          });
        }
        return { report, extras: document.querySelectorAll(".brain-links circle, .brain-links line").length };
      });
    const verify = ({ report, extras }) => {
      expect(report.length).toBeGreaterThanOrEqual(8);
      expect(extras).toBe(0);
      // Each bubble its own anchor.
      expect(new Set(report.map((r) => r.anchorIndex)).size).toBe(report.length);
      for (const r of report) {
        expect(r.shown, r.name).toBe(true);
        // A filled outline, its point exactly at the anchor.
        expect(r.points).toBe(5);
        expect(r.closed).toBe(true);
        // (The page's --brain-* measures are rounded to whole pixels.)
        expect(r.tipOff, r.name).toBeLessThan(1.5);
        expect(r.inside, `${r.name}: needle starts under the bubble`).toBe(true);
        expect(r.tipClear, `${r.name}: tip clear of the bubble`).toBe(true);
        // Narrow and short.
        expect(r.width).toBeLessThanOrEqual(3.2);
        expect(r.length).toBeLessThanOrEqual(r.max);
        // Solid medium grey, no outline.
        const [red, green, blue] = r.fill.match(/\d+/g).map(Number);
        expect(Math.max(red, green, blue) - Math.min(red, green, blue)).toBeLessThan(16);
        expect(red).toBeGreaterThan(90);
        expect(red).toBeLessThan(160);
        expect(r.stroke).toBe("none");
      }
    };
    const first = await check();
    verify(first);
    // The pointer over the brain: the bubbles move, the needles turn with
    // them, and every tip stays where it was.
    const brainBox = await page.locator(".journey-frame").evaluate((el) => {
      const s = getComputedStyle(el);
      return { x: parseFloat(s.getPropertyValue("--brain-x")), y: parseFloat(s.getPropertyValue("--brain-y")) };
    });
    for (let i = 0; i < 10; i++) {
      await page.mouse.move(brainBox.x + Math.cos(i) * 140, brainBox.y + Math.sin(i) * 100);
      await page.waitForTimeout(70);
    }
    const second = await check();
    verify(second);
    const before = new Map(first.report.map((r) => [r.name, r.tip.join()]));
    const kept = second.report.filter((r) => before.has(r.name));
    expect(kept.length).toBeGreaterThan(4);
    for (const r of kept) expect(r.tip.join(), r.name).toBe(before.get(r.name));
    // The symbols: decoration (hidden from assistive technology, never
    // focusable, never taking the pointer), and never on a bubble.
    const decor = page.locator(".brain-decor");
    await expect(decor).toHaveAttribute("aria-hidden", "true");
    expect(await decor.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
    expect(await page.locator(".brain-links").evaluate((el) => [el.getAttribute("aria-hidden"), getComputedStyle(el).pointerEvents])).toEqual(["true", "none"]);
    // Up to two, where there is room near a free anchor (one without a
    // place waits for a later turn).
    await expect.poll(() => page.locator(".brain-decor-item.is-shown").count(), { timeout: 8000 }).toBeGreaterThanOrEqual(1);
    expect(await page.locator(".brain-decor-item.is-shown").count()).toBeLessThanOrEqual(2);
    await page.waitForTimeout(500);
    expect(await page.locator(".brain-symbol").evaluateAll((els) => els.every((el) => el.tabIndex < 0 && !el.closest("a, button")))).toBe(true);
    const symbols = await page.locator(".brain-decor-item.is-shown .brain-symbol").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    const bubbles = await page.locator(".brain-item.is-shown .brain-bubble").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    for (const sym of symbols) for (const b of bubbles) expect(overlap(sym, b)).toBe(false);
  });

  test("the needles stay on their anchors after a resize, a trip back to Run and several cycles", async ({ page }) => {
    test.setTimeout(45000);
    const tips = () =>
      page.evaluate(async () => {
        const { BRAIN_ANCHORS } = await import("./ui/js/views/journey/timeline.js");
        const s = getComputedStyle(document.querySelector(".journey-frame"));
        const v = (k) => parseFloat(s.getPropertyValue(k));
        const brain = { x: v("--brain-x"), y: v("--brain-y"), w: v("--brain-w"), h: v("--brain-h") };
        const out = [];
        for (const li of document.querySelectorAll(".home-lessons :is(.brain-item, .brain-decor-item).is-shown")) {
          const link = document.querySelector(`.brain-link[data-link="${li.dataset.link}"]`);
          const m = [...link.getAttribute("d").matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)][2];
          const [u, w] = BRAIN_ANCHORS[Number(link.dataset.anchor)];
          out.push({ anchor: link.dataset.anchor, off: Math.hypot(Number(m[1]) - (brain.x + u * brain.w), Number(m[2]) - (brain.y + w * brain.h)) });
        }
        return out;
      });
    const verify = async () => {
      const t = await tips();
      expect(t.length).toBeGreaterThanOrEqual(6);
      expect(new Set(t.map((x) => x.anchor)).size).toBe(t.length);
      for (const x of t) expect(x.off).toBeLessThan(1.5);
    };
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.waitForTimeout(500);
    await verify();
    await page.setViewportSize({ width: 1180, height: 760 });
    await page.waitForTimeout(500);
    await verify();
    await notch(page, -100);
    await held(page, "run");
    await page.waitForTimeout(300);
    await notch(page, 100);
    await held(page, "lessons");
    await page.waitForTimeout(500);
    await verify();
    for (let i = 0; i < 3; i++) {
      await page.waitForTimeout(3100);
      await verify();
    }
  });

  test("an idea bubble opens its own lesson; the pool is larger than what is shown, and cycles through it", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.waitForTimeout(400);
    // More topics than are ever shown at once, ideas among them from the
    // start.
    expect(await scene(page, "lessons").locator(".brain-topic").count()).toBe(17);
    await expect(scene(page, "lessons").locator(".brain-item.is-shown .brain-term")).not.toHaveCount(0);
    const term = scene(page, "lessons").locator('.brain-item.is-shown .brain-term[data-lesson="conditions"]');
    await expect(term).toHaveAccessibleName("Comparisons (lesson: Conditions)");
    await press(term);
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    await expect(page.locator("#lessonTitle")).toHaveText("Conditions and comparisons");
  });
});

// HOME-JOURNEY card timing, layout, bubble region and header menus: the
// card comes in only after the footage has stopped at a step; the heading
// at the left and the card at the right; every bubble wholly inside the
// owner's marked region; the header's Modes and Languages lists.
test.describe("card timing, layout, bubble region and header menus", () => {
  // Records, every animation frame, the frame drawn, the place held, the
  // card's state, whether anything of it shows, and whether it moves.
  async function recordCard(page) {
    await page.evaluate(() => {
      window.__card = [];
      const el = document.querySelector("[data-journey]");
      const slit = document.querySelector(".how-slit");
      const panel = document.querySelector(".how-panel");
      const scene = document.querySelector(".home-how");
      const tick = () => {
        window.__card.push({
          frame: Number(el.dataset.frame),
          held: el.dataset.held || "",
          card: slit.dataset.card || "",
          visible: getComputedStyle(scene).visibility === "visible" && getComputedStyle(slit).visibility === "visible" && getComputedStyle(slit).opacity !== "0",
          moving: panel.getAnimations().length,
          inert: slit.inert,
        });
        window.__cardRaf = requestAnimationFrame(tick);
      };
      tick();
    });
  }
  const cardLog = (page) => page.evaluate(() => (cancelAnimationFrame(window.__cardRaf), window.__card));

  test("Modes → Write: nothing of the card shows while the footage moves; it comes in only once frame 141 is drawn", async ({ page }) => {
    const errors = trackErrors(page);
    await settledHome(page);
    await goDown(page, "modes");
    await recordCard(page);
    await notch(page, 100);
    await held(page, "write");
    await expect.poll(() => page.locator(".how-slit").getAttribute("data-card")).toBe("shown");
    const log = await cardLog(page);
    const firstIn = log.findIndex((r) => r.card === "entering");
    expect(firstIn).toBeGreaterThan(0);
    // Before it: the footage on its way (frames short of 140 among them),
    // and the card hidden, still and unfocusable.
    const before = log.slice(0, firstIn);
    expect(before.some((r) => r.frame < FRAME.write)).toBe(true);
    for (const r of before) {
      if (r.held !== "modes") expect(r.card === "hidden" || r.card === "shown").toBe(true);
      if (r.held !== "modes") expect(r.visible && r.card !== "shown").toBe(false);
      expect(r.moving).toBe(0);
    }
    for (const r of before.filter((r) => r.frame !== FRAME.write || r.held !== "write")) {
      if (r.card === "hidden") expect(r.inert).toBe(true);
    }
    // The entrance starts on the drawn, held frame 141 (index 140).
    for (const r of log.slice(firstIn)) {
      expect(r.frame).toBe(FRAME.write);
      expect(r.held).toBe("write");
    }
    // Only a card at rest takes focus and clicks.
    expect(log.filter((r) => r.card === "entering").every((r) => r.inert)).toBe(true);
    expect(await page.locator(".how-slit").evaluate((el) => el.inert)).toBe(false);
    await expect(page.locator(".step-next")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("turning back or leaving before the step arrives cancels the entrance; no stale card over Modes or Lessons", async ({ page }) => {
    const errors = trackErrors(page);
    await settledHome(page);
    await goDown(page, "modes");
    await recordCard(page);
    // Down and straight back up.
    await notch(page, 100);
    await page.waitForTimeout(220);
    await notch(page, -100);
    await held(page, "modes");
    await page.waitForTimeout(1200);
    // Down, and on to Lessons by the section dots before Write arrives.
    await page.waitForTimeout(250);
    await notch(page, 100);
    await page.waitForTimeout(200);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.waitForTimeout(1200);
    const log = await cardLog(page);
    expect(log.every((r) => r.card !== "entering" && r.moving === 0)).toBe(true);
    expect(log.some((r) => r.card === "hidden")).toBe(true);
    await expect(page.locator(".how-slit")).toHaveAttribute("data-card", "hidden");
    await expect(scene(page, "how")).toBeHidden();
    // Nothing of the card can be reached.
    expect(await page.locator(".how-panel button").evaluateAll((els) => els.every((el) => el.closest("[inert]")))).toBe(true);
    expect(errors).toEqual([]);
  });

  test("direct navigation and the return from Lessons also wait for the step's frame", async ({ page }) => {
    await settledHome(page);
    // The section dot jumps from the hero straight to Write.
    await recordCard(page);
    await page.locator('[data-journey-go="how"]').click();
    await held(page, "write");
    await expect.poll(() => page.locator(".how-slit").getAttribute("data-card")).toBe("shown");
    let log = await cardLog(page);
    let firstIn = log.findIndex((r) => r.card === "entering");
    expect(firstIn).toBeGreaterThanOrEqual(0);
    expect(log.slice(firstIn).every((r) => r.frame === FRAME.write && r.held === "write")).toBe(true);
    // Lessons, then back up to Run: it comes back from the left only once
    // frame 161 is drawn.
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.waitForTimeout(300);
    await recordCard(page);
    await notch(page, -100);
    await held(page, "run");
    await expect.poll(() => page.locator(".how-slit").getAttribute("data-card")).toBe("shown");
    log = await cardLog(page);
    firstIn = log.findIndex((r) => r.card === "entering");
    expect(firstIn).toBeGreaterThan(0);
    expect(log.slice(0, firstIn).some((r) => r.frame > FRAME.run)).toBe(true);
    expect(log.slice(0, firstIn).every((r) => !r.moving)).toBe(true);
    expect(log.slice(firstIn).every((r) => r.frame === FRAME.run && r.held === "run")).toBe(true);
  });

  for (const [width, height] of [[1440, 900], [1024, 700], [1920, 1080], [1280, 720]]) {
    test(`at ${width}×${height} How it works has its heading at the left and the card at the right, clear of each other, the header and the dots, sized to its content`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await settledHome(page);
      await page.locator('[data-journey-go="how"]').click();
      await held(page, "write");
      await expect.poll(() => page.locator(".how-slit").getAttribute("data-card")).toBe("shown");
      const heading = await page.locator(".how-text").boundingBox();
      const title = await page.locator("#homeStepsTitle").boundingBox();
      const card = await page.locator(".how-panel").boundingBox();
      const slit = await page.locator(".how-slit").boundingBox();
      const header = await page.locator(".topbar").boundingBox();
      const dots = Math.min(...(await page.locator(".rail-dot").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().left))));
      expect(heading.x).toBeLessThan(width * 0.1);
      expect(card.x).toBeGreaterThan(heading.x + heading.width);
      expect(card.x + card.width / 2).toBeGreaterThan(width / 2);
      // The slit (the clipping edge) at the card's right, not mid-page.
      expect(slit.x + slit.width).toBeGreaterThan(card.x + card.width);
      expect(slit.x + slit.width - (card.x + card.width)).toBeLessThan(48);
      expect(slit.x + slit.width).toBeLessThan(dots);
      expect(title.y).toBeGreaterThan(header.y + header.height);
      expect(card.y).toBeGreaterThan(header.y + header.height);
      expect(card.y + card.height).toBeLessThan(height);
      // "How it works" on one line.
      expect(title.height).toBeLessThan(parseFloat(await page.locator("#homeStepsTitle").evaluate((el) => getComputedStyle(el).fontSize)) * 1.4);
      // Sized round its content: no scrolling inside, and every step fills
      // most of the shared cell (no large empty space under the shortest).
      const fit = await page.locator(".how-panel").evaluate((el) => {
        const cell = el.querySelector(".home-steps").getBoundingClientRect().height;
        const steps = [...el.querySelectorAll(".home-step")].map((li) => [...li.children].reduce((end, c) => Math.max(end, c.getBoundingClientRect().bottom), 0) - li.getBoundingClientRect().top);
        return { scroll: el.scrollHeight - el.clientHeight, cell, steps };
      });
      expect(fit.scroll).toBeLessThanOrEqual(1);
      for (const h of fit.steps) expect(h).toBeGreaterThan(fit.cell * 0.72);
      // The card's size is the same at each step.
      await page.locator(".step-next").click();
      await held(page, "understand");
      expect(await page.locator(".how-panel").boundingBox()).toEqual(card);
    });
  }

  // Every visible bubble (topics, languages, symbols), as a box in stage
  // pixels, against the region in stage pixels.
  const bubbleBoxes = (page) =>
    page.evaluate(async () => {
      const { regionOnStage, insidePolygon } = await import("./ui/js/views/journey/timeline.js");
      const stage = document.querySelector(".journey-frame");
      const s = getComputedStyle(stage);
      const v = (k) => parseFloat(s.getPropertyValue(k));
      const polygon = regionOnStage({ x: v("--brain-x"), y: v("--brain-y"), w: v("--brain-w"), h: v("--brain-h") });
      const origin = stage.getBoundingClientRect();
      const out = [];
      for (const li of document.querySelectorAll(".home-lessons :is(.brain-item, .brain-decor-item).is-shown")) {
        const r = li.firstChild.getBoundingClientRect();
        const box = { x: r.left - origin.left, y: r.top - origin.top, w: r.width, h: r.height };
        const corners = [[box.x, box.y], [box.x + box.w, box.y], [box.x, box.y + box.h], [box.x + box.w, box.y + box.h], [box.x + box.w / 2, box.y], [box.x + box.w / 2, box.y + box.h]];
        out.push({ name: li.textContent.trim(), inside: corners.every(([x, y]) => insidePolygon(x, y, polygon)), decor: li.classList.contains("brain-decor-item") });
      }
      return out;
    });

  for (const [width, height] of [[1440, 900], [1845, 877], [1024, 700]]) {
    test(`at ${width}×${height} every bubble stays wholly inside the marked region through several cycles and pointer positions`, async ({ page }) => {
      test.setTimeout(45000);
      await page.setViewportSize({ width, height });
      await settledHome(page);
      await page.locator('[data-journey-go="lessons"]').click();
      await held(page, "lessons");
      await page.waitForTimeout(500);
      const brain = await page.locator(".journey-frame").evaluate((el) => {
        const s = getComputedStyle(el);
        const v = (k) => parseFloat(s.getPropertyValue(k));
        return { x: v("--brain-x"), y: v("--brain-y"), w: v("--brain-w"), h: v("--brain-h") };
      });
      const points = [[0, 0], [-0.8, -0.6], [0.9, -0.8], [0.6, 0.4], [-1.4, 0.3], [0.2, -1.2]];
      let samples = 0;
      const names = new Set();
      for (let round = 0; round < 3; round++) {
        for (const [u, v] of points) {
          await page.mouse.move(brain.x + u * brain.w, brain.y + v * brain.h, { steps: 4 });
          await page.waitForTimeout(260);
          const boxes = await bubbleBoxes(page);
          for (const b of boxes) {
            expect(b.inside, `${b.name} inside the region`).toBe(true);
            names.add(b.name);
          }
          expect(boxes.filter((b) => !b.decor).length).toBeGreaterThanOrEqual(width < 1100 ? 4 : 6);
          samples++;
        }
      }
      expect(samples).toBe(18);
      // The cycling showed more than one set.
      expect(names.size).toBeGreaterThan(width < 1100 ? 6 : 9);
    });
  }

  test("the symbols are in bubbles like the languages', decoration only; the topics and languages stay real controls", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    // Two where there is room (a symbol without a place waits for a later
    // turn).
    // One or two: the real controls are placed first, so a symbol without
    // room waits for a later turn of the cycle.
    await expect.poll(() => page.locator(".brain-decor-item.is-shown").count(), { timeout: 15000 }).toBeGreaterThanOrEqual(1);
    // (Once their appearance, a short change of scale, is over.)
    await page.waitForTimeout(500);
    const looks = await page.locator(".brain-decor-item.is-shown .brain-symbol").evaluateAll((els) =>
      els.map((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        return { round: parseFloat(s.borderTopLeftRadius) >= r.width / 2 - 1, square: Math.abs(r.width - r.height) < 1, filled: s.backgroundColor !== "rgba(0, 0, 0, 0)", border: parseFloat(s.borderTopWidth) > 0, width: r.width };
      })
    );
    const language = await page.locator(".brain-item.is-shown .brain-lang").first().boundingBox();
    for (const l of looks) {
      expect(l).toMatchObject({ round: true, square: true, filled: true, border: true });
      expect(Math.abs(l.width - language.width)).toBeLessThan(4);
    }
    // Hidden from assistive technology, no role, no focus, no pointer.
    await expect(page.locator(".brain-decor")).toHaveAttribute("aria-hidden", "true");
    expect(await page.locator(".brain-decor-item").evaluateAll((els) => els.every((el) => !el.querySelector("a, button, [tabindex]") && !el.getAttribute("role")))).toBe(true);
    expect(await page.locator(".brain-decor").evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
    // Hovered, a bubble holds still and stays; it still works. (Pinned by
    // its text: the cycle may show an earlier topic meanwhile.)
    const first = scene(page, "lessons").locator(".brain-item.is-shown .brain-topic").first();
    const name = (await first.textContent()).trim();
    const topic = scene(page, "lessons").locator(".brain-topic").filter({ hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`) });
    await topic.hover({ force: true });
    // (Once its appearance, a short change of scale, is over.)
    await page.waitForTimeout(500);
    const at = await topic.boundingBox();
    await page.waitForTimeout(3600);
    await expect(topic).toBeVisible();
    const later = await topic.boundingBox();
    for (const k of ["x", "y", "width", "height"]) expect(Math.abs(later[k] - at[k])).toBeLessThan(0.6);
  });

  test("the header opens Kid's palette preview or Pro's eye details, keeping the code", async ({ page }) => {
    const errors = trackErrors(page);
    await settledHome(page);
    const trigger = page.locator("#navModesBtn");
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(trigger.locator("svg.chevron")).toHaveCount(1);
    await trigger.click();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#navModesMenu").getByRole("link")).toHaveText([/^Normal/, /^Kid/, /^Pro/]);
    await page.locator("#navModesMenu").getByRole("link", { name: /^Kid/ }).click();
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#navModesMenu")).toBeHidden();
    // K1 changes only the header's Kid entry: the real workspace with its
    // palette, explicitly labelled preview, not the retired board game.
    await expect(page.locator("#workspace")).toBeVisible();
    await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
    await expect(page.locator("#kiddyPaletteLabel")).toBeVisible();
    // From the workspace, with code in it.
    await page.locator('.nav-btn[data-nav-view="workspace"]').click();
    await page.locator("#codeInput").fill("x = 41");
    await chooseMode(page, "Pro");
    await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
    await expect(home(page)).toBeVisible();
    await held(page, "modes");
    await expect(page.locator("#modePupil")).toHaveAttribute("data-mode", "pro");
    // One journey: the stage has one canvas, and its frames come once.
    await expect(page.locator(".journey-canvas")).toHaveCount(1);
    await page.locator('.nav-btn[data-nav-view="workspace"]').click();
    await expect(page.locator("#codeInput")).toHaveValue("x = 41");
    expect(errors).toEqual([]);
  });

  test("the header's Languages list opens the workspace through the safe path: code is never replaced; nothing loads on opening it", async ({ page }) => {
    await settledHome(page);
    await page.waitForLoadState("networkidle");
    // Opening the list requests nothing at all (no runtime, no logo file).
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    const trigger = page.locator("#navLanguagesBtn");
    await trigger.click();
    const items = page.locator("#navLanguagesMenu").getByRole("button");
    // Logo and name only (WORKSPACE palette checkpoint).
    expect((await items.allInnerTexts()).map((t) => t.replace("(current document)", "").trim())).toEqual(["Python", "JavaScript", "C#", "C++"]);
    await expect(page.locator("#navLanguagesMenu .nav-dropdown-logo svg")).toHaveCount(4);
    await page.waitForTimeout(300);
    expect(requests).toEqual([]);
    // From Home with an empty document: it takes the language.
    await items.filter({ hasText: "Python" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator(".doc-tab")).toHaveCount(1);
    // With code: kept, and a new document opens in the chosen language.
    await page.locator("#codeInput").fill('print("kept")');
    await page.locator("#navLanguagesBtn").click();
    await page.locator("#navLanguagesMenu").getByRole("button", { name: /JavaScript/ }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("JavaScript");
    await expect(page.locator(".doc-tab")).toHaveCount(2);
    await expect(page.locator("#codeInput")).toHaveValue("");
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue('print("kept")');
    await expect(page.locator("#navLanguagesMenu")).toBeHidden();
  });

  test("keyboard, Escape, outside clicks and one list at a time; closed lists can't be reached", async ({ page }) => {
    await settledHome(page);
    const modes = page.locator("#navModesBtn");
    const languages = page.locator("#navLanguagesBtn");
    // Closed: Tab goes from one button to the next, not into a list
    // (Languages, then Help; Modes is in the utility group since 3
    // November 2026, before Settings).
    await languages.focus();
    await page.keyboard.press("Tab");
    await expect(page.locator('.primary-nav [data-nav-view="help"]')).toBeFocused();
    await modes.focus();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Settings", exact: true })).toBeFocused();
    await languages.focus();
    // Down Arrow opens at the first item; the arrows move; Escape closes
    // and returns to the button.
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#navLanguagesMenu").getByRole("button").first()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator("#navLanguagesMenu").getByRole("button").nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.locator("#navLanguagesMenu").getByRole("button").last()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("#navLanguagesMenu")).toBeHidden();
    await expect(languages).toBeFocused();
    await expect(languages).toHaveAttribute("aria-expanded", "false");
    // Enter opens; Tab moves through the list like links.
    await modes.focus();
    await page.keyboard.press("Enter");
    await expect(page.locator("#navModesMenu")).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.locator("#navModesMenu").getByRole("link").first()).toBeFocused();
    // Opening the other closes this one.
    await languages.click();
    await expect(page.locator("#navModesMenu")).toBeHidden();
    await expect(page.locator("#navLanguagesMenu")).toBeVisible();
    await expect(page.locator(".nav-dropdown:not([hidden])")).toHaveCount(1);
    // A click outside closes it, and doesn't move the journey.
    await page.mouse.click(300, 600);
    await expect(page.locator("#navLanguagesMenu")).toBeHidden();
    await held(page, "hero");
    // Above the stage, inside the window.
    await modes.click();
    const box = await page.locator("#navModesMenu").boundingBox();
    const top = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest(".nav-dropdown")?.id, { x: box.x + box.width / 2, y: box.y + box.height - 8 });
    expect(top).toBe("navModesMenu");
    expect(box.x + box.width).toBeLessThanOrEqual(1400);
  });

  test("scrolling over an open list, or while one is open, never moves the background", async ({ page }) => {
    await settledHome(page);
    await page.locator("#navModesBtn").click();
    const box = await page.locator("#navModesMenu").boundingBox();
    await page.mouse.move(box.x + 40, box.y + 30);
    await page.mouse.wheel(0, 120);
    await page.waitForTimeout(500);
    await expect(journey(page)).toHaveAttribute("data-held", "hero");
    expect(await frame(page)).toBe(FRAME.hero);
    await expect(page.locator("#navModesMenu")).toBeVisible();
    // Outside it: the list closes; that scroll is spent, not passed on.
    await page.mouse.move(700, 600);
    await page.mouse.wheel(0, 120);
    await expect(page.locator("#navModesMenu")).toBeHidden();
    await page.waitForTimeout(500);
    await expect(journey(page)).toHaveAttribute("data-held", "hero");
    expect(await scrollY(page)).toBe(0);
    // Keys in an open list stay in it.
    await page.locator("#navLanguagesBtn").click();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("PageDown");
    await page.waitForTimeout(400);
    await expect(journey(page)).toHaveAttribute("data-held", "hero");
    await page.keyboard.press("Escape");
    // Afterwards a new scroll moves on as ever.
    await page.waitForTimeout(300);
    await notch(page, 100);
    await held(page, "modes");
  });
});

test.describe("header menus on touch and narrow windows", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true });

  test("the navigation wraps without overflowing; the lists open across the header and work by touch", async ({ page }) => {
    await openHome(page, { landed: true });
    const nav = page.locator('nav[aria-label="Main"]');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    // (Modes is in the utility group, beside Settings, since 3 November 2026.)
    for (const button of [...["Workspace", "Lessons", "Languages", "Help"].map((name) => nav.getByRole("button", { name, exact: true })), page.locator("#navModesBtn")]) {
      const b = await button.boundingBox();
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(390);
      expect(b.height).toBeGreaterThanOrEqual(43);
    }
    await nav.getByRole("button", { name: "Languages", exact: true }).tap();
    const list = page.locator("#navLanguagesMenu");
    await expect(list).toBeVisible();
    const box = await list.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
    // Tapping outside closes it.
    await page.touchscreen.tap(200, 700);
    await expect(list).toBeHidden();
    await page.locator("#navModesBtn").tap();
    const modes = await page.locator("#navModesMenu").boundingBox();
    expect(modes.x).toBeGreaterThanOrEqual(0);
    expect(modes.x + modes.width).toBeLessThanOrEqual(390);
    await page.locator("#navModesMenu").getByRole("link", { name: /^Normal/ }).tap();
    await expect(page.locator("#modePupil")).toHaveAttribute("data-mode", "normal");
    await expect(page.locator("#homeModesTitle")).toBeInViewport();
    await nav.getByRole("button", { name: "Languages", exact: true }).tap();
    await page.locator("#navLanguagesMenu").getByRole("button", { name: /C#/ }).tap();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C#");
  });
});

test.describe("still pages and fallbacks", () => {
  test("Settings > Motion (reduce) gives the still page: every stop's content, nothing inert, all lessons and languages", async ({ page }) => {
    await openHome(page, { prefs: { motion: "reduce" } });
    await expect.poll(() => homeMode(page)).toBe("still");
    await expect(page.locator(".journey-canvas")).toBeHidden();
    await expect(page.locator(".journey-rail")).toBeHidden();
    expect(await home(page).locator(".home-step:visible").count()).toBe(3);
    await expect(home(page).locator(".step-controls")).toBeHidden();
    expect(await page.locator("[inert]").count()).toBe(0);
    for (const img of await home(page).locator(".scene-still").all()) expect(await img.getAttribute("alt")).toBe("");
    await expect(home(page).locator(".brain-topic:visible")).toHaveCount(8);
    await expect(home(page).locator(".brain-lang:visible")).toHaveCount(4);
    // The ideas, connectors and symbols belong to the stage.
    await expect(home(page).locator(".brain-links")).toBeHidden();
    await expect(home(page).locator(".brain-symbol:visible")).toHaveCount(0);
    // The circles stand still; a choice shows its description at once.
    const kid = home(page).locator('.mode-circle[data-mode="kiddy"]');
    const where = () => kid.evaluate((el) => [el.offsetLeft, el.offsetTop, getComputedStyle(el).transform]);
    const before = await where();
    await kid.click();
    await expect(page.locator("#modePupil")).toBeVisible();
    await expect(page.locator("#modePupil")).toContainText("Kid");
    await page.waitForTimeout(500);
    expect(await where()).toEqual(before);
    expect(before[2]).toBe("none");
  });

  test("reduced motion: the still page with each scene's picture; everything reachable; Modes still works", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page, { prefs: { motion: "reduce" } });
    await expect.poll(() => homeMode(page)).toBe("still");
    for (const src of ["022", "095", "150", "239"]) {
      const img = home(page).locator(`.scene-still[src$="${src}.webp"]`);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBe(1280);
    }
    await page.evaluate(() => scrollTo(0, 0));
    await chooseMode(page, "Normal");
    await expect(page.locator('.mode-circle[data-mode="normal"]')).toBeFocused();
    await expect(page.locator("#homeModesTitle")).toBeInViewport();
    await expect(page.locator("#modePupil")).toContainText("Normal");
    // Changing the setting on Home applies at once.
    await page.evaluate(() => (document.documentElement.dataset.motion = "allow"));
    await expect.poll(() => homeMode(page)).toBe("journey");
    expect(errors).toEqual([]);
  });

  test("footage that fails to load: the still page, with no broken pictures; content and navigation work", async ({ page }) => {
    await page.route("**/assets/home/journey/*.webp", (route) => route.abort());
    await openHome(page);
    await expect.poll(() => homeMode(page), { timeout: 5000 }).toBe("still");
    await expect(journey(page)).toHaveAttribute("data-failed", "media");
    // Pictures load lazily as they come near: scroll through the page.
    for (let y = 0; y < 7000; y += 400) {
      await page.evaluate((top) => scrollTo(0, top), y);
      await page.waitForTimeout(60);
    }
    await expect(home(page).locator(".scene-still:visible")).toHaveCount(0);
    await page.evaluate(() => scrollTo(0, 0));
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
  });

  test("slow footage: the text works at once; a scroll before anything loads still moves on, and the stop arrives", async ({ page }) => {
    await page.route("**/assets/home/journey/*.webp", async (route) => {
      await new Promise((r) => setTimeout(r, 1500));
      await route.continue();
    });
    await openHome(page);
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeVisible();
    await notch(page, 100);
    await expect(journey(page)).toHaveAttribute("data-place", "modes");
    await held(page, "modes", 20000);
  });

  for (const [label, setup] of [
    ["a narrow window", async (page) => page.setViewportSize({ width: 900, height: 800 })],
    ["enlarged text", async (page) => page.addInitScript(() => addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "32px")))],
    ["a short window", async (page) => page.setViewportSize({ width: 1400, height: 600 })],
  ]) {
    test(`${label}: ordinary stacked sections with still pictures, no horizontal scrolling`, async ({ page }) => {
      await setup(page);
      await openHome(page);
      await expect.poll(() => homeMode(page)).toBe("still");
      await expect(page.locator(".journey-canvas")).toBeHidden();
      await expect(home(page).locator(".scene-still").first()).toBeVisible();
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }

  test("resizing between the journey and the still page keeps the stop being read", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.setViewportSize({ width: 800, height: 900 });
    await expect.poll(() => homeMode(page)).toBe("still");
    await expect(page.locator("#homeLessonsTitle")).toBeInViewport();
    await page.setViewportSize({ width: 1400, height: 900 });
    await expect.poll(() => homeMode(page)).toBe("journey");
    await held(page, "lessons");
    expect(await scrollY(page)).toBe(0);
  });
});

test.describe("loading and lifecycle", () => {
  test("loads the opening frames first, then the stops', then the rest; never an execution runtime; the footage's own 240 frames", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url()).pathname));
    await openHome(page);
    await held(page, "hero");
    const framesAsked = () => requests.filter((p) => p.includes("/assets/home/journey/")).map((p) => Number(p.match(/(\d{3})\.webp$/)[1]));
    await expect.poll(() => new Set(framesAsked()).size, { timeout: 15000 }).toBe(240);
    const order = framesAsked();
    // Frames 1–23 (the fall and the hero), then the other held frames.
    expect(order.slice(0, 23).sort((a, b) => a - b)).toEqual(Array.from({ length: 23 }, (_, i) => i));
    expect(order.slice(23, 28).sort((a, b) => a - b)).toEqual([95, 140, 150, 160, 239]);
    // Each frame once.
    expect(order.length).toBe(240);
    expect(requests.filter((p) => p.includes("/ui/vendor/"))).toEqual([]);
    expect(requests.filter((p) => /companion/.test(p))).toEqual([]);
  });

  test("leaving Home stops the journey; returning starts one again, with no second one", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url()).pathname));
    await settledHome(page);
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    const count = requests.length;
    const drawn = (await frames(page)).length;
    await page.mouse.wheel(0, 400);
    await page.waitForTimeout(800);
    // Nothing loads or draws for Home while it isn't shown.
    expect(requests.slice(count).filter((p) => p.includes("/assets/home/journey/"))).toEqual([]);
    expect((await frames(page)).length).toBe(drawn);
    await page.locator(".brand").click();
    await held(page, "hero");
    await expect(page.locator(".journey-canvas")).toHaveCount(1);
    // One controller: a gesture draws each frame once and moves one stop.
    await clearFrames(page);
    await notch(page, 100);
    await held(page, "modes");
    const seen = await frames(page);
    expect(new Set(seen).size).toBe(seen.length);
  });

  test("Back and Forward return to Home's stop; the logo is a new visit to its top", async ({ page }) => {
    await settledHome(page);
    await goDown(page, "modes");
    await goDown(page, "write");
    await scene(page, "how").locator(".step-next").click();
    await held(page, "understand");
    await page.waitForTimeout(400);
    await page.locator(".topbar").getByRole("button", { name: "Lessons", exact: true }).click();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    await clearFrames(page);
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await held(page, "understand");
    // Straight there: no arrival, no transition.
    expect(await frames(page)).toEqual([FRAME.understand]);
    expect(await scrollY(page)).toBe(0);
    await page.goForward();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    await page.locator(".brand").click();
    await held(page, "hero");
    await expect.poll(() => scrollY(page)).toBe(0);
  });

  test("Back to Home left at the footer returns there", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const y = await scrollY(page);
    await page.waitForTimeout(400);
    await home(page).locator(".home-footer").getByRole("link", { name: "Privacy" }).evaluate((el) => el.click());
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await expect.poll(() => scrollY(page)).toBe(y);
    await expect(journey(page)).toHaveAttribute("data-place", "lessons");
  });

  test("a hidden tab stops drawing; a transition under way finishes on its stop", async ({ page }) => {
    await settledHome(page);
    const setHidden = (hidden) =>
      page.evaluate((h) => {
        Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    await notch(page, 100);
    await expect(journey(page)).toHaveAttribute("data-moving", "true");
    await setHidden(true);
    const drawn = (await frames(page)).length;
    await page.waitForTimeout(600);
    expect((await frames(page)).length).toBe(drawn);
    await setHidden(false);
    await held(page, "modes");
  });

  test("under /ISeeCode-VI/ the frames load from the subpath", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url()).pathname));
    await openHome(page, { path: "/ISeeCode-VI/" });
    await held(page, "hero");
    const asked = requests.filter((p) => p.includes("/assets/home/journey/"));
    expect(asked.length).toBeGreaterThan(20);
    expect(asked.every((p) => p.startsWith("/ISeeCode-VI/assets/home/journey/"))).toBe(true);
  });
});

test.describe("themes", () => {
  async function pixel(page, x, y) {
    return page.locator(".journey-canvas").evaluate((c, [x, y]) => {
      const r = c.width / c.clientWidth;
      return [...c.getContext("2d").getImageData(Math.round(x * r), Math.round(y * r), 1, 1).data];
    }, [x, y]);
  }

  test("light: the page colour is the footage's; the footage fills the window under the header", async ({ page }) => {
    await settledHome(page, { prefs: { motion: "allow", theme: "light" } });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(231, 225, 215)");
    const stage = await page.locator(".journey-frame").boundingBox();
    expect(stage).toEqual({ x: 0, y: 0, width: 1400, height: 900 });
    const [r, g, b] = await pixel(page, 40, 450);
    // Warm off-white, close to the page colour.
    expect(Math.abs(r - 231) + Math.abs(g - 225) + Math.abs(b - 215)).toBeLessThan(40);
    expect(await page.locator(".topbar").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  });

  test("dark: the footage is a framed light stage in the dark page, its controls in the light palette; nothing inverted", async ({ page }) => {
    await settledHome(page, { prefs: { motion: "allow", theme: "dark" } });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(29, 31, 34)");
    const stage = await page.locator(".journey-frame").boundingBox();
    const header = await page.locator(".topbar").boundingBox();
    expect(stage.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
    expect(stage.x).toBeGreaterThan(0);
    const [r, g, b] = await pixel(page, 40, 450);
    expect(Math.min(r, g, b)).toBeGreaterThan(170);
    // Text on the stage is dark (the light palette); the page's is light.
    expect(await page.locator("#homeTitle").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(31, 42, 55)");
    expect(await page.locator("#homeFooterProduct").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(242, 237, 228)");
    for (const el of ["html", "body", ".journey-canvas", ".journey-frame"]) expect(await page.locator(el).first().evaluate((e) => getComputedStyle(e).filter)).toBe("none");
    // The theme changes on Home at once.
    await page.evaluate(() => (document.documentElement.dataset.theme = "light"));
    await expect.poll(async () => (await page.locator(".journey-frame").boundingBox()).x).toBe(0);
  });
});

test.describe("prototype", () => {
  // The playback prototype the frame sequence was chosen with
  // (docs/product/HOME-SCROLL-JOURNEY.md, section 3): both ways scrub.
  for (const mode of ["frames", "video"]) {
    test(`the playback prototype scrubs with ${mode}`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.goto(`/prototypes/scroll-journey/?mode=${mode}`);
      await expect(page.locator("#mode")).toHaveText(mode);
      await expect(page.locator("#frame")).toHaveText("0", { timeout: 10000 });
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
      await expect(page.locator("#frame")).toHaveText("239", { timeout: 10000 });
      await page.evaluate(() => scrollTo(0, 0));
      await expect(page.locator("#frame")).toHaveText("0", { timeout: 10000 });
      expect(errors).toEqual([]);
    });
  }
});

