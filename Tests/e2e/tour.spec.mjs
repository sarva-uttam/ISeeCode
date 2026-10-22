// R5.4: the workspace's tutorial (was "Quick tour"). Offered once on a
// first visit (never forced, never taking focus), replayable from the top bar
// and Help, adapted to the language, and harmless: it changes no code, input,
// language or result and downloads nothing. A spotlight dims the page round
// the control being described, and the rest of the page is inert meanwhile.
// Chromium and Firefox.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { fillProgramInput, freshPage, selectLanguage, TOUR_KEY } from "./helpers.mjs";

const offer = (page) => page.getByRole("region", { name: "Tutorial offer" });
const pop = (page) => page.getByRole("dialog", { name: /./ }).filter({ has: page.locator("#tourTitle") });
const storedOffer = (page) => page.evaluate((key) => localStorage.getItem(key), TOUR_KEY);

// The titles of every step, following Next to the end.
async function walk(page) {
  const titles = [];
  for (;;) {
    titles.push(await page.locator("#tourTitle").textContent());
    // The highlighted control is shown and not covered by the note.
    const overlap = await page.evaluate(() => {
      const t = document.querySelector(".tour-target").getBoundingClientRect();
      const p = document.querySelector(".tour-pop").getBoundingClientRect();
      const inside = p.left >= 0 && p.top >= 0 && p.right <= innerWidth && p.bottom <= innerHeight;
      const covers = p.left < t.right && t.left < p.right && p.top < t.bottom && t.top < p.bottom;
      return { inside, covers, big: t.height > innerHeight / 2 };
    });
    expect(overlap.inside).toBe(true);
    if (!overlap.big) expect(overlap.covers).toBe(false);
    // The spotlight frames the control (once it has moved there), and the
    // page under it is inert.
    await expect
      .poll(() =>
        page.evaluate(() => {
          const t = document.querySelector(".tour-target").getBoundingClientRect();
          const s = document.querySelector(".tour-spot").getBoundingClientRect();
          return { frames: s.left <= t.left && s.top <= t.top && s.right >= t.right && s.bottom >= t.bottom && s.width - t.width <= 16 && s.height - t.height <= 16, inert: document.querySelector("main").inert && document.querySelector(".topbar").inert };
        })
      )
      .toEqual({ frames: true, inert: true });
    const next = page.locator("#tourNext");
    if ((await next.textContent()) === "Done") {
      await next.click();
      break;
    }
    await next.click();
  }
  return titles;
}

