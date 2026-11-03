import { test, expect } from "@playwright/test";
import { freshPage, typeCode, liveMeaning, allowClipboard, selectLanguage, openOutput } from "./helpers.mjs";

async function noHorizontalScroll(page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
}

// Lines wide and numerous enough to need scrolling in every region.
const LONG_CODE = Array.from({ length: 60 }, (_, i) => `int a_really_long_variable_name_number_${i} = ${i} * 2; // a long trailing comment that makes this line much wider than the editor`).join("\n");
// The same in JavaScript, for the layouts that need a runnable language.
const LONG_JS = LONG_CODE.replace(/^int /gm, "let ");

// Long code arrives the way a learner brings it in: one real paste. (Playwright's
// fill() and insertText() split multi-line text into one input event per line,
// 119 here, and each one repaints the editor; under a fully parallel run that
// setup alone could exceed the test timeout. See IMPLEMENTATION-STATUS, 6B.1.)
test.beforeEach(({ context, browserName }) => allowClipboard(context, browserName));

async function pasteCode(page, text) {
  await page.evaluate((t) => navigator.clipboard.writeText(t), text);
  await page.locator("#codeInput").click();
  // Replace whatever is there, as fill() did.
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.press("ControlOrMeta+V");
  await expect(page.locator("#codeInput")).toHaveValue(text);
}

async function box(page, selector) {
  return page.locator(selector).evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, left: r.left, right: r.right, width: r.width, height: r.height };
  });
}

