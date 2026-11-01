// Kiddy Chat workspace review evidence: real screenshots of the running app
// and one real-speed recording (start → conversation → contextual guidance
// → edit → real run → exit). Needs a running server (node scripts/serve.mjs).
//   node scripts/kiddy-chat-screens.mjs <out-dir> [base-url]
// FFMPEG=<path> re-encodes the recording smaller (VP9); CHROMIUM_PATH picks
// the browser.
import { chromium } from "playwright";
import { mkdirSync, renameSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const out = process.argv[2];
const base = process.argv[3] || "http://localhost:8080";
if (!out) throw new Error("usage: node scripts/kiddy-chat-screens.mjs <out-dir> [base-url]");
mkdirSync(join(out, "recording"), { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

async function open({ theme = "light", contrast = "standard", motion = "reduce", width = 1366, height = 768, video = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...(video ? { recordVideo: { dir: video, size: { width, height } } } : {}) });
  const page = await context.newPage();
  await page.addInitScript((prefs) => {
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify(prefs));
    sessionStorage.setItem("__seeded", "1");
  }, { theme, contrast, motion });
  await page.goto(`${base}/?palette=kiddy#/workspace`);
  await page.waitForSelector("#codeInput");
  await page.waitForTimeout(400);
  return { context, page };
}

const beat = (page, id) => page.waitForSelector(`#kiddyBubbles[data-beat="${id}"] .kbubble`, { timeout: 120000 });
async function next(page, to) {
  await page.click("#kiddyLesson .klesson-primary:not([hidden])");
  await beat(page, to);
  await page.waitForTimeout(250);
}
async function runAndWait(page, to) {
  await page.click("#runBtn");
  await beat(page, to);
  await page.waitForTimeout(400);
}
const shot = (page, name) => page.screenshot({ path: join(out, `${name}.png`) });

// Desktop, light: the main sequence.
{
  const { context, page } = await open();
  await shot(page, "01-kiddy-workspace-before-lesson-no-characters");
  await page.click("#kiddyStartBtn");
  await beat(page, "open.snake");
  await page.waitForTimeout(300);
  await shot(page, "02-opening-conversation-chat-bright-rest-dimmed");
  await next(page, "open.why");
  await next(page, "editor.where");
  await shot(page, "03-editor-introduction-tip-on-real-editor");
  await next(page, "code.write");
  await next(page, "code.print");
  await shot(page, "03b-print-spotlit-in-the-code");
  await next(page, "code.message");
  await next(page, "code.brackets");
  await next(page, "run.predict");
  await next(page, "run.press");
  await shot(page, "04-run-spotlight-and-callout");
  await runAndWait(page, "run.output");
  await shot(page, "06-real-output-being-discussed");
  await next(page, "change.task");
  await page.locator("#codeInput").click();
  await page.keyboard.press("End");
  for (let i = 0; i < 'Hello!")'.length; i += 1) await page.keyboard.press("Backspace");
  await page.keyboard.type('Bwoo likes bananas!")');
  await page.waitForTimeout(300);
  await shot(page, "05-child-editing-characters-settled");
  await runAndWait(page, "change.result");
  await shot(page, "06b-changed-message-real-output");
  await next(page, "own.task");
  await page.locator("#codeInput").fill('print("Moo moo!")');
  await runAndWait(page, "own.result");
  await next(page, "close.recap");
  await page.click('#kiddyLesson [data-action="finish"]');
  await page.waitForTimeout(400);
  await shot(page, "07-finished-characters-gone-code-and-output-kept");
  await context.close();
}

// A recognised mistake, with Python's real error kept in Output.
{
  const { context, page } = await open();
  await page.click("#kiddyStartBtn");
  await beat(page, "open.snake");
  for (const to of ["open.why", "editor.where", "code.write"]) await next(page, to);
  await page.click('#kiddyLesson [data-action="example"]');
  await beat(page, "code.print");
  for (const to of ["code.message", "code.brackets", "run.predict", "run.press"]) await next(page, to);
  await page.locator("#codeInput").fill('print("Hello!)');
  await runAndWait(page, "fix.no-end-quote");
  await shot(page, "06c-mistake-missing-quote-real-error");
  await page.click('#kiddyLesson [data-action="pause"]');
  await page.waitForTimeout(300);
  await shot(page, "06d-paused-no-dimming-still-characters");
  await context.close();
}

// Phone.
{
  const { context, page } = await open({ width: 390, height: 844 });
  await page.click("#kiddyStartBtn");
  await beat(page, "open.snake");
  await page.locator("#kiddyLesson").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await shot(page, "08a-phone-conversation");
  for (const to of ["open.why", "editor.where"]) await next(page, to);
  await page.waitForTimeout(300);
  await shot(page, "08b-phone-editor-tip-scrolled-into-view");
  await context.close();
}

// Dark; high contrast with reduced motion; enlarged text.
for (const [name, opts] of [
  ["09-dark-run-spotlight", { theme: "dark" }],
  ["10a-high-contrast-light-reduced-motion", { contrast: "high", motion: "reduce" }],
  ["10b-high-contrast-dark-reduced-motion", { theme: "dark", contrast: "high", motion: "reduce" }],
]) {
  const { context, page } = await open(opts);
  await page.click("#kiddyStartBtn");
  await beat(page, "open.snake");
  for (const to of ["open.why", "editor.where", "code.write"]) await next(page, to);
  await page.click('#kiddyLesson [data-action="example"]');
  await beat(page, "code.print");
  for (const to of ["code.message", "code.brackets", "run.predict", "run.press"]) await next(page, to);
  await shot(page, name);
  await context.close();
}
{
  const { context, page } = await open({ width: 1280, height: 800 });
  await page.evaluate(() => (document.documentElement.style.fontSize = "32px"));
  await page.click("#kiddyStartBtn");
  await beat(page, "open.snake");
  await page.waitForTimeout(300);
  await shot(page, "11-enlarged-text-conversation");
  await context.close();
}

// The real-speed recording, with motion allowed.
{
  const dir = join(out, "recording", "raw");
  const { context, page } = await open({ motion: "allow", video: dir });
  const pause = (ms) => page.waitForTimeout(ms);
  await pause(1500);
  await page.click("#kiddyStartBtn");
  await beat(page, "open.snake");
  await pause(3500);
  for (const to of ["open.why", "editor.where"]) {
    await next(page, to);
    await pause(3500);
  }
  await next(page, "code.write");
  await pause(2000);
  await page.locator("#codeInput").click();
  await page.keyboard.type('print("Hello!")', { delay: 120 });
  await beat(page, "code.print");
  await pause(3500);
  for (const to of ["code.message", "code.brackets", "run.predict", "run.press"]) {
    await next(page, to);
    await pause(3000);
  }
  await runAndWait(page, "run.output");
  await pause(4000);
  await next(page, "change.task");
  await pause(2500);
  await page.locator("#codeInput").click();
  await page.keyboard.press("End");
  for (let i = 0; i < 'Hello!")'.length; i += 1) await page.keyboard.press("Backspace", { delay: 60 });
  await page.keyboard.type('Bwoo likes bananas!")', { delay: 110 });
  await pause(1000);
  await runAndWait(page, "change.result");
  await pause(4000);
  await page.click('#kiddyLesson [data-action="exit"]');
  await pause(3000);
  const video = page.video();
  await context.close();
  const raw = await video.path();
  const target = join(out, "recording", "kiddy-chat-say-hello-real-speed.webm");
  if (process.env.FFMPEG) {
    const r = spawnSync(process.env.FFMPEG, ["-y", "-i", raw, "-c:v", "libvpx-vp9", "-crf", "45", "-b:v", "0", "-an", target], { stdio: "ignore" });
    if (r.status !== 0) renameSync(raw, target);
  } else renameSync(raw, target);
  rmSync(dir, { recursive: true, force: true });
}

await browser.close();
console.log(`wrote ${out}`);
