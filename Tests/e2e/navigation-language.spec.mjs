// Language checkpoint (3 November 2026): choosing a language in Lessons
// opens that language's first lesson; Back and Forward return to earlier
// choices without changing any document; each language gives Normal Mode a
// restrained accent, from the language on screen.
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage } from "./helpers.mjs";

const chooseLanguage = async (page, label) => {
  await page.locator("#navLanguagesBtn").click();
  await page.locator("#navLanguagesMenu").getByRole("button", { name: new RegExp(`^${label.replace(/[+#]/g, "\\$&")}`) }).click();
};
const current = (page) => page.locator('.lesson-link[aria-current="page"]');
const docs = (page) => page.evaluate(() => window.__iseecode.documents.list.map((d) => ({ name: d.name, languageId: d.languageId, source: d.source })));

test.describe("language selection in Lessons", () => {
  test("another language opens its first lesson from the top; the same language changes nothing", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, "x = 1");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Conditions/ }).click();
    await expect(page.locator(".lesson-position")).toHaveText("Lesson 5 of 8");
    await page.evaluate(() => window.scrollTo(0, 600));
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    const urlBefore = page.url();

    // The same language: no reset (the same lesson, not even rebuilt).
    // (Reaching the header's Languages scrolls the page up to it.)
    const historyBefore = await page.evaluate(() => history.length);
    await page.locator("#lessonTitle").evaluate((el) => (el.dataset.marked = "1"));
    await chooseLanguage(page, "Python");
    await expect(current(page)).toContainText("Conditions");
    await expect(page.locator('#lessonTitle[data-marked="1"]')).toHaveCount(1);
    expect(await page.evaluate(() => history.length)).toBe(historyBefore);
    await page.evaluate(() => window.scrollTo(0, 600));

    // JavaScript: its first lesson (from its own catalogue), from the top.
    await chooseLanguage(page, "JavaScript");
    await expect(page.locator("#lessonsHeading")).toHaveText("JavaScript lessons");
    await expect(current(page)).toContainText("Code structure");
    await expect(page.locator(".lesson-position")).toHaveText("Lesson 1 of 8");
    await expect(page.locator("#lessonTitle")).toBeFocused();
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.locator(".lesson-nav").evaluate((n) => n.scrollTop)).toBe(0);
    await expect(page.locator('[data-view="lessons"]')).toHaveAttribute("data-language", "javascript");
    // The URL (path, query and route) is the same; history has one entry more.
    expect(page.url()).toBe(urlBefore);
    expect(await page.evaluate(() => history.length)).toBe(historyBefore + 1);
    // The workspace's own behaviour: the Python code is kept in its own tab.
    expect((await docs(page)).find((d) => d.source === "x = 1").languageId).toBe("python");

    // Back: Python, lesson 5, as it was; no document changes.
    const before = await docs(page);
    await page.goBack();
    await expect(page.locator("#lessonsHeading")).toHaveText("Python lessons");
    await expect(current(page)).toContainText("Conditions");
    await expect(page.locator(".lesson-position")).toHaveText("Lesson 5 of 8");
    expect(await docs(page)).toEqual(before);
    // Forward: JavaScript at its first lesson again.
    await page.goForward();
    await expect(page.locator("#lessonsHeading")).toHaveText("JavaScript lessons");
    await expect(current(page)).toContainText("Code structure");
    expect(await docs(page)).toEqual(before);
    // A lesson chosen after the switch is remembered by its entry.
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await page.goBack();
    await expect(current(page)).toContainText("Conditions");
    await page.goForward();
    await expect(page.locator("#lessonsHeading")).toHaveText("JavaScript lessons");
    await expect(current(page)).toContainText("Loops");
  });

  test("unrelated query parameters and history state are kept", async ({ page }) => {
    await freshPage(page);
    await page.goto("/?keep=1#/lessons");
    await expect(page.locator("#lessonsHeading")).toHaveText("C++ lessons");
    await page.evaluate(() => history.replaceState({ other: "kept" }, ""));
    await chooseLanguage(page, "C#");
    await expect(page.locator("#lessonsHeading")).toHaveText("C# lessons");
    expect(new URL(page.url()).search).toBe("?keep=1");
    expect(new URL(page.url()).hash).toBe("#/lessons");
    expect(await page.evaluate(() => history.state.other)).toBe("kept");
    await page.goBack();
    expect(await page.evaluate(() => history.state.other)).toBe("kept");
    await expect(page.locator("#lessonsHeading")).toHaveText("C++ lessons");
  });

  test("in the workspace a language choice keeps the document with code and opens a new one", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await chooseLanguage(page, "Python");
    await expect(page.locator(".doc-tab")).toHaveCount(2);
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue("int age = 45;");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
  });
});

