import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, liveMeaning } from "./helpers.mjs";

test.describe("navigation and language", () => {
  // R1: Workspace, Lessons and Help in the main navigation; the language,
  // Settings and Profile at the right of the header. Header checkpoint (3
  // November 2026): Modes moved from the main navigation to the utility
  // group, just before Settings.
  test("UX-01: primary navigation is exactly Workspace, Lessons, Languages, Help; then Tutorial, Modes, Settings and Profile", async ({ page }) => {
    await freshPage(page);
    const labels = await page.locator('nav[aria-label="Main"] .nav-btn').allTextContents();
    expect(labels.map((l) => l.trim())).toEqual(["Workspace", "Lessons", "Languages", "Help"]);
    const utilities = await page.locator(".topbar-utilities button").evaluateAll((els) => els.map((el) => el.id || el.getAttribute("aria-label")));
    expect(utilities).toEqual(["tourBtn", "navModesBtn", "Settings", "Profile"]);
    // One Modes control and one Modes list in the page.
    await expect(page.locator("#navModesBtn")).toHaveCount(1);
    await expect(page.locator('.topbar [aria-label="Modes"], .topbar .nav-dropdown-list[aria-label="Modes"]')).toHaveCount(1);
    await expect(page.locator("[data-nav-mode]")).toHaveCount(3);
    await expect(page.locator("#languagesBtn, #languagesMenu, .nav-languages")).toHaveCount(0);
    // Tutorial, Modes, Settings and Profile share one centre line, evenly
    // spaced, Modes immediately left of Settings.
    const boxes = await page.locator(".topbar-utilities > :is(button, .utility-menu)").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(boxes).toHaveLength(4);
    for (const b of boxes) expect(Math.abs(b.y + b.height / 2 - (boxes[0].y + boxes[0].height / 2))).toBeLessThan(1.5);
    for (let i = 1; i < boxes.length; i += 1) {
      expect(boxes[i].x).toBeGreaterThan(boxes[i - 1].x + boxes[i - 1].width - 0.5);
      expect(boxes[i].x - (boxes[i - 1].x + boxes[i - 1].width)).toBeLessThan(16);
    }
    await expect(page.getByRole("button", { name: /History/i })).toHaveCount(0);
  });

  test("Modes beside Settings keeps its options, keyboard order and opens inside the window", async ({ page }) => {
    await freshPage(page);
    const modes = page.locator("#navModesBtn");
    const settings = page.getByRole("button", { name: "Settings", exact: true });
    // Tab order: Help, Tutorial, Modes, Settings, Profile.
    await page.locator('.primary-nav [data-nav-view="help"]').focus();
    await page.keyboard.press("Tab");
    await expect(page.locator("#tourBtn")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(modes).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(settings).toBeFocused();
    // The same three options; the list is right-aligned and inside the window.
    for (const width of [1400, 1024, 760]) {
      await page.setViewportSize({ width, height: 800 });
      await modes.click();
      const items = page.locator("#navModesMenu .nav-dropdown-name");
      await expect(items).toHaveText(["Normal", "Kid", "Pro"]);
      const menu = await page.locator("#navModesMenu").boundingBox();
      const button = await modes.boundingBox();
      expect(menu.x).toBeGreaterThanOrEqual(0);
      expect(menu.x + menu.width).toBeLessThanOrEqual(width);
      expect(Math.abs(menu.x + menu.width - (button.x + button.width))).toBeLessThan(2);
      // Nothing clips it: every option is fully visible.
      for (const b of await page.locator("#navModesMenu .nav-dropdown-item").evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))) {
        expect(b.x).toBeGreaterThanOrEqual(menu.x - 0.5);
        expect(b.x + b.width).toBeLessThanOrEqual(menu.x + menu.width + 0.5);
        expect(b.y + b.height).toBeLessThanOrEqual(800);
      }
      await page.keyboard.press("Escape");
      await expect(page.locator("#navModesMenu")).toBeHidden();
    }
    // Keyboard: Down opens at the first option, Escape returns to the button.
    await modes.focus();
    await page.keyboard.press("ArrowDown");
    await expect(page.locator('#navModesMenu [data-nav-mode="normal"]')).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.locator('#navModesMenu [data-nav-mode="pro"]')).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(modes).toBeFocused();
    // Kid still opens the workspace's Kid mode, as before.
    await modes.click();
    await page.locator('[data-nav-mode="kiddy"]').click();
    await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
  });

  test("the Settings gear is drawn larger; Normal's Tutorial has a decorative play symbol; Kiddy has no Tutorial button", async ({ page }) => {
    await freshPage(page);
    const gear = await page.locator(".settings-btn svg").boundingBox();
    const profile = await page.locator(".profile-btn svg").boundingBox();
    expect(gear.width).toBeGreaterThanOrEqual(24);
    expect(gear.width).toBeLessThanOrEqual(28);
    expect(gear.width).toBeGreaterThan(profile.width + 3);
    const button = await page.locator(".settings-btn").boundingBox();
    expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(40);
    const tour = page.locator("#tourBtn");
    await expect(tour).toHaveAccessibleName("Tutorial");
    await expect(tour).toHaveText("Tutorial");
    await expect(tour.locator("svg.tour-btn-icon")).toHaveAttribute("aria-hidden", "true");
    const icon = await tour.locator("svg.tour-btn-icon").boundingBox();
    const box = await tour.boundingBox();
    expect(icon.x).toBeGreaterThan(box.x);
    expect(icon.x + icon.width).toBeLessThan(box.x + box.width / 2);
    await page.locator("#navModesBtn").click();
    await page.locator('[data-nav-mode="kiddy"]').click();
    await expect(page.locator("#tourBtn")).toBeHidden();
    await expect(page.locator(".topbar").getByRole("button", { name: /Tutorial/ })).toHaveCount(0);
    // Kiddy's header has the same grouping: Modes just before Settings.
    const order = await page.locator(".topbar-utilities > :is(button, .utility-menu)").evaluateAll((els) => els.filter((el) => el.getClientRects().length).map((el) => el.id || el.querySelector("button")?.id || el.getAttribute("aria-label")));
    expect(order).toEqual(["navModesBtn", "Settings", "Profile"]);
  });

  // Owner's correction: the Settings gear is drawn about one centre (the
  // hole is a true circle in the middle of the teeth), with the Profile
  // icon's stroke, square and untransformed, on Home and in the workspace.
  test("the Settings icon is a concentric, undistorted gear with its name and focus ring", async ({ page }) => {
    await freshPage(page);
    for (const view of ["workspace", "home"]) {
      if (view === "home") await page.locator(".brand").click();
      for (const theme of ["dark", "light"]) {
        await page.evaluate((t) => window.__iseecode.preferences.set({ theme: t }), theme);
        const button = page.getByRole("button", { name: "Settings", exact: true });
        await expect(button).toBeVisible();
        const geometry = await button.evaluate((el) => {
          const svg = el.querySelector("svg");
          const path = svg.querySelector("path");
          const circle = svg.querySelector("circle");
          const length = path.getTotalLength();
          const radii = Array.from({ length: 64 }, (_, i) => {
            const p = path.getPointAtLength((length * i) / 64);
            return Math.hypot(p.x - 12, p.y - 12);
          });
          const box = svg.getBoundingClientRect();
          return {
            centre: [circle.cx.baseVal.value, circle.cy.baseVal.value],
            hole: circle.r.baseVal.value,
            inner: Math.min(...radii),
            outer: Math.max(...radii),
            strokes: [path.getAttribute("stroke-width"), circle.getAttribute("stroke-width"), document.querySelector(".profile-btn svg circle").getAttribute("stroke-width")],
            square: Math.abs(box.width - box.height) < 0.5,
            size: box.width,
            transform: getComputedStyle(svg).transform,
          };
        });
        expect(geometry.centre).toEqual([12, 12]);
        // Every point of the outline is between the tooth roots and tips,
        // measured from the hole's centre.
        expect(geometry.inner).toBeGreaterThan(7.2);
        expect(geometry.outer).toBeLessThan(9.55);
        expect(geometry.hole).toBe(3);
        expect(new Set(geometry.strokes).size).toBe(1);
        expect(geometry.square).toBe(true);
        expect(geometry.size).toBeGreaterThanOrEqual(18);
        expect(geometry.transform).toBe("none");
        await button.focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await expect(button).toBeFocused();
        expect(await button.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("solid");
        const target = await button.boundingBox();
        expect(Math.min(target.width, target.height)).toBeGreaterThanOrEqual(40);
      }
    }
  });

  // Owner's correction: a short fade (about 150 ms) on the view shown after
  // navigation. It never delays controls, history or focus, and is off when
  // motion is reduced (by Settings or the system) and on the first load.
  test("navigation fades the new view in briefly, never delays it, and respects reduced motion", async ({ page }) => {
    await freshPage(page);
    // Clicks the navigation buttons for these views in one go and returns
    // the fades running straight afterwards (getAnimations() brings styles
    // up to date first, so a slow test machine can't miss a 150 ms fade).
    const navigate = (views) =>
      page.evaluate((list) => {
        for (const view of list) document.querySelector(`.nav-btn[data-nav-view="${view}"]`).click();
        return document.getAnimations().filter((a) => a.animationName === "view-in").map((a) => ({ view: a.effect.target.dataset.view, duration: a.effect.getTiming().duration }));
      }, views);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.animationName === "view-in").length)).toBe(0);
    const historyLength = await page.evaluate(() => history.length);
    // Several quick route changes: every click lands, in order, with no
    // waiting, and only the last view is shown (and fading in).
    const running = await navigate(["lessons", "help", "workspace", "lessons", "help"]);
    expect(running.map((a) => a.view)).toEqual(["help"]);
    expect(running[0].duration).toBeGreaterThanOrEqual(120);
    expect(running[0].duration).toBeLessThanOrEqual(180);
    expect(await page.evaluate(() => history.length)).toBe(historyLength + 5);
    await expect(page.locator('[data-view="help"]')).toBeVisible();
    await expect(page.locator("main > [data-view]:not([hidden])")).toHaveCount(1);
    // The page colour itself never fades.
    expect(await page.evaluate(() => getComputedStyle(document.body).animationName)).toBe("none");
    // Controls work at once: the search box takes text.
    await page.getByRole("searchbox", { name: "Search help" }).fill("input");
    await expect(page.locator("#helpSearch")).toHaveValue("input");
    // Back and Forward behave as before.
    await page.goBack();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    // Reduce motion in Settings: no fade.
    await page.evaluate(() => window.__iseecode.preferences.set({ motion: "reduce" }));
    expect(await navigate(["workspace"])).toEqual([]);
    // The system setting, with Motion on "Follow system", too.
    await page.evaluate(() => window.__iseecode.preferences.set({ motion: "system" }));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await expect(page.locator("html")).toHaveAttribute("data-motion", "reduce");
    expect(await navigate(["help"])).toEqual([]);
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.locator("html")).toHaveAttribute("data-motion", "allow");
    expect((await navigate(["lessons"])).map((a) => a.view)).toEqual(["lessons"]);
  });

  test("LANG-01: Languages lists four languages by logo and name, marks the document's own, and works by keyboard", async ({ page }) => {
    await freshPage(page);
    const button = page.locator("#navLanguagesBtn");
    await button.focus();
    await page.keyboard.press("ArrowDown");
    const options = page.locator("#navLanguagesMenu").getByRole("button");
    await expect(options).toHaveCount(4);
    // Logo and name only: no support lines under them.
    expect((await options.allInnerTexts()).map((t) => t.replace("(current document)", "").trim())).toEqual(["Python", "JavaScript", "C#", "C++"]);
    await expect(page.locator("#navLanguagesMenu .nav-dropdown-logo svg")).toHaveCount(4);
    await expect(page.locator("#navLanguagesMenu")).not.toContainText(/Explain|Run/);
    // The active document's language is marked (and named as such).
    await expect(options.filter({ hasText: "C++" })).toHaveAttribute("aria-current", "true");
    await expect(options.filter({ hasText: "C++" })).toHaveAccessibleName("C++ (current document)");
    await expect(page.locator('#navLanguagesMenu [aria-current="true"]')).toHaveCount(1);
    // Compact rows that are still comfortable targets.
    for (const box of await options.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().height))) {
      expect(box).toBeGreaterThanOrEqual(40);
      expect(box).toBeLessThan(44);
    }
    await expect(options.first()).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator("body")).toHaveAttribute("data-language", "python");
    await expect(page.locator("#codeInput")).toBeFocused();
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(options.filter({ hasText: "Python" })).toHaveAttribute("aria-current", "true");
    await page.keyboard.press("Escape");
    await expect(page.locator("#navLanguagesMenu")).toBeHidden();
    await expect(button).toBeFocused();
  });

  test("LANG-02: choosing a language with code in the document keeps it and opens a new document in that language", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await expect(liveMeaning(page)).toHaveText("Creates a whole-number variable called age, starting at 45.");
    await page.locator("#navLanguagesBtn").click();
    await page.locator("#navLanguagesMenu").getByRole("button", { name: /^JavaScript/ }).click();
    await expect(page.locator(".doc-tab")).toHaveCount(2);
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("JavaScript");
    await expect(page.locator("#codeInput")).toHaveValue("");
    await page.locator(".doc-tab").first().click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
    await expect(page.locator("#codeInput")).toHaveValue("int age = 45;");
    await expect(liveMeaning(page)).toHaveText("Creates a whole-number variable called age, starting at 45.");
  });

  test("LANG-03/LANG-04: a Python snippet in C++ gets a mismatch note and an explicit switch offer", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, 'def greet(name):\n    print("Hi", name)');
    await page.locator("#codeInput").evaluate((el) => { el.setSelectionRange(2, 2); document.dispatchEvent(new Event("selectionchange")); });
    await expect(liveMeaning(page)).toContainText("doesn't look like C++");
    await expect(page.locator("#suggestion")).toContainText("This looks like Python. Switch to Python?", { timeout: 4000 });

    await page.getByRole("button", { name: "Keep C++" }).click();
    await expect(page.locator("#suggestion")).toBeHidden();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("C++");
    await expect(page.locator("#codeInput")).toHaveValue('def greet(name):\n    print("Hi", name)');

    await page.locator("#fileInput").setInputFiles({ name: "a.cpp", mimeType: "text/plain", buffer: Buffer.from('def greet(name):\n    print("Hi", name)') });
    await expect(page.locator("#suggestion")).toContainText("Switch to Python?");
    await page.getByRole("button", { name: "Switch to Python" }).click();
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await page.locator("#codeInput").evaluate((el) => { el.setSelectionRange(2, 2); document.dispatchEvent(new Event("selectionchange")); });
    await expect(liveMeaning(page)).toHaveText("Defines a function called greet. It takes name as a parameter.");
  });

  test("TERM-09: each language has its own identity; actions and focus keep one colour", async ({ page }) => {
    await freshPage(page);
    const identities = {};
    const actions = new Set();
    for (const label of ["C++", "Python", "JavaScript", "C#"]) {
      await selectLanguage(page, label);
      identities[label] = await page.locator("#editorRoot").evaluate((el) => getComputedStyle(el).getPropertyValue("--lang").trim());
      // The primary action (Run, or Explain for C++) keeps one colour.
      const primary = label === "C++" ? "#explainBtn" : "#runBtn";
      actions.add(await page.locator(primary).evaluate((el) => `${getComputedStyle(el).backgroundColor} ${getComputedStyle(document.body).getPropertyValue("--focus")}`));
      await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText(label);
    }
    expect(new Set(Object.values(identities)).size).toBe(4);
    expect(actions.size).toBe(1);
  });

  test("Help explains Run, storage and generated coverage", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Help" }).click();
    await page.getByRole("button", { name: "Run a program", exact: true }).click();
    await expect(page.locator('[data-topic="run"]')).toContainText("Explain: Learn what your code means.");
    await page.getByRole("button", { name: "Save and reopen work", exact: true }).click();
    await expect(page.locator('[data-topic="saving"]')).toContainText("only in this browser");
    await page.getByRole("button", { name: "Check which languages can run", exact: true }).click();
    await expect(page.locator(".coverage-language")).toHaveCount(4);
    await page.locator('.coverage-language[data-language="python"] summary').click();
    await expect(page.locator('.coverage-language[data-language="python"] .coverage-table')).toContainText("for i in range(3):");
  });
});

