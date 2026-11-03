// DESKTOP-ACCESSIBILITY: automated WCAG 2.2 A/AA checks (axe-core 4.13.0)
// over representative views and states, and the keyboard and focus checks
// that automated rules can't make. Runs in Chromium and Firefox. Passing
// these is not a claim of full accessibility: contrast of transitions, real
// browser zoom and screen-reader output are checked by hand or not at all
// (see docs/product/ACCESSIBILITY-AUDIT.md).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { freshPage, selectLanguage, fillProgramInput, openOutput, storedDocument } from "./helpers.mjs";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

// Menus fade in over 120 ms unless reduced motion is set, and a scan during
// the fade measures blended colours; scans therefore run with reduced motion
// (the settled colours are what a reader sees).
test.use({ reducedMotion: "reduce" });

async function violations(page, { include } = {}) {
  let builder = new AxeBuilder({ page }).withTags(TAGS);
  if (include) builder = builder.include(include);
  const result = await builder.analyze();
  return result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
}

async function setTheme(page, theme) {
  await page.evaluate((t) => window.__iseecode.preferences.set({ theme: t }), theme);
}

const SAMPLES = [
  ["C++", "int age = 45;\nif (age > 18) {\n    age = age + 1;\n}"],
  ["Python", "age = 45\nif age > 18:\n    print(age)"],
  ["JavaScript", "let age = 45;\nconsole.log(age);"],
  ["C#", "using System;\nint age = 45;\nConsole.WriteLine(age);"],
];

