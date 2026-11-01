// Kiddy K3: the "Make your code say hello" lesson with the app's real
// Python (Pyodide), in Chromium and Firefox: the whole lesson, recovery
// from real Python errors, a really blocked runtime download, Pause during
// a real run, a result for code that changed while it ran, and another
// program already running. Listed in RUNTIME_SPECS.
import { test, expect } from "@playwright/test";
import { openKiddy, startLesson, advance, atStep, press, action, captions, recovery, strip, FINAL, allStorage } from "./kiddy-lesson-helpers.mjs";
import { selectLanguage } from "./helpers.mjs";

test.describe.configure({ mode: "default", timeout: 300000 });

const editor = (page) => page.locator("#codeInput");
const output = (page) => page.locator("#runOutput");
const undo = (page) => page.keyboard.press("ControlOrMeta+z");
const redo = (page) => page.keyboard.press("ControlOrMeta+Shift+z");

async function run(page) {
  await expect(page.locator("#runBtn")).toHaveText("Run");
  await page.locator("#runBtn").click();
  await page.locator(FINAL).waitFor({ timeout: 90000 });
}

test("the whole lesson: demonstration, guided change, prediction, independent messages and finish, with real Python", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await openKiddy(page);
  const storedBefore = Object.keys(await allStorage(page));
  await startLesson(page);
  await expect(page.locator(".doc-item.is-active")).toContainText("Say hello");
  await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("Python");
  await advance(page, "demo.type");
  await expect(editor(page)).toHaveValue("");
  await press(page, "demo");
  await expect(editor(page)).toHaveValue('print("Hello!")');
  // One undo step, and back.
  await editor(page).focus();
  await undo(page);
  await expect(editor(page)).toHaveValue("");
  await redo(page);
  await expect(editor(page)).toHaveValue('print("Hello!")');
  await advance(page, "demo.explain");
  // Explain describes; nothing has run.
  await press(page, "demo");
  await expect(page.locator("#detailView")).toBeVisible();
  await expect(page.locator("#detailView")).toContainText("It did not run it.");
  await expect(page.locator("#runStatus")).toHaveCount(0);
  await atStep(page, "demo.explain", 1);
  await expect(captions(page)).toContainText("Output is still empty");
  await press(page, "continue");
  await atStep(page, "demo.run", 0);
  await press(page, "demo");
  await atStep(page, "demo.run", 1);
  await expect(output(page)).toHaveText("Hello!\n");
  await expect(captions(page)).toContainText("It says Hello!");
  await advance(page, "guided.change");
  // The learner's own message.
  await editor(page).fill('print("Hi, I am Sam!")');
  await atStep(page, "guided.run");
  await run(page);
  await atStep(page, "guided.result");
  await expect(output(page)).toHaveText("Hi, I am Sam!\n");
  await expect(captions(page)).toContainText("It shows your new message");
  await press(page, "continue");
  // The prediction: the change is the teacher's, undoable; the button records nothing.
  await atStep(page, "predict.message", 0);
  await press(page, "demo");
  await expect(editor(page)).toHaveValue('print("I like cats!")');
  await editor(page).focus();
  await undo(page);
  await expect(editor(page)).toHaveValue('print("Hi, I am Sam!")');
  await redo(page);
  await expect(editor(page)).toHaveValue('print("I like cats!")');
  await expect(captions(page)).toContainText("what do you think Output will show?");
  await press(page, "ready");
  await atStep(page, "predict.message", 2);
  await run(page);
  await atStep(page, "predict.check");
  await expect(output(page)).toHaveText("I like cats!\n");
  await press(page, "continue");
  await atStep(page, "predict.explain");
  const shown = await page.locator("#outputContent").innerHTML();
  await page.locator("#explainBtn").click();
  await atStep(page, "predict.explain-check");
  expect(await page.locator("#outputContent").innerHTML()).toBe(shown);
  await press(page, "continue");
  // Independent: different messages are all accepted as what they are.
  await atStep(page, "own.task");
  await editor(page).fill('print("Moo!")');
  await run(page);
  await atStep(page, "own.result");
  await expect(output(page)).toHaveText("Moo!\n");
  for (const [code, out] of [['print("Quack quack!")\nprint("Quack!")', "Quack quack!\nQuack!\n"], ["print('Roar, I\\'m a lion!')", "Roar, I'm a lion!\n"]]) {
    await editor(page).fill(code);
    await run(page);
    await expect(output(page)).toHaveText(out);
    await expect(recovery(page)).toHaveCount(0);
  }
  await advance(page, "finish.next");
  await press(page, "keep-coding");
  await expect(strip(page)).toBeHidden();
  await expect(page.locator("#editorStatus")).toContainText("Your code is still in the “Say hello” tab");
  await expect(editor(page)).toHaveValue("print('Roar, I\\'m a lion!')");
  // Only the existing stores were written: no lesson progress or answers.
  const after = await allStorage(page);
  expect(Object.keys(after).filter((k) => !storedBefore.includes(k))).toEqual(["iseecode.documents.v1"]);
  expect(JSON.stringify(after)).not.toMatch(/predict|lesson|arrive\.|own\.task/);
  expect(errors).toEqual([]);
});

