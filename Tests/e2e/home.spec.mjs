// R5: Home at the root URL, the workspace at #/workspace, and what Home
// shows (only what is true: the example is the app's own explanation, and
// Continue coding appears only when there is work to go back to). R5.2:
// Home's own palette and type, and brief copy.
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

  // Each part shows the name the walkthrough gives it; both come from the
  // same analysis. The source stays one piece of text.
  test("the example is the workspace's own explanation of the same line", async ({ page }) => {
    await openRoot(page);
    const demo = page.locator("#homeDemo");
    await expect(demo.locator("figcaption")).toHaveText("Python example");
    await expect(demo.locator("pre")).toHaveText("age = 45");
    const meaning = await demo.locator(".home-demo-meaning").textContent();
    const parts = await demo.locator(".home-demo-part").evaluateAll((items) => items.map((el) => [el.querySelector("dt").textContent, el.querySelector("dd").textContent]));
    await expect(demo.locator(".home-demo-note")).toHaveText("Literal: a value written directly in code.");
    // Static: nothing in the example animates.
    expect(await demo.evaluate((el) => [el, ...el.querySelectorAll("*")].every((n) => getComputedStyle(n).animationName === "none"))).toBe(true);
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await selectLanguage(page, "Python");
    await typeCode(page, "age = 45");
    await expect(page.locator("#liveMeaning")).toHaveText(meaning);
    const live = await page.locator("#liveView .component").evaluateAll((items) => items.map((b) => [b.querySelector("code").textContent, b.querySelector(".component-label").textContent]));
    expect(parts).toEqual(live);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    const table = await page.locator("#detailView .components-table tbody tr").evaluateAll((rows) => rows.map((r) => [r.cells[0].textContent, r.cells[1].textContent]));
    expect(parts).toEqual(table);
    expect(parts.length).toBeGreaterThan(1);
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
    // document names, so it isn't counted).
    const counts = await home(page).locator("p:not(#homeContinue p)").evaluateAll((ps) => ps.map((p) => [p.textContent.trim().replace(/\s+/g, " "), p.textContent.trim().split(/\s+/).length]));
    for (const [text, words] of counts) expect(words, text).toBeLessThanOrEqual(15);
    // The footer: Learn, Information and Contact.
    const footer = home(page).locator(".home-footer");
    await expect(footer.locator("h2")).toHaveText(["Learn", "Information", "Contact"]);
    await expect(footer.locator("nav:not(.home-contact) a")).toHaveText(["Workspace", "Lessons", "Help", "About ISeeCode", "Privacy", "Terms of use"]);
    // The privacy note links to Privacy.
    await home(page).locator(".home-local").getByRole("link", { name: "Code and input are processed locally." }).click();
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await page.goBack();
    // Language support opens its Help topic.
    await home(page).getByRole("button", { name: "Language support", exact: true }).click();
    await expect(page.locator('[data-view="help"] .help-topic:not([hidden]) h2').first()).toHaveText("Language support");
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

  // R5.2: Home has its own light palette whatever the theme; the saved theme
  // is untouched and applies the moment the workspace opens.
  for (const theme of ["dark", "light"]) {
    test(`Home's palette is its own; the saved ${theme} theme is kept for the workspace`, async ({ page }) => {
      const prefs = JSON.stringify({ theme, motion: "reduce" });
      await openRoot(page, { "iseecode.prefs.v1": prefs });
      const colours = () => page.evaluate(() => ({ body: getComputedStyle(document.body).backgroundColor, theme: document.documentElement.dataset.theme }));
      expect(await colours()).toEqual({ body: "rgb(249, 248, 246)", theme });
      await expect(page.locator(".brand-logo--light")).toBeVisible();
      await expect(page.locator(".brand-logo--dark")).toBeHidden();
      // Headings in the serif, text in the sans-serif, both self-hosted.
      expect(await home(page).locator("h1").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"Source Serif 4 Variable"/);
      expect(await home(page).locator(".home-lead").evaluate((el) => getComputedStyle(el).fontFamily)).toMatch(/^"Inter Variable"/);
      // Synchronously after the click, the workspace has its theme's colours.
      const after = await page.evaluate(() => {
        document.querySelector('[data-view="home"] .home-cta').click();
        return getComputedStyle(document.body).backgroundColor;
      });
      expect(after).toBe(theme === "dark" ? "rgb(10, 17, 32)" : "rgb(238, 242, 248)");
      await expect(page.locator("#languagesBtn")).toBeVisible();
      await expect(page.locator(theme === "dark" ? ".brand-logo--dark" : ".brand-logo--light")).toBeVisible();
      expect(await colours()).toEqual({ body: after, theme });
      expect(JSON.parse(await page.evaluate(() => localStorage.getItem("iseecode.prefs.v1"))).theme).toBe(theme);
      await page.goBack();
      expect((await colours()).body).toBe("rgb(249, 248, 246)");
    });
  }

  test("the first frame at the root URL is Home's, before the app's script runs", async ({ page }) => {
    await page.route("**/ui/js/app.js", (route) => route.abort());
    await page.addInitScript(() => localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: "dark" })));
    await page.goto("/");
    await expect(page.locator(".workspace")).toBeHidden();
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe("rgb(249, 248, 246)");
    await expect(page.locator("#languagesBtn")).toBeHidden();
  });

  test("Home loads no runtime, and the serif comes from this site", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url())));
    await openRoot(page);
    await page.waitForTimeout(1500);
    expect(requests.filter((u) => u.pathname.includes("/ui/vendor/")).map(String)).toEqual([]);
    expect(requests.filter((u) => u.origin !== new URL(page.url()).origin).map(String)).toEqual([]);
    expect(requests.some((u) => u.pathname.endsWith("/assets/fonts/source-serif-4-latin-wght-normal.woff2"))).toBe(true);
  });

  // Before the serif arrives the headline is set in a resized local serif:
  // the hero keeps its shape.
  test("the hero keeps its layout while the serif is loading", async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 768 });
    const measure = async () => {
      await expect(home(page)).toBeVisible();
      return page.evaluate(async () => {
        await document.fonts.ready;
        const h1 = document.querySelector("#homeTitle").getBoundingClientRect();
        return { height: Math.round(h1.height), cta: Math.round(document.querySelector(".home-cta").getBoundingClientRect().top) };
      });
    };
    await page.goto("/");
    const loaded = await measure();
    await page.route("**/source-serif-4-*.woff2", (route) => route.abort());
    await page.reload();
    const fallback = await measure();
    expect(Math.abs(fallback.height - loaded.height)).toBeLessThanOrEqual(8);
    expect(Math.abs(fallback.cta - loaded.cta)).toBeLessThanOrEqual(8);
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
