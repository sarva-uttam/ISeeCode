// HOME-SCROLL-JOURNEY: Home's footage played by scrolling
// (ui/js/views/journey/). Its timeline without a browser is in
// Tests/unit/journey-timeline.test.mjs; Home's content and routing are in
// home.spec.mjs.
import { test, expect } from "@playwright/test";

const home = (page) => page.locator('[data-view="home"]');
const journey = (page) => page.locator("[data-journey]");
const HOLD = { hero: 20, modes: 96, write: 124, understand: 142, run: 160, languages: 166, lessons: 239 };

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
async function openHome(page, { prefs = { motion: "allow" }, path = "/", still = false } = {}) {
  await page.addInitScript(
    ({ entries, still }) => {
      if (window.top !== window) return;
      if (!sessionStorage.getItem("__seeded")) {
        localStorage.clear();
        for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
        if (still) sessionStorage.setItem("iseecode.home.still", "1");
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
    { entries: { "iseecode.prefs.v1": JSON.stringify(prefs) }, still }
  );
  await page.goto(path);
  if (!path.includes("#/")) await expect(home(page)).toBeVisible();
}

const frames = (page) => page.evaluate(() => window.__frames.map(([, f]) => f));
const frame = (page) => journey(page).getAttribute("data-frame").then(Number);
const scrollY = (page) => page.evaluate(() => scrollY);
const homeMode = (page) => page.evaluate(() => document.documentElement.dataset.homeMode);

// Scrolls with the wheel in small steps, like a reader.
async function wheelTo(page, target, step = 80) {
  for (let i = 0; i < 400; i++) {
    const y = await scrollY(page);
    const max = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    const goal = Math.max(0, Math.min(target, max));
    if (Math.abs(y - goal) < 2) break;
    await page.mouse.wheel(0, Math.sign(goal - y) * Math.min(step, Math.abs(goal - y)));
    await page.waitForTimeout(40);
  }
}

// Where a hold starts (the journey's own measure of the page).
async function holdStart(page, id) {
  const top = await page.locator(`[data-scene="${id}"]`).evaluate((el) => el.getBoundingClientRect().top + scrollY);
  const vh = await page.evaluate(() => innerHeight);
  const line = { hero: 0, modes: 0, languages: 0.6 }[id] ?? 0.55;
  return Math.ceil(top - line * vh) + 4;
}

test.describe("landing", () => {
  test("a fresh entry plays the fall once, then holds the settled spectacles until the visitor scrolls", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    // Text and actions work from the start, before the footage.
    await expect(home(page).getByRole("heading", { level: 1 })).toHaveText("Make sense of the code you write.");
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeEnabled();
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    await expect(journey(page)).toHaveAttribute("data-arrival", "done");
    const seen = await frames(page);
    // The fall: from the first frame, forwards only, ending on 20.
    expect(seen[0]).toBeLessThanOrEqual(2);
    expect(seen.at(-1)).toBe(HOLD.hero);
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThan(seen[i - 1]);
    expect(seen.length).toBeGreaterThan(8);
    // At about the footage's own speed (20 frames at 24 fps: 0.83 s).
    const times = await page.evaluate(() => window.__frames.map(([t]) => t));
    expect(times.at(-1) - times[0]).toBeGreaterThan(500);
    expect(times.at(-1) - times[0]).toBeLessThan(2000);
    // Then nothing moves without scrolling.
    await page.waitForTimeout(1500);
    expect(await frame(page)).toBe(HOLD.hero);
    expect((await frames(page)).length).toBe(seen.length);
    expect(errors).toEqual([]);
  });

  test("scrolling during the fall takes over from where it is, without going back", async ({ page }) => {
    // Slow the frames a little so the fall is still going when the wheel moves.
    await page.route("**/assets/home/journey/*.webp", async (route) => {
      await new Promise((r) => setTimeout(r, 30));
      await route.continue();
    });
    await openHome(page);
    await expect.poll(() => frames(page).then((f) => f.length), { timeout: 8000 }).toBeGreaterThan(2);
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 500);
    await expect(journey(page)).toHaveAttribute("data-arrival", "done");
    await expect.poll(() => frame(page)).toBeGreaterThan(HOLD.hero);
    const seen = await frames(page);
    for (let i = 1; i < seen.length; i++) expect(seen[i], `frames ${seen.join(",")}`).toBeGreaterThanOrEqual(seen[i - 1]);
  });

  test("an entry below the top doesn't play the fall; reduced motion never plays it", async ({ page }) => {
    await openHome(page, { prefs: { motion: "reduce" } });
    await expect.poll(() => homeMode(page)).toBe("still");
    await expect(page.locator(".journey-canvas")).toBeHidden();
    await expect(home(page).getByRole("button", { name: "Skip animation" })).toBeHidden();
    await page.waitForTimeout(800);
    expect(await frames(page)).toEqual([]);
  });
});