test.describe("execution boundary", () => {
  test("RUN-01: Run reports unavailability truthfully and loads no runtime", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await freshPage(page);
    await typeCode(page, 'cout << "Hi";');
    // FRONTEND-FINAL-A: C++ shows no Run button (nothing that looks runnable)
    // and no Output drawer; a short note says why, and Explain is primary.
    await expect(page.getByRole("button", { name: "Run", exact: true })).toHaveCount(0);
    await expect(page.locator("#runUnavailable")).toBeVisible();
    await expect(page.locator("#runUnavailable")).toHaveText("C++ execution is not available yet");
    await expect(page.locator("#outputDrawer")).toBeHidden();
    await expect(page.locator("#explainBtn")).toHaveClass(/primary-btn/);
    expect(requests.some((u) => u.includes("vi_wasm"))).toBe(false);
  });
});

test.describe("safe rendering", () => {
  test("RUN-04/TERM-03: learner text containing HTML is shown literally everywhere", async ({ page }) => {
    await freshPage(page);
    const payload = 'cout << "<img src=x onerror=window.__pwned=1>";';
    await typeCode(page, payload);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-item .walk-code")).toHaveText(payload);
    await expect(page.locator("#liveView")).toBeHidden();
    // Outside Home (whose fixed pictures are in index.html: the companion,
    // the workspace captures and the footer logo), the only images are the
    // header logo, one per theme; no learner text became one.
    expect(await page.locator('img:not(.brand-logo):not([data-view="home"] img)').count()).toBe(0);
    expect(await page.locator('img:not([data-view="home"] img)').count()).toBe(2);
    expect(await page.evaluate(() => window.__pwned)).toBeUndefined();
    const overlay = await page.locator("#codeOverlay code").textContent();
    expect(overlay.trimEnd()).toBe(payload);
  });

  test("TERM-03: hovering an explanation reference highlights the same token in the editor", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;");
    await page.locator('#liveView .component[data-part="1"]').hover();
    await expect(page.locator("#codeOverlay .tok.is-linked")).toHaveText("age");
    const roles = await page.locator("#codeOverlay .tok").evaluateAll((els) => els.map((e) => [e.textContent, e.className.match(/role-(\w+)/)[1]]));
    expect(roles).toEqual([["int", "type"], ["age", "identifier"], ["=", "operator"], ["45", "literal"], [";", "delimiter"]]);
  });
});

