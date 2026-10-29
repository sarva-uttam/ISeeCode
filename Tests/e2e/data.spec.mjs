// Stage 3: source entry paths, drafts, saved work, download, legacy
// migration and replacement safeguards. Each test fails on console errors.
import { test, expect } from "@playwright/test";
import { readFileSync } from "node:fs";
import { freshPage, typeCode, selectLanguage, liveMeaning, allowClipboard, fileAction, saveCode } from "./helpers.mjs";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

// R4: the draft is the active document in "iseecode.documents.v1".
const draftOf = (page) => page.evaluate(() => {
  try {
    const stored = JSON.parse(localStorage.getItem("iseecode.documents.v1") || "null");
    return stored ? stored.documents.find((d) => d.id === stored.activeId) || null : null;
  } catch {
    return "unreadable";
  }
});
const savedOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem("iseecode.saved.v2") || "null"));

// Everything a source change must update, checked together.
async function expectWorkspace(page, { source, language, meaning }) {
  await expect(page.locator("#codeInput")).toHaveValue(source);
  await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText(language);
  // The overlay shows the same text (plus its trailing spacer).
  await expect.poll(() => page.locator("#codeOverlay code").evaluate((el) => el.textContent.slice(0, -1))).toBe(source);
  await expect(page.locator(".gutter-line")).toHaveCount(source.split("\n").length);
  if (meaning) await expect(liveMeaning(page)).toContainText(meaning);
  await expect.poll(() => draftOf(page).then((d) => d && [d.source, d.languageId])).toEqual([source, { "C++": "cpp", Python: "python", JavaScript: "javascript", "C#": "csharp" }[language]]);
}

async function openProfile(page) {
  await page.getByRole("button", { name: "Profile", exact: true }).click();
  await expect(page.locator('[data-view="profile"]')).toBeVisible();
}

// FRONTEND-FINAL-A: saving is done with the editor toolbar's Save dialog.
async function saveCurrent(page, name) {
  await saveCode(page, name);
  await expect(page.locator("#editorStatus")).toContainText("Saved");
  await expect(page.locator("#saveDialog")).toBeHidden();
  await openProfile(page);
}

test.describe("every way code enters the editor", () => {
  test("typing, paste, upload, lesson, saved work and draft restore update the same state", async ({ page, context, browserName }) => {
    const errors = trackErrors(page);
    await allowClipboard(context, browserName);
    await freshPage(page);

    await typeCode(page, "int age = 45;");
    await expectWorkspace(page, { source: "int age = 45;", language: "C++", meaning: "whole-number variable called age" });

    // Explain, then paste: the walkthrough is marked stale.
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.evaluate(() => navigator.clipboard.writeText("\nint total = age * 2;"));
    await page.locator("#codeInput").focus();
    await page.keyboard.press("End");
    await page.keyboard.press("Control+V");
    await expect(page.locator("#staleBanner")).toBeVisible();
    await expectWorkspace(page, { source: "int age = 45;\nint total = age * 2;", language: "C++" });
    await page.getByRole("tab", { name: "Live meaning" }).click();

    page.on("dialog", (d) => d.accept());
    await page.locator("#fileInput").setInputFiles({ name: "hello.py", mimeType: "text/plain", buffer: Buffer.from('name = "Ada"\nprint(name)') });
    await expectWorkspace(page, { source: 'name = "Ada"\nprint(name)', language: "C++" });
    await page.getByRole("button", { name: "Switch to Python" }).click();
    await expectWorkspace(page, { source: 'name = "Ada"\nprint(name)', language: "Python" });

    // (The workspace has no example menu since the refinement checkpoint:
    // examples come from lessons, below.)
    const example = 'name = "Ada"\nprint(name)';
    await saveCurrent(page, "Example");

    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.getByRole("button", { name: /Try it/ }).first().click();
    const lesson = await page.locator("#codeInput").inputValue();
    await expectWorkspace(page, { source: lesson, language: "Python" });

    await selectLanguage(page, "C#");
    await openProfile(page);
    await page.getByRole("button", { name: "Open Example" }).click();
    await expectWorkspace(page, { source: example, language: "Python" });

    await page.reload();
    await expectWorkspace(page, { source: example, language: "Python" });
    expect(errors).toEqual([]);
  });
});

