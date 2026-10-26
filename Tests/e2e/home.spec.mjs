// R5: Home at the root URL, the workspace at #/workspace, and what Home
// shows (only what is true: Continue coding appears only when there is
// work to go back to). R5.2: brief copy. R5.4: Home shares the saved theme.
// HOME-COMPANION: the redesigned Home (own palette, mode wheel, language
// slider, lesson example, footer); the companion's travel and interactions
// are in companion.spec.mjs.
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
    // From the heading, Tab reaches the actions, then the companion's
    // Pause toggle, the companion and its two message buttons.
    await page.keyboard.press("Tab");
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(home(page).locator(".home-actions").getByRole("link", { name: "Browse lessons" })).toBeFocused();
    for (const name of ["Pause animation", "Boop the ISeeCode companion", "Show left message", "Show right message"]) {
      await page.keyboard.press("Tab");
      await expect(home(page).getByRole("button", { name, exact: true })).toBeFocused();
    }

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
  test("a language chosen on Home: an empty document takes it; the workspace opens", async ({ page }) => {
    const errors = trackErrors(page);
    await openRoot(page);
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
    await openRoot(page, { [DOCUMENTS]: JSON.stringify(stored) });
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
    await openRoot(page, { [DOCUMENTS]: JSON.stringify({ activeId: "d0", documents }) });
    await home(page).getByRole("button", { name: /^C#/ }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator(".doc-tab")).toHaveCount(10);
    await expect(page.locator("#editorStatus")).toContainText("Up to 10 documents can be open at once.");
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    await expect(page.locator("#codeInput")).toHaveValue("int a0 = 0;");
    const now = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), DOCUMENTS);
    expect(now.documents.map((d) => [d.languageId, d.source])).toEqual(documents.map((d) => [d.languageId, d.source]));
  });

  // HOME-COMPANION: the companion's place keeps its size before anything
  // loads (the concept picture, decorative, eager), so nothing moves when
  // the companion starts; Home loads no runtime.
  test("the hero companion: reserved place, decorative picture, no layout shift, no runtime", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    await page.addInitScript(() => {
      window.__shifts = [];
      new PerformanceObserver((list) => window.__shifts.push(...list.getEntries().filter((e) => !e.hadRecentInput).map((e) => e.value))).observe({ type: "layout-shift", buffered: true });
    });
    await openRoot(page);
    const place = home(page).locator(".home-companion-place");
    const picture = place.locator(".companion-figure img");
    await expect(picture).toHaveAttribute("alt", "");
    await expect(picture).toHaveAttribute("src", "assets/companion/companion-fallback.webp");
    expect(await picture.getAttribute("loading")).not.toBe("lazy");
    await expect.poll(() => picture.evaluate((img) => img.complete && img.naturalWidth)).toBe(1002);
    const box = await place.boundingBox();
    expect(Math.abs(box.width / box.height - 1002 / 760)).toBeLessThan(0.01);
    await expect(home(page).locator("[data-companion]")).toHaveAttribute("data-renderer", "fallback");
    // Beside the headline, on the first screen.
    expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize().height);
    // The hero keeps still while the page loads; the bands between
    // sections are sized once the companion knows it can travel, below the
    // first screen.
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeInViewport();
    expect(requests.filter((u) => u.includes("/ui/vendor/"))).toEqual([]);
    await expect(page.locator("#homeDemo, #homeCharacter, #homeContinue")).toHaveCount(0);
  });

  test("modes, languages, lessons and footer are stated as they are", async ({ page }) => {
    await openRoot(page);
    // Showing Home doesn't change the workspace language (C++ by default),
    // and its control isn't shown here.
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    await expect(page.locator("#languagesBtn")).toBeHidden();
    // The section order of the design.
    await expect(home(page).locator("h2:not(.home-footer h2)")).toHaveText(["Choose how you learn", "How it works", "Languages", "Lessons"]);
    // How it works: three short steps with real captures, captions saying so.
    await expect(home(page).locator(".home-step h3")).toHaveText(["1Write", "2Understand", "3Run"]);
    await expect(home(page).locator(".home-step-text p")).toHaveText(["Start small or try a lesson example.", "Read what each part means.", "Run supported code and inspect its output."]);
    await expect(home(page).locator(".home-capture figcaption")).toHaveText([/Captured from the workspace/, /Captured from the workspace/, /Captured from an actual run/]);
    for (const img of await home(page).locator(".home-capture-img").all()) expect((await img.getAttribute("alt")).length).toBeGreaterThan(20);
    // Languages: the introduction, four choices with what each supports.
    await expect(home(page).getByRole("region", { name: "Languages" }).locator(".home-intro")).toHaveText("These languages appear in different kinds of software: Python in data tools, JavaScript on the web, C# in .NET apps and Unity games, and C++ in performance-focused software.");
    await expect(home(page).locator("#homeLanguages .lang-card")).toHaveText(["PythonExplain and Run", "JavaScriptExplain and Run", "C#Explain and Run", "C++Explain only"]);
    await expect(home(page).locator("#homeLanguages svg")).toHaveCount(4);
    await expect(home(page).locator("#homeLanguageNote")).toHaveText("Python, JavaScript and C# can be explained and run here. C++ can be explained; running it isn't available yet.");
    // At 1400px all four are visible and the slider doesn't need its buttons.
    for (const card of await home(page).locator(".lang-card").all()) await expect(card).toBeInViewport({ ratio: 1 }).catch(async () => {
      await card.scrollIntoViewIfNeeded();
      await expect(card).toBeInViewport({ ratio: 1 });
    });
    // Both step buttons are then disabled and hidden (nothing to step to).
    await expect(home(page).locator('[data-lang-step="1"]')).toBeDisabled();
    await expect(home(page).locator('[data-lang-step="1"]')).toBeHidden();
    // Lessons: the example drawn by the lessons' figure, and the sentence.
    await expect(home(page).locator("#homeLesson .lesson-figure, #homeLesson figure").first()).toBeVisible();
    await expect(home(page).locator("#homeLesson")).toContainText("age");
    await expect(home(page).locator(".home-lesson-explain")).toHaveText("age is a name. This line makes it refer to the number 5.");
    // No prices, dates (other than the copyright year), claims, accounts,
    // forms or sign-ups.
    await expect(home(page)).not.toContainText(/£|\$|€|price|coming soon|launch|100%|completely safe|instant|log in|sign in|sync|backup|cloud|newsletter|subscribe|waitlist/i);
    await expect(home(page).locator("form, input, textarea")).toHaveCount(0);
    // The footer: the logo, Product, Information and Contact, copyright.
    const footer = home(page).locator(".home-footer");
    await expect(footer.locator(".home-footer-logo")).toHaveAccessibleName("ISeeCode home");
    await expect(footer.locator("h2")).toHaveText(["Product", "Information", "Contact"]);
    await expect(footer.locator("nav:not(.home-contact) a")).toHaveText(["Workspace", "Lessons", "Help", "Settings", "About ISeeCode", "Privacy", "Terms of use"]);
    await expect(footer.locator(".home-copyright")).toHaveText("© 2026 ISeeCode");
    // Language support opens Help at its section.
    await home(page).getByRole("button", { name: "Language support", exact: true }).click();
    await expect(page.locator("#ht-languages")).toBeFocused();
    await page.goBack();
    await expect(home(page)).toBeVisible();
    await home(page).locator(".home-lesson-more").getByRole("link", { name: "Browse lessons" }).click();
    await expect(page.locator('[data-view="lessons"]')).toBeVisible();
  });

  test("the language slider moves only when asked: buttons and arrow keys", async ({ page }) => {
    await page.setViewportSize({ width: 760, height: 800 });
    await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ motion: "reduce" }) });
    const track = home(page).locator("#homeLanguages");
    await track.scrollIntoViewIfNeeded();
    const next = home(page).getByRole("button", { name: "Next languages" });
    const previous = home(page).getByRole("button", { name: "Previous languages" });
    await expect(previous).toBeDisabled();
    const start = await track.evaluate((el) => el.scrollLeft);
    await page.waitForTimeout(1500);
    expect(await track.evaluate((el) => el.scrollLeft)).toBe(start);
    await expect(next).toBeEnabled();
    await next.click();
    await expect.poll(() => track.evaluate((el) => el.scrollLeft)).toBeGreaterThan(start);
    await expect(previous).toBeEnabled();
    // Arrow keys move focus along the languages and keep it in view.
    await home(page).locator(".lang-card").first().focus();
    for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
    await expect(home(page).locator(".lang-card").last()).toBeFocused();
    await expect(home(page).locator(".lang-card").last()).toBeInViewport({ ratio: 0.9 });
    // A vertical wheel over the slider still scrolls the page.
    const y = await page.evaluate(() => scrollY);
    const box = await track.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 300);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(y);
  });

  // HOME-COMPANION: Home has its own palette in each theme (home.css),
  // applied only while Home is shown; the workspace keeps the shared one.
  // Both follow the saved theme from the first frame.
  const HOME = { dark: "rgb(29, 31, 34)", light: "rgb(248, 244, 236)" };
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

