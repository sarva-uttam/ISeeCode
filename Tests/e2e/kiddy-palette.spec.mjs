import { test, expect } from "@playwright/test";

async function open(page, { theme = "light", contrast = "standard", preview = true } = {}) {
  await page.addInitScript(({ theme, contrast }) => {
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme, contrast, motion: "reduce" }));
    localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
  }, { theme, contrast });
  await page.goto(`/${preview ? "?palette=kiddy" : ""}#/workspace`);
  await expect(page.locator("#codeInput")).toBeVisible();
}
async function mode(page, name) {
  await page.locator("#navModesBtn").click();
  await page.locator(`[data-nav-mode="${name}"]`).click();
}

for (const theme of ["light", "dark"]) {
  test(`Kiddy ${theme} palette uses the real workspace and leaves source and settings intact`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await open(page, { theme });
    const editor = page.locator("#codeInput");
    await editor.fill('int age = 5;');
    await page.locator("#explainBtn").click();
    await expect(page.locator("#detailView")).toBeVisible();
    const snapshot = () => page.evaluate(() => {
      const input = document.getElementById("codeInput");
      return {
        prefs: localStorage.getItem("iseecode.prefs.v1"),
        selection: [input.selectionStart, input.selectionEnd],
        explanation: document.getElementById("detailView").textContent,
      };
    });
    const before = await snapshot();
    await mode(page, "normal");
    await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
    await expect(page.locator("#kiddyPaletteLabel")).toBeHidden();
    await mode(page, "kiddy");
    await expect(page.locator("#kiddyPaletteLabel")).toBeVisible();
    await expect(editor).toHaveValue('int age = 5;');
    await expect(page.locator("#detailView")).toBeVisible();
    const after = await snapshot();
    expect(after).toEqual(before);
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
    await expect(editor).toHaveValue('int age = 5;');
    expect(errors).toEqual([]);
  });

  test(`Kiddy ${theme} keeps Home and high-contrast colours independent`, async ({ page }) => {
    await open(page, { theme, contrast: "high", preview: false });
    const colours = () => page.locator("body").evaluate(el => {
      const s = getComputedStyle(el);
      return ["--bg", "--surface", "--text", "--primary", "--focus"].map(k => s.getPropertyValue(k).trim());
    });
    const normalHigh = await colours();
    await mode(page, "kiddy");
    expect(await colours()).toEqual(normalHigh);
    await page.locator(".brand").click();
    await expect(page.locator("body")).toHaveAttribute("data-current-view", "home");
    await expect(page.locator("#kiddyPaletteLabel")).toBeHidden();
    const homeColours = await colours();
    await mode(page, "pro");
    await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
    expect(await colours()).toEqual(homeColours);
  });
}

test("the palette fits narrow screens and keeps keyboard focus visible", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page);
  await expect(page.locator("#kiddyPaletteLabel")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator("#codeInput").focus();
  await expect(page.locator("#codeInput")).toBeFocused();
  await expect(page.locator("#learningPanel")).toBeVisible();
});

// K1 verification (2 November 2026): the checks the first K1 environment
// could not run.
const SEED = (prefs) => async (page) => {
  await page.addInitScript((prefs) => {
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify(prefs));
    localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
    sessionStorage.setItem("__seeded", "1");
  }, prefs);
};
const vars = (page, names = ["--bg", "--surface", "--text", "--primary", "--focus"]) =>
  page.locator("body").evaluate((el, names) => names.map((k) => getComputedStyle(el).getPropertyValue(k).trim()), names);
const allStorage = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));

test("the header entry adds the preview without a history entry and keeps other query parameters, hash and history state", async ({ page }) => {
  await SEED({ theme: "light" })(page);
  await page.goto("/?topic=demo#/workspace");
  await expect(page.locator("#codeInput")).toBeVisible();
  await page.evaluate(() => history.replaceState({ kept: 1 }, ""));
  const length = await page.evaluate(() => history.length);
  await mode(page, "kiddy");
  await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
  expect(new URL(page.url()).searchParams.get("topic")).toBe("demo");
  expect(new URL(page.url()).hash).toBe("#/workspace");
  expect(await page.evaluate(() => [history.state, history.length])).toEqual([{ kept: 1 }, length]);
  await mode(page, "normal");
  await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
  expect(new URL(page.url()).search).toBe("?topic=demo");
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "workspace");
});

test("Back and Forward reconcile the palette from each entry's URL; reload keeps it", async ({ page }) => {
  await SEED({ theme: "light" })(page);
  await page.goto("/?palette=kiddy#/workspace");
  await expect(page.locator("#kiddyPaletteLabel")).toBeVisible();
  await page.locator("nav [data-nav-view='lessons']").first().click();
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "lessons");
  // Normal leaves the preview on this entry and opens the workspace.
  await mode(page, "normal");
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "workspace");
  await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
  await page.goBack();
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "lessons");
  await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
  await page.goBack();
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "workspace");
  await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
  await expect(page.locator("#kiddyPaletteLabel")).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
  await page.goForward();
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "lessons");
  await expect(page.locator("html")).not.toHaveAttribute("data-palette", "kiddy");
  await expect(page.locator("#kiddyPaletteLabel")).toBeHidden();
});