test.describe("drafts", () => {
  test("the latest code and language survive a reload, even straight after typing", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await typeCode(page, "let a = 1;");
    await page.waitForTimeout(600);
    await page.locator("#codeInput").press("End");
    await page.keyboard.insertText("\nlet b = 2;");
    // Reload before the 400 ms autosave delay: leaving the page saves it.
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("let a = 1;\nlet b = 2;");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("JavaScript");
  });

  test("Clear cancels a pending save and the code does not come back", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.waitForTimeout(600);
    await page.keyboard.insertText("\nint b = 2;");
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await page.waitForTimeout(700);
    expect(await draftOf(page)).toBeNull();
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("");
  });

  test("cancelling Clear keeps the code and its draft", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    page.once("dialog", (d) => d.dismiss());
    await fileAction(page, "clearBtn");
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await expect.poll(() => draftOf(page).then((d) => d?.source)).toBe("int a = 1;");
  });

  test("when the browser refuses to save, the code stays and the editor says so", async ({ page }) => {
    const errors = trackErrors(page);
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === window.localStorage && key === "iseecode.documents.v1") throw new DOMException("full", "QuotaExceededError");
        return original.call(this, key, value);
      };
    });
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await expect(page.locator("#editorStatus")).toContainText("Your code isn't being saved: this browser's storage is full");
    await expect(page.locator("#editorStatus")).toContainText("To keep a copy, use File, then Download code.");
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await expect(liveMeaning(page)).toContainText("variable called a");
    expect(errors).toEqual([]);
  });

  test("an unreadable stored draft doesn't break startup and is kept aside", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page, { "iseecode.draft.v2": "{not json" });
    await typeCode(page, "x");
    await expect.poll(() => draftOf(page).then((d) => d?.source)).toBe("x");
    expect(await page.evaluate(() => localStorage.getItem("iseecode.draft.v2.unreadable"))).toBe("{not json");
    expect(errors).toEqual([]);
  });
});

test.describe("saved work", () => {
  test("save, open, rename and delete with exact source, language and safe names", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await selectLanguage(page, "Python");
    const source = 'for i in range(3):\n\tprint("<b>", i)  ';
    await page.locator("#codeInput").fill(source);
    const name = '<img src=x onerror="window.__pwned=1">';
    await saveCurrent(page, name);
    const [stored] = await savedOf(page);
    expect(stored).toMatchObject({ name, source, languageId: "python" });
    const id = stored.id;
    await expect(page.locator(".saved-name")).toHaveText(name);
    expect(await page.locator('[data-view="profile"] img').count()).toBe(0);

    // Rename keeps the id.
    page.once("dialog", (d) => d.accept("Loop practice"));
    await page.getByRole("button", { name: `Rename ${name}` }).click();
    await expect(page.locator("#profileStatus")).toHaveText("Renamed to “Loop practice”.");
    expect((await savedOf(page))[0]).toMatchObject({ id, name: "Loop practice" });
    page.once("dialog", (d) => d.accept("   "));
    await page.getByRole("button", { name: "Rename Loop practice" }).click();
    await expect(page.locator("#profileStatus")).toHaveText("Not renamed: a name can't be empty.");

    // Open into a different language: source and language restored exactly.
    await page.getByRole("button", { name: "Back to editor" }).first().click();
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await selectLanguage(page, "C++");
    await openProfile(page);
    await page.getByRole("button", { name: "Open Loop practice" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(source);
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");

    // Delete asks first; cancelling keeps it.
    await openProfile(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Delete Loop practice" }).click();
    await expect(page.locator(".saved-card")).toHaveCount(1);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete Loop practice" }).click();
    await expect(page.locator("#profileStatus")).toHaveText("Deleted “Loop practice”.");
    await expect(page.locator(".saved-card")).toHaveCount(0);
    expect(await savedOf(page)).toEqual([]);
    expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
    expect(errors).toEqual([]);
  });

  test("a change made in another tab is reported, not silently 'done'", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await saveCurrent(page, "Mine");
    // Another tab deletes it.
    await page.evaluate(() => localStorage.setItem("iseecode.saved.v2", "[]"));
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete Mine" }).click();
    await expect(page.locator("#profileStatus")).toContainText("Couldn't delete: that item is no longer in saved work");
    await expect(page.locator(".saved-card")).toHaveCount(0);
  });

  test("failed saves are reported and leave the code in the editor", async ({ page }) => {
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === window.localStorage && key === "iseecode.saved.v2") throw new DOMException("full", "QuotaExceededError");
        return original.call(this, key, value);
      };
    });
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await saveCode(page, "Mine");
    // The failure is shown in the dialog, which stays open; nothing claims success.
    await expect(page.locator("#saveNameMessage")).toHaveText("Couldn't save: this browser's storage is full. Your code is still in the editor.");
    await expect(page.locator("#saveDialog")).toBeVisible();
    await expect(page.locator("#editorStatus")).not.toContainText("Saved");
    await page.locator("#saveCancelBtn").click();
    await expect(page.locator("#saveBtn")).toBeFocused();
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await openProfile(page);
    await expect(page.locator(".saved-card")).toHaveCount(0);
  });

  test("unreadable saved work is reported and kept, and new saves still work", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page, { "iseecode.saved.v2": "{broken" });
    await typeCode(page, "int a = 1;");
    await openProfile(page);
    await expect(page.locator("#savedNotes")).toContainText("couldn't be read");
    await page.getByRole("button", { name: "Back to editor" }).click();
    await saveCode(page, "Fresh");
    await openProfile(page);
    await expect(page.locator(".saved-card")).toHaveCount(1);
    expect(await page.evaluate(() => localStorage.getItem("iseecode.saved.v2.unreadable"))).toBe("{broken");
    expect(errors).toEqual([]);
  });
});