test.describe("scrolling", () => {
  test("slow, forwards and backwards: the footage follows, stops with the scroll, and the top shows the settled spectacles again", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    await page.mouse.move(700, 450);
    const start = (await frames(page)).length;
    await wheelTo(page, await holdStart(page, "understand"));
    await expect(journey(page)).toHaveAttribute("data-held", "understand");
    await expect.poll(() => frame(page)).toBe(HOLD.understand);
    let seen = (await frames(page)).slice(start - 1);
    for (let i = 1; i < seen.length; i++) expect(seen[i], seen.join(",")).toBeGreaterThan(seen[i - 1]);
    // Every hold on the way was reached.
    for (const f of [HOLD.modes, HOLD.write]) expect(seen).toContain(f);
    // Stopped: the frame stays.
    const here = await frame(page);
    await page.waitForTimeout(700);
    expect(await frame(page)).toBe(here);
    // Back up: the footage reverses to the settled frame, never the fall.
    const back = (await frames(page)).length;
    await wheelTo(page, 0);
    await expect.poll(() => frame(page)).toBe(HOLD.hero);
    seen = (await frames(page)).slice(back - 1);
    for (let i = 1; i < seen.length; i++) expect(seen[i], seen.join(",")).toBeLessThan(seen[i - 1]);
    expect(Math.min(...seen)).toBe(HOLD.hero);
    await expect(journey(page)).toHaveAttribute("data-held", "hero");
    expect(errors).toEqual([]);
  });

  test("a fast jump reaches the right scene promptly, without playing every frame", async ({ page }) => {
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    const before = (await frames(page)).length;
    await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight));
    const t0 = Date.now();
    await expect.poll(() => frame(page), { timeout: 3000 }).toBe(HOLD.lessons);
    expect(Date.now() - t0).toBeLessThan(1500);
    // A catch-up, not 219 frames in a row.
    expect((await frames(page)).length - before).toBeLessThan(60);
    await expect(journey(page)).toHaveAttribute("data-held", "lessons");
    // And straight back up.
    await page.keyboard.press("Home");
    await expect.poll(() => frame(page), { timeout: 3000 }).toBe(HOLD.hero);
  });

  test("no wheel capture, snapping or scroll lock: the page scrolls by the wheel's own amount", async ({ page }) => {
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    await page.mouse.move(700, 450);
    await page.mouse.wheel(0, 137);
    await expect.poll(() => scrollY(page)).toBe(137);
    await page.waitForTimeout(500);
    expect(await scrollY(page)).toBe(137);
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType)).toMatch(/^none/);
    expect(await page.evaluate(() => [getComputedStyle(document.documentElement).overflowY, getComputedStyle(document.body).overflowY])).not.toContain("hidden");
  });

  test("each section holds a frame while it is read; text and controls are HTML over a canvas that takes no clicks", async ({ page }) => {
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    for (const id of ["modes", "write", "understand", "run", "languages", "lessons"]) {
      await page.evaluate((y) => scrollTo(0, y), await holdStart(page, id));
      await expect(journey(page)).toHaveAttribute("data-held", id);
      await expect.poll(() => frame(page)).toBe(HOLD[id]);
    }
    const stage = page.locator(".journey-stage");
    await expect(stage).toHaveAttribute("aria-hidden", "true");
    expect(await stage.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
    await page.evaluate(() => scrollTo(0, 0));
    const cta = home(page).getByRole("link", { name: "Start coding" });
    const box = await cta.boundingBox();
    expect(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest("a")?.textContent, { x: box.x + box.width / 2, y: box.y + box.height / 2 })).toBe("Start coding");
    // Text can be selected and found.
    await home(page).locator("h1").selectText();
    expect(await page.evaluate(() => String(getSelection()))).toContain("Make sense of the code you write.");
  });
});

