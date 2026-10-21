// Figure measurements shared by the lesson specs (R5.4: arrow-free figures).
// figureProblems() checks every figure on the page:
// - nothing is drawn with arrows or connector paths;
// - copying the code gives exactly the example's source;
// - in the annotated arrangement: each token's term is centred just under
//   its token, in its colour; each range's bracket spans exactly its text,
//   below it, with the term under the bracket; each block's rule is right
//   of the code beside exactly its lines, with its term at the rule's top;
//   no two terms overlap and no term covers code;
// - in the list arrangement: no marks are shown and the terms follow the
//   code in a list.
import { expect } from "@playwright/test";

export async function figureProblems(page) {
  return page.evaluate(() => {
    const problems = [];
    const overlap = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    for (const [f, figure] of [...document.querySelectorAll(".lesson-figure")].entries()) {
      const pre = figure.querySelector(".lesson-code");
      if (figure.querySelector("svg, marker, path, .arrow, .lesson-arrows, .span-mark")) problems.push(`figure ${f}: has an arrow or connector path`);
      const range = document.createRange();
      range.selectNodeContents(pre);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      const copied = selection.toString();
      selection.removeAllRanges();
      if (copied !== pre.textContent) problems.push(`figure ${f}: copied text differs from the code`);
      const buttons = [...figure.querySelectorAll(".lesson-label")];
      const rects = buttons.map((b) => b.getBoundingClientRect());
      if (figure.dataset.arrangement === "list") {
        if ([...figure.querySelectorAll(".figure-bracket, .figure-rule")].some((m) => m.getBoundingClientRect().width)) problems.push(`figure ${f}: list shows marks`);
        if (rects.some((r) => r.top < pre.getBoundingClientRect().bottom - 1)) problems.push(`figure ${f}: list terms are not under the code`);
        continue;
      }
      if (figure.dataset.arrangement !== "annotated") problems.push(`figure ${f}: arrangement ${figure.dataset.arrangement}`);
      rects.forEach((a, i) => rects.forEach((b, j) => {
        if (i < j && overlap(a, b)) problems.push(`figure ${f}: terms ${i + 1} and ${j + 1} overlap`);
      }));
      const code = [...pre.querySelectorAll("[data-token]")].filter((s) => s.textContent.trim());
      const codeRects = code.map((s) => s.getBoundingClientRect());
      const codeRight = Math.max(...codeRects.map((r) => r.right));
      rects.forEach((r, i) => {
        if (codeRects.some((c) => overlap(r, c))) problems.push(`figure ${f}: term ${i + 1} covers code`);
      });
      buttons.forEach((button, i) => {
        const r = rects[i];
        const spans = button.dataset.tokens.split(",").map((t) => pre.querySelector(`[data-token="${t}"]`));
        const boxes = spans.map((s) => s.getBoundingClientRect());
        const left = Math.min(...boxes.map((b) => b.left));
        const right = Math.max(...boxes.map((b) => b.right));
        const top = Math.min(...boxes.map((b) => b.top));
        const bottom = Math.max(...boxes.map((b) => b.bottom));
        const kind = button.dataset.kind;
        const mark = figure.querySelector(`.figure-marks [data-index="${button.dataset.index}"]`)?.getBoundingClientRect();
        if (kind === "token") {
          const centre = (r.left + r.right) / 2;
          if (centre < left - 1 || centre > right + 1) problems.push(`figure ${f}: term ${i + 1} is not under its token`);
          if (r.top < bottom - 1 || r.top > bottom + 40) problems.push(`figure ${f}: term ${i + 1} is not just below its token`);
          if (getComputedStyle(button).color !== getComputedStyle(spans[0]).color) problems.push(`figure ${f}: term ${i + 1} colour differs from its token`);
        } else if (kind === "range") {
          if (!mark) return problems.push(`figure ${f}: range ${i + 1} has no bracket`);
          if (Math.abs(mark.left - left) > 1 || Math.abs(mark.right - right) > 1) problems.push(`figure ${f}: bracket ${i + 1} doesn't span its text`);
          if (mark.top < bottom) problems.push(`figure ${f}: bracket ${i + 1} overlaps the code`);
          if (r.top < mark.bottom - 1 || r.top > mark.bottom + 6) problems.push(`figure ${f}: range term ${i + 1} is not under its bracket`);
        } else {
          if (!mark) return problems.push(`figure ${f}: block ${i + 1} has no rule`);
          if (mark.left < codeRight) problems.push(`figure ${f}: rule ${i + 1} is not right of the code`);
          if (Math.abs(mark.top - top) > 6 || Math.abs(mark.bottom - bottom) > 6) problems.push(`figure ${f}: rule ${i + 1} doesn't match its lines`);
          if (r.left < mark.right - 1 || Math.abs(r.top - mark.top) > 6) problems.push(`figure ${f}: block term ${i + 1} is not at its rule`);
        }
        if (mark && mark.right > pre.getBoundingClientRect().right) problems.push(`figure ${f}: mark ${i + 1} is outside the code box`);
      });
    }
    return [...new Set(problems)];
  });
}

export async function expectFiguresSound(page) {
  expect(await page.locator(".lesson-figure").count()).toBeGreaterThan(0);
  expect(await figureProblems(page)).toEqual([]);
}

// Figure arrangements sampled over 30 frames: a stable layout never changes.
export async function arrangementFlips(page) {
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
