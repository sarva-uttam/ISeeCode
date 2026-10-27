// HOME-SCROLL-JOURNEY (revised): Home's footage moving between stops
// (ui/js/views/journey/). Its configuration without a browser is in
// Tests/unit/journey-timeline.test.mjs; Home's content and routing are in
// home.spec.mjs.
import { test, expect } from "@playwright/test";

const home = (page) => page.locator('[data-view="home"]');
const journey = (page) => page.locator("[data-journey]");
const FRAME = { hero: 20, modes: 96, write: 130, understand: 146, run: 160, lessons: 239 };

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
async function openHome(page, { prefs = { motion: "allow" }, path = "/", still = false, landed = false } = {}) {
  await page.addInitScript(
    ({ entries, still, landed }) => {
      if (window.top !== window) return;
      if (!sessionStorage.getItem("__seeded")) {
        localStorage.clear();
        for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
        if (still) sessionStorage.setItem("iseecode.home.still", "1");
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
    { entries: { "iseecode.prefs.v1": JSON.stringify(prefs) }, still, landed }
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
    // The fall: from the first frames, forwards only, ending on 20.
    expect(seen[0]).toBeLessThanOrEqual(2);
    expect(seen.at(-1)).toBe(FRAME.hero);
    expect(monotonic(seen, 1)).toBe(true);
    expect(seen.length).toBeGreaterThan(8);
    // At about the footage's own speed (20 frames at 24 fps: 0.83 s).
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
    const previous = panel.getByRole("button", { name: "Previous step" });
    const next = panel.locator(".step-next");
    await expect(previous).toHaveAttribute("aria-disabled", "true");
    await expect(panel.locator('[data-step="write"]')).toBeVisible();
    await expect(panel.locator('[data-step="understand"]')).toBeHidden();
    await expect(next).toHaveAccessibleName("Next step");
    // Previous at Write does nothing (it stays focusable, so focus isn't
    // lost when it becomes unavailable).
    await previous.dispatchEvent("click");
    await page.waitForTimeout(300);
    await expect(journey(page)).toHaveAttribute("data-held", "write");
    await next.click();
    await held(page, "understand");
    await expect(page.locator("#stepCount")).toHaveText("Step 2 of 3");
    await expect(panel.locator('[data-step="understand"] h3')).toHaveText("2Understand");
    await expect(previous).toHaveAttribute("aria-disabled", "false");
    await next.click();
    await held(page, "run");
    await expect(page.locator("#stepCount")).toHaveText("Step 3 of 3");
    await expect(next).toHaveAccessibleName("Continue to Lessons");
    await expect(next).toBeFocused();
    await previous.click();
    await held(page, "understand");
    await next.click();
    await held(page, "run");
    await clearFrames(page);
    await next.click();
    await held(page, "lessons");
    expect(monotonic(await frames(page), 1)).toBe(true);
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

  test("the step text fades while the strands move, and the page says how to go on", async ({ page }) => {
    await settledHome(page);
    await goDown(page, "modes");
    await goDown(page, "write");
    await expect(scene(page, "how").getByText("Use the arrows to explore them, or scroll on to Lessons.")).toBeVisible();
    await expect(page.locator(".journey-cue")).toContainText("Scroll to continue to Lessons");
    await scene(page, "how").locator(".step-next").click();
    await expect(journey(page)).toHaveAttribute("data-moving", "true");
    expect(Number(await page.locator('[data-step="understand"]').evaluate((el) => getComputedStyle(el).opacity))).toBeLessThan(1);
    await held(page, "understand");
    await expect.poll(() => page.locator('[data-step="understand"]').evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
  });
});

test.describe("the page after the journey", () => {
  test("from Lessons a scroll goes on to Languages and the footer; back at the top a new gesture returns to Run", async ({ page }) => {
    await settledHome(page);
    await goDown(page, "modes");
    await goDown(page, "write");
    await goDown(page, "lessons");
    await notch(page, 300);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(100);
    await page.mouse.wheel(0, 5000);
    await expect(home(page).locator(".home-footer")).toBeInViewport();
    await expect(home(page).locator(".home-footer").getByRole("link", { name: "Privacy" })).toBeVisible();
    // Back up to the top: the stage shows Lessons; that gesture doesn't
    // also move the journey.
    await page.mouse.wheel(0, -8000);
    await expect.poll(() => scrollY(page)).toBe(0);
    await page.waitForTimeout(400);
    await expect(journey(page)).toHaveAttribute("data-held", "lessons");
    await notch(page, -100);
    await held(page, "run");
  });

  test("the cue does what a scroll would; at Lessons it goes to Languages", async ({ page }) => {
    await settledHome(page);
    const cue = page.locator(".journey-cue");
    await expect(cue).toContainText("Scroll to explore");
    await cue.click();
    await held(page, "modes");
    await expect(cue).toContainText("Scroll for how it works");
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await cue.click();
    await expect(home(page).locator("#homeLanguagesTitle")).toBeInViewport();
  });
});

test.describe("keyboard, touch and links", () => {
  test("keys: Page Down, the arrows and Space move between stops; Left and Right between steps; the mode choices keep their keys", async ({ page }) => {
    await settledHome(page);
    await page.keyboard.press("PageDown");
    await held(page, "modes");
    await scene(page, "modes").locator('.mode-option[aria-checked="true"]').focus();
    await page.keyboard.press("ArrowDown");
    await expect(scene(page, "modes").locator('.mode-option[data-mode="kiddy"]')).toBeFocused();
    await page.waitForTimeout(300);
    await expect(journey(page)).toHaveAttribute("data-held", "modes");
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
    for (const name of ["Start coding", "Browse lessons", "Skip animation", "Introduction", "Modes", "How it works", "Lessons", "Scroll to explore"]) expect(texts.some((t) => t.startsWith(name)), name).toBe(true);
    // The other stops' controls are not reached; the page after is.
    expect(texts.some((t) => t.startsWith("NormalAvailable") || t.startsWith("Next step"))).toBe(false);
    expect(texts.some((t) => t.startsWith("Python"))).toBe(true);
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
    test(`at ${width}×${height} the choices sit around the centred eye, readable and clear of each other`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await settledHome(page);
      await page.locator('[data-journey-go="modes"]').click();
      await held(page, "modes");
      await page.waitForTimeout(450);
      const box = (sel) => page.locator(sel).boundingBox();
      const eye = await page.locator(".journey-frame").evaluate((el) => {
        const s = getComputedStyle(el);
        const r = el.getBoundingClientRect();
        const v = (k) => parseFloat(s.getPropertyValue(k));
        return { x: r.left + v("--eye-x"), y: r.top + v("--eye-y"), w: v("--eye-w"), h: v("--eye-h"), pupil: v("--eye-pupil"), stage: r.toJSON() };
      });
      // The eye is in the middle of the stage.
      expect(Math.abs(eye.x - (eye.stage.left + eye.stage.width / 2))).toBeLessThan(eye.stage.width * 0.02);
      const normal = await box('.mode-option[data-mode="normal"]');
      const kiddy = await box('.mode-option[data-mode="kiddy"]');
      const pro = await box('.mode-option[data-mode="pro"]');
      const details = await box("#modeCentre");
      const description = await box("#modeDetails");
      // Normal above the eye, Kiddy and Pro at its corners, Details in the
      // pupil, the description under it.
      expect(normal.y + normal.height).toBeLessThanOrEqual(eye.y - eye.h + 2);
      expect(Math.abs(normal.x + normal.width / 2 - eye.x)).toBeLessThan(3);
      expect(kiddy.x + kiddy.width).toBeLessThanOrEqual(eye.x - eye.w + 1);
      expect(pro.x).toBeGreaterThanOrEqual(eye.x + eye.w - 1);
      expect(Math.abs(kiddy.y + kiddy.height / 2 - eye.y)).toBeLessThan(3);
      expect(Math.hypot(details.x + details.width / 2 - eye.x, details.y + details.height / 2 - eye.y)).toBeLessThan(3);
      expect(details.width / 2).toBeLessThan(eye.pupil * 1.6);
      expect(description.y).toBeGreaterThanOrEqual(eye.y + eye.h);
      // All inside the stage and clear of the heading.
      const heading = await box(".modes-text");
      for (const b of [normal, kiddy, pro, description]) {
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(width);
        expect(b.y + b.height).toBeLessThanOrEqual(height);
        const apart = b.x >= heading.x + heading.width || b.y >= heading.y + heading.height || b.x + b.width <= heading.x || b.y + b.height <= heading.y;
        expect(apart).toBe(true);
      }
      // Big enough to use.
      for (const b of [normal, kiddy, pro, details]) expect(b.height).toBeGreaterThanOrEqual(24);
    });
  }

  test("choosing a mode shows its status and details; planned modes stay planned; Details goes to the description", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="modes"]').click();
    await held(page, "modes");
    const modes = scene(page, "modes");
    await expect(modes.locator('[aria-checked="true"]')).toHaveAttribute("data-mode", "normal");
    await expect(page.locator("#modeDetails")).toContainText("Available");
    await expect(page.locator("#modeDetails").getByRole("link", { name: "Open workspace" })).toBeVisible();
    await modes.locator('.mode-option[data-mode="kiddy"]').click();
    await expect(page.locator("#modeDetails")).toContainText("In development");
    await expect(page.locator("#modeDetails")).toContainText("Planned voice support.");
    await expect(page.locator("#modeDetails").getByRole("link")).toHaveCount(0);
    await modes.locator('.mode-option[data-mode="pro"]').click();
    await expect(page.locator("#modeDetails")).toContainText("Concept");
    await page.locator("#modeCentre").click();
    await expect(page.locator("#modeDetails")).toBeFocused();
    // Nothing selected itself in the meantime.
    await page.waitForTimeout(1200);
    await expect(modes.locator('[aria-checked="true"]')).toHaveAttribute("data-mode", "pro");
  });
});

test.describe("lessons at the brain", () => {
  test("real lesson topics around the brain, clear of each other and of the text; each opens a short explanation", async ({ page }) => {
    await settledHome(page);
    await page.locator('[data-journey-go="lessons"]').click();
    await held(page, "lessons");
    await page.waitForTimeout(450);
    const chips = scene(page, "lessons").locator(".lesson-chip");
    await expect(chips).toHaveText(["Code structure", "Variables", "Conditions", "Loops", "Functions"]);
    const boxes = await chips.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    const text = await page.locator(".lessons-text h2, .lessons-text .home-intro, #lessonPreview, .home-lesson-more").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i], boxes[j]), `${i} and ${j}`).toBe(false);
      for (const t of text) expect(overlap(boxes[i], t), `chip ${i} and the text`).toBe(false);
    }
    // Lines join them to the brain.
    await expect(page.locator(".lesson-lines line")).toHaveCount(5);
    // Variables first, with the lesson figure and its sentence.
    await expect(chips.nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#lessonPreview .lesson-figure, #lessonPreview figure").first()).toBeVisible();
    await expect(page.locator("#lessonPreview")).toContainText("age is a name. This line makes it refer to the number 5.");
    await chips.nth(4).click();
    await expect(chips.nth(4)).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("#lessonPreviewTitle")).toHaveText("Functions");
    await expect(page.locator("#lessonPreview pre")).toContainText("def add(a, b):");
    await scene(page, "lessons").getByRole("link", { name: "Browse lessons" }).click();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
  });
});

