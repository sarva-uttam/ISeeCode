// R4: workspace documents. Independent documents as tabs: create, switch,
// rename, close, unsaved-change protection, reload restoration, migration of
// the single draft, the language control, and what each keeps while the page
// is open (caret, scroll, walkthrough, program input). Run cancellation on
// switching is in frontend-run.spec.mjs (a runtime spec).
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, setCaret, saveCode, fillProgramInput, fileAction, liveMeaning, renameTab } from "./helpers.mjs";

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
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
    await expect.poll(() => page.locator("#codeInput").evaluate((el) => [el.selectionStart, el.selectionEnd, Math.round(el.scrollTop)])).toEqual([600, 605, 700]);
    await expect(liveMeaning(page)).toContainText("whole-number variable");
    await tab(page, 1).click();
    await expect(page.locator("#codeInput")).toHaveValue("score = 10");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    expect(errors).toEqual([]);
  });

  test("rename in place by File menu and double-click; Escape and a blank name keep the old one; Save names the document", async ({ page }) => {
    await freshPage(page);
    const dialogs = [];
    page.on("dialog", (d) => {
      dialogs.push(d.message());
      d.dismiss();
    });
    await typeCode(page, "int a = 1;");
    await fileAction(page, "renameDocBtn");
    const field = page.getByRole("textbox", { name: "Rename Untitled 1" });
    await expect(field).toBeFocused();
    await expect(field).toHaveValue("Untitled 1");
    await field.fill("  Totals  ");
    await field.press("Enter");
    await expect(names(page)).toHaveText(["Totals"]);
    await expect(tab(page, 0)).toBeFocused();
    // A blank name is refused: the field stays, marked, until it is fixed
    // or Escape keeps the old name.
    await tab(page, 0).dblclick();
    const again = page.getByRole("textbox", { name: "Rename Totals" });
    await again.fill("   ");
    await again.press("Enter");
    await expect(again).toBeVisible();
    await expect(again).toHaveAttribute("aria-invalid", "true");
    await expect(page.locator("#editorStatus")).toHaveText("A tab needs a name. Type one, or press Escape to keep the old name.");
    await again.press("Escape");
    await expect(names(page)).toHaveText(["Totals"]);
    await expect(tab(page, 0)).toBeFocused();
    // Escape after typing keeps the old name too.
    await tab(page, 0).dblclick();
    await page.getByRole("textbox", { name: "Rename Totals" }).fill("Something else");
    await page.getByRole("textbox", { name: "Rename Totals" }).press("Escape");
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
    await tab(page, 0).dblclick();
    await page.getByRole("textbox", { name: "Rename Totals v2" }).fill("Second look");
    await page.getByRole("textbox", { name: "Rename Totals v2" }).press("Enter");
    await expect(names(page)).toHaveText(["Second look", "Untitled 1"]);
    await expect(tab(page, 0)).toHaveAttribute("aria-current", "true");
    // No browser prompt is used.
    expect(dialogs).toEqual([]);
  });

  test("tab menu: right-click, Shift+F10 and the ⋯ button; arrow keys, Escape and outside clicks; focus returns", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.locator("#newDocBtn").click();
    await typeCode(page, "int b = 2;");
    const menu = page.getByRole("menu", { name: "Tab actions" });
    const items = menu.getByRole("menuitem");
    // Right-click: opens at the pointer with the three actions, the first focused.
    await tab(page, 0).click({ button: "right" });
    await expect(menu).toBeVisible();
    await expect(items).toHaveText(["Rename", "Pin tab", "Close tab"]);
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press("End");
    await expect(items.nth(2)).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await expect(items.nth(2)).toBeFocused();
    // Escape closes it and returns focus to the tab it was opened for.
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(tab(page, 0)).toBeFocused();
    // Right-clicking a tab doesn't switch to it.
    await expect(tab(page, 1)).toHaveAttribute("aria-current", "true");
    await expect(page.locator("#codeInput")).toHaveValue("int b = 2;");
    // Shift+F10 on a tab opens the menu under it.
    await tab(page, 1).focus();
    await page.keyboard.press("Shift+F10");
    await expect(menu).toBeVisible();
    const tabBox = await tab(page, 1).boundingBox();
    const menuBox = await menu.boundingBox();
    expect(menuBox.y).toBeGreaterThanOrEqual(tabBox.y + tabBox.height - 1);
    // A click outside closes it.
    await page.locator("#learningPanel").click({ position: { x: 20, y: 200 } });
    await expect(menu).toBeHidden();
    // The active tab's ⋯ button opens it too, and Escape returns there.
    const actions = page.getByRole("button", { name: "Actions for Untitled 2" });
    await expect(actions).toHaveAttribute("aria-haspopup", "menu");
    await actions.click();
    await expect(menu).toBeVisible();
    await expect(actions).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(actions).toBeFocused();
    await expect(actions).toHaveAttribute("aria-expanded", "false");
    // Close tab from the menu keeps the usual question.
    page.once("dialog", (d) => d.dismiss());
    await tab(page, 0).click({ button: "right" });
    await items.filter({ hasText: "Close tab" }).click();
    await expect(names(page)).toHaveText(["Untitled 1", "Untitled 2"]);
    await expect(tab(page, 0)).toBeFocused();
  });

  test("renaming another tab keeps the active document's code, language, input, cursor and scroll", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, "a = 1");
    await page.locator("#newDocBtn").click();
    const long = Array.from({ length: 80 }, (_, i) => `name_${i} = input()`).join("\n");
    await page.locator("#codeInput").fill(long);
    await fillProgramInput(page, "Ana\n12");
    await page.locator("#codeInput").evaluate((el) => {
      el.focus();
      el.setSelectionRange(200, 205);
      el.scrollTop = 600;
    });
    const before = await page.locator("#codeInput").evaluate((el) => [el.selectionStart, el.selectionEnd, Math.round(el.scrollTop)]);
    await renameTab(page, 0, "First");
    await expect(names(page)).toHaveText(["First", "Untitled 2"]);
    await expect(tab(page, 1)).toHaveAttribute("aria-current", "true");
    await expect(page.locator("#codeInput")).toHaveValue(long);
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator("#programInput")).toHaveValue("Ana\n12");
    expect(await page.locator("#codeInput").evaluate((el) => [el.selectionStart, el.selectionEnd, Math.round(el.scrollTop)])).toEqual(before);
    // Renaming the active tab keeps them too.
    await renameTab(page, 1, "Second");
    await expect(page.locator("#codeInput")).toHaveValue(long);
    await expect(page.locator("#programInput")).toHaveValue("Ana\n12");
    expect(await page.locator("#codeInput").evaluate((el) => [el.selectionStart, el.selectionEnd, Math.round(el.scrollTop)])).toEqual(before);
  });

  test("pinning: pinned tabs come first with a pin, survive a reload and still ask before closing", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.locator("#newDocBtn").click();
    await typeCode(page, "int b = 2;");
    await page.locator("#newDocBtn").click();
    await typeCode(page, "int c = 3;");
    await expect(names(page)).toHaveText(["Untitled 1", "Untitled 2", "Untitled 3"]);
    // Pin the third: it moves first, marked by a pin and in its name.
    await tab(page, 2).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Pin tab" }).click();
    await expect(names(page)).toHaveText(["Untitled 3", "Untitled 1", "Untitled 2"]);
    await expect(tab(page, 0).locator(".doc-pin")).toBeVisible();
    await expect(tab(page, 0)).toHaveAccessibleName(/^Untitled 3 C\+\+ ?, pinned$/);
    await expect(tab(page, 0)).toBeFocused();
    // A pinned tab has no × (closing is in its menu).
    await expect(page.getByRole("button", { name: "Close Untitled 3" })).toHaveCount(0);
    // Pin another: after the first pinned one.
    await tab(page, 2).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Pin tab" }).click();
    await expect(names(page)).toHaveText(["Untitled 3", "Untitled 2", "Untitled 1"]);
    // A new document goes after the pinned ones.
    await tab(page, 0).click();
    await page.locator("#newDocBtn").click();
    await expect(names(page)).toHaveText(["Untitled 3", "Untitled 2", "Untitled 4", "Untitled 1"]);
    // Stored with the documents (only when pinned), and restored in order.
    const saved = await stored(page);
    expect(saved.documents.map((d) => [d.name, d.pinned])).toEqual([["Untitled 3", true], ["Untitled 2", true], ["Untitled 4", undefined], ["Untitled 1", undefined]]);
    await page.reload();
    await expect(names(page)).toHaveText(["Untitled 3", "Untitled 2", "Untitled 4", "Untitled 1"]);
    await expect(page.locator(".doc-item.is-pinned")).toHaveCount(2);
    // Unpin: back to the start of the unpinned tabs.
    await tab(page, 0).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Unpin tab" }).click();
    await expect(names(page)).toHaveText(["Untitled 2", "Untitled 3", "Untitled 4", "Untitled 1"]);
    // Closing a pinned tab with unsaved code still asks first.
    const dialogs = [];
    page.once("dialog", (d) => {
      dialogs.push(d.message());
      d.dismiss();
    });
    await tab(page, 0).click({ button: "right" });
    await page.getByRole("menuitem", { name: "Close tab" }).click();
    expect(dialogs[0]).toContain("Close “Untitled 2”? Its code isn't in saved work");
    await expect(names(page)).toHaveText(["Untitled 2", "Untitled 3", "Untitled 4", "Untitled 1"]);
  });

  test("documents stored before pinning existed load unpinned and in their order", async ({ page }) => {
    const legacy = { activeId: "b", documents: [{ id: "a", name: "One", languageId: "cpp", source: "int a = 1;", caret: { start: 0, end: 0 } }, { id: "b", name: "Two", languageId: "python", source: "b = 2", caret: { start: 0, end: 0 } }] };
    await seededPage(page, { [DOCUMENTS]: JSON.stringify(legacy), "iseecode.tour.v1": JSON.stringify({ offer: "dismissed" }) });
    await expect(names(page)).toHaveText(["One", "Two"]);
    await expect(page.locator(".doc-item.is-pinned")).toHaveCount(0);
    await expect(tab(page, 1)).toHaveAttribute("aria-current", "true");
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
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe(4);
    await expect(page.locator("#programInput")).toHaveValue("");
    await expect(page.locator("#detailView")).toBeHidden();
    const saved = JSON.stringify(await stored(page));
    expect(saved).not.toContain("Ada");
    await tab(page, 0).click();
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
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
