// R5: Home at the root URL, the workspace at #/workspace, and what Home
// shows (only what is true: Continue coding appears only when there is
// work to go back to). R5.2: brief copy. R5.4: Home shares the saved theme.
// HOME-COMPANION: the redesigned Home (own palette, language slider, lesson
// example, footer). HOME-SCROLL-JOURNEY: the footage played by scrolling,
// the mode choices at the eye and the new copy; the journey itself is in
// home-journey.spec.mjs. HOME-JOURNEY: one hero action, mode circles with
// the pupil, three steps with examples, lessons and languages at the brain
// (no Languages section).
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
    // From the heading, Tab reaches the one action, then the section dots.
    await page.keyboard.press("Tab");
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(home(page).locator('[data-journey-go="hero"]')).toBeFocused();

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
  // Choosing a language opens the workspace with it, replacing nothing.
  // (On the still page, where every language is a plain button; at the
  // brain they are the same buttons, home-journey.spec.mjs.)
  const STILL = { "iseecode.prefs.v1": JSON.stringify({ motion: "reduce" }) };

  test("a language chosen on Home: an empty document takes it; the workspace opens", async ({ page }) => {
    const errors = trackErrors(page);
    await openRoot(page, STILL);
    await home(page).getByRole("button", { name: /^JavaScript/ }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/#\/workspace$/);
    await expect(page.locator("#currentLanguage")).toHaveText("JavaScript");
    await expect(page.locator(".doc-tab")).toHaveCount(1);
    await expect(page.locator("#codeInput")).toBeFocused();
    expect(errors).toEqual([]);
  });

  test("a language chosen on Home: code in another language is kept and a new document opens", async ({ page }) => {
    const stored = { activeId: "a", documents: [doc("a", "Mine", "cpp", "int a = 1;")] };
    await openRoot(page, { ...STILL, [DOCUMENTS]: JSON.stringify(stored) });
    await home(page).getByRole("button", { name: /^Python/ }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator("#currentLanguage")).toHaveText("Python");
    await expect(page.locator(".doc-tab")).toHaveCount(2);
    await expect(page.locator("#codeInput")).toHaveValue("");
    await expect.poll(async () => (await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), DOCUMENTS)).documents.map((d) => [d.name, d.languageId, d.source])[0]).toEqual(["Mine", "cpp", "int a = 1;"]);
    // The same language as the active document just opens the workspace.
    await page.locator(".brand").click();
    await home(page).getByRole("button", { name: /^Python/ }).click();
    await expect(page.locator(".doc-tab")).toHaveCount(2);
  });

  test("a language chosen on Home at the document limit changes nothing and says why", async ({ page }) => {
    const documents = Array.from({ length: 10 }, (_, i) => doc(`d${i}`, `Doc ${i}`, "cpp", `int a${i} = ${i};`));
    await openRoot(page, { ...STILL, [DOCUMENTS]: JSON.stringify({ activeId: "d0", documents }) });
    await home(page).getByRole("button", { name: /^C#/ }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator(".doc-tab")).toHaveCount(10);
    await expect(page.locator("#editorStatus")).toContainText("Up to 10 documents can be open at once.");
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    await expect(page.locator("#codeInput")).toHaveValue("int a0 = 0;");
    const now = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), DOCUMENTS);
    expect(now.documents.map((d) => [d.languageId, d.source])).toEqual(documents.map((d) => [d.languageId, d.source]));
  });

  // HOME-SCROLL-JOURNEY: the hero is text over the footage's stage, which
  // is decoration (hidden from assistive technology); nothing shifts while
  // the footage loads; Home loads no runtime and none of the companion.
  test("the hero: words and actions over the footage's stage, no layout shift, no runtime", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await page.addInitScript(() => {
      window.__shifts = [];
      new PerformanceObserver((list) => window.__shifts.push(...list.getEntries().filter((e) => !e.hadRecentInput).map((e) => e.value))).observe({ type: "layout-shift", buffered: true });
    });
    await openRoot(page);
    await expect(home(page).locator(".home-lead")).toHaveText("See what each line means, then try it yourself.");
    // One action, its label centred, the button centred under the text.
    await expect(home(page).locator("#intro a, #intro button")).toHaveText(["Start coding"]);
    const cta = home(page).getByRole("link", { name: "Start coding" });
    await expect(cta).toBeInViewport();
    expect(await cta.evaluate((el) => getComputedStyle(el).justifyContent)).toBe("center");
    const button = await cta.boundingBox();
    const text = await home(page).locator(".hero-text").boundingBox();
    expect(Math.abs(button.x + button.width / 2 - (text.x + text.width / 2))).toBeLessThan(2);
    expect(button.height).toBeGreaterThanOrEqual(44);
    // The large heading: no overflow, inside its column.
    const h1 = home(page).locator("#homeTitle");
    expect(await h1.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThan(48);
    expect(await h1.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    const title = await h1.boundingBox();
    expect(title.x + title.width).toBeLessThanOrEqual(text.x + text.width + 1);
    await expect(page.locator(".journey-canvas")).toHaveAttribute("aria-hidden", "true");
    await expect(page.locator(".journey-canvas")).toBeVisible();
    await expect(page.locator("[data-journey]")).toHaveAttribute("data-held", "hero", { timeout: 5000 });
    await page.waitForTimeout(300);
    expect((await page.evaluate(() => window.__shifts)).reduce((a, b) => a + b, 0)).toBeLessThan(0.01);
    expect(requests.filter((u) => u.includes("/ui/vendor/") || /companion/.test(u))).toEqual([]);
    await expect(page.locator("#homeDemo, #homeCharacter, #homeContinue, [data-companion], .home-processing")).toHaveCount(0);
    await expect(home(page)).not.toContainText(/continue coding/i);
  });

  test("modes, steps, lessons, languages and footer are stated as they are", async ({ page }) => {
    await openRoot(page);
    // Showing Home doesn't change the workspace language (C++ by default),
    // and its control isn't shown here.
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    await expect(page.locator("#languagesBtn")).toBeHidden();
    // The section order: the journey's stops, then the footer (no
    // Languages section).
    await expect(home(page).locator("h2:not(.home-footer h2)")).toHaveText(["Choose how you learn", "How it works", "Start with one idea."]);
    await expect(home(page).locator("#languages, .home-languages")).toHaveCount(0);
    await expect(home(page).locator("#modes .home-intro")).toHaveText("Everyone learns a little differently. Whether you’re just starting out or ready for a challenge, pick a mode that suits you and let’s get coding.");
    await expect(home(page).locator("#how .how-text .home-intro")).toHaveText("Start with a little code and see what it does. We’ll walk you through each step so you can understand how it all works.");
    // How it works: three steps, each a title, two sentences, the same
    // selectable example, a closing sentence; no screenshots.
    await expect(home(page).locator(".home-step h3")).toHaveText(["1Write a little code", "2Understand each part", "3Run and try a change"]);
    await expect(home(page).locator(".home-step > p:not(.step-close)")).toHaveText([
      "Start with a small example you can read from top to bottom. Give a value a name, then write an instruction that displays it.",
      "Read the explanation to see what each part means. Connect the name, the value and the instruction before trying a change.",
      "Run supported code in the workspace and inspect its output. Change one value, run it again and compare the result.",
    ]);
    for (const code of await home(page).locator(".home-step .step-code").all()) expect(await code.textContent()).toBe("age = 5\nprint(age)");
    await expect(home(page).locator(".step-close")).toHaveText([
      "Here, age refers to 5, and print(age) asks Python to display that value.",
      "You can now explain what the program is asking Python to do.",
      "Change 5 to 6, and this example will display 6 when run again.",
    ]);
    await expect(home(page).locator("#how img:not(.scene-still)")).toHaveCount(0);
    // = is assignment, never a comparison.
    await expect(home(page).locator(".step-parts dd")).toHaveText(["Name", "Assignment", "Number (a literal)", "Displays the value age refers to"]);
    // The output is labelled as an example, not a run.
    await expect(home(page).locator(".step-output")).toContainText("An example; nothing has run.");
    await expect(home(page).locator(".step-output pre")).toHaveText("5");
    // Nothing suggests runtime values are traced as they change.
    await expect(home(page)).not.toContainText(/trace|step through|watch (the )?variables|debugger/i);
    // Lessons: the introduction; the real lessons and the four languages.
    await expect(home(page).locator("#lessons .home-intro")).toHaveText("Learn the basics through short lessons and labelled examples. Try each idea in the workspace.");
    await expect(home(page).locator(".brain-lang")).toHaveText(["PythonExplain + Run", "JavaScriptExplain + Run", "C#Explain + Run", "C++Explain only"]);
    await expect(home(page).locator(".brain-lang svg")).toHaveCount(4);
    // No currency, pricing, launch dates, claims, accounts, forms or
    // sign-ups (ordinary words are fine).
    await expect(home(page)).not.toContainText(/£|\$|€|pricing|per month|coming soon|launch|100%|completely safe|log in|sign in|sync|backup|newsletter|subscribe|waitlist/i);
    await expect(home(page).locator("form, input, textarea")).toHaveCount(0);
    // The footer: the logo, Product, Information and Contact, copyright.
    const footer = home(page).locator(".home-footer");
    await expect(footer.locator(".home-footer-logo")).toHaveAccessibleName("ISeeCode home");
    await expect(footer.locator("h2")).toHaveText(["Product", "Information", "Contact"]);
    await expect(footer.locator("nav:not(.home-contact) a")).toHaveText(["Workspace", "Lessons", "Modes", "Help", "Settings", "About ISeeCode", "Privacy", "Terms of use"]);
    await expect(footer.locator(".home-copyright")).toHaveText("© 2026 ISeeCode");
    // Browse lessons at the journey's Lessons stop.
    await page.locator('[data-journey-go="lessons"]').click();
    await home(page).locator(".home-lesson-more").getByRole("link", { name: "Browse lessons" }).click();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
  });

  // HOME-COMPANION: Home has its own palette in each theme (home.css),
  // applied only while Home is shown; the workspace keeps the shared one.
  // Both follow the saved theme from the first frame. HOME-SCROLL-JOURNEY:
  // the light page is the footage's own warm off-white.
  const HOME = { dark: "rgb(29, 31, 34)", light: "rgb(231, 225, 215)" };
  const PAGE = { dark: "rgb(25, 29, 33)", light: "rgb(244, 243, 239)" };
  for (const theme of ["dark", "light"]) {
    test(`Home and the workspace follow the saved ${theme} theme, each in its own palette`, async ({ page }) => {
      await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ theme, motion: "reduce" }) });
      const colours = () => page.evaluate(() => ({ body: getComputedStyle(document.body).backgroundColor, html: getComputedStyle(document.documentElement).backgroundColor, theme: document.documentElement.dataset.theme }));
      expect((await colours()).body).toBe(HOME[theme]);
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
      // The workspace's own colours are untouched by Home's.
      expect(await page.locator("#runBtn").evaluate((el) => getComputedStyle(el).backgroundColor)).toBe(theme === "dark" ? "rgb(166, 199, 160)" : "rgb(55, 102, 75)");
      await page.goBack();
      expect((await colours()).body).toBe(HOME[theme]);
      // No colour filters on the page or the picture.
      expect(await page.evaluate(() => [document.documentElement, document.body, document.querySelector('[data-view="home"]')].map((el) => getComputedStyle(el).filter))).toEqual(["none", "none", "none"]);
    });
  }

  test("System follows the device on Home and in the workspace, and changes with it", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ theme: "system" }) });
    const body = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    expect(await body()).toBe(HOME.light);
    await page.emulateMedia({ colorScheme: "dark" });
    await expect.poll(body).toBe(HOME.dark);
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
      expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(path === "/" ? HOME[theme] : PAGE[theme]);
      if (path === "/") {
        await expect(page.locator(".workspace")).toBeHidden();
        await expect(page.locator("#languagesBtn")).toBeHidden();
      }
    });
  }

  test("Home loads no runtime and no font from elsewhere; no serif file is downloaded", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(new URL(r.url())));
    await openRoot(page);
    await page.mouse.wheel(0, 6000);
    await page.waitForTimeout(1500);
    // HOME-COMPANION: nothing from ui/vendor (no execution engine, no
    // three.js: the companion is a picture until a model is delivered).
    expect(requests.filter((u) => u.pathname.includes("/ui/vendor/")).map(String)).toEqual([]);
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

