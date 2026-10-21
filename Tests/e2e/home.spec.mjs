// R5: Home at the root URL, the workspace at #/workspace, and what Home
// shows (only what is true: the example is the app's own explanation, and
// Continue coding appears only when there is work to go back to).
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
  test("the root URL opens Home; Open workspace, Back and Forward", async ({ page }) => {
    const errors = trackErrors(page);
    await openRoot(page);
    await expect(page).toHaveTitle("ISeeCode");
    await expect(page.locator(".workspace")).toBeHidden();
    await expect(home(page).getByRole("heading", { level: 1 })).toHaveText("See what your code means as you write it");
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

    await home(page).getByRole("link", { name: "Open workspace" }).click();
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
    await home(page).getByRole("link", { name: "Open workspace" }).click();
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
    await home(page).getByRole("link", { name: "Open workspace" }).click();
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

  test("the example is the workspace's own explanation of the same line", async ({ page }) => {
    await openRoot(page);
    const demo = page.locator("#homeDemo");
    await expect(demo.locator("pre")).toHaveText("age = 45");
    const meaning = await demo.locator(".home-demo-meaning").textContent();
    const parts = await demo.locator(".home-demo-parts li").evaluateAll((items) => items.map((li) => [li.querySelector("code").textContent, li.querySelector(".home-demo-term").textContent]));
    await home(page).getByRole("link", { name: "Open workspace" }).click();
    await selectLanguage(page, "Python");
    await typeCode(page, "age = 45");
    await expect(page.locator("#liveMeaning")).toHaveText(meaning);
    const live = await page.locator("#liveView .component").evaluateAll((items) => items.map((b) => [b.querySelector("code").textContent, b.querySelector(".component-label").textContent]));
    expect(parts).toEqual(live);
    expect(parts.length).toBeGreaterThan(1);
  });

  test("languages, lessons and modes are stated as they are", async ({ page }) => {
    await openRoot(page);
    const languages = home(page).locator("#homeLanguages > li");
    await expect(languages.locator("h3")).toHaveText(["C++", "Python", "JavaScript", "C#"]);
    await expect(languages.nth(0)).toContainText("RunNot available yet");
    for (const i of [1, 2, 3]) await expect(languages.nth(i)).toContainText("RunYes, in your browser");
    for (const i of [0, 1, 2, 3]) await expect(languages.nth(i)).toContainText("Lessons8");
    const modes = home(page).locator(".home-mode");
    await expect(modes.locator("h3")).toHaveText(["Normal", "Kid Mode", "Pro Mode"]);
    await expect(modes.locator(".home-mode-status")).toHaveText(["Available now", "Planned", "Proposed"]);
    // No launch buttons, prices, dates or contact form.
    await expect(home(page).locator(".home-mode").locator("a, button")).toHaveCount(0);
    await expect(home(page)).not.toContainText(/£|\$|€|price|coming soon|launch|20\d\d/i);
    await expect(home(page).locator("form, input, textarea")).toHaveCount(0);
    await expect(home(page).getByText(/contact/i)).toHaveCount(0);
    // The coverage link opens Help at Language support.
    await home(page).getByRole("button", { name: "See exactly what each language covers" }).click();
    await expect(page.locator('[data-view="help"] .help-topic:not([hidden]) h2').first()).toHaveText("Language support");
  });

  test("the reveal is brief, only with motion allowed, and loads no runtime", async ({ page }) => {
    const vendor = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname.includes("/ui/vendor/")) vendor.push(r.url());
    });
    await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ motion: "allow" }) });
    const timing = await page.locator("#homeDemo .home-reveal").evaluateAll((items) =>
      items.map((el) => {
        const style = getComputedStyle(el);
        return { name: style.animationName, end: parseFloat(style.animationDelay) * 1000 + parseFloat(style.animationDuration) * 1000 };
      })
    );
    expect(timing.every((t) => t.name === "home-reveal")).toBe(true);
    expect(Math.max(...timing.map((t) => t.end))).toBeLessThan(1000);
    // Everything is usable at once: the main action needs no waiting.
    await expect(home(page).getByRole("link", { name: "Open workspace" })).toBeEnabled();
    await page.evaluate(() => window.__iseecode.preferences.set({ motion: "reduce" }));
    expect(await page.locator("#homeDemo .home-reveal").first().evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
    await page.waitForTimeout(1500);
    expect(vendor).toEqual([]);
  });

  for (const theme of ["dark", "light"]) {
    test(`no horizontal overflow at desktop and phone widths (${theme})`, async ({ page }) => {
      const stored = { activeId: "a", documents: [doc("a", "A very long document name that keeps going and going", "csharp", "int a = 1;")] };
      await openRoot(page, { "iseecode.prefs.v1": JSON.stringify({ theme }), [DOCUMENTS]: JSON.stringify(stored) });
      for (const width of [1280, 1920, 390]) {
        await page.setViewportSize({ width, height: 844 });
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
        expect(scrollWidth, `${width}px`).toBeLessThanOrEqual(clientWidth);
      }
    });
  }
});