test.describe("editor keyboard", () => {
  test("UX-05: one handler owns Tab, Enter and closing braces", async ({ page }) => {
    await freshPage(page);
    await page.locator("#codeInput").click();
    await page.keyboard.type("int main() {");
    await page.keyboard.press("Enter");
    await page.keyboard.type("return 0;");
    await page.keyboard.press("Enter");
    await page.keyboard.type("}");
    await expect(page.locator("#codeInput")).toHaveValue("int main() {\n    return 0;\n}");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.type("x");
    await expect(page.locator("#codeInput")).toHaveValue("int main() {\n    return 0;\n}\n    x");
    // Undo still works after programmatic indentation.
    await page.keyboard.press("Control+z");
    await expect(page.locator("#codeInput")).not.toHaveValue("int main() {\n    return 0;\n}\n    x");
  });

  test("Python Enter indents after a colon", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").click();
    await page.keyboard.type("if x:");
    await page.keyboard.press("Enter");
    await page.keyboard.type("pass");
    await expect(page.locator("#codeInput")).toHaveValue("if x:\n    pass");
  });

  test("Escape then Tab leaves the editor; Ctrl+Enter explains", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    const focusedId = await page.evaluate(() => document.activeElement.id);
    expect(focusedId).not.toBe("codeInput");
    await page.locator("#codeInput").focus();
    await page.keyboard.press("Control+Enter");
    await expect(page.locator("#detailView")).toBeVisible();
  });

  test("font size changes keep overlay and caret aligned", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int age = 45;\nage = 46;");
    // FRONTEND-FINAL-A: code text size is set in Settings only.
    await page.evaluate(() => window.__iseecode.preferences.set({ fontSize: 22 }));
    await expect(page.locator("#codeInput")).toHaveCSS("font-size", "22px");
    const metrics = await page.evaluate(() => {
      const ta = document.getElementById("codeInput");
      const ov = document.getElementById("codeOverlay");
      const a = getComputedStyle(ta);
      const b = getComputedStyle(ov);
      return [a.fontSize, b.fontSize, a.lineHeight, b.lineHeight, a.paddingTop, b.paddingTop, a.paddingLeft, b.paddingLeft];
    });
    expect(metrics[0]).toBe("22px");
    expect(metrics[0]).toBe(metrics[1]);
    expect(metrics[2]).toBe(metrics[3]);
    expect(metrics[4]).toBe(metrics[5]);
    expect(metrics[6]).toBe(metrics[7]);
  });
});