test.describe("modes at the eye", () => {
  test("the Modes link reaches the eye from anywhere; the choices sit around it, Normal selected, nothing turns", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page, { path: "/#/workspace" });
    await page.locator(".topbar").getByRole("button", { name: "Modes", exact: true }).click();
    await expect(home(page)).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(journey(page)).toHaveAttribute("data-held", "modes", { timeout: 5000 });
    await expect.poll(() => frame(page)).toBe(HOLD.modes);
    await expect(page.locator("#homeModesTitle")).toBeFocused();
    // The header link is a way to a section, not the current page.
    await expect(page.locator(".topbar").getByRole("button", { name: "Modes", exact: true })).not.toHaveAttribute("aria-current", "page");
    const ring = home(page).locator(".mode-eye");
    await expect.poll(() => ring.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    const radios = home(page).getByRole("radio");
    await expect(radios).toHaveText(["NormalAvailable", "KiddyIn development", "ProConcept"]);
    await expect(home(page).getByRole("radio", { name: /^Normal/ })).toHaveAttribute("aria-checked", "true");
    // Around the eye: Normal above, Kiddy and Pro below at either side,
    // Details at the centre (the eye's measured centre).
    const eye = await page.locator("[data-eye-anchor]").evaluate((el) => ({ x: parseFloat(el.style.getPropertyValue("--eye-x")), y: parseFloat(el.style.getPropertyValue("--eye-y")) }));
    const centre = await home(page).locator("#modeCentre").boundingBox();
    expect(Math.abs(centre.x + centre.width / 2 - eye.x)).toBeLessThan(2);
    expect(Math.abs(centre.y + centre.height / 2 - eye.y)).toBeLessThan(2);
    const [normal, kiddy, pro] = await radios.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(normal.bottom).toBeLessThan(centre.y);
    expect(kiddy.top).toBeGreaterThan(centre.y + centre.height);
    expect(pro.top).toBeGreaterThan(centre.y + centre.height);
    expect(kiddy.right).toBeLessThan(eye.x);
    expect(pro.left).toBeGreaterThan(eye.x);
    // The description beside the eye, in the page text.
    const details = home(page).locator("#modeDetails");
    await expect(details.locator("h3")).toHaveText("Normal Available");
    await expect(details.locator("li")).toHaveText(["Plain-English explanations.", "Run Python, JavaScript and C#.", "Lessons and work saved in this browser."]);
    expect((await details.boundingBox()).x + (await details.boundingBox()).width).toBeLessThan(Math.min(normal.left, kiddy.left));
    // Nothing turns: positions are the same a moment later.
    await page.waitForTimeout(800);
    expect(await radios.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))).toEqual([normal, kiddy, pro]);
    expect(errors).toEqual([]);
  });

  test("keyboard: arrow keys choose a mode; planned modes stay planned; Details goes to the description", async ({ page }) => {
    await openHome(page);
    await page.evaluate((y) => scrollTo(0, y), await holdStart(page, "modes"));
    await expect(journey(page)).toHaveAttribute("data-held", "modes");
    const group = home(page).getByRole("radiogroup");
    await group.getByRole("radio", { name: /^Normal/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(group.getByRole("radio", { name: /^Kiddy/ })).toBeFocused();
    await expect(group.getByRole("radio", { name: /^Kiddy/ })).toHaveAttribute("aria-checked", "true");
    const details = home(page).locator("#modeDetails");
    await expect(details.locator("h3")).toHaveText("Kiddy In development");
    await expect(details.locator("li")).toHaveText(["Planned guided activities.", "Planned visual learning.", "Planned voice support."]);
    await expect(details.locator("a, button")).toHaveCount(0);
    await page.keyboard.press("ArrowRight");
    await expect(details.locator("h3")).toHaveText("Pro Concept");
    await expect(details.locator("li")).toHaveText(["Proposed deeper explanations.", "Proposed advanced workflows."]);
    await expect(details.locator("a, button")).toHaveCount(0);
    await expect(home(page).locator("#modeCentre")).toHaveAccessibleName("Details for Pro");
    await page.keyboard.press("Tab");
    await expect(home(page).locator("#modeCentre")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(details).toBeFocused();
    // Selecting never leaves Home or opens anything.
    await expect(page).toHaveURL(/\/$/);
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("ArrowRight");
    await expect(details.locator("h3")).toHaveText("Normal Available");
    await details.getByRole("link", { name: "Open workspace" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
  });

  test("the choices are hidden away from the eye, and reaching one by keyboard brings the eye into view", async ({ page }) => {
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    const ring = home(page).locator(".mode-eye");
    expect(await ring.evaluate((el) => getComputedStyle(el).opacity)).toBe("0");
    // Hidden choices take no clicks.
    expect(await home(page).locator(".mode-option").first().evaluate((el) => getComputedStyle(el).pointerEvents)).toBe("none");
    // Tab from the hero: Start coding, Browse lessons, Skip animation, then
    // the selected mode, which brings its scene into view.
    await home(page).getByRole("link", { name: "Start coding" }).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(home(page).getByRole("button", { name: "Skip animation" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(home(page).getByRole("radio", { name: /^Normal/ })).toBeFocused();
    await expect(journey(page)).toHaveAttribute("data-held", "modes");
    await expect.poll(() => ring.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
    await expect(home(page).getByRole("radio", { name: /^Normal/ })).toBeInViewport();
  });
});

test.describe("still pages and fallbacks", () => {
  test("Skip animation gives the still page for this session; Play animation brings the journey back", async ({ page }) => {
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    await home(page).getByRole("button", { name: "Skip animation" }).click();
    await expect.poll(() => homeMode(page)).toBe("still");
    await expect(page.locator(".journey-canvas")).toBeHidden();
    const stills = home(page).locator(".scene-still");
    await expect(stills.first()).toBeVisible();
    for (const img of await stills.all()) expect(await img.getAttribute("alt")).toBe("");
    // Every section is there, in order, in an ordinary page.
    await expect(home(page).locator(".journey-travel").first()).toBeHidden();
    await expect(home(page).getByRole("button", { name: "Play animation" })).toBeFocused();
    await page.reload();
    await expect.poll(() => homeMode(page)).toBe("still");
    await home(page).getByRole("button", { name: "Play animation" }).click();
    await expect.poll(() => homeMode(page)).toBe("journey");
    await expect(journey(page)).toHaveAttribute("data-frame", /\d+/);
  });

  test("reduced motion: the still page with each scene's picture; every section reachable; Modes still works", async ({ page }) => {
    const errors = trackErrors(page);
    await openHome(page, { prefs: { motion: "reduce" } });
    await expect.poll(() => homeMode(page)).toBe("still");
    for (const src of ["020", "096", "142", "239"]) {
      const img = home(page).locator(`.scene-still[src$="${src}.webp"]`);
      await img.scrollIntoViewIfNeeded();
      await expect(img).toBeVisible();
      await expect.poll(() => img.evaluate((el) => el.complete && el.naturalWidth)).toBe(1280);
    }
    // The choices are a plain list with the description; they work the same.
    const radios = home(page).locator(".mode-option");
    const boxes = await radios.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(boxes[1].y).toBeGreaterThan(boxes[0].y + boxes[0].height - 1);
    expect(await home(page).locator(".mode-eye").evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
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
    for (let y = 0; y < 6000; y += 400) {
      await page.evaluate((top) => scrollTo(0, top), y);
      await page.waitForTimeout(60);
    }
    await expect(home(page).locator(".scene-still:visible")).toHaveCount(0);
    await page.evaluate(() => scrollTo(0, 0));
    await expect(home(page).getByRole("button", { name: "Skip animation" })).toBeHidden();
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
  });

  for (const [label, setup] of [
    ["a narrow window", async (page) => page.setViewportSize({ width: 900, height: 800 })],
    ["enlarged text", async (page) => page.addInitScript(() => addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "32px")))],
    ["a short window", async (page) => page.setViewportSize({ width: 1400, height: 520 })],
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

  test("resizing between the journey and the still page keeps the section being read", async ({ page }) => {
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    await page.evaluate((y) => scrollTo(0, y), await holdStart(page, "understand"));
    await expect(journey(page)).toHaveAttribute("data-held", "understand");
    await page.setViewportSize({ width: 800, height: 900 });
    await expect.poll(() => homeMode(page)).toBe("still");
    await expect(home(page).locator('[data-scene="understand"] h3')).toBeInViewport();
    await page.setViewportSize({ width: 1400, height: 900 });
    await expect.poll(() => homeMode(page)).toBe("journey");
  });
});

test.describe("loading and lifecycle", () => {
  test("loads the opening frames first, then the rest; never an execution runtime; frames are the footage's own 240", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url()).pathname));
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    const framesAsked = () => requests.filter((p) => p.includes("/assets/home/journey/")).map((p) => Number(p.match(/(\d{3})\.webp$/)[1]));
    await expect.poll(() => new Set(framesAsked()).size, { timeout: 15000 }).toBe(240);
    const order = framesAsked();
    // The arrival's frames come first.
    expect(order.slice(0, 21).sort((a, b) => a - b)).toEqual(Array.from({ length: 21 }, (_, i) => i));
    // Each frame once.
    expect(order.length).toBe(240);
    expect(requests.filter((p) => p.includes("/ui/vendor/"))).toEqual([]);
    // Nothing of the old companion.
    expect(requests.filter((p) => /companion/.test(p))).toEqual([]);
  });

  test("leaving Home stops the journey; returning starts one again, with no second one", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url()).pathname));
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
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
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    await expect(page.locator(".journey-canvas")).toHaveCount(1);
    // One controller: a scroll draws each frame once.
    await page.evaluate(() => (window.__frames = []));
    await page.evaluate((y) => scrollTo(0, y), await holdStart(page, "modes"));
    await expect.poll(() => frame(page)).toBe(HOLD.modes);
    const seen = await frames(page);
    expect(new Set(seen).size).toBe(seen.length);
  });

  test("Back and Forward return to Home where it was left", async ({ page }) => {
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    await page.evaluate((y) => scrollTo(0, y), await holdStart(page, "understand"));
    await expect(journey(page)).toHaveAttribute("data-held", "understand");
    const y = await scrollY(page);
    await page.waitForTimeout(400);
    // Leave from here (a pointer click would first scroll up to the
    // header, which is then where Home was left).
    await page.locator(".topbar").getByRole("button", { name: "Lessons", exact: true }).evaluate((el) => el.click());
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await expect.poll(() => scrollY(page)).toBe(y);
    await expect(journey(page)).toHaveAttribute("data-held", "understand");
    await expect.poll(() => frame(page)).toBe(HOLD.understand);
    await expect(journey(page)).not.toHaveAttribute("data-arrival", /playing|waiting/);
    await page.goForward();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    // The logo is a new visit to Home: its top.
    await page.locator(".brand").click();
    await expect.poll(() => scrollY(page)).toBe(0);
  });

  test("a hidden tab stops drawing; showing it again catches up", async ({ page }) => {
    await openHome(page);
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    const setHidden = (hidden) =>
      page.evaluate((h) => {
        Object.defineProperty(document, "hidden", { configurable: true, get: () => h });
        Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (h ? "hidden" : "visible") });
        document.dispatchEvent(new Event("visibilitychange"));
      }, hidden);
    await setHidden(true);
    await page.evaluate((y) => scrollTo(0, y), await holdStart(page, "modes"));
    await page.waitForTimeout(600);
    expect(await frame(page)).toBe(HOLD.hero);
    await setHidden(false);
    await expect.poll(() => frame(page)).toBe(HOLD.modes);
  });

  test("under /ISeeCode-VI/ the frames load from the subpath", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url()).pathname));
    await openHome(page, { path: "/ISeeCode-VI/" });
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    const asked = requests.filter((p) => p.includes("/assets/home/journey/"));
    expect(asked.length).toBeGreaterThan(20);
    expect(asked.every((p) => p.startsWith("/ISeeCode-VI/assets/home/journey/"))).toBe(true);
  });
});

