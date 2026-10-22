// Figure measurements shared by the lesson specs (LESSON-VISUAL-DECOMPOSITION:
// open, annotated figures). figureProblems() checks every figure on the page:
// - copying the code gives exactly the example's source;
// - the code has no box (no background, border or shadow);
// - nothing uses the error colour;
// - in the annotated arrangement, for every term shown: a token's term spans
//   its token's centre, in its colour, either right under it or joined to it
//   by a short arrow at the token; a range's bracket spans exactly its text,
//   below it, with the term under the bracket; a structure over several
//   lines has a brace right of the code beside exactly its lines, with its
//   term beside the brace; no two terms overlap, no term covers code, and no
//   arrow is long or crosses a term, code or another arrow;
// - in the list arrangement: no marks are shown and every part is listed
//   under the code.
import { expect } from "@playwright/test";

export async function figureProblems(page) {
  return page.evaluate(() => {
    const problems = [];
    const overlap = (a, b, pad = 1) => a.left < b.right - pad && b.left < a.right - pad && a.top < b.bottom - pad && b.top < a.bottom - pad;
    const shown = (el) => el.getClientRects().length > 0;
    const danger = getComputedStyle(document.documentElement).getPropertyValue("--danger").trim();
    const toRgb = (hex) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
    for (const [f, figure] of [...document.querySelectorAll(".lesson-figure")].entries()) {
      const pre = figure.querySelector(".lesson-code");
      const range = document.createRange();
      range.selectNodeContents(pre);
      const selection = getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      const copied = selection.toString();
      selection.removeAllRanges();
      if (copied !== pre.textContent) problems.push(`figure ${f}: copied text differs from the code`);
      const preStyle = getComputedStyle(pre);
      if (preStyle.backgroundColor !== "rgba(0, 0, 0, 0)" || preStyle.borderTopStyle !== "none" || preStyle.boxShadow !== "none") problems.push(`figure ${f}: the code is boxed`);
      if (/^#[0-9a-f]{6}$/i.test(danger)) {
        const red = toRgb(danger);
        if ([figure, ...figure.querySelectorAll("*")].some((el) => { const s = getComputedStyle(el); return [s.color, s.borderTopColor, s.backgroundColor].includes(red) && shown(el); })) problems.push(`figure ${f}: uses the error colour`);
      }
      const buttons = [...figure.querySelectorAll(".lesson-label")].filter(shown);
      const rects = buttons.map((b) => b.getBoundingClientRect());
      if (figure.dataset.arrangement === "list") {
        if ([...figure.querySelectorAll(".figure-marks *")].some((m) => m.getBoundingClientRect().width)) problems.push(`figure ${f}: list shows marks`);
        if (rects.some((r) => r.top < pre.getBoundingClientRect().bottom - 1)) problems.push(`figure ${f}: list terms are not under the code`);
        if (buttons.length !== figure.querySelectorAll(".lesson-label").length) problems.push(`figure ${f}: the list leaves parts out`);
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
      // Arrows: short, and crossing no term, no code and no other arrow
      // (each touches only its own term and token, at its ends).
      const arrows = [...figure.querySelectorAll(".figure-arrow")].filter(shown);
      const arrowRects = arrows.map((a) => a.getBoundingClientRect());
      arrows.forEach((arrow, k) => {
        const a = arrowRects[k];
        const inner = { left: a.left + 3, right: a.right - 3, top: a.top + 2, bottom: a.bottom - 2 };
        if (a.height > 80) problems.push(`figure ${f}: arrow ${k + 1} is ${Math.round(a.height)}px long`);
        rects.forEach((r, i) => {
          if (overlap(inner, r, 0)) problems.push(`figure ${f}: arrow ${k + 1} crosses term ${i + 1}`);
        });
        codeRects.forEach((c) => {
          if (overlap(inner, c, 0)) problems.push(`figure ${f}: arrow ${k + 1} crosses code`);
        });
        arrowRects.forEach((b, m) => {
          if (m > k && overlap(a, b, 0)) problems.push(`figure ${f}: arrows ${k + 1} and ${m + 1} cross`);
        });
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
          const centre = (left + right) / 2;
          if (centre < r.left + 2 || centre > r.right - 2) problems.push(`figure ${f}: term ${i + 1} doesn't span its token`);
          const arrow = figure.querySelector(`.figure-arrow[data-for="${button.dataset.index}"]`)?.getBoundingClientRect();
          if (arrow) {
            if (Math.abs((arrow.left + arrow.right) / 2 - centre) > 1) problems.push(`figure ${f}: term ${i + 1}'s arrow isn't at its token`);
            const joins = (Math.abs(arrow.top - bottom) < 5 && Math.abs(arrow.bottom - r.top) < 5) || (Math.abs(arrow.bottom - top) < 5 && Math.abs(arrow.top - r.bottom) < 5);
            if (!joins) problems.push(`figure ${f}: term ${i + 1}'s arrow doesn't join term and token`);
          } else if (r.top < bottom - 1 || r.top > bottom + 12) problems.push(`figure ${f}: term ${i + 1} is neither just below its token nor joined by an arrow`);
          if (getComputedStyle(button).color !== getComputedStyle(spans[0]).color) problems.push(`figure ${f}: term ${i + 1} colour differs from its token`);
          if (!mark) problems.push(`figure ${f}: token ${i + 1} has no mark`);
        } else if (kind === "range") {
          if (!mark) return problems.push(`figure ${f}: range ${i + 1} has no bracket`);
          if (Math.abs(mark.left - left) > 1 || Math.abs(mark.right - right) > 1) problems.push(`figure ${f}: bracket ${i + 1} doesn't span its text`);
          if (mark.top < bottom) problems.push(`figure ${f}: bracket ${i + 1} overlaps the code`);
          if (r.top < mark.bottom - 1 || r.top > mark.bottom + 6) problems.push(`figure ${f}: range term ${i + 1} is not under its bracket`);
        } else {
          if (!mark) return problems.push(`figure ${f}: block ${i + 1} has no brace`);
          if (mark.left < codeRight) problems.push(`figure ${f}: brace ${i + 1} is not right of the code`);
          if (Math.abs(mark.top - top) > 6 || Math.abs(mark.bottom - bottom) > 6) problems.push(`figure ${f}: brace ${i + 1} doesn't match its lines`);
          if (r.left < mark.right - 1 || r.left > mark.right + 12 || r.top < mark.top - 4 || r.bottom > mark.bottom + 4) problems.push(`figure ${f}: block term ${i + 1} is not beside its brace`);
        }
        if (mark && mark.right > figure.getBoundingClientRect().right + 1) problems.push(`figure ${f}: mark ${i + 1} is outside the figure`);
        if (r.right > figure.getBoundingClientRect().right + 1) problems.push(`figure ${f}: term ${i + 1} is outside the figure`);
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
