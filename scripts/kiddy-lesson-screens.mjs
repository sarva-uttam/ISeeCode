// Kiddy K3 review evidence: screenshots of the guided lesson in the real
// app, with real Python (Pyodide) output, and one real-speed recording of a
// whole lesson. Nothing is mocked; the one failure shown (a blocked runtime
// download) is a real failed download, made by refusing the file.
//   node scripts/serve.mjs --port 4791 &
//   CHROMIUM_PATH=… node scripts/kiddy-lesson-screens.mjs <out-dir> [http://127.0.0.1:4791/]
import { chromium } from "playwright";
import { mkdirSync, renameSync, readdirSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";

const [R, BASE = "http://127.0.0.1:4791/"] = process.argv.slice(2);
mkdirSync(`${R}/recording`, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running']):not([data-state='preparing'])";

async function open({ theme = "light", contrast = "standard", viewport = { width: 1400, height: 900 }, forcedColors, big = false, video = null } = {}) {
  const ctx = await b.newContext({ viewport, reducedMotion: "reduce", ...(forcedColors ? { forcedColors } : {}), ...(video ? { recordVideo: { dir: video, size: viewport } } : {}) });
  const p = await ctx.newPage();
  await p.addInitScript(([t, c, big]) => {
    if (big) addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "32px"));
    if (window.top !== window || sessionStorage.getItem("s")) return;
    localStorage.clear();
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: t, contrast: c }));
    localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
    sessionStorage.setItem("s", "1");
  }, [theme, contrast, big]);
  await p.goto(`${BASE}?palette=kiddy#/workspace`);
  await p.locator("#kiddyInvite").waitFor();
  return { ctx, p };
}
const shot = (p, name, opts = {}) => p.screenshot({ path: `${R}/${name}.png`, ...opts });
const step = (p) => p.locator("#lessonStrip").getAttribute("data-step");
const press = async (p, id, pause = 0) => {
  await p.locator(`#lessonStrip [data-lesson-action="${id}"]`).click();
  if (pause) await p.waitForTimeout(pause);
};
async function run(p) {
  await p.locator("#runBtn").click();
  await p.locator(FINAL).waitFor({ timeout: 90000 });
}
async function waitStep(p, id) {
  await p.waitForFunction((id) => document.getElementById("lessonStrip").dataset.step === id, id, { timeout: 90000 });
}
// Each group's main button until the step (the demonstration run waits for its real result).
async function advance(p, target, pause = 0) {
  for (let i = 0; i < 40 && (await step(p)) !== target; i += 1) {
    const at = await step(p);
    const main = p.locator("#lessonStrip .guide-main [data-lesson-action].is-main").first();
    const id = await main.getAttribute("data-lesson-action");
    await main.click();
    if (at === "demo.run" && id === "demo") await p.waitForFunction(() => document.getElementById("lessonStrip").dataset.group === "1", null, { timeout: 90000 });
    else await p.waitForTimeout(80);
    if (pause) await p.waitForTimeout(pause);
  }
  if ((await step(p)) !== target) throw new Error(`didn't reach ${target}`);
}
// Types like a person (real input events), so the editor's undo keeps it.
async function typeMessage(p, text, delay = 0) {
  await p.locator("#codeInput").click();
  await p.keyboard.press("ControlOrMeta+a");
  await p.keyboard.type(text, { delay });
}

// --- The lesson, light, desktop ---------------------------------------------------
{
  const { ctx, p } = await open();
  await shot(p, "01-offer-in-kid-mode");
  await p.locator("#kiddyStartBtn").click();
  await shot(p, "02-start-arrive-welcome");
  await advance(p, "arrive.lesson-controls");
  await shot(p, "03-controls-taught-before-use");
  await advance(p, "demo.type");
  await press(p, "demo");
  await advance(p, "demo.print");
  await shot(p, "04-demo-print-spotlight-and-explanation");
  await advance(p, "demo.explain");
  await press(p, "demo", 300);
  await shot(p, "05-demo-explain-walkthrough-output-empty");
  await press(p, "continue");
  await press(p, "demo");
  await p.waitForFunction(() => document.getElementById("lessonStrip").dataset.group === "1", null, { timeout: 90000 });
  await shot(p, "06-demo-run-real-output");
  await advance(p, "guided.change");
  await shot(p, "07-guided-change-your-turn");
  await typeMessage(p, 'print("Hi, I am Sam!)');
  await p.waitForSelector("#lessonCaptions [data-recovery='fix.no-end-quote']", { timeout: 10000 });
  await run(p);
  await shot(p, "08-recovery-missing-quote-real-syntax-error");
  await typeMessage(p, 'print("Hi, I am Sam!")');
  await waitStep(p, "guided.run");
  await run(p);
  await waitStep(p, "guided.result");
  await shot(p, "09-guided-result-learner-message");
  await press(p, "continue");
  await press(p, "demo");
  await shot(p, "10-prediction-asked-before-run");
  await press(p, "ready");
  await run(p);
  await waitStep(p, "predict.check");
  await shot(p, "11-prediction-checked-real-output");
  await advance(p, "predict.explain");
  await p.locator("#explainBtn").click();
  await waitStep(p, "predict.explain-check");
  await press(p, "continue");
  await waitStep(p, "own.task");
  await press(p, "help");
  await press(p, "help");
  await press(p, "help");
  await shot(p, "12-help-third-rung-show-me");
  await typeMessage(p, 'print("Moo moo!")');
  await run(p);
  await waitStep(p, "own.result");
  await shot(p, "13-independent-message-real-output");
  await typeMessage(p, 'print("Quack!")\nprint("Quack quack!")');
  await run(p);
  await shot(p, "14-another-message-two-lines");
  await advance(p, "finish.next");
  await shot(p, "15-finish-choices");
  await press(p, "keep-coding");
  await shot(p, "16-after-keep-coding-document-kept");
  await ctx.close();
}

