// HOME-COMPANION: the travelling companion on Home (ui/js/views/companion/)
// and its standalone prototype (prototypes/companion/). Its rules without a
// browser are in Tests/unit/companion-motion.test.mjs.
import { test, expect } from "@playwright/test";

const home = (page) => page.locator('[data-view="home"]');
const companion = (page) => page.locator("[data-companion]");

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function openHome(page, prefs = { motion: "allow" }, path = "/") {
  await page.addInitScript((entries) => {
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    sessionStorage.setItem("__seeded", "1");
  }, { "iseecode.prefs.v1": JSON.stringify(prefs) });
  await page.goto(path);
  await expect(home(page)).toBeVisible();
  await expect(companion(page)).toHaveAttribute("data-at", "hero");
}

// Records, every frame: where the companion goes (data-at, data-route) and
// whether its box ever meets text, a control, a picture or a figure.
async function watchCompanion(page) {
  await page.evaluate(() => {
    const el = document.querySelector("[data-companion]");
    const root = el.closest("[data-view]") || document.body;
    const SELECTOR = "h1,h2,h3,h4,p,li,a,button,img,svg,figure,pre,table,[role=radio],.lesson-figure";
    window.__watch = { hits: [], routes: [], ats: [] };
    let lastRoute = null;
    let lastAt = null;
    const loop = () => {
      const w = window.__watch;
      if (el.dataset.route !== lastRoute) {
        lastRoute = el.dataset.route;
        if (lastRoute) w.routes.push(lastRoute);
      }
      if (el.dataset.at !== lastAt) {
        lastAt = el.dataset.at;
        w.ats.push(lastAt);
      }
      const r = el.getBoundingClientRect();
      if (+getComputedStyle(el).opacity > 0.05 && el.classList.contains("is-floating")) {
        for (const node of root.querySelectorAll(SELECTOR)) {
          if (el.contains(node) || node.contains(el) || node.closest("[data-companion-place]")) continue;
          const b = node.getBoundingClientRect();
          if (!b.width || !b.height) continue;
          if (r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top) w.hits.push(`${node.tagName.toLowerCase()}.${node.className} during ${el.dataset.route || el.dataset.at}`);
        }
      }
      w.raf = requestAnimationFrame(loop);
    };
    loop();
  });
}

const watched = (page) => page.evaluate(() => ({ hits: [...new Set(window.__watch.hits)].slice(0, 10), routes: window.__watch.routes, ats: window.__watch.ats }));

// Scrolls with the wheel in small steps, like a reader.
async function wheelTo(page, target, step = 60) {
  for (let i = 0; i < 600; i++) {
    const y = await page.evaluate(() => scrollY);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const goal = Math.max(0, Math.min(target, max));
    if (Math.abs(y - goal) < 1) break;
    await page.mouse.wheel(0, Math.sign(goal - y) * Math.min(step, Math.abs(goal - y)));
    await page.waitForTimeout(50);
  }
}

const settled = (page) => expect(companion(page)).not.toHaveAttribute("data-route", /./, { timeout: 5000 });

