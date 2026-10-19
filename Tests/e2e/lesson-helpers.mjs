// Figure measurements shared by the lesson specs: arrows anchored to their
// tokens, range markers, overlapping labels and layout stability.
import { expect } from "@playwright/test";

// Each arrow must end just below the centre of the text it labels.
export async function arrowOffsets(page) {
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

export function expectAnchored(offsets) {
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
export async function spanOffsets(page) {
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

export function expectSpansAnchored(offsets) {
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

// Labels never overlap each other, and no arrow segment passes through a
// label other than leaving its own label's edge.
export async function layoutProblems(page) {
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
