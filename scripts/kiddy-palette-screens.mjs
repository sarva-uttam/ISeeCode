// Kiddy K1 review screenshots: the real app, real Python source, the real
// explanation and real Pyodide output. Nothing mocked. Every run captures the
// same states at the same sizes, so two runs (before and after a palette
// change) can be compared file by file.
//   node scripts/serve.mjs --port 4791 &
//   CHROMIUM_PATH=… node scripts/kiddy-palette-screens.mjs <out-dir> [http://127.0.0.1:4791/]
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";

const [R, BASE = "http://127.0.0.1:4791/"] = process.argv.slice(2);
mkdirSync(R, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const CODE = 'print("Hello!")\nprint("I can write code.")\nname = "Sam"\nprint("Hi,", name)';
const OUTPUT = "Hello!\nI can write code.\nHi, Sam\n";

async function open({ theme = "light", contrast = "standard", viewport = { width: 1400, height: 900 }, colorScheme, forcedColors, query = "?palette=kiddy", big = false, tour = false, code = CODE }) {
  const ctx = await b.newContext({ viewport, reducedMotion: "reduce", ...(colorScheme ? { colorScheme } : {}), ...(forcedColors ? { forcedColors } : {}) });
  const p = await ctx.newPage();
  await p.addInitScript(([t, c, big, tour]) => {
    if (big) addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "32px"));
    if (window.top !== window || sessionStorage.getItem("s")) return;
    localStorage.clear();
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: t, contrast: c }));
    if (!tour) localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
    sessionStorage.setItem("s", "1");
  }, [theme, contrast, big, tour]);
  await p.goto(`${BASE}${query}#/workspace`);
  await p.locator("#codeInput").waitFor();
  await p.locator("#navLanguagesBtn").click();
  await p.locator("#navLanguagesMenu").getByRole("button", { name: /^Python/ }).click();
  if (code) await p.locator("#codeInput").fill(code);
  return { ctx, p };
}
async function runAndExplain(p, { explain = true } = {}) {
  await p.locator("#runBtn").click();
  await p.locator("#runStatus[data-state='succeeded']").waitFor({ timeout: 60000 });
  const out = await p.locator("#runOutput").textContent();
  if (out !== OUTPUT) throw new Error(`unexpected output ${JSON.stringify(out)}`);
  if (explain) {
    await p.locator("#explainBtn").click();
    await p.locator("#detailView").waitFor();
  } else {
    await p.locator("#codeInput").evaluate((el) => { el.focus(); el.setSelectionRange(3, 3); });
  }
  await p.waitForTimeout(500);
}
const shot = (p, name, opts = {}) => p.screenshot({ path: `${R}/${name}.png`, ...opts });

// Empty, first visit (the tutorial offer shows), Light and Dark.
for (const [name, theme] of [["01-light-empty-first-visit", "light"], ["04-dark-empty-first-visit", "dark"]]) {
  const { ctx, p } = await open({ theme, tour: true, code: "" });
  await p.locator("#tourOffer").waitFor();
  await p.locator("#codeInput").focus();
  await p.waitForTimeout(400);
  await shot(p, name);
  await ctx.close();
}
for (const [name, o, explain] of [
  ["02-light-python-walkthrough-output", { theme: "light" }, true],
  ["03-light-python-live-meaning-output", { theme: "light" }, false],
  ["05-dark-python-walkthrough-output", { theme: "dark" }, true],
  ["06-dark-python-live-meaning-output", { theme: "dark" }, false],
  ["07-high-contrast-light", { theme: "light", contrast: "high" }, true],
  ["08-high-contrast-dark", { theme: "dark", contrast: "high" }, true],
  ["09-forced-colours-active", { theme: "light", forcedColors: "active" }, true],
]) {
  const { ctx, p } = await open(o);
  await runAndExplain(p, { explain });
  await shot(p, name);
  await ctx.close();
}
// Narrow (viewport captures: a full-page capture repeats the fixed page
// background at each viewport height, which a scrolled browser never shows).
for (const [name, theme] of [["10-narrow-390-light", "light"], ["11-narrow-390-dark", "dark"]]) {
  const { ctx, p } = await open({ theme, viewport: { width: 390, height: 844 } });
  await runAndExplain(p, { explain: false });
  await p.evaluate(() => scrollTo(0, 0));
  await shot(p, `${name}-a-header-and-code`);
  await p.locator("#outputDrawer").scrollIntoViewIfNeeded();
  await shot(p, `${name}-b-output-and-meaning`);
  await ctx.close();
}
{
  const { ctx, p } = await open({ big: true, viewport: { width: 1280, height: 800 } });
  await runAndExplain(p);
  await shot(p, "12-enlarged-text-wrapping-header");
  await ctx.close();
}
// The Modes list with Kid focused, then Normal after leaving the preview.
{
  const { ctx, p } = await open({ theme: "light" });
  await runAndExplain(p);
  await p.locator("#navModesBtn").click();
  await p.locator('[data-nav-mode="kiddy"]').focus();
  await p.waitForTimeout(300);
  await shot(p, "13-modes-list");
  await p.locator('[data-nav-mode="normal"]').click();
  await p.waitForTimeout(500);
  if (await p.evaluate(() => document.documentElement.dataset.palette)) throw new Error("still kiddy");
  await shot(p, "14-normal-after-leaving-same-code-and-output");
  await ctx.close();
}
// Keyboard focus on Explain, and Stop while a program runs.
{
  const { ctx, p } = await open({ theme: "light", code: 'import time\nprint("Start")\ntime.sleep(1.5)\nprint("Done")' });
  await p.locator("#explainBtn").focus();
  await p.keyboard.press("Shift+Tab");
  await p.keyboard.press("Tab");
  await p.waitForTimeout(200);
  await shot(p, "15-keyboard-focus-on-explain", { clip: { x: 0, y: 0, width: 1400, height: 260 } });
  await p.locator("#runBtn").click();
  await p.locator("#runStatus[data-state='running']").waitFor({ timeout: 60000 });
  await shot(p, "16-running-stop-button", { clip: { x: 0, y: 0, width: 1400, height: 260 } });
  await p.locator("#runStatus[data-state='succeeded']").waitFor({ timeout: 60000 });
  await ctx.close();
}
await b.close();
