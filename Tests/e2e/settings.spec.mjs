// Checkpoint 2B: every setting changes real behaviour, persists, and fails
// safely. Each test also fails on any console or page error.
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, setCaret, saveCode, selectLanguage } from "./helpers.mjs";

const PREFS = "iseecode.prefs.v1";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

async function openSettings(page) {
  await page.locator('.icon-btn[data-nav-view="settings"]').click();
  await expect(page.locator('[data-view="settings"]')).toBeVisible();
}

const backToEditor = (page) => page.locator('[data-view="settings"]').getByRole("button", { name: "Back to editor" }).click();
const radio = (page, name) => page.getByRole("radio", { name, exact: true });
const bg = (page) => page.evaluate(() => getComputedStyle(document.body).backgroundColor);

// Geometry of the editor: computed metrics, the focus band and the gutter.
async function editorGeometry(page) {
  return page.evaluate(() => {
    const ta = document.getElementById("codeInput");
    const ov = document.getElementById("codeOverlay");
    const band = document.getElementById("focusBand");
    const focusLine = document.querySelector(".gutter-line.is-focus");
    const a = getComputedStyle(ta);
    const b = getComputedStyle(ov);
    const rect = (el) => (el && !el.hidden && el.offsetParent ? el.getBoundingClientRect() : null);
    const bandRect = rect(band);
    const focusRect = rect(focusLine);
    return {
      ta: [a.fontSize, a.lineHeight, a.paddingTop, a.paddingLeft, a.whiteSpace],
      ov: [b.fontSize, b.lineHeight, b.paddingTop, b.paddingLeft, b.whiteSpace],
      lineHeight: parseFloat(a.lineHeight),
      fontSize: parseFloat(a.fontSize),
      gutterHeights: [...document.querySelectorAll(".gutter-line")].map((g) => g.getBoundingClientRect().height),
      band: bandRect && { top: bandRect.top, height: bandRect.height },
      focusLine: focusRect && { top: focusRect.top, height: focusRect.height },
      scroll: [ta.scrollTop, ov.scrollTop, ta.scrollLeft, ov.scrollLeft],
    };
  });
}

test.describe("settings: appearance", () => {
  test("Dark is the default; Light and Dark apply immediately and persist after reload", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const dark = await bg(page);
    await openSettings(page);
    await expect(radio(page, "Dark")).toBeChecked();
    await radio(page, "Light").check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(await bg(page)).not.toBe(dark);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(errors).toEqual([]);
  });

  test("the saved theme applies before the application script runs (no dark flash)", async ({ page }) => {
    await freshPage(page, { [PREFS]: JSON.stringify({ theme: "light" }) });
    // With the app module blocked, only the early boot script can set the theme.
    await page.route("**/ui/js/app.js", (route) => route.abort());
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    // The workspace's light page colour (--bg #efebe3, WORKSPACE palette).
    expect(await bg(page)).toBe("rgb(239, 235, 227)");
  });

  test("System follows the operating system and responds when it changes", async ({ page }) => {
    const errors = trackErrors(page);
    await page.emulateMedia({ colorScheme: "light" });
    await freshPage(page);
    await openSettings(page);
    await radio(page, "System").check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.emulateMedia({ colorScheme: "dark" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.emulateMedia({ colorScheme: "light" });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    expect(errors).toEqual([]);
  });

  test("language identities and code roles keep their colours in both themes", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    const sample = () => page.evaluate(() => ({
      chip: getComputedStyle(document.querySelector("#editorRoot")).getPropertyValue("--lang").trim(),
      type: getComputedStyle(document.querySelector("#codeOverlay .role-type")).color,
      literal: getComputedStyle(document.querySelector("#codeOverlay .role-literal")).color,
    }));
    const dark = await sample();
    await page.evaluate(() => window.__iseecode.preferences.set({ theme: "light" }));
    const light = await sample();
    expect(light.chip).not.toBe(dark.chip);
    expect(light.type).not.toBe(light.literal);
    expect(dark.type).not.toBe(dark.literal);
  });
});

