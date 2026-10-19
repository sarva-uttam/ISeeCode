// Checkpoint 2C: About, Privacy and Terms — navigation, URLs, editor state,
// readability, and the factual claims the Privacy page makes.
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, setCaret, saveCode } from "./helpers.mjs";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

const PAGES = [
  ["About ISeeCode", "about", "About ISeeCode", "About · ISeeCode"],
  ["Privacy", "privacy", "Privacy", "Privacy · ISeeCode"],
  ["Terms of use", "terms", "Terms of use", "Terms of use · ISeeCode"],
];

// FRONTEND-FINAL-A: About, Privacy and Terms moved from a footer on every
// page to the "More" disclosure beside Help (and the end of Help).
const more = (page) => page.locator("#moreInfo");
async function openPolicy(page, name) {
  if (await more(page).isHidden()) await page.getByRole("button", { name: "More information" }).click();
  await more(page).getByRole("link", { name, exact: true }).click();
}

test.describe("about and policy pages", () => {
  test("More links open each page with its URL, title and focused heading", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    for (const [link, route, heading, title] of PAGES) {
      await openPolicy(page, link);
      const view = page.locator(`[data-view="${route}"]`);
      await expect(view).toBeVisible();
      await expect(page.locator(".workspace")).toBeHidden();
      await expect(page).toHaveURL(new RegExp(`#/${route}$`));
      await expect(page).toHaveTitle(title);
      await expect(view.getByRole("heading", { level: 1 })).toHaveText(heading);
      await expect(view.getByRole("heading", { level: 1 })).toBeFocused();
      await expect(more(page).locator(`a[href="#/${route}"]`)).toHaveAttribute("aria-current", "page");
      await expect(more(page)).toBeHidden();
    }
    // The primary navigation is unchanged apart from the order FRONTEND-FINAL-A
    // gave it (Languages at its right end).
    const labels = await page.locator('nav[aria-label="Main"] :is(.nav-btn, #languagesLabel)').allTextContents();
    expect(labels.map((l) => l.trim())).toEqual(["Lessons", "Help", "Profile", "Languages"]);
    // No footer repeats the links.
    await expect(page.locator("footer")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Help links to About, Privacy and Terms", async ({ page }) => {
    await freshPage(page);
    await page.getByRole("button", { name: "Help", exact: true }).click();
    const section = page.locator('section[aria-labelledby="h-policies"]');
    for (const [, route] of PAGES) {
      await section.locator(`a[href="#/${route}"]`).click();
      await expect(page.locator(`[data-view="${route}"]`)).toBeVisible();
      await page.goBack();
      await expect(page.locator('[data-view="help"]')).toBeVisible();
    }
  });

  test("direct URLs, reload, Back and Forward", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await page.goto("/#/privacy");
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await expect(page).toHaveTitle("Privacy · ISeeCode");

    await openPolicy(page, "Terms of use");
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await expect(page).toHaveURL(/#\/help$/);
    await page.goBack();
    await expect(page.locator('[data-view="terms"]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await page.goForward();
    await expect(page.locator('[data-view="terms"]')).toBeVisible();

    await page.locator('[data-view="terms"]').getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle("ISeeCode");
    await page.goBack();
    await expect(page.locator('[data-view="terms"]')).toBeVisible();

    // Unknown routes fall back to the editor without errors.
    await page.goto("/#/nowhere");
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    // Ordinary in-page anchors (the skip link) are not routes.
    await page.goto("/#/help");
    await page.evaluate(() => { location.hash = "codeInput"; });
    await expect(page.locator('[data-view="help"]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("visiting the pages keeps code, caret, language and settings", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, "price = 7\ntotal = price * 2");
    await page.locator("#codeInput").evaluate((el) => el.setSelectionRange(4, 4));
    await page.evaluate(() => window.__iseecode.preferences.set({ theme: "light", fontSize: 20 }));

    await openPolicy(page, "Privacy");
    await openPolicy(page, "About ISeeCode");
    await page.goBack();
    await page.goBack();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#codeInput")).toHaveValue("price = 7\ntotal = price * 2");
    expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe(4);
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("#codeInput")).toHaveCSS("font-size", "20px");

    // The same after a reload on a policy page.
    await openPolicy(page, "Terms of use");
    await page.reload();
    await page.locator('[data-view="terms"]').getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("price = 7\ntotal = price * 2");
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
  });

  // DESKTOP-FIREFOX-PARITY: the editor's view was saved after the workspace
  // was hidden, when a textarea reports scrollTop 0, so coming back lost the
  // reader's place (both engines; the caret was kept).
  test("Back and Forward between pages keep a long program's caret and scroll position", async ({ page }) => {
    await freshPage(page);
    const lines = Array.from({ length: 60 }, (_, i) => `int v${i} = ${i};`).join("\n");
    await page.locator("#codeInput").fill(lines);
    const caret = lines.indexOf("int v40");
    await setCaret(page, caret);
    // Scroll after the caret has settled: Firefox scrolls to a caret set
    // programmatically on a later frame, which would undo a scroll made at once.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.locator("#codeInput").evaluate((el) => {
      el.scrollTop = 300;
      el.dispatchEvent(new Event("scroll"));
    });
    expect(await page.locator("#codeInput").evaluate((el) => [el.selectionStart, el.scrollTop])).toEqual([caret, 300]);
    await openPolicy(page, "About ISeeCode");
    await expect(page.locator('[data-view="about"] h1')).toBeFocused();
    await page.goBack();
    await expect(page.locator(".workspace")).toBeVisible();
    const view = () => page.locator("#codeInput").evaluate((el) => ({ value: el.value, start: el.selectionStart, scrollTop: el.scrollTop }));
    await expect.poll(view).toEqual({ value: lines, start: caret, scrollTop: 300 });
    await page.goForward();
    await expect(page.locator('[data-view="about"] h1')).toBeVisible();
    await page.goBack();
    await expect.poll(view).toEqual({ value: lines, start: caret, scrollTop: 300 });
    // The scroll position holds over later frames too.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    expect((await view()).scrollTop).toBe(300);
  });

  test("keyboard: the More disclosure opens, its links are reachable, and Escape closes it", async ({ page }) => {
    await freshPage(page);
    const button = page.getByRole("button", { name: "More information" });
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(more(page)).toBeHidden();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await expect(more(page).getByRole("link", { name: "About ISeeCode" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
    await expect(more(page)).toBeHidden();
    await page.keyboard.press("Enter");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(more(page).getByRole("link", { name: "Privacy" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-view="privacy"] h1')).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator('[data-view="privacy"]').getByRole("button", { name: "Back to editor" })).toBeFocused();
  });

  for (const theme of ["dark", "light"]) {
    test(`pages are readable on a phone in the ${theme} theme`, async ({ page }) => {
      const errors = trackErrors(page);
      await page.setViewportSize({ width: 390, height: 844 });
      await freshPage(page, { "iseecode.prefs.v1": JSON.stringify({ theme }) });
      for (const [link, route] of PAGES) {
        await openPolicy(page, link);
        await expect(page.locator(`[data-view="${route}"]`)).toBeVisible();
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
        expect(scrollWidth, route).toBeLessThanOrEqual(clientWidth);
        const size = await page.locator(`[data-view="${route}"] .prose p`).first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
        expect(size).toBeGreaterThanOrEqual(15);
      }
      // The storage table stacks into labelled rows on a phone.
      await openPolicy(page, "Privacy");
      const label = await page.locator(".doc-table td").first().evaluate((el) => getComputedStyle(el, "::before").content);
      expect(label).toContain("Contents");
      expect(errors).toEqual([]);
    });
  }

  test("the policy drafts say they are drafts and do not claim an operator", async ({ page }) => {
    await freshPage(page);
    for (const route of ["privacy", "terms"]) {
      await page.goto(`/#/${route}`);
      await expect(page.locator(`[data-view="${route}"] .draft-note`)).toContainText("Draft for owner and legal review");
    }
    await expect(page.locator("body")).not.toContainText(/compliant|certified|GDPR-compliant/i);
  });
});

test.describe("privacy claims match the app", () => {
  test("no request leaves the site's origin on any view", async ({ page, baseURL }) => {
    const origins = new Set();
    page.on("request", (r) => origins.add(new URL(r.url()).origin));
    await freshPage(page);
    for (const view of ["Lessons", "Help", "Profile"]) await page.getByRole("button", { name: view, exact: true }).click();
    await page.locator(".utility-btn").click();
    for (const [link] of PAGES) await openPolicy(page, link);
    expect([...origins]).toEqual([new URL(baseURL).origin]);
  });

  test("typing, explaining, opening a file, saving and changing settings send nothing", async ({ page, baseURL }) => {
    await freshPage(page);
    await page.waitForLoadState("networkidle");
    // The browser may re-fetch the site's own icon when the view changes;
    // anything else, or anything carrying data, would contradict Privacy.
    const requests = [];
    page.on("request", (r) => requests.push({ url: r.url(), method: r.method(), body: r.postData() }));
    await typeCode(page, "int age = 45;");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-item")).toHaveCount(1);
    page.once("dialog", (d) => d.accept());
    await page.locator("#fileInput").setInputFiles({ name: "secret.py", mimeType: "text/plain", buffer: Buffer.from("x = 1") });
    await expect(page.locator("#codeInput")).toHaveValue("x = 1");
    await saveCode(page, "Mine");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await page.evaluate(() => window.__iseecode.preferences.set({ theme: "light", wrap: true }));
    const origin = new URL(baseURL).origin;
    for (const r of requests) {
      expect(r.method, r.url).toBe("GET");
      expect(r.body, r.url).toBeNull();
      expect(r.url.startsWith(`${origin}/assets/`) || r.url.startsWith(`${origin}/ui/`), r.url).toBe(true);
      expect(decodeURIComponent(r.url)).not.toMatch(/age|x = 1|Mine/);
    }
    expect(requests.filter((r) => !r.url.endsWith("/assets/logo.svg")), JSON.stringify(requests)).toEqual([]);
    // The file name is not stored anywhere.
    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    expect(stored).not.toContain("secret.py");
  });

  test("the app sets no cookies and stores only the keys the Privacy page lists", async ({ page, context }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await saveCode(page, "Mine");
    await page.getByRole("button", { name: "Profile", exact: true }).click();
    await page.evaluate(() => window.__iseecode.preferences.set({ wrap: true }));
    await page.waitForTimeout(500);
    expect(await context.cookies()).toEqual([]);
    const keys = await page.evaluate(() => Object.keys(localStorage).sort());
    expect(keys).toEqual(["iseecode.draft.v2", "iseecode.prefs.v1", "iseecode.saved.v2"]);
  });
});
