// Stage 4: quick live meaning versus detailed Explain, source mapping,
// freshness and step selection. Each test fails on console errors.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, setCaret, liveMeaning } from "./helpers.mjs";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

const CPP = `#include <iostream>
using namespace std;

// Doubles a number
int twice(int n) {
    return n * 2;
}

int main() {
    int age = 45;
    age = 46;
    int total =
        twice(age);
    if (age > 18) {
        cout << "Adult" << endl;
    }
    return 0;
}`;

async function load(page, source) {
  await page.locator("#codeInput").fill(source);
  await page.locator("#codeInput").dispatchEvent("input");
}

const offsetOf = (text, needle, extra = 0) => text.indexOf(needle) + extra;
const explainBtn = (page) => page.getByRole("button", { name: "Explain", exact: true });
const card = (page, label) => page.locator(".walk-item").filter({ has: page.locator(".walk-lines", { hasText: new RegExp(`^${label}$`) }) });

test.describe("quick live meaning", () => {
  test("follows the caret through earlier lines, multi-line statements, closers and blank lines", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await load(page, CPP);
    const steps = [
      [offsetOf(CPP, "age = 46"), "Line 11", "Changes age to 46."],
      [offsetOf(CPP, "int age = 45"), "Line 10", "Creates a whole-number variable called age, starting at 45."],
      [offsetOf(CPP, "twice(age);", 4), "Lines 12–13", "Creates a whole-number variable called total, starting with the result of twice(age)."],
      [offsetOf(CPP, "    }\n    return", 4), "Line 16", "Closes the body of the if statement that starts on line 14."],
      [offsetOf(CPP, "int twice"), "Line 5", "Defines a function called twice that returns a whole-number value. It takes n as a parameter."],
    ];
    for (const [offset, lines, meaning] of steps) {
      await setCaret(page, offset);
      await expect(page.locator("#liveView .live-lines")).toHaveText(lines);
      await expect(liveMeaning(page)).toHaveText(meaning);
    }
    await setCaret(page, CPP.indexOf("\n\n") + 1);
    await expect(page.locator("#liveView .live-title")).toHaveText("Blank line");
    expect(errors).toEqual([]);
  });

  test("an unfinished = before a new declaration is 'still being written', then 'check this' once left", async ({ page }) => {
    await freshPage(page);
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int age =\nint b = 2;");
    await expect(page.locator("#liveView .state-badge")).toHaveText("Still being written");
    await expect(liveMeaning(page)).toHaveText("The declaration of age is still waiting for its starting value after =: line 2 starts a new declaration.");
    await page.keyboard.insertText("\nint c = 3;");
    await expect(page.locator(".gutter-line.has-problem")).toHaveText(["! 1"]);
    await expect(liveMeaning(page)).toHaveText("Creates a whole-number variable called c, starting at 3.");
  });
});