test.describe("still pages and fallbacks", () => {
  test("Skip animation gives the still page for this session; Play animation brings the journey back", async ({ page }) => {
    await settledHome(page);
    await goDown(page, "modes");
    // Available at every stop.
    await page.locator(".rail-skip").click();
    await expect.poll(() => homeMode(page)).toBe("still");
    await expect(page.locator(".journey-canvas")).toBeHidden();
    await expect(page.locator(".journey-rail")).toBeHidden();
    // Every stop's content is there, in an ordinary page, with all three
    // steps and nothing inert.
    expect(await home(page).locator(".home-step:visible").count()).toBe(3);
    await expect(home(page).locator(".step-controls")).toBeHidden();
    expect(await page.locator("[inert]").count()).toBe(0);
    for (const img of await home(page).locator(".scene-still").all()) expect(await img.getAttribute("alt")).toBe("");
    await expect(home(page).getByRole("button", { name: "Play animation" })).toBeFocused();
    await page.reload();
    await expect.poll(() => homeMode(page)).toBe("still");
    await page.evaluate(() => scrollTo(0, 0));
    await home(page).getByRole("button", { name: "Play animation" }).click();
    await expect.poll(() => homeMode(page)).toBe("journey");
    await expect(journey(page)).toHaveAttribute("data-frame", /\d+/);
  });

  test("reduced motion: the still page with each scene's picture; everything reachable; Modes still works", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page, { prefs: { motion: "reduce" } });
    await expect.poll(() => homeMode(page)).toBe("still");
    for (const src of ["020", "096", "146", "239"]) {
      const img = home(page).locator(`.scene-still[src$="${src}.webp"]`);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBe(1280);
    }
    // The choices are a plain list with the description; they work the same.
    const radios = home(page).locator(".mode-option");
    const boxes = await radios.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(boxes[1].y).toBeGreaterThan(boxes[0].y + boxes[0].height - 1);
    await home(page).locator(".lesson-chip").first().click();
    await expect(page.locator("#lessonPreviewTitle")).toHaveText("Code structure");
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
    await expect(home(page).getByRole("button", { name: "Skip animation" })).toBeHidden();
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
    expect(order.slice(0, 21).sort((a, b) => a - b)).toEqual(Array.from({ length: 21 }, (_, i) => i));
    expect(order.slice(21, 26).sort((a, b) => a - b)).toEqual([96, 130, 146, 160, 239]);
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
    expect(await page.locator("#homeLanguagesTitle").evaluate((el) => getComputedStyle(el).color)).toBe("rgb(242, 237, 228)");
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
