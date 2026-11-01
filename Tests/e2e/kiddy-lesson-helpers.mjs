// Kiddy K3: driving the guided lesson through its real controls.
import { expect } from "@playwright/test";

export const STORED_TOUR = JSON.stringify({ offer: "dismissed" });

// Kid mode on the workspace, with the given storage (the tutorial offer
// answered unless tour: null).
export async function openKiddy(page, { theme = "light", contrast = "standard", tour = STORED_TOUR, documents = null, path = "/?palette=kiddy#/workspace" } = {}) {
  const entries = { "iseecode.prefs.v1": JSON.stringify({ theme, contrast, motion: "reduce" }) };
  if (tour !== null) entries["iseecode.tour.v1"] = tour;
  if (documents) entries["iseecode.documents.v1"] = JSON.stringify(documents);
  await page.addInitScript((entries) => {
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    for (const [k, v] of Object.entries(entries)) localStorage.setItem(k, v);
    sessionStorage.setItem("__seeded", "1");
  }, entries);
  await page.goto(path);
  await expect(page.locator("#codeInput")).toBeVisible();
}

export const strip = (page) => page.locator("#lessonStrip");
export const action = (page, id) => page.locator(`#lessonStrip [data-lesson-action="${id}"]`);
export const press = (page, id) => action(page, id).click();

export async function atStep(page, id, group) {
  await expect(strip(page)).toHaveAttribute("data-step", id);
  if (group !== undefined) await expect(strip(page)).toHaveAttribute("data-group", String(group));
}

export async function startLesson(page) {
  await page.locator("#kiddyStartBtn").click();
  await atStep(page, "arrive.welcome", 0);
}

// Presses each group's main button (Continue, or a demonstration) until
// the lesson reaches the step; a demonstration run waits for its real result.
export async function advance(page, target) {
  for (let i = 0; i < 40; i += 1) {
    const step = await strip(page).getAttribute("data-step");
    if (step === target) return;
    const main = strip(page).locator(".guide-main [data-lesson-action].is-main").first();
    const id = await main.getAttribute("data-lesson-action");
    const group = await strip(page).getAttribute("data-group");
    await main.click();
    if (step === "demo.run" && id === "demo") await expect(strip(page)).toHaveAttribute("data-group", "1", { timeout: 90000 });
    else await expect(async () => {
      const now = [await strip(page).getAttribute("data-step"), await strip(page).getAttribute("data-group")];
      expect(now).not.toEqual([step, group]);
    }).toPass();
  }
  throw new Error(`the lesson did not reach ${target}`);
}

export const captions = (page) => page.locator("#lessonCaptions");
export const recovery = (page) => page.locator("#lessonCaptions [data-recovery]");

// A run's final status (not starting, loading, running or preparing).
export const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running']):not([data-state='preparing'])";

// Every localStorage entry.
export const allStorage = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));
