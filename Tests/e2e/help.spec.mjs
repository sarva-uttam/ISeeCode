// R3 Help, rewritten for pupils (refinement checkpoint): one page of tasks
// and problems with short bullet lists, the topics beside it as links to the
// sections, optional technical details, Common questions at the bottom (one
// answer open at a time), local search, two font families, a few
// illustrations, and content that matches the product.
import { test, expect } from "@playwright/test";
import { freshPage } from "./helpers.mjs";

const TOPICS = [
  "Start writing code",
  "Understand a line",
  "Run a program",
  "Give a program input",
  "Find an example in Lessons",
  "Save and reopen work",
  "Understand an error",
  "Stop a program",
  "Check which languages can run",
  "Keyboard shortcuts",
  "Technical details",
  "Common questions",
];

async function openHelp(page) {
  await freshPage(page);
  await page.getByRole("button", { name: "Help", exact: true }).click();
  const help = page.locator('[data-view="help"]');
  await expect(help).toBeVisible();
  return help;
}

test.describe("R3 Help centre", () => {
  test("topics link to task sections in order; no Back to workspace button; no policy links", async ({ page }) => {
    const help = await openHelp(page);
    await expect(help.getByRole("heading", { level: 1 })).toHaveText("Help");
    await expect(help.getByRole("heading", { level: 1 })).toBeFocused();
    const nav = help.getByRole("navigation", { name: "Help topics" });
    expect((await nav.locator(".help-topic-link").allTextContents()).map((t) => t.trim())).toEqual(TOPICS);
    // Every section is on the page, in the same order, under its own heading.
    expect((await help.locator(".help-section > h2").allTextContents()).map((t) => t.trim())).toEqual(TOPICS);
    // Common questions is the last section.
    await expect(help.locator(".help-section").last()).toHaveAttribute("data-topic", "questions");
    // The workspace is reached from the main navigation only.
    await expect(help.getByRole("button", { name: "Back to workspace" })).toHaveCount(0);
    await expect(help.locator("[data-back-to-editor]")).toHaveCount(0);
    await expect(page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Workspace" })).toBeVisible();
    await expect(help.locator('a[href="#/about"], a[href="#/privacy"], a[href="#/terms"]')).toHaveCount(0);
  });

  test("a topic moves to its section, focuses its heading and is marked current", async ({ page }) => {
    const help = await openHelp(page);
    for (const name of TOPICS) {
      await help.getByRole("button", { name, exact: true }).click();
      const heading = help.locator(".help-section > h2", { hasText: name });
      await expect(heading).toBeFocused();
      await expect(heading).toBeInViewport();
      await expect(help.locator(".help-topic-link[aria-current]")).toHaveText(name);
    }
    // Scrolling marks the section being read.
    await page.evaluate(() => window.scrollTo(0, 0));
    await expect(help.locator(".help-topic-link[aria-current]")).toHaveText("Start writing code");
  });

  test("writing rules: bullet steps, no em dashes, bold only for short names, two font families", async ({ page }) => {
    const help = await openHelp(page);
    const text = await help.locator(".help-main").evaluate((el) => el.textContent);
    expect(text).not.toContain("—");
    // Each task section gives its steps as a bullet list.
    for (const topic of ["start", "line", "run", "input", "lessons", "saving", "errors", "stop"]) {
      expect(await help.locator(`.help-section[data-topic="${topic}"] .help-list li`).count(), topic).toBeGreaterThan(2);
    }
    // Bold marks names and actions (the longest is the button "Try it in
    // the editor"), never a whole sentence.
    const bold = await help.locator(".help-main strong").allTextContents();
    for (const b of bold) expect(b.split(" ").length, b).toBeLessThanOrEqual(5);
    // One family for text, headings and controls; monospace only for code
    // and keys.
    const families = await help.evaluate((root) => {
      const found = new Map();
      for (const el of root.querySelectorAll("*")) {
        if (!el.getClientRects().length) continue;
        if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const family = getComputedStyle(el).fontFamily.split(",")[0].replaceAll('"', "").trim();
        if (!found.has(family)) found.set(family, []);
        found.get(family).push(el.closest("code, kbd, pre") ? "code" : el.tagName);
      }
      return Object.fromEntries([...found].map(([f, tags]) => [f, [...new Set(tags)]]));
    });
    expect(Object.keys(families).sort()).toEqual(["Inter Variable", "JetBrains Mono Variable"]);
    expect(families["JetBrains Mono Variable"]).toEqual(["code"]);
  });

  test("Explain or Run, illustrations and the facts pupils need", async ({ page }) => {
    const help = await openHelp(page);
    const run = help.locator('.help-section[data-topic="run"]');
    await expect(run.locator(".help-list").first().locator("li")).toHaveText(["Explain: Learn what your code means.", "Run: Start your program and see its output.", "Stop: End a running program."]);
    // Illustrations show real names only and repeat the text, so they are
    // hidden from screen readers.
    const flows = help.locator(".help-flow");
    expect(await flows.count()).toBe(3);
    for (const flow of await flows.all()) await expect(flow).toHaveAttribute("aria-hidden", "true");
    await expect(flows.nth(0)).toHaveText(/Your code\s*Run\s*Output/);
    await expect(flows.nth(1)).toHaveText(/A lesson\s*Try it\s*Workspace/);
    await expect(flows.nth(2)).toHaveText(/Save\s*Profile\s*Open/);
    // Run: exactly the languages that run; C++ can't.
    const runnable = await page.evaluate(async () => {
      const { LANGUAGES, runAvailability } = await import("/ui/js/catalogues/index.js");
      return LANGUAGES.map((l) => [l.label, runAvailability(l.id).available, Boolean(runAvailability(l.id).runtime?.stdin)]);
    });
    for (const [label, runs, input] of runnable) {
      const row = help.locator(".help-support-table tbody tr", { has: page.locator("th", { hasText: new RegExp(`^${label.replace("+", "\\+")}$`) }) });
      await expect(row.locator("td").nth(1)).toHaveText(runs ? "Yes, on this device" : "Not available yet");
      await expect(row.locator("td").nth(2)).toHaveText(input ? "Yes" : "No");
    }
    await expect(run).toContainText("C++ cannot run yet.");
    await expect(run).toContainText("A finished run does not prove the program is correct.");
    // INTERACTIVE-INPUT: Python is answered while it runs; C# before.
    await expect(help.locator('.help-section[data-topic="input"]')).toContainText("When the program asks a question, an answer box appears in Output.");
    await expect(help.locator('.help-section[data-topic="input"]')).toContainText("Press End input to tell the program there is no more input.");
    await expect(help.locator('.help-section[data-topic="input"]')).toContainText("C#: give input before running");
    const saving = help.locator('.help-section[data-topic="saving"]');
    await expect(saving).toContainText("only in this browser");
    await expect(saving).toContainText("There is no account and no cloud backup.");
    await expect(saving).toContainText("Clearing your browser's site data deletes them.");
    // Explanations aren't claimed to find every error.
    await expect(help.locator('.help-section[data-topic="errors"]')).toContainText("explanations do not find every error");
    // The labels match the app's.
    const labels = await page.evaluate(async () => Object.values((await import("/ui/js/views/render.js")).STATE_LABELS).filter((l) => l !== "Empty"));
    expect(await help.locator(".states-list .state-badge").allTextContents()).toEqual(labels);
    // The tutorial is offered from Help.
    await help.getByRole("button", { name: "Start the tutorial" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator(".tour-pop")).toBeVisible();
  });

  test("shortcuts: key, then the action; only ones that work; no Run shortcut", async ({ page }) => {
    const help = await openHelp(page);
    const items = (await help.locator('.help-section[data-topic="shortcuts"] .help-keys li').allTextContents()).map((t) => t.replace(/\s+/g, " ").trim());
    expect(items).toContain("Ctrl+Enter: Explain your code. On a Mac, ⌘+Enter also works.");
    expect(items).toContain("Esc, then Tab: Move out of the editor.");
    expect(items).toContain("Shift+F10: Open a tab's actions. The Menu key also works.");
    for (const item of items) expect(item).toMatch(/^[^:]+: [A-Z]/);
    await expect(help.locator('.help-section[data-topic="shortcuts"]')).toContainText("Run has no shortcut.");
    // Ctrl+Enter really explains; Escape, then Tab, really leaves the editor.
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await page.locator("#codeInput").fill("int a = 1;");
    await page.locator("#codeInput").press("Control+Enter");
    await expect(page.locator("#detailView")).toBeVisible();
    await page.locator("#codeInput").focus();
    await page.keyboard.press("Escape");
    await page.keyboard.press("Tab");
    await expect(page.locator("#codeInput")).not.toBeFocused();
  });

  test("search finds the answer, opens it and keeps the results; nothing is sent", async ({ page }) => {
    const help = await openHelp(page);
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    const search = help.getByRole("searchbox", { name: "Search help" });
    await search.fill("input runs out");
    await expect(help.locator("#helpSearchStatus")).toHaveText(/^\d+ results? for “input runs out”$/);
    const results = help.getByRole("list", { name: "Search results" }).locator(".help-result");
    const target = results.filter({ hasText: "What happens when the input runs out?" });
    await expect(target).toHaveCount(1);
    await expect(target.locator(".help-result-topic")).toHaveText("Common questions");
    await expect(target.locator("mark").first()).toBeVisible();
    await search.press("ArrowDown");
    await expect(results.first()).toBeFocused();
    const count = await results.count();
    if (count > 1) {
      await page.keyboard.press("ArrowDown");
      await expect(results.nth(1)).toBeFocused();
      await page.keyboard.press("ArrowUp");
    }
    await page.keyboard.press("ArrowUp");
    await expect(search).toBeFocused();
    await target.click();
    const answer = help.locator("#q-input-end");
    await expect(answer).toHaveAttribute("open", "");
    await expect(answer.locator("summary")).toBeFocused();
    await expect(answer.locator(".help-answer")).toBeInViewport();
    await expect(target).toHaveAttribute("aria-current", "true");
    await expect(results).toHaveCount(count);
    // Technical details and coverage lists are searchable too.
    await search.fill("Pyodide");
    await help.locator(".help-result").filter({ has: page.locator(".help-result-title", { hasText: /^Python$/ }) }).click();
    await expect(help.locator("#tech-python")).toHaveAttribute("open", "");
    await search.fill("range(3)");
    await help.locator(".help-result", { hasText: "What Python covers" }).click();
    await expect(help.locator('.coverage-language[data-language="python"]')).toHaveAttribute("open", "");
    await expect(help.locator('.coverage-language[data-language="python"] .coverage-table')).toContainText("for i in range(3):");
    expect(requests).toEqual([]);
  });

  test("no results, too short, Clear and Escape", async ({ page }) => {
    const help = await openHelp(page);
    const search = help.getByRole("searchbox", { name: "Search help" });
    const status = help.locator("#helpSearchStatus");
    const results = help.locator("#helpResults");
    await search.fill("zzqx");
    await expect(status).toHaveText("No results for “zzqx”. Try another word, such as “input”, “save” or “Run”, or choose a topic.");
    await expect(results).toBeHidden();
    await search.fill("a");
    await expect(status).toHaveText("Type at least 2 letters to search.");
    await search.fill("saved");
    await expect(results).toBeVisible();
    await help.getByRole("button", { name: "Clear search" }).click();
    await expect(search).toHaveValue("");
    await expect(search).toBeFocused();
    await expect(results).toBeHidden();
    await search.fill("saved");
    await search.press("Escape");
    await expect(search).toHaveValue("");
    await search.fill("saved");
    await search.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(search).toHaveValue("");
    await expect(search).toBeFocused();
  });

  test("Common questions: plain questions, one answer open at a time, by mouse, keyboard and search", async ({ page }) => {
    const help = await openHelp(page);
    await help.getByRole("button", { name: "Common questions", exact: true }).click();
    const group = help.locator('.help-section[data-topic="questions"] .help-questions');
    const open = group.locator(":scope > details[open]");
    const q = (id) => help.locator(`#${id}`);
    await expect(open).toHaveCount(0);
    // Each answer is short.
    for (const answer of await group.locator(".help-answer").all()) {
      expect(await answer.locator("li").count()).toBeLessThanOrEqual(3);
    }
    await q("q-blank").locator("summary").click();
    await expect(open).toHaveCount(1);
    await q("q-stopped").locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(q("q-stopped")).toHaveAttribute("open", "");
    await expect(q("q-blank")).not.toHaveAttribute("open", "");
    await expect(open).toHaveCount(1);
    await expect(q("q-stopped").locator("summary")).toBeFocused();
    await page.keyboard.press("Space");
    await expect(open).toHaveCount(0);
    await q("q-blank").locator("summary").click();
    await help.getByRole("searchbox", { name: "Search help" }).fill("saved work missing");
    await help.locator(".help-result", { hasText: "Why is my saved work missing?" }).click();
    await expect(q("q-missing")).toHaveAttribute("open", "");
    await expect(q("q-blank")).not.toHaveAttribute("open", "");
    // Technical details are independent of each other.
    for (const id of ["tech-javascript", "tech-python"]) await help.locator(`#${id} > summary`).click();
    await expect(help.locator(".help-details details[open]")).toHaveCount(2);
    // So are the coverage lists.
    for (const id of ["cpp", "python"]) await help.locator(`#help-coverage-${id} > summary`).click();
    await expect(help.locator("#coverage details[open]")).toHaveCount(2);
  });

  test("narrow window: topics wrap above the page without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const help = await openHelp(page);
    for (const name of TOPICS) {
      await help.getByRole("button", { name, exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), name).toBe(0);
    }
    await help.locator("details").evaluateAll((all) => all.forEach((d) => (d.open = true)));
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});
