// Kiddy Chat workspace review evidence: real screenshots of the running app
// and one real-speed recording of the conversation thread (start → one
// message per tap → scrolling history without advancing → pause and resume
// → replay → a real lesson tool → exit). Needs a running server
// (node scripts/serve.mjs).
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

const list = (page) => page.locator("#kiddyThread .kthread-list");
const beat = (page) => list(page).getAttribute("data-beat");
const shot = (page, name) => page.screenshot({ path: join(out, `${name}.png`) });

async function start(page) {
  // Idle Chat's Let's learn! opens the catalogue (3 November 2026).
  await page.click("#kiddyLearnBtn");
  await page.click("#kiddyStartBtn");
  await page.waitForSelector("#kiddyThread .kbubble");
  await page.waitForTimeout(300);
}

// One tap on the conversation's cue line.
async function tap(page, wait = 360) {
  await page.click("#kiddyCueText");
  await page.waitForTimeout(wait);
}

// Taps until the step is reached with all of its messages shown.
async function reach(page, id, wait = 360) {
  for (let i = 0; i < 60; i += 1) {
    const l = list(page);
    if ((await beat(page)) === id && (await l.getAttribute("data-shown")) === (await l.getAttribute("data-total"))) return;
    await tap(page, wait);
  }
  throw new Error(`did not reach ${id}`);
}

// Desktop, light.
{
  const { context, page } = await open();
  await start(page);
  await page.locator("#kiddyLesson .klesson-head").screenshot({ path: join(out, "01-header-title-subtitle-and-icons.png") });
  await shot(page, "02-first-message-alone");
  await reach(page, "editor.where");
  await shot(page, "03-several-messages-in-order");
  await reach(page, "code.write");
  for (let i = 0; i < 4; i += 1) await page.click("#kiddyCueText");
  await page.waitForTimeout(300);
  await shot(page, "04-coding-task-taps-cannot-skip");
  await page.click('#kiddyLesson [data-action="example"]');
  await page.waitForTimeout(400);
  await page.click('#kiddyLesson [data-action="pause"]');
  await page.waitForTimeout(300);
  await shot(page, "05-paused");
  await page.click('#kiddyLesson [data-action="resume"]');
  await page.click("#explainBtn");
  await page.waitForTimeout(500);
  await shot(page, "06-summary-tab");
  await page.click("#liveTab");
  await page.waitForTimeout(200);
  await page.click('#kiddyLesson [data-action="exit"]');
  await page.waitForTimeout(400);
  await shot(page, "09-exited-characters-gone-code-kept");
  await context.close();
}

// Phone.
{
  const { context, page } = await open({ width: 390, height: 844 });
  await start(page);
  await reach(page, "open.why");
  await page.locator("#kiddyLesson").scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  await shot(page, "07-phone");
  await context.close();
}

// Dark; high contrast.
for (const [name, opts] of [["08-dark", { theme: "dark" }], ["08b-high-contrast", { contrast: "high" }]]) {
  const { context, page } = await open(opts);
  await start(page);
  await reach(page, "code.write");
  await page.click('#kiddyLesson [data-action="example"]');
  await page.waitForTimeout(400);
  await tap(page);
  await shot(page, name);
  await context.close();
}

// The real-speed recording, with motion allowed.
{
  const dir = join(out, "recording", "raw");
  const { context, page } = await open({ motion: "allow", video: dir, height: 720 });
  const pause = (ms) => page.waitForTimeout(ms);
  await pause(1500);
  await start(page);
  await pause(2500);
  // One message per tap.
  for (let i = 0; i < 5; i += 1) {
    await tap(page);
    await pause(2200);
  }
  // Scrolling the history does not advance.
  await page.locator("#kiddyThread").hover();
  for (let i = 0; i < 4; i += 1) {
    await page.mouse.wheel(0, -120);
    await pause(250);
  }
  await pause(1500);
  for (let i = 0; i < 4; i += 1) {
    await page.mouse.wheel(0, 120);
    await pause(250);
  }
  await pause(1200);
  // Pause and resume.
  await page.click('#kiddyLesson [data-action="pause"]');
  await pause(2500);
  await page.click('#kiddyLesson [data-action="resume"]');
  await pause(1500);
  // Replay the current beat.
  await tap(page);
  await pause(1500);
  await page.click('#kiddyLesson [data-action="replay"]');
  await pause(1500);
  await tap(page);
  await pause(2000);
  // A real lesson tool: write the code, then the real Run.
  await reach(page, "code.write", 1800);
  await page.locator("#codeInput").click();
  await page.keyboard.type('print("Hello!")', { delay: 120 });
  await pause(2000);
  await reach(page, "run.press", 1800);
  await pause(1500);
  await page.click("#runBtn");
  await page.waitForFunction(() => document.querySelector("#kiddyThread .kthread-list")?.dataset.beat === "run.output", null, { timeout: 120000 });
  await pause(3000);
  await tap(page);
  await pause(2000);
  await page.click('#kiddyLesson [data-action="exit"]');
  await pause(2500);
  const video = page.video();
  await context.close();
  const raw = await video.path();
  const target = join(out, "recording", "kiddy-chat-thread-real-speed.webm");
  if (process.env.FFMPEG) {
    const r = spawnSync(process.env.FFMPEG, ["-y", "-i", raw, "-c:v", "libvpx-vp9", "-crf", "45", "-b:v", "0", "-an", target], { stdio: "ignore" });
    if (r.status !== 0) renameSync(raw, target);
  } else renameSync(raw, target);
  rmSync(dir, { recursive: true, force: true });
}

await browser.close();
console.log(`wrote ${out}`);
