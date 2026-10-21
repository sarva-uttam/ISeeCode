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
    await expect(home(page).getByRole("link", { name: "Explore lessons" }).first()).toBeFocused();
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

  // R5.1: each part shows its name and role here, as the walkthrough's
  // parts table does; both come from the same analysis.
  test("the example is the workspace's own explanation of the same line", async ({ page }) => {
    await openRoot(page);
    const demo = page.locator("#homeDemo");
    await expect(demo.locator("figcaption")).toHaveText("Python example");
    await expect(demo.locator("pre")).toHaveText("age = 45");
    const meaning = await demo.locator(".home-demo-meaning").textContent();
    const parts = await demo.locator(".home-demo-part").evaluateAll((items) => items.map((el) => [el.querySelector("code").textContent, el.querySelector(".home-demo-label").textContent, el.querySelector(".home-demo-term").textContent]));
    await expect(demo.locator(".home-demo-note")).toHaveText("A literal is a value written directly in code.");
    await home(page).getByRole("link", { name: "Start coding" }).click();
    await selectLanguage(page, "Python");
    await typeCode(page, "age = 45");
    await expect(page.locator("#liveMeaning")).toHaveText(meaning);
    const live = await page.locator("#liveView .component").evaluateAll((items) => items.map((b) => [b.querySelector("code").textContent, b.querySelector(".component-label").textContent]));
    expect(parts.map(([text, label]) => [text, label])).toEqual(live);
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    const table = await page.locator("#detailView .components-table tbody tr").evaluateAll((rows) => rows.map((r) => [...r.cells].map((c) => c.textContent)));
    expect(parts).toEqual(table);
    expect(parts.length).toBeGreaterThan(1);
  });

  test("languages, lessons and future directions are stated as they are", async ({ page }) => {
    await openRoot(page);
    // Showing Home doesn't change the workspace language (C++ by default).
    await expect(page.locator("#currentLanguage")).toHaveText("C++");
    const rows = await home(page).locator(".home-languages tr").evaluateAll((trs) => trs.map((tr) => [...tr.cells].map((c) => c.textContent.trim())));
    expect(rows).toEqual([
      ["Language", "Explanations", "Run", "Lessons"],
      ["C++", "Live + detailed", "Unavailable", "8 lessons"],
      ["Python", "Live + detailed", "In your browser", "8 lessons"],
      ["JavaScript", "Live + detailed", "In your browser", "8 lessons"],
      ["C#", "Live + detailed", "In your browser", "8 lessons"],
    ]);
    // Future directions sit in a closed disclosure, without buttons or dates.
    const next = home(page).locator("details.home-next");
    await expect(next).not.toHaveAttribute("open", "");
    await next.locator("summary").click();
    await expect(next.locator("li")).toHaveText(["Kid Mode: planned, parent-supported learning.", "Pro Mode: proposed; scope undecided."]);
    await expect(next.locator("a, button")).toHaveCount(0);
    // No launch buttons, prices, dates, claims or contact form.
    await expect(home(page)).not.toContainText(/£|\$|€|price|coming soon|launch|20\d\d|100%|completely safe|instant/i);
    await expect(home(page).locator("form, input, textarea")).toHaveCount(0);
    await expect(home(page).getByText(/contact/i)).toHaveCount(0);
    // The footer: Learn and Information.
    const footer = home(page).locator(".home-footer");
    await expect(footer.locator("h2")).toHaveText(["Learn", "Information"]);
    await expect(footer.locator("a")).toHaveText(["Workspace", "Lessons", "Help", "About ISeeCode", "Privacy", "Terms of use"]);
    // The privacy note links to Privacy.
    await home(page).locator(".home-local").getByRole("link", { name: "Privacy" }).click();
    await expect(page.locator('[data-view="privacy"]')).toBeVisible();
    await page.goBack();
    // The coverage and saving links open their Help topics.
    for (const [name, topic] of [["Language support", "Language support"], ["How saving works", "Saving your work"]]) {
      await home(page).getByRole("button", { name, exact: true }).click();
      await expect(page.locator('[data-view="help"] .help-topic:not([hidden]) h2').first()).toHaveText(topic);
      await page.goBack();
      await expect(home(page)).toBeVisible();
    }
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
    await expect(home(page).getByRole("link", { name: "Start coding" })).toBeEnabled();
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