test.describe("detailed Explain", () => {
  test("adds context, theory, an example and mistakes that the live view does not show", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await load(page, CPP);
    await setCaret(page, offsetOf(CPP, "int age = 45"));
    const live = await page.locator("#liveView").innerText();
    expect(live).not.toContain("declaration with initialization");
    expect(live).not.toContain("Theory");

    await explainBtn(page).click();
    const item = card(page, "Line 10");
    await expect(item).toHaveClass(/is-focus/);
    await expect(item.locator(".walk-quick")).toHaveText("Creates a whole-number variable called age, starting at 45.");
    // The focused step opens its first two sections.
    await expect(item.locator("details").nth(0)).toHaveAttribute("open", "");
    await expect(item.locator(".components-table tbody tr")).toHaveCount(5);
    await expect(item.locator(".components-table")).toContainText("Introduces initializer");
    await expect(item).toContainText("The whole statement is a variable declaration with initialization");
    await expect(item).toContainText("Later, age = …; without a type is an assignment");
    await item.locator("summary", { hasText: "Theory and example" }).click();
    await expect(item.locator(".example-code")).toBeVisible();
    await expect(item.locator("summary", { hasText: "Common mistakes" })).toHaveCount(1);
    // Other steps start collapsed.
    await expect(card(page, "Line 11").locator("details[open]")).toHaveCount(0);
    // Overview counts constructs and lines separately.
    await expect(page.locator(".detail-section").first()).toContainText("15 constructs (statements, block parts and comments) across 18 lines");
    await expect(page.locator(".detail-section").first()).toContainText("Nothing has been run");
    expect(errors).toEqual([]);
  });

  test("walkthrough steps map to the right source: comments, blank lines, multi-line statements, closers", async ({ page }) => {
    await freshPage(page);
    await load(page, CPP);
    await explainBtn(page).click();
    const items = await page.locator(".walk-item").evaluateAll((els) => els.map((el) => [el.querySelector(".walk-lines").textContent, el.querySelector(".walk-code").textContent]));
    const lines = CPP.split("\n");
    for (const [label, code] of items) {
      const [, a, b] = /^Lines? (\d+)(?:–(\d+))?$/.exec(label);
      expect(code, label).toBe(lines.slice(Number(a) - 1, Number(b || a)).join("\n").trim());
    }
    await expect(card(page, "Line 4")).toContainText("A comment");
    await expect(page.locator(".walk-blank", { hasText: "Blank line 3" })).toHaveCount(1);
    await expect(page.locator(".walk-blank", { hasText: "Blank line 8" })).toHaveCount(1);
    await expect(card(page, "Lines 12–13")).toBeVisible();
    await expect(card(page, "Line 18").locator(".walk-quick")).toHaveText("Closes the body of the main function that starts on line 9.");
  });

  test("Python: indented blocks are described where they end, and the attention list is honest", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await load(page, "for i in range(3):\n    print(i)\nx = (1 +\n     2)\nlambda y: y");
    await explainBtn(page).click();
    await expect(page.locator(".block-end")).toHaveText(["End of the indented block of the for loop on line 1."]);
    await expect(card(page, "Lines 3–4").locator(".walk-quick")).toHaveText("Creates a variable called x and gives it the result of (1 + 2).");
    const attention = page.locator('section[aria-labelledby="attTitle"]');
    await expect(attention).toContainText("Line 5");
    await expect(attention).toContainText("Not covered yet");
    await expect(attention).toContainText("not a verdict that the code is wrong");
  });
});

test.describe("freshness", () => {
  test("a stale walkthrough links nothing; Explain again uses the newest code and links again", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await load(page, "int a = 1;\nint b = 2;");
    await explainBtn(page).click();
    const row = card(page, "Line 1").locator(".components-table tbody tr").nth(1);
    await card(page, "Line 1").locator("details").first().evaluate((d) => { d.open = true; });
    await row.hover();
    await expect(page.locator("#codeOverlay .tok.is-linked")).toHaveText(["a"]);

    // Insert a line above: token numbers and line numbers no longer match.
    await setCaret(page, 0);
    await page.keyboard.insertText("// first\n");
    await expect(page.locator("#staleBanner")).toBeVisible();
    await page.mouse.move(0, 0);
    await row.hover();
    await expect(page.locator("#codeOverlay .tok.is-linked")).toHaveCount(0);
    const lineButton = card(page, "Line 1").locator(".walk-lines");
    await expect(lineButton).toHaveAttribute("aria-disabled", "true");
    const caretBefore = await page.locator("#codeInput").evaluate((el) => el.selectionStart);
    await lineButton.click({ force: true });
    await expect(page.getByRole("button", { name: "Explain again" })).toBeFocused();
    expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe(caretBefore);

    await page.getByRole("button", { name: "Explain again" }).click();
    await expect(page.locator("#staleBanner")).toBeHidden();
    await expect(page.locator(".walk-item")).toHaveCount(3);
    await expect(card(page, "Line 2").locator(".walk-code")).toHaveText("int a = 1;");
    await expect(card(page, "Line 2").locator(".walk-lines")).not.toHaveAttribute("aria-disabled", "true");
    // (This step may be the focused one, whose sections start open.)
    await card(page, "Line 2").locator("details").first().evaluate((d) => { d.open = true; });
    await card(page, "Line 2").locator(".components-table tbody tr").nth(1).hover();
    await expect(page.locator("#codeOverlay .tok.is-linked")).toHaveText(["a"]);
    expect(errors).toEqual([]);
  });

  test("lessons, uploads and saved work follow the same rules while a walkthrough is open", async ({ page }) => {
    await freshPage(page);
    page.on("dialog", (d) => d.accept());
    await load(page, "int a = 1;");
    await explainBtn(page).click();
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#staleBanner")).toBeVisible();

    await explainBtn(page).click();
    const example = await page.locator(".walk-code").allTextContents();
    // R4: a file opens in its own document, which has no walkthrough yet;
    // the first document keeps its own, still fresh.
    await page.locator("#fileInput").setInputFiles({ name: "b.cpp", mimeType: "text/plain", buffer: Buffer.from("int b = 2;") });
    await expect(page.locator("#detailView")).toBeHidden();
    await explainBtn(page).click();
    await expect(page.locator(".walk-code")).toHaveText(["int b = 2;"]);
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#detailView")).toBeVisible();
    await expect(page.locator("#staleBanner")).toBeHidden();
    await expect(page.locator(".walk-code")).toHaveText(example);
    await page.locator(".doc-tab").nth(1).click();
    await expect(page.locator(".walk-code")).toHaveText(["int b = 2;"]);

    // Saved work in another language replaces the walkthrough entirely.
    await page.evaluate(() => localStorage.setItem("iseecode.saved.v2", JSON.stringify([{ id: "p1", name: "Py", source: "x = 1", languageId: "python", createdAt: "2026-01-01T00:00:00Z" }])));
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await page.getByRole("button", { name: "Open Py" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator("#detailView")).toBeHidden();
    await expect(page.locator("#detailBody")).toBeEmpty();
  });
});