test.describe("automated checks (axe-core, WCAG 2.2 A and AA)", () => {
  for (const theme of ["light", "dark"]) {
    // R4: the document tabs with documents in different languages, one with
    // a long name.
    test(`${theme}: document tabs`, async ({ page }) => {
      await freshPage(page);
      await setTheme(page, theme);
      await page.locator("#codeInput").fill("int a = 1;");
      for (const label of ["Python", "C#"]) {
        await page.locator("#newDocBtn").click();
        await selectLanguage(page, label);
      }
      await page.locator(".doc-tab").nth(2).dblclick();
      await expect(page.locator(".doc-rename")).toBeFocused();
      expect(await violations(page), "renaming a tab in place").toEqual([]);
      await page.locator(".doc-rename").fill("A document with a rather long name that will not fit on its tab");
      await page.locator(".doc-rename").press("Enter");
      await expect(page.locator(".doc-tab")).toHaveCount(3);
      expect(await violations(page), "three documents").toEqual([]);
      await page.locator(".doc-tab").first().focus();
      expect(await violations(page), "a tab focused").toEqual([]);
      // The tab menu, open (checked on its own, like the other menus), and a
      // pinned tab.
      await page.keyboard.press("Shift+F10");
      await expect(page.locator("#tabMenu")).toBeVisible();
      expect(await violations(page, { include: "#tabMenu" }), "tab menu").toEqual([]);
      await page.getByRole("menuitem", { name: "Pin tab" }).click();
      expect(await violations(page), "a pinned tab").toEqual([]);
    });

    test(`${theme}: workspace in every language, live and detailed explanations, stale state`, async ({ page }) => {
      await freshPage(page);
      await setTheme(page, theme);
      expect(await violations(page), "empty editor").toEqual([]);
      for (const [label, code] of SAMPLES) {
        await selectLanguage(page, label);
        await page.locator("#codeInput").fill(code);
        await expect(page.locator("#liveView")).not.toContainText("Start writing");
        expect(await violations(page), `${label} live`).toEqual([]);
      }
      await page.getByRole("button", { name: "Explain", exact: true }).click();
      await expect(page.locator("#detailView")).toBeVisible();
      expect(await violations(page), "detailed").toEqual([]);
      // Stale: the code changed after Explain.
      await page.locator("#codeInput").press("End");
      await page.keyboard.insertText("\nint x = 1;");
      await expect(page.locator("#staleBanner")).toBeVisible();
      expect(await violations(page), "stale").toEqual([]);
    });

    test(`${theme}: menus, Program input problems and C++ Run unavailable`, async ({ page }) => {
      await freshPage(page);
      await setTheme(page, theme);
      // An open menu covers the toolbar under it (axe then reports those
      // buttons as obscured targets); the menu itself is what is in use, so
      // it is checked on its own, and the page again once it is closed.
      await page.locator("#navLanguagesBtn").click();
      expect(await violations(page, { include: "#navLanguagesMenu" }), "Languages list").toEqual([]);
      await page.keyboard.press("Escape");
      expect(await violations(page), "C++: Run unavailable").toEqual([]);
      await selectLanguage(page, "Python");
      await fillProgramInput(page, "x".repeat(65537));
      await expect(page.locator("#programInput")).toHaveAttribute("aria-invalid", "true");
      expect(await violations(page), "Program input too large").toEqual([]);
    });

    test(`${theme}: every lesson family, with a component selected`, async ({ page }) => {
      // Eight scans of whole lessons (R5.4: every named token is now a
      // control); Firefox can need more than the default 30 s.
      test.slow();
      await freshPage(page);
      await setTheme(page, theme);
      await selectLanguage(page, "C#");
      await page.getByRole("button", { name: "Lessons" }).click();
      const count = await page.locator(".lesson-link").count();
      expect(count).toBe(8);
      for (let i = 0; i < count; i++) {
        await page.locator(".lesson-link").nth(i).click();
        await page.locator(".lesson-label").first().click();
        await expect(page.locator(".lesson-label.is-selected").first()).toBeVisible();
        expect(await violations(page), await page.locator("#lessonTitle").textContent()).toEqual([]);
      }
    });

    test(`${theme}: Settings, Profile with saved work, Help and the information pages`, async ({ page }) => {
      // About 20 scans across every Help topic and page; under a full
      // two-worker run Firefox needs more than the default 30 s.
      test.slow();
      page.on("dialog", (d) => d.accept("My program"));
      await freshPage(page);
      await setTheme(page, theme);
      await page.locator("#codeInput").fill("int age = 45;");
      for (const view of ["Settings", "Help"]) {
        await page.getByRole("button", { name: view, exact: true }).first().click();
        await expect(page.locator(`[data-view="${view.toLowerCase()}"] h1`)).toBeVisible();
        expect(await violations(page), view).toEqual([]);
      }
      // Help (one page since the refinement checkpoint): with every
      // question and detail open, and search results.
      const help = page.locator('[data-view="help"]');
      await help.locator("details").evaluateAll((all) => all.forEach((d) => (d.open = true)));
      expect(await violations(page), "Help, everything open").toEqual([]);
      await help.getByRole("button", { name: "Common questions" }).click();
      expect(await violations(page), "Help at Common questions").toEqual([]);
      await help.locator("#helpSearch").fill("input");
      await expect(help.locator(".help-result").first()).toBeVisible();
      expect(await violations(page), "Help search results").toEqual([]);
      await help.locator("#helpSearch").fill("zzqx");
      await expect(help.locator("#helpSearchStatus")).toContainText("No results");
      expect(await violations(page), "Help search, no results").toEqual([]);
      // FRONTEND-FINAL-A: the Save dialog (open) and Profile's saved-work cards.
      await page.getByRole("button", { name: "Workspace", exact: true }).click();
      await page.locator("#saveBtn").click();
      await expect(page.locator("#saveDialog")).toBeVisible();
      expect(await violations(page), "Save dialog").toEqual([]);
      await page.locator("#saveConfirmBtn").click();
      await expect(page.locator("#editorStatus")).toContainText("Saved");
      await page.getByRole("button", { name: "Profile", exact: true }).click();
      await expect(page.locator(".saved-card")).toHaveCount(1);
      expect(await violations(page), "Profile").toEqual([]);
      // Home (HOME-JOURNEY), with a mode open in the pupil, and the policy pages through its links.
      await page.locator(".brand").click();
      await expect(page.locator('[data-view="home"]')).toBeVisible();
      expect(await violations(page), "Home").toEqual([]);
      await page.locator('.mode-circle[data-mode="kiddy"]').hover({ force: true });
      await page.locator('.mode-circle[data-mode="kiddy"]').click();
      await expect(page.locator("#modePupil")).toHaveClass(/is-open/);
      expect(await violations(page), "Home, mode details").toEqual([]);
      for (const [link, route] of [["About ISeeCode", "about"], ["Privacy", "privacy"], ["Terms of use", "terms"]]) {
        await page.locator(".brand").click();
        await page.locator('[data-view="home"] .home-links').getByRole("link", { name: link }).click();
        await expect(page.locator(`[data-view="${route}"] h1`)).toBeFocused();
        expect(await violations(page), link).toEqual([]);
      }
    });
  }
});

