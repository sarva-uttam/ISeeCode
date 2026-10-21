import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, liveMeaning } from "./helpers.mjs";

test.describe("navigation and language", () => {
  // R1: Workspace, Lessons and Help in the main navigation; the language,
  // Settings and Profile at the right of the header.
  test("UX-01: primary navigation is exactly Workspace, Lessons, Help; then language, Settings and Profile", async ({ page }) => {
    await freshPage(page);
    const labels = await page.locator('nav[aria-label="Main"] .nav-btn').allTextContents();
    expect(labels.map((l) => l.trim())).toEqual(["Workspace", "Lessons", "Help"]);
    const utilities = await page.locator(".topbar-utilities button").evaluateAll((els) => els.map((el) => el.id || el.getAttribute("aria-label")));
    expect(utilities).toEqual(["languagesBtn", "Settings", "Profile"]);
    await expect(page.getByRole("button", { name: /History/i })).toHaveCount(0);
  });

  test("LANG-01: Languages offers four languages with visible selection and keyboard control", async ({ page }) => {
    await freshPage(page);
    const button = page.getByRole("button", { name: /^Language / });
    await button.focus();
    await page.keyboard.press("Enter");
    const options = page.getByRole("menuitemradio");
    await expect(options).toHaveCount(4);
    expect((await options.allTextContents()).map((t) => t.replace("(selected)", "").trim())).toEqual(["C++", "Python", "JavaScript", "C#"]);
    await expect(page.getByRole("menuitemradio", { name: /C\+\+/ })).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
    await expect(page.locator("body")).toHaveAttribute("data-language", "python");
    await expect(button).toBeFocused();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(page.locator("#languagesMenu")).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("LANG-02: switching language keeps the draft and re-explains it in the new language", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await expect(liveMeaning(page)).toHaveText("Creates a whole-number variable called age, starting at 45.");
    await selectLanguage(page, "JavaScript");
    await expect(page.locator("#codeInput")).toHaveValue("int age = 45;");
    await expect(page.locator("#liveView .state-badge")).toHaveText("Not covered yet");
    await expect(liveMeaning(page)).toContainText("doesn't look like JavaScript");
  });

  test("LANG-03/LANG-04: a Python snippet in C++ gets a mismatch note and an explicit switch offer", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, 'def greet(name):\n    print("Hi", name)');
    await page.locator("#codeInput").evaluate((el) => { el.setSelectionRange(2, 2); document.dispatchEvent(new Event("selectionchange")); });
    await expect(liveMeaning(page)).toContainText("doesn't look like C++");
    await expect(page.locator("#suggestion")).toContainText("This looks like Python. Switch to Python?", { timeout: 4000 });

    await page.getByRole("button", { name: "Keep C++" }).click();
    await expect(page.locator("#suggestion")).toBeHidden();
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    await expect(page.locator("#codeInput")).toHaveValue('def greet(name):\n    print("Hi", name)');

    await page.locator("#fileInput").setInputFiles({ name: "a.cpp", mimeType: "text/plain", buffer: Buffer.from('def greet(name):\n    print("Hi", name)') });
    await expect(page.locator("#suggestion")).toContainText("Switch to Python?");
    await page.getByRole("button", { name: "Switch to Python" }).click();
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
    await page.locator("#codeInput").evaluate((el) => { el.setSelectionRange(2, 2); document.dispatchEvent(new Event("selectionchange")); });
    await expect(liveMeaning(page)).toHaveText("Defines a function called greet. It takes name as a parameter.");
  });

  test("TERM-09: each language has its own identity; actions and focus keep one colour", async ({ page }) => {
    await freshPage(page);
    const identities = {};
    const actions = new Set();
    for (const label of ["C++", "Python", "JavaScript", "C#"]) {
      await selectLanguage(page, label);
      identities[label] = await page.locator("#languagesBtn .language-swatch").evaluate((el) => getComputedStyle(el).backgroundColor);
      // The primary action (Run, or Explain for C++) keeps one colour.
      const primary = label === "C++" ? "#explainBtn" : "#runBtn";
      actions.add(await page.locator(primary).evaluate((el) => `${getComputedStyle(el).backgroundColor} ${getComputedStyle(document.body).getPropertyValue("--focus")}`));
      await expect(page.locator("#currentLanguage")).toHaveText(label);
    }
    expect(new Set(Object.values(identities)).size).toBe(4);
    expect(actions.size).toBe(1);
  });

  test("Help explains Run, storage and generated coverage", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Help" }).click();
    await expect(page.locator('[data-view="help"]')).toContainText("Explain and Run do different things");
    await page.getByRole("button", { name: "Explain and Run", exact: true }).click();
    await expect(page.locator('[data-topic="explain-run"]')).toContainText("Explain and Run are different");
    await page.getByRole("button", { name: "Saving your work", exact: true }).click();
    await expect(page.locator('[data-topic="saving"]')).toContainText("only in this browser");
    await page.getByRole("button", { name: "Language support", exact: true }).click();
    await expect(page.locator(".coverage-language")).toHaveCount(4);
    await page.locator('.coverage-language[data-language="python"] summary').click();
    await expect(page.locator('.coverage-language[data-language="python"] .coverage-table')).toContainText("for i in range(3):");
  });
});