test.describe("language accents (Normal)", () => {
  const accent = (page) => page.evaluate(() => ({ id: document.body.dataset.accent || null, value: getComputedStyle(document.body).getPropertyValue("--accent").trim() }));
  const tabEdge = (page) => page.locator(".doc-item.is-active").evaluate((el) => getComputedStyle(el).boxShadow);

  for (const theme of ["light", "dark"]) {
    test(`${theme}: each language has its own subtle accent on the selected tab, from the active document`, async ({ page }) => {
      await freshPage(page, { "iseecode.prefs.v1": JSON.stringify({ theme }) });
      const seen = new Map();
      for (const [label, id] of [["Python", "python"], ["JavaScript", "javascript"], ["C#", "csharp"], ["C++", "cpp"]]) {
        await selectLanguage(page, label);
        const a = await accent(page);
        expect(a.id).toBe(id);
        expect(a.value).toMatch(/^#[0-9a-f]{6}$/i);
        expect(await tabEdge(page)).toContain("inset");
        seen.set(id, a.value);
      }
      expect(new Set(seen.values()).size).toBe(4);
      // Surfaces stay calm: the editor, the explanation and the page keep
      // their colours whatever the language.
      const calm = () => page.evaluate(() => [getComputedStyle(document.getElementById("codeInput")).backgroundColor, getComputedStyle(document.getElementById("liveView")).backgroundColor, getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).getPropertyValue("--focus"), getComputedStyle(document.body).getPropertyValue("--danger")]);
      const cpp = await calm();
      await selectLanguage(page, "JavaScript");
      expect(await calm()).toEqual(cpp);
      // Switching documents switches the accent to the active one's.
      await page.locator(".doc-tab").first().click();
      expect((await accent(page)).id).toBe(await page.evaluate(() => window.__iseecode.store.getState().languageId));
    });
  }

  test("Lessons use the catalogue's language; Home has none; high contrast drops the decoration", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    expect((await accent(page)).id).toBe("cpp");
    await chooseLanguage(page, "Python");
    expect((await accent(page)).id).toBe("python");
    // Back: the catalogue is C++ again, and so is the accent (the active
    // document is now the new Python one).
    await page.goBack();
    await expect(page.locator("#lessonsHeading")).toHaveText("C++ lessons");
    expect((await accent(page)).id).toBe("cpp");
    expect(await page.locator('.lesson-link[aria-current="page"]').evaluate((el) => getComputedStyle(el).boxShadow)).toContain("inset");
    await page.locator(".brand").click();
    expect((await accent(page)).id).toBe(null);
    await page.getByRole("button", { name: "Workspace", exact: true }).first().click();
    await page.evaluate(() => window.__iseecode.preferences.set({ contrast: "high" }));
    const edge = await tabEdge(page);
    await page.evaluate(() => window.__iseecode.preferences.set({ contrast: "standard" }));
    expect(edge).not.toBe(await tabEdge(page));
  });

  test("an accent change keeps the caret, selection and code", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;\nint b = 2;");
    await page.locator("#codeInput").evaluate((el) => el.setSelectionRange(4, 9));
    await page.locator("#newDocBtn").click();
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;\nint b = 2;");
    expect(await page.locator("#codeInput").evaluate((el) => [el.selectionStart, el.selectionEnd])).toEqual([4, 9]);
  });
});
