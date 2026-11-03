// Review evidence for the navigation, language and Kiddy idle-screen
// checkpoint (3 November 2026): real screenshots of the running app.
// Needs a running server (node scripts/serve.mjs).
//   node scripts/interface-checkpoint-screens.mjs <out-dir> [base-url]
// CHROMIUM_PATH picks the browser.
import { chromium } from "playwright";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const out = process.argv[2];
const base = process.argv[3] || "http://127.0.0.1:4173";
if (!out) throw new Error("usage: node scripts/interface-checkpoint-screens.mjs <out-dir> [base-url]");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });

const SAMPLES = {
  python: 'name = "Ada"\nage = 36\nif age > 18:\n    print("Hello,", name)',
  javascript: 'const name = "Ada";\nlet age = 36;\nif (age > 18) {\n  console.log("Hello, " + name);\n}',
  csharp: 'using System;\n\nstring name = "Ada";\nint age = 36;\nif (age > 18)\n{\n    Console.WriteLine("Hello, " + name);\n}',
  cpp: '#include <iostream>\n\nint main() {\n    int age = 36;\n    if (age > 18) {\n        std::cout << "Hello" << std::endl;\n    }\n    return 0;\n}',
};
const LABEL = { python: "Python", javascript: "JavaScript", csharp: "C#", cpp: "C++" };

async function open({ theme = "light", contrast = "standard", motion = "reduce", width = 1366, height = 768, path = "/#/workspace", media = null } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: motion === "reduce" ? "reduce" : "no-preference" });
  const page = await context.newPage();
  await page.addInitScript(({ prefs, media }) => {
    if (media) window.__iseecodeKiddyScene = media;
    if (window.top !== window || sessionStorage.getItem("__seeded")) return;
    localStorage.clear();
    localStorage.setItem("iseecode.prefs.v1", JSON.stringify(prefs));
    localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
    sessionStorage.setItem("__seeded", "1");
  }, { prefs: { theme, contrast, motion }, media });
  await page.goto(`${base}${path}`);
  await page.waitForSelector("#codeInput", { state: "attached" });
  await page.waitForTimeout(500);
  return { context, page };
}

const shot = (page, name, options = {}) => page.screenshot({ path: join(out, `${name}.png`), ...options });
async function chooseLanguage(page, id) {
  await page.click("#navLanguagesBtn");
  await page.locator("#navLanguagesMenu").getByRole("button", { name: new RegExp(`^${LABEL[id].replace(/[+#]/g, "\\$&")}`) }).click();
  await page.waitForTimeout(150);
}

// 01: the Normal header, then with Modes open.
{
  const { context, page } = await open();
  await shot(page, "01a-normal-header", { clip: { x: 0, y: 0, width: 1366, height: 80 } });
  await page.click("#navModesBtn");
  await page.waitForTimeout(150);
  await shot(page, "01b-normal-header-modes-open", { clip: { x: 566, y: 0, width: 800, height: 300 } });
  await page.keyboard.press("Escape");
  await page.locator("#navModesBtn").focus();
  await page.keyboard.press("Tab");
  await shot(page, "01c-settings-keyboard-focus", { clip: { x: 966, y: 0, width: 400, height: 80 } });
  await context.close();
}

// 02: each language's accent in the workspace, with matching code.
for (const theme of ["light", "dark"]) {
  const { context, page } = await open({ theme });
  for (const id of ["python", "javascript", "csharp", "cpp"]) {
    await chooseLanguage(page, id);
    await page.locator("#codeInput").fill(SAMPLES[id]);
    await page.locator("#codeInput").evaluate((el) => { el.focus(); el.setSelectionRange(5, 5); document.dispatchEvent(new Event("selectionchange")); });
    await page.click("#explainBtn");
    await page.waitForTimeout(400);
    await shot(page, `02-${theme}-accent-${id}`);
  }
  await context.close();
}

// 03: Lessons, Python lesson 5 → JavaScript, which opens at lesson 1.
{
  const { context, page } = await open();
  await chooseLanguage(page, "python");
  await page.getByRole("button", { name: "Lessons", exact: true }).click();
  await page.locator("#lessonList").getByRole("button", { name: /^Conditions/ }).click();
  await page.waitForTimeout(300);
  await page.evaluate(() => window.scrollTo(0, 500));
  await page.waitForTimeout(200);
  await shot(page, "03a-lessons-python-lesson-5");
  await chooseLanguage(page, "javascript");
  await page.waitForTimeout(300);
  await shot(page, "03b-lessons-javascript-opens-at-lesson-1");
  await page.goBack();
  await page.waitForTimeout(300);
  await shot(page, "03c-lessons-back-restores-python-lesson-5");
  await page.goForward();
  await chooseLanguage(page, "csharp");
  await page.waitForTimeout(300);
  await shot(page, "03d-lessons-csharp-accent");
  await context.close();
}

