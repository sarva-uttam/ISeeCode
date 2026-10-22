// INTERACTIVE-INPUT: a Python program asks for input in Output while it
// runs; the learner answers there and the same execution continues (Pyodide's
// run_sync over WebAssembly JSPI: no replay, no change to the source, no
// shared memory). Answers are bound to their run and question, within the
// run's 64 KiB budget; waiting doesn't use the 2-second execution allowance,
// which still holds across questions; an unanswered question ends the run
// after the inactivity limit. The answered runs print exactly what native
// CPython prints with the same lines piped in (the same fixture is checked
// natively by Tests/unit/program-input-native.test.mjs). Chromium and
// Firefox, with the shipped runtime and the real sandbox.
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { freshPage, selectLanguage, fillProgramInput, openOutput } from "./helpers.mjs";
import { PYTHON_INPUT_CASES, PYTHON_INTERACTIVE_CASES } from "../fixtures/program-input-cases.mjs";

const status = (page) => page.locator("#runStatus");
const field = (page) => page.getByRole("textbox", { name: "Your answer" });
const finished = (page) => expect(status(page)).not.toHaveAttribute("data-state", /^(starting|loading|running|preparing|waiting)$/, { timeout: 90000 });

// The program's own output on screen (answers and the end-of-input marker
// are shown too, but marked as the learner's).
const programOutput = (page) => page.locator("#runOutput").evaluate((pre) => [...pre.children].filter((s) => s.dataset.stream === "stdout").map((s) => s.textContent).join(""));

async function start(page, code) {
  await page.locator("#codeInput").fill(code);
  await page.locator("#runBtn").click();
}

async function answer(page, text) {
  await expect(field(page)).toBeEditable({ timeout: 90000 });
  await field(page).fill(text);
  await field(page).press("Enter");
}

async function endInput(page) {
  await expect(field(page)).toBeEditable({ timeout: 90000 });
  await page.getByRole("button", { name: "End input" }).click();
}

// Runs a case through the app's Python runner (the same sandbox and frame
// as Run), answering each question in order, then End input if the case
// says so; returns the program's stdout and how it ended.
async function runCase(page, c) {
  return page.evaluate(async ({ source, answers, end }) => {
    const runner = window.__iseecode.runners.python;
    const queue = [...answers];
    const result = await runner.run(source, {
      input: null,
      onInputRequest: (q) => {
        if (queue.length) q.answer(queue.shift());
        else if (end) q.end();
      },
    });
    return { status: result.status, error: result.failure ? result.failure.name || null : null, stdout: result.output.filter((o) => o.stream === "stdout").map((o) => o.text).join("") };
  }, c);
}

