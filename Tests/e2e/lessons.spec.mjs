import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";

// Each arrow must end just below the centre of the text it labels.
async function arrowOffsets(page) {
  return page.evaluate(() => {
    const out = [];
    for (const figure of document.querySelectorAll(".lesson-figure")) {
      const stage = figure.querySelector(".lesson-stage").getBoundingClientRect();
      const labels = [...figure.querySelectorAll(".lesson-label")];
      figure.querySelectorAll('.arrow[data-kind="token"]').forEach((arrow) => {
        const index = Number(arrow.dataset.index);
        const tokens = labels[index].dataset.tokens.split(",");
        const spans = tokens.map((t) => figure.querySelector(`.lesson-code [data-token="${t}"]`));
        const first = spans[0].getBoundingClientRect();
        const line = spans.filter((s) => Math.abs(s.getBoundingClientRect().top - first.top) < 2).map((s) => s.getBoundingClientRect());
        const left = Math.min(...line.map((r) => r.left));
        const right = Math.max(...line.map((r) => r.right));
        const x = Number(arrow.dataset.x) + stage.left;
        const y = Number(arrow.dataset.y) + stage.top;
        out.push({ dx: Math.abs(x - (left + right) / 2), dy: y - first.bottom, inside: x >= left - 0.5 && x <= right + 0.5 });
      });
    }
    return out;
  });
}

function expectAnchored(offsets) {
  expect(offsets.length).toBeGreaterThan(0);
  for (const o of offsets) {
    expect(o.inside).toBe(true);
    expect(o.dx).toBeLessThan(1);
    expect(o.dy).toBeGreaterThanOrEqual(0);
    expect(o.dy).toBeLessThan(6);
  }
}

// Arrows for ranges (Stage 6B) end at their marker: a bracket just under the
// text of a one-line range, or a brace right of the code beside its lines.
async function spanOffsets(page) {
  return page.evaluate(() => {
    const out = [];
    for (const figure of document.querySelectorAll(".lesson-figure")) {
      const stage = figure.querySelector(".lesson-stage").getBoundingClientRect();
      const labels = [...figure.querySelectorAll(".lesson-label")];
      const codeRight = Math.max(...[...figure.querySelectorAll(".lesson-code [data-token]")].filter((s) => s.textContent.trim()).map((s) => s.getBoundingClientRect().right));
      figure.querySelectorAll('.arrow:not([data-kind="token"])').forEach((arrow) => {
        const index = Number(arrow.dataset.index);
        const rects = labels[index].dataset.tokens.split(",").map((t) => figure.querySelector(`.lesson-code [data-token="${t}"]`).getBoundingClientRect());
        const left = Math.min(...rects.map((r) => r.left));
        const right = Math.max(...rects.map((r) => r.right));
        const top = Math.min(...rects.map((r) => r.top));
        const bottom = Math.max(...rects.map((r) => r.bottom));
        const x = Number(arrow.dataset.x) + stage.left;
        const y = Number(arrow.dataset.y) + stage.top;
        const mark = figure.querySelector(`.span-mark[data-index="${index}"]`);
        const box = mark?.getBBox();
        out.push({
          kind: arrow.dataset.kind,
          hasMark: Boolean(mark),
          centred: Math.abs(x - (left + right) / 2) < 1,
          below: y - bottom,
          rightOfCode: x - codeRight,
          withinLines: y > top && y < bottom + 4,
          markSpansText: box ? box.x + stage.left <= left + 2 && box.x + box.width + stage.left >= right - 2 : false,
        });
      });
    }
    return out;
  });
}

function expectSpansAnchored(offsets) {
  expect(offsets.length).toBeGreaterThan(0);
  for (const o of offsets) {
    expect(o.hasMark).toBe(true);
    if (o.kind === "text") {
      expect(o.centred).toBe(true);
      expect(o.markSpansText).toBe(true);
      expect(o.below).toBeGreaterThan(0);
      expect(o.below).toBeLessThan(14);
    } else {
      expect(o.kind).toBe("lines");
      expect(o.rightOfCode).toBeGreaterThan(4);
      expect(o.withinLines).toBe(true);
    }
  }
}