test.describe("layout", () => {
  // FRONTEND-FINAL-A: editor about 65% and explanation about 35%, in live
  // and detailed modes; Output is a drawer at the bottom of the editor
  // column (it was a separate panel, and Explain widened the explanation).
  test("wide screens: editor and guidance side by side at about 65/35, Output a drawer in the editor column", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    for (const mode of ["live", "detailed"]) {
      if (mode === "detailed") await page.getByRole("button", { name: "Explain", exact: true }).click();
      const editor = await page.locator(".editor-panel").boundingBox();
      const learning = await page.locator(".learning-panel").boundingBox();
      expect(learning.x).toBeGreaterThan(editor.x + editor.width - 1);
      expect(Math.abs(learning.y - editor.y)).toBeLessThan(2);
      const share = editor.width / (editor.width + learning.width);
      expect(share, mode).toBeGreaterThan(0.6);
      expect(share, mode).toBeLessThan(0.7);
    }
    await page.getByRole("tab", { name: "Live meaning" }).click();
    const panel = await box(page, ".editor-panel");
    const drawer = await box(page, ".output-drawer");
    const code = await box(page, ".editor");
    // Collapsed: only its header, at the bottom of the editor column.
    await expect(page.locator("#outputToggle")).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("#outputBody")).toBeHidden();
    expect(drawer.top).toBeGreaterThanOrEqual(code.bottom);
    expect(drawer.bottom).toBeLessThanOrEqual(panel.bottom + 1);
    expect(drawer.height).toBeLessThan(60);
    // Open: about 30% of the column.
    await openOutput(page);
    const open = await box(page, ".output-drawer");
    expect(open.height / panel.height).toBeGreaterThan(0.24);
    expect(open.height / panel.height).toBeLessThan(0.4);
    expect(open.bottom).toBeLessThanOrEqual(panel.bottom + 1);
  });

  for (const size of [{ width: 1280, height: 720 }, { width: 1366, height: 768 }, { width: 1440, height: 900 }, { width: 1920, height: 1080 }]) {
    test(`${size.width}×${size.height}: header, editor, explanation and output are all on screen and usable`, async ({ page }) => {
      await page.setViewportSize(size);
      await freshPage(page);
      // A runnable language with its Output drawer open: everything on screen.
      await selectLanguage(page, "JavaScript");
      await pasteCode(page, LONG_JS);
      await expect(liveMeaning(page)).toBeVisible();
      await openOutput(page);

      for (const mode of ["live", "detailed"]) {
        if (mode === "detailed") {
          await page.getByRole("button", { name: "Explain", exact: true }).click();
          await expect(page.locator("#detailView")).toBeVisible();
        }
        const topbar = await box(page, ".topbar");
        const editor = await box(page, ".editor");
        const learning = await box(page, ".learning-panel");
        const output = await box(page, ".output-drawer");
        expect(topbar.top).toBeGreaterThanOrEqual(0);
        for (const [name, b] of [["editor", editor], ["learning", learning], ["output", output]]) {
          expect(b.bottom, `${mode}: ${name} bottom`).toBeLessThanOrEqual(size.height);
          expect(b.right, `${mode}: ${name} right`).toBeLessThanOrEqual(size.width);
        }
        // Meaningful minimum areas, not slivers.
        expect(editor.height).toBeGreaterThanOrEqual(220);
        expect(editor.width).toBeGreaterThanOrEqual(420);
        expect(learning.width).toBeGreaterThanOrEqual(330);
        expect(output.height).toBeGreaterThanOrEqual(100);
        await expect(page.locator("#explainBtn")).toBeInViewport({ ratio: 1 });
        await expect(page.locator("#runBtn")).toBeInViewport({ ratio: 1 });
        await expect(page.locator("#outputToggle")).toBeInViewport({ ratio: 1 });
        await expect(page.locator("#saveBtn")).toBeInViewport({ ratio: 1 });

        // The page itself does not scroll; long content scrolls in its own region.
        const doc = await page.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth }));
        expect(doc.h).toBeLessThanOrEqual(size.height);
        expect(doc.w).toBeLessThanOrEqual(size.width);
      }

      const editorScroll = await page.locator("#codeInput").evaluate((el) => [el.scrollHeight > el.clientHeight, el.scrollWidth > el.clientWidth]);
      expect(editorScroll).toEqual([true, true]);
      const detail = page.locator("#detailView");
      expect(await detail.evaluate((el) => el.scrollHeight > el.clientHeight)).toBe(true);
      // Jump, don't animate: with motion allowed the panel scrolls smoothly,
      // and asserting during that animation timed out under a parallel run.
      await detail.evaluate((el) => el.scrollTo({ top: el.scrollHeight, behavior: "instant" }));
      await expect(page.locator(".walk-item").last()).toBeInViewport();
      // Walkthrough cards stay inside the panel even with very wide lines.
      const panel = await box(page, ".learning-panel");
      const widest = await page.locator(".walk-item").evaluateAll((els) => Math.max(...els.map((e) => e.getBoundingClientRect().right)));
      expect(widest).toBeLessThanOrEqual(panel.right);
    });
  }

  test("overlay, caret and line numbers stay aligned in the resized editor", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    await pasteCode(page, LONG_CODE);
    await page.locator("#codeInput").evaluate((el) => { el.scrollTop = 400; el.scrollLeft = 120; el.dispatchEvent(new Event("scroll")); });
    const m = await page.evaluate(() => {
      const ta = document.getElementById("codeInput");
      const ov = document.getElementById("codeOverlay");
      const gutter = document.getElementById("codeGutter");
      return { ta: [ta.scrollTop, ta.scrollLeft], ov: [ov.scrollTop, ov.scrollLeft], gutter: gutter.style.transform, size: [ta.clientWidth, ov.clientWidth, ta.offsetHeight, ov.offsetHeight] };
    });
    expect(m.ov).toEqual(m.ta);
    expect(m.gutter).toBe(`translateY(${-m.ta[0]}px)`);
    expect(m.size[2]).toBe(m.size[3]);
  });

  for (const size of [{ width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 683, height: 384 }]) {
    test(`no horizontal page scroll at ${size.width}×${size.height}, on every view and after explanations render`, async ({ page }) => {
      await page.setViewportSize(size);
      await freshPage(page);
      await typeCode(page, "int a_really_long_name_for_a_variable_that_keeps_going = 123456789;");
      // Wait for the live explanation (and its component chips) to render.
      await expect(liveMeaning(page)).toContainText("a_really_long_name_for_a_variable_that_keeps_going");
      await expect(page.locator("#liveView .component")).not.toHaveCount(0);
      await noHorizontalScroll(page);
      await pasteCode(page, LONG_CODE);
      await page.getByRole("button", { name: "Explain", exact: true }).click();
      await expect(page.locator(".walk-item").first()).toBeVisible();
      await noHorizontalScroll(page);
      await page.getByRole("tab", { name: "Live meaning" }).click();
      for (const view of ["Lessons", "Help", "Profile", "Settings"]) {
        await page.getByRole("button", { name: view, exact: true }).first().click();
        await noHorizontalScroll(page);
      }
    });
  }

  test("narrow and zoomed windows stack the panels in reading order", async ({ page }) => {
    // 1366×768 at 200% zoom gives a 683×384 CSS viewport.
    await page.setViewportSize({ width: 683, height: 384 });
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    const editor = await box(page, ".editor-panel");
    const learning = await box(page, ".learning-panel");
    const output = await box(page, ".output-drawer");
    expect(learning.top).toBeGreaterThanOrEqual(editor.bottom);
    // Output belongs to the editor column (FRONTEND-FINAL-A).
    expect(output.top).toBeGreaterThanOrEqual((await box(page, ".editor")).bottom);
    expect(output.bottom).toBeLessThanOrEqual(editor.bottom + 1);
    expect((await box(page, ".editor")).height).toBeGreaterThanOrEqual(140);
  });

  test("menus open inside the viewport on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await freshPage(page);
    await page.locator("#navLanguagesBtn").click();
    await expect(page.locator("#navLanguagesMenu")).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await page.locator("#fileBtn").click();
    const menu = await box(page, "#fileMenu");
    expect(menu.left).toBeGreaterThanOrEqual(0);
    expect(menu.right).toBeLessThanOrEqual(390);
    await page.keyboard.press("Escape");
    // The tab menu stays inside too.
    await page.locator(".doc-tab").first().focus();
    await page.keyboard.press("Shift+F10");
    await expect(page.locator("#tabMenu")).toBeInViewport({ ratio: 1 });
  });

  test("phone: detailed explanation becomes a reading view with a way back", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await freshPage(page);
    await typeCode(page, "int a = 1;\nint b = 2;");
    await page.locator("#codeInput").evaluate((el) => el.setSelectionRange(14, 14));
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".editor-panel")).toBeHidden();
    await expect(page.locator("#detailView")).toBeVisible();
    await page.getByRole("button", { name: "Back to editing" }).click();
    await expect(page.locator(".editor-panel")).toBeVisible();
    const caret = await page.locator("#codeInput").evaluate((el) => el.selectionStart);
    expect(caret).toBe(14);
  });

  test("touch-size targets for primary controls", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    for (const name of ["Workspace", "Lessons", "Help", "Profile", "Settings", "Explain", "Run", "File", "Save", "Tutorial"]) {
      const box = await page.getByRole("button", { name, exact: true }).boundingBox();
      expect(box.height, name).toBeGreaterThanOrEqual(40);
    }
    expect((await page.locator("#navLanguagesBtn").boundingBox()).height, "Languages").toBeGreaterThanOrEqual(40);
  });
});

