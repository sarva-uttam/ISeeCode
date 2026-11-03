// Kiddy Chat workspace with the real Python runtime (Pyodide): the whole
// pilot, "Let's make Python say hello!", through the real Run button and
// real output, mistakes and their recovery, a real runtime download
// failure, and Pause during a run. Listed in RUNTIME_SPECS.
import { test, expect } from "@playwright/test";
import { openKiddy, startLesson, advance, atStep, tap, bubbles, cue, control, characters, layer, tip, isBright, FINAL } from "./kiddy-chat-helpers.mjs";

test.describe.configure({ mode: "default", timeout: 300000 });

const output = (page) => page.locator("#runOutput");

async function toRunStep(page) {
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "code.write");
  await control(page, "example").click();
  await advance(page, "run.press");
}

async function run(page) {
  // The real Run button, clicked where it is on screen: the attention layer
  // takes no clicks.
  const box = await page.locator("#runBtn").boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.locator(FINAL).waitFor({ timeout: 90000 });
}

test("the whole pilot with real Python: introduction, Run, real Output, a changed message, the learner's own, finish", async ({ page }) => {
  await toRunStep(page);
  // Run is introduced with a tip on the real button before it is needed.
  await expect(tip(page)).toContainText("Run");
  expect(await isBright(page, "#runBtn")).toBe(true);
  await expect(page.locator("#runBtn")).toHaveClass(/kiddy-target/);
  // Nothing is shown as output before Python produces it.
  await expect(output(page)).toHaveCount(0);
  await run(page);
  await atStep(page, "run.output");
  await expect(output(page)).toHaveText("Hello!");
  await expect(bubbles(page).locator(".kbubble-output")).toHaveText("Hello!");
  expect(await isBright(page, "#outputDrawer")).toBe(true);

  // The change: Bloo's suggestion is only an example; any new message works.
  await advance(page, "change.task");
  await run(page);
  await atStep(page, "fix.same-output");
  await page.locator("#codeInput").fill('print("Woof woof!")');
  await run(page);
  await atStep(page, "change.result");
  await expect(output(page)).toHaveText("Woof woof!");
  await expect(bubbles(page).locator(".kbubble-output").last()).toHaveText("Woof woof!");

  // The learner's own turn: another message, with an apostrophe and curly
  // quotation marks inside it (message text, not mistakes).
  await advance(page, "own.task");
  // The learner's turn: tapping the conversation can't skip it.
  for (let i = 0; i < 3; i += 1) await page.locator("#kiddyCueText").click();
  await expect(cue(page)).toHaveAttribute("data-kind", "task");
  await atStep(page, "own.task");
  await page.locator("#codeInput").fill("print(\"It's Bloo's “turn”!\")");
  await run(page);
  await atStep(page, "own.result");
  await expect(output(page)).toHaveText("It's Bloo's “turn”!");
  await advance(page, "close.recap");
  await expect(bubbles(page)).toContainText("You wrote an instruction, ran it, and saw your message in Output.");
  // The last tap of the recap finishes the lesson.
  await expect(cue(page)).toContainText("Tap here to finish the lesson");
  await tap(page);
  // The lesson is over: no characters or dimming; the code and the real
  // output stay.
  await expect(characters(page)).toHaveCount(0);
  await expect(layer(page)).toBeHidden();
  await expect(page.locator("#codeInput")).toHaveValue("print(\"It's Bloo's “turn”!\")");
  await expect(output(page)).toHaveText("It's Bloo's “turn”!");
  await expect(page.locator(".kchat-status")).toContainText("Lesson finished");
});

test("mistakes get specific help, Python's real error stays in Output, and fixing them continues the lesson", async ({ page }) => {
  await toRunStep(page);
  for (const [code, step, error] of [
    ['print("Hello!)', "fix.no-end-quote", "SyntaxError"],
    ['print("Hello!"', "fix.no-close-paren", "SyntaxError"],
    ["print(Hello!)", "fix.no-quotes", "SyntaxError"],
    ["print(“Hello!”)", "fix.curly-quotes", "SyntaxError"],
  ]) {
    await page.locator("#codeInput").fill(code);
    await run(page);
    await atStep(page, step);
    await expect(page.locator("#runStatus")).toContainText(error);
    // The lesson didn't touch the code.
    await expect(page.locator("#codeInput")).toHaveValue(code);
  }
  await page.locator("#codeInput").fill('print("Hello!")');
  await run(page);
  await atStep(page, "run.output");
});

test("code beyond the lesson runs normally and is described honestly", async ({ page }) => {
  await toRunStep(page);
  await page.locator("#codeInput").fill('name = "Sam"\nprint(name)');
  await run(page);
  await atStep(page, "fix.outside-scope");
  await expect(output(page)).toHaveText("Sam");
  await expect(bubbles(page)).toContainText("later lesson");
});

test("a runtime that can't download is not the learner's mistake; Run again recovers", async ({ page }) => {
  const wasm = "**/ui/vendor/pyodide/pyodide-capped.asm.wasm";
  await page.route(wasm, (route) => route.fulfill({ status: 404, body: "missing" }));
  await toRunStep(page);
  await run(page);
  await atStep(page, "system.load-failed");
  await expect(bubbles(page)).toContainText("not your mistake");
  await page.unroute(wasm);
  await run(page);
  await atStep(page, "run.output");
  await expect(output(page)).toHaveText("Hello!");
});

test("Pause during a run: the run finishes, its result doesn't move the lesson, and no overlay is left", async ({ page }) => {
  await toRunStep(page);
  await page.locator("#runBtn").click();
  await control(page, "pause").click();
  await expect(layer(page)).toBeHidden();
  await page.locator(FINAL).waitFor({ timeout: 90000 });
  await expect(output(page)).toHaveText("Hello!");
  await expect(bubbles(page)).not.toHaveAttribute("data-beat", "run.output");
  await control(page, "resume").click();
  await expect(layer(page)).toBeVisible();
  await expect(bubbles(page)).not.toHaveAttribute("data-beat", "run.output");
  await run(page);
  await atStep(page, "run.output");
  // Exit right after: nothing is stranded.
  await control(page, "exit").click();
  await expect(layer(page)).toBeHidden();
  await expect(tip(page)).toBeHidden();
  await expect(page.locator(".kiddy-target")).toHaveCount(0);
});

test("another tab's run is not interrupted silently by starting the lesson", async ({ page }) => {
  await openKiddy(page);
  await page.locator("#navLanguagesBtn").click();
  await page.locator("#navLanguagesMenu").getByRole("button", { name: /^Python/ }).click();
  await page.locator("#codeInput").fill("import time\nwhile True:\n    time.sleep(0.05)");
  await page.locator("#runBtn").click();
  await expect(page.locator("#runBtn")).toHaveText("Stop", { timeout: 90000 });
  page.once("dialog", (d) => d.dismiss());
  await page.locator("#kiddyLearnBtn").click();
  await page.locator("#kiddyStartBtn").click();
  await expect(characters(page)).toHaveCount(0);
  await expect(page.locator("#runBtn")).toHaveText("Stop");
  await page.locator("#runBtn").click();
});
