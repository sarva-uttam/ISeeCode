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

  // R4: one run at a time. Switching documents cancels a run through the
  // runner's cancellation, and its late result can't land in the document
  // now shown; each document keeps its own finished output and freshness.
  test("switching documents cancels a run; its result never lands in another document, and each keeps its own output", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await setCode(page, 'console.log("A done");');
    await page.locator("#runBtn").click();
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "succeeded", { timeout: 60000 });

    await page.locator("#newDocBtn").click();
    await expect(page.locator("#runNote")).toBeVisible();
    await setCode(page, 'console.log("B started");\nwhile (true) {}');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runOutput")).toContainText("B started", { timeout: 30000 });
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#runOutput")).toHaveText("A done\n");
    await expect(page.locator(".run-stale")).toBeHidden();
    await expect(page.locator("#runBtn")).toHaveText("Run");
    // Well past B's 2 s limit: nothing from B arrives here.
    await page.waitForTimeout(3000);
    await expect(page.locator("#runOutput")).toHaveText("A done\n");
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "succeeded");

    await page.locator(".doc-tab").nth(1).click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "interrupted");
    await expect(page.locator("#runStatus")).toContainText("You switched to another document while this program was running");
    await expect(page.locator("#runOutput")).toHaveCount(0);

    // Back in A, an edit marks its kept output as from older code.
    await page.locator(".doc-tab").first().click();
    await page.locator("#codeInput").focus();
    await page.keyboard.press("End");
    await page.keyboard.insertText(" ");
    await expect(page.locator(".run-stale")).toBeVisible();
    await expect(page.locator(".run-stale")).toContainText("The code has changed since this run.");
  });

  // R5: Home is a view like Help: going there doesn't stop a run (only
  // switching documents does), and the result is there on return.
  test("going Home while a program runs leaves it running; Home says so and the result is kept", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await setCode(page, 'console.log("start");\nconst t = Date.now();\nwhile (Date.now() - t < 1500) {}\nconsole.log("end");');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runOutput")).toContainText("start", { timeout: 30000 });
    await page.locator(".brand").click();
    await expect(page.locator("#homeContinue")).toContainText("Program running");
    await page.waitForTimeout(2000);
    await page.locator('[data-view="home"]').getByRole("link", { name: "Open workspace" }).click();
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "succeeded", { timeout: 30000 });
    await expect(page.locator("#runOutput")).toHaveText("start\nend\n");
    await page.locator(".brand").click();
    await expect(page.locator("#homeContinue")).not.toContainText("Program running");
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
