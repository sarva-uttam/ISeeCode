import { test, expect } from "@playwright/test";
import { freshPage, typeCode } from "./helpers.mjs";

async function noHorizontalScroll(page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

test.describe("layout", () => {
  test("wide screens show editor and guidance side by side, output separate", async ({ page }) => {
    await freshPage(page);
    const editor = await page.locator(".editor-panel").boundingBox();
    const learning = await page.locator(".learning-panel").boundingBox();
    const output = await page.locator(".output-panel").boundingBox();
    expect(learning.x).toBeGreaterThan(editor.x + editor.width - 1);
    expect(Math.abs(learning.y - editor.y)).toBeLessThan(2);
    expect(output.y).toBeGreaterThan(editor.y + editor.height - 1);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    const wider = await page.locator(".learning-panel").boundingBox();
    expect(wider.width).toBeGreaterThan(learning.width);
    await expect(page.locator(".editor-panel")).toBeVisible();
  });

  for (const size of [{ width: 390, height: 844 }, { width: 768, height: 1024 }]) {
    test(`no horizontal page scroll at ${size.width}px, on every view`, async ({ page }) => {
      await page.setViewportSize(size);
      await freshPage(page);
      await typeCode(page, "int a_really_long_name_for_a_variable = 123456789;");
      await noHorizontalScroll(page);
      for (const view of ["Lessons", "Help", "Profile"]) {
        await page.getByRole("button", { name: view }).click();
        await noHorizontalScroll(page);
      }
    });
  }

  test("phone: detailed explanation becomes a reading view with a way back", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await freshPage(page);
    await typeCode(page, "int a = 1;\nint b = 2;");
    await page.locator("#codeInput").evaluate((el) => el.setSelectionRange(14, 14));
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".editor-panel")).toBeHidden();
    await expect(page.locator("#detailView")).toBeVisible();
    await page.getByRole("button", { name: "Back to editing" }).click();
    await expect(page.locator(".editor-panel")).toBeVisible();
    const caret = await page.locator("#codeInput").evaluate((el) => el.selectionStart);
    expect(caret).toBe(14);
  });

  test("touch-size targets for primary controls", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await freshPage(page);
    for (const name of ["Languages", "Lessons", "Help", "Profile", "Explain", "Run"]) {
      const box = await page.getByRole("button", { name, exact: true }).boundingBox();
      expect(box.height, name).toBeGreaterThanOrEqual(40);
    }
  });
});
