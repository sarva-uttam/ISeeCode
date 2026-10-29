// R7 final desktop integration review: high contrast (Settings >
// Accessibility > Contrast), one palette across the views, the vector logo
// and icon. Token contrast itself is measured in Tests/unit/core.test.mjs.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { freshPage } from "./helpers.mjs";

const PREFS = "iseecode.prefs.v1";
const bodyBg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

async function openSettings(page) {
  await page.locator(".topbar").getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.locator('[data-view="settings"] h1')).toHaveText("Settings");
}

test.describe("high contrast", () => {
  test("Settings > Accessibility > Contrast: Follow system by default; High applies at once, everywhere, and is kept; Reset returns to the default", async ({ page }) => {
    await freshPage(page, { [PREFS]: JSON.stringify({ theme: "light" }) });
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "standard");
    await openSettings(page);
    const group = page.getByRole("group", { name: "Contrast" });
    await expect(group.getByRole("radio")).toHaveCount(3);
    await expect(group.getByRole("radio", { name: "Follow system" })).toBeChecked();
    // It sits under Accessibility, after Motion.
    expect(await group.evaluate((el) => el.closest(".settings-section")?.querySelector("h2")?.textContent)).toBe("Accessibility");
    await group.getByRole("radio", { name: "High" }).check();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
    expect(await bodyBg(page)).toBe("rgb(246, 246, 244)");
    for (const view of ["Workspace", "Lessons", "Help", "Profile"]) {
      await page.locator(".topbar").getByRole("button", { name: view, exact: true }).click();
      expect(await page.evaluate(() => getComputedStyle(document.body).color), view).toBe("rgb(0, 0, 0)");
    }
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
    await openSettings(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Reset settings" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "standard");
  });

  test("Follow system uses High when the device asks for more contrast, and follows its changes", async ({ page, browserName }) => {
    await page.emulateMedia({ contrast: "more" });
    await freshPage(page);
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
    expect(await bodyBg(page)).toBe("rgb(0, 0, 0)");
    await page.emulateMedia({ contrast: "no-preference" });
    // Chromium reports the change to the page at once; Firefox's emulation
    // doesn't fire a change event, so there it shows on the next load.
    if (browserName === "firefox") await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "standard");
  });

  test("a saved High applies before the application script runs (no flash)", async ({ page }) => {
    await freshPage(page, { [PREFS]: JSON.stringify({ theme: "dark", contrast: "high" }) });
    await page.route("**/ui/js/app.js", (route) => route.abort());
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-contrast", "high");
    expect(await bodyBg(page)).toBe("rgb(0, 0, 0)");
  });

  for (const theme of ["light", "dark"]) {
    test(`${theme}: no accessibility violations on any view in high contrast`, async ({ page }) => {
      test.setTimeout(90000);
      await freshPage(page, { [PREFS]: JSON.stringify({ theme, contrast: "high", motion: "reduce" }) });
      await page.locator("#codeInput").fill('price = 4\nif price > 3:\n    print("big")');
      const check = async (label) => {
        const violations = (await new AxeBuilder({ page }).exclude(".journey-canvas").analyze()).violations.map((v) => `${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target).join(", ")}`);
        expect(violations, label).toEqual([]);
      };
      await check("workspace");
      for (const [button, label] of [["Lessons", "lessons"], ["Help", "help"], ["Profile", "profile"], ["Settings", "settings"]]) {
        await page.locator(".topbar").getByRole("button", { name: button, exact: true }).click();
        await page.waitForTimeout(150);
        await check(label);
      }
      await page.getByRole("link", { name: "ISeeCode home" }).click();
      await expect(page.locator('[data-view="home"]')).toBeVisible();
      await check("home");
    });
  }
});

test.describe("one app", () => {
  test("Light: every view but Home shares the warm page and header; Home keeps its own", async ({ page }) => {
    await freshPage(page, { [PREFS]: JSON.stringify({ theme: "light" }) });
    const header = () => page.evaluate(() => getComputedStyle(document.querySelector(".topbar")).backgroundColor);
    const seen = new Set();
    for (const view of ["Workspace", "Lessons", "Help", "Profile", "Settings"]) {
      await page.locator(".topbar").getByRole("button", { name: view, exact: true }).click();
      seen.add(`${await bodyBg(page)} | ${await header()}`);
    }
    expect([...seen]).toEqual(["rgb(239, 235, 227) | rgb(243, 239, 232)"]);
    await page.getByRole("link", { name: "ISeeCode home" }).click();
    expect(await bodyBg(page)).toBe("rgb(231, 225, 215)");
  });

  test("the logo and tab icon are the traced vectors, sharp at any size; the PNGs remain as a fallback icon", async ({ page }) => {
    await freshPage(page);
    for (const theme of ["dark", "light"]) {
      const logo = page.locator(`.topbar .brand-logo--${theme}`);
      await expect(logo).toHaveAttribute("src", `assets/iseecode-logo-${theme}.svg`);
      expect(await logo.evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    }
    const box = await page.locator(".brand-logo--dark").boundingBox();
    expect(box.height / box.width).toBeCloseTo(109 / 640, 2);
    const icons = await page.locator('link[rel="icon"]').evaluateAll((els) => els.map((el) => [el.getAttribute("href"), el.getAttribute("type")]));
    expect(icons).toEqual([["assets/iseecode-icon.svg", "image/svg+xml"], ["assets/iseecode-icon.png", "image/png"]]);
    for (const [href] of icons) expect((await page.request.get(href)).ok()).toBe(true);
  });
});
