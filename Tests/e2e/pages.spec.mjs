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

// R1: the "More" disclosure is gone from the header. About, Privacy and
// Terms are linked in the Help sidebar (R3) and on Home (R5), which the logo
// opens; Settings no longer repeats them.
const policyLinks = (page) => page.locator('[data-view="home"] .home-links');
async function openPolicy(page, name) {
  if (await page.locator('[data-view="home"]').isHidden()) await page.locator(".brand").click();
  await policyLinks(page).getByRole("link", { name, exact: true }).click();
}

test.describe("about and policy pages", () => {
  test("Home links open each page with its URL, title and focused heading", async ({ page }) => {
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
      await expect(policyLinks(page).locator(`a[href="#/${route}"]`)).toHaveAttribute("aria-current", "page");
    }
    // The primary navigation is Workspace, Lessons, Languages and Help (R1;
    // Modes moved beside Settings on 3 November 2026).
    const labels = await page.locator('nav[aria-label="Main"] .nav-btn').allTextContents();
    expect(labels.map((l) => l.trim())).toEqual(["Workspace", "Lessons", "Languages", "Help"]);
    await expect(page.locator(".topbar-utilities #navModesBtn")).toHaveCount(1);
    // No site-wide footer repeats the links (Home has its own, R5.1), and
    // Settings no longer does (R5).
    await expect(page.locator("footer:not(.home-footer)")).toHaveCount(0);
    await expect(page.locator('[data-view="settings"] a[data-route-link]')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  // Owner's correction: About, Privacy and Terms are navigation links on
  // Home only. The workspace, Lessons, Help and Settings don't repeat them;
  // the pages and their URLs still work. (Profile's storage note keeps its
  // inline Privacy link: it explains what is stored, so it is context, not
  // navigation. The policy pages still link to each other in their text.)
  test("policy navigation is on Home only; the pages keep their URLs", async ({ page }) => {
    await freshPage(page);
    const policy = 'a[href="#/about"], a[href="#/privacy"], a[href="#/terms"]';
    for (const view of ["workspace", "lessons", "help", "settings"]) {
      await page.goto(`/#/${view}`);
      await expect(page.locator(`[data-view="${view}"]`)).toBeVisible();
      await expect(page.locator(`[data-view="${view}"]`).locator(policy), view).toHaveCount(0);
      await expect(page.locator("header").locator(policy)).toHaveCount(0);
    }
    await expect(page.locator('[data-view="home"] .home-links').locator(policy)).toHaveCount(3);
    for (const [, route] of PAGES) {
      await page.goto(`/#/${route}`);
      await expect(page.locator(`[data-view="${route}"]`)).toBeVisible();
    }
    // Home stays one click away through the logo.
    await page.locator(".brand").click();
    await expect(page.locator('[data-view="home"]')).toBeVisible();
  });

  test("direct URLs, reload, Back and Forward", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await page.goto("/#/privacy");
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await page.reload();
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await expect(page).toHaveTitle("Privacy · ISeeCode");

    // R5: the links are on Home, which is a page of its own in history.
    await openPolicy(page, "Terms of use");
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await expect(page).toHaveURL(/#\/help$/);
    await page.goBack();
    await expect(page.locator('[data-view="terms"]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('[data-view="home"]')).toBeVisible();
    await page.goBack();
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await page.goForward();
    await page.goForward();
    await expect(page.locator('[data-view="terms"]')).toBeVisible();

    await page.locator('[data-view="terms"]').getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/#\/workspace$/);
    await expect(page).toHaveTitle("Workspace · ISeeCode");
    await page.goBack();
    await expect(page.locator('[data-view="terms"]')).toBeVisible();

    // Unknown routes fall back to Home, at the root URL, without errors (R5;
    // before R5 they opened the editor).
    await page.goto("/#/nowhere");
    await expect(page.locator('[data-view="home"]')).toBeVisible();
    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle("ISeeCode");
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
    // Back through About, Home, Privacy and Home to the editor.
    for (let i = 0; i < 4; i += 1) await page.goBack();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#codeInput")).toHaveValue("price = 7\ntotal = price * 2");
    expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe(4);
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("#codeInput")).toHaveCSS("font-size", "20px");

    // The same after a reload on a policy page.
    await openPolicy(page, "Terms of use");
    await page.reload();
    await page.locator('[data-view="terms"]').getByRole("button", { name: "Back to editor" }).click();
    await expect(page.locator("#codeInput")).toHaveValue("price = 7\ntotal = price * 2");
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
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
    // About is reached through Home (R5), so Back passes Home first.
    await openPolicy(page, "About ISeeCode");
    await expect(page.locator('[data-view="about"] h1')).toBeFocused();
    await page.goBack();
    await page.goBack();
    await expect(page.locator(".workspace")).toBeVisible();
    const view = () => page.locator("#codeInput").evaluate((el) => ({ value: el.value, start: el.selectionStart, scrollTop: el.scrollTop }));
    await expect.poll(view).toEqual({ value: lines, start: caret, scrollTop: 300 });
    await page.goForward();
    await page.goForward();
    await expect(page.locator('[data-view="about"] h1')).toBeVisible();
    await page.goBack();
    await page.goBack();
    await expect.poll(view).toEqual({ value: lines, start: caret, scrollTop: 300 });
    // The scroll position holds over later frames too.
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    expect((await view()).scrollTop).toBe(300);
  });

  test("keyboard: the policy links on Home are reachable and open their page", async ({ page }) => {
    await freshPage(page);
    await page.locator(".brand").click();
    await policyLinks(page).getByRole("link", { name: "About ISeeCode" }).focus();
    await page.keyboard.press("Tab");
    await expect(policyLinks(page).getByRole("link", { name: "Privacy" })).toBeFocused();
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
    await page.locator('.icon-btn[data-nav-view="settings"]').click();
    await page.locator(".brand").click();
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
    // R4: the file opens in a document named after it; that name is the
    // only place the file name is stored (Privacy says so).
    await expect.poll(() => page.evaluate(() => localStorage.getItem("iseecode.documents.v1") || "")).toContain("secret.py");
    const withoutNames = await page.evaluate(() => {
      const stored = JSON.parse(localStorage.getItem("iseecode.documents.v1"));
      return JSON.stringify({ ...localStorage, "iseecode.documents.v1": JSON.stringify(stored.documents.map(({ name, ...rest }) => rest)) });
    });
    expect(withoutNames).not.toContain("secret.py");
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
    // Saving gave the document the name "Mine", so the file name is gone.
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
    // (The tour key is the answered offer the shared helper starts with.)
    expect(keys).toEqual(["iseecode.documents.v1", "iseecode.prefs.v1", "iseecode.saved.v2", "iseecode.tour.v1"]);
  });
});