// Modes and contact: Kid and Pro are described honestly (they aren't built;
// their action opens the current workspace, named so); the owner's
// contact destinations are labelled links with no embedded widgets.
test.describe("modes and contact", () => {
  // HOME-JOURNEY: the circles orbit the eye in the journey
  // (home-journey.spec.mjs); here, on the still page, what they say.
  test("the modes: Normal opens the workspace; Kid and Pro say they aren't built and name the current workspace", async ({ page }) => {
    await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ motion: "reduce" }) });
    const section = home(page).getByRole("region", { name: "Choose how you learn" });
    const circles = section.locator(".mode-circle");
    await expect(circles).toHaveText(["Normal", "Kid", "Pro"]);
    // In a row, nothing chosen at first.
    const boxes = await circles.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(Math.abs(boxes[1].y - boxes[0].y)).toBeLessThan(1);
    await expect(section.locator("#modePupil")).toBeHidden();
    const pupil = section.locator("#modePupil");
    await circles.nth(1).click();
    await expect(circles.nth(1)).toHaveAttribute("aria-expanded", "true");
    await expect(pupil.locator("h3")).toHaveText("Kid");
    await expect(pupil).toContainText("Kid mode isn't built yet");
    await expect(pupil.getByRole("link")).toHaveText("Open current workspace");
    await circles.nth(2).click();
    await expect(pupil.locator("h3")).toHaveText("Pro");
    await expect(pupil).toContainText("Pro mode isn't built yet");
    await expect(section).not.toContainText(/voice|In development|Concept|£|\$|€|buy|purchase|20\d\d|launch|waitlist|sign up|subscribe/i);
    await expect(page).toHaveURL(/\/$/);
    await circles.nth(0).click();
    await expect(pupil).toContainText("Python, JavaScript and C#");
    await pupil.getByRole("link", { name: "Open workspace" }).click();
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
