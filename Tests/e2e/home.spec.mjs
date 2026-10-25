// R5: Home at the root URL, the workspace at #/workspace, and what Home
// shows (only what is true: Continue coding appears only when there is
// work to go back to). R5.2: brief copy. R5.4: Home shares the saved theme.
// HOME-CHARACTER: the code character in place of R5.6's illustration
// (its interactions are in home-character.spec.mjs).
import { test, expect } from "@playwright/test";
import { freshPage, typeCode, selectLanguage, setCaret, saveCode, fillProgramInput } from "./helpers.mjs";

const DOCUMENTS = "iseecode.documents.v1";
const home = (page) => page.locator('[data-view="home"]');

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

// Opens the root URL with this storage (once per test, not on reloads).
async function openRoot(page, storage = {}, path = "/") {
  await page.addInitScript((entries) => {
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    sessionStorage.setItem("__seeded", "1");
  }, storage);
  await page.goto(path);
  await expect(home(page)).toBeVisible();
}

const doc = (id, name, languageId, source) => ({ id, name, languageId, source, caret: { start: 0, end: 0 } });

test.describe("Home and routing", () => {
  test("the root URL opens Home; Start coding, Back and Forward", async ({ page }) => {
    const errors = trackErrors(page);
    await openRoot(page);
    await expect(page).toHaveTitle("ISeeCode");
    await expect(page.locator(".workspace")).toBeHidden();
    await expect(home(page).getByRole("heading", { level: 1 })).toHaveText("Make sense of the code you write.");
    // Opening the page doesn't move focus: Tab starts at the skip link,
    // which leads to the heading here without changing the URL.
    await expect(home(page).locator("h1")).not.toBeFocused();
    await page.keyboard.press("Tab");
    await expect(page.locator(".skip-link")).toBeFocused();
    await expect(page.locator(".skip-link")).toHaveText("Skip to main content");
    await page.keyboard.press("Enter");
    await expect(home(page).locator("h1")).toBeFocused();
    await expect(page).toHaveURL(/^[^#]*\/$/);
    await expect(page.locator(".brand")).toHaveAttribute("aria-current", "page");
    // From the heading, Tab reaches the actions, then the privacy note's link.
    await page.keyboard.press("Tab");
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(home(page).getByRole("link", { name: "Browse lessons" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(home(page).locator(".home-local a")).toBeFocused();

    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/\/#\/workspace$/);
    await expect(page).toHaveTitle("Workspace · ISeeCode");
    await expect(page.locator(".skip-link")).toHaveText("Skip to the code editor");
    // Nothing was inserted: a first visit's workspace is empty.
    await expect(page.locator("#codeInput")).toHaveValue("");
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await page.goForward();
    await expect(page.locator(".workspace")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("each view's URL opens directly and survives a reload; #/ is another name for #/workspace", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    for (const route of ["workspace", "lessons", "help", "profile", "settings", "about", "privacy", "terms"]) {
      await page.goto(`/#/${route}`);
      await expect(page.locator(`[data-view="${route}"]`)).toBeVisible();
      await expect(home(page)).toBeHidden();
      await page.reload();
      await expect(page.locator(`[data-view="${route}"]`)).toBeVisible();
    }
    // Before R5, "#/" opened the editor; it still does, under its new URL.
    await page.goto("/#/");
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/\/#\/workspace$/);
    // A plain anchor isn't a route: in the page it changes nothing (the
    // skip-link case); loading an address with one opens Home.
    await page.goto("/#codeInput");
    await expect(page.locator(".workspace")).toBeVisible();
    await page.reload();
    await expect(home(page)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("under the /ISeeCode-VI/ subpath, Home, the workspace and the logo keep the subpath", async ({ page }) => {
    await openRoot(page, {}, "/ISeeCode-VI/");
    await expect(page).toHaveURL(/\/ISeeCode-VI\/$/);
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page).toHaveURL(/\/ISeeCode-VI\/#\/workspace$/);
    await typeCode(page, "int a = 1;");
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("int a = 1;");
    await page.locator(".brand").click();
    await expect(page).toHaveURL(/\/ISeeCode-VI\/$/);
    await expect(home(page)).toBeVisible();
  });

  test("going Home and back keeps documents, tabs, caret, scroll and program input", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await typeCode(page, 'name = input("Name? ")\nprint(name)');
    await fillProgramInput(page, "Ada");
    await page.locator("#newDocBtn").click();
    await typeCode(page, "x = 1\ny = 2");
    await setCaret(page, 3);
    await page.locator(".brand").click();
    await expect(home(page)).toBeVisible();
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await expect(page.locator(".doc-tab")).toHaveCount(2);
    await expect(page.locator(".doc-tab[aria-current]")).toContainText("Untitled 2");
    await expect(page.locator("#codeInput")).toHaveValue("x = 1\ny = 2");
    expect(await page.locator("#codeInput").evaluate((el) => el.selectionStart)).toBe(3);
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue('name = input("Name? ")\nprint(name)');
    await expect(page.locator("#programInput")).toHaveValue("Ada");
    // Program input is memory-only: a reload clears it; the code stays.
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue('name = input("Name? ")\nprint(name)');
    await expect(page.locator("#programInput")).toHaveValue("");
  });
});

test.describe("what Home shows", () => {
  test("Continue coding is absent on a first visit", async ({ page }) => {
    await openRoot(page);
    await expect(page.locator("#homeContinue")).toBeHidden();
    await expect(home(page).getByText("Continue coding")).toHaveCount(0);
  });

  test("Continue coding lists documents with code and opens the one chosen, changing nothing", async ({ page }) => {
    const errors = trackErrors(page);
    const stored = { activeId: "a", documents: [doc("a", "First", "cpp", "int a = 1;"), doc("b", "Empty one", "python", ""), doc("c", "Greeting", "python", 'print("hi")')] };
    await openRoot(page, { [DOCUMENTS]: JSON.stringify(stored) });
    const box = page.locator("#homeContinue");
    await expect(box).toBeVisible();
    await expect(box.getByRole("heading", { name: "Continue coding" })).toBeVisible();
    // R5.1: near the main action, inside the first screen at 1280×720.
    await page.setViewportSize({ width: 1280, height: 720 });
    expect((await box.boundingBox()).y + (await box.boundingBox()).height).toBeLessThanOrEqual(720);
    // R5.2: at 1366×768 the main action is in view too.
    await page.setViewportSize({ width: 1366, height: 768 });
    const cta = await home(page).getByRole("link", { name: "Start coding" }).boundingBox();
    expect(cta.y + cta.height).toBeLessThanOrEqual(768);
    // Only documents with code; the empty one is not "work to go back to".
    await expect(box.locator("li")).toHaveText(["FirstC++", "GreetingPython"]);
    await expect(box).not.toContainText("Saved work");
    await box.getByRole("link", { name: /Greeting/ }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/\/#\/workspace$/);
    await expect(page.locator(".doc-tab[aria-current]")).toContainText("Greeting");
    await expect(page.locator("#codeInput")).toHaveValue('print("hi")');
    await expect(page.locator("#codeInput")).toBeFocused();
    const now = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), DOCUMENTS);
    expect(now.activeId).toBe("c");
    expect(now.documents.map((d) => [d.id, d.name, d.source])).toEqual(stored.documents.map((d) => [d.id, d.name, d.source]));
    expect(errors).toEqual([]);
  });

  test("saved work alone is mentioned, with a link to Profile", async ({ page }) => {
    await freshPage(page);
    await typeCode(page, "int a = 1;");
    await saveCode(page, "Mine");
    await page.locator("#fileBtn").click();
    page.once("dialog", (d) => d.accept());
    await page.locator("#clearBtn").click();
    await expect(page.locator("#codeInput")).toHaveValue("");
    await page.locator(".brand").click();
    const box = page.locator("#homeContinue");
    await expect(box).toContainText("Saved work: 1 item in Profile.");
    await expect(box.locator("ul")).toHaveCount(0);
    await box.getByRole("link", { name: "Profile" }).click();
    await expect(page.locator('[data-view="profile"]')).toBeVisible();
    await expect(page).toHaveURL(/#\/profile$/);
  });

  // HOME-CHARACTER: the character's box keeps its size before anything
  // loads (a still picture of the character, decorative, eager), so nothing
  // moves when the 3D character replaces it; no card, border or shadow.
  test("the hero character: reserved box, decorative still picture, no layout shift, no runtime", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await page.addInitScript(() => {
      window.__shifts = [];
      new PerformanceObserver((list) => window.__shifts.push(...list.getEntries().map((e) => e.value))).observe({ type: "layout-shift", buffered: true });
    });
    await openRoot(page);
    const box = home(page).locator("#homeCharacter");
    const still = box.locator("img.home-character-fallback");
    await expect(still).toHaveAttribute("alt", "");
    await expect(still).toHaveAttribute("width", "1200");
    await expect(still).toHaveAttribute("height", "600");
    expect(await still.getAttribute("loading")).not.toBe("lazy");
    await expect.poll(() => still.evaluate((img) => img.complete && img.naturalWidth)).toBe(1200);
    const before = await box.boundingBox();
    expect(Math.abs(before.width / before.height - 2)).toBeLessThan(0.01);
    await expect(box).toHaveAttribute("data-character", /^(live|fallback)$/);
    const after = await box.boundingBox();
    expect(after).toEqual(before);
    const look = await box.evaluate((el) => {
      const s = getComputedStyle(el);
      return { border: s.borderStyle, shadow: s.boxShadow, background: s.backgroundColor };
    });
    expect(look).toEqual({ border: "none", shadow: "none", background: "rgba(0, 0, 0, 0)" });
    // The character is beside the headline, on the first screen.
    expect(after.y + after.height).toBeLessThanOrEqual(page.viewportSize().height);
    // Nothing moved while the page loaded.
    expect(await page.evaluate(() => window.__shifts.reduce((a, b) => a + b, 0))).toBeLessThan(0.01);
    // The old example is gone, and Home loads no runtime (only three.js,
    // which draws the character).
    await expect(page.locator("#homeDemo")).toHaveCount(0);
    expect(requests.filter((u) => u.includes("/ui/vendor/") && !u.includes("/ui/vendor/three/"))).toEqual([]);
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeInViewport();
  });

  test("languages, lessons and saved work are stated as they are, briefly", async ({ page }) => {
    await openRoot(page);
    // Showing Home doesn't change the workspace language (C++ by default),
    // and its control isn't shown here.
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    await expect(page.locator("#languagesBtn")).toBeHidden();
    // Plain labels, not controls; the sentence matches what runs.
    const languages = home(page).locator("#homeLanguages li");
    await expect(languages).toHaveText(["Python", "JavaScript", "C#", "C++"]);
    await expect(home(page).locator("#homeLanguages").locator("a, button")).toHaveCount(0);
    await expect(home(page).locator("#homeLanguageNote")).toHaveText("Python, JavaScript and C# run locally. C++ explanations are available; execution is unavailable.");
    // No roadmap or capability table. (Kid and Pro Mode are back, as
    // modes in development: see "Choose your experience" below.)
    await expect(home(page).locator("table, details")).toHaveCount(0);
    await expect(home(page)).not.toContainText(/What's next|roadmap/i);
    // No launch buttons, prices, dates, claims, accounts, contact form or
    // newsletter sign-up.
    await expect(home(page)).not.toContainText(/£|\$|€|price|coming soon|launch|20\d\d|100%|completely safe|instant|log in|sign in|sync|backup|cloud|newsletter|subscribe/i);
    await expect(home(page).locator("form, input, textarea")).toHaveCount(0);
    await expect(home(page).getByText(/©|copyright/i)).toHaveCount(0);
    // Marketing paragraphs: 15 words at most (Continue coding lists
    // document names, so it isn't counted; the character's hint has three
    // wordings, one shown at a time, each counted on its own).
    const counts = await home(page).locator("p:not(#homeContinue p):not(.home-character-hint), .home-character-hint > span").evaluateAll((ps) => ps.map((p) => [p.textContent.trim().replace(/\s+/g, " "), p.textContent.trim().split(/\s+/).length]));
    for (const [text, words] of counts) expect(words, text).toBeLessThanOrEqual(15);
    // The footer: Learn, Information and Contact.
    const footer = home(page).locator(".home-footer");
    await expect(footer.locator("h2")).toHaveText(["Learn", "Information", "Contact"]);
    await expect(footer.locator("nav:not(.home-contact) a")).toHaveText(["Workspace", "Lessons", "Help", "About ISeeCode", "Privacy", "Terms of use"]);
    // The privacy note links to Privacy.
    await home(page).locator(".home-local").getByRole("link", { name: "Your code and input stay in your browser." }).click();
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await page.goBack();
    // Language support opens Help at its section.
    await home(page).getByRole("button", { name: "Language support", exact: true }).click();
    await expect(page.locator("#ht-languages")).toBeFocused();
    await expect(page.locator("#ht-languages")).toBeInViewport();
    await page.goBack();
    await expect(home(page)).toBeVisible();
    // Lessons and saved work.
    await home(page).getByRole("link", { name: "Explore lessons", exact: true }).click();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
    await page.goBack();
    await home(page).getByRole("link", { name: "View saved work", exact: true }).click();
    await expect(page.locator('[data-view="profile"]')).toBeVisible();
    await expect(page).toHaveURL(/#\/profile$/);
  });

  // R5.4 ("Sage & Forest"): Home follows the saved theme like every other
  // view (R5.2's own light palette is gone), so Home and the workspace
  // match, and the saved theme applies from the first frame.
  const PAGE = { dark: "rgb(25, 29, 33)", light: "rgb(244, 243, 239)" };
  for (const theme of ["dark", "light"]) {
    test(`Home and the workspace share the saved ${theme} theme`, async ({ page }) => {
      await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ theme, motion: "reduce" }) });
      const colours = () => page.evaluate(() => ({ body: getComputedStyle(document.body).backgroundColor, html: getComputedStyle(document.documentElement).backgroundColor, theme: document.documentElement.dataset.theme }));
      expect((await colours()).body).toBe(PAGE[theme]);
      expect((await colours()).theme).toBe(theme);
      await expect(page.locator(theme === "dark" ? ".brand-logo--dark" : ".brand-logo--light")).toBeVisible();
      // Headings in Times New Roman, prose too; controls in the sans-serif.
      expect(await home(page).locator("h1").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"Times New Roman"/);
      expect(await home(page).locator(".home-lead").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"Times New Roman"/);
      expect(await home(page).locator(".home-cta").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"Inter Variable"/);
      await home(page).locator(".home-cta").click();
      await expect(page.locator(".workspace")).toBeVisible();
      expect((await colours()).body).toBe(PAGE[theme]);
      expect(JSON.parse(await page.evaluate(() => localStorage.getItem("iseecode.prefs.v1"))).theme).toBe(theme);
      await page.goBack();
      expect((await colours()).body).toBe(PAGE[theme]);
    });
  }

  test("System follows the device on Home and in the workspace, and changes with it", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ theme: "system" }) });
    const body = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(await body()).toBe(PAGE.light);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(body).toBe(PAGE.dark);
    await home(page).locator(".home-cta").click();
    expect(await body()).toBe(PAGE.dark);
  });

  // The saved theme is applied before the stylesheet paints (boot.js), so
  // neither Home nor the workspace shows the other theme first.
  for (const [path, theme] of [["/", "light"], ["/", "dark"], ["/#/workspace", "light"]]) {
    test(`the first frame at ${path} already has the saved ${theme} theme, before the app's script runs`, async ({ page }) => {
      await page.route("**/ui/js/app.js", (route) => route.abort());
      await page.addInitScript((t) => localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: t })), theme);
      await page.goto(path);
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(PAGE[theme]);
      if (path === "/") {
        await expect(page.locator(".workspace")).toBeHidden();
        await expect(page.locator("#languagesBtn")).toBeHidden();
      }
    });
  }

  test("Home loads no runtime (only three.js for the character) and no font from elsewhere; no serif file is downloaded", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url())));
    await openRoot(page);
    await page.waitForTimeout(1500);
    // HOME-CHARACTER: only three.js (which draws the character), from this
    // site; no runtime.
    expect([...new Set(requests.filter((u) => u.pathname.includes("/ui/vendor/")).map((u) => u.pathname))].sort()).toEqual(["/ui/vendor/three/three.core.min.js", "/ui/vendor/three/three.module.min.js"]);
    expect(requests.filter((u) => u.origin !== new URL(page.url()).origin).map(String)).toEqual([]);
    expect(requests.filter((u) => /serif/i.test(u.pathname)).map(String)).toEqual([]);
  });

  for (const theme of ["dark", "light"]) {
    test(`no horizontal overflow at desktop and phone widths (${theme})`, async ({ page }) => {
      const stored = { activeId: "a", documents: [doc("a", "A very long document name that keeps going and going", "csharp", "int a = 1;")] };
      await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ theme }), [DOCUMENTS]: JSON.stringify(stored) });
      for (const width of [1280, 1920, 390, 320]) {
        await page.setViewportSize({ width, height: 844 });
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
        expect(scrollWidth, `${width}px`).toBeLessThanOrEqual(clientWidth);
      }
    });
  }
});

