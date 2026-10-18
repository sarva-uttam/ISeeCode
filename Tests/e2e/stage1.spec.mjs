// Stage 1: explanation stability and language isolation, with no console
// errors anywhere in the workflow.
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, setCaret, liveMeaning } from "./helpers.mjs";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function explainAndBack(page) {
  await page.getByRole("button", { name: "Explain", exact: true }).click();
  await expect(page.locator("#detailView")).toBeVisible();
}

test.describe("stage 1", () => {
  test("C++ program: Explain shows every construct with its source line", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await typeCode(page, '#include <iostream>\nusing namespace std;\n\nint main() {\n    int age = 45;\n    cout << "Age: " << age << endl;\n    return 0;\n}');
    await explainAndBack(page);
    await expect(page.locator(".walk-item")).toHaveCount(7);
    const card = (code) => page.locator(".walk-item").filter({ has: page.locator(".walk-code", { hasText: new RegExp(`^${code}$`) }) });
    await expect(card("int age = 45;")).toContainText("Line 5");
    await expect(card("return 0;")).toContainText("Line 7");
    expect(errors).toEqual([]);
  });

  for (const [label, source, meaning] of [
    ["Python", "age = 45", /age/],
    ["JavaScript", "let age = 45;", /age/],
    ["C#", "int age = 45;", /age/],
  ]) {
    test(`${label}: the selected language's catalogue explains its own code`, async ({ page }) => {
      const errors = trackErrors(page);
      await freshPage(page);
      await selectLanguage(page, label);
      await typeCode(page, source);
      await expect(page.locator("#liveView .state-badge")).not.toHaveText("Not covered yet");
      await expect(liveMeaning(page)).toHaveText(meaning);
      const ids = await page.evaluate(() => window.__iseecode.analysis.results.map((r) => r.entryId));
      const prefix = { Python: "python.", JavaScript: "javascript.", "C#": "csharp." }[label];
      expect(ids.length).toBeGreaterThan(0);
      for (const id of ids) expect(id.startsWith(prefix)).toBe(true);
      await explainAndBack(page);
      await expect(page.locator("#detailMeta")).toContainText(label);
      expect(errors).toEqual([]);
    });
  }

  test("C++ diagnostics disappear when the same code is viewed as Python", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await typeCode(page, "#include <iostream\nx = 1");
    await setCaret(page, "#include <iostream\nx = 1".length);
    await expect(page.locator(".gutter-line.has-problem")).toHaveText(["! 1"]);

    await selectLanguage(page, "Python");
    await expect(page.locator("#codeInput")).toHaveValue("#include <iostream\nx = 1");
    await expect(page.locator(".gutter-line.has-problem")).toHaveCount(0);
    await setCaret(page, 3);
    await expect(page.locator("#liveView")).not.toContainText("header");
    expect(errors).toEqual([]);
  });

  test("switching language removes the old walkthrough and re-explains the current code", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await explainAndBack(page);
    await expect(page.locator("#detailMeta")).toContainText("C++");

    await selectLanguage(page, "Python");
    await expect(page.locator("#detailView")).toBeHidden();
    await expect(page.locator("#detailBody")).toBeEmpty();
    await expect(page.locator("#codeInput")).toHaveValue("int age = 45;");
    // Explain again builds a Python walkthrough, not the earlier C++ one.
    await explainAndBack(page);
    await expect(page.locator("#detailMeta")).toContainText("Python");
    await expect(page.locator("#detailMeta")).not.toContainText("C++");
    await expect(page.locator("#staleBanner")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test("the language never changes without an explicit choice", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, 'console.log("hi");\nconst x = 1;');
    await expect(page.locator("#suggestion")).toContainText("Switch to JavaScript?", { timeout: 4000 });
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    expect(await page.evaluate(() => window.__iseecode.store.getState().languageId)).toBe("cpp");
  });

  test("empty, partial and unsupported input stay usable in every language", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    for (const label of ["C++", "Python", "JavaScript", "C#"]) {
      await selectLanguage(page, label);
      await page.locator("#codeInput").fill("");
      await explainAndBack(page);
      await expect(page.locator("#detailBody")).toContainText("There is no code to explain yet");
      await page.locator("#backToLiveBtn").click();

      for (const partial of ["if (", "x = [1, 2", "{", '"open', "@@@ ???"]) {
        await page.locator("#codeInput").fill("");
        await typeCode(page, partial);
        await expect(page.locator("#liveView .state-badge")).toBeVisible();
        await explainAndBack(page);
        await expect(page.locator(".walk-item").first()).toBeVisible();
        await page.locator("#backToLiveBtn").click();
      }
    }
    // The editor still works afterwards.
    await page.locator("#codeInput").fill("");
    await typeCode(page, "int age = 45;");
    await expect(page.locator("#codeInput")).toHaveValue("int age = 45;");
    expect(errors).toEqual([]);
  });

  test("HTML-like code is shown literally in the live and detailed views", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    const payload = 'console.log("<b>bold</b><img src=x onerror=window.__pwned=1>");';
    await typeCode(page, payload);
    await expect(page.locator("#liveView")).toContainText("<b>bold</b>");
    await explainAndBack(page);
    await expect(page.locator(".walk-item .walk-code")).toHaveText(payload);
    expect(await page.locator("#learningPanel b, #learningPanel img, #codeOverlay img").count()).toBe(0);
    expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
    expect(errors).toEqual([]);
  });

  // Stage 7B, 7D and 8B: JavaScript, Python and C# run (Tests/e2e/run.spec.mjs,
  // Tests/e2e/python-run.spec.mjs, Tests/e2e/csharp-run.spec.mjs); C++ doesn't.
  test("Run is identified as unavailable before and after clicking, in every language without a runtime", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    const run = page.getByRole("button", { name: "Run", exact: true });
    for (const label of ["C++"]) {
      await selectLanguage(page, label);
      await expect(run).toHaveAttribute("aria-disabled", "true");
      await expect(page.locator("#runNote")).toContainText(`Running ${label} code is not available yet`);
      await run.click({ force: true });
      await expect(page.locator("#outputContent")).toContainText(`Running ${label} code is not available yet.`);
      await expect(page.locator("#outputContent")).toContainText("Nothing was run");
    }
    expect(errors).toEqual([]);
  });
});
