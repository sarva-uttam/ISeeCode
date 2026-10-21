// R4: workspace documents. Independent documents as tabs: create, switch,
// rename, close, unsaved-change protection, reload restoration, migration of
// the single draft, the language control, and what each keeps while the page
// is open (caret, scroll, walkthrough, program input). Run cancellation on
// switching is in frontend-run.spec.mjs (a runtime spec).
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, setCaret, saveCode, fillProgramInput, fileAction, liveMeaning } from "./helpers.mjs";

const DOCUMENTS = "iseecode.documents.v1";
const names = (page) => page.locator(".doc-tab-name");
const tab = (page, i) => page.locator(".doc-tab").nth(i);
const stored = (page) =>
  page.evaluate((key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || "null");
    } catch {
      return "unreadable";
    }
  }, DOCUMENTS);

// Like freshPage, for storage that already holds code (freshPage waits for
// the empty editor's message).
async function seededPage(page, storage) {
  await page.addInitScript((entries) => {
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    sessionStorage.setItem("__seeded", "1");
  }, storage);
  await page.goto("/#/workspace");
  await expect(page.locator(".doc-tab")).not.toHaveCount(0);
}

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test.describe("R4 workspace documents", () => {
  test("a fresh workspace has one empty Untitled 1 and stores nothing", async ({ page }) => {
    await freshPage(page);
    await expect(names(page)).toHaveText(["Untitled 1"]);
    await expect(tab(page, 0)).toHaveAttribute("aria-current", "true");
    await expect(tab(page, 0)).toContainText("C++");
    expect(await stored(page)).toBeNull();
    await page.getByRole("button", { name: "New document" }).first().click();
    await expect(names(page)).toHaveText(["Untitled 1", "Untitled 2"]);
    expect((await stored(page)).documents).toHaveLength(2);
  });

  test("documents are independent: code, language, caret and scroll; the language control changes only the active one", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    const long = Array.from({ length: 80 }, (_, i) => `int v${i} = ${i};`).join("\n");
    await page.locator("#codeInput").fill(long);
    await page.locator("#codeInput").evaluate((el) => {
      el.setSelectionRange(600, 605);
      el.scrollTop = 700;
      el.dispatchEvent(new Event("scroll"));
      document.dispatchEvent(new Event("selectionchange"));
    });
    await page.locator("#newDocBtn").click();
    await expect(page.locator("#codeInput")).toHaveValue("");
    await expect(page.locator("#codeInput")).toBeFocused();
    await selectLanguage(page, "Python");
    await typeCode(page, "score = 10");
    await expect(tab(page, 1)).toContainText("Python");
    await expect(tab(page, 0)).toContainText("C++");
    await tab(page, 0).click();
    await expect(page.locator("#codeInput")).toHaveValue(long);
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    await expect.poll(() => page.locator("#codeInput").evaluate((el) => [el.selectionStart, el.selectionEnd, Math.round(el.scrollTop)])).toEqual([600, 605, 700]);
    await expect(liveMeaning(page)).toContainText("whole-number variable");
    await tab(page, 1).click();
    await expect(page.locator("#codeInput")).toHaveValue("score = 10");
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
    expect(errors).toEqual([]);
  });

  test("rename by File menu and double-click; an empty name is refused; Save names the document", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    page.once("dialog", (d) => d.accept("  Totals  "));
    await fileAction(page, "renameDocBtn");
    await expect(names(page)).toHaveText(["Totals"]);
    page.once("dialog", (d) => d.accept("   "));
    await tab(page, 0).dblclick();
    await expect(page.locator("#editorStatus")).toHaveText("A document needs a name, so it wasn't renamed.");
    await expect(names(page)).toHaveText(["Totals"]);
    // Save suggests the document's own name, and the document takes the saved name.
    await page.locator("#saveBtn").click();
    await expect(page.getByRole("textbox", { name: "Name" })).toHaveValue("Totals");
    await page.getByRole("textbox", { name: "Name" }).fill("Totals v2");
    await page.getByRole("dialog").getByRole("button", { name: "Save", exact: true }).click();
    await expect(names(page)).toHaveText(["Totals v2"]);
    expect((await stored(page)).documents[0].name).toBe("Totals v2");
    // Double-clicking another tab opens and renames that one.
    await page.locator("#newDocBtn").click();
    page.once("dialog", (d) => d.accept("Second look"));
    await tab(page, 0).dblclick();
    await expect(names(page)).toHaveText(["Second look", "Untitled 1"]);
    await expect(tab(page, 0)).toHaveAttribute("aria-current", "true");
  });

  test("closing asks only when the code isn't in saved work; cancelling keeps it; the last close leaves an empty document", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int kept = 1;");
    await saveCode(page, "Kept");
    await page.locator("#newDocBtn").click();
    await typeCode(page, "int draft = 2;");
    await expect(names(page)).toHaveText(["Kept", "Untitled 1"]);

    const dialogs = [];
    page.once("dialog", (d) => {
      dialogs.push(d.message());
      d.dismiss();
    });
    await page.getByRole("button", { name: "Close Untitled 1" }).click();
    expect(dialogs[0]).toContain("Close “Untitled 1”? Its code isn't in saved work");
    await expect(names(page)).toHaveText(["Kept", "Untitled 1"]);
    await expect(page.locator("#codeInput")).toHaveValue("int draft = 2;");

    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Close Untitled 1" }).click();
    await expect(names(page)).toHaveText(["Kept"]);
    await expect(page.locator("#codeInput")).toHaveValue("int kept = 1;");
    await expect(tab(page, 0)).toBeFocused();

    // Exactly this code is in saved work: no question.
    page.once("dialog", () => dialogs.push("unexpected"));
    await fileAction(page, "closeDocBtn");
    await expect(names(page)).toHaveText(["Untitled 1"]);
    await expect(page.locator("#codeInput")).toHaveValue("");
    expect(dialogs).toHaveLength(1);
    await expect.poll(() => stored(page)).toBeNull();
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator(".saved-card")).toHaveCount(1);
  });

  test("reload restores every document, its name, language and caret, and which is open; program input and walkthroughs are not restored", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.locator("#newDocBtn").click();
    await selectLanguage(page, "Python");
    await typeCode(page, "name = input()");
    await setCaret(page, 4);
    await fillProgramInput(page, "Ada");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-item")).toHaveCount(1);
    await expect.poll(() => stored(page).then((s) => s?.documents.map((d) => d.source))).toEqual(["int a = 1;", "name = input()"]);
    await page.reload();
    await expect(names(page)).toHaveText(["Untitled 1", "Untitled 2"]);
    await expect(tab(page, 1)).toHaveAttribute("aria-current", "true");
    await expect(page.locator("#codeInput")).toHaveValue("name = input()");
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
    expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe(4);
    await expect(page.locator("#programInput")).toHaveValue("");
    await expect(page.locator("#detailView")).toBeHidden();
    const saved = JSON.stringify(await stored(page));
    expect(saved).not.toContain("Ada");
    await tab(page, 0).click();
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
  });

  test("while the page is open, each document keeps its walkthrough (marked when its code changed) and its program input", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, "x = input()");
    await fillProgramInput(page, "first");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-code")).toHaveText(["x = input()"]);
    await page.locator("#newDocBtn").click();
    await expect(page.locator("#detailView")).toBeHidden();
    await expect(page.locator("#programInput")).toHaveValue("");
    await typeCode(page, "y = 2");
    await tab(page, 0).click();
    await expect(page.locator("#detailView")).toBeVisible();
    await expect(page.locator(".walk-code")).toHaveText(["x = input()"]);
    await expect(page.locator("#staleBanner")).toBeHidden();
    await expect(page.locator("#programInput")).toHaveValue("first");
    // Editing marks it, as before documents.
    await page.locator("#codeInput").focus();
    await page.keyboard.press("End");
    await page.keyboard.insertText("\nz = 3");
    await expect(page.locator("#staleBanner")).toBeVisible();
    await tab(page, 1).click();
    await tab(page, 0).click();
    await expect(page.locator("#staleBanner")).toBeVisible();
    // A language change discards that document's walkthrough only.
    await selectLanguage(page, "JavaScript");
    await expect(page.locator("#detailView")).toBeHidden();
    await expect(page.locator("#programInput")).toHaveValue("");
  });

  test("keyboard: one tab stop; arrows, Home and End move; Enter opens; Delete closes after asking", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    for (let i = 0; i < 2; i++) await page.locator("#newDocBtn").click();
    await expect(names(page)).toHaveText(["Untitled 1", "Untitled 2", "Untitled 3"]);
    await expect(page.locator('.doc-tab[tabindex="0"]')).toHaveCount(1);
    await tab(page, 2).focus();
    await page.keyboard.press("Home");
    await expect(tab(page, 0)).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(tab(page, 2)).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(tab(page, 0)).toBeFocused();
    // Moving doesn't switch; Enter does.
    await expect(tab(page, 2)).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("Enter");
    await expect(tab(page, 0)).toHaveAttribute("aria-current", "true");
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await expect(tab(page, 0)).toBeFocused();
    page.once("dialog", (d) => d.dismiss());
    await page.keyboard.press("Delete");
    await expect(names(page)).toHaveCount(3);
    await page.keyboard.press("End");
    await page.keyboard.press("Delete");
    await expect(names(page)).toHaveText(["Untitled 1", "Untitled 2"]);
    await expect(page.locator(".doc-tab:focus")).toHaveCount(1);
  });

  test("at most 10 documents; the limit is explained", async ({ page }) => {
    await freshPage(page);
    for (let i = 0; i < 9; i++) await page.locator("#newDocBtn").click();
    await expect(names(page)).toHaveCount(10);
    await page.locator("#newDocBtn").click();
    await expect(names(page)).toHaveCount(10);
    await expect(page.locator("#editorStatus")).toHaveText("Up to 10 documents can be open at once. Close one to open another.");
    // The active (last) tab is scrolled into view in the strip.
    const inside = await page.evaluate(() => {
      const strip = document.querySelector(".doc-tabs").getBoundingClientRect();
      const tab = document.querySelector(".doc-item.is-active").getBoundingClientRect();
      return tab.left >= strip.left - 1 && tab.right <= strip.right + 1;
    });
    expect(inside).toBe(true);
  });

  test("migration: the single draft becomes the first document and the draft key goes once it is stored", async ({ page }) => {
    await seededPage(page, { "iseecode.draft.v2": JSON.stringify({ source: "x = 1", languageId: "python", caret: { start: 2, end: 2 }, savedAt: "2026-10-20T10:00:00.000Z" }) });
    await expect(page.locator("#codeInput")).toHaveValue("x = 1");
    await expect(names(page)).toHaveText(["Untitled 1"]);
    await expect(tab(page, 0)).toContainText("Python");
    await expect.poll(() => page.evaluate(() => Object.keys(localStorage).sort())).toEqual([DOCUMENTS, "iseecode.prefs.v1"]);
    expect((await stored(page)).documents[0]).toMatchObject({ name: "Untitled 1", languageId: "python", source: "x = 1", caret: { start: 2, end: 2 } });
  });

  test("a draft written by an older version beside stored documents is recovered, not lost", async ({ page }) => {
    await seededPage(page, {
      [DOCUMENTS]: JSON.stringify({ activeId: "a", documents: [{ id: "a", name: "Mine", languageId: "cpp", source: "int a;", caret: { start: 0, end: 0 } }] }),
      "iseecode.draft.v2": JSON.stringify({ source: "int older;", languageId: "cpp", caret: { start: 0, end: 0 } }),
    });
    await expect(names(page)).toHaveText(["Mine", "Recovered draft"]);
    await expect(page.locator("#codeInput")).toHaveValue("int older;");
    await expect.poll(() => page.evaluate(() => localStorage.getItem("iseecode.draft.v2"))).toBeNull();
  });

  test("unreadable stored documents are kept aside and the app starts", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page, { [DOCUMENTS]: "{broken" });
    await expect(names(page)).toHaveText(["Untitled 1"]);
    await typeCode(page, "int a = 1;");
    await expect.poll(() => stored(page).then((s) => s?.documents?.[0]?.source)).toBe("int a = 1;");
    expect(await page.evaluate((key) => localStorage.getItem(`${key}.unreadable`), DOCUMENTS)).toBe("{broken");
    expect(errors).toEqual([]);
  });

  test("examples and lesson Try it replace the active document only, after asking", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int first = 1;");
    await page.locator("#newDocBtn").click();
    await typeCode(page, "int second = 2;");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/int main\(\)/);
    await expect(names(page)).toHaveText(["Untitled 1", "Untitled 2"]);
    await tab(page, 0).click();
    await expect(page.locator("#codeInput")).toHaveValue("int first = 1;");
  });
});