test.describe("the companion travels between its places", () => {
  for (const [width, height] of [
    [1280, 720],
    [1366, 768],
    [1440, 900],
    [1920, 1080],
  ]) {
    test(`down and back up at ${width}×${height}: paths through open space, never over content`, async ({ page }) => {
      test.slow();
      const errors = trackErrors(page);
      await page.setViewportSize({ width, height });
      await openHome(page, { motion: "allow", theme: width === 1440 ? "dark" : "light" });
      await expect(home(page)).toHaveClass(/companion-lanes/);
      await page.mouse.move(width - 4, height / 2);
      await watchCompanion(page);
      await wheelTo(page, 99999);
      await settled(page);
      await expect(companion(page)).toHaveAttribute("data-at", "footer");
      await wheelTo(page, 0);
      await settled(page);
      await expect(companion(page)).toHaveAttribute("data-at", "hero");
      const w = await watched(page);
      expect(w.hits, "content covered").toEqual([]);
      // It left the hero for Modes, and came back to the hero at the top.
      expect(w.routes[0]).toMatch(/:hero>modes$/);
      expect(w.routes.at(-1)).toMatch(/>hero$/);
      // Most journeys follow a path (some may settle directly when the
      // reader passes more than one section during one journey).
      expect(w.routes.filter((r) => r.startsWith("path:")).length).toBeGreaterThanOrEqual(3);
      // Sides alternate: each place's side as measured.
      const sides = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll("[data-companion-section]")].map((s) => [s.dataset.companionSection, s.dataset.companionSide])));
      expect(sides).toEqual({ hero: "slot", modes: "left", how: "right", languages: "left", lessons: "right", footer: "slot" });
      expect(await page.locator("canvas").count()).toBe(0);
      expect(errors).toEqual([]);
    });
  }

  test("it stays in the hero until its figure there has scrolled out of view", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    const place = await home(page).locator(".home-companion-place").boundingBox();
    // Scrolled so the hero figure's lower part still shows.
    await page.evaluate((y) => window.scrollTo(0, y), place.y + place.height - 40);
    await page.waitForTimeout(400);
    await expect(companion(page)).toHaveAttribute("data-at", "hero");
    await page.evaluate((y) => window.scrollTo(0, y), place.y + place.height + 10);
    await expect(companion(page)).toHaveAttribute("data-at", "modes", { timeout: 4000 });
  });

  test("slow reading goes through the gap's centre, looking down, between How it works and Languages", async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1440, height: 900 });
    await openHome(page);
    await page.mouse.move(1436, 450);
    const how = await home(page).locator('[data-companion-section="how"]').boundingBox();
    await page.evaluate((y) => window.scrollTo(0, y), how.y - 100);
    await expect(companion(page)).toHaveAttribute("data-at", "how", { timeout: 6000 });
    await settled(page);
    await watchCompanion(page);
    const langs = await home(page).locator('[data-companion-section="languages"]').boundingBox();
    const y0 = await page.evaluate(() => scrollY);
    await wheelTo(page, y0 + langs.y - 200, 40);
    await expect(companion(page)).toHaveAttribute("data-at", "languages", { timeout: 6000 });
    const w = await watched(page);
    expect(w.routes).toContain("path:how>languages");
    expect(w.hits).toEqual([]);
  });

  test("a fast jump settles at the destination without passing through every section", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    await watchCompanion(page);
    await page.keyboard.press("End");
    await expect(companion(page)).toHaveAttribute("data-at", "footer", { timeout: 5000 });
    let w = await watched(page);
    expect(w.ats).toEqual(["hero", "footer"]);
    expect(w.routes).toEqual(["fade:hero>footer"]);
    // Home from the footer: straight back to the hero.
    await page.keyboard.press("Home");
    await expect(companion(page)).toHaveAttribute("data-at", "hero", { timeout: 5000 });
    await settled(page);
    w = await watched(page);
    expect(w.ats).toEqual(["hero", "footer", "hero"]);
    expect(w.routes).toEqual(["fade:hero>footer", "fade:footer>hero"]);
  });

  test("reversing mid-journey retraces the path back to where it was", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    const place = await home(page).locator(".home-companion-place").boundingBox();
    await page.evaluate((y) => window.scrollTo(0, y), place.y + place.height + 10);
    await expect(companion(page)).toHaveAttribute("data-route", /hero>modes/);
    await page.waitForTimeout(150);
    await page.evaluate(() => window.scrollTo(0, 0));
    await settled(page);
    await expect(companion(page)).toHaveAttribute("data-at", "hero");
  });

  test("resizing during a journey rests at the destination, measured again", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await openHome(page);
    const place = await home(page).locator(".home-companion-place").boundingBox();
    await page.evaluate((y) => window.scrollTo(0, y), place.y + place.height + 10);
    await expect(companion(page)).toHaveAttribute("data-route", /hero>modes/);
    await page.setViewportSize({ width: 1300, height: 820 });
    await settled(page);
    await expect(companion(page)).not.toHaveAttribute("data-at", "hero");
    // It rests in the left lane beside Modes (or where the page now is).
    const box = await companion(page).boundingBox();
    const at = await companion(page).getAttribute("data-at");
    const section = await home(page).locator(`[data-companion-section="${at}"]`).boundingBox();
    if (at !== "footer") expect(box.x + box.width <= section.x || box.x >= section.x + section.width).toBe(true);
    expect(errors).toEqual([]);
  });

  test("narrow windows and enlarged text keep it in the hero, in the page flow", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await openHome(page);
    await expect(home(page)).not.toHaveClass(/companion-lanes/);
    await expect(companion(page)).not.toHaveClass(/is-floating/);
    await page.mouse.wheel(0, 3000);
    await page.waitForTimeout(800);
    await expect(companion(page)).toHaveAttribute("data-at", "hero");
    // Enlarged text at a desktop width: the lanes no longer fit.
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(home(page)).toHaveClass(/companion-lanes/);
    await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
    await expect(home(page)).not.toHaveClass(/companion-lanes/);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
});

