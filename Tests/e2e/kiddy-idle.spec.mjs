// Kiddy idle-screen checkpoint (3 November 2026): with no lesson, Chat is a
// scene with one button, Let's learn!, which opens Kiddy's own catalogue;
// a lesson replaces the scene and ending it brings the scene back. The
// scene's media (kiddy/idleScene.js) is pending until the owner supplies
// the loop, so these tests give it an existing clip through the test hook
// window.__iseecodeKiddyScene to check the lifecycle.
import { test, expect } from "@playwright/test";
import { openKiddy, startLesson, openCatalogue, control, characters, messages } from "./kiddy-chat-helpers.mjs";

const TEST_MEDIA = { video: "assets/kid/walker/idle.webm", poster: "assets/kid/walker/idle.png" };
const withMedia = (page, media) => page.addInitScript((m) => (window.__iseecodeKiddyScene = m), media);
const scene = (page) => page.locator("#kiddyScene");
const mediaState = (page) => page.locator("#kiddyScene .kscene-media").getAttribute("data-media");
const videos = (page) => page.evaluate(() => document.querySelectorAll("video.kscene-video").length);

test("idle Chat is the scene and one central Let's learn! button; nothing else", async ({ page }) => {
  await openKiddy(page);
  await expect(scene(page)).toBeVisible();
  // The tabs stay outside the scene and usable.
  await expect(page.getByRole("tab", { name: "Chat" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Summary" })).toBeVisible();
  expect(await page.evaluate(() => document.getElementById("kiddyScene").contains(document.getElementById("liveTab")))).toBe(false);
  // Gone: the Python invitation, its title, text and button, the line
  // explanation's boilerplate, any conversation or character.
  await expect(page.locator(".kinvite")).toHaveCount(0);
  await expect(page.getByText("Start the lesson")).toHaveCount(0);
  await expect(page.getByText("Meaning follows the line")).toBeHidden();
  await expect(page.locator("#liveView").getByRole("heading")).toHaveCount(0);
  await expect(page.locator("#liveBody")).toBeHidden();
  await expect(characters(page)).toHaveCount(0);
  await expect(messages(page)).toHaveCount(0);
  await expect(page.locator(".kattn")).toBeHidden();
  // One button, centred, with its words; no paragraph, card or composer.
  await expect(scene(page).getByRole("button", { includeHidden: false })).toHaveCount(1);
  const learn = page.getByRole("button", { name: "Let’s learn!" });
  await expect(learn).toBeVisible();
  await expect(scene(page).locator("p, h1, h2, h3, h4, input, textarea")).toHaveCount(0);
  const s = await scene(page).boundingBox();
  const b = await learn.boundingBox();
  expect(Math.abs(b.x + b.width / 2 - (s.x + s.width / 2))).toBeLessThan(2);
  expect(Math.abs(b.y + b.height / 2 - (s.y + s.height / 2))).toBeLessThan(2);
  // The scene fills Chat below the tabs.
  const view = await page.locator("#liveView").boundingBox();
  expect(s.height).toBeGreaterThan(view.height * 0.85);
  // No media yet: the palette background, said honestly.
  expect(await mediaState(page)).toBe("pending");
  expect(await videos(page)).toBe(0);
});

test("Let's learn! opens Kiddy's catalogue and starts nothing; languages show only real Kid lessons", async ({ page }) => {
  await openKiddy(page);
  const before = await page.evaluate(() => window.__iseecode.documents.list.length);
  await openCatalogue(page);
  await expect(page.locator("#kiddyCatalogueTitle")).toBeFocused();
  await expect(page.locator("#kiddyLesson")).toHaveCount(0);
  await expect(scene(page)).toHaveCount(0);
  expect(await page.evaluate(() => window.__iseecode.documents.list.length)).toBe(before);
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "workspace");
  // The active document is C++ (no Kid lesson): the catalogue opens at the
  // first language that has one, shown as chosen.
  await expect(page.locator('.kcat-language[aria-pressed="true"]')).toHaveText(/Python/);
  await expect(page.locator(".kcat-item")).toHaveCount(1);
  await expect(page.locator(".kcat-item")).toContainText("Let's make Python say hello!");
  await expect(page.locator("#kiddyStartBtn")).toHaveText("Start");
  // Not Normal's lessons.
  await expect(page.locator("#kiddyCatalogue")).not.toContainText("Code structure");
  // Another language: its first available Kid lesson, or an honest empty state.
  await page.locator(".kcat-language", { hasText: "JavaScript" }).click();
  await expect(page.locator('.kcat-language[aria-pressed="true"]')).toHaveText(/JavaScript/);
  await expect(page.locator(".kcat-empty")).toHaveText("No Kid lessons for JavaScript yet.");
  await expect(page.locator("#kiddyStartBtn")).toHaveCount(0);
  await page.locator(".kcat-language", { hasText: "Python" }).click();
  await expect(page.locator("#kiddyStartBtn")).toBeVisible();
  // The header's Languages while the catalogue is open: the workspace's
  // own behaviour, and the catalogue follows to that language.
  await page.locator("#navLanguagesBtn").click();
  await page.locator("#navLanguagesMenu").getByRole("button", { name: /^C#/ }).click();
  await expect(page.locator('.kcat-language[aria-pressed="true"]')).toHaveText(/C#/);
  await expect(page.locator(".kcat-empty")).toHaveText("No Kid lessons for C# yet.");
  await expect(page.locator("body")).toHaveAttribute("data-current-view", "workspace");
  // Back: the scene again.
  await page.locator("#kiddyCatalogueBack").click();
  await expect(scene(page)).toBeVisible();
  await expect(page.locator("#kiddyLearnBtn")).toBeFocused();
});

test("an active lesson replaces the scene; exit restores it with the code kept; Summary stays separate", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await expect(scene(page)).toHaveCount(0);
  await expect(page.locator("#kiddyLesson")).toBeVisible();
  await expect(characters(page)).toHaveCount(2);
  await page.locator("#codeInput").fill('print("Hi")');
  await control(page, "exit").click();
  await expect(scene(page)).toBeVisible();
  await expect(page.locator("#kiddyLesson")).toHaveCount(0);
  await expect(characters(page)).toHaveCount(0);
  await expect(page.locator(".kattn")).toBeHidden();
  await expect(page.locator("#codeInput")).toHaveValue('print("Hi")');
  await expect(page.locator(".kchat-status")).toContainText("Lesson closed");
  // Summary: its own content; the scene belongs to Chat only.
  await page.getByRole("tab", { name: "Summary" }).click();
  await expect(scene(page)).toBeHidden();
  await expect(page.locator("#detailView")).toBeVisible();
  await expect(page.locator("#detailView")).not.toContainText("Let’s learn!");
  await page.getByRole("tab", { name: "Chat" }).click();
  await expect(scene(page)).toBeVisible();
});

test("media: plays muted, inline, looping and without controls only while seen; never blocks the button; nothing accumulates", async ({ page }) => {
  await withMedia(page, TEST_MEDIA);
  await openKiddy(page, { motion: "allow" });
  await expect.poll(() => mediaState(page)).toBe("playing");
  const v = await page.locator("video.kscene-video").evaluate((el) => ({ muted: el.muted, loop: el.loop, inline: el.playsInline, controls: el.controls, hidden: el.getAttribute("aria-hidden"), pointer: getComputedStyle(el).pointerEvents, fit: getComputedStyle(el).objectFit }));
  expect(v).toEqual({ muted: true, loop: true, inline: true, controls: false, hidden: "true", pointer: "none", fit: "cover" });
  // The button is what a click at its centre reaches.
  const hit = await page.locator("#kiddyLearnBtn").evaluate((el) => {
    const r = el.getBoundingClientRect();
    return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
  });
  expect(hit).toBe(true);
  // The pause control: outside the centre, named, and it works.
  const pause = page.locator("#kiddyScenePause");
  await expect(pause).toHaveAccessibleName("Pause the background animation");
  await pause.click();
  await expect.poll(() => mediaState(page)).toBe("paused");
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await pause.click();
  await expect.poll(() => mediaState(page)).toBe("playing");
  // Summary hides Chat: nothing plays or stays loaded.
  await page.getByRole("tab", { name: "Summary" }).click();
  await expect.poll(() => videos(page)).toBe(0);
  await page.getByRole("tab", { name: "Chat" }).click();
  await expect.poll(() => mediaState(page)).toBe("playing");
  // Another view.
  await page.locator('.primary-nav [data-nav-view="help"]').click();
  await expect.poll(() => videos(page)).toBe(0);
  await page.locator('.primary-nav [data-nav-view="workspace"]').click();
  await expect.poll(() => mediaState(page)).toBe("playing");
  // A hidden page.
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => videos(page)).toBe(0);
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect.poll(() => mediaState(page)).toBe("playing");
  // Lessons in and out, three times: never more than one video, none
  // during a lesson.
  for (let i = 0; i < 3; i += 1) {
    await startLesson(page);
    expect(await videos(page)).toBe(0);
    await control(page, "exit").click();
    await expect.poll(() => mediaState(page)).toBe("playing");
    expect(await videos(page)).toBe(1);
  }
  // Normal mode: none.
  await page.locator("#navModesBtn").click();
  await page.locator('[data-nav-mode="normal"]').click();
  await expect.poll(() => videos(page)).toBe(0);
});

test("reduced motion shows the poster still; missing media falls back to the palette", async ({ page }) => {
  await withMedia(page, TEST_MEDIA);
  await openKiddy(page, { motion: "reduce" });
  await expect.poll(() => mediaState(page)).toBe("still");
  expect(await videos(page)).toBe(0);
  await expect(page.locator("#kiddyScenePause")).toBeHidden();
  await expect(page.locator(".kscene-picture")).toHaveAttribute("src", TEST_MEDIA.poster);

  const missing = await page.context().newPage();
  await withMedia(missing, { video: "assets/kid/no-such-loop.webm", poster: "assets/kid/no-such-poster.png" });
  await openKiddy(missing, { motion: "allow" });
  await expect.poll(() => mediaState(missing)).toBe("pending");
  expect(await videos(missing)).toBe(0);
  await expect(missing.locator(".kscene-picture")).toHaveCount(0);
  await missing.locator("#kiddyLearnBtn").click();
  await expect(missing.locator("#kiddyCatalogue")).toBeVisible();
});

test("phone and enlarged text: the scene, its button and the catalogue fit without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openKiddy(page);
  // Text at 200%.
  await page.evaluate(() => (document.documentElement.style.fontSize = "32px"));
  await page.locator("#kiddyLearnBtn").scrollIntoViewIfNeeded();
  await expect(page.locator("#kiddyLearnBtn")).toBeVisible();
  const b = await page.locator("#kiddyLearnBtn").boundingBox();
  expect(b.x).toBeGreaterThanOrEqual(0);
  expect(b.x + b.width).toBeLessThanOrEqual(390);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.locator("#kiddyLearnBtn").click();
  await expect(page.locator("#kiddyStartBtn")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
