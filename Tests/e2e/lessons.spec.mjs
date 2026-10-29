import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";
import { figureProblems, expectFiguresSound, arrangementFlips } from "./lesson-helpers.mjs";

test.describe("structure lessons", () => {
  // R2: single-line syntax uses the aligned format: each term under its
  // token, in its colour (LESSON-VISUAL-DECOMPOSITION: or joined to it by a
  // short arrow when terms would collide).
  test("TERM-01: the worked C++ example has five labelled components, each term under its token", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /Variables: declaration/ }).click();
    const figure = page.locator(".lesson-figure").first();
    await expect(figure.locator(".lesson-code")).toHaveText("int age = 45;");
    await expect(figure.locator(".lesson-label .label-text")).toHaveText(["Type", "Identifier", "Introduces initializer", "Literal", "Terminator"]);
    await page.waitForTimeout(100);
    await expect(figure).toHaveAttribute("data-arrangement", "annotated");
    expect(await figureProblems(page)).toEqual([]);
  });

  test("TERM-07: terms and marks stay anchored after font changes, zoom-like text scaling and phone layout", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /Loops/ }).click();
    await page.waitForTimeout(100);
    await expectFiguresSound(page);

    await page.evaluate(() => (document.documentElement.style.fontSize = "24px"));
    await page.waitForTimeout(150);
    await expectFiguresSound(page);

    // A phone with 28px text leaves too little width for the marked-up
    // code: the figure deliberately switches to its list arrangement.
    await page.evaluate(() => (document.documentElement.style.fontSize = "28px"));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    const arrangements = await page.locator(".lesson-figure").evaluateAll((f) => f.map((x) => x.dataset.arrangement));
    expect(arrangements).toContain("list");
    for (const a of arrangements) expect(["annotated", "list"]).toContain(a);
    await expectFiguresSound(page);

    await page.evaluate(() => (document.documentElement.style.fontSize = ""));
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(150);
    await expectFiguresSound(page);
  });

  test("TERM-06/TERM-08: components are keyboard selectable and have a linear text equivalent", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /Variables: declaration/ }).click();
    const label = page.locator(".lesson-label").nth(1);
    await label.focus();
    await page.keyboard.press("Enter");
    await expect(label).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".lesson-code .tok.is-linked")).toHaveText("age");
    await expect(page.locator(".theory-item.is-selected")).toContainText("Identifier");
    // Reading order: code text, then its term.
    const linear = await page.locator(".lesson-figure").first().locator(".lesson-labels li").allInnerTexts();
    expect(linear.map((t) => t.replace(/\s+/g, " ").trim())).toEqual(["int Type", "age Identifier", "= Introduces initializer", "45 Literal", "; Terminator"]);
    await expect(page.locator(".figure-marks").first()).toHaveAttribute("aria-hidden", "true");
    // Touch: tapping selects too.
    await page.locator(".lesson-label").nth(3).dispatchEvent("click");
    await expect(page.locator(".theory-item.is-selected")).toContainText("Literal");
  });

  test("TERM-04: each language has its own worked example", async ({ page }) => {
    await freshPage(page);
    const examples = {};
    for (const [label, expected] of [["C++", "int age = 45;"], ["Python", "age = 45"], ["JavaScript", "let age = 45;"], ["C#", "int age = 45;"]]) {
      await selectLanguage(page, label);
      await page.getByRole("button", { name: "Lessons" }).click();
      await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
      await expect(page.locator("#lessonsHeading")).toHaveText(`${label} lessons`);
      await expect(page.locator(".lesson-code").first()).toHaveText(expected);
      examples[label] = await page.locator(".lesson-figure").first().locator(".label-text").allTextContents();
      await page.getByRole("button", { name: "Lessons" }).click();
    }
    expect(examples.Python).toEqual(["Name", "Assignment", "Literal"]);
    expect(examples.JavaScript[0]).toBe("Declaration");
  });

  test("Stage 7D.1: each lesson says its figures are not recorded executions, and whether Run is available", async ({ page }) => {
    await freshPage(page);
    const RUN = "The figures explain what the code would do. They are not recordings of a real run. To run the code, use Try it here below, or press Try it in the editor, then Run.";
    for (const [label, note] of [
      ["JavaScript", RUN],
      ["Python", RUN],
      ["C++", "The figures explain what the code would do. They are not recordings of a real run. Running C++ code is not available in ISeeCode yet. You can edit this example in the workspace with Try it in the editor."],
      ["C#", RUN],
    ]) {
      await selectLanguage(page, label);
      await page.getByRole("button", { name: "Lessons" }).click();
      await page.locator("#lessonList").getByRole("button", { name: /^Conditions/ }).click();
      await expect(page.locator(".lesson-execution-note")).toHaveText(note);
      await expect(page.locator("#lessonBody")).not.toContainText("ISeeCode doesn't run it");
      await page.getByRole("button", { name: "Lessons" }).click();
    }
  });

  test("lesson links from explanations open the lesson in the current language", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("for i in range(3):\n    print(i)");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.getByRole("button", { name: "Lesson: Loops" }).first().click();
    await expect(page.locator("#lessonTitle")).toHaveText("Loops");
    await expect(page.locator("#lessonsHeading")).toHaveText("Python lessons");
  });

  // --- Stage 6A: the annotated variables lesson ---------------------------------

  async function openVariables(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    await page.waitForTimeout(150);
  }

  for (const [label, first] of [["C++", "int age = 45;"], ["Python", "age = 45"], ["JavaScript", "let age = 45;"], ["C#", "int age = 45;"]]) {
    test(`Stage 6A ${label}: both examples are anchored at desktop and phone widths with no overlaps`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await freshPage(page);
      await openVariables(page, label);
      const figures = page.locator(".lesson-figure");
      await expect(figures).toHaveCount(2);
      await expect(figures.nth(0).locator(".lesson-code")).toHaveText(first);
      await expect(figures.nth(0).locator(".figure-heading")).toBeVisible();
      await expect(figures.nth(0).locator("figcaption")).toBeVisible();
      await expect(page.locator(".lesson-section :is(h2, h3)").first()).toHaveText("How the parts work together");
      // R2: both are one-line syntax, so aligned on a desktop; on a phone the
      // terms become a list under the unchanged code (no squeezed labels).
      expect(await figures.evaluateAll((f) => f.map((x) => x.dataset.arrangement))).toEqual(["annotated", "annotated"]);
      expect(await figureProblems(page)).toEqual([]);
      await page.setViewportSize({ width: 360, height: 800 });
      await page.waitForTimeout(200);
      // Python's short lines may still fit aligned at 360px.
      for (const arrangement of await figures.evaluateAll((f) => f.map((x) => x.dataset.arrangement))) expect(["annotated", "list"]).toContain(arrangement);
      expect(await figureProblems(page)).toEqual([]);
      expect(await figureProblems(page)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test("Stage 6A: long labels and enlarged text switch to a list without overlap", async ({ page }) => {
    await freshPage(page);
    await openVariables(page);
    await page.evaluate(() => {
      const long = ["Typbezeichnung des Schlüsselworts", "Bezeichner der Variablen", "Einleitung des Initialisierers", "Ganzzahliges Literal", "Abschließendes Semikolon"];
      document.querySelectorAll(".lesson-figure")[0].querySelectorAll(".label-text").forEach((el, i) => (el.textContent = long[i]));
      document.documentElement.style.fontSize = "28px";
    });
    await page.waitForTimeout(250);
    await expect(page.locator(".lesson-figure").first()).toHaveAttribute("data-arrangement", "list");
    expect(await figureProblems(page)).toEqual([]);
    // Back to normal text: the marked-up arrangement returns.
    await page.evaluate(() => (document.documentElement.style.fontSize = ""));
    await page.reload();
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    await page.waitForTimeout(150);
    await expect(page.locator(".lesson-figure").first()).toHaveAttribute("data-arrangement", "annotated");
    expect(await figureProblems(page)).toEqual([]);
  });

  test("Stage 6A: tapping code or theory, and keyboard focus, select the same component everywhere", async ({ page }) => {
    await freshPage(page);
    await openVariables(page, "JavaScript");
    const figure = page.locator(".lesson-figure").first();
    // Tap the literal in the code.
    await figure.locator(".lesson-code .tok", { hasText: "45" }).tap().catch(() => figure.locator(".lesson-code .tok", { hasText: "45" }).click());
    await expect(figure.locator(".lesson-label").nth(3)).toHaveAttribute("aria-pressed", "true");
    await expect(figure.locator(".theory-item.is-selected")).toContainText("Literal");
    // R5.4: the selected part's explanation shows right under the figure.
    await expect(figure.locator(".figure-detail")).toBeVisible();
    await expect(figure.locator(".figure-detail")).toContainText("Literal");
    await expect(figure.locator(".lesson-code .tok.is-linked")).toHaveText("45");
    // Click a theory item (the list opens from its summary).
    await figure.locator(".theory-title").click();
    await figure.locator(".theory-item").first().click();
    await expect(figure.locator(".lesson-label").first()).toHaveAttribute("aria-pressed", "true");
    await expect(figure.locator(".lesson-code .tok.is-linked")).toHaveText("let");
    // Keyboard: Tab to a label and press Space.
    await figure.locator(".lesson-label").nth(1).focus();
    await page.keyboard.press("Tab");
    await expect(figure.locator(".lesson-label").nth(2)).toBeFocused();
    await page.keyboard.press("Space");
    await expect(figure.locator(".lesson-code .tok.is-linked")).toHaveText("=");
    await expect(figure.locator(".theory-item.is-selected")).toContainText("introduces the initializer");
    // The selected label is marked without colour (pressed state, underline).
    expect(await figure.locator(".lesson-label.is-selected .label-text").evaluate((el) => getComputedStyle(el).textDecorationLine)).toContain("underline");
    // Linear reading order of the contrast example.
    const linear = await page.locator(".lesson-figure").nth(1).locator(".lesson-labels li").allInnerTexts();
    expect(linear.map((t) => t.replace(/\s+/g, " ").trim())).toEqual(["age Identifier", "= Assignment", "46 Literal", "; Terminator"]);
  });

  test("Stage 6A: both themes draw visible term bars and readable terms", async ({ page }) => {
    await freshPage(page);
    await openVariables(page);
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      const colours = await page.locator(".lesson-figure").first().evaluate((figure) => {
        const bg = getComputedStyle(document.querySelector(".lesson-body")).backgroundColor;
        return { bg, strokes: [...figure.querySelectorAll(".lesson-label")].map((a) => getComputedStyle(a).borderTopColor), label: getComputedStyle(figure.querySelector(".label-text")).color };
      });
      expect(colours.strokes).toHaveLength(5);
      for (const stroke of colours.strokes) expect(stroke).not.toBe(colours.bg);
      expect(colours.label).not.toBe(colours.bg);
    }
  });

  test("Stage 6A: Try it keeps the language, asks before replacing, and Back keeps unrelated work", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("total = 1");
    await openVariables(page);
    await expect(page.locator("#lessonTitle")).toHaveText("Variables: names and assignment");
    // Back to editor: nothing changes.
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("total = 1");
    // Try it, cancelled: the editor keeps the learner's code.
    await openVariables(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#lessonTitle")).toBeVisible();
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("total = 1");
    // Try it, accepted: the lesson's code, same language, fully explained.
    await openVariables(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue('age = 45\nage = 46\nname = "Ana"');
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-item")).toHaveCount(3);
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
    // Run is still identified as unavailable.
    await expect(page.locator("body")).not.toContainText("Program output:");
  });

  test("Stage 6A: explanation links open the variables lesson in the current language", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int age = 45;\nage = 46;");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.getByRole("button", { name: "Lesson: Variables: declaration and initialization" }).first().click();
    await expect(page.locator("#lessonTitle")).toHaveText("Variables: declaration and initialization");
    await expect(page.locator("#lessonsHeading")).toHaveText("C# lessons");
    await expect(page.locator(".lesson-code").nth(1)).toHaveText("int age = 45;\nage = 46;");
  });

  // --- Stage 6B: lines, expressions, statements and blocks ----------------------

  async function openStructure(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /Lines, expressions/ }).click();
    await page.waitForTimeout(150);
  }

  const FIGURES = {
    "C++": ["int price = 4;\nint total = price * 3;", "int price = 4;\nint total = price * 3\n    + 10;", "int x = 3; int y = 2;", "if (score > 10) {\n    level = 2;\n    score = 0;\n}"],
    Python: ["price = 4\ntotal = price * 3", "price = 4\ntotal = (price * 3\n         + 10)", "if score > 10:\n    level = 2\n    score = 0\nprint(level)"],
    JavaScript: ["let price = 4;\nlet total = price * 3;", "let price = 4;\nlet total = price * 3\n  + 10;", "if (score > 10) {\n  level = 2;\n  score = 0;\n}"],
    "C#": ["int price = 4;\nint total = price * 3;", "int price = 4;\nint total = price * 3\n    + 10;", "int x = 3; int y = 2;", "if (score > 10)\n{\n    level = 2;\n    score = 0;\n}"],
  };

  for (const [label, codes] of Object.entries(FIGURES)) {
    test(`Stage 6B ${label}: tokens and ranges are anchored in both themes at desktop and phone widths`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await freshPage(page);
      await openStructure(page, label);
      await expect(page.locator("#lessonTitle")).toHaveText("Lines, expressions, statements and blocks");
      const figures = page.locator(".lesson-figure");
      expect(await figures.locator(".lesson-code").allTextContents()).toEqual(codes);
      for (const width of [1400, 360]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
          await page.waitForTimeout(200);
          await expectFiguresSound(page);
          await expectFiguresSound(page);
          expect(await figureProblems(page)).toEqual([]);
          expect(await figureProblems(page)).toEqual([]);
          // Marks are drawn in a visible colour (not the page's): brackets'
          // edges and braces' strokes.
          const visible = await figures.last().evaluate((figure) => {
            const bg = getComputedStyle(document.body).backgroundColor;
            const brackets = [...figure.querySelectorAll(".figure-bracket")].filter((m) => m.getBoundingClientRect().width).map((m) => getComputedStyle(m).borderBottomColor);
            const braces = [...figure.querySelectorAll(".figure-brace path")].filter((m) => m.getBoundingClientRect().height).map((m) => getComputedStyle(m).stroke);
            if (figure.dataset.arrangement === "list") return brackets.length + braces.length === 0;
            return [...brackets, ...braces].length > 0 && [...brackets, ...braces].every((c) => c !== bg && c !== "none");
          });
          expect(visible).toBe(true);
          // R5.4: marked up on a desktop; a list where it doesn't fit.
          if (width === 1400) expect(await figures.evaluateAll((f) => f.map((x) => x.dataset.arrangement))).toEqual(codes.map(() => "annotated"));
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test("Stage 6B: nested ranges — the code selects the smallest part; labels, theory and keyboard select the larger ones", async ({ page }) => {
    await freshPage(page);
    await openStructure(page, "C++");
    const first = page.locator(".lesson-figure").first();
    // Tap * : inside both the expression and the statement → the expression.
    await first.locator(".lesson-code .tok", { hasText: "*" }).click();
    await expect(first.locator(".lesson-label.is-selected")).toContainText("Expression");
    expect(await first.locator(".lesson-code .tok.is-linked").allTextContents()).toEqual(["price", "*", "3"]);
    await expect(first.locator(".figure-bracket.is-selected")).toHaveAttribute("data-index", "2");
    // Explicit controls reach the larger parts the token belongs to.
    await expect(first.locator(".figure-detail .figure-parent")).toHaveText(["Declaration statement"]);
    // Tap = : only in the statement → the whole statement, from int to ;.
    await first.locator(".lesson-code .tok", { hasText: "=" }).nth(1).click();
    await expect(first.locator(".lesson-label.is-selected")).toContainText("Declaration statement");
    expect(await first.locator(".lesson-code .tok.is-linked").allTextContents()).toEqual(["int", "total", "=", "price", "*", "3", ";"]);
    // Tap total : its own token role, not the statement.
    await first.locator(".lesson-code .tok", { hasText: "total" }).click();
    await expect(first.locator(".lesson-label.is-selected")).toContainText("Identifier");
    // The block figure, by keyboard: Tab to the Block label and press Space.
    const block = page.locator(".lesson-figure").nth(3);
    await block.locator(".lesson-label").nth(1).focus();
    await page.keyboard.press("Tab");
    await expect(block.locator(".lesson-label").nth(2)).toBeFocused();
    await page.keyboard.press("Space");
    await expect(block.locator(".lesson-label").nth(2)).toHaveAttribute("aria-pressed", "true");
    expect((await block.locator(".lesson-code .tok.is-linked").allTextContents()).join(" ")).toBe("{ level = 2 ; score = 0 ; }");
    await expect(block.locator(".theory-item.is-selected")).toContainText("Compound statement");
    // Non-colour cues: thicker marker, underlined code, underlined label.
    const cues = await block.evaluate((figure) => ({
      mark: getComputedStyle(figure.querySelector(".figure-brace.is-selected path")).strokeWidth,
      other: getComputedStyle(figure.querySelector(".figure-brace:not(.is-selected) path")).strokeWidth,
      code: getComputedStyle(figure.querySelector(".tok.is-linked")).textDecorationLine,
      label: getComputedStyle(figure.querySelector(".lesson-label.is-selected .label-text")).textDecorationLine,
    }));
    expect(parseFloat(cues.mark)).toBeGreaterThan(parseFloat(cues.other));
    expect(cues.code).toContain("underline");
    expect(cues.label).toContain("underline");
    // Theory click selects the if statement.
    await block.locator(".theory-title").click();
    await block.locator(".theory-item").nth(3).click();
    await expect(block.locator(".lesson-label").nth(3)).toHaveAttribute("aria-pressed", "true");
    // Linear reading order: the statements, then the block, then the if.
    const linear = (await block.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(linear).toEqual(["level = 2; Statement 1", "score = 0; Statement 2", "{ … } Block", "if (…) { … } if statement"]);
    const theory = (await block.locator(".theory-item .theory-head").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(theory).toEqual(linear.map((t, i) => `${i + 1} ${t}`));
  });

  test("Stage 6B: Python shows the block by indentation, with the line after it outside", async ({ page }) => {
    await freshPage(page);
    await openStructure(page, "Python");
    const block = page.locator(".lesson-figure").nth(2);
    await block.locator(".lesson-code .tok", { hasText: "print" }).click();
    await expect(block.locator(".lesson-label.is-selected")).toContainText("After the block");
    await block.getByRole("button", { name: /Block/ }).first().click();
    expect((await block.locator(".lesson-code .tok.is-linked").allTextContents()).join(" ")).toBe("level = 2 score = 0");
    await expect(block.locator(".lesson-code")).not.toContainText("{");
  });

  test("Stage 6B: Try it loads a valid program in the same language, after confirmation", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int mine = 1;");
    await openStructure(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 1;");
    await openStructure(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C#");
    await expect(page.locator("#codeInput")).toHaveValue(/^using System;\n\nint price = 4;\nint total = price \* 3\n    \+ 10;[\s\S]*Console\.WriteLine\(level\);$/);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
    await expect(page.locator(".walk-item").filter({ has: page.locator(".walk-lines", { hasText: /^Lines 4–5$/ }) })).toHaveCount(1);
    await expect(page.locator("body")).not.toContainText("Program output:");
  });

  test("Stage 6B: a declaration's explanation links to the structure lesson; variables still opens", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("let total = 4 * 3;");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.getByRole("button", { name: "Lesson: Lines, expressions, statements and blocks" }).first().click();
    await expect(page.locator("#lessonTitle")).toHaveText("Lines, expressions, statements and blocks");
    await expect(page.locator("#lessonsHeading")).toHaveText("JavaScript lessons");
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    await expect(page.locator(".lesson-figure")).toHaveCount(2);
    await page.waitForTimeout(150);
    expect(await figureProblems(page)).toEqual([]);
  });

  // --- Stage 6B.1: genuinely wide code ------------------------------------------

  const WIDE = "int total = firstPrice * quantity + secondPrice * quantity + deliveryCharge;\nif (total > 100) {\n    discount = total * 15 / 100 + loyaltyBonusForReturningCustomers;\n    total = total - discount;\n}";

  async function addWideFigure(page) {
    await page.evaluate(async (code) => {
      const { createLessonFigure } = await import("/ui/js/views/lessonFigure.js");
      // Explicit source ranges, as lesson content has them.
      const at = (find) => ({ find, at: [code.indexOf(find), code.indexOf(find) + find.length] });
      const figure = createLessonFigure({ languageId: "cpp", example: { heading: "Wide", code, annotate: [
        { id: "total", ...at("total"), label: "Identifier" },
        { id: "expression", ...at("firstPrice * quantity + secondPrice * quantity + deliveryCharge"), span: "text", label: "Expression", role: "range" },
        { id: "statement-1", ...at("discount = total * 15 / 100 + loyaltyBonusForReturningCustomers;"), span: "lines", label: "Statement 1", role: "range" },
        { id: "statement-2", ...at("total = total - discount;"), span: "lines", label: "Statement 2", role: "range" },
        { id: "block", ...at(code.slice(code.indexOf("{"))), show: "{ … }", span: "lines", label: "Block", role: "range" },
      ] } });
      document.querySelector("#lessonBody").replaceChildren(figure.element);
    }, WIDE);
    await page.waitForTimeout(300);
  }

  // Everything stays inside the figure. The code scrolls sideways only
  // when one name is wider than the box (names are never split).
  async function containment(page) {
    return page.evaluate(() => {
      const figure = document.querySelector(".lesson-figure");
      const stage = figure.querySelector(".lesson-stage").getBoundingClientRect();
      const pre = figure.querySelector(".lesson-code");
      const problems = [];
      const widest = Math.max(...[...pre.querySelectorAll(".tok")].map((t) => t.getBoundingClientRect().width));
      if (pre.scrollWidth > pre.clientWidth + 1 && widest < pre.clientWidth - 40) problems.push("code scrolls sideways");
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 && figure.getBoundingClientRect().right > document.documentElement.clientWidth + 1) problems.push("figure overflows the page");
      for (const el of figure.querySelectorAll(".figure-bracket, .figure-brace, .lesson-label")) {
        const b = el.getBoundingClientRect();
        if (b.width && (b.left < stage.left - 1 || b.right > stage.right + 1)) problems.push(`${el.getAttribute("class")} ${el.dataset.index} leaves the figure`);
      }
      return problems;
    });
  }

  // R5.4: genuinely wide code. At 1400px it fits marked up (with the
  // smaller code size if needed); narrower or with enlarged text it becomes
  // the list, with the code unchanged and no name split.
  for (const [width, font, arrangement] of [[1400, "", "annotated"], [1400, "26px", "list"], [700, "", "list"], [360, "", "list"], [360, "26px", "list"]]) {
    test(`Stage 6B.1: wide code at ${width}px${font ? ` with ${font} text` : ""} stays readable (${arrangement})`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await page.setViewportSize({ width, height: 900 });
      await freshPage(page);
      await page.getByRole("button", { name: "Lessons" }).click();
      if (font) await page.evaluate((f) => (document.documentElement.style.fontSize = f), font);
      await addWideFigure(page);
      const figure = page.locator(".lesson-figure");
      await expect(figure).toHaveAttribute("data-arrangement", arrangement);
      await expect(figure.locator(".lesson-code")).toHaveText(WIDE);
      expect(await containment(page)).toEqual([]);
      expect(await figureProblems(page)).toEqual([]);
      // No name is broken across rows.
      expect(await figure.locator(".tok").evaluateAll((ts) => ts.filter((t) => t.getClientRects().length > 1).map((t) => t.textContent))).toEqual([]);
      // Keyboard, tap and the linear list behave the same in every arrangement.
      await figure.getByRole("button", { name: /Statement 2$/ }).focus();
      await page.keyboard.press("Space");
      expect(await figure.locator(".tok.is-linked").allTextContents()).toEqual(["total", "=", "total", "-", "discount", ";"]);
      await figure.locator(".tok", { hasText: "loyaltyBonusForReturningCustomers" }).click();
      await expect(figure.locator(".lesson-label.is-selected")).toContainText("Statement 1");
      expect((await figure.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim().split(" ").at(-1))).toEqual(["Identifier", "Expression", "1", "2", "Block"]);
      expect(errors).toEqual([]);
    });
  }

  test("Stage 6B.1: at phone width the structure figures are lists that stay inside the page", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 });
    await freshPage(page);
    await openStructure(page, "C++");
    const figures = page.locator(".lesson-figure");
    // At this width the figures over several lines are lists; the short
    // ones fit marked up now that tokens are no longer widened
    // (LESSON-VISUAL-DECOMPOSITION). Nothing scrolls or leaves its figure,
    // nothing collides, and the code is unchanged.
    const arrangements = await figures.evaluateAll((f) => f.map((x) => x.dataset.arrangement));
    expect(arrangements[1]).toBe("list");
    expect(arrangements[3]).toBe("list");
    expect(arrangements.every((a) => a === "annotated" || a === "list")).toBe(true);
    expect(await containment(page)).toEqual([]);
    expect(await figureProblems(page)).toEqual([]);
  });

  // --- Stage 6C: conditions and comparisons --------------------------------------

  async function openConditions(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Conditions/ }).click();
    await page.waitForTimeout(150);
  }

  for (const [label, count] of [["C++", 4], ["Python", 5], ["JavaScript", 4], ["C#", 4]]) {
    test(`Stage 6C ${label}: conditions figures are anchored in both themes at desktop and phone widths`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await freshPage(page);
      await openConditions(page, label);
      await expect(page.locator("#lessonTitle")).toHaveText("Conditions and comparisons");
      await expect(page.locator(".lesson-figure")).toHaveCount(count);
      for (const width of [1400, 360]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
          await page.waitForTimeout(200);
          await expectFiguresSound(page);
          await expectFiguresSound(page);
          expect(await figureProblems(page)).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test("Stage 6C: selecting an operator, a branch by keyboard, and the linear order", async ({ page }) => {
    await freshPage(page);
    await openConditions(page, "C++");
    const comparison = page.locator(".lesson-figure").first();
    await comparison.locator(".lesson-code .tok", { hasText: ">=" }).click();
    await expect(comparison.locator(".lesson-label.is-selected")).toContainText("Comparison operator");
    // Tapping the selected part again clears the selection.
    await comparison.locator(".lesson-code .tok", { hasText: ">=" }).click();
    await expect(comparison.locator(".lesson-label.is-selected")).toHaveCount(0);
    const branches = page.locator(".lesson-figure").nth(2);
    await branches.locator(".lesson-label").first().focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(branches.locator(".lesson-label").nth(1)).toHaveAttribute("aria-pressed", "true");
    expect((await branches.locator(".tok.is-linked").allTextContents()).join(" ")).toBe("{ price = 10 ; }");
    await expect(branches.locator(".theory-item.is-selected")).toContainText("Branch if true");
    const linear = (await branches.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(linear).toEqual(["if Keyword", "{ … } Branch if true", "else { … } else branch", "if (…) { … } else { … } if statement"]);
  });

  test("Stage 6C: Try it loads a complete conditions program in the same language, after confirmation", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("let mine = 1;");
    await openConditions(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("let mine = 1;");
    await openConditions(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("JavaScript");
    await expect(page.locator("#codeInput")).toHaveValue(/^let age = 20;\nlet adult = age >= 18;\nlet price = 0;\nif \(age >= 18\) \{/);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("Program output:");
  });

  test("Stage 6C: an if explanation links to the conditions lesson", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int age = 20;\nif (age >= 18)\n{\n}");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.getByRole("button", { name: "Lesson: Conditions and comparisons" }).first().click();
    await expect(page.locator("#lessonTitle")).toHaveText("Conditions and comparisons");
    await expect(page.locator("#lessonsHeading")).toHaveText("C# lessons");
  });

  // --- Stage 6D: loops ------------------------------------------------------------

  async function openLoops(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await page.waitForTimeout(150);
  }

  for (const label of ["C++", "Python", "JavaScript", "C#"]) {
    test(`Stage 6D ${label}: loop figures are anchored and stable in both themes at desktop and phone widths`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await freshPage(page);
      await openLoops(page, label);
      await expect(page.locator("#lessonTitle")).toHaveText("Loops");
      await expect(page.locator(".lesson-figure")).toHaveCount(4);
      await expect(page.locator(".lesson-steps li")).toHaveCount(5);
      for (const width of [1400, 360]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
          await page.waitForTimeout(200);
          expect(await arrangementFlips(page)).toEqual([]);
          await expectFiguresSound(page);
          expect(await figureProblems(page)).toEqual([]);
          expect(await figureProblems(page)).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
          // A figure keeps its arrows only if no name, number or string is split across rows
          // (these examples' tokens are all short enough to fit on one row).
          const split = await page.evaluate(() => [...document.querySelectorAll('.lesson-figure:not([data-arrangement="list"]) .lesson-code .tok')].filter((t) => t.getClientRects().length > 1).map((t) => t.textContent));
          expect(split).toEqual([]);
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test("Stage 6D: selecting the update and the body by keyboard and tap; linear order", async ({ page }) => {
    await freshPage(page);
    await openLoops(page, "Python");
    const loop = page.locator(".lesson-figure").nth(3);
    await loop.locator(".lesson-code .tok", { hasText: "+" }).click();
    await expect(loop.locator(".lesson-label.is-selected")).toContainText("Update");
    expect(await loop.locator(".tok.is-linked").allTextContents()).toEqual(["count", "=", "count", "+", "1"]);
    await loop.locator(".lesson-label").nth(3).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(loop.locator(".lesson-label").nth(4)).toHaveAttribute("aria-pressed", "true");
    expect((await loop.locator(".tok.is-linked").allTextContents()).join(" ")).toBe("print ( count ) count = count + 1");
    const linear = (await loop.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(linear).toEqual(["while Keyword", "count = 1 Starting value", "count <= 3 Condition", "count = count + 1 Update", "(indented lines) Body"]);
    const steps = await page.locator(".lesson-steps li").allInnerTexts();
    expect(steps[4]).toContain("4 <= 3 is false, so the loop stops");
  });

  test("Stage 6D: Try it loads a complete loops program in the same language, after confirmation", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int mine = 1;");
    await openLoops(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 1;");
    await openLoops(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C#");
    await expect(page.locator("#codeInput")).toHaveValue(/^using System;\n\nint count = 1;\nwhile \(count <= 3\)/);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("Program output:");
  });

  test("Stage 6D: a while explanation links to the loops lesson", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("let count = 1;\nwhile (count <= 3) {\n  count = count + 1;\n}");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.getByRole("button", { name: "Lesson: Loops" }).first().click();
    await expect(page.locator("#lessonTitle")).toHaveText("Loops");
    await expect(page.locator("#lessonsHeading")).toHaveText("JavaScript lessons");
  });

  // --- Stage 6E: functions and methods ---------------------------------------------

  async function openFunctions(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^(Functions|Methods)/ }).click();
    await page.waitForTimeout(150);
  }

  for (const [label, title] of [["C++", "Functions"], ["Python", "Functions"], ["JavaScript", "Functions"], ["C#", "Methods"]]) {
    test(`Stage 6E ${label}: ${title.toLowerCase()} figures and the mapping table at desktop and phone widths in both themes`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
      await freshPage(page);
      await openFunctions(page, label);
      await expect(page.locator("#lessonTitle")).toHaveText(`${title}: parameters, arguments and return`);
      await expect(page.locator(".lesson-figure")).toHaveCount(5);
      // The parameter–argument table: a caption, column headers and row headers.
      const table = page.locator(".lesson-table");
      await expect(table.locator("caption")).toContainText("Matching for the call");
      expect(await table.locator('thead th[scope="col"]').allInnerTexts()).toEqual(["Order", "Parameter", "Argument"]);
      expect((await table.locator("tbody tr").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim())).toEqual(label === "C++" || label === "C#" ? ["1st int a 2", "2nd int b 3"] : ["1st a 2", "2nd b 3"]);
      await expect(table.locator('tbody th[scope="row"]')).toHaveCount(2);
      for (const width of [1400, 360]) {
        await page.setViewportSize({ width, height: 900 });
        for (const theme of ["light", "dark"]) {
          await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
          await page.waitForTimeout(200);
          expect(await arrangementFlips(page)).toEqual([]);
          await expectFiguresSound(page);
          expect(await figureProblems(page)).toEqual([]);
          expect(await figureProblems(page)).toEqual([]);
          expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
          expect(await page.evaluate(() => { const w = document.querySelector(".lesson-table-wrap"); return w.scrollWidth <= w.clientWidth + 1; })).toBe(true);
        }
      }
      expect(errors).toEqual([]);
    });
  }

  test("Stage 6E: arguments and parameters are selectable by keyboard and tap, with a linear order", async ({ page }) => {
    await freshPage(page);
    await openFunctions(page, "JavaScript");
    const call = page.locator(".lesson-figure").nth(2);
    await call.locator(".lesson-label").nth(1).focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Space");
    await expect(call.locator(".lesson-label").nth(2)).toHaveAttribute("aria-pressed", "true");
    expect(await call.locator(".tok.is-linked").allTextContents()).toEqual(["2"]);
    await expect(call.locator(".theory-item.is-selected")).toContainText("Goes to the first parameter, a.");
    // Tapping ( inside the call selects the whole call, not an argument.
    await call.locator(".lesson-code .tok", { hasText: "(" }).click();
    await expect(call.locator(".lesson-label.is-selected")).toContainText("Call");
    const header = page.locator(".lesson-figure").first();
    await header.locator(".lesson-code .tok", { hasText: "b" }).click();
    await expect(header.locator(".lesson-label.is-selected")).toContainText("Parameter 2");
    const linear = (await call.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(linear).toEqual(["total Uses the result", "add Function name", "2 Argument 1", "3 Argument 2", "add(2, 3) Call"]);
  });

  test("Stage 6E: Try it loads a complete program in the same language, after confirmation", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("mine = 1");
    await openFunctions(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("mine = 1");
    await openFunctions(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator("#codeInput")).toHaveValue(/^def add\(a, b\):\n    result = a \+ b\n    return result\n/);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
    await expect(page.locator("body")).not.toContainText("Program output:");
  });

  test("Stage 6E: definition explanations link to the lesson under each language's own title", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("class Program\n{\n    static int Add(int a, int b)\n    {\n        return a + b;\n    }\n}");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.getByRole("button", { name: "Lesson: Methods: parameters, arguments and return" }).first().click();
    await expect(page.locator("#lessonTitle")).toHaveText("Methods: parameters, arguments and return");
    await expect(page.locator("#lessonsHeading")).toHaveText("C# lessons");
    await selectLanguage(page, "C++");
    await page.locator("#lessonList").getByRole("button", { name: /^Functions/ }).click();
    await expect(page.locator("#lessonTitle")).toHaveText("Functions: parameters, arguments and return");
  });
});

// --- R2: lesson shell and aligned teaching figures ------------------------------

test.describe("R2 lesson shell", () => {
  test("sidebar: course heading, eight short numbered names with full titles in their names, and the current lesson marked", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await expect(page.locator("#lessonsHeading")).toHaveText("C# lessons");
    await expect(page.locator("#lessonsMeta")).toHaveText("8 lessons");
    await expect(page.locator(".lesson-link-name")).toHaveText(["Code structure", "Tokens and syntax", "Variables", "Assignment", "Conditions", "Loops", "Methods", "Program layout"]);
    const links = page.locator("#lessonList .lesson-link");
    await expect(links.nth(0)).toHaveAccessibleName("Code structure: Lines, expressions, statements and blocks");
    await expect(links.nth(2)).toHaveAccessibleName("Variables: declaration and initialization");
    await expect(links.nth(6)).toHaveAccessibleName("Methods: parameters, arguments and return");
    // Lessons opens at the first lesson (refinement checkpoint).
    await expect(links.nth(0)).toHaveAttribute("aria-current", "page");
    // About 240px wide, beside the reading area.
    const nav = await page.locator(".lesson-nav").boundingBox();
    const body = await page.locator("#lessonBody").boundingBox();
    expect(nav.width).toBeGreaterThanOrEqual(230);
    expect(nav.width).toBeLessThanOrEqual(250);
    expect(body.x).toBeGreaterThan(nav.x + nav.width);
  });

  // Owner's correction: the current lesson's topics, as an expandable list
  // under it in the sidebar. Choosing one scrolls to its heading. Since the
  // refinement checkpoint, leaving Lessons and coming back starts at the
  // first lesson, from the top, with the list closed; Resume returns to the
  // lesson, topic and reading position.
  test("topics: an expandable list under the current lesson that scrolls to each heading, reset on leaving", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").fill("x = 1");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    // A first visit has nowhere to resume.
    await expect(page.locator("#lessonResume")).toBeHidden();
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    const toggle = page.getByRole("button", { name: "Topics in Variables" });
    // Only the current lesson has topics; closed at first.
    await expect(page.locator(".lesson-topics-toggle")).toHaveCount(1);
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#lessonTopics")).toBeHidden();
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    const topics = page.getByRole("list", { name: "Topics in Variables" }).getByRole("button");
    // The topics are the lesson's main headings, in page order, each with
    // its own target (no two share an id).
    const headings = await page.locator("#lessonBody :is(.figure-heading, .lesson-section > h2, .lesson-try > h2)").evaluateAll((hs) => hs.map((el) => [el.textContent, el.id]));
    const listed = await topics.evaluateAll((bs) => bs.map((b) => [b.textContent, b.dataset.topic]));
    expect(listed).toEqual(headings);
    expect(new Set(listed.map(([, id]) => id)).size).toBe(listed.length);
    expect(listed.at(-1)[0]).toBe("Try it");
    // Choosing a topic: its heading is focused, near the top of the window
    // (not hidden behind anything), and the topic is marked.
    const pick = topics.nth(1);
    const id = await pick.getAttribute("data-topic");
    await pick.click();
    const heading = page.locator(`#${id}`);
    await expect(heading).toBeFocused();
    await expect(pick).toHaveAttribute("aria-current", "true");
    // (Near the end of a lesson the page can't scroll any further, so the
    // heading may sit lower, but it is still fully in view.)
    const place = await heading.evaluate((el) => ({ top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom, atEnd: Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight }));
    expect(place.top).toBeGreaterThanOrEqual(0);
    expect(place.bottom).toBeLessThanOrEqual(768);
    if (!place.atEnd) expect(place.top).toBeLessThan(80);
    expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
    // Keyboard: the toggle and topics are buttons in the sidebar's order.
    await toggle.focus();
    await page.keyboard.press("Tab");
    await expect(topics.first()).toBeFocused();
    const readingAt = await page.evaluate(() => scrollY);
    // Leaving Lessons and coming back: the first lesson in the same
    // language, at the top, its topics closed and nothing marked; the
    // workspace is untouched.
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await expect(page.locator("#codeInput")).toHaveValue("x = 1");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await expect(page.locator("#lessonsHeading")).toHaveText("Python lessons");
    await expect(page.locator('.lesson-link[aria-current="page"]')).toContainText("Code structure");
    await expect(page.getByRole("button", { name: "Topics in Code structure" })).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#lessonTopics")).toBeHidden();
    await expect(page.locator('.lesson-topic[aria-current]')).toHaveCount(0);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.locator(".lesson-nav").evaluate((n) => n.scrollTop)).toBe(0);
    // Resume: a small text button, described by the lesson it returns to.
    const resume = page.getByRole("button", { name: "Resume", exact: true });
    await expect(resume).toBeVisible();
    await expect(resume).toHaveAccessibleDescription("Go back to Variables (Python), where you were reading.");
    await resume.click();
    await expect(page.locator('.lesson-link[aria-current="page"]')).toContainText("Variables");
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(page.locator(`.lesson-topic[data-topic="${id}"]`)).toHaveAttribute("aria-current", "true");
    // (Firefox may settle a pixel away from a fractional position.)
    await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - readingAt)).toBeLessThanOrEqual(1);
    await expect(page.locator("#lessonResume")).toBeHidden();
    await expect(page.locator("#codeInput")).toHaveValue("x = 1");
    // Another lesson has its own topics.
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await expect(page.getByRole("button", { name: "Topics in Loops" })).toHaveAttribute("aria-expanded", "false");
    // With text at 200% the sidebar's names, topics and links stay inside it.
    await page.getByRole("button", { name: "Topics in Loops" }).click();
    await page.evaluate(() => (document.documentElement.style.fontSize = "32px"));
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect.poll(() => page.locator(".lesson-nav").evaluate((n) => n.scrollWidth - n.clientWidth)).toBeLessThanOrEqual(0);
  });

  // Refinement checkpoint: Resume restores the language too, Back and
  // Forward behave like the navigation buttons, and a reload starts afresh
  // (the place is remembered for this page load only).
  test("Resume: restores language, lesson and reading position; Back/Forward and reload start at the first lesson", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int kept = 1;");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await page.evaluate(() => window.scrollTo(0, 400));
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(400);
    // The place being read is where the page rests (2 s); scrolling up to
    // reach the header's links doesn't replace it.
    await page.waitForTimeout(2200);
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await selectLanguage(page, "Python");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await expect(page.locator("#lessonsHeading")).toHaveText("Python lessons");
    await expect(page.locator('.lesson-link[aria-current="page"]')).toContainText("Code structure");
    const resume = page.getByRole("button", { name: "Resume", exact: true });
    await expect(resume).toHaveAccessibleDescription("Go back to Loops (C++), where you were reading.");
    await resume.click();
    await expect(page.locator("#lessonsHeading")).toHaveText("C++ lessons");
    await expect(page.locator('.lesson-link[aria-current="page"]')).toContainText("Loops");
    await expect.poll(async () => Math.abs((await page.evaluate(() => scrollY)) - 400)).toBeLessThanOrEqual(1);
    // Nothing ran and the code is as it was (choosing Python with code in
    // the document kept it in its own tab and opened another).
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue("int kept = 1;");
    // Back returns to Lessons, at the first lesson, with Resume offered.
    await page.goBack();
    await expect(page).toHaveURL(/#\/lessons$/);
    await expect(page.locator('.lesson-link[aria-current="page"]')).toContainText("Code structure");
    await expect(resume).toBeVisible();
    await page.goForward();
    await expect(page.locator(".workspace")).toBeVisible();
    // A reload forgets the place.
    await page.goBack();
    await page.reload();
    await expect(page.locator('.lesson-link[aria-current="page"]')).toContainText("Code structure");
    await expect(page.locator("#lessonResume")).toBeHidden();
  });

  test("breadcrumb, position, title, goal brief, previous/next and Back to workspace", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("int kept = 1;");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /Keywords/ }).click();
    await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toHaveText(/Lessons.*C\+\+.*Tokens and syntax/);
    await expect(page.locator(".lesson-position")).toHaveText("Lesson 2 of 8");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Keywords, identifiers, literals, operators and punctuation");
    await expect(page.locator(".lesson-brief dt")).toHaveText(["Goal", "Before you start"]);
    const pager = page.getByRole("navigation", { name: "Previous and next lesson" });
    await expect(pager.getByRole("button")).toHaveText([/Previous\s*Code structure/, /Next\s*Variables/]);
    await pager.getByRole("button", { name: /Next/ }).click();
    await expect(page.locator("#lessonTitle")).toHaveText("Variables: declaration and initialization");
    await expect(page.locator("#lessonTitle")).toBeFocused();
    await expect(page.locator(".lesson-position")).toHaveText("Lesson 3 of 8");
    await pager.getByRole("button", { name: /Previous/ }).click();
    await expect(page.locator(".lesson-position")).toHaveText("Lesson 2 of 8");
    // The last lesson offers the way back instead of Next.
    await page.locator("#lessonList").getByRole("button", { name: /How a program/ }).click();
    await expect(pager.getByRole("button")).toHaveText([/Previous\s*Functions/, /Done\s*Back to workspace/]);
    await page.locator(".lesson-nav").getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#codeInput")).toHaveValue("int kept = 1;");
  });

  test("Try it shows the complete program, ready to open; mistakes and theory stay visible", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /Keywords/ }).click();
    const tryCode = await page.evaluate(async () => (await import("/ui/js/content/lessons/index.js")).getLesson("python", "parts-of-code").tryCode);
    await expect(page.getByRole("region", { name: "Python program" })).toHaveText(tryCode);
    await expect(page.locator(".lesson-mistakes h2")).toHaveText(/Common mistakes/);
    await expect(page.locator(".lesson-mistakes")).toBeVisible();
    // Part-by-part theory starts closed; selecting a part shows its
    // explanation right under the figure (R5.4) and marks it in the theory.
    const first = page.locator(".lesson-figure").first();
    await expect(first.locator(".theory-details")).not.toHaveAttribute("open", "");
    await first.locator(".lesson-label").first().click();
    await expect(first.locator(".figure-detail")).toBeVisible();
    await expect(first.locator(".theory-item.is-selected")).toHaveCount(1);
  });

  test("marked-up figures keep each language's own terms: Python binds names and has no declaration parts", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    const figure = page.locator(".lesson-figure").first();
    await expect(figure).toHaveAttribute("data-arrangement", "annotated");
    const terms = await figure.locator(".lesson-label .label-text").allTextContents();
    expect(terms).not.toContain("Type");
    expect(terms).not.toContain("Introduces initializer");
    expect(terms).not.toContain("Terminator");
    expect(await figureProblems(page)).toEqual([]);
  });
});