test.describe("direct interaction", () => {
  // Every state the companion passes through, in order.
  async function recordStates(page) {
    await page.evaluate(() => {
      window.__states = [];
      const el = document.querySelector("[data-companion]");
      new MutationObserver(() => window.__states.push(el.dataset.state)).observe(el, { attributes: true, attributeFilter: ["data-state"] });
    });
  }
  const states = (page) => page.evaluate(() => window.__states);

  test("a click boops; a drag of more than 6px doesn't; touch-action keeps vertical scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    await recordStates(page);
    const body = home(page).locator(".companion-body");
    await body.click();
    await expect.poll(() => states(page)).toEqual(["boop", "idle"]);
    const box = await body.boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx + 40, cy + 3, { steps: 6 });
    await page.mouse.up();
    await expect.poll(() => states(page)).toEqual(["boop", "idle", "dragging", "idle"]);
    await page.waitForTimeout(700);
    expect(await states(page)).toEqual(["boop", "idle", "dragging", "idle"]);
    expect(await body.evaluate((el) => getComputedStyle(el).touchAction)).toBe("pan-y");
    // The picture is flat: the drag tilts it in its own plane and it settles
    // back; there is no turn (no 3D transform).
    const transform = await home(page).locator(".companion-figure").evaluate((el) => el.style.transform);
    expect(transform).not.toMatch(/rotateY|matrix3d|perspective/);
    // Enter and Space boop from the keyboard.
    await body.focus();
    await page.keyboard.press("Enter");
    await expect.poll(async () => (await states(page)).filter((s) => s === "boop").length).toBe(2);
  });

  test("the wheel over the companion still scrolls the page", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    const box = await home(page).locator(".companion-body").boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 200);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  });

  test("hand messages: a deliberate approach shows them, leaving hides them; text, not pictures", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    const left = home(page).locator("#companionMsgLeft");
    const right = home(page).locator("#companionMsgRight");
    await expect(left).toBeHidden();
    await expect(right).toBeHidden();
    // Passing quickly over a hand does nothing.
    const hand = await home(page).locator('[data-hand="left"]').boundingBox();
    await page.mouse.move(hand.x + hand.width / 2, hand.y + hand.height / 2);
    await page.mouse.move(10, 400);
    await page.waitForTimeout(400);
    await expect(left).toBeHidden();
    // Resting on it shows the message; moving onto the message keeps it.
    await page.mouse.move(hand.x + hand.width / 2, hand.y + hand.height / 2, { steps: 3 });
    await expect(left).toBeVisible();
    await expect(left).toHaveText("A variable remembers. So you don’t have to.");
    await expect(home(page).locator('[data-hand="left"]')).toHaveAttribute("aria-expanded", "true");
    const msg = await left.boundingBox();
    await page.mouse.move(msg.x + msg.width / 2, msg.y + msg.height / 2, { steps: 8 });
    await page.waitForTimeout(500);
    await expect(left).toBeVisible();
    await page.mouse.move(10, 400, { steps: 4 });
    await expect(left).toBeHidden();
    // The other hand.
    const other = await home(page).locator('[data-hand="right"]').boundingBox();
    await page.mouse.move(other.x + other.width / 2, other.y + other.height / 2, { steps: 3 });
    await expect(right).toBeVisible();
    await expect(right).toHaveText("Unexpected output? Let’s follow the steps.");
    // The messages cover neither the hero's text nor its actions.
    for (const m of [right]) {
      await expect(m).toBeVisible();
      const b = await m.boundingBox();
      for (const el of await home(page).locator(".home-hero-text *").all()) {
        const t = await el.boundingBox();
        if (t) expect(b.x >= t.x + t.width || b.x + b.width <= t.x || b.y >= t.y + t.height || b.y + b.height <= t.y).toBe(true);
      }
    }
  });

  test("keyboard and touch: the hand buttons toggle their messages; Escape closes and returns focus", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    const button = home(page).getByRole("button", { name: "Show left message" });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(home(page).locator("#companionMsgLeft")).toBeVisible();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(home(page).locator("#companionMsgLeft")).toBeHidden();
    await expect(button).toBeFocused();
    // A tap (click) toggles; a second tap closes.
    const right = home(page).getByRole("button", { name: "Show right message" });
    await right.dispatchEvent("click");
    await expect(home(page).locator("#companionMsgRight")).toBeVisible();
    await right.dispatchEvent("click");
    await expect(home(page).locator("#companionMsgRight")).toBeHidden();
  });

  test("Pause keeps the companion still where it is, for this session; Resume lets it go on", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    const pause = home(page).getByRole("button", { name: "Pause animation" });
    await expect(pause).toHaveAttribute("aria-pressed", "false");
    await pause.click();
    await expect(pause).toHaveAttribute("aria-pressed", "true");
    await expect(companion(page)).toHaveAttribute("data-state", "paused");
    await page.mouse.wheel(0, 1400);
    await page.waitForTimeout(1200);
    await expect(companion(page)).toHaveAttribute("data-at", "hero");
    // A click doesn't boop while paused.
    await page.evaluate(() => window.scrollTo(0, 0));
    await home(page).locator(".companion-body").click();
    await expect(companion(page)).toHaveAttribute("data-state", "paused");
    // Kept on reload (session), not in saved preferences.
    await page.reload();
    await expect(home(page).getByRole("button", { name: "Pause animation" })).toHaveAttribute("aria-pressed", "true");
    expect(await page.evaluate(() => localStorage.getItem("iseecode.prefs.v1"))).not.toContain("pause");
    await home(page).getByRole("button", { name: "Pause animation" }).click();
    await page.mouse.wheel(0, 1400);
    await expect(companion(page)).not.toHaveAttribute("data-at", "hero", { timeout: 5000 });
  });

  test("reduced motion: a still companion in the hero with both messages showing; nothing travels", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page, { motion: "reduce" });
    await expect(companion(page)).toHaveAttribute("data-state", "staticFallback");
    await expect(home(page).locator("#companionMsgLeft")).toBeVisible();
    await expect(home(page).locator("#companionMsgRight")).toBeVisible();
    await expect(home(page).locator(".companion-hand")).toHaveCount(2);
    for (const hand of await home(page).locator(".companion-hand").all()) await expect(hand).toBeHidden();
    await expect(home(page).getByRole("button", { name: "Pause animation" })).toBeHidden();
    await page.mouse.wheel(0, 2500);
    await page.waitForTimeout(800);
    await expect(companion(page)).toHaveAttribute("data-at", "hero");
    await expect(companion(page)).not.toHaveClass(/is-floating/);
    // Changing the setting while on Home applies at once.
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => (document.documentElement.dataset.motion = "allow"));
    await expect(companion(page)).toHaveAttribute("data-state", "idle");
    await expect(home(page).locator("#companionMsgLeft")).toBeHidden();
  });

  test("peekaboo: after a quiet moment one small lean, stopped at once by any input", async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    await page.mouse.move(5, 760);
    await recordStates(page);
    await expect(companion(page)).toHaveAttribute("data-state", "peeking", { timeout: 16000 });
    await page.mouse.move(40, 700);
    await expect(companion(page)).toHaveAttribute("data-state", "idle");
    // Only once per visit to a place: no second peek after another quiet spell.
    await page.waitForTimeout(13000);
    expect((await states(page)).filter((s) => s === "peeking").length).toBe(1);
  });
});

