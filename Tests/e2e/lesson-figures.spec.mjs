// Lesson figures and terminology tips, in Chromium and Firefox.
// LESSON-VISUAL-DECOMPOSITION (revising R5.4's arrow-free figures): open
// figures with no box; terms under (or above) their tokens with underlines
// and ovals, short local arrows only where terms would collide, brackets
// under one-line ranges, braces beside ranges over several lines, exact
// source when copied. Tokens show their name on hover and keyboard focus;
// a tap or click shows the part's explanation under the figure, with
// buttons for the larger parts it belongs to.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";
import { figureProblems } from "./lesson-helpers.mjs";

const LANGUAGES = ["C++", "Python", "JavaScript", "C#"];

async function openLesson(page, name) {
  await page.getByRole("button", { name: "Lessons", exact: true }).click();
  await page.locator("#lessonList .lesson-link").filter({ hasText: name }).click();
  await page.waitForTimeout(200);
}

test.describe("annotated lesson figures", () => {
  for (const label of LANGUAGES) {
    test(`${label}: every lesson's figures are marked up without collisions, in both themes and with all terms shown, and copy exactly`, async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 900 });
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      await freshPage(page);
      await selectLanguage(page, label);
      await page.getByRole("button", { name: "Lessons", exact: true }).click();
      const names = await page.locator("#lessonList .lesson-link-name").allTextContents();
      expect(names).toHaveLength(8);
      let figures = 0;
      for (const name of names) {
        await page.locator("#lessonList .lesson-link").filter({ hasText: name }).click();
        await page.waitForTimeout(150);
        for (const theme of ["light", "dark"]) {
          await page.evaluate((t) => window.__iseecode.preferences.set({ theme: t }), theme);
          expect(await figureProblems(page), `${name} (${theme})`).toEqual([]);
        }
        const arrangements = await page.locator(".lesson-figure").evaluateAll((f) => f.map((x) => x.dataset.arrangement));
        // At a common desktop size every figure fits marked up.
        expect(arrangements.filter((a) => a !== "annotated"), name).toEqual([]);
        figures += arrangements.length;
        // With every term shown, too.
        for (const more of await page.locator(".figure-more").all()) await more.click();
        await page.waitForTimeout(100);
        expect(await figureProblems(page), `${name} (all terms)`).toEqual([]);
        expect(await page.locator(".lesson-figure").evaluateAll((f) => f.filter((x) => x.dataset.arrangement !== "annotated").length), `${name} (all terms)`).toBe(0);
        // Only braces are drawn as paths; nothing is a long connector.
        expect(await page.locator(".lesson-figure svg").evaluateAll((svgs) => svgs.every((s) => s.closest(".figure-brace")))).toBe(true);
      }
      expect(figures).toBeGreaterThanOrEqual(28);
      expect(errors).toEqual([]);
    });
  }

  test("the worked example: total, price * 3, the declaration statement and ; are named accurately", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "Code structure");
    const figure = page.locator(".lesson-figure").first();
    await expect(figure.locator(".lesson-code")).toHaveText("int price = 4;\nint total = price * 3;");
    const terms = await figure.locator(".lesson-label").evaluateAll((bs) => bs.map((b) => [b.querySelector("code").textContent, b.querySelector(".label-text").textContent, b.dataset.kind]));
    expect(terms).toEqual([
      ["total", "Identifier", "token"],
      [";", "Statement terminator", "token"],
      ["price * 3", "Expression", "range"],
      ["int total = … ;", "Declaration statement", "range"],
    ]);
    // "=" alone is not labelled as the initializer.
    expect(terms.some(([code]) => code === "=")).toBe(false);
    // The expression's bracket spans exactly price * 3, the statement's the
    // whole second line.
    const spans = await figure.evaluate((f) => {
      const box = (sel) => f.querySelector(sel).getBoundingClientRect();
      const toks = [...f.querySelectorAll(".code-line[data-line='2'] .tok")];
      const at = (text) => toks.find((t) => t.textContent === text).getBoundingClientRect();
      const lineLeft = toks[0].getBoundingClientRect().left;
      const lineRight = toks.at(-1).getBoundingClientRect().right;
      return {
        expression: [Math.round(box(".figure-bracket[data-index='2']").left - at("price").left) + 0, Math.round(box(".figure-bracket[data-index='2']").right - at("3").right)],
        statement: [Math.round(box(".figure-bracket[data-index='1']").left - lineLeft), Math.round(box(".figure-bracket[data-index='1']").right - lineRight)],
      };
    });
    for (const offset of [...spans.expression, ...spans.statement]) expect(Math.abs(offset)).toBe(0);
    // Hovering total names it as the variable's name.
    await figure.locator(".lesson-code .tok", { hasText: "total" }).hover();
    await expect(page.getByRole("tooltip")).toHaveText("Identifier — Variable name: the name introduced here");
  });

  test("terminology: hover, keyboard focus and tap show the same names; Escape dismisses; the page doesn't move", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "Variables");
    const figure = page.locator(".lesson-figure").first();
    const int = figure.locator(".lesson-code .tok", { hasText: "int" });
    const tip = page.getByRole("tooltip");
    const before = await figure.boundingBox();
    // Hover.
    await int.hover();
    await expect(tip).toBeVisible();
    const hovered = await tip.textContent();
    expect(hovered).toMatch(/^Type/);
    expect(await figure.boundingBox()).toEqual(before);
    // Inside the window, and never taking focus or the pointer.
    const placed = await tip.evaluate((el) => ({ ...el.getBoundingClientRect().toJSON(), events: getComputedStyle(el).pointerEvents, focused: document.activeElement === el }));
    expect(placed.left).toBeGreaterThanOrEqual(0);
    expect(placed.right).toBeLessThanOrEqual(await page.evaluate(() => innerWidth));
    expect(placed.events).toBe("none");
    expect(placed.focused).toBe(false);
    await page.mouse.move(0, 0);
    await expect(tip).toBeHidden();
    // Keyboard: one Tab stop for the code's tokens; arrows move between them.
    await int.focus();
    await expect(tip).toHaveText(hovered);
    await expect(int).toHaveAttribute("aria-describedby", "termTip");
    await page.keyboard.press("ArrowRight");
    const age = figure.locator(".lesson-code .tok", { hasText: "age" });
    await expect(age).toBeFocused();
    await expect(tip).toHaveText(/^Identifier/);
    await expect(int).not.toHaveAttribute("aria-describedby", "termTip");
    // Escape hides the tip; Enter selects the part and shows it nearby.
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
    await expect(age).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(figure.locator(".figure-detail")).toBeVisible();
    await expect(figure.locator(".figure-detail")).toContainText("Identifier");
    await expect(figure.locator(".lesson-label.is-selected")).toContainText("Identifier");
    // Escape again closes the explanation.
    await page.keyboard.press("Escape");
    await expect(figure.locator(".figure-detail")).toBeHidden();
    await expect(figure.locator(".lesson-label.is-selected")).toHaveCount(0);
    // Tap: the same part, its explanation persistent until dismissed.
    await figure.locator(".lesson-code .tok", { hasText: "45" }).dispatchEvent("click");
    await expect(figure.locator(".figure-detail")).toContainText("Literal");
    await page.waitForTimeout(300);
    await expect(figure.locator(".figure-detail")).toBeVisible();
  });

  test("nested parts: a tap selects the smallest, and 'Part of' reaches the larger ones; the code still copies", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "Code structure");
    const block = page.locator(".lesson-figure").nth(3);
    await block.locator(".lesson-code .tok", { hasText: "level" }).click();
    await expect(block.locator(".lesson-label.is-selected")).toContainText("Statement 1");
    const parents = block.locator(".figure-detail .figure-parent");
    await expect(parents).toHaveText(["Block", "if statement"]);
    await parents.filter({ hasText: "Block" }).click();
    await expect(block.locator(".lesson-label.is-selected")).toContainText("Block");
    await expect(block.locator(".figure-brace.is-selected")).toHaveCount(1);
    await expect(block.locator(".figure-detail .figure-parent")).toHaveText(["if statement"]);
    await block.locator(".figure-detail .figure-parent").click();
    await expect(block.locator(".lesson-label.is-selected")).toContainText("if statement");
    // Selecting text to copy doesn't select a part.
    await block.locator(".figure-detail").evaluate(() => {});
    const copied = await block.locator(".lesson-code").evaluate((pre) => {
      const range = document.createRange();
      range.selectNodeContents(pre);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      return getSelection().toString();
    });
    expect(copied).toBe("if (score > 10) {\n    level = 2;\n    score = 0;\n}");
  });

  test("narrow windows and enlarged text: a source-and-term list, with no split names or sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await freshPage(page);
    await selectLanguage(page, "C#");
    await openLesson(page, "Program layout");
    for (const size of ["", "24px"]) {
      await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
      await page.waitForTimeout(250);
      expect(await figureProblems(page)).toEqual([]);
      const arrangements = await page.locator(".lesson-figure").evaluateAll((f) => f.map((x) => x.dataset.arrangement));
      expect(arrangements).toContain("list");
      expect(await page.locator(".lesson-figure .tok").evaluateAll((ts) => ts.filter((t) => t.getClientRects().length > 1).map((t) => t.textContent))).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
      // The list keeps reading order: each part's source text, then its term.
      const first = await page.locator(".lesson-figure").first().locator(".lesson-labels li").first().innerText();
      expect(first.replace(/\s+/g, " ").trim()).toMatch(/^\S.* \S/);
    }
  });

  // The owner's marked-up example, in C++ and C#: each repeated int, = and ;
  // is marked at its own occurrence; essential terms first, the rest on
  // request; the multi-line expression is shaded on its own text only.
  for (const label of ["C++", "C#"]) {
    test(`${label}: the two-line declaration example names every part at its own occurrence`, async ({ page }) => {
      await page.setViewportSize({ width: 1366, height: 900 });
      await freshPage(page);
      if (label === "C#") await selectLanguage(page, "C#");
      await openLesson(page, "Code structure");
      const figure = page.locator(".lesson-figure").nth(1);
      await expect(figure.locator(".figure-heading")).toHaveText("One statement over two lines");
      await expect(figure.locator(".lesson-code")).toHaveText("int price = 4;\nint total = price * 3\n    + 10;");
      await expect(figure).toHaveAttribute("data-arrangement", "annotated");
      // The essential terms are shown; seven more wait behind the toggle.
      const shown = () => figure.locator(".lesson-label:visible").evaluateAll((bs) => bs.map((b) => [b.querySelector("code").textContent, b.querySelector(".label-text").textContent]));
      expect(await shown()).toEqual([
        ["int", "Type"],
        ["price", "Identifier"],
        ["=", "Introduces initializer"],
        ["total", "Identifier"],
        ["*", "Multiplication"],
        ["+", "Addition"],
        [";", "Terminator"],
        ["int price = 4;", "Declaration statement"],
        ["price * 3 + 10", "Initializer expression"],
        ["int total = … ;", "Declaration statement"],
      ]);
      const more = figure.getByRole("button", { name: "Show all terms (7 more)" });
      await expect(more).toHaveAttribute("aria-expanded", "false");
      await more.focus();
      await page.keyboard.press("Enter");
      await expect(figure.getByRole("button", { name: "Show fewer terms" })).toHaveAttribute("aria-expanded", "true");
      expect((await shown()).length).toBe(17);
      expect((await shown()).filter(([, term]) => term === "Integer literal").map(([code]) => code)).toEqual(["4", "3", "10"]);
      expect(await figureProblems(page)).toEqual([]);
      // Each mark sits on its own occurrence (by source offset, not text).
      const at = await figure.evaluate((f) => {
        const tokenAt = (line, text, nth = 0) => [...f.querySelectorAll(`.code-line[data-line="${line}"] .tok`)].filter((t) => t.textContent === text)[nth];
        const markFor = (code, nth = 0) => {
          const b = [...f.querySelectorAll(".lesson-label")].filter((x) => x.querySelector("code").textContent === code)[nth];
          return { tokens: b.dataset.tokens, mark: f.querySelector(`.figure-marks [data-index="${b.dataset.index}"]`) };
        };
        const same = (code, nth, line, text) => markFor(code, nth).tokens === tokenAt(line, text).dataset.token;
        const centreIn = (mark, tok) => { const m = mark.getBoundingClientRect(); const t = tok.getBoundingClientRect(); const c = (m.left + m.right) / 2; return c > t.left && c < t.right; };
        return {
          ints: same("int", 0, 1, "int") && same("int", 1, 2, "int"),
          equals: same("=", 0, 1, "=") && same("=", 1, 2, "="),
          semicolons: same(";", 0, 1, ";") && same(";", 1, 3, ";"),
          ovals: [";", "=", "*", "+"].every((code) => markFor(code).mark.classList.contains("figure-oval")),
          ovalOnSecondSemicolon: centreIn(markFor(";", 1).mark, tokenAt(3, ";")),
          underlines: ["int", "price", "total", "4", "3", "10"].every((code) => markFor(code).mark.classList.contains("figure-underline")),
          shades: [...f.querySelectorAll(".figure-shade")].map((s) => {
            const r = s.getBoundingClientRect();
            return [...f.querySelectorAll(".lesson-code .tok")].filter((t) => { const b = t.getBoundingClientRect(); return b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1; }).map((t) => t.textContent).join(" ");
          }),
          braces: [...f.querySelectorAll(".figure-brace")].filter((b) => b.getClientRects().length).length,
        };
      });
      expect(at).toEqual({ ints: true, equals: true, semicolons: true, ovals: true, ovalOnSecondSemicolon: true, underlines: true, shades: ["price * 3", "+ 10"], braces: 2 });
      // Selecting an operator: a purple oval, drawn heavier (not colour
      // alone), and nothing red.
      await figure.locator(".lesson-code .tok", { hasText: "*" }).click();
      await expect(figure.locator(".lesson-label.is-selected")).toContainText("Multiplication");
      const oval = await figure.locator(".figure-oval.is-selected").evaluate((o) => ({ width: parseFloat(getComputedStyle(o).borderTopWidth), colour: getComputedStyle(o).borderTopColor }));
      const purple = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--ann-purple").trim());
      expect(oval.width).toBeGreaterThan(2);
      expect(oval.colour).toBe(`rgb(${[1, 3, 5].map((i) => parseInt(purple.slice(i, i + 2), 16)).join(", ")})`);
      await expect(figure.locator(".figure-detail .figure-parent")).toHaveText(["Initializer expression", "Declaration statement"]);
      // The source copies exactly, without line numbers.
      const copied = await figure.locator(".lesson-code").evaluate((pre) => {
        const range = document.createRange();
        range.selectNodeContents(pre);
        getSelection().removeAllRanges();
        getSelection().addRange(range);
        const text = getSelection().toString();
        getSelection().removeAllRanges();
        return text;
      });
      expect(copied).toBe("int price = 4;\nint total = price * 3\n    + 10;");
      // Fewer terms again: the extra ones leave the page and the Tab order.
      await figure.getByRole("button", { name: "Show fewer terms" }).click();
      expect((await shown()).length).toBe(10);
      expect(await figureProblems(page)).toEqual([]);
    });
  }

  test("the toggle and the explanation reflow the figure; tips stay in the window and off their token", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    await openLesson(page, "Code structure");
    const figure = page.locator(".lesson-figure").nth(1);
    await figure.scrollIntoViewIfNeeded();
    // A tip for a token near the window's edge stays inside it and doesn't
    // cover the token.
    for (const text of ["int", "10"]) {
      const token = figure.locator(".lesson-code .tok", { hasText: text }).first();
      await token.hover();
      const tip = page.getByRole("tooltip");
      await expect(tip).toBeVisible();
      const [t, k] = [await tip.boundingBox(), await token.boundingBox()];
      expect(t.x).toBeGreaterThanOrEqual(0);
      expect(t.x + t.width).toBeLessThanOrEqual(1366);
      const covers = t.x < k.x + k.width && k.x < t.x + t.width && t.y < k.y + k.height && k.y < t.y + t.height;
      expect(covers).toBe(false);
      await page.mouse.move(0, 0);
    }
    // Text size changes lay the figure out again, still without collisions.
    await page.evaluate(() => window.__iseecode.preferences.set({ fontSize: 20 }));
    await page.evaluate(() => (document.documentElement.style.fontSize = "18px"));
    await page.waitForTimeout(250);
    expect(await figureProblems(page)).toEqual([]);
    await page.evaluate(() => (document.documentElement.style.fontSize = ""));
    await page.waitForTimeout(250);
    expect(await figureProblems(page)).toEqual([]);
  });
});
