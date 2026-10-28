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
// than a pause between gestures when the machine is busy).
async function flick(page, sign = 1) {
  await page.evaluate(
    (sign) =>
      new Promise((resolve) => {
        const deltas = [4, 12, 30, 60, 55, 40, 30, 20, 12, 8, 5, 3, 2, 1, 1, 1, 1];
        const target = document.elementFromPoint(700, 450) || document.body;
        const next = () => {
          if (!deltas.length) return resolve();
          target.dispatchEvent(new WheelEvent("wheel", { deltaY: sign * deltas.shift(), deltaMode: 0, bubbles: true, cancelable: true, clientX: 700, clientY: 450 }));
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
    await settledHome(page);
    await flick(page);
    await held(page, "modes");
    await page.waitForTimeout(400);
    await expect(journey(page)).toHaveAttribute("data-place", "modes");
    await flick(page);
    await held(page, "write");
    await expect(journey(page)).toHaveAttribute("data-place", "write");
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
    // Leaving for Lessons: How it works fades at once (not the footage).
    await notch(page, 100);
    await expect.poll(() => scene(page, "how").evaluate((el) => Number(getComputedStyle(el).opacity))).toBeLessThan(0.5);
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

  test("the header's Modes link goes straight to the eye from anywhere, without playing every transition", async ({ page }) => {
    await settledHome(page);
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await clearFrames(page);
    await page.locator(".topbar").getByRole("button", { name: "Modes", exact: true }).click();
    await held(page, "modes");
    await expect(page.locator("#homeModesTitle")).toBeFocused();
    expect(await frames(page)).toEqual([FRAME.modes]);
    // From Lessons too.
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await clearFrames(page);
    await page.locator(".topbar").getByRole("button", { name: "Modes", exact: true }).click();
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
    test(`at ${width}×${height} three circles orbit the centred eye, upright, readable and clear of the heading`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await settledHome(page);
      await page.locator('[data-journey-go="modes"]').click();
      await held(page, "modes");
      await page.waitForTimeout(450);
      const eye = await eyeOf(page);
      // The eye is in the middle of the stage.
      expect(Math.abs(eye.x - (eye.stage.left + eye.stage.width / 2))).toBeLessThan(eye.stage.width * 0.02);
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
    await expect(scene(page, "lessons").locator(".brain-topic")).toHaveText(["Code structure", "Tokens and syntax", "Variables", "Assignment", "Conditions", "Loops", "Functions", "Program layout"]);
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
    await expect(scene(page, "lessons").locator(".brain-item.is-shown").filter({ hasText: name })).toHaveCount(1);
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
    expect(Math.max(...offsets)).toBeLessThanOrEqual(24.5);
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
    await expect(page.locator("#languagesBtn")).toContainText("JavaScript");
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
    await page.locator(".topbar").getByRole("button", { name: "Modes", exact: true }).click();
    await expect(page.locator("#homeModesTitle")).toBeFocused();
    await expect(page.locator("#homeModesTitle")).toBeInViewport();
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