test.describe("download", () => {
  for (const [label, ext, source] of [
    ["Python", "py", 'name = "Zoë"\n\tprint(name)  \n\n# no newline at end'],
    ["C#", "cs", "int a = 1;\nConsole.WriteLine(a);\n"],
  ]) {
    test(`downloads the exact ${label} source as .${ext}`, async ({ page }) => {
      const errors = trackErrors(page);
      await freshPage(page);
      await selectLanguage(page, label);
      await page.locator("#codeInput").fill(source);
      const [download] = await Promise.all([page.waitForEvent("download"), fileAction(page, "downloadBtn")]);
      expect(download.suggestedFilename()).toMatch(new RegExp(`^iseecode-\\d{4}-\\d{2}-\\d{2}\\.${ext}$`));
      const bytes = readFileSync(await download.path());
      expect(bytes.toString("utf8")).toBe(source);
      expect([...bytes.subarray(0, 3)]).not.toEqual([0xef, 0xbb, 0xbf]);
      await expect(page.locator("#editorStatus")).toContainText("not saved work or settings");
      await expect(page.locator("#codeInput")).toHaveValue(source);
      expect(errors).toEqual([]);
    });
  }

  // Stage 6B.1: a draft save still pending from typing used to fire after the
  // download and clear its note (seen as an intermittent full-suite failure).
  test("downloading right after typing keeps the download note when the pending draft save fires", async ({ page }) => {
    await page.clock.install();
    await freshPage(page);
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int a = 1;");
    const [download] = await Promise.all([page.waitForEvent("download"), fileAction(page, "downloadBtn")]);
    expect(readFileSync(await download.path(), "utf8")).toBe("int a = 1;");
    await page.clock.runFor(2000);
    await expect(page.locator("#editorStatus")).toContainText("not saved work or settings");
    expect((await draftOf(page))?.source).toBe("int a = 1;");
    // Typing again retires the note once that change is saved. Clicking
    // Download leaves focus on the button, so go back to the editor first
    // (Chromium's insertText reached the editor anyway; Firefox's doesn't).
    await page.locator("#codeInput").focus();
    await page.keyboard.insertText(" ");
    await page.clock.runFor(1000);
    await expect(page.locator("#editorStatus")).toHaveText("");
  });

  test("an empty editor downloads nothing and says why", async ({ page }) => {
    await freshPage(page);
    let downloads = 0;
    page.on("download", () => downloads++);
    await fileAction(page, "downloadBtn");
    await expect(page.locator("#editorStatus")).toHaveText("There is no code to download yet.");
    await page.waitForTimeout(300);
    expect(downloads).toBe(0);
  });
});