test.describe("keyboard and focus", () => {
  // The element that shows focus: the editor draws its focus ring on its frame.
  const focusShown = () => {
    const el = document.activeElement;
    const target = el.id === "codeInput" ? el.closest(".editor") : el;
    const s = getComputedStyle(target);
    const ring = (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2) || (s.boxShadow !== "none" && /\d+px/.test(s.boxShadow));
    const r = el.getBoundingClientRect();
    if (el === document.body) return { id: "", text: "", body: true };
    return { id: el.id, text: (el.getAttribute("aria-label") || el.textContent).trim().replace(/\s+/g, " ").slice(0, 30), ring, inView: r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth };
  };

  // R1: the order is the logo, the navigation (Workspace, Lessons, Help),
  // the language, Settings and Profile, the editor toolbar (File, Save,
  // Examples, Explain), the editor and the explanation; there is no footer.
  test("a fresh page tabs through the skip link, navigation, toolbar, editor and explanation, with focus always visible", async ({ page }) => {
    await freshPage(page);
    await page.locator("#codeInput").fill("int age = 45;");
    // Reload once the draft is saved, so Tab starts from the top of a fresh
    // page (after fill(), the browser would resume from the editor).
    await expect.poll(() => storedDocument(page).then((d) => d?.source)).toBe("int age = 45;");
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("int age = 45;");
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    expect(await page.locator(".skip-link").evaluate((el) => el.getBoundingClientRect().top >= 0)).toBe(true);
    const stops = [];
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press("Tab");
      const stop = await page.evaluate(focusShown);
      if (!stop.id && !stop.text) break;
      stops.push(stop);
      expect(stop.ring, `visible focus on ${stop.id || stop.text}`).toBe(true);
      expect(stop.inView, `${stop.id || stop.text} scrolled into view`).toBe(true);
      // Leaving the editor takes Escape, then Tab.
      if (stop.id === "codeInput") await page.keyboard.press("Escape");
      if (stop.text === "Skip to the code editor") break;
    }
    const names = stops.map((s) => s.id || s.text);
    const order = ["ISeeCode home", "Workspace", "Lessons", "navLanguagesBtn", "Help", "tourBtn", "navModesBtn", "Settings", "Profile", "fileBtn", "saveBtn", "explainBtn", "newDocBtn", "codeInput", "liveTab"];
    for (const expected of order) expect(names, expected).toContain(expected);
    for (let i = 1; i < order.length; i += 1) expect(names.indexOf(order[i]), `${order[i]} after ${order[i - 1]}`).toBeGreaterThan(names.indexOf(order[i - 1]));
    // C++: no Run button to reach.
    expect(names).not.toContain("runBtn");
    // After the editor, focus moves into the explanation.
    expect(stops.slice(names.indexOf("codeInput") + 1).length).toBeGreaterThan(0);
  });

  test("the editor shows how to leave it while focused; Escape swaps in the live hint", async ({ page }) => {
    await freshPage(page);
    const help = page.locator("#editorKeyHelp");
    await expect(help).toBeHidden();
    await page.locator("#codeInput").focus();
    await expect(help).toBeVisible();
    await expect(help).toHaveText("Ctrl+Enter: Explain your code · Esc, then Tab: Move out of the editor · Tab: Indent");
    await expect(help).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator("#codeInput")).toHaveAttribute("aria-describedby", "editorHelp");
    await page.keyboard.press("Tab");
    await expect(page.locator("#codeInput")).toHaveValue(/^ +$/);
    await page.keyboard.press("Escape");
    await expect(page.locator("#editorKeyHint")).toHaveText("Tab now moves to the next control.");
    await expect(help).toBeHidden();
    await page.keyboard.press("Tab");
    expect(await page.evaluate(() => document.activeElement.id)).not.toBe("codeInput");
    await expect(help).toBeHidden();
  });

  test("Escape inside the detailed explanation returns to editing with focus in the editor", async ({ page }) => {
    await freshPage(page);
    await page.locator("#codeInput").fill("int age = 45;\nage = 46;");
    await page.locator("#codeInput").press("Control+Enter");
    await expect(page.locator("#detailView")).toBeVisible();
    await page.locator("#detailView").getByRole("button").first().focus();
    expect(await page.evaluate(() => document.getElementById("detailView").contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(page.locator("#detailView")).toBeHidden();
    await expect(page.locator("#liveView")).toBeVisible();
    await expect(page.locator("#codeInput")).toBeFocused();
  });

  test("the tab menu works by keyboard: the context-menu key, arrows, Rename, and focus back to the tab", async ({ page }) => {
    await freshPage(page);
    await page.locator("#codeInput").fill("int a = 1;");
    const tab = page.locator(".doc-tab").first();
    await tab.focus();
    await page.keyboard.press("ContextMenu");
    const items = page.locator("#tabMenu [role=menuitem]");
    await expect(items.first()).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(items.nth(1)).toBeFocused();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(items.last()).toBeFocused();
    // Tab leaves the menu, back to the tab.
    await page.keyboard.press("Tab");
    await expect(page.locator("#tabMenu")).toBeHidden();
    await expect(tab).toBeFocused();
    // Rename by keyboard: the field takes focus; Enter keeps the name and
    // focus returns to the tab.
    await page.keyboard.press("Shift+F10");
    await page.keyboard.press("Enter");
    await expect(page.locator(".doc-rename")).toBeFocused();
    await page.keyboard.press("Control+A");
    await page.keyboard.type("Sums");
    await page.keyboard.press("Enter");
    await expect(page.locator(".doc-tab")).toHaveText(/Sums/);
    await expect(page.locator(".doc-tab").first()).toBeFocused();
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
  });

  test("a scrolling panel with only text becomes a named tab stop and scrolls by keyboard; otherwise it adds no stop", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    const out = page.locator("#outputContent");
    await expect(out).not.toHaveAttribute("tabindex");
    // FRONTEND-FINAL-A: Output is a drawer for runnable languages. Its idle
    // note is text only; make the region shorter than its text.
    await selectLanguage(page, "JavaScript");
    await openOutput(page);
    await page.locator("#codeInput").fill(Array.from({ length: 40 }, (_, i) => `let v${i} = ${i};`).join("\n"));
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await page.evaluate(() => { const o = document.getElementById("outputContent"); o.style.maxHeight = "2.5rem"; });
    await expect(out).toHaveAttribute("tabindex", "0");
    await expect(out).toHaveAttribute("role", "group");
    await expect(out).toHaveAttribute("aria-label", "Output, scrollable");
    await out.focus();
    await page.keyboard.press("End");
    await expect.poll(() => out.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    // Not scrolling any more: no stop.
    await page.evaluate(() => { document.getElementById("outputContent").style.maxHeight = ""; });
    await page.getByRole("tab", { name: "Live meaning" }).click();
    await expect(out).not.toHaveAttribute("tabindex");
  });
});