test.describe("lifecycle", () => {
  test("leaving Home releases it; returning rests at the current place, with no second companion", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await openHome(page);
    await page.keyboard.press("End");
    await expect(companion(page)).toHaveAttribute("data-at", "footer", { timeout: 5000 });
    await home(page).locator(".home-footer").getByRole("link", { name: "Workspace" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(companion(page)).toHaveAttribute("data-state", "disposed");
    // Nothing reacts while Home is hidden.
    await page.mouse.wheel(0, 500);
    await page.waitForTimeout(300);
    await expect(companion(page)).toHaveAttribute("data-state", "disposed");
    await page.locator(".brand").click();
    await expect(home(page)).toBeVisible();
    await expect(companion(page)).toHaveAttribute("data-state", /idle|staticFallback/);
    await expect(page.locator("[data-companion]")).toHaveCount(1);
    await expect(page.locator(".companion-figure img")).toHaveCount(1);
    expect(errors).toEqual([]);
  });
});

test.describe("prototype", () => {
  test("the standalone prototype runs the same companion on placeholder sections", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await page.goto("/prototypes/companion/");
    await expect(page.locator("#protoReadout")).toContainText("state idle · mode live · at hero");
    await expect(page.locator("#protoReadout")).toContainText("renderer fallback (turn no, eyes no, gestures no)");
    await page.locator("#protoLessons").scrollIntoViewIfNeeded();
    await expect(page.locator("#protoReadout")).toContainText(/at (lessons|languages|how)/, { timeout: 5000 });
    await page.getByRole("button", { name: "Reduce motion" }).click();
    await expect(page.locator("#protoReadout")).toContainText("state staticFallback");
    expect(errors).toEqual([]);
  });
});
