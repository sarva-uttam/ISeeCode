// FRONTEND-FINAL-A: header, editor toolbar, Save, Profile and empty states.
// Interactions that run programs are in frontend-run.spec.mjs.
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, setCaret, fileAction, saveCode, openOutput, fillProgramInput } from "./helpers.mjs";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

// Runtime files: none of these may be fetched by layout interactions.
const RUNTIME = /vendor\/(quickjs|pyodide|dotnet)\//;
function trackRuntimeRequests(page) {
  const requests = [];
  page.on("request", (r) => {
    if (RUNTIME.test(r.url())) requests.push(r.url());
  });
  return requests;
}

const box = (page, selector) => page.locator(selector).evaluate((el) => el.getBoundingClientRect().toJSON());

test.describe("header", () => {
  // R1: logo at the far left, Workspace · Lessons · Help, then (after the
  // flexible space) the language, Settings and Profile at the far right.
  test("logo, Workspace · Lessons · Help, then Settings and Profile; the document's language on its tab", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    const logo = await box(page, ".brand-logo--dark");
    expect(logo.width).toBeLessThanOrEqual(140);
    expect(logo.width).toBeGreaterThanOrEqual(120);
    // The image keeps its aspect ratio (640 × 109).
    expect(logo.height / logo.width).toBeCloseTo(109 / 640, 2);
    const topbar = await box(page, ".topbar");
    expect(topbar.height).toBeLessThanOrEqual(60);
    const brand = await box(page, ".brand");
    expect(brand.left).toBeLessThan(40);
    const order = [];
    for (const name of ["Workspace", "Lessons", "Help"]) order.push(await page.getByRole("button", { name, exact: true }).boundingBox());
    // The active document's language is on its tab (the header's Languages
    // list is the one language control).
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
    for (const control of [page.getByRole("button", { name: "Settings", exact: true }), page.getByRole("button", { name: "Profile", exact: true })]) order.push(await control.boundingBox());
    expect(order[0].x).toBeGreaterThan(brand.right);
    for (let i = 1; i < order.length; i += 1) expect(order[i].x, `control ${i}`).toBeGreaterThan(order[i - 1].x + order[i - 1].width - 1);
    // The flexible space: the right-hand group ends at the right edge.
    const profile = order[order.length - 1];
    expect(1366 - (profile.x + profile.width)).toBeLessThan(40);
    expect(order[3].x - (order[2].x + order[2].width)).toBeGreaterThan(300);
    // Icon buttons have accessible names and tooltips, and usable targets.
    for (const name of ["Settings", "Profile"]) {
      const button = page.getByRole("button", { name, exact: true });
      await expect(button).toHaveAttribute("title", /\S/);
      const b = await button.boundingBox();
      expect(Math.min(b.width, b.height), name).toBeGreaterThanOrEqual(40);
    }
    // The workspace is the current page.
    await expect(page.getByRole("button", { name: "Workspace", exact: true })).toHaveAttribute("aria-current", "page");
    await selectLanguage(page, "Python");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.getByRole("button", { name: /More/ })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("the logo has no backdrop: each theme shows its own transparent version", async ({ page }) => {
    await freshPage(page);
    await expect(page.locator(".brand")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(page.locator(".brand-logo--dark")).toBeVisible();
    await expect(page.locator(".brand-logo--light")).toBeHidden();
    await page.evaluate(() => window.__iseecode.preferences.set({ theme: "light" }));
    await expect(page.locator(".brand-logo--light")).toBeVisible();
    await expect(page.locator(".brand-logo--dark")).toBeHidden();
    await expect(page.locator(".brand")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    // The link has one name; the images themselves are decorative.
    await expect(page.getByRole("link", { name: "ISeeCode home" })).toBeVisible();
    await expect(page.locator(".brand img[alt='']")).toHaveCount(2);
  });

  // R5: the logo goes Home (the root URL); Workspace and Home's Start
  // coding go to #/workspace.
  test("Workspace, and the logo then Start coding, return to the workspace without reloading; the draft and caret are kept", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;\nint total = age * 2;");
    await setCaret(page, 5);
    const viaHome = async () => {
      await page.getByRole("link", { name: "ISeeCode home" }).click();
      await expect(page.locator('[data-view="home"]')).toBeVisible();
      await expect(page).toHaveURL(/\/$/);
      await page.locator('[data-view="home"]').getByRole("link", { name: "Start coding" }).click();
    };
    for (const back of [viaHome, () => page.getByRole("button", { name: "Workspace", exact: true }).click()]) {
      await page.getByRole("button", { name: "Help", exact: true }).click();
      await expect(page.locator('[data-view="help"]')).toBeVisible();
      await page.evaluate(() => (window.__notReloaded = true));
      await back();
      await expect(page.locator(".workspace")).toBeVisible();
      await expect(page).toHaveURL(/#\/workspace$/);
      expect(await page.evaluate(() => window.__notReloaded)).toBe(true);
      await expect(page.locator("#codeInput")).toHaveValue("int age = 45;\nint total = age * 2;");
      expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe(5);
    }
  });
});

test.describe("explanation views", () => {
  test("Live meaning and Walkthrough are tabs; switching never explains or runs anything", async ({ page }) => {
    await freshPage(page);
    const runtime = trackRuntimeRequests(page);
    const live = page.getByRole("tab", { name: "Live meaning" });
    const walk = page.getByRole("tab", { name: "Walkthrough" });
    await expect(live).toHaveAttribute("aria-selected", "true");
    await typeCode(page, "int age = 45;");
    // Before the first Explain, the Walkthrough tab says how to get one.
    await walk.click();
    await expect(walk).toHaveAttribute("aria-selected", "true");
    await expect(page.locator("#detailView")).toContainText("No walkthrough yet");
    await expect(page.locator(".walk-item")).toHaveCount(0);
    // Arrow keys move between the tabs.
    await walk.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(live).toBeFocused();
    await expect(page.locator("#liveView")).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(walk).toBeFocused();
    await page.getByRole("button", { name: "Explain code" }).click();
    await expect(page.locator(".walk-item")).toHaveCount(1);
    // An edit made while Live meaning is shown marks the walkthrough when
    // the tab is opened again; it is not rebuilt.
    await live.click();
    await page.locator("#codeInput").press("End");
    await page.keyboard.insertText("\nint b = 1;");
    await walk.click();
    await expect(page.locator("#staleBanner")).toBeVisible();
    await expect(page.locator(".walk-item")).toHaveCount(1);
    await expect(page.locator(".walk-lines").first()).toHaveAttribute("aria-disabled", "true");
    expect(runtime).toEqual([]);
  });
});

test.describe("toolbar", () => {
  test("File menu: New, Upload, Rename, Download, Clear and Close by keyboard; Escape returns focus", async ({ page }) => {
    await freshPage(page);
    const file = page.getByRole("button", { name: "File", exact: true });
    await file.focus();
    await page.keyboard.press("Enter");
    await expect(file).toHaveAttribute("aria-expanded", "true");
    const items = page.locator("#fileMenu [role=menuitem]");
    // R4 added the document actions.
    await expect(items).toHaveCount(6);
    for (const [i, name] of ["New document", "Upload file", "Rename document", "Download code", "Clear code", "Close document"].entries()) await expect(items.nth(i)).toContainText(name);
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("End");
    await expect(items.last()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.locator("#fileMenu")).toBeHidden();
    await expect(file).toBeFocused();
    // ArrowDown on the button opens it too.
    await page.keyboard.press("ArrowDown");
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator("#fileMenu")).toBeHidden();
  });

  test("cancelling Clear keeps the code; accepting empties the editor and shows the prompt", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    page.once("dialog", (d) => d.dismiss());
    await fileAction(page, "clearBtn");
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await expect(page.locator("#codeInput")).toHaveValue("");
    await expect(page.locator("#emptyNote")).toBeVisible();
  });

  test("Run is primary and Explain secondary for JavaScript, Python and C#; C++ has Explain primary and an honest note", async ({ page }) => {
    await freshPage(page);
    for (const label of ["JavaScript", "Python", "C#"]) {
      await selectLanguage(page, label);
      await expect(page.locator("#runBtn"), label).toBeVisible();
      await expect(page.locator("#runBtn"), label).toHaveClass(/primary-btn/);
      await expect(page.locator("#explainBtn"), label).toHaveClass(/secondary-btn/);
      await expect(page.locator("#runUnavailable"), label).toBeHidden();
      await expect(page.locator("#outputDrawer"), label).toBeVisible();
    }
    await selectLanguage(page, "C++");
    await expect(page.locator("#runBtn")).toBeHidden();
    await expect(page.locator("#explainBtn")).toHaveClass(/primary-btn/);
    await expect(page.locator("#runUnavailable")).toHaveText("C++ execution is not available yet");
    await expect(page.locator("#outputDrawer")).toBeHidden();
    // Nothing pretends to start.
    await expect(page.locator("body")).not.toContainText(/warming up|starting the c\+\+/i);
  });

  test("code text size lives in Settings only; the editor has no size controls", async ({ page }) => {
    await freshPage(page);
    await expect(page.getByRole("button", { name: /code text/i })).toHaveCount(0);
    await expect(page.locator("#fontSizeLabel")).toHaveCount(0);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(page.getByRole("spinbutton", { name: /Code text size/ })).toBeVisible();
  });

  test("Ctrl+Enter still explains; Explain and live meaning stay independent", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await expect(page.locator("#liveMeaning")).toContainText("age");
    await page.locator("#codeInput").press("Control+Enter");
    await expect(page.locator("#detailView")).toBeVisible();
  });
});