test.describe("settings", () => {
  test("Settings opens from the top bar and its text size changes the editor", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await expect(page.locator('[data-view="settings"]')).toBeVisible();
    await expect(page.locator(".workspace")).toBeHidden();
    const input = page.getByRole("spinbutton", { name: /Code text size/ });
    await expect(input).toHaveValue("16");
    await input.fill("20");
    await input.press("Enter");
    await input.blur();
    await page.getByRole("button", { name: "Back to editor" }).last().click();
    expect(await page.locator("#codeInput").evaluate((el) => getComputedStyle(el).fontSize)).toBe("20px");
    // Out-of-range values are clamped, not stored as-is.
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await input.fill("99");
    await input.blur();
    await expect(input).toHaveValue("28");
  });

  test("Profile keeps saved work and points to Settings for display options", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator('[data-view="profile"] #prefFontSize')).toHaveCount(0);
    await page.locator('[data-view="profile"]').getByRole("button", { name: "Settings" }).click();
    await expect(page.locator('[data-view="settings"]')).toBeVisible();
  });

  // Stage 6C: with very large text on a phone, the header controls wrap instead
  // of overlapping, clipping their labels or pushing the page sideways.
  for (const [width, font] of [[360, "26px"], [320, "26px"], [360, "16px"]]) {
    test(`header controls stay readable and usable at ${width}px with ${font} text`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await freshPage(page);
      await page.evaluate((f) => (document.documentElement.style.fontSize = f), font);
      await page.waitForTimeout(150);
      const r = await page.evaluate(() => {
        const items = [...document.querySelectorAll(".brand, .nav-btn, .lang-btn, .icon-btn")].map((el) => ({ el, b: el.getBoundingClientRect() }));
        const overlaps = [];
        items.forEach((a, i) => items.forEach((c, j) => {
          if (i < j && !a.el.contains(c.el) && !c.el.contains(a.el) && a.b.left < c.b.right - 1 && c.b.left < a.b.right - 1 && a.b.top < c.b.bottom - 1 && c.b.top < a.b.bottom - 1) overlaps.push(`${a.el.textContent.trim() || a.el.className} / ${c.el.textContent.trim() || c.el.className}`);
        }));
        return {
          overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          clipped: [...document.querySelectorAll(".nav-btn, .lang-btn")].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent.trim()),
          outside: items.filter(({ b }) => b.left < -1 || b.right > document.documentElement.clientWidth + 1).map(({ el }) => el.className),
          overlaps,
          logoInside: (() => { const i = document.querySelector(".brand-logo").getBoundingClientRect(); const b = document.querySelector(".brand").getBoundingClientRect(); return i.left >= b.left - 0.5 && i.right <= b.right + 0.5; })(),
          skipLinkHidden: document.querySelector(".skip-link").getBoundingClientRect().bottom <= 0,
        };
      });
      expect(r).toEqual({ overflow: 0, clipped: [], outside: [], overlaps: [], logoInside: true, skipLinkHidden: true });
      // Every primary destination is still reachable.
      for (const view of ["Lessons", "Help", "Profile"]) {
        await page.getByRole("button", { name: view, exact: true }).first().click();
        await expect(page.locator(`[data-view="${view.toLowerCase()}"] h1`).first()).toBeVisible();
      }
      await page.locator("#navLanguagesBtn").click();
      await expect(page.locator("#navLanguagesMenu").getByRole("button", { name: /^Python/ })).toBeVisible();
      await page.keyboard.press("Escape");
      // At 16px the main navigation's four destinations take two tidy
      // rows, never more (Modes, in the utility group since 3 November
      // 2026, is with Settings).
      if (font === "16px") expect(await page.locator(".primary-nav .nav-btn").evaluateAll((b) => new Set(b.map((x) => Math.round(x.getBoundingClientRect().top))).size)).toBeLessThanOrEqual(2);
    });
  }
});