test.describe("legacy History migration", () => {
  const legacy = [
    { id: "old1", createdAt: "2025-01-01T00:00:00.000Z", name: "Old loop", source: "while (x) {}" },
    { createdAt: "2025-02-01T00:00:00.000Z", name: "No id", source: "print(1)" },
  ];

  test("migrates on startup, removes the old copy, and deletion is final", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page, { "iseecode-history": JSON.stringify(legacy), "other.app.key": "untouched" });
    expect(await page.evaluate(() => localStorage.getItem("iseecode-history"))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem("other.app.key"))).toBe("untouched");
    await openProfile(page);
    await expect(page.locator(".saved-name")).toHaveText(["Old loop", "No id"]);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete Old loop" }).click();
    await page.reload();
    await expect(page.locator(".saved-name")).toHaveText(["No id"]);
    const everything = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    expect(everything).not.toContain("while (x) {}");
    expect(errors).toEqual([]);
  });

  test("if storage refuses, the old History is kept and still shown; the next start completes it", async ({ page }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem("__allowSaves")) return;
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === window.localStorage && key === "iseecode.saved.v2") throw new DOMException("full", "QuotaExceededError");
        return original.call(this, key, value);
      };
    });
    await freshPage(page, { "iseecode-history": JSON.stringify(legacy) });
    expect(await page.evaluate(() => localStorage.getItem("iseecode-history"))).not.toBeNull();
    await openProfile(page);
    await expect(page.locator(".saved-name")).toHaveText(["Old loop", "No id"]);
    await page.evaluate(() => sessionStorage.setItem("__allowSaves", "1"));
    await page.reload();
    expect(await page.evaluate(() => localStorage.getItem("iseecode-history"))).toBeNull();
    expect((await savedOf(page)).map((i) => i.name)).toEqual(["Old loop", "No id"]);
  });

  test("unreadable History is left alone and mentioned in Profile", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page, { "iseecode-history": "{oops" });
    expect(await page.evaluate(() => localStorage.getItem("iseecode-history"))).toBe("{oops");
    await openProfile(page);
    await expect(page.locator("#savedNotes")).toContainText("older version of ISeeCode couldn't be read");
    expect(errors).toEqual([]);
  });
});

test.describe("replacing unsaved work", () => {
  // R4: uploads and saved work open in their own document, so only lessons
  // (Try it) replace the active document's code, after asking.
  test("lessons ask before replacing code; uploads and saved work open their own document and replace nothing", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int mine = 1;");
    await saveCurrent(page, "Other");
    await page.getByRole("button", { name: "Back to editor" }).first().click();
    await page.locator("#codeInput").fill("int unsaved = 2;");
    await page.locator("#codeInput").dispatchEvent("input");
    await expect.poll(() => draftOf(page).then((d) => d?.source)).toBe("int unsaved = 2;");

    const dialogs = [];
    page.on("dialog", (d) => {
      dialogs.push(d.message());
      d.dismiss();
    });
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await expect(page.locator("#codeInput")).toHaveValue("int unsaved = 2;");
    await page.locator("#fileInput").setInputFiles({ name: "x.cpp", mimeType: "text/plain", buffer: Buffer.from("int other;") });
    await expect(page.locator("#codeInput")).toHaveValue("int other;");
    await openProfile(page);
    await page.getByRole("button", { name: "Open Other" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 1;");

    expect(dialogs).toHaveLength(1);
    expect(dialogs[0]).toContain("Replace the code in the editor?");
    // Saving named the first document "Other"; the file and the saved work
    // each opened after the active document.
    await expect(page.locator(".doc-tab-name")).toHaveText(["Other", "x.cpp", "Other"]);
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue("int unsaved = 2;");
    await expect.poll(() => draftOf(page).then((d) => d?.source)).toBe("int unsaved = 2;");
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("iseecode.documents.v1")).documents.map((d) => d.source))).toEqual(["int unsaved = 2;", "int other;", "int mine = 1;"]);
  });

  test("ordinary typing never opens a dialog", async ({ page }) => {
    await freshPage(page);
    let dialogs = 0;
    page.on("dialog", (d) => {
      dialogs++;
      d.dismiss();
    });
    await typeCode(page, "int a = 1;\nint b = 2;");
    await page.keyboard.press("Enter");
    await page.keyboard.type("int c = 3;");
    expect(dialogs).toBe(0);
  });
});

test("Privacy describes Download and the migration as implemented", async ({ page }) => {
  await freshPage(page);
  await page.goto("/#/privacy");
  const privacy = page.locator('[data-view="privacy"]');
  await expect(privacy).toContainText("Download");
  await expect(privacy).toContainText("it is not a full backup");
  await expect(privacy).toContainText("Once the copy is stored and checked, the old list is removed");
  await expect(privacy).not.toContainText("There is no export feature");
  await expect(privacy).not.toContainText("The old History copy stays even if you delete");
});