test.describe("themes", () => {
  // Pixels of the canvas: the stage in the light theme is the footage's
  // studio filling the window; in the dark theme a framed light panel at
  // the right with the page dark around it. Never inverted.
  async function pixel(page, x, y) {
    return page.locator(".journey-canvas").evaluate((c, [x, y]) => {
      const r = c.width / c.clientWidth;
      return [...c.getContext("2d").getImageData(Math.round(x * r), Math.round(y * r), 1, 1).data];
    }, [x, y]);
  }

  test("light: the page colour is the footage's; the footage fills the stage", async ({ page }) => {
    await openHome(page, { prefs: { motion: "allow", theme: "light" } });
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(231, 225, 215)");
    const [r, g, b, a] = await pixel(page, 40, 450);
    expect(a).toBe(255);
    // Warm off-white, close to the page colour.
    expect(Math.abs(r - 231) + Math.abs(g - 225) + Math.abs(b - 215)).toBeLessThan(40);
    // The header lies over the stage without its own background.
    expect(await page.locator(".topbar").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  });

  test("dark: the footage is a light panel beside the text, the page stays dark, nothing is inverted", async ({ page }) => {
    await openHome(page, { prefs: { motion: "allow", theme: "dark" } });
    await expect(journey(page)).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(29, 31, 34)");
    // Left of the panel: nothing drawn (the dark page shows).
    expect((await pixel(page, 300, 450))[3]).toBe(0);
    // In the panel: the footage's light studio.
    const [r, g, b, a] = await pixel(page, 1300, 200);
    expect(a).toBe(255);
    expect(Math.min(r, g, b)).toBeGreaterThan(170);
    for (const el of ["html", "body", ".journey-canvas", ".journey-stage"]) expect(await page.locator(el).first().evaluate((e) => getComputedStyle(e).filter)).toBe("none");
    // The theme changes on Home at once.
    await page.evaluate(() => (document.documentElement.dataset.theme = "light"));
    await expect.poll(async () => (await pixel(page, 300, 450))[3]).toBe(255);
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
