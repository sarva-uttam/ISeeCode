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
      await page.getByRole("button", { name: /Variables: declaration/ }).click();
      await expect(page.locator("#lessonsHeading")).toHaveText(`Lessons · ${label}`);
      await expect(page.locator(".lesson-code").first()).toHaveText(expected);
      examples[label] = await page.locator(".lesson-figure").first().locator(".label-text").allTextContents();
      await page.getByRole("button", { name: "Lessons" }).click();
    }
    expect(examples.Python).toEqual(["Identifier", "Assignment", "Literal"]);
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
});