test.describe("settings: editor", () => {
  test("font size and line spacing combinations keep textarea, overlay, focus band and gutter aligned", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await typeCode(page, "int a = 1;\nint b = 2;\nint c = a + b;\nint d = c * 2;");
    await setCaret(page, "int a = 1;\nint b = 2;\nint".length);
    for (const [size, spacing, ratio] of [[12, "Compact", 1.4], [20, "Relaxed", 1.9], [28, "Standard", 1.6], [16, "Relaxed", 1.9]]) {
      await openSettings(page);
      await page.getByRole("spinbutton", { name: /Code text size/ }).fill(String(size));
      await page.getByRole("spinbutton", { name: /Code text size/ }).press("Enter");
      await page.getByRole("group", { name: "Line spacing" }).getByRole("radio", { name: spacing, exact: true }).check();
      await backToEditor(page);
      await setCaret(page, "int a = 1;\nint b = 2;\nint".length);
      const g = await editorGeometry(page);
      expect(g.ta).toEqual(g.ov);
      expect(g.fontSize).toBe(size);
      expect(g.lineHeight).toBeCloseTo(size * ratio, 1);
      for (const height of g.gutterHeights) expect(height).toBeCloseTo(g.lineHeight, 0);
      // The current-line band sits exactly on line 3's number.
      expect(g.band.top).toBeCloseTo(g.focusLine.top, 0);
      expect(g.band.height).toBeCloseTo(g.focusLine.height, 0);
    }
    expect(errors).toEqual([]);
  });

  test("changing display settings keeps the code, the selection and the reading position", async ({ page, browserName }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    const code = Array.from({ length: 80 }, (_, i) => `int value${i} = ${i};`).join("\n");
    await page.locator("#codeInput").fill(code);
    const start = code.indexOf("int value40");
    await page.locator("#codeInput").evaluate((el, at) => {
      el.focus();
      el.setSelectionRange(at, at + 11);
      el.scrollTop = 30 * parseFloat(getComputedStyle(el).lineHeight);
      el.dispatchEvent(new Event("scroll"));
    }, start);
    const topLine = () => page.locator("#codeInput").evaluate((el) => Math.round(el.scrollTop / parseFloat(getComputedStyle(el).lineHeight)));
    expect(await topLine()).toBe(30);
    for (const change of [{ fontSize: 24 }, { lineHeight: 1.9 }, { lineNumbers: false }, { currentLine: false }, { fontSize: 13, lineHeight: 1.4 }]) {
      await page.evaluate((c) => window.__iseecode.preferences.set(c), change);
      expect(await topLine(), JSON.stringify(change)).toBe(30);
      const state = await page.locator("#codeInput").evaluate((el) => [el.value, el.selectionStart, el.selectionEnd]);
      expect(state).toEqual([code, start, start + 11]);
      const g = await editorGeometry(page);
      // Engine-specific (DESKTOP-FIREFOX-PARITY): Firefox aligns the
      // overlay's scrolled text to whole pixels itself, so with a fractional
      // line height (24 px × 1.6 = 38.4 px) it can sit up to a fraction of a
      // pixel from the textarea's position (1151.6 against 1152). A pixel
      // comparison found no whole-pixel shift. Chromium takes the position
      // exactly.
      if (browserName === "firefox") expect(Math.abs(g.scroll[0] - g.scroll[1])).toBeLessThan(1);
      else expect(g.scroll[0]).toBe(g.scroll[1]);
    }
  });

  test("indentation: 2 or 4 spaces for future Tab, Enter and }, without rewriting existing code", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await typeCode(page, "int main() {\n    return 0;\n}");
    await openSettings(page);
    await radio(page, "2 spaces").check();
    await backToEditor(page);
    await expect(page.locator("#codeInput")).toHaveValue("int main() {\n    return 0;\n}");
    await page.locator("#codeInput").fill("");
    await page.locator("#codeInput").focus();
    await page.keyboard.type("if (x) {");
    await page.keyboard.press("Enter");
    await page.keyboard.type("y = 1;");
    await page.keyboard.press("Enter");
    await page.keyboard.type("}");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.type("z");
    await expect(page.locator("#codeInput")).toHaveValue("if (x) {\n  y = 1;\n}\n  z");
    await page.keyboard.press("Shift+Tab");
    await expect(page.locator("#codeInput")).toHaveValue("if (x) {\n  y = 1;\n}\nz");

    await page.evaluate(() => window.__iseecode.preferences.set({ indent: 4 }));
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(page.locator("#codeInput")).toHaveValue("if (x) {\n  y = 1;\n}\nz\n    ");
    expect(errors).toEqual([]);
  });

  test("word wrap: no sideways scrolling, overlay wraps with the text, numbers stay on source lines", async ({ page }) => {
    const errors = trackErrors(page);
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page);
    const long = `// ${"a long comment that has to wrap onto several rows ".repeat(5)}`;
    const code = ["int a = 1;", long, "", `string s = "${"x".repeat(180)}";`, "int b = 2;", ...Array.from({ length: 20 }, (_, i) => `int c${i} = ${i};`)].join("\n");
    await page.locator("#codeInput").fill(code);
    await openSettings(page);
    await page.getByRole("checkbox", { name: "Wrap long lines" }).check();
    await backToEditor(page);
    await expect(page.locator("#codeInput")).toHaveAttribute("wrap", "soft");
    await expect(page.locator("#codeInput")).toHaveValue(code);

    const m = await page.evaluate(() => {
      const ta = document.getElementById("codeInput");
      const ov = document.getElementById("codeOverlay");
      const code = ov.querySelector("code");
      const pad = parseFloat(getComputedStyle(ta).paddingTop) + parseFloat(getComputedStyle(ta).paddingBottom);
      return {
        sideways: ta.scrollWidth > ta.clientWidth,
        textWidth: [ta.clientWidth, ov.clientWidth],
        rows: [ta.scrollHeight - pad, code.getBoundingClientRect().height - parseFloat(getComputedStyle(code).paddingBottom)],
        gutter: [...document.querySelectorAll(".gutter-line")].map((g) => [g.textContent, g.getBoundingClientRect().height]),
        lh: parseFloat(getComputedStyle(ta).lineHeight),
      };
    });
    expect(m.sideways).toBe(false);
    expect(m.textWidth[0]).toBe(m.textWidth[1]);
    // Same number of rows in the textarea and the overlay: they wrap alike.
    expect(Math.abs(m.rows[0] - m.rows[1])).toBeLessThan(2);
    expect(m.gutter.map(([n]) => n)).toEqual(code.split("\n").map((_, i) => String(i + 1)));
    expect(m.gutter[0][1]).toBeCloseTo(m.lh, 0);
    expect(m.gutter[1][1]).toBeGreaterThan(2.5 * m.lh);
    expect(m.gutter[3][1]).toBeGreaterThan(1.5 * m.lh);
    expect(m.gutter[4][1]).toBeCloseTo(m.lh, 0);

    // Live explanation and the focus band refer to source line 5.
    await setCaret(page, code.indexOf("int b"));
    await expect(page.locator("#liveView .live-lines")).toHaveText("Line 5");
    const g = await editorGeometry(page);
    expect(g.band.top).toBeCloseTo(g.focusLine.top, 0);
    expect(g.band.height).toBeCloseTo(g.focusLine.height, 0);

    // Scrolling keeps the overlay and numbers aligned.
    await page.locator("#codeInput").evaluate((el) => { el.scrollTop = 200; el.dispatchEvent(new Event("scroll")); });
    const s = await editorGeometry(page);
    expect(s.scroll[0]).toBe(s.scroll[1]);
    expect(await page.locator("#codeGutter").evaluate((el) => el.style.transform)).toBe(`translateY(${-s.scroll[0]}px)`);

    // Typing in a wrapped line re-measures the numbers.
    await setCaret(page, 0);
    await page.keyboard.press("End");
    await page.keyboard.type(` // ${"more words ".repeat(20)}`);
    // Measured in one step: the debounced repaint replaces gutter elements.
    await expect.poll(() => page.evaluate(() => document.querySelector(".gutter-line").getBoundingClientRect().height)).toBeGreaterThan(1.5 * m.lh);

    await openSettings(page);
    await page.getByRole("checkbox", { name: "Wrap long lines" }).uncheck();
    await backToEditor(page);
    await expect(page.locator("#codeInput")).toHaveAttribute("wrap", "off");
    expect(await page.locator("#codeInput").evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    expect(errors).toEqual([]);
  });

  test("line numbers and current-line highlighting can be turned off and on", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await typeCode(page, "int a = 1;\nint b = 2;");
    await expect(page.locator(".gutter-wrap")).toBeVisible();
    await expect(page.locator("#focusBand")).toBeVisible();
    await openSettings(page);
    await page.getByRole("checkbox", { name: "Show line numbers" }).uncheck();
    await page.getByRole("checkbox", { name: "Highlight the current line" }).uncheck();
    await backToEditor(page);
    await expect(page.locator(".gutter-wrap")).toBeHidden();
    await expect(page.locator("#focusBand")).toBeHidden();
    // The overlay still lines up with the textarea without the gutter.
    const g = await editorGeometry(page);
    expect(g.ta).toEqual(g.ov);
    const left = await page.evaluate(() => [document.getElementById("codeInput").getBoundingClientRect().left, document.getElementById("codeOverlay").getBoundingClientRect().left]);
    expect(left[0]).toBe(left[1]);
    await openSettings(page);
    await page.getByRole("checkbox", { name: "Show line numbers" }).check();
    await page.getByRole("checkbox", { name: "Highlight the current line" }).check();
    await backToEditor(page);
    await expect(page.locator(".gutter-wrap")).toBeVisible();
    await expect(page.locator("#focusBand")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("every setting persists after reload", async ({ page }) => {
    await freshPage(page);
    await openSettings(page);
    await radio(page, "Light").check();
    await page.getByRole("spinbutton", { name: /Code text size/ }).fill("19");
    await page.getByRole("spinbutton", { name: /Code text size/ }).press("Enter");
    await radio(page, "Compact").check();
    await radio(page, "2 spaces").check();
    await page.getByRole("checkbox", { name: "Wrap long lines" }).check();
    await page.getByRole("checkbox", { name: "Show line numbers" }).uncheck();
    await page.getByRole("checkbox", { name: "Highlight the current line" }).uncheck();
    await radio(page, "Reduce").check();
    await page.reload();
    // The URL (#/settings) brings the reader back to Settings.
    await expect(page.locator('[data-view="settings"]')).toBeVisible();
    await expect(radio(page, "Light")).toBeChecked();
    await expect(page.getByRole("spinbutton", { name: /Code text size/ })).toHaveValue("19");
    await expect(radio(page, "Compact")).toBeChecked();
    await expect(radio(page, "2 spaces")).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Wrap long lines" })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Show line numbers" })).not.toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Highlight the current line" })).not.toBeChecked();
    await expect(radio(page, "Reduce")).toBeChecked();
    await backToEditor(page);
    await expect(page.locator("#codeInput")).toHaveAttribute("wrap", "soft");
    await expect(page.locator(".gutter-wrap")).toBeHidden();
    expect(await page.locator("#codeInput").evaluate((el) => parseFloat(getComputedStyle(el).lineHeight))).toBeCloseTo(19 * 1.4, 1);
  });
});

