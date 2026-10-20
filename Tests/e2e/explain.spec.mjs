import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, setCaret, liveMeaning } from "./helpers.mjs";

test.describe("two explanation levels", () => {
  test("EXP-01/EXP-04: live meaning while typing and for an earlier line", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;\nage = 46;");
    await expect(liveMeaning(page)).toHaveText("Changes age to 46.");
    await setCaret(page, 3);
    await expect(liveMeaning(page)).toHaveText("Creates a whole-number variable called age, starting at 45.");
    await expect(page.locator("#liveView .live-lines")).toHaveText("Line 1");
    // The editor gutter marks the focused line.
    await expect(page.locator(".gutter-line.is-focus")).toHaveText(["1"]);
  });

  test("EXP-01: the caret's component is emphasised and selectable", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await setCaret(page, 5); // inside "age"
    const selected = page.locator("#liveView .component.is-selected");
    await expect(selected).toContainText("age");
    await expect(selected).toContainText("Identifier");
    await expect(page.locator("#liveView .component-detail")).toContainText("Identifier naming a variable");
    await page.locator('#liveView .component[data-part="3"]').click();
    await expect(page.locator("#liveView .component-detail")).toContainText("Integer literal");
  });

  test("EXP-06: incomplete, malformed, unsupported and empty states are distinct", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age =");
    await expect(page.locator("#liveView .state-badge")).toHaveText("Still being written");
    await expect(liveMeaning(page)).toHaveText("The declaration of age is still being written: a starting value is needed after =.");

    await page.keyboard.insertText(" 45\nint b = 1;");
    await setCaret(page, 0);
    await expect(page.locator("#liveView .state-badge")).toHaveText("Still being written");
    await setCaret(page, "int age = 45\nint".length);
    // Line 1 is no longer being edited, so its missing ; is flagged.
    await expect(page.locator(".gutter-line.has-problem")).toHaveText(["! 1"]);

    await page.locator("#codeInput").fill("");
    await typeCode(page, "template <typename T> T id(T x);");
    await expect(page.locator("#liveView .state-badge")).toHaveText("Not covered yet");
    await expect(liveMeaning(page)).toContainText("doesn't mean the code is wrong");

    await page.locator("#codeInput").fill("");
    await expect(page.locator("#liveView")).toContainText("Meaning follows the line");
  });

  test("EXP-02/EXP-07/TERM-02: Explain builds a detailed walkthrough", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int main() {\n    int age = 45;\n    age = 46;\n}");
    await setCaret(page, "int main() {\n    int a".length);
    await page.getByRole("button", { name: "Explain", exact: true }).click();

    await expect(page.locator("#detailView")).toBeVisible();
    await expect(page.getByRole("tab", { name: "Walkthrough" })).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("tab", { name: "Live meaning" })).toHaveAttribute("aria-selected", "false");
    await expect(page.locator(".walk-item")).toHaveCount(4);
    const focus = page.locator(".walk-item.is-focus");
    await expect(focus).toContainText("You are here");
    await expect(focus.locator(".walk-title")).toHaveText("Variable declaration");
    // Five named components with their roles.
    const rows = focus.locator(".components-table tbody tr");
    await expect(rows).toHaveCount(5);
    await expect(rows.locator("td:nth-child(2)")).toHaveText(["Type", "Identifier", "Introduces initializer", "Literal", "Terminator"]);
    // Assignment on line 3 is distinguished from initialization.
    const assign = page.locator(".walk-item").nth(2);
    await expect(assign.locator(".walk-title")).toHaveText("Assignment");
    await assign.getByText("What each part is called").click();
    await expect(assign.locator(".components-table")).toContainText("Assignment");
    // The closing brace names its block.
    await expect(page.locator(".walk-item").nth(3)).toContainText("Closes the body of the main function that starts on line 1.");
    // Static explanation, not execution.
    await expect(page.locator("#detailBody")).toContainText("Nothing has been run");
  });

  test("EXP-05/LANG-06: edits and language changes mark detail stale; Explain again refreshes", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await page.keyboard.press("Control+Enter");
    await expect(page.locator("#detailView")).toBeVisible();
    await expect(page.locator("#staleBanner")).toBeHidden();

    await page.locator("#codeInput").click();
    await page.keyboard.press("End");
    await page.keyboard.insertText("\nage = 46;");
    await expect(page.locator("#staleBanner")).toBeVisible();
    await expect(page.locator("#detailView")).toHaveAttribute("data-stale", "true");
    // The live meaning keeps working while detail is stale.
    await page.getByRole("button", { name: "Explain again" }).click();
    await expect(page.locator("#staleBanner")).toBeHidden();
    await expect(page.locator(".walk-item")).toHaveCount(2);

    // A language change discards the walkthrough instead of keeping the old
    // language's explanation on screen.
    await selectLanguage(page, "C#");
    await expect(page.locator("#detailView")).toBeHidden();
    await expect(page.locator("#detailBody")).toBeEmpty();
    await expect(page.locator("#liveView")).toBeVisible();
  });

  test("UX-03: returning from detail keeps draft, caret and scroll", async ({ page }) => {
    await freshPage(page);
    const lines = Array.from({ length: 60 }, (_, i) => `int v${i} = ${i};`).join("\n");
    await typeCode(page, lines);
    const caret = lines.indexOf("int v40");
    await setCaret(page, caret);
    await page.locator("#codeInput").evaluate((el) => (el.scrollTop = 500));
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    // R1: the Live meaning tab switches the view back; focus stays on the tab.
    const liveTab = page.getByRole("tab", { name: "Live meaning" });
    await liveTab.click();
    const view = () => page.locator("#codeInput").evaluate((el) => ({ value: el.value, start: el.selectionStart, scrollTop: el.scrollTop, focused: document.activeElement === el }));
    expect(await view()).toEqual({ value: lines, start: caret, scrollTop: 500, focused: false });
    await expect(liveTab).toBeFocused();
    await expect(page.locator("#liveView")).toBeVisible();
    // Escape from inside the walkthrough returns to the editor, focused.
    await page.getByRole("tab", { name: "Walkthrough" }).click();
    await page.locator(".walk-lines").first().focus();
    await page.keyboard.press("Escape");
    await expect(page.locator("#liveView")).toBeVisible();
    expect(await view()).toEqual({ value: lines, start: caret, scrollTop: 500, focused: true });
  });

  const SAMPLES = [
    ["C++", "int age = 45;", "Creates a whole-number variable called age, starting at 45."],
    ["Python", "age = 45", "Creates a variable called age and gives it 45."],
    ["JavaScript", "let age = 45;", "Creates a variable called age, starting at 45."],
    ["C#", "int age = 45;", "Creates a whole-number variable called age, starting at 45."],
  ];
  for (const [label, code, quick] of SAMPLES) {
    test(`EXP-03: live and detailed explanations in ${label}`, async ({ page }) => {
      await freshPage(page);
      await selectLanguage(page, label);
      await typeCode(page, code);
      await expect(liveMeaning(page)).toHaveText(quick);
      await page.getByRole("button", { name: "Explain", exact: true }).click();
      await expect(page.locator("#detailMeta")).toContainText(label);
      await expect(page.locator(".walk-item")).toHaveCount(1);
      await expect(page.locator(".walk-item .walk-quick")).toHaveText(quick);
      await expect(page.locator(".walk-item .components-table tbody tr").first()).toBeVisible();
    });
  }

  test("Python block ends are described without closing braces", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, 'if x > 1:\n    print("big")\nprint("done")');
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-blank .block-end")).toHaveText("End of the indented block of the if statement on line 1.");
  });
});
