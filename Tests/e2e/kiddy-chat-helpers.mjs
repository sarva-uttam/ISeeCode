// Kiddy Chat workspace: driving the guided lesson through its real controls
// (Tests/e2e/kiddy-chat.spec.mjs and kiddy-chat-run.spec.mjs).
import { expect } from "@playwright/test";

export const STORED_TOUR = JSON.stringify({ offer: "dismissed" });

// Kid mode on the workspace, with the given storage (the Normal tutorial
// offer answered unless tour: null).
export async function openKiddy(page, { theme = "light", contrast = "standard", motion = "reduce", fontSize = null, tour = STORED_TOUR, documents = null, path = "/?palette=kiddy#/workspace" } = {}) {
  const prefs = { theme, contrast, motion, ...(fontSize ? { fontSize } : {}) };
  const entries = { "iseecode.prefs.v1": JSON.stringify(prefs) };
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

// The conversation thread; data-beat is the current teaching beat and
// data-shown how many of its messages are revealed.
export const bubbles = (page) => page.locator("#kiddyThread .kthread-list");
export const messages = (page) => page.locator("#kiddyThread .kbubble");
export const conversation = (page) => page.locator("#kiddyConversation");
export const cue = (page) => page.locator("#kiddyCue");
export const lessonEl = (page) => page.locator("#kiddyLesson");
export const control = (page, id) => page.locator(`#kiddyLesson [data-action="${id}"]`);
export const characters = (page) => page.locator("figure.kchar");
export const layer = (page) => page.locator(".kattn");
export const tip = (page) => page.locator("#kiddyTip");

export async function atStep(page, id) {
  await expect(bubbles(page)).toHaveAttribute("data-beat", id);
  await expect(messages(page).first()).toBeVisible();
}

// Idle Chat's one button opens Kiddy's catalogue (Kiddy idle-screen
// checkpoint); a lesson starts from there.
export async function openCatalogue(page) {
  await page.locator("#kiddyLearnBtn").click();
  await expect(page.locator("#kiddyCatalogue")).toBeVisible();
}

export async function startLesson(page) {
  await openCatalogue(page);
  await page.locator("#kiddyStartBtn").click();
  await atStep(page, "open.snake");
}

// One deliberate tap on the conversation (its cue line), waiting until the
// tap has been acted on and the next one would count.
// (The state is read without waiting: after the last tap the thread is gone.)
const threadState = (page) => page.evaluate(() => [document.querySelectorAll("#kiddyThread .kbubble").length, document.querySelector("#kiddyThread .kthread-list")?.dataset.beat ?? null]);
export async function tap(page) {
  const before = await threadState(page);
  await page.locator("#kiddyCueText").click();
  await expect(async () => expect(await threadState(page)).not.toEqual(before)).toPass();
  await page.waitForTimeout(320);
}

// Taps the conversation until the lesson reaches the step and all of the
// step's messages are shown. It stops at a task: those need the learner's
// real action.
export async function advance(page, target) {
  for (let i = 0; i < 60; i += 1) {
    const step = await bubbles(page).getAttribute("data-beat");
    const done = (await bubbles(page).getAttribute("data-shown")) === (await bubbles(page).getAttribute("data-total"));
    if (step === target && done) return;
    if ((await cue(page).getAttribute("data-kind")) !== "tap") throw new Error(`${step} waits for the learner; the lesson did not reach ${target}`);
    await tap(page);
  }
  throw new Error(`the lesson did not reach ${target}`);
}

// A run's final status (not starting, loading, running or preparing).
export const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running']):not([data-state='preparing'])";

// Every localStorage entry.
export const allStorage = (page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)])));

// The rectangles the attention layer leaves bright ([left, top, right,
// bottom], each with the layer's padding).
export const brightHoles = (page) => page.evaluate(() => JSON.parse(document.querySelector(".kattn")?.dataset.holes || "[]"));

// True when the element's box lies inside one of the bright holes.
export async function isBright(page, selector) {
  const holes = await brightHoles(page);
  const r = await page.locator(selector).evaluate((el) => el.getBoundingClientRect().toJSON());
  return holes.some(([left, top, right, bottom]) => left <= r.left + 1 && top <= r.top + 1 && right >= r.right - 1 && bottom >= r.bottom - 1);
}