// Modes and contact (interaction and content corrections): Kid and Pro Mode
// are shown as in development, with an honest note and no empty pages; the
// owner's contact destinations are labelled links with no embedded widgets.
test.describe("modes and contact", () => {
  test("Choose your experience: Normal opens the workspace; Kid and Pro open a note and give focus back", async ({ page }) => {
    await openRoot(page);
    const section = home(page).getByRole("region", { name: "Choose your experience" });
    await expect(section.locator(".home-mode")).toHaveText(["Normal Available", "Kid Mode In development", "Pro Mode Concept in development"]);
    const dialog = page.getByRole("dialog");
    for (const [name, status, text] of [
      ["Kid Mode", "In development. Not available yet.", /young children learning with a parent/],
      ["Pro Mode", "Concept in development. Not available yet.", /features are still being defined/],
    ]) {
      const opener = section.getByRole("button", { name: new RegExp(`^${name}`) });
      await opener.click();
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAccessibleName(name);
      await expect(dialog.locator("#modeDialogStatus")).toHaveText(status);
      await expect(dialog.locator("#modeDialogText")).toHaveText(text);
      // Nothing about prices, dates, sign-ups or features that don't exist.
      await expect(dialog).not.toContainText(/£|\$|€|price|20\d\d|launch|waitlist|sign up|subscribe/i);
      await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
      // Close and Escape both return focus to the button; the URL is unchanged.
      if (name === "Kid Mode") await dialog.getByRole("button", { name: "Close" }).click();
      else await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener).toBeFocused();
      await expect(page).toHaveURL(/\/$/);
    }
    await section.getByRole("link", { name: /^Normal/ }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/#\/workspace$/);
  });

  test("Contact: each destination is a labelled link; nothing is embedded or loaded from those sites", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url())));
    await openRoot(page);
    const contact = home(page).getByRole("navigation", { name: "Contact" });
    const links = await contact.locator("a").evaluateAll((as) => as.map((a) => ({ name: a.textContent.replace(/\s+/g, " ").trim(), href: a.getAttribute("href"), target: a.target, rel: a.rel })));
    const external = (name, href) => ({ name: `${name} (opens in a new tab)`, href, target: "_blank", rel: "noopener noreferrer" });
    expect(links).toEqual([
      external("GitHub", "https://github.com/sarva-uttam"),
      external("LinkedIn", "https://www.linkedin.com/in/uttam-torry-490702361/"),
      external("Facebook", "https://www.facebook.com/profile.php?id=61593826331134"),
      external("Pinterest", "https://www.pinterest.com/sarva_uttam/"),
      // The owner asked for the WhatsApp symbol only: the number is in the
      // link, not written on the page.
      external("WhatsApp", "https://wa.me/23059219524"),
      { name: "Email", href: "mailto:uttamtorry@gmail.com", target: "", rel: "" },
    ]);
    await expect(home(page)).not.toContainText("59219524");
    // Each symbol is decoration beside its written name.
    await expect(contact.locator("svg:not([aria-hidden='true'])")).toHaveCount(0);
    await expect(page.locator("iframe, script[src^='http']")).toHaveCount(0);
    expect(requests.filter((u) => u.origin !== new URL(page.url()).origin).map(String)).toEqual([]);
  });
});
