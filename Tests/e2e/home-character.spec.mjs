// HOME-CHARACTER: Home's interactive 3D character (homeCharacter.js), the
// "living code walkthrough": eyes that follow the pointer, a boop on a tap,
// spinning by wheel, trackpad and drag with a settle to the front, an idle
// float, keyboard control, reduced motion, a still picture without WebGL,
// and clean set-up and release as Home is shown and left. Read through the
// character's diagnostics (window.__iseecode.character), as the app's other
// runtime measurements are. Both browsers draw it with software WebGL here.
import { test, expect } from "@playwright/test";

const home = (page) => page.locator('[data-view="home"]');
const box = (page) => page.locator("#homeCharacter");
const state = (page) => page.evaluate(() => window.__iseecode.character.state());
const TURN = Math.PI * 2;

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function openHome(page, prefs = {}) {
  await page.addInitScript((p) => {
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify(p));
    sessionStorage.setItem("__seeded", "1");
  }, prefs);
  await page.goto("/");
  await expect(home(page)).toBeVisible();
  await expect(box(page)).toHaveAttribute("data-character", "live", { timeout: 20000 });
}

// A point on the character (its centre panel), in page coordinates.
const on = (page, part = "centre") => page.evaluate((p) => window.__iseecode.character.screenPoint(p), part);

// Waits until the character is still again (settled, nothing springing).
async function settled(page, label = "") {
  await expect
    .poll(async () => {
      const s = await state(page);
      return !s.settling && !s.dragging && s.angle % TURN === 0 && Math.abs(s.velocity) < 1e-3 && Math.abs(s.squash) < 0.005 && Math.abs(s.flutter) < 0.005;
    }, { timeout: 25000, message: `settled ${label}` })
    .toBe(true);
}

