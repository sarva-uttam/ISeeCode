import { test, expect } from "@playwright/test";

async function open(page, { theme = "light", contrast = "standard", preview = true } = {}) {
  await page.addInitScript(({ theme, contrast }) => {
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme, contrast, motion: "reduce" }));
    localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
  }, { theme, contrast });
  await page.goto(`/${preview ? "?palette=kiddy" : ""}#/workspace`);
  await expect(page.locator("#codeInput")).toBeVisible();
}
async function mode(page, name) {
  await page.locator("#navModesBtn").click();
  await page.locator(`[data-nav-mode="${name}"]`).click();
}

for (const theme of ["light", "dark"]) {
  test(`Kiddy ${theme} palette uses the real workspace and leaves source and settings intact`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await open(page, { theme });
    const editor = page.locator("#codeInput");
    await editor.fill('int age = 5;');
    await page.locator("#explainBtn").click();
    await expect(page.locator("#detailView")).toBeVisible();
    const snapshot = () => page.evaluate(() => {
      const input = document.getElementById("codeInput");
      return {
        prefs: localStorage.getItem("iseecode.prefs.v1"),
        selection: [input.selectionStart, input.selectionEnd],
        explanation: document.getElementById("detailView").textContent,
      };
    });
    const before = await snapshot();
    await mode(page, "normal");
    await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
    await expect(page.locator("#kiddyPaletteLabel")).toBeHidden();
    await mode(page, "kiddy");
    await expect(page.locator("#kiddyPaletteLabel")).toBeVisible();
    await expect(editor).toHaveValue('int age = 5;');
    await expect(page.locator("#detailView")).toBeVisible();
    const after = await snapshot();
    expect(after).toEqual(before);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
    await expect(editor).toHaveValue('int age = 5;');
    expect(errors).toEqual([]);
  });

  test(`Kiddy ${theme} keeps Home and high-contrast colours independent`, async ({ page }) => {
    await open(page, { theme, contrast: "high", preview: false });
    const colours = () => page.locator("body").evaluate(el => {
      const s = getComputedStyle(el);
      return ["--bg", "--surface", "--text", "--primary", "--focus"].map(k => s.getPropertyValue(k).trim());
    });
    const normalHigh = await colours();
    await mode(page, "kiddy");
    expect(await colours()).toEqual(normalHigh);
    await page.locator(".brand").click();
    await expect(page.locator("body")).toHaveAttribute("data-current-view", "home");
    await expect(page.locator("#kiddyPaletteLabel")).toBeHidden();
    const homeColours = await colours();
    await mode(page, "pro");
    await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
    expect(await colours()).toEqual(homeColours);
  });
}

test("the palette fits narrow screens and keeps keyboard focus visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await expect(page.locator("#kiddyPaletteLabel")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator("#codeInput").focus();
  await expect(page.locator("#codeInput")).toBeFocused();
  await expect(page.locator("#learningPanel")).toBeVisible();
});
