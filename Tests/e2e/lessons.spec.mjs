import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";

// Each arrow must end just below the centre of the text it labels.
async function arrowOffsets(page) {
  return page.evaluate(() => {
    const out = [];
    for (const figure of document.querySelectorAll(".lesson-figure")) {
      const stage = figure.querySelector(".lesson-stage").getBoundingClientRect();
      const labels = [...figure.querySelectorAll(".lesson-label")];
      figure.querySelectorAll(".arrow").forEach((arrow) => {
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

    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(150);
    expectAnchored(await arrowOffsets(page));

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
});