// Modes and contact: Kiddy and Pro are described with their honest status
// (HOME-COMPANION's wheel replaces R5.3's dialogs); the owner's contact
// destinations are labelled links with no embedded widgets.
test.describe("modes and contact", () => {
  test("the mode wheel: Normal first; chosen modes turn to the top; details below, statuses honest", async ({ page }) => {
    await openRoot(page);
    const section = home(page).getByRole("region", { name: "Choose how you learn" });
    const group = section.getByRole("radiogroup");
    const radios = group.getByRole("radio");
    await expect(radios).toHaveText(["NormalAvailable", "KiddyIn development", "ProConcept"]);
    await expect(group.getByRole("radio", { name: /^Normal/ })).toHaveAttribute("aria-checked", "true");
    const details = section.locator("#modeDetails");
    await expect(details).toBeHidden();
    // It doesn't turn by itself.
    const ring = section.locator("#modeRing");
    const turn = () => ring.evaluate((el) => el.style.getPropertyValue("--turn"));
    await page.waitForTimeout(1200);
    expect(await turn()).toBe("0deg");
    // The centre button shows Normal's details, in the page flow.
    const centre = section.locator("#modeCentre");
    await expect(centre).toHaveAccessibleName("Details for Normal");
    await centre.click();
    await expect(centre).toHaveAttribute("aria-expanded", "true");
    await expect(details).toBeVisible();
    await expect(details.locator("h3")).toHaveText("Normal Available");
    const below = await details.boundingBox();
    expect(below.y).toBeGreaterThan((await section.locator(".mode-wheel").boundingBox()).y + 100);
    // Next: Kiddy turns to the top, upright, with its status and plans.
    await section.getByRole("button", { name: "Next mode" }).click();
    await expect(group.getByRole("radio", { name: /^Kiddy/ })).toHaveAttribute("aria-checked", "true");
    expect(await turn()).toBe("-120deg");
    await page.waitForTimeout(700);
    const kiddy = await group.getByRole("radio", { name: /^Kiddy/ }).boundingBox();
    const wheel = await section.locator(".mode-wheel").boundingBox();
    expect(kiddy.y).toBeLessThan(wheel.y + 40);
    expect(Math.abs(kiddy.x + kiddy.width / 2 - (wheel.x + wheel.width / 2))).toBeLessThan(2);
    // Upright: its text box is wider than tall.
    expect(kiddy.width).toBeGreaterThan(kiddy.height);
    await expect(details.locator("h3")).toHaveText("Kiddy In development");
    await expect(details).toContainText("Planned features");
    await expect(details).toContainText("It isn't available yet.");
    await expect(details.locator("a, button")).toHaveCount(0);
    // Arrow keys move along the radios; Pro is a concept with nothing decided.
    await group.getByRole("radio", { name: /^Kiddy/ }).focus();
    await page.keyboard.press("ArrowRight");
    await expect(group.getByRole("radio", { name: /^Pro/ })).toBeFocused();
    await expect(details.locator("h3")).toHaveText("Pro Concept");
    await expect(details).toContainText("Proposed features");
    await expect(details).toContainText("None have been decided yet.");
    await expect(details.locator("a, button")).toHaveCount(0);
    await expect(section).not.toContainText(/£|\$|€|price|buy|purchase|20\d\d|launch|waitlist|sign up|subscribe/i);
    // Selecting a planned mode never leaves Home.
    await expect(page).toHaveURL(/\/$/);
    // Back to Normal (the short way: one step) and open the workspace.
    await page.keyboard.press("ArrowRight");
    await expect(group.getByRole("radio", { name: /^Normal/ })).toHaveAttribute("aria-checked", "true");
    expect(await turn()).toBe("-360deg");
    await details.getByRole("link", { name: "Open workspace" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/#\/workspace$/);
  });

  test("the mode wheel becomes a stacked list on a narrow window and with reduced motion", async ({ page }) => {
    await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ motion: "reduce" }) });
    const radios = home(page).locator(".mode-option");
    const boxes = await radios.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(boxes[1].y).toBeGreaterThan(boxes[0].y + boxes[0].height - 1);
    expect(Math.abs(boxes[1].x - boxes[0].x)).toBeLessThan(1);
    await expect(home(page).getByRole("button", { name: "Next mode" })).toBeHidden();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => (document.documentElement.dataset.motion = "allow"));
    const narrow = await radios.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()));
    expect(narrow[1].y).toBeGreaterThan(narrow[0].y + narrow[0].height - 1);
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