test.describe("Save from the editor", () => {
  test("names a copy, keeps the editor unchanged, returns focus to Save, and Profile lists it with language and date", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, 'name = input()\nprint(name)');
    await setCaret(page, 4);
    await fillProgramInput(page, "SECRET-INPUT");
    await page.locator("#saveBtn").click();
    const dialog = page.getByRole("dialog", { name: "Save to this browser" });
    await expect(dialog).toBeVisible();
    // R4: documents replaced the single draft; the document takes the name.
    await expect(dialog).toContainText("separate from your open documents");
    await expect(dialog).toContainText("The document takes the name you give.");
    await expect(dialog).toContainText("isn't a backup");
    const name = dialog.getByRole("textbox", { name: "Name" });
    await expect(name).toBeFocused();
    await expect(name).toHaveValue("My Python code");
    await name.fill("Greeting");
    await dialog.getByRole("button", { name: "Save", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("#saveBtn")).toBeFocused();
    await expect(page.locator("#editorStatus")).toHaveText("Saved “Greeting” in this browser. It is listed in Profile.");
    await expect(page.locator("#codeInput")).toHaveValue('name = input()\nprint(name)');
    expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe(4);
    await expect(page.locator("#programInput")).toHaveValue("SECRET-INPUT");
    await expect(page.locator(".doc-tab-name")).toHaveText(["Greeting"]);
    const stored = await page.evaluate(() => localStorage.getItem("iseecode.saved.v2"));
    expect(stored).toContain("Greeting");
    expect(stored).not.toContain("SECRET-INPUT");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    const card = page.locator(".saved-card");
    await expect(card).toHaveCount(1);
    await expect(card.getByRole("heading", { name: "Greeting" })).toBeVisible();
    await expect(card.locator(".lang-chip")).toHaveText("Python");
    await expect(card.locator(".saved-date")).toContainText("Saved");
    expect(errors).toEqual([]);
  });

  test("an empty name is refused on the field; an existing name is allowed and both are kept; Escape cancels", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.locator("#saveBtn").click();
    const name = page.locator("#saveName");
    await name.fill("   ");
    await page.locator("#saveConfirmBtn").click();
    await expect(page.locator("#saveDialog")).toBeVisible();
    await expect(name).toHaveAttribute("aria-invalid", "true");
    await expect(name).toHaveAccessibleDescription("Enter a name for this saved work.");
    await name.fill("Mine");
    await page.locator("#saveConfirmBtn").click();
    await expect(page.locator("#saveDialog")).toBeHidden();
    await page.locator("#saveBtn").click();
    await name.fill("Mine");
    await expect(name).toHaveAccessibleDescription("Saved work called “Mine” already exists. Saving keeps both.");
    await page.locator("#saveConfirmBtn").click();
    await page.locator("#saveBtn").click();
    await page.keyboard.press("Escape");
    await expect(page.locator("#saveDialog")).toBeHidden();
    await expect(page.locator("#saveBtn")).toBeFocused();
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator(".saved-card")).toHaveCount(2);
  });

  test("with no code, Save says so and opens nothing", async ({ page }) => {
    await freshPage(page);
    await page.locator("#saveBtn").click();
    await expect(page.locator("#saveDialog")).toBeHidden();
    await expect(page.locator("#editorStatus")).toHaveText("There is no code to save yet.");
  });

  test("blocked storage: the dialog reports it, stays open and nothing claims success", async ({ page }) => {
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "iseecode.saved.v2") throw new DOMException("blocked", "SecurityError");
        return original.call(this, key, value);
      };
    });
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await saveCode(page, "Mine");
    await expect(page.locator("#saveNameMessage")).toHaveText("Couldn't save: storage is blocked in this browser. Your code is still in the editor.");
    await expect(page.locator("#saveDialog")).toBeVisible();
    await expect(page.locator("#editorStatus")).not.toContainText("Saved");
  });
});