// 04–06: Kiddy idle Chat, the catalogue, an active lesson, after exit.
{
  const { context, page } = await open({ path: "/?palette=kiddy#/workspace" });
  await page.locator("#codeInput").fill('print("my code")');
  await shot(page, "04a-kiddy-idle-chat");
  await shot(page, "04b-kiddy-header", { clip: { x: 0, y: 0, width: 1366, height: 80 } });
  await page.click("#kiddyLearnBtn");
  await page.waitForTimeout(200);
  await shot(page, "05a-kiddy-catalogue-python");
  await page.locator(".kcat-language", { hasText: "JavaScript" }).click();
  await page.waitForTimeout(150);
  await shot(page, "05b-kiddy-catalogue-javascript-none-yet");
  await page.locator(".kcat-language", { hasText: "Python" }).click();
  await page.click("#kiddyStartBtn");
  await page.waitForSelector("#kiddyThread .kbubble");
  await page.waitForTimeout(400);
  await shot(page, "06a-active-lesson-replaces-idle-scene");
  await page.click('#kiddyLesson [data-action="exit"]');
  await page.waitForTimeout(300);
  await page.locator(".doc-tab").first().click();
  await page.waitForTimeout(200);
  await shot(page, "06b-after-exit-idle-scene-code-kept");
  await page.getByRole("tab", { name: "Summary" }).click();
  await page.waitForTimeout(200);
  await shot(page, "06c-summary-separate-from-the-scene");
  await context.close();
}

// 07: phone and enlarged text.
{
  const { context, page } = await open({ width: 390, height: 844 });
  await shot(page, "07a-phone-normal-header", { clip: { x: 0, y: 0, width: 390, height: 200 } });
  await page.click("#navModesBtn");
  await page.waitForTimeout(150);
  await shot(page, "07b-phone-modes-open", { clip: { x: 0, y: 0, width: 390, height: 400 } });
  await context.close();
}
{
  const { context, page } = await open({ width: 390, height: 844, path: "/?palette=kiddy#/workspace" });
  await page.locator("#kiddyScene").scrollIntoViewIfNeeded();
  await shot(page, "07c-phone-kiddy-idle-chat");
  await page.click("#kiddyLearnBtn");
  await page.waitForTimeout(200);
  await page.locator("#kiddyCatalogue").scrollIntoViewIfNeeded();
  await shot(page, "07d-phone-kiddy-catalogue");
  await context.close();
}
for (const [name, path] of [["08a-enlarged-text-normal", "/#/workspace"], ["08b-enlarged-text-kiddy-idle", "/?palette=kiddy#/workspace"]]) {
  const { context, page } = await open({ width: 1280, height: 800, path });
  await page.evaluate(() => (document.documentElement.style.fontSize = "32px"));
  await page.waitForTimeout(300);
  await shot(page, name);
  await context.close();
}

// 09: Dark, high contrast and reduced motion.
{
  const { context, page } = await open({ theme: "dark", path: "/?palette=kiddy#/workspace" });
  await shot(page, "09a-dark-kiddy-idle-chat");
  await page.click("#kiddyLearnBtn");
  await page.waitForTimeout(200);
  await shot(page, "09b-dark-kiddy-catalogue");
  await context.close();
}
{
  const { context, page } = await open({ theme: "light", contrast: "high" });
  await chooseLanguage(page, "javascript");
  await page.locator("#codeInput").fill(SAMPLES.javascript);
  await shot(page, "09c-high-contrast-normal-no-decorative-accent");
  await context.close();
}
// Reduced motion with media supplied (the owner's real walker still stands
// in as the test poster; it is NOT the pending scene artwork).
{
  const { context, page } = await open({ motion: "reduce", path: "/?palette=kiddy#/workspace", media: { video: "assets/kid/walker/idle.webm", poster: "assets/kid/walker/idle.png" } });
  await shot(page, "09d-reduced-motion-still-fallback-test-media");
  await context.close();
}

await browser.close();
console.log(`screenshots in ${out}`);