test.describe("Python: answering while the program runs", () => {
  test.beforeEach(async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
  });

  test("the question shows, the answer field waits, Enter continues the same run; answers are marked as yours", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await start(page, 'name = input("Name? ")\nprint("Hello,", name)\nage = int(input("Age? "))\nprint("Next year you will be", age + 1)');
    // The prompt is on screen before the program waits for the answer.
    await expect(field(page)).toBeEditable({ timeout: 90000 });
    await expect(page.locator("#runOutput")).toHaveText("Name? ");
    await expect(status(page)).toHaveText("Waiting for your answer");
    await expect(page.locator("#outputSummary")).toHaveCount(1);
    // Run had focus, so the field takes it; Stop stays available.
    await expect(field(page)).toBeFocused();
    await expect(page.locator("#runBtn")).toHaveText(/Stop/);
    await expect(page.getByRole("button", { name: "End input" })).toBeVisible();
    await page.keyboard.type("Ana");
    await page.keyboard.press("Enter");
    // The same run continues: it printed with the answer and asks again.
    await expect(page.locator("#runOutput")).toHaveText("Name? Ana\nHello, Ana\nAge? ", { timeout: 30000 });
    await expect(field(page)).toBeFocused();
    await page.keyboard.type("12");
    await page.keyboard.press("Enter");
    await finished(page);
    await expect(status(page)).toHaveText("Finished.");
    await expect(page.locator("#runOutput")).toHaveText("Name? Ana\nHello, Ana\nAge? 12\nNext year you will be 13\n");
    expect(await programOutput(page)).toBe("Name? Hello, Ana\nAge? Next year you will be 13\n");
    // Answers are the learner's: bold and coloured, and said so.
    const echo = page.locator("#runOutput .run-answer-echo");
    await expect(echo).toHaveText(["Ana\n", "12\n"]);
    expect(Number(await echo.first().evaluate((el) => getComputedStyle(el).fontWeight))).toBeGreaterThanOrEqual(700);
    await expect(page.locator(".run-input")).toHaveText("You gave 2 answers while the program ran. Your answers are shown in bold in the output; they are not part of what the program printed.");
    await expect(page.locator(".run-meta")).toContainText("Time spent waiting for your answers isn't counted.");
    // The form is gone once the run has ended; the output stays read-only
    // and selectable.
    await expect(field(page)).toHaveCount(0);
    expect(await page.locator("#runOutput").evaluate((pre) => [pre.isContentEditable, getComputedStyle(pre).userSelect])).toEqual([false, "auto"]);
    expect(errors).toEqual([]);
  });

  for (const c of PYTHON_INTERACTIVE_CASES) {
    test(`native CPython behaviour: ${c.id}`, async ({ page }) => {
      const r = await runCase(page, c);
      expect(r.stdout).toBe(c.stdout);
      expect(r.status).toBe(c.error ? "runtime" : "succeeded");
      expect(r.error).toBe(c.error);
    });
  }

  test("the advance-input cases, answered one line at a time, print exactly the same", async ({ page }) => {
    // Every native-checked case whose input is whole lines (Enter can't type
    // a carriage return, and an answer always ends its line).
    const cases = PYTHON_INPUT_CASES.filter((c) => !c.input.includes("\r") && (c.input === "" || c.input.endsWith("\n")));
    expect(cases.length).toBeGreaterThanOrEqual(8);
    for (const c of cases) {
      const answers = c.input === "" ? [] : c.input.slice(0, -1).split("\n");
      const r = await runCase(page, { source: c.source, answers, end: true });
      expect(r.stdout, c.id).toBe(c.stdout);
      expect(r.error, c.id).toBe(c.error);
    }
  });

  test("an empty answer is a blank line; End input is end of input; Unicode is kept", async ({ page }) => {
    await start(page, 'import sys\nprint(repr(input()))\nprint(repr(input()))\nprint(repr(sys.stdin.read()))');
    await answer(page, "");
    await answer(page, "héllo 😀");
    await endInput(page);
    await finished(page);
    expect(await programOutput(page)).toBe("''\n'héllo 😀'\n''\n");
    await expect(page.locator("#runOutput .run-answer-end")).toHaveText("(end of input)\n");
    await expect(page.locator(".run-input")).toContainText("You gave 2 answers while the program ran, then ended the input.");
    // input() after End input: EOFError, explained.
    await start(page, 'input("A? ")\ninput("B? ")');
    await endInput(page);
    await finished(page);
    await expect(status(page)).toContainText("EOFError");
    await expect(page.locator(".run-hint")).toContainText("after you pressed End input");
  });

  test("Stop while waiting ends the run; a late answer can't reach it; the next run is fresh and works", async ({ page }) => {
    await start(page, 'secret = 42\nname = input("Name? ")\nprint("never")');
    await expect(field(page)).toBeEditable({ timeout: 90000 });
    await page.locator("#runBtn").click();
    await finished(page);
    await expect(status(page)).toHaveText("Stopped by you.");
    await expect(field(page)).toHaveCount(0);
    await expect(page.locator("#runOutput")).toHaveText("Name? ");
    // A late answer, through the runner itself, is refused.
    const late = await page.evaluate(async () => {
      const runner = window.__iseecode.runners.python;
      let question = null;
      const running = runner.run('input("Q? ")\nprint("got it")', { input: null, onInputRequest: (q) => (question = q) });
      while (!question) await new Promise((r) => setTimeout(r, 50));
      runner.cancel();
      const result = await running;
      return { status: result.status, late: await question.answer("too late"), end: await question.end() };
    });
    expect(late).toEqual({ status: "cancelled", late: { ok: false, reason: "stale" }, end: { ok: false, reason: "stale" } });
    // Fresh state and recovery.
    await start(page, 'print("secret" in dir())\nprint(input("Again? "))');
    await answer(page, "yes");
    await finished(page);
    expect(await programOutput(page)).toBe("False\nAgain? yes\n");
  });

  test("each answer is for one question: duplicates and other runs' answers are refused", async ({ page }) => {
    const r = await page.evaluate(async () => {
      const runner = window.__iseecode.runners.python;
      const log = [];
      const result = await runner.run('a = input()\nb = input()\nprint(a, b)', {
        input: null,
        onInputRequest: async (q) => {
          log.push(["asked", q.requestId]);
          log.push(["first", await q.answer(`answer ${q.requestId}`)]);
          log.push(["again", await q.answer("duplicate")]);
          log.push(["end", await q.end()]);
        },
      });
      return { log, stdout: result.output.map((o) => o.text).join("") };
    });
    expect(r.stdout).toBe("answer 1 answer 2\n");
    expect(r.log).toEqual([
      ["asked", 1], ["first", { ok: true, usedBytes: 9 }], ["again", { ok: false, reason: "stale" }], ["end", { ok: false, reason: "stale" }],
      ["asked", 2], ["first", { ok: true, usedBytes: 18 }], ["again", { ok: false, reason: "stale" }], ["end", { ok: false, reason: "stale" }],
    ]);
  });

  test("waiting isn't counted; running is, across questions; an endless loop after an answer is stopped", async ({ page }) => {
    // Three seconds of waiting: more than the 2-second allowance, not used.
    await start(page, 'a = input("A? ")\nb = input("B? ")\nprint(a + b)');
    await expect(field(page)).toBeEditable({ timeout: 90000 });
    await page.waitForTimeout(1600);
    await answer(page, "x");
    await expect(field(page)).toBeEditable({ timeout: 30000 });
    await page.waitForTimeout(1600);
    await answer(page, "y");
    await finished(page);
    await expect(status(page)).toHaveText("Finished.");
    expect(await programOutput(page)).toBe("A? B? xy\n");
    const ran = Number(/ran for (\d+) ms/.exec(await page.locator(".run-meta").textContent())[1]);
    expect(ran).toBeLessThan(1000);
    // Running time adds up across questions: 0.7 s, then 0.7 s, then 0.7 s
    // more is over 2 s in total, so the third stretch is stopped.
    await start(page, 'import time\ndef busy():\n    t = time.time()\n    while time.time() - t < 0.7:\n        pass\nbusy()\ninput("1? ")\nbusy()\ninput("2? ")\nbusy()\nprint("not reached")');
    await answer(page, "a");
    await answer(page, "b");
    await finished(page);
    await expect(status(page)).toContainText("ran for more than 2 seconds");
    // An endless loop after an answer.
    await start(page, 'input("Go? ")\nwhile True:\n    pass');
    await answer(page, "go");
    await finished(page);
    await expect(status(page)).toContainText("ran for more than 2 seconds");
  });

  test("the 64 KiB input budget covers all of a run's answers; an over-long answer is refused, not cut", async ({ page }) => {
    await start(page, 'n = 0\nwhile True:\n    try:\n        n += len(input())\n    except EOFError:\n        break\nprint(n)');
    // 65,000 characters + its line break, then 600: 65,602 bytes, too many.
    await answer(page, "a".repeat(65000));
    await expect(field(page)).toBeEditable({ timeout: 30000 });
    await answer(page, "b".repeat(600));
    await expect(page.locator(".run-answer-problem")).toHaveText("This answer would take the run over its input limit (64 KiB for all answers together). Shorten it, or press End input.");
    await expect(field(page)).toHaveValue("b".repeat(600));
    await expect(status(page)).toHaveText("Waiting for your answer");
    // A shorter one still fits (65,001 + 535 = 65,536 bytes exactly).
    await answer(page, "c".repeat(534));
    await endInput(page);
    await finished(page);
    expect(await programOutput(page)).toBe("65534\n");
  });

  test("an unanswered question ends the run after the inactivity limit", async ({ page }) => {
    const r = await page.evaluate(async () => {
      const { createPythonRunner } = await import("/ui/js/run/pythonRunner.js");
      const { PYTHON_RUN_LIMITS } = await import("/ui/js/run/runtimeManifest.js");
      // The app's limit is 10 minutes; a runner with 1.5 s shows the rule.
      const runner = createPythonRunner({ limits: { ...PYTHON_RUN_LIMITS, inputIdleMs: 1500 } });
      try {
        const asked = [];
        const result = await runner.run('input("Still there? ")\nprint("no")', { input: null, onInputRequest: (q) => asked.push(q.requestId) });
        return { status: result.status, asked, output: result.output.map((o) => o.text).join(""), app: PYTHON_RUN_LIMITS.inputIdleMs };
      } finally {
        runner.dispose();
      }
    });
    expect(r).toEqual({ status: "input-timeout", asked: [1], output: "Still there? ", app: 600000 });
  });

  test("focus isn't taken when the learner is elsewhere; the drawer opens for a question", async ({ page }) => {
    await start(page, 'a = input("A? ")\nimport time\nt = time.time()\nwhile time.time() - t < 0.6:\n    pass\nb = input("B? ")\nprint(a, b)');
    // Every announcement (the editor's own may follow in the same region).
    await page.evaluate(() => {
      window.__announced = [];
      new MutationObserver(() => window.__announced.push(document.getElementById("announcer").textContent)).observe(document.getElementById("announcer"), { childList: true, characterData: true, subtree: true });
    });
    await answer(page, "1");
    // While it computes, the learner goes back to the editor.
    await page.locator("#codeInput").click();
    await expect(status(page)).toHaveText("Waiting for your answer", { timeout: 30000 });
    await expect(page.locator("#codeInput")).toBeFocused();
    await expect.poll(() => page.evaluate(() => window.__announced)).toContain("The program is waiting for your answer in Output.");
    await field(page).fill("2");
    await field(page).press("Enter");
    await finished(page);
    expect(await programOutput(page)).toBe("A? B? 1 2\n");
    // A collapsed drawer opens for the question.
    await page.locator("#outputToggle").click();
    await expect(page.locator("#outputBody")).toBeHidden();
    await start(page, 'print(input("Q? "))');
    await expect(field(page)).toBeVisible({ timeout: 90000 });
    await expect(page.locator("#outputDrawer")).toHaveAttribute("data-open", "true");
    await answer(page, "ok");
    await finished(page);
  });

  test("input given before running still works (Provide input before running), and isn't asked for", async ({ page }) => {
    await page.locator("#codeInput").fill('name = input("Name? ")\nage = int(input("Age? "))\nprint("Hello,", name, age + 1)');
    await fillProgramInput(page, "Ana\n12\n");
    await expect(page.getByRole("button", { name: "Answer while it runs instead" })).toHaveAttribute("aria-expanded", "true");
    await page.locator("#runBtn").click();
    await finished(page);
    await expect(field(page)).toHaveCount(0);
    expect(await programOutput(page)).toBe("Name? Age? Hello, Ana 13\n");
    await expect(page.locator(".run-input")).toContainText("given before the run");
    // Closing it again: the next run asks.
    await page.getByRole("button", { name: "Answer while it runs instead" }).click();
    await page.locator("#runBtn").click();
    await expect(field(page)).toBeEditable({ timeout: 90000 });
    await page.locator("#runBtn").click();
    await finished(page);
  });

  test("switching documents while it waits stops it; nothing can be answered into another run", async ({ page }) => {
    await start(page, 'print(input("First? "))');
    await expect(field(page)).toBeEditable({ timeout: 90000 });
    await page.locator("#newDocBtn").click();
    await expect(field(page)).toHaveCount(0);
    await page.locator(".doc-tab").first().click();
    await expect(status(page)).toContainText("You switched to another document while this program was running");
    await expect(field(page)).toHaveCount(0);
    // A new run there asks afresh.
    await page.locator("#runBtn").click();
    await answer(page, "again");
    await finished(page);
    expect(await programOutput(page)).toBe("First? again\n");
  });

  test("a waiting question and an answered run pass the automated accessibility checks in both themes", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const scan = async (label) => {
      const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).include("#outputDrawer").analyze();
      expect(result.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), label).toEqual([]);
    };
    await start(page, 'print(input("Name? "))');
    await expect(field(page)).toBeEditable({ timeout: 90000 });
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => window.__iseecode.preferences.set({ theme: t }), theme);
      await scan(`waiting (${theme})`);
    }
    await field(page).fill("x".repeat(70000));
    await field(page).press("Enter");
    await expect(page.locator(".run-answer-problem")).not.toBeEmpty();
    await scan("refused answer");
    await answer(page, "Ana");
    await finished(page);
    await scan("answered");
  });

  test("Help and the tutorial say how to answer", async ({ page }) => {
    await page.getByRole("button", { name: "Tutorial", exact: true }).click();
    for (let i = 0; i < 6; i++) await page.locator("#tourNext").click();
    await expect(page.locator("#tourTitle")).toHaveText("Answering questions");
    await expect(page.locator("#tourText")).toHaveText("When a Python program asks a question, type your answer in Output and press Enter. To give all the input at once instead, use Provide input before running.");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Help", exact: true }).click();
    const help = page.locator('.help-section[data-topic="input"]');
    await expect(help).toContainText("Type your answer and press Enter. The program carries on with it.");
    await expect(help).toContainText("C#: give input before running");
  });
});