// --- A real blocked download, Pause, and another tab -----------------------------------
{
  const { ctx, p } = await open();
  const wasm = "**/ui/vendor/pyodide/pyodide-capped.asm.wasm";
  await p.route(wasm, (route) => route.fulfill({ status: 404, body: "missing" }));
  await p.locator("#kiddyStartBtn").click();
  await advance(p, "demo.run");
  await press(p, "demo");
  await p.waitForSelector("#lessonCaptions [data-recovery='system.load-failed']", { timeout: 60000 });
  await shot(p, "17-system-load-failed-not-your-mistake");
  await p.unroute(wasm);
  await press(p, "pause");
  await shot(p, "18-paused");
  await p.locator("#newDocBtn").click();
  await shot(p, "19-paused-another-tab-open");
  await ctx.close();
}

// --- Themes, contrast, forced colours, narrow and enlarged text -------------------------
async function toPrint(o) {
  const { ctx, p } = await open(o);
  await p.locator("#kiddyStartBtn").click();
  await advance(p, "demo.type");
  await press(p, "demo");
  await advance(p, "demo.print");
  return { ctx, p };
}
for (const [name, o] of [
  ["20-dark-demo-print", { theme: "dark" }],
  ["21-high-contrast-light-demo-print", { contrast: "high" }],
  ["22-high-contrast-dark-demo-print", { theme: "dark", contrast: "high" }],
  ["23-forced-colours-demo-print", { forcedColors: "active" }],
  ["25-enlarged-text-demo-print", { big: true, viewport: { width: 1280, height: 800 } }],
]) {
  const { ctx, p } = await toPrint(o);
  await shot(p, name);
  await ctx.close();
}
{
  const { ctx, p } = await open({ viewport: { width: 390, height: 844 } });
  await shot(p, "24a-narrow-390-offer");
  await p.locator("#kiddyStartBtn").click();
  await advance(p, "demo.type");
  await press(p, "demo");
  await advance(p, "demo.print");
  await shot(p, "24b-narrow-390-strip");
  await p.locator("#editorRoot").scrollIntoViewIfNeeded();
  await shot(p, "24c-narrow-390-code-below-strip");
  await ctx.close();
}
{
  const { ctx, p } = await open({ theme: "dark" });
  await p.locator("#kiddyStartBtn").click();
  await advance(p, "demo.run");
  await press(p, "demo");
  await p.waitForFunction(() => document.getElementById("lessonStrip").dataset.group === "1", null, { timeout: 90000 });
  await shot(p, "26-dark-demo-run-real-output");
  await ctx.close();
}

// --- One real-speed recording: introduction, demonstration, real run, the
// learner's edit, a mistake and its help, the independent message, finish.
{
  const dir = `${R}/recording/raw`;
  const read = 1800; // time to read a caption group, as a person would
  const { ctx, p } = await open({ viewport: { width: 1280, height: 800 }, video: dir });
  await p.waitForTimeout(1500);
  await p.locator("#kiddyStartBtn").click();
  await p.waitForTimeout(read);
  await advance(p, "demo.type", read);
  await press(p, "demo", read);
  await advance(p, "demo.explain", read);
  await press(p, "demo", read);
  await press(p, "continue", 600);
  await press(p, "demo");
  await p.waitForFunction(() => document.getElementById("lessonStrip").dataset.group === "1", null, { timeout: 90000 });
  await p.waitForTimeout(read);
  await advance(p, "guided.change", read);
  await typeMessage(p, 'print("Hi, I am Sam!)', 90);
  await p.waitForSelector("#lessonCaptions [data-recovery='fix.no-end-quote']", { timeout: 10000 });
  await p.waitForTimeout(read);
  await run(p);
  await p.waitForTimeout(read);
  await press(p, "help", read);
  await p.locator("#codeInput").click();
  await p.keyboard.press("End");
  await p.keyboard.press("ArrowLeft");
  await p.keyboard.type('"', { delay: 90 });
  await waitStep(p, "guided.run");
  await p.waitForTimeout(read);
  await run(p);
  await waitStep(p, "guided.result");
  await p.waitForTimeout(read);
  await press(p, "continue", read);
  await press(p, "demo", read);
  await press(p, "ready", read);
  await run(p);
  await waitStep(p, "predict.check");
  await p.waitForTimeout(read);
  await advance(p, "predict.explain", read);
  await p.locator("#explainBtn").click();
  await waitStep(p, "predict.explain-check");
  await p.waitForTimeout(read);
  await press(p, "continue", read);
  await typeMessage(p, 'print("Moo moo!")', 90);
  await p.waitForTimeout(600);
  await run(p);
  await waitStep(p, "own.result");
  await p.waitForTimeout(read);
  await advance(p, "finish.next", read);
  await press(p, "keep-coding", 2500);
  await ctx.close();
  const [file] = readdirSync(dir);
  const out = `${R}/recording/k3-say-hello-lesson-real-speed.webm`;
  // FFMPEG (an ffmpeg with libvpx-vp9, such as Playwright's own): a smaller
  // copy at the same size and speed; otherwise the recording as captured.
  if (process.env.FFMPEG) {
    const r = spawnSync(process.env.FFMPEG, ["-hide_banner", "-loglevel", "error", "-y", "-i", `${dir}/${file}`, "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "45", "-deadline", "good", "-cpu-used", "4", "-row-mt", "1", out], { stdio: "inherit" });
    if (r.status !== 0) throw new Error("ffmpeg failed");
  } else renameSync(`${dir}/${file}`, out);
  rmSync(dir, { recursive: true, force: true });
}
await b.close();
