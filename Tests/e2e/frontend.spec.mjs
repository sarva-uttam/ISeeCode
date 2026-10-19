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
  test("logo at most 130px, Lessons · Help · More · Profile, then Languages (with the selection) and Settings", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    const logo = await box(page, ".brand-logo");
    expect(logo.width).toBeLessThanOrEqual(130);
    expect(logo.width).toBeGreaterThanOrEqual(110);
    // The image keeps its aspect ratio (2121 × 633).
    expect(logo.height / logo.width).toBeCloseTo(633 / 2121, 2);
    const topbar = await box(page, ".topbar");
    expect(topbar.height).toBeLessThanOrEqual(60);
    const brand = await box(page, ".brand");
    const lessons = await page.getByRole("button", { name: "Lessons", exact: true }).boundingBox();
    // About 32px between the brand and the navigation.
    expect(lessons.x - brand.right).toBeGreaterThanOrEqual(24);
    const languages = page.getByRole("button", { name: "Languages", exact: true });
    await expect(languages).toHaveAccessibleDescription("C++");
    await expect(languages).toContainText("C++");
    const settings = await page.getByRole("button", { name: "Settings", exact: true }).boundingBox();
    const lang = await languages.boundingBox();
    expect(lang.x).toBeGreaterThan(lessons.x);
    expect(settings.x).toBeGreaterThan(lang.x);
    await selectLanguage(page, "Python");
    await expect(languages).toHaveAccessibleDescription("Python");
    expect(errors).toEqual([]);
  });

  test("the logo stays readable: a light backdrop on the dark theme, none on the light theme", async ({ page }) => {
    await freshPage(page);
    const dark = await page.locator(".brand").evaluate((el) => getComputedStyle(el).backgroundColor);
    expect(dark).toBe("rgb(248, 250, 252)");
    await page.evaluate(() => window.__iseecode.preferences.set({ theme: "light" }));
    await expect(page.locator(".brand")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });
});

test.describe("toolbar", () => {
  test("File menu: Upload, Download and Clear by keyboard; Escape returns focus", async ({ page }) => {
    await freshPage(page);
    const file = page.getByRole("button", { name: "File", exact: true });
    await file.focus();
    await page.keyboard.press("Enter");
    await expect(file).toHaveAttribute("aria-expanded", "true");
    const items = page.locator("#fileMenu [role=menuitem]");
    await expect(items).toHaveCount(3);
    await expect(items.nth(0)).toContainText("Upload file");
    await expect(items.nth(1)).toContainText("Download code");
    await expect(items.nth(2)).toContainText("Clear code");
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
    await expect(page.locator("#emptyPrompt")).toBeVisible();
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
    await expect(dialog).toContainText("separate from your draft");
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

  test("open, rename and delete from a card; Open keeps the replacement confirmation", async ({ page }) => {
    await freshPage(page, {
      "iseecode.saved.v2": JSON.stringify([{ id: "x1", name: "Loop", source: "for i in range(3):\n    print(i)\n", languageId: "python", catalogueVersion: "v", createdAt: "2026-10-18T10:00:00.000Z", updatedAt: "2026-10-18T10:00:00.000Z" }]),
    });
    await typeCode(page, "int keep = 1;");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Open Loop" }).click();
    await expect(page.locator('[data-view="profile"]')).toBeVisible();
    await page.getByRole("button", { name: "Back to editor" }).last().click();
    await expect(page.locator("#codeInput")).toHaveValue("int keep = 1;");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    page.once("dialog", (d) => d.accept("Loop 2"));
    await page.getByRole("button", { name: "Rename Loop" }).click();
    await expect(page.locator("#profileStatus")).toHaveText("Renamed to “Loop 2”.");
    await expect(page.locator(".saved-date")).toContainText("renamed");
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Open Loop 2" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("for i in range(3):\n    print(i)\n");
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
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

  test("New snippet: cancel changes nothing; accepting empties the editor and clears Program input, keeping saved work", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, "x = input()");
    await saveCode(page, "Kept");
    await fillProgramInput(page, "abc");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "New snippet" }).click();
    await expect(page.locator('[data-view="profile"]')).toBeVisible();
    await page.getByRole("button", { name: "Back to editor" }).last().click();
    await expect(page.locator("#codeInput")).toHaveValue("x = input()");
    await expect(page.locator("#programInput")).toHaveValue("abc");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "New snippet" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#codeInput")).toHaveValue("");
    await expect(page.locator("#codeInput")).toBeFocused();
    await expect(page.locator("#programInput")).toHaveValue("");
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator(".saved-card")).toHaveCount(1);
  });
});

test.describe("empty states", () => {
  test("the empty editor prompts without touching the code; Load an example loads a complete program", async ({ page }) => {
    const requests = trackRuntimeRequests(page);
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    const prompt = page.locator("#emptyPrompt");
    await expect(prompt).toBeVisible();
    await expect(page.locator("#liveView")).toHaveText("Meaning follows the line your cursor is on: as you type, it explains that line.Load starter example");
    await expect(prompt).toContainText("Start typing JavaScript");
    await expect(page.locator("#codeInput")).toHaveValue("");
    // Clicking the prompt's text reaches the editor (the prompt takes no
    // pointer events), and line 1 and the line numbers stay clear of it.
    const text = await page.locator(".empty-prompt-text").boundingBox();
    const gutter = await page.locator(".gutter-wrap").boundingBox();
    expect(text.x).toBeGreaterThanOrEqual(gutter.x + gutter.width);
    await page.mouse.click(text.x + 10, text.y + text.height / 2);
    await expect(page.locator("#codeInput")).toBeFocused();
    await page.keyboard.insertText("let a");
    await expect(prompt).toBeHidden();
    await page.locator("#codeInput").fill("");
    await expect(prompt).toBeVisible();
    await page.getByRole("button", { name: "Load an example" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/console\.log\("Big"\);/);
    await expect(page.locator("#codeInput")).toBeFocused();
    await expect(prompt).toBeHidden();
    // Nothing ran and no runtime was downloaded.
    await expect(page.locator("#runOutput")).toHaveCount(0);
    expect(requests).toEqual([]);
  });

  test("the empty Meaning panel offers the starter example; for C++ it is for exploring with Explain", async ({ page }) => {
    await freshPage(page);
    await expect(page.locator("#liveView")).toContainText("Meaning follows the line your cursor is on");
    await expect(page.locator("#liveView")).toContainText("for exploring with Explain");
    await page.getByRole("button", { name: "Load starter example" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/std::cout << "Big\\n";/);
  });

  test("a restored draft is never replaced, and switching language inserts nothing", async ({ page }) => {
    await freshPage(page);
    await page.evaluate(() => localStorage.setItem("iseecode.draft.v2", JSON.stringify({ source: "int mine = 3;", languageId: "cpp", caret: { start: 0, end: 0 }, savedAt: new Date().toISOString() })));
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 3;");
    await expect(page.locator("#emptyPrompt")).toBeHidden();
    await selectLanguage(page, "Python");
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 3;");
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await selectLanguage(page, "C#");
    await expect(page.locator("#codeInput")).toHaveValue("");
    await expect(page.locator("#emptyPrompt")).toContainText("Start typing C#");
  });
});

test.describe("Output drawer (layout only)", () => {
  test("collapsed on a fresh visit; Program input is reachable from its header; toggling downloads nothing", async ({ page }) => {
    const requests = trackRuntimeRequests(page);
    await freshPage(page);
    await selectLanguage(page, "Python");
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