test("switching keeps documents, the caret and selection, Live meaning and storage exactly; nothing is downloaded", async ({ page }) => {
  await SEED({ theme: "light" })(page);
  await page.goto("/#/workspace");
  const editor = page.locator("#codeInput");
  await editor.fill("int a = 1;\nint b = 2;");
  await page.locator("#newDocBtn").click();
  await expect(page.locator(".doc-item")).toHaveCount(2);
  await editor.fill("print(\"Hello!\")\nx = 3");
  await editor.evaluate((el) => { el.focus(); el.setSelectionRange(2, 7); el.dispatchEvent(new Event("select")); });
  // Wait for the debounced save of the source and caret.
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("iseecode.documents.v1")).documents[1].caret.end)).toBe(7);
  const state = () => page.evaluate(() => ({
    docs: [...document.querySelectorAll(".doc-item")].map((d) => d.textContent.trim()),
    value: document.getElementById("codeInput").value,
    selection: [document.getElementById("codeInput").selectionStart, document.getElementById("codeInput").selectionEnd],
    live: document.getElementById("liveView").textContent,
  }));
  const before = await state();
  const stored = await allStorage(page);
  const requests = [];
  page.on("request", (r) => requests.push(r.url()));
  // K3: Kid mode words the explanations its own way, so the comparison is
  // made back in Normal.
  for (const m of ["kiddy", "normal", "kiddy", "normal"]) {
    await mode(page, m);
    await page.waitForTimeout(200);
  }
  expect(await state()).toEqual(before);
  expect(await allStorage(page)).toEqual(stored);
  expect(Object.keys(stored).some((k) => /kid|palette|mode/i.test(k))).toBe(false);
  expect(requests).toEqual([]);
});

test("System theme follows the device's Light and Dark", async ({ page }) => {
  await SEED({ theme: "system", contrast: "standard" })(page);
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/?palette=kiddy#/workspace");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  expect((await vars(page, ["--bg"]))[0]).toBe("#fff5dc");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect((await vars(page, ["--bg"]))[0]).toBe("#101c33");
});

test("forced colours take priority over the palette", async ({ page, browserName }) => {
  await SEED({ theme: "light", contrast: "standard" })(page);
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/?palette=kiddy#/workspace");
  const active = await page.evaluate(() => matchMedia("(forced-colors: active)").matches);
  test.skip(!active, `${browserName} does not emulate forced colours`);
  expect((await vars(page, ["--bg"]))[0]).not.toBe("#fff5dc");
  const normal = await vars(page);
  await mode(page, "normal");
  expect(await vars(page)).toEqual(normal);
});

test("Home keeps its own colours, from the first frame of a preview URL", async ({ page }) => {
  await SEED({ theme: "light", contrast: "standard" })(page);
  await page.goto("/");
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "home");
  const home = await vars(page);
  await page.goto("/?palette=kiddy");
  await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "home");
  expect(await vars(page)).toEqual(home);
  await expect(page.locator("#kiddyPaletteLabel")).toBeHidden();
});

for (const preview of [true, false]) {
  test(`enlarged text (${preview ? "Kiddy" : "Normal"}): the header keeps its height, nothing overlaps or scrolls sideways, focus stays visible`, async ({ page }) => {
    await SEED({ theme: "light" })(page);
    await page.addInitScript(() => addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "32px")));
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto(`/${preview ? "?palette=kiddy" : ""}#/workspace`);
    await page.locator("#codeInput").fill('print("Hello!")');
    await page.locator("#explainBtn").click();
    await expect(page.locator("#detailView")).toBeVisible();
    // The header's wrapped second row (the label, Tutorial, Settings and
    // Profile) once slid under the workspace (fixed in layout.css).
    const box = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { header: r(".topbar").bottom, utilities: r(".topbar-utilities").bottom, main: r("main").top, wide: document.documentElement.scrollWidth <= document.documentElement.clientWidth };
    });
    expect(box.utilities).toBeLessThanOrEqual(box.header);
    expect(box.header).toBeLessThanOrEqual(box.main + 0.5);
    expect(box.wide).toBe(true);
    if (preview) await expect(page.locator("#kiddyPaletteLabel")).toBeVisible();
    await page.locator("#explainBtn").focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(page.locator("#explainBtn")).toBeFocused();
    const outline = await page.evaluate(() => getComputedStyle(document.activeElement).outlineStyle);
    expect(outline).not.toBe("none");
  });
}