test.describe("interactive input elsewhere", () => {
  test("C# reads input given before running, as before; JavaScript has no input()", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await openOutput(page);
    await expect(page.getByRole("textbox", { name: "Program input" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Provide input before running" })).toHaveCount(0);
    await selectLanguage(page, "JavaScript");
    await page.locator("#codeInput").fill("console.log(typeof input, typeof prompt);");
    await page.locator("#runBtn").click();
    await finished(page);
    await expect(page.locator("#runOutput")).toHaveText("undefined undefined\n");
    await expect(field(page)).toHaveCount(0);
  });

  test("works under the /ISeeCode-VI/ subpath, with the runtime from that path", async ({ page }) => {
    const outside = [];
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.protocol.startsWith("http") && !url.pathname.startsWith("/ISeeCode-VI/") && url.pathname !== "/favicon.ico") outside.push(url.pathname);
    });
    await page.addInitScript(() => {
      if (window.top !== window || sessionStorage.getItem("__seeded")) return;
      localStorage.clear();
      localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
      sessionStorage.setItem("__seeded", "1");
    });
    await page.goto("/ISeeCode-VI/#/workspace");
    await selectLanguage(page, "Python");
    await start(page, 'print("Hi", input("Who? "))');
    await answer(page, "there");
    await finished(page);
    expect(await programOutput(page)).toBe("Who? Hi there\n");
    expect(outside).toEqual([]);
  });
});
