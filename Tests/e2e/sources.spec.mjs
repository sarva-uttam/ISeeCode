// LANG-05: every way code arrives goes through the same pipeline: the live
// explanation, language, draft persistence and stale markers all update.
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, liveMeaning, allowClipboard, fileAction, saveCode, storedDocument } from "./helpers.mjs";

// R4: the draft is now the active stored document.
const draftOf = storedDocument;

test.describe("source pipeline", () => {
  test("typing saves a draft with its language", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await expect.poll(async () => (await draftOf(page))?.source).toBe("int age = 45;");
    expect((await draftOf(page)).languageId).toBe("cpp");
  });

  test("paste is processed like typing", async ({ page, context, browserName }) => {
    await allowClipboard(context, browserName);
    await freshPage(page);
    await page.evaluate(() => navigator.clipboard.writeText("int total = 3;"));
    await page.locator("#codeInput").click();
    await page.keyboard.press("Control+V");
    await expect(liveMeaning(page)).toHaveText("Creates a whole-number variable called total, starting at 3.");
    await expect.poll(async () => (await draftOf(page))?.source).toBe("int total = 3;");
  });

  test("upload loads the file, explains it and suggests the file's language", async ({ page }) => {
    await freshPage(page);
    await page.locator("#fileInput").setInputFiles({ name: "hello.py", mimeType: "text/x-python", buffer: Buffer.from('name = input("Name? ")\n') });
    await expect(page.locator("#codeInput")).toHaveValue('name = input("Name? ")\n');
    await expect(page.locator("#suggestion")).toContainText("hello.py looks like a Python file. Switch to Python?");
    // Still C++ until the learner chooses: no Python explanation leaks in.
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
    await expect(page.locator("#liveView")).not.toContainText("stores the typed text");
    await expect.poll(async () => (await draftOf(page))?.source).toBe('name = input("Name? ")\n');
    await page.getByRole("button", { name: "Switch to Python" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await page.locator("#codeInput").evaluate((el) => { el.setSelectionRange(0, 0); document.dispatchEvent(new Event("selectionchange")); });
    await expect(liveMeaning(page)).toHaveText('When the program runs, shows "Name? ", reads a line the user types and stores it as text (a str) in name.');
    await expect.poll(async () => (await draftOf(page))?.languageId).toBe("python");
  });

  // WORKSPACE-HELP-REFINEMENT: the workspace has no example menu; an
  // example comes from Lessons (the empty editor links there), through the
  // same pipeline.
  test("an example from Lessons, reached from the empty editor, goes through the pipeline", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await expect(page.getByRole("button", { name: "Examples" })).toHaveCount(0);
    await page.locator("#emptyNote").getByRole("link", { name: "Lessons" }).click();
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    const code = await page.locator("#codeInput").inputValue();
    expect(code).not.toBe("");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("JavaScript");
    await expect(page.locator("#liveView .state-badge").first()).toBeVisible();
    await expect.poll(async () => (await draftOf(page))?.source).toBe(code);
  });

  test("lesson Try it loads code into the editor", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toBeVisible();
    await expect(page.locator("#codeInput")).toHaveValue("int main() {\n    int age = 45;\n    age = 46;\n    double height = 1.75;\n    return 0;\n}");
    await expect(liveMeaning(page)).toHaveText("Starts the main function, where the program begins running.");
  });

  test("UX-06: a draft is restored with its language and explanation after reload", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, "score = 10");
    await expect.poll(async () => (await draftOf(page))?.source).toBe("score = 10");
    await page.reload();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator("#codeInput")).toHaveValue("score = 10");
    await expect(page.locator("body")).toHaveAttribute("data-language", "python");
    await expect(liveMeaning(page)).toHaveText("Creates a variable called score and gives it 10.");
  });

  test("UX-02/UX-06: save in Profile, clear, reopen with language", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await typeCode(page, 'Console.WriteLine("Hi");');
    await saveCode(page, "Greeting");
    await expect(page.locator("#editorStatus")).toHaveText("Saved “Greeting” in this browser. It is listed in Profile.");
    await page.getByRole("button", { name: "Profile" }).click();
    await expect(page.locator(".storage-note")).toContainText("Stored in this browser only");
    await expect(page.locator(".saved-card")).toContainText("Greeting");
    await expect(page.locator(".saved-card .lang-chip")).toHaveText("C#");

    await page.getByRole("button", { name: "Back to editor" }).first().click();
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await selectLanguage(page, "Python");

    await page.getByRole("button", { name: "Profile" }).click();
    await page.getByRole("button", { name: "Open Greeting" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C#");
    await expect(page.locator("#codeInput")).toHaveValue('Console.WriteLine("Hi");');
    await expect(liveMeaning(page)).toHaveText('Writes "Hi", then moves to a new line.');
  });

  test("UX-06: older History entries migrate into Profile with a fallback language", async ({ page }) => {
    const legacy = [{ id: "old1", createdAt: "2025-01-01T00:00:00.000Z", name: "Old work", source: "def f():\n    return 1" }];
    await freshPage(page, { "iseecode-history": JSON.stringify(legacy) });
    await page.getByRole("button", { name: "Profile" }).click();
    await expect(page.locator(".saved-card")).toContainText("Old work");
    await expect(page.locator(".saved-card .lang-chip")).toHaveText("Language not recorded");
    await page.getByRole("button", { name: "Open Old work" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("def f():\n    return 1");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
    await expect(page.locator("#suggestion")).toContainText("This looks like Python. Switch to Python?");
  });

  test("UX-07: Clear cancels a pending autosave and resets teaching state", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await page.waitForTimeout(700);
    expect(await draftOf(page)).toBeNull();
    await expect(page.locator("#detailView")).toBeHidden();
    await expect(page.locator("#liveView")).toContainText("Meaning follows the line");
  });

  test("UX-07: blocked storage does not break learning", async ({ page }) => {
    await page.addInitScript(() => {
      const fail = () => { throw new DOMException("blocked", "SecurityError"); };
      Object.defineProperty(window, "localStorage", { get: fail });
    });
    await page.goto("/#/workspace");
    await typeCode(page, "int age = 45;");
    await expect(liveMeaning(page)).toHaveText("Creates a whole-number variable called age, starting at 45.");
    await saveCode(page, "x");
    await expect(page.locator("#saveNameMessage")).toContainText("Couldn't save");
  });

  test("LANG-06: rapid edits never leave an older explanation on screen", async ({ page }) => {
    await freshPage(page);
    await page.locator("#codeInput").click();
    for (const ch of "int age = 45;") await page.keyboard.type(ch, { delay: 5 });
    // "int age = 45;" → remove ";" and "5" → "int age = 4" → type "7;"
    await page.keyboard.press("Backspace");
    await page.keyboard.press("Backspace");
    await page.keyboard.type("7;");
    await expect(liveMeaning(page)).toHaveText("Creates a whole-number variable called age, starting at 47.");
    const shown = await page.evaluate(() => window.__iseecode.analysis.source);
    expect(shown).toBe("int age = 47;");
  });
});
