// K1 verification: switching the Kiddy palette never touches a running
// program or its output. Real Pyodide; listed in RUNTIME_SPECS.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";

test.describe.configure({ mode: "default", timeout: 120000 });

const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running']):not([data-state='preparing'])";
async function mode(page, name) {
  await page.locator("#navModesBtn").click();
  await page.locator(`[data-nav-mode="${name}"]`).click();
}

test("a running program continues through Kid and Normal, and its output stays", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await freshPage(page);
  await selectLanguage(page, "Python");
  await page.locator("#codeInput").fill('import time\nprint("Start")\ntime.sleep(0.6)\nprint("Hello!")');
  await page.locator("#runBtn").click();
  await expect(page.locator("#runStatus[data-state='running']")).toBeAttached({ timeout: 60000 });
  await mode(page, "kiddy");
  await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
  await mode(page, "normal");
  await mode(page, "kiddy");
  await page.locator(FINAL).waitFor({ timeout: 60000 });
  await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "succeeded");
  await expect(page.locator("#runOutput")).toHaveText("Start\nHello!\n");
  const status = await page.locator("#outputContent").textContent();
  await mode(page, "normal");
  await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
  expect(await page.locator("#outputContent").textContent()).toBe(status);
  await expect(page.locator("#runBtn")).toHaveText("Run");
  expect(errors).toEqual([]);
});