test.describe("structure lessons", () => {
  test("TERM-01: the worked C++ example has five labelled, arrowed components", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.getByRole("button", { name: /Variables: declaration/ }).click();
    const figure = page.locator(".lesson-figure").first();
    await expect(figure.locator(".lesson-code")).toHaveText("int age = 45;");
    await expect(figure.locator(".lesson-label .label-text")).toHaveText(["Type", "Identifier", "Initializer", "Literal", "Terminator"]);
    await expect(figure.locator(".arrow")).toHaveCount(5);
    await page.waitForTimeout(100);
    expectAnchored(await arrowOffsets(page));
  });

  test("TERM-07: arrows stay anchored after font changes, zoom-like text scaling and phone layout", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.getByRole("button", { name: /Loops/ }).click();
    await page.waitForTimeout(100);
    expectAnchored(await arrowOffsets(page));

    await page.evaluate(() => (document.documentElement.style.fontSize = "24px"));
    await page.waitForTimeout(150);
    expectAnchored(await arrowOffsets(page));

    // A phone with 24px text leaves too little width for code, braces and
    // lanes: the figure deliberately switches to its list arrangement.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    await expect(page.locator(".lesson-figure").first()).toHaveAttribute("data-arrangement", "list");
    await expect(page.locator(".lesson-figure").first().locator(".list-note")).toBeVisible();
    await expect(page.locator(".lesson-figure").first().locator(".arrow")).toHaveCount(0);

    await page.evaluate(() => (document.documentElement.style.fontSize = ""));
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.waitForTimeout(150);
    expectAnchored(await arrowOffsets(page));
  });

  test("TERM-06/TERM-08: components are keyboard selectable and have a linear text equivalent", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.getByRole("button", { name: /Variables: declaration/ }).click();
    const label = page.locator(".lesson-label").nth(1);
    await label.focus();
    await page.keyboard.press("Enter");
    await expect(label).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".lesson-code .tok.is-linked")).toHaveText("age");
    await expect(page.locator(".theory-item.is-selected")).toContainText("Identifier");
    // Reading order without arrows: number, code text, label.
    const linear = await page.locator(".lesson-figure").first().locator(".lesson-labels li").allInnerTexts();
    expect(linear.map((t) => t.replace(/\s+/g, " ").trim())).toEqual(["1 int Type", "2 age Identifier", "3 = Initializer", "4 45 Literal", "5 ; Terminator"]);
    await expect(page.locator(".lesson-arrows").first()).toHaveAttribute("aria-hidden", "true");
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
      await page.getByRole("button", { name: /^Variables/ }).click();
      await expect(page.locator("#lessonsHeading")).toHaveText(`Lessons · ${label}`);
      await expect(page.locator(".lesson-code").first()).toHaveText(expected);
      examples[label] = await page.locator(".lesson-figure").first().locator(".label-text").allTextContents();
      await page.getByRole("button", { name: "Lessons" }).click();
    }
    expect(examples.Python).toEqual(["Name", "Assignment", "Literal"]);
    expect(examples.JavaScript[0]).toBe("Declaration");
  });

  test("Stage 7D.1: each lesson says its figures are not recorded executions, and whether Run is available", async ({ page }) => {
    await freshPage(page);
    const RUN = "The figures explain what the code would do; they are not recorded executions. Use Try it, then Run in the editor, to execute supported code.";
    for (const [label, note] of [
      ["JavaScript", RUN],
      ["Python", RUN],
      ["C++", "The figures explain what the code would do; they are not recorded executions. Running C++ code is not available in ISeeCode yet."],
      ["C#", RUN],
    ]) {
      await selectLanguage(page, label);
      await page.getByRole("button", { name: "Lessons" }).click();
      await page.getByRole("button", { name: /^Conditions/ }).click();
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
    await expect(page.locator("#lessonsHeading")).toHaveText("Lessons · Python");
  });

  // --- Stage 6A: the annotated variables lesson ---------------------------------

  async function openVariables(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.getByRole("button", { name: /^Variables/ }).click();
    await page.waitForTimeout(150);
  }

  // Labels never overlap each other, and no arrow segment passes through a
  // label other than leaving its own label's edge.
  async function layoutProblems(page) {
    return page.evaluate(() => {
      const problems = [];
      for (const [f, figure] of [...document.querySelectorAll(".lesson-figure")].entries()) {
        const stage = figure.querySelector(".lesson-stage").getBoundingClientRect();
        const rects = [...figure.querySelectorAll(".lesson-label")].map((b) => b.getBoundingClientRect());
        rects.forEach((a, i) => rects.forEach((b, j) => {
          if (i < j && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) problems.push(`figure ${f}: labels ${i + 1} and ${j + 1} overlap`);
        }));
        for (const arrow of figure.querySelectorAll(".arrow")) {
          const own = Number(arrow.dataset.index);
          const length = arrow.getTotalLength();
          for (let d = 2; d < length - 2; d += 2) {
            const p = arrow.getPointAtLength(d);
            const x = p.x + stage.left;
            const y = p.y + stage.top;
            rects.forEach((r, i) => {
              const inside = x > r.left + 1 && x < r.right - 1 && y > r.top + 1 && y < r.bottom - 1;
              if (inside && i !== own) problems.push(`figure ${f}: arrow ${own + 1} crosses label ${i + 1}`);
              if (inside && i === own && d > 4) problems.push(`figure ${f}: arrow ${own + 1} runs inside its own label`);
            });
          }
        }
      }
      return [...new Set(problems)];
    });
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
      await expect(page.locator(".lesson-section h4").first()).toHaveText("How the parts work together");
      // Row when every label fits on one line, otherwise stacked cards.
      for (const arrangement of await figures.evaluateAll((f) => f.map((x) => x.dataset.arrangement))) expect(["row", "stacked"]).toContain(arrangement);
      expect(await figures.nth(1).getAttribute("data-arrangement")).toBe("row");
      expectAnchored(await arrowOffsets(page));
      expect(await layoutProblems(page)).toEqual([]);
      await page.setViewportSize({ width: 360, height: 800 });
      await page.waitForTimeout(200);
      expect(await figures.evaluateAll((f) => f.map((x) => x.dataset.arrangement))).toEqual(["stacked", "stacked"]);
      expectAnchored(await arrowOffsets(page));
      expect(await layoutProblems(page)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test("Stage 6A: long labels and enlarged text switch to stacked cards without overlap", async ({ page }) => {
    await freshPage(page);
    await openVariables(page);
    await page.evaluate(() => {
      const long = ["Typbezeichnung des Schlüsselworts", "Bezeichner der Variablen", "Einleitung des Initialisierers", "Ganzzahliges Literal", "Abschließendes Semikolon"];
      document.querySelectorAll(".lesson-figure")[0].querySelectorAll(".label-text").forEach((el, i) => (el.textContent = long[i]));
      document.documentElement.style.fontSize = "28px";
    });
    await page.waitForTimeout(250);
    await expect(page.locator(".lesson-figure").first()).toHaveAttribute("data-arrangement", "stacked");
    expectAnchored(await arrowOffsets(page));
    expect(await layoutProblems(page)).toEqual([]);
    // Back to normal text: the row arrangement returns.
    await page.evaluate(() => (document.documentElement.style.fontSize = ""));
    await page.reload();
    await page.getByRole("button", { name: /^Variables/ }).click();
    await page.waitForTimeout(150);
    await expect(page.locator(".lesson-figure").first()).toHaveAttribute("data-arrangement", "row");
  });

  test("Stage 6A: tapping code or theory, and keyboard focus, select the same component everywhere", async ({ page }) => {
    await freshPage(page);
    await openVariables(page, "JavaScript");
    const figure = page.locator(".lesson-figure").first();
    // Tap the literal in the code.
    await figure.locator(".lesson-code .tok", { hasText: "45" }).tap().catch(() => figure.locator(".lesson-code .tok", { hasText: "45" }).click());
    await expect(figure.locator(".lesson-label").nth(3)).toHaveAttribute("aria-pressed", "true");
    await expect(figure.locator(".theory-item.is-selected")).toContainText("Literal");
    await expect(figure.locator(".arrow.is-selected")).toHaveAttribute("data-index", "3");
    await expect(figure.locator(".lesson-code .tok.is-linked")).toHaveText("45");
    // Click a theory item.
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
    expect(linear.map((t) => t.replace(/\s+/g, " ").trim())).toEqual(["1 age Identifier", "2 = Assignment", "3 46 Literal", "4 ; Terminator"]);
  });

  test("Stage 6A: both themes draw visible arrows and readable labels", async ({ page }) => {
    await freshPage(page);
    await openVariables(page);
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => (document.documentElement.dataset.theme = t), theme);
      const colours = await page.locator(".lesson-figure").first().evaluate((figure) => {
        const bg = getComputedStyle(document.querySelector(".lesson-body")).backgroundColor;
        return { bg, strokes: [...figure.querySelectorAll(".arrow")].map((a) => getComputedStyle(a).stroke), label: getComputedStyle(figure.querySelector(".label-text")).color };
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
    await page.locator("#lessonBody").getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("total = 1");
    // Try it, cancelled: the editor keeps the learner's code.
    await openVariables(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#lessonTitle")).toBeVisible();
    await page.locator("#lessonBody").getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("total = 1");
    // Try it, accepted: the lesson's code, same language, fully explained.
    await openVariables(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue('age = 45\nage = 46\nname = "Ana"');
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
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
    await expect(page.locator("#lessonsHeading")).toHaveText("Lessons · C#");
    await expect(page.locator(".lesson-code").nth(1)).toHaveText("int age = 45;\nage = 46;");
  });

  // --- Stage 6B: lines, expressions, statements and blocks ----------------------

  async function openStructure(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.getByRole("button", { name: /^Lines, expressions/ }).click();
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
          expectAnchored(await arrowOffsets(page));
          expectSpansAnchored(await spanOffsets(page));
          expect(await layoutProblems(page)).toEqual([]);
          const visible = await figures.first().evaluate((figure) => {
            const bg = getComputedStyle(document.querySelector(".lesson-body")).backgroundColor;
            return [...figure.querySelectorAll(".span-mark, .arrow")].every((a) => getComputedStyle(a).stroke !== bg && getComputedStyle(a).stroke !== "none");
          });
          expect(visible).toBe(true);
        }
      }
      expect(await figures.evaluateAll((f) => f.map((x) => x.dataset.arrangement))).toEqual(codes.map(() => "stacked"));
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
    await expect(first.locator('.span-mark.is-selected')).toHaveAttribute("data-index", "2");
    // Tap = : only in the statement → the whole statement, from int to ;.
    await first.locator(".lesson-code .tok", { hasText: "=" }).nth(1).click();
    await expect(first.locator(".lesson-label.is-selected")).toContainText("Statement");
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
      mark: getComputedStyle(figure.querySelector(".span-mark.is-selected")).strokeWidth,
      other: getComputedStyle(figure.querySelector(".span-mark:not(.is-selected)")).strokeWidth,
      code: getComputedStyle(figure.querySelector(".tok.is-linked")).textDecorationLine,
      label: getComputedStyle(figure.querySelector(".lesson-label.is-selected .label-text")).textDecorationLine,
    }));
    expect(parseFloat(cues.mark)).toBeGreaterThan(parseFloat(cues.other));
    expect(cues.code).toContain("underline");
    expect(cues.label).toContain("underline");
    // Theory click selects the if statement.
    await block.locator(".theory-item").nth(3).click();
    await expect(block.locator(".lesson-label").nth(3)).toHaveAttribute("aria-pressed", "true");
    // Linear reading order, without arrows.
    const linear = (await block.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(linear).toEqual(["1 level = 2; Statement 1", "2 score = 0; Statement 2", "3 { … } Block", "4 if (…) { … } if statement"]);
    const theory = (await block.locator(".theory-item .theory-head").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(theory).toEqual(linear);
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
    await page.locator("#lessonBody").getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 1;");
    await openStructure(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#currentLanguage")).toHaveText("C#");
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
    await expect(page.locator("#lessonsHeading")).toHaveText("Lessons · JavaScript");
    await page.getByRole("button", { name: /^Variables/ }).click();
    await expect(page.locator(".lesson-figure")).toHaveCount(2);
    expectAnchored(await arrowOffsets(page));
  });

  // --- Stage 6B.1: genuinely wide code ------------------------------------------

  const WIDE = "int total = firstPrice * quantity + secondPrice * quantity + deliveryCharge;\nif (total > 100) {\n    discount = total * 15 / 100 + loyaltyBonusForReturningCustomers;\n    total = total - discount;\n}";

  async function addWideFigure(page) {
    await page.evaluate(async (code) => {
      const { createLessonFigure } = await import("/ui/js/views/lessonFigure.js");
      const figure = createLessonFigure({ languageId: "cpp", example: { heading: "Wide", code, annotate: [
        { find: "total", label: "Identifier" },
        { find: "firstPrice * quantity + secondPrice * quantity + deliveryCharge", span: "text", label: "Expression", role: "range" },
        { find: "discount = total * 15 / 100 + loyaltyBonusForReturningCustomers;", span: "lines", label: "Statement 1", role: "range" },
        { find: "total = total - discount;", span: "lines", label: "Statement 2", role: "range" },
        { find: code.slice(code.indexOf("{")), show: "{ … }", span: "lines", label: "Block", role: "range" },
      ] } });
      document.querySelector("#lessonBody").replaceChildren(figure.element);
    }, WIDE);
    await page.waitForTimeout(300);
  }

  // Everything stays inside the figure, and no two leader lines run along
  // the same path. (Lines may cross at right angles: with labels in reading
  // order and targets in code order, crossings can't always be avoided.)
  async function containment(page) {
    return page.evaluate(() => {
      const figure = document.querySelector(".lesson-figure");
      const stage = figure.querySelector(".lesson-stage").getBoundingClientRect();
      const pre = figure.querySelector(".lesson-code");
      const problems = [];
      if (pre.scrollWidth > pre.clientWidth + 1) problems.push("code scrolls sideways");
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1 && figure.getBoundingClientRect().right > document.documentElement.clientWidth + 1) problems.push("figure overflows the page");
      for (const el of figure.querySelectorAll(".arrow, .span-mark")) {
        const b = el.getBoundingClientRect();
        if (b.left < stage.left - 1 || b.right > stage.right + 1) problems.push(`${el.getAttribute("class")} ${el.dataset.index} leaves the figure`);
      }
      const points = [...figure.querySelectorAll(".arrow")].map((a) => {
        const out = [];
        for (let d = 0; d < a.getTotalLength() - 8; d += 1.5) out.push(a.getPointAtLength(d));
        return out;
      });
      points.forEach((a, i) => points.forEach((b, j) => {
        if (i >= j) return;
        let run = 0;
        for (const p of a) {
          run = b.some((q) => Math.abs(p.x - q.x) < 0.6 && Math.abs(p.y - q.y) < 0.6) ? run + 1 : 0;
          if (run >= 4) {
            problems.push(`leader lines ${i + 1} and ${j + 1} overlap`);
            break;
          }
        }
      }));
      return problems;
    });
  }

  for (const [width, font, arrangement] of [[1400, "", "stacked"], [1400, "26px", "stacked"], [700, "", "stacked"], [360, "", "list"], [360, "26px", "list"]]) {
    test(`Stage 6B.1: wide code at ${width}px${font ? ` with ${font} text` : ""} wraps and stays anchored (${arrangement})`, async ({ page }) => {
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
      expect(await layoutProblems(page)).toEqual([]);
      if (arrangement === "list") {
        await expect(figure.locator(".arrow, .span-mark")).toHaveCount(0);
        await expect(figure.locator(".list-note")).toBeVisible();
      } else {
        await expect(figure).toHaveClass(/is-wrapped/);
        await expect(figure.locator(".wrap-note")).toBeVisible();
        expectAnchored(await arrowOffsets(page));
        expectSpansAnchored(await spanOffsets(page));
        // The long lines really wrap: line 1 takes more than one row.
        expect(await figure.locator('.code-line[data-line="1"]').evaluate((l) => l.getBoundingClientRect().height / parseFloat(getComputedStyle(l.closest("pre")).lineHeight))).toBeGreaterThan(1.5);
      }
      // Keyboard, tap and the linear list behave the same in every arrangement.
      await figure.locator(".lesson-label").nth(3).focus();
      await page.keyboard.press("Space");
      expect(await figure.locator(".tok.is-linked").allTextContents()).toEqual(["total", "=", "total", "-", "discount", ";"]);
      await figure.locator(".tok", { hasText: "loyaltyBonusForReturningCustomers" }).click();
      await expect(figure.locator(".lesson-label.is-selected")).toContainText("Statement 1");
      expect((await figure.locator(".lesson-labels li").allInnerTexts()).map((t) => t.replace(/\s+/g, " ").trim().split(" ").at(-1))).toEqual(["Identifier", "Expression", "1", "2", "Block"]);
      expect(errors).toEqual([]);
    });
  }

  test("Stage 6B.1: a figure that fits keeps its layout (no reserved space, no wrapping)", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 900 });
    await freshPage(page);
    await openStructure(page, "C++");
    const figures = page.locator(".lesson-figure");
    expect(await figures.evaluateAll((f) => f.map((x) => x.dataset.arrangement))).toEqual(["stacked", "stacked", "stacked", "stacked"]);
    expect(await figures.evaluateAll((f) => f.filter((x) => x.classList.contains("is-wrapped")).length)).toBe(0);
    await expect(page.locator(".wrap-note:visible, .list-note:visible")).toHaveCount(0);
    expect(await containment(page)).toEqual([]);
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
          expectAnchored(await arrowOffsets(page));
          expectSpansAnchored(await spanOffsets(page));
          expect(await layoutProblems(page)).toEqual([]);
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
    expect(linear).toEqual(["1 if Keyword", "2 { … } Branch if true", "3 else { … } else branch", "4 if (…) { … } else { … } if statement"]);
  });

  test("Stage 6C: Try it loads a complete conditions program in the same language, after confirmation", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("let mine = 1;");
    await openConditions(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator("#lessonBody").getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("let mine = 1;");
    await openConditions(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#currentLanguage")).toHaveText("JavaScript");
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
    await expect(page.locator("#lessonsHeading")).toHaveText("Lessons · C#");
  });

  // --- Stage 6D: loops ------------------------------------------------------------

  async function openLoops(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await page.waitForTimeout(150);
  }

  // Figure arrangements sampled over 30 frames: a stable layout never changes.
  async function arrangementFlips(page) {
    return page.evaluate(() => new Promise((resolve) => {
      const figures = [...document.querySelectorAll(".lesson-figure")];
      const first = figures.map((f) => f.dataset.arrangement + f.className);
      let frames = 0;
      const flips = new Set();
      const tick = () => {
        figures.forEach((f, i) => { if (f.dataset.arrangement + f.className !== first[i]) flips.add(i + 1); });
        if (++frames < 30) requestAnimationFrame(tick);
        else resolve([...flips]);
      };
      requestAnimationFrame(tick);
    }));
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
          expectAnchored(await arrowOffsets(page));
          const spans = await spanOffsets(page);
          if (spans.length) expectSpansAnchored(spans);
          expect(await layoutProblems(page)).toEqual([]);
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
    expect(linear).toEqual(["1 while Keyword", "2 count = 1 Starting value", "3 count <= 3 Condition", "4 count = count + 1 Update", "5 (indented lines) Body"]);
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
    await page.locator("#lessonBody").getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("int mine = 1;");
    await openLoops(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#currentLanguage")).toHaveText("C#");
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
    await expect(page.locator("#lessonsHeading")).toHaveText("Lessons · JavaScript");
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
          expectAnchored(await arrowOffsets(page));
          const spans = await spanOffsets(page);
          if (spans.length) expectSpansAnchored(spans);
          expect(await layoutProblems(page)).toEqual([]);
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
    expect(linear).toEqual(["1 total Uses the result", "2 add Function name", "3 2 Argument 1", "4 3 Argument 2", "5 add(2, 3) Call"]);
  });

  test("Stage 6E: Try it loads a complete program in the same language, after confirmation", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("mine = 1");
    await openFunctions(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator("#lessonBody").getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("mine = 1");
    await openFunctions(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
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
    await expect(page.locator("#lessonsHeading")).toHaveText("Lessons · C#");
    await selectLanguage(page, "C++");
    await page.locator("#lessonList").getByRole("button", { name: /^Functions/ }).click();
    await expect(page.locator("#lessonTitle")).toHaveText("Functions: parameters, arguments and return");
  });

  // --- Stage 8D.1: keywords, identifiers, literals, operators and punctuation ---

  async function openParts(page, label) {
    if (label) await selectLanguage(page, label);
    await page.getByRole("button", { name: "Lessons" }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Keywords/ }).click();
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
      await expect(page.locator("#lessonBody > p").first()).toHaveText(/^Goal: point at any piece/);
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
          expectAnchored(await arrowOffsets(page));
          expect(await layoutProblems(page)).toEqual([]);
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
    expect(linear).toEqual(["1 int Keyword", "2 total Identifier", "3 = Punctuation", "4 price Identifier", "5 * Operator", "6 2 Literal", "7 ; Punctuation"]);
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
    expect(py).toEqual(["1 total Name", "2 = Delimiter", "3 price Name", "4 * Operator", "5 2 Literal"]);
  });

  test("Stage 8D.1: Try it asks first, keeps code and input when cancelled, and clears input when accepted", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.insertText("mine = input()");
    await page.locator("#programInput").fill("Ana");
    await openParts(page);
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.locator("#lessonBody").getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("mine = input()");
    await expect(page.locator("#programInput")).toHaveValue("Ana");
    await openParts(page);
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
    await expect(page.locator("#codeInput")).toHaveValue('price = 5\ntotal = price * 2\nready = total > 8\nif ready:\n    print("Big")\nprint(total)');
    // Accepted replacement clears the input; nothing fills it in.
    await expect(page.locator("#programInput")).toHaveValue("");
    await page.locator("#programInput").fill("typed by hand");
    await expect(page.locator("#programInput")).toHaveValue("typed by hand");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator('section[aria-labelledby="attTitle"]')).toHaveCount(0);
  });

  test("Stage 8D.1: C++ loads a complete program and says Run is unavailable; JavaScript shows no input box", async ({ page }) => {
    // This test is about what loads, not the confirmation (covered above).
    page.on("dialog", (d) => d.accept());
    await freshPage(page);
    await openParts(page, "C++");
    await expect(page.locator(".lesson-execution-note")).toHaveText("The figures explain what the code would do; they are not recorded executions. Running C++ code is not available in ISeeCode yet.");
    await expect(page.locator("#lessonBody")).toContainText("Running C++ code is not available in ISeeCode yet. Compiled with a C++ compiler, the program is expected to print Big and then 10");
    await expect(page.locator("#lessonBody")).not.toContainText("Run in the editor");
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue(/^#include <iostream>\n\nint main\(\) \{\n    int price = 5;/);
    await expect(page.locator("#runBtn")).toHaveAttribute("aria-disabled", "true");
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
    await expect(page.locator("#lessonsHeading")).toHaveText("Lessons · Python");
    await selectLanguage(page, "C++");
    await page.locator("#lessonList").getByRole("button", { name: /^Keywords/ }).click();
    await expect(page.locator("#lessonTitle")).toHaveText("Keywords, identifiers, literals, operators and punctuation");
  });
});