test.describe("settings: accessibility", () => {
  const menuAnimation = (page) => page.locator("#fileMenu").evaluate((el) => getComputedStyle(el).animationName);
  const detailScroll = (page) => page.locator("#detailView").evaluate((el) => getComputedStyle(el).scrollBehavior);

  // A workspace menu (File; the separate language menu is gone).
  async function openLanguages(page) {
    await page.locator("#fileBtn").click();
    await expect(page.locator("#fileMenu")).toBeVisible();
  }

  test("motion follows the system by default; Reduce and Allow override it", async ({ page }) => {
    const errors = trackErrors(page);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await freshPage(page);
    await expect(page.locator("html")).toHaveAttribute("data-motion", "allow");
    await openLanguages(page);
    expect(await menuAnimation(page)).toBe("menu-in");
    expect(await detailScroll(page)).toBe("smooth");
    await page.keyboard.press("Escape");

    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    await openLanguages(page);
    expect(await menuAnimation(page)).toBe("none");
    expect(await detailScroll(page)).toBe("auto");
    await page.keyboard.press("Escape");

    await openSettings(page);
    await radio(page, "Allow").check();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "allow");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await radio(page, "Reduce").check();
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    const transition = await page.locator("#resetSettingsBtn").evaluate((el) => getComputedStyle(el).transitionDuration);
    expect(transition).toBe("0s");
    // Essential content is unchanged: the menu and its options are all there.
    await backToEditor(page);
    await openLanguages(page);
    await expect(page.locator("#fileMenu").getByRole("menuitem")).toHaveCount(6);
    expect(errors).toEqual([]);
  });

  test("settings work by keyboard: arrow keys in groups, Space on switches", async ({ page }) => {
    await freshPage(page);
    await openSettings(page);
    await radio(page, "Dark").focus();
    await page.keyboard.press("ArrowRight");
    await expect(radio(page, "Light")).toBeChecked();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(radio(page, "Light")).toBeFocused();
    await page.getByRole("checkbox", { name: "Wrap long lines" }).focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("checkbox", { name: "Wrap long lines" })).toBeChecked();
    // Focus is visible on a segmented option.
    await radio(page, "Light").focus();
    await page.keyboard.press("ArrowLeft");
    const outline = await page.locator('input[name="theme"][value="dark"] + span').evaluate((el) => getComputedStyle(el).outlineStyle);
    expect(outline).toBe("solid");
  });
});