// axe-core (WCAG 2.2 A/AA, including colour contrast) on the palette with
// real code in each language, Live meaning, a Walkthrough and the Modes list.
test.describe("automated checks on the palette", () => {
  test.use({ reducedMotion: "reduce" });
  const SAMPLES = [
    ["C++", "int age = 45;\nif (age > 18) {\n    age = age + 1;\n}"],
    ["Python", "print(\"Hello!\")\nage = 45\nif age > 18:\n    print(age)"],
    ["JavaScript", "let age = 45;\nconsole.log(age);"],
    ["C#", "using System;\nint age = 45;\nConsole.WriteLine(age);"],
  ];
  for (const theme of ["light", "dark"]) {
    test(`${theme}: workspace, explanations and Modes have no violations`, async ({ page }) => {
      const { default: AxeBuilder } = await import("@axe-core/playwright");
      const scan = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
      await SEED({ theme, motion: "reduce" })(page);
      await page.goto("/?palette=kiddy#/workspace");
      for (const [label, code] of SAMPLES) {
        await page.locator("#navLanguagesBtn").click();
        await page.locator("#navLanguagesMenu").getByRole("button", { name: new RegExp(`^${label.replace(/[+#]/g, "\\$&")}`) }).click();
        await page.locator("#codeInput").fill(code);
        await page.locator("#codeInput").evaluate((el) => el.setSelectionRange(0, 0));
        await page.waitForTimeout(400);
        expect(await scan(), `${label} Live meaning`).toEqual([]);
        await page.locator("#explainBtn").click();
        await expect(page.locator("#detailView")).toBeVisible();
        expect(await scan(), `${label} Walkthrough`).toEqual([]);
      }
      await page.locator("#navModesBtn").click();
      await expect(page.locator("#navModesMenu")).toBeVisible();
      expect(await scan(), "Modes").toEqual([]);
    });
  }
});

// Revision (2 November 2026): colour fills whole regions, and the layout is
// exactly Normal's.
const REGIONS = [".topbar", ".editor-head", ".tour-offer", ".doc-item.is-active", ".learning-panel .panel-header", ".view-tab[aria-selected='true']", ".drawer-head", "#codeInput", "#learningPanel", ".editor-panel"];
for (const [theme, expected] of [
  ["light", { ".topbar": "rgb(255, 220, 70)", ".editor-head": "rgb(56, 182, 255)", ".learning-panel .panel-header": "rgb(128, 217, 65)", ".drawer-head": "rgb(228, 212, 255)", ".tour-offer": "rgb(255, 220, 70)" }],
  ["dark", { ".topbar": "rgb(29, 46, 80)", ".editor-head": "rgb(23, 78, 122)", ".learning-panel .panel-header": "rgb(37, 87, 22)", ".drawer-head": "rgb(53, 42, 99)", ".tour-offer": "rgb(58, 50, 20)" }],
]) {
  test(`${theme}: the header, editor, explanation, Output and tutorial offer carry their colours, in Normal's exact layout`, async ({ page }) => {
    await page.addInitScript((theme) => {
      if (window.top !== window || sessionStorage.getItem("__seeded")) return;
      localStorage.clear();
      localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme, motion: "reduce" }));
      sessionStorage.setItem("__seeded", "1");
    }, theme);
    await page.goto("/#/workspace");
    await expect(page.locator("#tourOffer")).toBeVisible();
    const measure = () => page.evaluate((selectors) => Object.fromEntries(selectors.map((s) => {
      const el = document.querySelector(s);
      const r = el.getBoundingClientRect();
      return [s, { box: [r.x, r.y, r.width, r.height].map(Math.round), bg: getComputedStyle(el).backgroundColor }];
    })), REGIONS);
    // Choosing a mode focuses the editor, which shows its key hints; measure
    // both with the editor focused.
    await page.locator("#codeInput").focus();
    const normal = await measure();
    await mode(page, "kiddy");
    await expect(page.locator("html")).toHaveAttribute("data-palette", "kiddy");
    // K3 offers the lesson first; with it put aside (Keep coding, which
    // returns to the editor) the tutorial offer is back and the layout is
    // the palette's alone.
    await page.locator("#kiddyKeepCodingBtn").click();
    await expect(page.locator("#tourOffer")).toBeVisible();
    await expect(page.locator("#codeInput")).toBeFocused();
    const kiddy = await measure();
    // The label shown in Kiddy only takes room in the header's right group.
    for (const s of REGIONS) expect(kiddy[s].box, s).toEqual(normal[s].box);
    for (const [s, colour] of Object.entries(expected)) {
      expect(kiddy[s].bg, s).toBe(colour);
      expect(normal[s].bg, s).not.toBe(colour);
    }
    // The code surface stays plain.
    expect(await page.locator("#codeInput").evaluate((el) => getComputedStyle(el).backgroundImage)).toBe("none");
    // Home keeps its own look under the same URL.
    const homeNormal = await page.evaluate(() => getComputedStyle(document.querySelector(".topbar")).backgroundColor);
    await page.locator(".brand").click();
    await expect(page.locator("body")).toHaveAttribute("data-current-view", "home");
    expect(await page.evaluate(() => getComputedStyle(document.querySelector(".topbar")).backgroundColor)).not.toBe(expected[".topbar"]);
    expect(homeNormal).toBe(expected[".topbar"]);
  });
}