test.describe("step selection", () => {
  test("keyboard: a step's line button moves the caret there and scrolls it into view", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    const code = Array.from({ length: 40 }, (_, i) => `int v${i} = ${i};`).join("\n");
    await load(page, code);
    await setCaret(page, 0);
    await explainBtn(page).click();
    const button = card(page, "Line 35").locator(".walk-lines");
    await button.focus();
    await page.keyboard.press("Enter");
    const state = await page.locator("#codeInput").evaluate((el) => {
      const lh = parseFloat(getComputedStyle(el).lineHeight);
      const line = el.value.slice(0, el.selectionStart).split("\n").length;
      const top = (line - 1) * lh;
      return { line, visible: top >= el.scrollTop && top + lh <= el.scrollTop + el.clientHeight, value: el.value };
    });
    expect(state).toEqual({ line: 35, visible: true, value: code });
    await expect(page.locator("#codeInput")).toBeFocused();
    await expect(page.locator("#detailView")).toBeVisible();
    await expect(page.locator("#liveView")).toBeHidden();
    expect(await page.locator("#codeOverlay").evaluate((el) => el.scrollTop)).toBe(await page.locator("#codeInput").evaluate((el) => el.scrollTop));
    expect(errors).toEqual([]);
  });
});

test.describe("step selection on a phone", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("tapping a step returns to the editor at that code", async ({ page }) => {
    await freshPage(page);
    await load(page, "int a = 1;\nint b = 2;\nint c = 3;");
    await explainBtn(page).tap();
    await expect(page.locator(".editor-panel")).toBeHidden();
    await card(page, "Line 3").locator(".walk-lines").tap();
    await expect(page.locator(".editor-panel")).toBeVisible();
    expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe("int a = 1;\nint b = 2;\n".length);
    await expect(page.locator("#liveView .live-lines")).toHaveText("Line 3");
  });
});

test("HTML-like Python source is literal in the live view and walkthrough", async ({ page }) => {
  const errors = trackErrors(page);
  await freshPage(page);
  await selectLanguage(page, "Python");
  const source = 'print("<script>window.__pwned=1</script>")';
  await load(page, source);
  await expect(liveMeaning(page)).toContainText("<script>window.__pwned=1</script>");
  await explainBtn(page).click();
  await expect(page.locator(".walk-code")).toHaveText([source]);
  expect(await page.locator("#learningPanel script").count()).toBe(0);
  expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
  expect(errors).toEqual([]);
});

test("a wrapped editor header never overlaps the editor (detailed view, 1366×768 and 1024×768)", async ({ page }) => {
  await freshPage(page);
  await load(page, CPP);
  await explainBtn(page).click();
  for (const size of [{ width: 1366, height: 768 }, { width: 1024, height: 768 }]) {
    await page.setViewportSize(size);
    await expect(page.locator("#detailView")).toBeVisible();
    for (const id of ["#explainBtn", "#fileBtn", "#saveBtn"]) {
      const button = await page.locator(id).boundingBox();
      const editor = await page.locator(".editor").boundingBox();
      expect(button.y + button.height, `${size.width}: ${id}`).toBeLessThanOrEqual(editor.y);
    }
  }
});
