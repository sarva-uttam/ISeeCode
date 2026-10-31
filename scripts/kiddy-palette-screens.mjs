// Kiddy K1 review screenshots: the real app, real Python source, the real
// explanation and real Pyodide output. Nothing mocked.
//   node scripts/serve.mjs --port 4791 &
//   CHROMIUM_PATH=… node scripts/kiddy-palette-screens.mjs kid-mode/review/k1-palette [http://127.0.0.1:4791/]
import { chromium } from "playwright";
const [R, BASE = "http://127.0.0.1:4791/"] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const CODE = 'print("Hello!")\nprint("I can write code.")';
async function open({ theme = "light", contrast = "standard", viewport = { width: 1400, height: 900 }, colorScheme, forcedColors, query = "?palette=kiddy", big = false }) {
  const ctx = await b.newContext({ viewport, reducedMotion: "reduce", ...(colorScheme ? { colorScheme } : {}), ...(forcedColors ? { forcedColors } : {}) });
  const p = await ctx.newPage();
  await p.addInitScript(([t, c, big]) => {
    if (big) addEventListener("DOMContentLoaded", () => (document.documentElement.style.fontSize = "32px"));
    if (window.top !== window || sessionStorage.getItem("s")) return;
    localStorage.clear();
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: t, contrast: c }));
    localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
    sessionStorage.setItem("s", "1");
  }, [theme, contrast, big]);
  await p.goto(`${BASE}${query}#/workspace`);
  await p.locator("#codeInput").waitFor();
  await p.locator("#navLanguagesBtn").click();
  await p.locator("#navLanguagesMenu").getByRole("button", { name: /^Python/ }).click();
  await p.locator("#codeInput").fill(CODE);
  return { ctx, p };
}
async function runAndExplain(p, { explain = true } = {}) {
  await p.locator("#runBtn").click();
  await p.locator("#runStatus[data-state='succeeded']").waitFor({ timeout: 60000 });
  const out = await p.locator("#runOutput").textContent();
  if (out !== "Hello!\nI can write code.\n") throw new Error(`unexpected output ${JSON.stringify(out)}`);
  if (explain) {
    await p.locator("#explainBtn").click();
    await p.locator("#detailView").waitFor();
  } else {
    await p.locator("#codeInput").evaluate((el) => { el.focus(); el.setSelectionRange(3, 3); });
  }
  await p.waitForTimeout(500);
}
const shot = (p, name, opts = {}) => p.screenshot({ path: `${R}/${name}.png`, ...opts });

for (const [name, o, explain] of [
  ["01-desktop-light-walkthrough", { theme: "light" }, true],
  ["02-desktop-light-live-meaning", { theme: "light" }, false],
  ["03-desktop-dark-walkthrough", { theme: "dark" }, true],
  ["04-desktop-dark-live-meaning", { theme: "dark" }, false],
  ["05-high-contrast-light", { theme: "light", contrast: "high" }, true],
  ["06-high-contrast-dark", { theme: "dark", contrast: "high" }, true],
  ["07-system-theme-device-light", { theme: "system", colorScheme: "light" }, true],
  ["08-forced-colours-active", { theme: "light", forcedColors: "active" }, true],
]) {
  const { ctx, p } = await open(o);
  await runAndExplain(p, { explain });
  await shot(p, name);
  await ctx.close();
}
// Narrow (viewport captures: a full-page capture repeats the fixed page
// wash at each viewport height, which a scrolled browser never shows) and
// enlarged text.
for (const [name, theme] of [["09-narrow-390-light", "light"], ["10-narrow-390-dark", "dark"]]) {
  const { ctx, p } = await open({ theme, viewport: { width: 390, height: 844 } });
  await runAndExplain(p, { explain: false });
  await p.locator("#outputDrawer").scrollIntoViewIfNeeded();
  await shot(p, `${name}-a-code-and-output`);
  await p.locator("#explainBtn").click();
  await p.locator("#detailView").waitFor();
  await p.waitForTimeout(400);
  await p.evaluate(() => scrollTo(0, 0));
  await shot(p, `${name}-b-walkthrough`);
  await ctx.close();
}
{
  const { ctx, p } = await open({ big: true, viewport: { width: 1280, height: 800 } });
  await runAndExplain(p);
  await shot(p, "11-enlarged-text-200pc");
  await ctx.close();
}
// Modes list, keyboard focus, then Normal after leaving.
{
  const { ctx, p } = await open({ theme: "light" });
  await runAndExplain(p);
  await p.locator("#navModesBtn").click();
  await p.locator('[data-nav-mode="kiddy"]').focus();
  await p.waitForTimeout(300);
  await shot(p, "12-modes-list-kid-palette-preview-focused");
  await p.locator('[data-nav-mode="normal"]').click();
  await p.waitForTimeout(500);
  if (await p.evaluate(() => document.documentElement.dataset.palette)) throw new Error("still kiddy");
  await shot(p, "13-normal-after-leaving-preview-same-code-and-output");
  await ctx.close();
}
{
  const { ctx, p } = await open({ theme: "light" });
  await p.locator("#explainBtn").focus();
  await p.keyboard.press("Shift+Tab");
  await p.keyboard.press("Tab");
  await p.waitForTimeout(200);
  await shot(p, "14-keyboard-focus-on-explain", { clip: { x: 0, y: 0, width: 1400, height: 260 } });
  await ctx.close();
}
// Home from a preview URL keeps its own colours.
{
  const ctx = await b.newContext({ viewport: { width: 1400, height: 900 }, reducedMotion: "reduce" });
  const p = await ctx.newPage();
  await p.addInitScript(() => { localStorage.setItem("iseecode.prefs.v1", JSON.stringify({ theme: "light" })); localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" })); });
  await p.goto(`${BASE}?palette=kiddy`);
  await p.waitForTimeout(1200);
  await shot(p, "15-home-from-preview-url-keeps-its-colours");
  await ctx.close();
}
await b.close();