test.describe("settings: touch", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("controls can be tapped and are touch-sized", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Settings", exact: true }).tap();
    await page.locator(".segmented label", { hasText: /^Light$/ }).tap();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await page.locator("label", { hasText: "Wrap long lines" }).tap();
    await expect(page.getByRole("checkbox", { name: "Wrap long lines" })).toBeChecked();
    for (const label of ["Dark", "Light", "System", "Compact", "2 spaces", "Reduce"]) {
      const box = await page.locator(".segmented label", { hasText: new RegExp(`^${label}$`) }).boundingBox();
      expect(box.height, label).toBeGreaterThanOrEqual(40);
    }
    for (const label of ["Wrap long lines", "Show line numbers"]) {
      const box = await page.locator(".setting-check", { hasText: label }).boundingBox();
      expect(box.height, label).toBeGreaterThanOrEqual(40);
    }
    // Primary navigation: separate targets of at least 44px.
    const boxes = [];
    // R1: on a phone the language, Settings and Profile share the logo's row
    // and the navigation fills the rows below (two, with Modes and Languages
    // since HOME-JOURNEY's header lists).
    for (const name of ["Workspace", "Lessons", "Modes", "Languages", "Help"]) boxes.push(await page.getByRole("button", { name, exact: true }).boundingBox());
    for (const b of boxes) expect(b.height).toBeGreaterThanOrEqual(44);
    const apart = (a, c) => a.x + a.width + 2 <= c.x || c.x + c.width + 2 <= a.x || a.y + a.height + 2 <= c.y || c.y + c.height + 2 <= a.y;
    for (let i = 0; i < boxes.length; i += 1) for (let j = i + 1; j < boxes.length; j += 1) expect(apart(boxes[i], boxes[j])).toBe(true);
    for (const name of ["Settings", "Profile"]) {
      const b = await page.getByRole("button", { name, exact: true }).boundingBox();
      expect(b.height, name).toBeGreaterThanOrEqual(44);
      expect(b.width, name).toBeGreaterThanOrEqual(44);
    }
    // Settings and Profile share the logo's row, above the navigation.
    const settings = await page.getByRole("button", { name: "Settings", exact: true }).boundingBox();
    expect(settings.y + settings.height).toBeLessThanOrEqual(boxes[0].y + 1);
  });
});