test.describe("tutorial", () => {
  test("a first visit offers the tutorial without taking focus; Not now is remembered; Tutorial replays it", async ({ page }) => {
    await freshPage(page, { tour: null });
    await expect(offer(page)).toBeVisible();
    await expect(offer(page)).toContainText("The tutorial shows you around the workspace.");
    // No focus taken, and typing carries on undisturbed.
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int a = 1;");
    await expect(page.locator("#codeInput")).toBeFocused();
    await expect(page.locator(".tour-pop")).toBeHidden();
    expect(await storedOffer(page)).toBeNull();
    await offer(page).getByRole("button", { name: "Not now" }).click();
    await expect(offer(page)).toBeHidden();
    expect(JSON.parse(await storedOffer(page))).toEqual({ offer: "dismissed" });
    // Not offered again, after a reload or a visit elsewhere.
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await expect(offer(page)).toBeHidden();
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await expect(offer(page)).toBeHidden();
    // Replay from the top bar (shown in the workspace only).
    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    await expect(pop(page)).toBeVisible();
    await expect(page.locator("#tourCount")).toHaveText(/^Step 1 of \d+$/);
    await page.getByRole("button", { name: "Close tutorial" }).click();
    await expect(pop(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Tutorial", exact: true })).toBeFocused();
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await expect(page.getByRole("button", { name: "Tutorial", exact: true })).toBeHidden();
  });

  test("Start tutorial: steps with Back, Next, a count and Escape; focus returns; nothing in the workspace changes", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await freshPage(page, { tour: null });
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").fill("name = input()\nprint(name)");
    await fillProgramInput(page, "Ana");
    await page.locator("#outputToggle").click();
    // Let the typing's autosave land first, so only the tour could change it.
    await expect.poll(() => page.evaluate(() => localStorage.getItem("iseecode.documents.v1"))).not.toBeNull();
    const before = await page.evaluate(() => ({ code: document.querySelector("#codeInput").value, input: document.querySelector("#programInput").value, language: document.querySelector("#currentLanguage").textContent, output: document.querySelector("#outputContent").textContent, docs: localStorage.getItem("iseecode.documents.v1") }));
    await offer(page).getByRole("button", { name: "Start tutorial" }).click();
    expect(JSON.parse(await storedOffer(page))).toEqual({ offer: "taken" });
    await expect(offer(page)).toBeHidden();
    await expect(page.locator("#tourTitle")).toBeFocused();
    await expect(page.locator("#tourCount")).toHaveText("Step 1 of 9");
    await expect(page.locator("#tourBack")).toBeDisabled();
    // Keyboard: Tab reaches Next (Back is unavailable on step 1), Enter;
    // Back returns.
    await page.keyboard.press("Tab");
    await expect(page.locator("#tourNext")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("#tourCount")).toHaveText("Step 2 of 9");
    await expect(page.locator("#tourNext")).toBeFocused();
    await page.locator("#tourBack").click();
    await expect(page.locator("#tourCount")).toHaveText("Step 1 of 9");
    await expect(page.locator("#tourNext")).toBeFocused();
    // Escape closes and focus returns to the Tutorial button (the offer
    // that started it is gone).
    await page.keyboard.press("Escape");
    await expect(page.locator(".tour-pop")).toBeHidden();
    await expect(page.getByRole("button", { name: "Tutorial", exact: true })).toBeFocused();
    // The whole tour for Python, then nothing changed.
    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    const titles = await walk(page);
    // INTERACTIVE-INPUT: Python asks in Output while it runs.
    expect(titles).toEqual(["Language", "Documents", "Editor", "Live meaning", "Explain", "Run and Output", "Answering questions", "Save and Download", "Lessons and Help"]);
    await expect(page.locator(".tour-pop")).toBeHidden();
    await expect(page.locator(".tour-target")).toHaveCount(0);
    const after = await page.evaluate(() => ({ code: document.querySelector("#codeInput").value, input: document.querySelector("#programInput").value, language: document.querySelector("#currentLanguage").textContent, output: document.querySelector("#outputContent").textContent, docs: localStorage.getItem("iseecode.documents.v1") }));
    expect(after).toEqual(before);
    // No runtime was downloaded.
    expect(requests.filter((u) => u.includes("/ui/vendor/"))).toEqual([]);
    expect(await page.evaluate(() => window.__iseecode.runners.python.loaded)).toBeFalsy();
  });

  for (const [label, expected] of [
    ["C++", ["Language", "Documents", "Editor", "Live meaning", "Explain", "Running code", "Save and Download", "Lessons and Help"]],
    ["JavaScript", ["Language", "Documents", "Editor", "Live meaning", "Explain", "Run and Output", "Save and Download", "Lessons and Help"]],
    ["C#", ["Language", "Documents", "Editor", "Live meaning", "Explain", "Run and Output", "Program input", "Save and Download", "Lessons and Help"]],
  ]) {
    test(`${label}: the tour follows the language's real controls`, async ({ page }) => {
      await freshPage(page);
      if (label !== "C++") await selectLanguage(page, label);
      await page.getByRole("button", { name: "Tutorial", exact: true }).click();
      if (label === "C++") {
        await page.locator("#tourNext").click();
        for (let i = 0; i < 4; i++) await page.locator("#tourNext").click();
        await expect(page.locator("#tourTitle")).toHaveText("Running code");
        await expect(page.locator("#tourText")).toContainText("C++ can't be run yet");
        await expect(page.locator(".tour-target")).toHaveId("runUnavailable");
        await page.locator("#tourClose").click();
        await page.getByRole("button", { name: "Tutorial", exact: true }).click();
      }
      expect(await walk(page)).toEqual(expected);
    });
  }

  test("reduced motion, resizing, route changes and blocked storage", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    // Storage that throws: the app works, the offer appears, and answering
    // it hides it for this page.
    await page.addInitScript(() => {
      if (window.top !== window) return;
      Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } });
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto("/#/workspace");
    await expect(page.locator("#liveView")).toContainText("Meaning follows the line");
    await expect(offer(page)).toBeVisible();
    await offer(page).getByRole("button", { name: "Start tutorial" }).click();
    await expect(pop(page)).toBeVisible();
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    // Resizing keeps the note on screen and beside its control.
    await page.setViewportSize({ width: 900, height: 700 });
    await page.locator("#tourNext").click();
    const placed = await page.locator(".tour-pop").boundingBox();
    expect(placed.x).toBeGreaterThanOrEqual(0);
    expect(placed.x + placed.width).toBeLessThanOrEqual(900);
    // The page is inert while the tutorial is open, so the header can't be
    // used; leaving the workspace another way (the address, Back) closes the
    // tutorial; coming back, nothing is left over.
    await expect(page.getByRole("button", { name: "Help", exact: true }).click({ timeout: 1000 })).rejects.toThrow();
    await page.evaluate(() => (location.hash = "#/help"));
    await expect(page.locator('[data-view="help"]')).toBeVisible();
    await expect(page.locator(".tour-pop")).toBeHidden();
    await expect(page.locator(".tour-shade")).toBeHidden();
    expect(await page.evaluate(() => [...document.body.children].some((el) => el.inert))).toBe(false);
    await expect(page.locator(".tour-target")).toHaveCount(0);
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await expect(offer(page)).toBeHidden();
    // Help's entry starts it too.
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await page.getByRole("button", { name: "Start the tutorial" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(pop(page)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("spotlight: the page is dimmed and inert round the control, follows scrolling and resizing, and is released on close", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    const shade = page.locator(".tour-shade");
    await expect(shade).toBeVisible();
    // The dimming covers the window, outside a clear frame on the control.
    const dim = await page.evaluate(() => getComputedStyle(document.querySelector(".tour-spot")).boxShadow);
    expect(dim).toMatch(/rgba\(\d+, \d+, \d+, 0\.\d+\)/);
    // The page can't be used meanwhile: clicking the editor does nothing,
    // and Tab stays in the note.
    await page.locator("#editorRoot").click({ force: true, position: { x: 200, y: 100 } });
    await expect(page.locator("#codeInput")).not.toBeFocused();
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => document.querySelector(".tour-pop").contains(document.activeElement))).toBe(true);
    }
    // Resizing and scrolling move the frame with its control.
    await page.locator("#tourNext").click();
    await page.locator("#tourNext").click();
    await page.setViewportSize({ width: 1100, height: 650 });
    await expect.poll(() => page.evaluate(() => {
      const t = document.querySelector(".tour-target").getBoundingClientRect();
      const s = document.querySelector(".tour-spot").getBoundingClientRect();
      return Math.round(t.left - s.left) + "," + Math.round(t.top - s.top);
    })).toBe("6,6");
    // Escape exits: nothing dimmed or inert, and focus goes back.
    await page.keyboard.press("Escape");
    await expect(shade).toBeHidden();
    expect(await page.evaluate(() => [...document.body.children].some((el) => el.inert))).toBe(false);
    await expect(page.getByRole("button", { name: "Tutorial", exact: true })).toBeFocused();
    await page.locator("#codeInput").click();
    await expect(page.locator("#codeInput")).toBeFocused();
  });

  test("the offer and an open step pass the automated accessibility checks in both themes", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await freshPage(page, { tour: null });
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => window.__iseecode.preferences.set({ theme: t }), theme);
      if (theme === "light") {
        const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        expect(result.violations.map((v) => v.id), "offer").toEqual([]);
        await offer(page).getByRole("button", { name: "Start tutorial" }).click();
      }
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      expect(result.violations.map((v) => v.id), theme).toEqual([]);
    }
  });
});