test.describe("HOME-CHARACTER", () => {
  // Software WebGL in the test browsers can draw few frames a second under
  // load; the character's time advances at most 50 ms a frame, so a settle
  // that takes about 5 s can take longer here.
  test.describe.configure({ timeout: 90000 });

  test("draws live on a transparent canvas, with a control, a hint and no console errors", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    const canvas = box(page).locator("canvas.home-character-canvas");
    await expect(canvas).toHaveCount(1);
    await expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(await canvas.evaluate((c) => (c.getContext("webgl2") || c.getContext("webgl")).getContextAttributes().alpha)).toBe(true);
    // The still picture gives way to the canvas in the same box.
    await expect(box(page).locator(".home-character-fallback")).toBeHidden();
    const control = page.getByRole("button", { name: "Boop the code character" });
    await expect(control).toBeVisible();
    await expect(control).toHaveAccessibleDescription("Enter to boop · Left and Right arrows to turn");
    // Desktop wording (a fine pointer that can hover).
    await expect(box(page).locator(".home-character-hint")).toHaveText(/Drag or scroll to spin · Click to boop/);
    const s = await state(page);
    expect(s.running).toBe(true);
    // Modest: a few dozen parts, pixel ratio capped at 2.
    expect(s.meshes).toBeLessThan(120);
    expect(s.pixelRatio).toBeLessThanOrEqual(2);
    // Home's own text and actions are still there and first.
    await expect(home(page).getByRole("heading", { level: 1 })).toHaveText("Make sense of the code you write.");
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("pupils follow the pointer to every edge of the window, stay inside the eyes and relax when it leaves", async ({ page }) => {
    await openHome(page);
    const { width, height } = page.viewportSize();
    const corners = [
      ["top left", 1, 1, -1, 1],
      ["top right", width - 2, 1, 1, 1],
      ["bottom left", 1, height - 2, -1, -1],
      ["bottom right", width - 2, height - 2, 1, -1],
    ];
    for (const [name, x, y, sx, sy] of corners) {
      await page.mouse.move(x, y);
      await expect
        .poll(async () => {
          const s = await state(page);
          return s.pupils.every((p) => Math.sign(p.x) === sx && Math.sign(p.y) === sy);
        }, { message: name })
        .toBe(true);
      const s = await state(page);
      for (const p of s.pupils) expect(Math.hypot(p.x, p.y), name).toBeLessThanOrEqual(s.pupilReach + 1e-6);
    }
    // A pointer just above the character: both look up.
    const centre = await on(page);
    await page.mouse.move(centre.x, 5);
    await expect.poll(async () => (await state(page)).pupils.every((p) => p.y > 0)).toBe(true);
    // A slight lean towards the pointer, never more than a tilt.
    const lean = (await state(page)).lean;
    expect(Math.abs(lean.x)).toBeLessThan(0.1);
    expect(Math.abs(lean.y)).toBeLessThan(0.15);
    // Leaving the window: a relaxed gaze, slightly down, centred.
    await page.evaluate(() => document.documentElement.dispatchEvent(new PointerEvent("pointerleave")));
    await expect.poll(async () => (await state(page)).pupils.every((p) => Math.abs(p.x) < 0.005 && p.y < 0)).toBe(true);
  });

  test("a tap boops: squash, blink, hinge flutter and feet, then it settles; repeated taps stay within limits", async ({ page }) => {
    await openHome(page);
    const centre = await on(page);
    await page.mouse.click(centre.x, centre.y);
    // Springing (sampled at once: the rebound lasts about half a second):
    // squash, flutter and the feet move within their limits...
    const samples = [];
    for (let i = 0; i < 10; i++) {
      samples.push(await state(page));
      await page.waitForTimeout(25);
    }
    expect(samples.at(-1).boops).toBe(1);
    expect(samples.some((s) => Math.abs(s.squash) > 0.02)).toBe(true);
    expect(samples.some((s) => Math.abs(s.flutter) > 0.02)).toBe(true);
    expect(samples.some((s) => Math.abs(s.kick) > 0.02)).toBe(true);
    expect(samples.some((s) => s.blink > 0)).toBe(true);
    // ...and settle back to the normal pose.
    await settled(page, "#1");
    // Ten quick taps: each counts, nothing grows past its limit.
    for (let i = 0; i < 10; i++) await page.mouse.click(centre.x, centre.y, { delay: 10 });
    await expect.poll(async () => (await state(page)).boops).toBe(11);
    for (let i = 0; i < 10; i++) {
      const s = await state(page);
      expect(Math.abs(s.squash)).toBeLessThanOrEqual(0.2);
      expect(Math.abs(s.flutter)).toBeLessThanOrEqual(0.3);
      await page.waitForTimeout(25);
    }
    await settled(page, "#2");
    const s = await state(page);
    expect(Math.abs(s.squash)).toBeLessThan(0.005);
  });

  test("a click on empty space beside the character is not a boop", async ({ page }) => {
    await openHome(page);
    const area = await box(page).boundingBox();
    // The box's top corners are empty (the character is framed with room).
    await page.mouse.click(area.x + 6, area.y + 6);
    await page.mouse.click(area.x + area.width - 6, area.y + 6);
    await page.waitForTimeout(200);
    expect((await state(page)).boops).toBe(0);
  });

  test("scrolling over it spins it, opposite directions opposite ways; it slows and settles on the front with no snap or sudden reversal", async ({ page }) => {
    await openHome(page);
    const centre = await on(page);
    await page.mouse.move(centre.x, centre.y);
    const scrollY = await page.evaluate(() => scrollY);
    await page.mouse.wheel(0, 100);
    await expect.poll(async () => (await state(page)).velocity).toBeGreaterThan(0.1);
    // The page didn't scroll: the wheel was used here.
    expect(await page.evaluate(() => scrollY)).toBe(scrollY);
    // It slows, then settles on the front: no snap (no jump between
    // frames, comparing poses, since whole turns are the same pose), and it
    // turns round, if at all, only once it is moving slowly.
    const samples = [];
    for (let i = 0; i < 120; i++) {
      const s = await state(page);
      samples.push(s);
      if (!s.settling && i > 5 && Math.abs(s.velocity) < 1e-3) break;
      await page.waitForTimeout(30);
    }
    const wrap = (d) => ((((d + Math.PI) % TURN) + TURN) % TURN) - Math.PI;
    for (let i = 1; i < samples.length; i++) {
      expect(Math.abs(wrap(samples[i].angle - samples[i - 1].angle)), `step ${i}`).toBeLessThan(0.6);
      const [a, b] = [samples[i - 1].velocity, samples[i].velocity];
      if (Math.sign(a) && Math.sign(b) && Math.sign(a) !== Math.sign(b)) expect(Math.abs(a), `turned round at ${a.toFixed(2)} rad/s`).toBeLessThan(0.7);
    }
    await settled(page, "#3");
    expect((await state(page)).angle % TURN).toBe(0);
    // A strong spin carries on to the next front ahead, slowing all the way.
    for (let i = 0; i < 4; i++) await page.mouse.wheel(0, 120);
    await expect.poll(async () => (await state(page)).settling, { timeout: 6000 }).toBe(true);
    const coast = [];
    for (let i = 0; i < 40; i++) {
      const s = await state(page);
      if (!s.settling) break;
      coast.push(s.velocity);
      await page.waitForTimeout(30);
    }
    for (let i = 1; i < coast.length; i++) expect(Math.abs(coast[i])).toBeLessThanOrEqual(Math.abs(coast[i - 1]) + 0.05);
    await settled(page, "#4");
    // The other way.
    await page.mouse.wheel(0, -100);
    await expect.poll(async () => (await state(page)).velocity).toBeLessThan(-0.1);
    await settled(page, "#5");
    // A trackpad's sideways swipe: its dominant (horizontal) axis decides.
    await page.mouse.wheel(90, -20);
    await expect.poll(async () => (await state(page)).velocity).toBeGreaterThan(0.1);
    await settled(page, "#6");
    await page.mouse.wheel(-90, 20);
    await expect.poll(async () => (await state(page)).velocity).toBeLessThan(-0.1);
    await settled(page, "#7");
  });

  test("Ctrl+wheel is left to the browser, and the wheel elsewhere scrolls the page", async ({ page }) => {
    await openHome(page);
    const control = page.locator(".home-character-control");
    const zoom = await control.evaluate((el) => {
      const event = new WheelEvent("wheel", { deltaY: 100, ctrlKey: true, cancelable: true, bubbles: true });
      el.dispatchEvent(event);
      return event.defaultPrevented;
    });
    expect(zoom).toBe(false);
    expect((await state(page)).velocity).toBe(0);
    // An extreme delta is clamped: no wild spin.
    await control.evaluate((el) => el.dispatchEvent(new WheelEvent("wheel", { deltaY: 100000, cancelable: true, bubbles: true })));
    expect(Math.abs((await state(page)).velocity)).toBeLessThan(5);
    // Lines and pages are converted too.
    await control.evaluate((el) => el.dispatchEvent(new WheelEvent("wheel", { deltaY: -3, deltaMode: 1, cancelable: true, bubbles: true })));
    // Over the headline, the page scrolls normally.
    const heading = await home(page).getByRole("heading", { level: 1 }).boundingBox();
    await page.mouse.move(heading.x + 20, heading.y + 10);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  });

  test("dragging sideways turns it directly, then it settles; a drag is never a boop", async ({ page }) => {
    await openHome(page);
    const centre = await on(page);
    await page.mouse.move(centre.x, centre.y);
    await page.mouse.down();
    for (let i = 1; i <= 10; i++) await page.mouse.move(centre.x + i * 18, centre.y + 2);
    const during = await state(page);
    expect(during.dragging).toBe(true);
    expect(during.angle).toBeGreaterThan(0.3);
    // Released outside the box (still in the window): a clean end.
    const area = await box(page).boundingBox();
    await page.mouse.move(Math.min(page.viewportSize().width - 4, area.x + area.width + 40), area.y + area.height + 120);
    await page.mouse.up();
    await settled(page, "#8");
    const after = await state(page);
    expect(after.boops).toBe(0);
    expect(after.angle % TURN).toBe(0);
    // Dragging the other way turns the other way.
    await page.mouse.move(centre.x, centre.y);
    await page.mouse.down();
    for (let i = 1; i <= 6; i++) await page.mouse.move(centre.x - i * 20, centre.y);
    expect((await state(page)).angle).toBeLessThan(0);
    await page.mouse.up();
    await settled(page, "#9");
    expect((await state(page)).boops).toBe(0);
  });

  test("touch: vertical gestures belong to the page; a cancelled drag ends cleanly", async ({ page }) => {
    await openHome(page);
    const control = page.locator(".home-character-control");
    // The browser keeps vertical panning (page scroll) for touch.
    expect(await control.evaluate((el) => getComputedStyle(el).touchAction)).toBe("pan-y");
    const centre = await on(page);
    // A mostly vertical touch movement: no turn and no boop.
    await control.evaluate((el, c) => {
      const fire = (type, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 7, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, bubbles: true }));
      fire("pointerdown", c.x, c.y);
      for (let i = 1; i < 8; i++) fire("pointermove", c.x + i, c.y + i * 12);
      fire("pointercancel", c.x + 8, c.y + 96);
    }, centre);
    let s = await state(page);
    expect(s.boops).toBe(0);
    expect(s.angle).toBe(0);
    // A sideways touch drag turns it; a cancel stops it with no throw.
    await control.evaluate((el, c) => {
      const fire = (type, x, y) => el.dispatchEvent(new PointerEvent(type, { pointerId: 8, pointerType: "touch", isPrimary: true, clientX: x, clientY: y, bubbles: true }));
      fire("pointerdown", c.x, c.y);
      for (let i = 1; i < 10; i++) fire("pointermove", c.x + i * 15, c.y);
      fire("pointercancel", c.x + 150, c.y);
    }, centre);
    s = await state(page);
    expect(s.angle).toBeGreaterThan(0.2);
    expect(s.velocity).toBe(0);
    expect(s.boops).toBe(0);
    await settled(page, "#10");
    // A touch tap boops.
    await control.evaluate((el, c) => {
      const fire = (type) => el.dispatchEvent(new PointerEvent(type, { pointerId: 9, pointerType: "touch", isPrimary: true, clientX: c.x, clientY: c.y, bubbles: true }));
      fire("pointerdown");
      fire("pointerup");
    }, centre);
    await expect.poll(async () => (await state(page)).boops).toBe(1);
  });

  test("keyboard: a labelled button with a visible focus ring; Enter and Space boop; arrows turn without scrolling", async ({ page }) => {
    await openHome(page);
    const control = page.getByRole("button", { name: "Boop the code character" });
    await control.focus();
    // Visible focus, and the keys shown while it has focus.
    expect(await control.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
    await expect(box(page).locator(".hint-keys")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await state(page)).boops).toBe(1);
    await page.keyboard.press(" ");
    await expect.poll(async () => (await state(page)).boops).toBe(2);
    const scrollY = await page.evaluate(() => scrollY);
    await page.keyboard.press("ArrowRight");
    await expect.poll(async () => (await state(page)).velocity).toBeGreaterThan(0.1);
    await settled(page, "#11");
    await page.keyboard.press("ArrowLeft");
    await expect.poll(async () => (await state(page)).velocity).toBeLessThan(-0.1);
    await settled(page, "#12");
    expect(await page.evaluate(() => scrollY)).toBe(scrollY);
    // Tab moves on as usual.
    await page.keyboard.press("Tab");
    await expect(control).not.toBeFocused();
  });

  test("reduced motion: no float or momentum, direct turns, the front restored at once, a restrained boop", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await openHome(page);
    const floats = [];
    for (let i = 0; i < 6; i++) {
      floats.push((await state(page)).floatY);
      await page.waitForTimeout(80);
    }
    expect(floats.every((y) => Math.abs(y) < 1e-6)).toBe(true);
    const centre = await on(page);
    await page.mouse.move(centre.x, centre.y);
    await page.mouse.wheel(0, 100);
    let s = await state(page);
    expect(s.velocity).toBe(0);
    expect(s.angle).toBeGreaterThan(0);
    // After a pause the front comes back at once (no animation between).
    await expect.poll(async () => (await state(page)).angle, { timeout: 4000 }).toBe(0);
    await page.mouse.click(centre.x, centre.y);
    await expect.poll(async () => (await state(page)).boops).toBe(1);
    for (let i = 0; i < 6; i++) {
      s = await state(page);
      expect(Math.abs(s.flutter)).toBe(0);
      await page.waitForTimeout(30);
    }
    // Arrows turn by a step, directly.
    await page.locator(".home-character-control").focus();
    await page.keyboard.press("ArrowRight");
    expect((await state(page)).angle).toBeCloseTo(Math.PI / 4, 5);
  });

  test("themes: readable graphite in both; resizing keeps the whole character in view at every turn", async ({ page }) => {
    // Every vertex is projected at many turns and sizes.
    test.slow();
    await openHome(page, { theme: "dark" });
    const dark = (await state(page)).graphite;
    await page.evaluate(() => window.__iseecode.preferences.set({ theme: "light" }));
    await expect.poll(async () => (await state(page)).graphite).not.toBe(dark);
    for (const [width, height] of [[1366, 768], [1920, 1080], [1024, 700], [390, 844]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(150);
      const area = await box(page).boundingBox();
      const canvasSize = await box(page).locator("canvas").evaluate((c) => [c.width, c.height]);
      const ratio = await page.evaluate(() => Math.min(devicePixelRatio, 2));
      expect(Math.abs(canvasSize[0] - area.width * ratio)).toBeLessThanOrEqual(2);
      // Full turn, squashed and stretched: inside the canvas.
      for (let a = 0; a < TURN; a += Math.PI / 6) {
        for (const squash of [-0.16, 0, 0.2]) {
          const e = await page.evaluate(([angle, sq]) => window.__iseecode.character.extent({ angle, squash: sq }), [a, squash]);
          expect(e.left, `${width}px at ${a.toFixed(2)}`).toBeGreaterThan(-1);
          expect(e.right, `${width}px at ${a.toFixed(2)}`).toBeLessThan(1);
          expect(e.bottom, `${width}px at ${a.toFixed(2)}`).toBeGreaterThan(-1);
          expect(e.top, `${width}px at ${a.toFixed(2)}`).toBeLessThan(1);
        }
      }
      // No sideways page scroll at any width.
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
  });

  test("leaving Home releases it; coming back makes one character with one set of listeners", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    for (let i = 0; i < 3; i++) {
      await page.getByRole("button", { name: "Workspace", exact: true }).click();
      await expect(page.locator(".workspace")).toBeVisible();
      await expect(box(page).locator("canvas")).toHaveCount(0);
      expect(await page.evaluate(() => window.__iseecode.character)).toBeUndefined();
      await page.locator(".brand").click();
      await expect(box(page)).toHaveAttribute("data-character", "live");
    }
    await expect(box(page).locator("canvas")).toHaveCount(1);
    // One tap is one boop (no listeners left over from earlier visits).
    const centre = await on(page);
    await page.mouse.click(centre.x, centre.y);
    await page.waitForTimeout(150);
    expect((await state(page)).boops).toBe(1);
    // Browser Back and Forward too.
    await page.goBack();
    await expect(box(page).locator("canvas")).toHaveCount(0);
    await page.goForward();
    await expect(box(page)).toHaveAttribute("data-character", "live");
    await expect(box(page).locator("canvas")).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test("rendering pauses while the character is off screen", async ({ page }) => {
    await openHome(page);
    expect((await state(page)).running).toBe(true);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect.poll(async () => (await state(page)).running).toBe(false);
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect.poll(async () => (await state(page)).running).toBe(true);
  });

  test("without WebGL: the still picture stays, with no control, no hint and no errors", async ({ page }) => {
    const errors = trackErrors(page);
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
        return /webgl/.test(type) ? null : original.call(this, type, ...rest);
      };
    });
    await page.goto("/");
    await expect(box(page)).toHaveAttribute("data-character", "fallback");
    await expect(box(page).locator(".home-character-fallback")).toBeVisible();
    await expect(box(page).locator("canvas")).toHaveCount(0);
    await expect(box(page).locator(".home-character-control")).toBeHidden();
    await expect(box(page).locator(".home-character-hint")).toBeHidden();
    // three.js isn't even downloaded.
    expect(requests.filter((u) => u.includes("/ui/vendor/three/"))).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("a narrow (phone) window: the character fits under the copy without sideways scrolling", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: false });
    const page = await context.newPage();
    await openHome(page);
    const area = await box(page).boundingBox();
    expect(area.x).toBeGreaterThanOrEqual(0);
    expect(area.x + area.width).toBeLessThanOrEqual(390);
    const lead = await home(page).locator(".home-lead").boundingBox();
    expect(area.y).toBeGreaterThan(lead.y);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await context.close();
  });
});