test.describe("settings: storage", () => {
  test("invalid stored values fall back safely", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page, { [PREFS]: JSON.stringify({ theme: "neon", fontSize: "big", lineHeight: 7, indent: 3, wrap: "yes", lineNumbers: 1, motion: 5 }) });
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(page.locator("#codeInput")).toHaveCSS("font-size", "16px");
    await expect(page.locator("#codeInput")).toHaveAttribute("wrap", "off");
    await expect(page.locator(".gutter-wrap")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("corrupt preference data does not stop the app", async ({ page }) => {
    const errors = trackErrors(page);
    await page.addInitScript(() => {
      if (sessionStorage.getItem("__seeded")) return;
      localStorage.clear();
      localStorage.setItem("iseecode.prefs.v1", "{not json");
      localStorage.setItem("iseecode.draft.v2", JSON.stringify({ source: "int a = 1;", languageId: "cpp", caret: { start: 0, end: 0 } }));
      sessionStorage.setItem("__seeded", "1");
    });
    await page.goto("/#/workspace");
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await expect(page.locator("#liveMeaning")).toContainText("Creates a whole-number variable");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(errors).toEqual([]);
  });

  test("when storage refuses to save, settings still apply and the page says so", async ({ page }) => {
    const errors = trackErrors(page);
    await page.addInitScript(() => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (this === window.localStorage) throw new DOMException("full", "QuotaExceededError");
        return original.call(this, key, value);
      };
    });
    await freshPage(page);
    await openSettings(page);
    await radio(page, "Light").check();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("#settingsStatus")).toContainText("Couldn't save");
    await page.getByRole("checkbox", { name: "Wrap long lines" }).check();
    await backToEditor(page);
    await expect(page.locator("#codeInput")).toHaveAttribute("wrap", "soft");
    expect(errors).toEqual([]);
  });

  test("reset asks first, then restores defaults and keeps code, draft, saved work and language", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, "price = 7");
    await saveCode(page, "Mine");
    await openSettings(page);
    await radio(page, "Light").check();
    await page.getByRole("checkbox", { name: "Wrap long lines" }).check();
    await radio(page, "2 spaces").check();

    page.once("dialog", (dialog) => dialog.dismiss());
    await page.getByRole("button", { name: "Reset settings" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    let message = "";
    page.once("dialog", (dialog) => {
      message = dialog.message();
      dialog.accept();
    });
    await page.getByRole("button", { name: "Reset settings" }).click();
    expect(message).toContain("Your documents and saved work will not change");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await expect(radio(page, "Dark")).toBeChecked();
    await expect(radio(page, "4 spaces")).toBeChecked();
    await expect(page.getByRole("checkbox", { name: "Wrap long lines" })).not.toBeChecked();
    await expect(page.locator("#settingsStatus")).toHaveText("Settings reset to their defaults.");

    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("price = 7");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await expect(page.locator(".saved-card")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    expect(errors).toEqual([]);
  });
});

test.describe("settings keep the 2A layout", () => {
  test("large text, relaxed spacing and wrapping still fit every panel at 1366×768", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    await freshPage(page, { [PREFS]: JSON.stringify({ theme: "light", fontSize: 28, lineHeight: 1.9, wrap: true }) });
    await page.locator("#codeInput").fill(Array.from({ length: 40 }, (_, i) => `int value${i} = ${i}; // ${"long ".repeat(30)}`).join("\n"));
    for (const selector of [".editor", ".learning-panel", ".editor-panel"]) {
      const b = await page.locator(selector).boundingBox();
      expect(b.y + b.height, selector).toBeLessThanOrEqual(768);
    }
    const doc = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
    expect(doc).toEqual([1366, 768]);
  });
});