test("mistakes are recognised from the code and real Python errors; help, Bring back and Show me are undoable", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "guided.change");
  const cases = [
    ['print("Hello!)', "fix.no-end-quote", "SyntaxError"],
    ['Print("Hi")', "fix.capital-print", "NameError"],
    ["print(“Hi”)", "fix.curly-quotes", "SyntaxError"],
    ["print(Hi)", "fix.no-quotes", "NameError"],
    ['print("Hi"))', "fix.unknown-shape", "SyntaxError"],
  ];
  for (const [code, fix, error] of cases) {
    await editor(page).fill(code);
    await expect(recovery(page)).toHaveAttribute("data-recovery", fix);
    await run(page);
    await expect(page.locator("#runStatus")).toContainText(error);
    await expect(recovery(page)).toHaveAttribute("data-recovery", fix);
    await atStep(page, "guided.change");
  }
  // The same message as before: the lesson says what Output shows.
  await editor(page).fill('print("Hello!")');
  await run(page);
  await expect(recovery(page)).toHaveAttribute("data-recovery", "fix.same-output");
  // Empty: Bring back my code, as one undo step.
  await editor(page).fill("");
  await expect(recovery(page)).toHaveAttribute("data-recovery", "fix.empty");
  await press(page, "bring-back");
  await expect(editor(page)).toHaveValue('print("Hello!")');
  await editor(page).focus();
  await undo(page);
  await expect(editor(page)).toHaveValue("");
  await redo(page);
  await expect(editor(page)).toHaveValue('print("Hello!")');
  // Help, one rung at a time, ending with Show me.
  for (let i = 0; i < 3; i += 1) await press(page, "help");
  await expect(action(page, "show-me")).toBeVisible();
  await expect(page.locator("#lessonDesc-show-me")).toContainText("undo");
  await press(page, "show-me");
  await expect(editor(page)).toHaveValue('print("Hi there!")');
  await atStep(page, "guided.run");
  // An apostrophe inside the message is message text, not a mistake.
  await editor(page).fill('print("It\'s me!")');
  await page.waitForTimeout(2300);
  await expect(recovery(page)).toHaveCount(0);
  await run(page);
  await atStep(page, "guided.result");
  await expect(output(page)).toHaveText("It's me!\n");
});

test("a blocked Python download is a system problem, not the child's mistake; Run tries again", async ({ page }) => {
  await openKiddy(page);
  const wasm = "**/ui/vendor/pyodide/pyodide-capped.asm.wasm";
  await page.route(wasm, (route) => route.fulfill({ status: 404, body: "missing" }));
  await startLesson(page);
  await advance(page, "demo.run");
  await press(page, "demo");
  await expect(recovery(page)).toHaveAttribute("data-recovery", "system.load-failed", { timeout: 60000 });
  await expect(recovery(page)).toContainText("That is not your mistake");
  // The demonstration had its one press; the retry is the real Run.
  await expect(action(page, "demo")).toHaveCount(0);
  await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "load-failure");
  await atStep(page, "demo.run", 0);
  await page.unroute(wasm);
  await run(page);
  await atStep(page, "demo.run", 1);
  await expect(output(page)).toHaveText("Hello!\n");
});

test("Pause during a real run: the run finishes, the lesson stays; a result for changed code doesn't count", async ({ page }) => {
  await openKiddy(page);
  await startLesson(page);
  await advance(page, "demo.run");
  await press(page, "demo");
  await press(page, "pause");
  await page.locator(FINAL).waitFor({ timeout: 90000 });
  await expect(output(page)).toHaveText("Hello!\n");
  await atStep(page, "demo.run", 0);
  await expect(strip(page).locator(".guide-paused")).toBeVisible();
  await press(page, "resume");
  await expect(strip(page).locator(".guide-note")).toHaveText("Press Run to run the example.");
  await run(page);
  await atStep(page, "demo.run", 1);
  await advance(page, "guided.change");
  await editor(page).fill('print("Hi!")');
  await atStep(page, "guided.run");
  // Code that takes a moment, changed while it runs.
  await editor(page).fill('import time\ntime.sleep(1.5)\nprint("Hi!")');
  await expect(page.locator("#runBtn")).toHaveText("Run");
  await page.locator("#runBtn").click();
  await expect(page.locator("#runStatus[data-state='running']")).toBeAttached({ timeout: 60000 });
  await editor(page).fill('print("Hi again!")');
  await page.locator(FINAL).waitFor({ timeout: 60000 });
  await expect(strip(page).locator(".guide-note")).toContainText("changed while it was running");
  await atStep(page, "guided.run");
  await run(page);
  await atStep(page, "guided.result");
  await expect(output(page)).toHaveText("Hi again!\n");
});

test("starting the lesson while another program runs asks first; Cancel keeps that program running", async ({ page }) => {
  await openKiddy(page);
  await selectLanguage(page, "Python");
  await editor(page).fill('import time\nfor i in range(40):\n    time.sleep(0.1)\nprint("done")');
  await page.locator("#runBtn").click();
  await expect(page.locator("#runStatus[data-state='running']")).toBeAttached({ timeout: 60000 });
  const messages = [];
  page.once("dialog", (d) => { messages.push(d.message()); d.dismiss(); });
  await page.locator("#kiddyStartBtn").click();
  await expect.poll(() => messages.length).toBe(1);
  expect(messages[0]).toMatch(/A program is running in “Untitled 1”/);
  await expect(page.locator(".doc-item")).toHaveCount(1);
  await expect(strip(page)).toBeHidden();
  await expect(page.locator("#runBtn")).toHaveText("Stop");
  page.once("dialog", (d) => d.accept());
  await page.locator("#kiddyStartBtn").click();
  await atStep(page, "arrive.welcome");
  await expect(page.locator(".doc-item")).toHaveCount(2);
  await expect(page.locator("#runBtn")).toHaveText("Run");
  // The first document keeps its code; its run was stopped, as switching tabs does.
  await page.locator(".doc-tab").first().click();
  await expect(editor(page)).toHaveValue('import time\nfor i in range(40):\n    time.sleep(0.1)\nprint("done")');
  await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "interrupted");
});