test.describe("execution boundary", () => {
  test("RUN-01: Run reports unavailability truthfully and loads no runtime", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await freshPage(page);
    await typeCode(page, 'cout << "Hi";');
    // FRONTEND-FINAL-A: C++ shows no Run button (nothing that looks runnable)
    // and no Output drawer; a short note says why, and Explain is primary.
    await expect(page.getByRole("button", { name: "Run", exact: true })).toHaveCount(0);
    await expect(page.locator("#runUnavailable")).toBeVisible();
    await expect(page.locator("#runUnavailable")).toHaveText("C++ execution is not available yet");
    await expect(page.locator("#outputDrawer")).toBeHidden();
    await expect(page.locator("#explainBtn")).toHaveClass(/primary-btn/);
    expect(requests.some((u) => u.includes("vi_wasm"))).toBe(false);
  });
});

test.describe("safe rendering", () => {
  test("RUN-04/TERM-03: learner text containing HTML is shown literally everywhere", async ({ page }) => {
    await freshPage(page);
    const payload = 'cout << "<img src=x onerror=window.__pwned=1>";';
    await typeCode(page, payload);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-item .walk-code")).toHaveText(payload);
    await expect(page.locator("#liveView")).toBeHidden();
    // The only images on the page are the header logo (one per theme); no
    // learner text became one.
    expect(await page.locator("img:not(.brand-logo)").count()).toBe(0);
    expect(await page.locator("img").count()).toBe(2);
    expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
    const overlay = await page.locator("#codeOverlay code").textContent();
    expect(overlay.trimEnd()).toBe(payload);
  });

  test("TERM-03: hovering an explanation reference highlights the same token in the editor", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await page.locator('#liveView .component[data-part="1"]').hover();
    await expect(page.locator("#codeOverlay .tok.is-linked")).toHaveText("age");
    const roles = await page.locator("#codeOverlay .tok").evaluateAll((els) => els.map((e) => [e.textContent, e.className.match(/role-(\w+)/)[1]]));
    expect(roles).toEqual([["int", "type"], ["age", "identifier"], ["=", "operator"], ["45", "literal"], [";", "delimiter"]]);
  });
});

test.describe("editor keyboard", () => {
  test("UX-05: one handler owns Tab, Enter and closing braces", async ({ page }) => {
    await freshPage(page);
    await page.locator("#codeInput").click();
    await page.keyboard.type("int main() {");
    await page.keyboard.press("Enter");
    await page.keyboard.type("return 0;");
    await page.keyboard.press("Enter");
    await page.keyboard.type("}");
    await expect(page.locator("#codeInput")).toHaveValue("int main() {\n    return 0;\n}");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.type("x");
    await expect(page.locator("#codeInput")).toHaveValue("int main() {\n    return 0;\n}\n    x");
    // Undo still works after programmatic indentation.
    await page.keyboard.press("Control+z");
    await expect(page.locator("#codeInput")).not.toHaveValue("int main() {\n    return 0;\n}\n    x");
  });

  test("Python Enter indents after a colon", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.type("if x:");
    await page.keyboard.press("Enter");
    await page.keyboard.type("pass");
    await expect(page.locator("#codeInput")).toHaveValue("if x:\n    pass");
  });

  test("Escape then Tab leaves the editor; Ctrl+Enter explains", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    const focusedId = await page.evaluate(() => document.activeElement.id);
    expect(focusedId).not.toBe("codeInput");
    await page.locator("#codeInput").focus();
    await page.keyboard.press("Control+Enter");
    await expect(page.locator("#detailView")).toBeVisible();
  });

  test("font size changes keep overlay and caret aligned", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;\nage = 46;");
    // FRONTEND-FINAL-A: code text size is set in Settings only.
    await page.evaluate(() => window.__iseecode.preferences.set({ fontSize: 22 }));
    await expect(page.locator("#codeInput")).toHaveCSS("font-size", "22px");
    const metrics = await page.evaluate(() => {
      const ta = document.getElementById("codeInput");
      const ov = document.getElementById("codeOverlay");
      const a = getComputedStyle(ta);
      const b = getComputedStyle(ov);
      return [a.fontSize, b.fontSize, a.lineHeight, b.lineHeight, a.paddingTop, b.paddingTop, a.paddingLeft, b.paddingLeft];
    });
    expect(metrics[0]).toBe("22px");
    expect(metrics[0]).toBe(metrics[1]);
    expect(metrics[2]).toBe(metrics[3]);
    expect(metrics[4]).toBe(metrics[5]);
    expect(metrics[6]).toBe(metrics[7]);
  });
});
