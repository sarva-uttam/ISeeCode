// Kiddy K2: every code snapshot in the say-hello pilot gives its documented
// result in the app's own Python (Pyodide), and the two claims the script
// makes about Explain hold in the real workspace. Real runtime; listed in
// RUNTIME_SPECS.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { freshPage, selectLanguage } from "./helpers.mjs";

const lesson = JSON.parse(readFileSync(new URL("../../kid-mode/lessons/say-hello/lesson.en.json", import.meta.url), "utf8"));

test.describe.configure({ mode: "default", timeout: 300000 });

const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running']):not([data-state='preparing'])";

async function run(page, code) {
  await expect(page.locator("#runBtn")).toHaveText("Run");
  await page.locator("#codeInput").fill(code);
  await page.locator("#runBtn").click();
  const status = page.locator(FINAL);
  await status.waitFor({ timeout: 60000 });
  return {
    state: await status.getAttribute("data-state"),
    status: await status.textContent(),
    output: (await page.locator("#runOutput").textContent().catch(() => "")) || "",
  };
}

test("every pilot snapshot gives its documented result in the app's Python", async ({ page }) => {
  await freshPage(page);
  await selectLanguage(page, "Python");
  for (const source of lesson.sources) {
    const result = await run(page, source.code);
    expect(result.state, source.id).toBe(source.run.status);
    if (source.run.status === "succeeded") {
      expect(result.output, source.id).toBe(source.run.output);
      if (!source.run.output) expect(result.status).toBe("Finished. The program printed nothing.");
    } else {
      expect(result.status, source.id).toContain(source.run.errorName);
      expect(result.status, source.id).toContain(source.run.messageIncludes);
    }
  }
});

test("Explain leaves Output empty before a run, and unchanged after one", async ({ page }) => {
  await freshPage(page);
  await selectLanguage(page, "Python");
  await page.locator("#codeInput").fill('print("Hello!")');
  // demo.explain: Explain describes; Output has no result.
  await page.locator("#explainBtn").click();
  await expect(page.locator("#detailView")).toBeVisible();
  await expect(page.locator("#detailView")).toContainText("Nothing has been run");
  await expect(page.locator("#runStatus")).toHaveCount(0);
  // predict.explain-check: after a run, Explain changes nothing in Output.
  const result = await run(page, 'print("I like cats!")');
  expect(result.output).toBe("I like cats!\n");
  const before = await page.locator("#outputContent").innerHTML();
  await page.locator("#explainBtn").click();
  await expect(page.locator("#detailView")).toBeVisible();
  await page.waitForTimeout(500);
  expect(await page.locator("#outputContent").innerHTML()).toBe(before);
});