test.describe("Profile", () => {
  test("empty Profile explains Save and goes back to it", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator(".saved-empty")).toContainText("press Save in the editor toolbar");
    await expect(page.getByRole("textbox")).toHaveCount(0);
    await page.getByRole("button", { name: "Go to the editor" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#saveBtn")).toBeFocused();
  });

  // R4: Open puts saved work in its own document; nothing is replaced, so
  // there is nothing to confirm.
  test("open, rename and delete from a card; Open opens saved work in its own document", async ({ page }) => {
    await freshPage(page, {
      "iseecode.saved.v2": JSON.stringify([{ id: "x1", name: "Loop", source: "for i in range(3):\n    print(i)\n", languageId: "python", catalogueVersion: "v", createdAt: "2026-10-18T10:00:00.000Z", updatedAt: "2026-10-18T10:00:00.000Z" }]),
    });
    await typeCode(page, "int keep = 1;");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await page.getByRole("button", { name: "Open Loop" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#codeInput")).toHaveValue("for i in range(3):\n    print(i)\n");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator(".doc-tab-name")).toHaveText(["Untitled 1", "Loop"]);
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue("int keep = 1;");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    page.once("dialog", (d) => d.accept("Loop 2"));
    await page.getByRole("button", { name: "Rename Loop" }).click();
    await expect(page.locator("#profileStatus")).toHaveText("Renamed to “Loop 2”.");
    await expect(page.locator(".saved-date")).toContainText("renamed");
    await page.getByRole("button", { name: "Open Loop 2" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("for i in range(3):\n    print(i)\n");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Delete Loop 2" }).click();
    await expect(page.locator(".saved-card")).toHaveCount(0);
  });

  test("history migrated without a date shows no invented date", async ({ page }) => {
    await freshPage(page, { "iseecode-history": JSON.stringify([{ name: "Old", source: "x = 1" }]) });
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator(".saved-card")).toHaveCount(1);
    await expect(page.locator(".saved-card .saved-date")).toHaveCount(0);
    await expect(page.locator(".saved-card")).not.toContainText("1970");
  });

  // R4: Profile's New document opens an empty document beside the others;
  // the first keeps its code and (while the page is open) its Program input.
  test("New document: an empty document in the same language; the other keeps its code and Program input, and saved work is kept", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, "x = input()");
    await saveCode(page, "Kept");
    await fillProgramInput(page, "abc");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await page.getByRole("button", { name: "New document" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#codeInput")).toHaveValue("");
    await expect(page.locator("#codeInput")).toBeFocused();
    await expect(page.locator("#programInput")).toHaveValue("");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator(".doc-tab-name")).toHaveText(["Kept", "Untitled 1"]);
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue("x = input()");
    await expect(page.locator("#programInput")).toHaveValue("abc");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator(".saved-card")).toHaveCount(1);
  });
});

test.describe("empty states", () => {
  // Refinement checkpoint: no example buttons in the workspace. The empty
  // editor has a placeholder (never code), and a note under it points to
  // Lessons.
  test("the empty editor shows a placeholder, not code, and points to Lessons for examples", async ({ page }) => {
    const requests = trackRuntimeRequests(page);
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    const editor = page.locator("#codeInput");
    await expect(editor).toHaveAttribute("placeholder", "Write your code here.");
    await expect(editor).toHaveValue("");
    // The workspace offers no example controls.
    for (const name of ["Examples", "Load an example", "Load starter example"]) await expect(page.getByRole("button", { name })).toHaveCount(0);
    await expect(page.locator("#liveView")).toHaveText("Meaning follows the line your cursor is on: as you type, it explains that line.");
    const note = page.locator("#emptyNote");
    await expect(note).toHaveText("Need an example? Choose one in Lessons.");
    // The note is outside the editor.
    const noteBox = await note.boundingBox();
    const editorBox = await page.locator("#editorRoot").boundingBox();
    expect(noteBox.y).toBeGreaterThanOrEqual(editorBox.y + editorBox.height - 1);
    // Typing works normally and hides the note; emptying the editor shows it.
    await editor.click();
    await page.keyboard.insertText("let a");
    await expect(editor).toHaveValue("let a");
    await expect(note).toBeHidden();
    await editor.fill("");
    await expect(note).toBeVisible();
    // Lessons is a working link.
    await note.getByRole("link", { name: "Lessons" }).click();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    await expect(page).toHaveURL(/#\/lessons/);
    // Nothing ran, was inserted or downloaded.
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await expect(editor).toHaveValue("");
    expect(requests).toEqual([]);
  });

  test("lesson Try it still puts a lesson's program in the editor", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#codeInput")).not.toHaveValue("");
    await expect(page.locator("#emptyNote")).toBeHidden();
  });

  test("a restored draft is never replaced, and switching language inserts nothing", async ({ page }) => {
    await freshPage(page);
    await page.evaluate(() => localStorage.setItem("iseecode.draft.v2", JSON.stringify({ source: "int mine = 3;", languageId: "cpp", caret: { start: 0, end: 0 }, savedAt: new Date().toISOString() })));
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 3;");
    await expect(page.locator("#emptyNote")).toBeHidden();
    // Choosing a language keeps the restored draft in its own document and
    // opens a new, empty one: nothing is inserted.
    await selectLanguage(page, "Python");
    await expect(page.locator("#codeInput")).toHaveValue("");
    await expect(page.locator(".doc-tab")).toHaveCount(2);
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 3;");
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await selectLanguage(page, "C#");
    await expect(page.locator("#codeInput")).toHaveValue("");
    await expect(page.locator("#codeInput")).toHaveAttribute("placeholder", "Write your code here.");
    await expect(page.locator("#emptyNote")).toBeVisible();
  });
});

test.describe("Output drawer (layout only)", () => {
  test("collapsed on a fresh visit; Program input is reachable from its header; toggling downloads nothing", async ({ page }) => {
    const requests = trackRuntimeRequests(page);
    await freshPage(page);
    // INTERACTIVE-INPUT: Python asks in Output while it runs, so its header
    // has no Program input button; the open drawer offers "Provide input
    // before running" instead (program-input.spec.mjs).
    await selectLanguage(page, "Python");
    await expect(page.getByRole("button", { name: "Program input" })).toHaveCount(0);
    await selectLanguage(page, "C#");
    const toggle = page.getByRole("button", { name: /^Output/ });
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#outputBody")).toBeHidden();
    const inputButton = page.getByRole("button", { name: "Program input" });
    await expect(inputButton).toBeVisible();
    await inputButton.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator("#programInput")).toBeFocused();
    await page.keyboard.insertText("Ana");
    await toggle.click();
    await expect(page.locator("#outputBody")).toBeHidden();
    await expect(page.locator("#inputIndicator")).toHaveText("Input provided");
    await expect(page.locator(".drawer-head")).not.toContainText("Ana");
    // Opening the drawer doesn't take focus.
    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(toggle).toBeFocused();
    await expect(page.locator("#programInput")).toHaveValue("Ana");
    // JavaScript: no Program input anywhere.
    await selectLanguage(page, "JavaScript");
    await expect(page.locator("#programInputToggle")).toBeHidden();
    await openOutput(page);
    await expect(page.locator("#programInputArea")).toBeHidden();
    expect(requests).toEqual([]);
  });
});
