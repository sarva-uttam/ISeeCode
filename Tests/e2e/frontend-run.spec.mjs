// FRONTEND-FINAL-A: the Output drawer while programs run (a runtime spec:
// one file at a time per engine, see playwright.config.mjs).
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, fillProgramInput } from "./helpers.mjs";

const FINAL = '#runStatus:not([data-state="starting"]):not([data-state="loading"]):not([data-state="running"]):not([data-state="compiling"]):not([data-state="preparing"])';

async function setCode(page, code) {
  await page.locator("#codeInput").fill(code);
}

test.describe("Run and the Output drawer", () => {
  test("Run opens the drawer; collapsing it keeps the run and its result; Stop stays reachable; a new Run reopens it", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    const toggle = page.locator("#outputToggle");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await setCode(page, 'console.log("one");');
    await page.locator("#runBtn").click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "succeeded", { timeout: 60000 });
    await expect(page.locator("#runOutput")).toHaveText("one\n");

    // An endless loop: collapse while it runs; Stop is still in the toolbar.
    await setCode(page, "while (true) {}");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await toggle.click();
    await expect(page.locator("#outputBody")).toBeHidden();
    await expect(page.locator("#runBtn")).toBeVisible();
    await expect(page.locator("#outputSummary")).toContainText(/Running|Loading/);
    // The run finishes (2 s limit) without reopening the drawer.
    await expect(page.locator("#runBtn")).toHaveText("Run", { timeout: 30000 });
    await expect(page.locator("#outputBody")).toBeHidden();
    await expect(page.locator("#outputSummary")).toContainText("Stopped");
    // The result is kept.
    await toggle.click();
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "timeout");

    // Editing marks the result in the collapsed header too.
    await toggle.click();
    await page.locator("#codeInput").press("End");
    await page.keyboard.insertText(" ");
    await expect(page.locator("#outputSummary")).toContainText("(out of date)");

    // A new Run opens it again.
    await setCode(page, 'console.log("two");');
    await page.locator("#runBtn").click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#runOutput")).toHaveText("two\n", { timeout: 60000 });
  });

  test("Python: input typed through the collapsed header reaches the program; the drawer opens for loading and the result", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await setCode(page, 'print("Hello,", input())');
    await fillProgramInput(page, "Ana");
    await page.locator("#outputToggle").click();
    await expect(page.locator("#outputBody")).toBeHidden();
    await expect(page.locator("#inputIndicator")).toBeVisible();
    await page.locator("#runBtn").click();
    await expect(page.locator("#outputBody")).toBeVisible();
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "succeeded", { timeout: 90000 });
    await expect(page.locator("#runOutput")).toHaveText("Hello, Ana\n");
    // Input is unchanged by the run, and stays out of the header.
    await expect(page.locator("#programInput")).toHaveValue("Ana");
    await expect(page.locator(".drawer-head")).not.toContainText("Ana");
  });
});
