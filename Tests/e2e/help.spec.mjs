// R3: the Help centre. Topics in a sidebar, one topic at a time, common
// questions copied from the topics, local search over the help text, and
// content that matches the product (labels, runtimes, shortcuts).
import { test, expect } from "@playwright/test";
import { freshPage } from "./helpers.mjs";

const TOPICS = ["Getting started", "Explain and Run", "Program input", "Explanation labels", "Keyboard shortcuts", "Saving your work", "Language support"];

async function openHelp(page) {
  await freshPage(page);
  await page.getByRole("button", { name: "Help", exact: true }).click();
  const help = page.locator('[data-view="help"]');
  await expect(help).toBeVisible();
  return help;
}

const visibleTopics = (help) => help.locator(".help-topic:not([hidden])");

test.describe("R3 Help centre", () => {
  test("sidebar topics (no policy links), heading and Back to workspace", async ({ page }) => {
    const help = await openHelp(page);
    await expect(help.getByRole("heading", { level: 1 })).toHaveText("How can we help?");
    await expect(help.getByRole("heading", { level: 1 })).toBeFocused();
    const nav = help.getByRole("navigation", { name: "Help topics" });
    expect((await nav.locator(".help-topic-link").allTextContents()).map((t) => t.trim())).toEqual(TOPICS);
    await expect(nav.locator('[aria-current="page"]')).toHaveText("Getting started");
    // About, Privacy and Terms are linked from Home's footer only (owner's
    // correction); their pages and URLs are unchanged (pages.spec.mjs).
    await expect(help.locator('a[href="#/about"], a[href="#/privacy"], a[href="#/terms"]')).toHaveCount(0);
    await expect(nav.getByText(/contact/i)).toHaveCount(0);
    await help.getByRole("button", { name: "Back to workspace" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page).toHaveURL(/#\/workspace$/);
  });

  test("each topic shows on its own, marked current, with its heading focused", async ({ page }) => {
    const help = await openHelp(page);
    for (const name of TOPICS) {
      await help.getByRole("button", { name, exact: true }).click();
      await expect(visibleTopics(help)).toHaveCount(1);
      await expect(visibleTopics(help).locator("h2").first()).toHaveText(name);
      await expect(visibleTopics(help).locator("h2").first()).toBeFocused();
      await expect(help.locator('.help-topic-link[aria-current="page"]')).toHaveText(name);
    }
    // Getting started's links open the matching topics.
    await help.getByRole("button", { name: "Getting started", exact: true }).click();
    await help.getByRole("button", { name: "Runtime details and limits" }).click();
    await expect(visibleTopics(help).locator("h2")).toHaveText("Explain and Run");
    // The topic is kept when leaving Help and coming back.
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await page.getByRole("button", { name: "Help", exact: true }).click();
    await expect(visibleTopics(help).locator("h2")).toHaveText("Explain and Run");
  });

  test("common questions are copies of the topics' answers, and ids stay unique", async ({ page }) => {
    const help = await openHelp(page);
    const copies = help.locator("#helpCommon > details");
    await expect(copies).toHaveCount(5);
    const ids = (await help.locator("#helpCommon").getAttribute("data-help-common")).split(" ");
    for (const [i, id] of ids.entries()) {
      const original = await help.locator(`#${id}`).evaluate((el) => el.textContent);
      expect(await copies.nth(i).evaluate((el) => el.textContent)).toBe(original);
      await expect(copies.nth(i)).not.toHaveAttribute("id");
    }
    await copies.first().locator("summary").click();
    await expect(copies.first().locator(".help-answer")).toBeVisible();
    const duplicates = await page.evaluate(() => {
      const seen = new Map();
      for (const el of document.querySelectorAll("[id]")) seen.set(el.id, (seen.get(el.id) || 0) + 1);
      return [...seen].filter(([, n]) => n > 1).map(([id]) => id);
    });
    expect(duplicates).toEqual([]);
  });

  test("search finds the answer, opens it and keeps the results", async ({ page }) => {
    const help = await openHelp(page);
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    const search = help.getByRole("searchbox", { name: "Search help" });
    await search.fill("end of input");
    await expect(help.locator("#helpSearchStatus")).toHaveText(/^\d+ results? for “end of input”$/);
    const results = help.getByRole("list", { name: "Search results" }).locator(".help-result");
    const target = results.filter({ hasText: "What happens when the input runs out?" });
    await expect(target).toHaveCount(1);
    await expect(target.locator(".help-result-topic")).toHaveText("Program input");
    await expect(target.locator("mark").first()).toBeVisible();
    // Down arrow moves into the results; arrows move between them.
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
    await expect(visibleTopics(help)).toHaveAttribute("data-topic", "input");
    await expect(answer).toHaveAttribute("open", "");
    await expect(answer.locator("summary")).toBeFocused();
    await expect(answer.locator(".help-answer")).toBeInViewport();
    await expect(target).toHaveAttribute("aria-current", "true");
    await expect(results).toHaveCount(count);
    // Searching sends nothing anywhere.
    expect(requests).toEqual([]);
  });

  test("Enter opens the best match; the coverage lists are searchable", async ({ page }) => {
    const help = await openHelp(page);
    const search = help.getByRole("searchbox", { name: "Search help" });
    await search.fill("outside the browser");
    await search.press("Enter");
    await expect(visibleTopics(help)).toHaveAttribute("data-topic", "saving");
    await search.fill("range(3)");
    await help.locator(".help-result", { hasText: "What Python covers" }).click();
    await expect(help.locator('.coverage-language[data-language="python"]')).toHaveAttribute("open", "");
    await expect(help.locator('.coverage-language[data-language="python"] .coverage-table')).toContainText("for i in range(3):");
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
    await expect(results).toBeHidden();
    await search.fill("saved");
    await expect(results).toBeVisible();
    await help.getByRole("button", { name: "Clear search" }).click();
    await expect(search).toHaveValue("");
    await expect(search).toBeFocused();
    await expect(results).toBeHidden();
    await expect(status).toBeHidden();
    await expect(help.getByRole("button", { name: "Clear search" })).toBeHidden();
    await search.fill("saved");
    await expect(results).toBeVisible();
    await search.press("Escape");
    await expect(search).toHaveValue("");
    await expect(results).toBeHidden();
    // Escape from a result clears too and returns to the box.
    await search.fill("saved");
    await search.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(search).toHaveValue("");
    await expect(search).toBeFocused();
  });

  // Owner's correction: one answer open at a time in each group of
  // questions; the coverage lists are not questions and stay independent.
  test("questions: one answer open per group, closable, by mouse, keyboard and search", async ({ page }) => {
    const help = await openHelp(page);
    await help.getByRole("button", { name: "Explain and Run", exact: true }).click();
    const group = visibleTopics(help).locator(".help-questions");
    const open = group.locator(":scope > details[open]");
    const q = (id) => help.locator(`#${id}`);
    await q("q-explain-blank").locator("summary").click();
    await expect(open).toHaveCount(1);
    // Opening another closes the first; focus stays on the question used.
    await q("q-explain-errors").locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(q("q-explain-errors")).toHaveAttribute("open", "");
    await expect(q("q-explain-blank")).not.toHaveAttribute("open", "");
    await expect(open).toHaveCount(1);
    await expect(q("q-explain-errors").locator("summary")).toBeFocused();
    // Closing the open answer leaves all closed.
    await page.keyboard.press("Space");
    await expect(open).toHaveCount(0);
    // A search result opens its answer and closes the other one in its group.
    await q("q-explain-blank").locator("summary").click();
    await help.getByRole("searchbox", { name: "Search help" }).fill("compile error runtime");
    await help.locator(".help-result", { hasText: "What is the difference between a compile error and a runtime error?" }).click();
    await expect(q("q-explain-errors")).toHaveAttribute("open", "");
    await expect(q("q-explain-blank")).not.toHaveAttribute("open", "");
    await expect(q("q-explain-errors").locator("summary")).toBeFocused();
    // Getting started's common questions are their own group.
    await help.getByRole("button", { name: "Getting started", exact: true }).click();
    const common = help.locator("#helpCommon > details");
    await common.nth(0).locator("summary").click();
    await common.nth(1).locator("summary").click();
    await expect(help.locator("#helpCommon > details[open]")).toHaveCount(1);
    // The coverage lists (not questions) can be open together.
    await help.getByRole("button", { name: "Language support", exact: true }).click();
    for (const id of ["cpp", "python"]) await help.locator(`#help-coverage-${id} > summary`).click();
    await expect(help.locator("#coverage details[open]")).toHaveCount(2);
  });

  test("content matches the product: labels, runtimes and C++", async ({ page }) => {
    const help = await openHelp(page);
    const labels = await page.evaluate(async () => Object.values((await import("/ui/js/views/render.js")).STATE_LABELS).filter((l) => l !== "Empty"));
    await help.getByRole("button", { name: "Explanation labels", exact: true }).click();
    expect(await visibleTopics(help).locator(".states-list .state-badge").allTextContents()).toEqual(labels);
    // Getting started shows the same four labels.
    await help.getByRole("button", { name: "Getting started", exact: true }).click();
    expect(await visibleTopics(help).locator(".states-list .state-badge").allTextContents()).toEqual(labels);
    // Explain doesn't run code; Run lists exactly the languages that run.
    await expect(visibleTopics(help)).toContainText("It does not run it or prove it correct.");
    const runnable = await page.evaluate(async () => {
      const { LANGUAGES, runAvailability } = await import("/ui/js/catalogues/index.js");
      return LANGUAGES.filter((l) => runAvailability(l.id).available).map((l) => l.label);
    });
    expect((await help.getByRole("list", { name: "Languages Run supports" }).locator("li").allTextContents()).sort()).toEqual(runnable.sort());
    await help.getByRole("button", { name: "Language support", exact: true }).click();
    await expect(help.locator(".help-support-table tr", { hasText: "C++" })).toContainText("Not available yet");
  });

  test("narrow window: topics wrap above the answer without sideways scrolling", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const help = await openHelp(page);
    for (const name of TOPICS) {
      await help.getByRole("button", { name, exact: true }).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), name).toBe(0);
    }
    await help.getByRole("searchbox", { name: "Search help" }).fill("program input");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});
