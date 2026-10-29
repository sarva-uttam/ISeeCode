// Reworked lesson families since Stage 8D.1, run in Chromium and Firefox
// (the older lesson checks in lessons.spec.mjs run in Chromium only).
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, fillProgramInput } from "./helpers.mjs";
import { figureProblems, expectFiguresSound, arrangementFlips } from "./lesson-helpers.mjs";

test.describe("lesson families", () => {
  // --- Stage 8D.1: keywords, identifiers, literals, operators and punctuation ---

  async function openParts(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /Keywords/ }).click();
    await page.waitForTimeout(150);
  }

  for (const [label, title] of [["C++", "Keywords, identifiers, literals, operators and punctuation"], ["Python", "Keywords, names, literals, operators and delimiters"], ["JavaScript", "Keywords, identifiers, literals, operators and punctuation"], ["C#", "Keywords, identifiers, literals, operators and punctuation"]]) {
    test(`Stage 8D.1 ${label}: figures and the summary table are anchored at desktop and phone widths in both themes`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await freshPage(page);
      await openParts(page, label);
      await expect(page.locator("#lessonTitle")).toHaveText(title);
      await expect(page.locator(".lesson-brief dd").first()).toHaveText(/^point at any piece/);
      await expect(page.locator(".lesson-figure")).toHaveCount(3);
      const table = page.locator(".lesson-table");
      await expect(table.locator("caption")).toContainText("The five kinds of token");
      await expect(table.locator('tbody th[scope="row"]')).toHaveCount(5);
      for (const width of [1400, 1024, 360]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
          await page.waitForTimeout(200);
          expect(await arrangementFlips(page)).toEqual([]);
          if (width > 360) for (const a of await page.locator(".lesson-figure").evaluateAll((f) => f.map((x) => x.dataset.arrangement))) expect(a).not.toBe("list");
          await expectFiguresSound(page);
          expect(await figureProblems(page)).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
          expect(await page.evaluate(() => { const w = document.querySelector(".lesson-table-wrap"); return w.scrollWidth <= w.clientWidth + 1; })).toBe(true);
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test("Stage 8D.1: every token is selectable by keyboard and tap, with a linear order", async ({ page }) => {
    await freshPage(page);
    await openParts(page, "C++");
    const first = page.locator(".lesson-figure").first();
    const linear = (await first.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    // R2: in source order, each part's code then its term (no numbers).
    expect(linear).toEqual(["int Keyword", "total Identifier", "= Punctuation", "price Identifier", "* Operator", "2 Literal", "; Punctuation"]);
    await first.locator(".lesson-label").nth(3).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(first.locator(".lesson-label").nth(4)).toHaveAttribute("aria-pressed", "true");
    expect(await first.locator(".tok.is-linked").allTextContents()).toEqual(["*"]);
    await expect(first.locator(".theory-item.is-selected")).toContainText("multiplies the value of price by 2");
    const library = page.locator(".lesson-figure").nth(2);
    await library.locator(".lesson-code .tok", { hasText: "cout" }).click();
    await expect(library.locator(".lesson-label.is-selected")).toContainText("Identifier");
    await expect(library.locator(".theory-item.is-selected")).toContainText("Not a keyword");
    await page.getByRole("button", { name: "Lessons" }).click();
    await openParts(page, "Python");
    const py = (await page.locator(".lesson-figure").first().locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(py).toEqual(["total Name", "= Delimiter", "price Name", "* Operator", "2 Literal"]);
  });

  test("Stage 8D.1: Try it asks first, keeps code and input when cancelled, and clears input when accepted", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("mine = input()");
    await fillProgramInput(page, "Ana");
    await openParts(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("mine = input()");
    await expect(page.locator("#programInput")).toHaveValue("Ana");
    await openParts(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator("#codeInput")).toHaveValue('price = 5\ntotal = price * 2\nready = total > 8\nif ready:\n    print("Big")\nprint(total)');
    // Accepted replacement clears the input; nothing fills it in.
    await expect(page.locator("#programInput")).toHaveValue("");
    await fillProgramInput(page, "typed by hand");
    await expect(page.locator("#programInput")).toHaveValue("typed by hand");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
  });

  test("Stage 8D.1: C++ loads a complete program and says Run is unavailable; JavaScript shows no input box", async ({ page }) => {
    // This test is about what loads, not the confirmation (covered above).
    page.on("dialog", (d) => d.accept());
    await freshPage(page);
    await openParts(page, "C++");
    await expect(page.locator(".lesson-execution-note")).toHaveText("The figures explain what the code would do. They are not recordings of a real run. Running C++ code is not available in ISeeCode yet. You can edit this example in the workspace with Try it in the editor.");
    await expect(page.locator("#lessonBody")).toContainText("Running C++ code is not available in ISeeCode yet. Compiled with a C++ compiler, the program is expected to print Big and then 10");
    await expect(page.locator("#lessonBody")).not.toContainText("Run in the editor");
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/^#include <iostream>\n\nint main\(\) \{\n    int price = 5;/);
    await expect(page.locator("#runBtn")).toBeHidden();
    await expect(page.locator("#runUnavailable")).toHaveText("C++ execution is not available yet");
    await expect(page.locator("#programInputArea")).toBeHidden();
    await openParts(page, "JavaScript");
    await expect(page.locator("#lessonBody")).toContainText("the runner offers no prompt() and no standard input");
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/^const price = 5;/);
    await expect(page.locator("#programInputArea")).toBeHidden();
  });

  test("Stage 8D.1: output explanations link to the lesson under each language's own title", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText('print("Hi")');
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.getByRole("button", { name: "Lesson: Keywords, names, literals, operators and delimiters" }).first().click();
    await expect(page.locator("#lessonTitle")).toHaveText("Keywords, names, literals, operators and delimiters");
    await expect(page.locator("#lessonsHeading")).toHaveText("Python lessons");
    await selectLanguage(page, "C++");
    await page.locator("#lessonList").getByRole("button", { name: /Keywords/ }).click();
    await expect(page.locator("#lessonTitle")).toHaveText("Keywords, identifiers, literals, operators and punctuation");
  });

  // --- LESSON-ASSIGNMENT: assignment ---------------------------------------------

  async function openAssignment(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Assignment/ }).click();
    await page.waitForTimeout(150);
  }

  for (const [label, title] of [["C++", "Assignment: changing a variable"], ["Python", "Assignment: binding a name again"], ["JavaScript", "Assignment: changing a variable"], ["C#", "Assignment: changing a variable"]]) {
    test(`LESSON-ASSIGNMENT ${label}: figures are anchored and stable at desktop and phone widths in both themes`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await freshPage(page);
      await openAssignment(page, label);
      await expect(page.locator("#lessonTitle")).toHaveText(title);
      await expect(page.locator(".lesson-brief dd").first()).toHaveText(/^read an assignment/);
      await expect(page.locator(".lesson-figure")).toHaveCount(5);
      await expect(page.locator(".lesson-steps li")).toHaveCount(5);
      for (const width of [1400, 1024, 360]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
          await page.waitForTimeout(200);
          expect(await arrangementFlips(page)).toEqual([]);
          if (width > 360) for (const a of await page.locator(".lesson-figure").evaluateAll((f) => f.map((x) => x.dataset.arrangement))) expect(a).not.toBe("list");
          await expectFiguresSound(page);
          await expectFiguresSound(page);
          expect(await figureProblems(page)).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test("LESSON-ASSIGNMENT: target, right-hand expression and comparison are selectable by keyboard and tap, with a linear order", async ({ page }) => {
    await freshPage(page);
    await openAssignment(page, "C++");
    const update = page.locator(".lesson-figure").nth(2);
    const linear = (await update.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    // R2: one-token parts in source order, then the expression they form.
    expect(linear).toEqual(["count Target", "= Assignment", "count Reads the value", "count + 1 Right-hand expression"]);
    // Tapping the count on the right selects the smallest part: the value read.
    await update.locator(".lesson-code .tok", { hasText: "count" }).nth(2).click();
    await expect(update.locator(".lesson-label.is-selected")).toContainText("Reads the value");
    // Tapping + selects the whole right-hand expression.
    await update.locator(".lesson-code .tok", { hasText: "+" }).click();
    await expect(update.locator(".lesson-label.is-selected")).toContainText("Right-hand expression");
    expect(await update.locator(".tok.is-linked").allTextContents()).toEqual(["count", "+", "1"]);
    await update.locator(".lesson-label").first().focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(update.locator(".lesson-label").nth(1)).toHaveAttribute("aria-pressed", "true");
    await expect(update.locator(".theory-item.is-selected")).toContainText("it stores the right side's value in count");
    // Assignment, initializer and comparison are three different labels.
    await page.getByRole("button", { name: "Lessons" }).click();
    await openAssignment(page, "JavaScript");
    const compare = page.locator(".lesson-figure").nth(3);
    const labels = (await compare.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(labels).toEqual(["= Assignment", "= Introduces initializer", "=== Strictly equal", "age === 46 Comparison"]);
  });

  test("LESSON-ASSIGNMENT: Try it asks first, keeps code and input when cancelled, and clears input when accepted", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("string mine = Console.ReadLine();");
    await fillProgramInput(page, "Ana\n");
    await openAssignment(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("string mine = Console.ReadLine();");
    await expect(page.locator("#programInput")).toHaveValue("Ana\n");
    await openAssignment(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C#");
    await expect(page.locator("#codeInput")).toHaveValue(/^using System;\n\nint age = 45;\nage = 46;\nint count = 1;\ncount = count \+ 1;\ncount \+= 2;\n/);
    await expect(page.locator("#programInput")).toHaveValue("");
    await fillProgramInput(page, "typed by hand");
    await expect(page.locator("#programInput")).toHaveValue("typed by hand");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
  });

  test("LESSON-ASSIGNMENT: C++ says Run is unavailable in the walkthrough and Try it; the program loads with Run disabled", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    await freshPage(page);
    await openAssignment(page, "C++");
    await expect(page.locator(".lesson-execution-note")).toHaveText("The figures explain what the code would do. They are not recordings of a real run. Running C++ code is not available in ISeeCode yet. You can edit this example in the workspace with Try it in the editor.");
    const walk = page.locator(".lesson-section", { hasText: "Teaching walkthrough" });
    await expect(walk).toContainText("it is not a recorded execution. Running C++ code is not available in ISeeCode yet.");
    await expect(page.locator("#lessonBody")).not.toContainText("Run in the editor");
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/^#include <iostream>\n\nint main\(\) \{\n    int age = 45;\n    age = 46;/);
    await expect(page.locator("#runBtn")).toBeHidden();
    await expect(page.locator("#runUnavailable")).toHaveText("C++ execution is not available yet");
    await expect(page.locator("#programInputArea")).toBeHidden();
  });

  test("LESSON-ASSIGNMENT: assignment explanations link to the lesson under each language's own title", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("age = 45\nage = 46");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.getByRole("button", { name: "Lesson: Assignment: binding a name again" }).first().click();
    await expect(page.locator("#lessonTitle")).toHaveText("Assignment: binding a name again");
    await expect(page.locator("#lessonsHeading")).toHaveText("Python lessons");
    await selectLanguage(page, "C#");
    await page.locator("#lessonList").getByRole("button", { name: /^Assignment/ }).click();
    await expect(page.locator("#lessonTitle")).toHaveText("Assignment: changing a variable");
  });

  // --- LESSON-PROGRAM-LAYOUT: how a program is laid out ---------------------------

  async function openLayout(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: "How a program is laid out" }).click();
    await page.waitForTimeout(150);
  }

  for (const [label, figures, steps] of [["C++", 4, 7], ["Python", 4, 6], ["JavaScript", 3, 5], ["C#", 5, 6]]) {
    test(`LESSON-PROGRAM-LAYOUT ${label}: figures are anchored and stable at desktop and phone widths in both themes`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await freshPage(page);
      await openLayout(page, label);
      await expect(page.locator("#lessonTitle")).toHaveText("How a program is laid out");
      await expect(page.locator(".lesson-brief dd").first()).toHaveText(/^look at a small complete/);
      await expect(page.locator(".lesson-figure")).toHaveCount(figures);
      await expect(page.locator(".lesson-steps li")).toHaveCount(steps);
      for (const width of [1400, 1024, 360]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
          await page.waitForTimeout(200);
          expect(await arrangementFlips(page)).toEqual([]);
          if (width > 360) for (const a of await page.locator(".lesson-figure").evaluateAll((f) => f.map((x) => x.dataset.arrangement))) expect(a).not.toBe("list");
          expect(await figureProblems(page)).toEqual([]);
          await expectFiguresSound(page);
          expect(await figureProblems(page)).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test("LESSON-PROGRAM-LAYOUT: sections, statements and the call are selectable by keyboard and tap, with a linear order", async ({ page }) => {
    await freshPage(page);
    await openLayout(page, "C#");
    const overview = page.locator(".lesson-figure").first();
    const linear = (await overview.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(linear).toEqual(["using System; Namespace", "static int Add(…) { … } Method", "static void Main() { … } Entry point", "class Program { … } Class"]);
    // Tapping a token inside Main selects the smallest section around it.
    await overview.locator(".lesson-code .tok", { hasText: "WriteLine" }).first().click();
    await expect(overview.locator(".lesson-label.is-selected")).toContainText("Entry point");
    const order = page.locator(".lesson-figure").nth(3);
    const steps = (await order.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    // R5.4: in source order, the call before the statement that holds it.
    expect(steps.map((s) => s.replace(/^.* (Runs \w+|Call)$/, "$1"))).toEqual(["Runs 1st", "Call", "Runs 2nd", "Runs 3rd"]);
    // Tapping ( in the call selects the call, not the whole statement.
    await order.locator(".lesson-code .tok", { hasText: "(" }).nth(2).click();
    await expect(order.locator(".lesson-label.is-selected")).toContainText("Call");
    expect(await order.locator(".tok.is-linked").allTextContents()).toEqual(["Add", "(", "2", ",", "3", ")"]);
    // Keyboard: from the call's term, Tab reaches the statement holding it
    // (source order since R5.4).
    await order.locator(".lesson-label").nth(1).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(order.locator(".lesson-label").nth(2)).toHaveAttribute("aria-pressed", "true");
    await expect(order.locator(".lesson-label").nth(2)).toContainText("Runs 2nd");
    await expect(order.locator(".theory-item.is-selected")).toContainText("the program calls Add first");
    const walk = (await page.locator(".lesson-steps li").allInnerTexts());
    expect(walk[0]).toMatch(/^Source arrangement/);
    expect(walk[1]).toMatch(/^Definition/);
    expect(walk[3]).toMatch(/^Call/);
    expect(walk[4]).toMatch(/^Return to the caller/);
  });

  test("LESSON-PROGRAM-LAYOUT: Try it asks first, keeps code and input when cancelled, and clears input when accepted", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("name = input()");
    await fillProgramInput(page, "Ana");
    await openLayout(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("name = input()");
    await expect(page.locator("#programInput")).toHaveValue("Ana");
    await openLayout(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator("#codeInput")).toHaveValue(/^import math\n\ndef add\(a, b\):\n    return a \+ b\n\nprint\("Start"\)/);
    await expect(page.locator("#programInput")).toHaveValue("");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
  });

  test("LESSON-PROGRAM-LAYOUT: C++ can be studied but not run; JavaScript loads with no input box", async ({ page }) => {
    page.on("dialog", (d) => d.accept());
    await freshPage(page);
    await openLayout(page, "C++");
    await expect(page.locator(".lesson-execution-note")).toHaveText("The figures explain what the code would do. They are not recordings of a real run. Running C++ code is not available in ISeeCode yet. You can edit this example in the workspace with Try it in the editor.");
    await expect(page.locator("#lessonBody")).toContainText("where you can study it with Explain");
    await expect(page.locator("#lessonBody")).not.toContainText("Run in the editor");
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/^#include <iostream>\n\nint add\(int a, int b\) \{/);
    await expect(page.locator("#runBtn")).toBeHidden();
    await expect(page.locator("#runUnavailable")).toHaveText("C++ execution is not available yet");
    await expect(page.locator("#programInputArea")).toBeHidden();
    await openLayout(page, "JavaScript");
    await expect(page.locator("#lessonBody")).toContainText("ordinary synchronous script in a sandbox");
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/^function add\(a, b\) \{/);
    await expect(page.locator("#programInputArea")).toBeHidden();
  });

  test("LESSON-PROGRAM-LAYOUT: function, import and include explanations link to the lesson", async ({ page }) => {
    await freshPage(page);
    for (const [label, code] of [["JavaScript", "function add(a, b) {\n  return a + b;\n}"], ["Python", "import math"], ["C++", "#include <iostream>"]]) {
      await selectLanguage(page, label);
      await page.locator("#codeInput").fill(code);
      await page.getByRole("button", { name: "Explain", exact: true }).click();
      await page.getByRole("button", { name: "Lesson: How a program is laid out" }).first().click();
      await expect(page.locator("#lessonTitle")).toHaveText("How a program is laid out");
      await expect(page.locator("#lessonsHeading")).toHaveText(`${label} lessons`);
      await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    }
  });
});
