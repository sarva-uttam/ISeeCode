// R6 inline lesson practice: "Try it here" in each runnable lesson, with
// the real vendored runtimes (no mocked runner). Each test loads what it
// runs, so this file runs one test at a time (a runtime spec).
import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { freshPage, selectLanguage } from "./helpers.mjs";
import { getPractice } from "../../ui/js/content/lessons/practice.js";
import { getLesson } from "../../ui/js/content/lessons/index.js";
import { PRACTICE_OUTPUT } from "../fixtures/practice-output.mjs";

test.describe.configure({ mode: "default", timeout: 180000 });

const RUNTIME = /pyodide|quickjs|dotnet|_framework|\.wasm/i;
const BUSY = ["starting", "loading", "running", "preparing", "compiling"];

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  return errors;
}

function trackRuntime(page) {
  const urls = [];
  page.on("request", (r) => RUNTIME.test(r.url()) && urls.push(r.url()));
  return urls;
}

const practice = (page) => page.locator(".lesson-practice");
const code = (page) => practice(page).locator("textarea");
const status = (page) => practice(page).locator(".run-status");
const owner = (page) => page.evaluate(() => window.__iseecode.coordinator.owner?.id ?? null);

// Opens a lesson in a language (from the workspace's empty document, so no
// document is added).
async function openLesson(page, label, lesson) {
  await selectLanguage(page, label);
  await page.getByRole("button", { name: "Lessons", exact: true }).click();
  await page.locator("#lessonList").getByRole("button", { name: new RegExp(`^${lesson}`) }).click();
  await expect(page.locator("#lessonTitle")).toBeVisible();
}

async function runPractice(page) {
  await practice(page).getByRole("button", { name: "Run", exact: true }).click();
}

// The result once the run is over (any final state).
async function finished(page, timeout = 120000) {
  await expect.poll(async () => {
    const s = status(page);
    if (!(await s.count())) return "none";
    return s.getAttribute("data-state");
  }, { timeout }).not.toMatch(new RegExp(`^(none|${BUSY.join("|")})$`));
  return (await status(page).textContent()).trim();
}

const outputText = (page) => practice(page).locator(".run-output").evaluate((el) => el.textContent);

test.describe("Try it here", () => {
  test("only in runnable lessons, labelled as a separate copy; nothing downloads until Run; C++ keeps its program and Try it in the editor", async ({ page }) => {
    const errors = trackErrors(page);
    const runtime = trackRuntime(page);
    await freshPage(page);
    for (const [label, lesson, id] of [["JavaScript", "Variables", "javascript:variables:try"], ["Python", "Loops", "python:loops:try"], ["C#", "Methods", "csharp:functions:try"]]) {
      await openLesson(page, label, lesson);
      const section = practice(page);
      await expect(section).toHaveCount(1);
      await expect(section).toHaveAttribute("data-practice", id);
      // Inside Try it, after the lesson's own program and its button.
      expect(await section.evaluate((el) => el.closest(".lesson-try") !== null && el.previousElementSibling?.classList.contains("lesson-execution-note"))).toBe(true);
      await expect(section.getByRole("heading", { level: 3 })).toHaveText("Try it here");
      await expect(section.locator(".practice-instruction")).toContainText("Change something small, then run the example to see what happens.");
      await expect(code(page)).toHaveAccessibleName(`${label} example to edit and run`);
      await expect(section).toContainText("The figures above explain the original, not your changes.");
      const [languageId, lessonId] = id.split(":");
      await expect(code(page)).toHaveValue(getPractice(languageId, lessonId).starter);
      for (const name of ["Run", "Reset example", "Open in workspace"]) await expect(section.getByRole("button", { name, exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: "Try it in the editor" })).toBeVisible();
    }
    // The first Python/C# run says what it downloads.
    await expect(practice(page)).toContainText("The first C# run downloads the C# compiler");
    // C++: no practice and no Run; the program and the workspace route stay.
    await openLesson(page, "C++", "Loops");
    await expect(practice(page)).toHaveCount(0);
    await expect(page.locator(".lesson-body").getByRole("button", { name: /^(Run|Stop)$/ })).toHaveCount(0);
    await expect(page.locator(".lesson-try-code")).toBeVisible();
    await expect(page.getByRole("button", { name: "Try it in the editor" })).toBeVisible();
    await expect(page.locator(".lesson-execution-note")).toContainText("Running C++ code is not available in ISeeCode yet. You can edit this example in the workspace with Try it in the editor.");
    expect(runtime).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("each example keeps its own edits for the page: separate per lesson and language, never in the workspace or storage; a reload starts again", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "JavaScript", "Variables");
    const documentsBefore = await page.evaluate(() => localStorage.getItem("iseecode.documents.v1"));
    await code(page).fill("let mine = 1;\nconsole.log(mine);");
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await expect(code(page)).toHaveValue(getPractice("javascript", "loops").starter);
    await code(page).fill("console.log('loops edit');");
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    await expect(code(page)).toHaveValue("let mine = 1;\nconsole.log(mine);");
    // Another language: its own example, untouched.
    await selectLanguage(page, "Python");
    await expect(page.locator("#lessonsHeading")).toHaveText("Python lessons");
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    await expect(code(page)).toHaveValue(getPractice("python", "variables").starter);
    await selectLanguage(page, "JavaScript");
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await expect(code(page)).toHaveValue("console.log('loops edit');");
    // Leaving Lessons and coming back: still there.
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await expect(page.locator("#codeInput")).toHaveValue("");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await expect(code(page)).toHaveValue("console.log('loops edit');");
    // Nothing of it in the workspace or in storage.
    const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }));
    expect(stored).not.toContain("loops edit");
    expect(stored).not.toContain("let mine");
    expect(await page.evaluate(() => localStorage.getItem("iseecode.documents.v1"))).toBe(documentsBefore);
    // A reload starts from the lesson's program.
    await page.reload();
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await expect(code(page)).toHaveValue(getPractice("javascript", "loops").starter);
  });

  test("keyboard: Tab indents, Esc then Tab moves on, undo works; the figures keep explaining the original", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "Python", "Loops");
    const figures = await page.locator(".lesson-figure").evaluateAll((els) => els.map((el) => el.textContent));
    await code(page).focus();
    await page.keyboard.press("Control+End");
    await page.keyboard.press("Enter");
    await page.keyboard.insertText("if count > 0:");
    await page.keyboard.press("Enter");
    // Enter keeps the line's indentation (the last line is inside the
    // while), one level more after ":"; Tab adds another.
    await page.keyboard.press("Tab");
    await page.keyboard.insertText("print(count)");
    await expect(code(page)).toHaveValue(`${getPractice("python", "loops").starter}\n    if count > 0:\n            print(count)`);
    await page.keyboard.press("Control+z");
    await expect(code(page)).not.toHaveValue(/print\(count\)$/);
    await page.keyboard.press("Escape");
    await expect(practice(page).locator(".practice-keys")).toContainText("Tab now moves to the next control.");
    await page.keyboard.press("Tab");
    await expect(practice(page).getByRole("button", { name: "Run", exact: true })).toBeFocused();
    expect(await page.locator(".lesson-figure").evaluateAll((els) => els.map((el) => el.textContent))).toEqual(figures);
  });
});

test.describe("running examples", () => {
  test("JavaScript: real output; an edit marks it as from an earlier version; a real syntax error; then a fixed run", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await openLesson(page, "JavaScript", "Code structure");
    const figures = await page.locator(".lesson-figure").evaluateAll((els) => els.map((el) => el.innerHTML));
    await runPractice(page);
    expect(await finished(page)).toBe("Finished.");
    expect(await outputText(page)).toBe(PRACTICE_OUTPUT["javascript:code-structure:try"]);
    await expect(practice(page).locator(".run-stale")).toBeHidden();
    // Edited: the result stays, labelled.
    await code(page).fill(getPractice("javascript", "code-structure").starter.replace("let score = 12;", "let score = 8;"));
    await expect(practice(page).locator(".run-stale")).toHaveText("This output is from an earlier version. Run again to update it.");
    await runPractice(page);
    expect(await finished(page)).toBe("Finished.");
    expect(await outputText(page)).toBe("22\n1\n");
    await expect(practice(page).locator(".run-stale")).toBeHidden();
    // Broken code: QuickJS's own syntax error.
    await code(page).fill("let x = ;\nconsole.log(x);");
    await runPractice(page);
    expect(await finished(page)).toMatch(/^Syntax error on line 1/);
    await expect(status(page)).toHaveAttribute("data-state", "syntax");
    // A failed run is followed by a successful one.
    await code(page).fill("console.log(1 + 1);");
    await runPractice(page);
    expect(await finished(page)).toBe("Finished.");
    expect(await outputText(page)).toBe("2\n");
    // The lesson's figures still show the original program.
    expect(await page.locator(".lesson-figure").evaluateAll((els) => els.map((el) => el.innerHTML))).toEqual(figures);
    // Nothing reached the workspace's output.
    await expect(page.locator("#outputContent #runStatus")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Python: the lesson's program prints its real output; Stop while it loads, then a successful run", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "Python", "Functions");
    // Stop while the runtime is still loading.
    await runPractice(page);
    await expect(practice(page).getByRole("button", { name: "Stop", exact: true })).toBeVisible();
    await practice(page).getByRole("button", { name: "Stop", exact: true }).click();
    expect(await finished(page)).toBe("Stopped by you.");
    await expect.poll(() => owner(page)).toBe(null);
    await expect(practice(page).getByRole("button", { name: "Run", exact: true })).toBeVisible();
    await runPractice(page);
    expect(await finished(page)).toBe("Finished.");
    expect(await outputText(page)).toBe(PRACTICE_OUTPUT["python:functions:try"]);
    await expect(practice(page)).toContainText("Program input: none.");
  });

  test("C#: the companion prints its real output; an edit the compiler refuses shows its own diagnostic", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "C#", "Variables");
    await runPractice(page);
    expect(await finished(page, 170000)).toBe("Compiled and finished.");
    expect(await outputText(page)).toBe(PRACTICE_OUTPUT["csharp:variables:try"]);
    await code(page).fill(getPractice("csharp", "variables").starter.replace("age = 46;", 'age = "old";'));
    await runPractice(page);
    await finished(page);
    await expect(status(page)).toHaveAttribute("data-state", "compile-error");
    await expect(practice(page).locator(".run-diagnostics li").first()).toContainText("CS0029");
  });
});

test.describe("one program at a time", () => {
  test("a running workspace program: entering Lessons leaves it running; running an example asks first; Cancel keeps it; OK stops it, then runs the example", async ({ page }) => {
    const errors = trackErrors(page);
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.locator("#codeInput").fill('using System;\nConsole.WriteLine("workspace");');
    await page.locator("#runBtn").click();
    await expect.poll(() => owner(page)).toBe("workspace");
    // The first C# run's download and compile keep it busy for a while.
    // Lessons shows the workspace's language (C#), at its first lesson.
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await expect(practice(page)).toHaveAttribute("data-practice", "csharp:code-structure:try");
    expect(await owner(page)).toBe("workspace");
    // Cancel: the workspace run carries on.
    let asked = "";
    page.once("dialog", (d) => {
      asked = d.message();
      d.dismiss();
    });
    await runPractice(page);
    await expect.poll(() => asked).toContain("The workspace program is running. Running this example will stop it.");
    expect(await owner(page)).toBe("workspace");
    await expect(status(page)).toHaveCount(0);
    // OK: the workspace run stops (through the runner), then the example runs.
    page.once("dialog", (d) => d.accept());
    await runPractice(page);
    await expect.poll(() => owner(page)).toBe("practice:csharp:code-structure:try");
    expect(await finished(page, 170000)).toBe("Compiled and finished.");
    expect(await outputText(page)).toBe(PRACTICE_OUTPUT["csharp:code-structure:try"]);
    // In the workspace: its run says why it stopped; nothing of the
    // example's reached it.
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await expect(page.locator("#runStatus")).toHaveText("Stopped: an example in Lessons was run, and only one program runs at a time. Press Run to run this one again.");
    await expect(page.locator("#outputContent .run-output")).not.toContainText("2");
    expect(errors).toEqual([]);
  });

  test("leaving an example stops its run; coming back shows why; rapid Run and Stop leave nothing running", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "Python", "Variables");
    await runPractice(page);
    await expect.poll(() => owner(page)).toBe("practice:python:variables:try");
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    await expect.poll(() => owner(page)).toBe(null);
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    expect(await finished(page)).toBe("Stopped: you left this example while it was running. Press Run to run it again.");
    // Leaving Lessons does the same, and a language change too.
    await runPractice(page);
    await expect.poll(() => owner(page)).toBe("practice:python:variables:try");
    await selectLanguage(page, "JavaScript");
    await expect.poll(() => owner(page)).toBe(null);
    // Rapid Run/Stop on one example.
    await page.locator("#lessonList").getByRole("button", { name: /^Loops/ }).click();
    const button = practice(page).locator(".practice-run");
    for (let i = 0; i < 6; i++) await button.click();
    await expect.poll(() => owner(page)).toBe(null);
    await expect(button).toHaveText("Run");
    await runPractice(page);
    expect(await finished(page)).toBe("Finished.");
    expect(await outputText(page)).toBe(PRACTICE_OUTPUT["javascript:loops:try"]);
  });
});

test.describe("reset and the workspace", () => {
  test("Reset: nothing to ask when unchanged; Cancel keeps the edits; OK brings back the lesson's program and clears the result", async ({ page }) => {
    await freshPage(page);
    await openLesson(page, "JavaScript", "Assignment");
    const starter = getPractice("javascript", "assignment").starter;
    let dialogs = 0;
    page.on("dialog", () => dialogs++);
    await practice(page).getByRole("button", { name: "Reset example" }).click();
    expect(dialogs).toBe(0);
    await code(page).fill(starter.replace("count += 2;", "count += 5;"));
    await runPractice(page);
    expect(await finished(page)).toBe("Finished.");
    expect(await outputText(page)).toBe("46\n7\nage is 46\n");
    page.once("dialog", (d) => d.dismiss());
    await practice(page).getByRole("button", { name: "Reset example" }).click();
    await expect(code(page)).toHaveValue(starter.replace("count += 2;", "count += 5;"));
    await expect(status(page)).toHaveText("Finished.");
    let message = "";
    page.once("dialog", (d) => {
      message = d.message();
      d.accept();
    });
    await practice(page).getByRole("button", { name: "Reset example" }).click();
    expect(message).toContain("Reset this example?");
    await expect(code(page)).toHaveValue(starter);
    await expect(status(page)).toHaveCount(0);
    await expect(practice(page).locator(".run-stale")).toHaveCount(0);
    await expect(practice(page)).toContainText("Press Run to run this JavaScript program");
  });

  test("Open in workspace: the edited code opens as a new document in its language; the workspace's code stays; nothing runs; at the limit the example keeps its code", async ({ page }) => {
    const runtime = trackRuntime(page);
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await page.locator("#codeInput").fill("let kept = 1;");
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    await code(page).fill("let edited = 2;\nconsole.log(edited);");
    await practice(page).getByRole("button", { name: "Open in workspace" }).click();
    await expect(page.locator(".workspace")).toBeVisible();
    await expect(page.locator(".doc-tab")).toHaveCount(2);
    await expect(page.locator(".doc-item.is-active .doc-tab-lang")).toHaveText("JavaScript");
    await expect(page.locator(".doc-item.is-active .doc-tab-name")).toHaveText("Variables example");
    await expect(page.locator("#codeInput")).toHaveValue("let edited = 2;\nconsole.log(edited);");
    await expect(page.locator("#codeInput")).toBeFocused();
    // Nothing ran.
    await expect(page.locator("#runStatus")).toHaveCount(0);
    expect(runtime).toEqual([]);
    await page.locator(".doc-tab").first().click();
    await expect(page.locator("#codeInput")).toHaveValue("let kept = 1;");
    // Fill the workspace to its limit (each document with code).
    while ((await page.locator(".doc-tab").count()) < 10) {
      await page.locator("#newDocBtn").click();
      await page.locator("#codeInput").fill(`let n = ${await page.locator(".doc-tab").count()};`);
    }
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    await page.locator("#lessonList").getByRole("button", { name: /^Variables/ }).click();
    await code(page).fill("let stays = 3;");
    await practice(page).getByRole("button", { name: "Open in workspace" }).click();
    await expect(practice(page).locator(".practice-message")).toContainText("documents can be open at once");
    await expect(practice(page).locator(".practice-message")).toContainText("The example keeps your code.");
    await expect(code(page)).toHaveValue("let stays = 3;");
    await expect(page.locator("[data-view='lessons']")).toBeVisible();
    await expect(page.locator(".doc-tab")).toHaveCount(10);
  });
});

test.describe("layout and access", () => {
  for (const theme of ["light", "dark"]) {
    test(`${theme}: no accessibility violations in Try it here, idle and with a result`, async ({ page }) => {
      await freshPage(page, { "iseecode.prefs.v1": JSON.stringify({ theme }) });
      await openLesson(page, "JavaScript", "Loops");
      const check = async () => (await new AxeBuilder({ page }).include(".lesson-practice").analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`);
      expect(await check()).toEqual([]);
      await code(page).fill("console.log('x');\nconsole.error('oops');");
      await runPractice(page);
      await finished(page);
      await code(page).fill("console.log('y');");
      expect(await check()).toEqual([]);
    });
  }

  test("phone width and large text: stacked, no sideways scrolling, every control reachable", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await freshPage(page);
    await openLesson(page, "C#", "Methods");
    for (const size of ["16px", "28px"]) {
      await page.evaluate((s) => (document.documentElement.style.fontSize = s), size);
      await page.waitForTimeout(100);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), size).toBeLessThanOrEqual(0);
      const box = await code(page).boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
      for (const name of ["Run", "Reset example", "Open in workspace"]) {
        const b = await practice(page).getByRole("button", { name, exact: true }).boundingBox();
        expect(b.x + b.width, name).toBeLessThanOrEqual(390);
        expect(b.height, name).toBeGreaterThanOrEqual(36);
      }
    }
  });

  test("under /ISeeCode-VI/ the runtime loads from the subpath", async ({ page }) => {
    const runtime = trackRuntime(page);
    await page.addInitScript(() => {
      if (window.top !== window || sessionStorage.getItem("__seeded")) return;
      localStorage.clear();
      localStorage.setItem("iseecode.tour.v1", JSON.stringify({ offer: "dismissed" }));
      sessionStorage.setItem("__seeded", "1");
    });
    await page.goto("/ISeeCode-VI/#/lessons");
    await selectLanguage(page, "JavaScript");
    await page.locator("#lessonList").getByRole("button", { name: /^Program layout/ }).click();
    await runPractice(page);
    expect(await finished(page)).toBe("Finished.");
    expect(await outputText(page)).toBe(PRACTICE_OUTPUT["javascript:program-structure:try"]);
    expect(runtime.length).toBeGreaterThan(0);
    for (const url of runtime) expect(new URL(url).pathname.startsWith("/ISeeCode-VI/")).toBe(true);
  });
});

// The lesson's Try it program is untouched by the companions (an audit
// guard: the figures explain lesson.tryCode).
test("companions don't change the lessons' own Try it programs", () => {
  expect(getLesson("python", "variables").tryCode).toBe('age = 45\nage = 46\nname = "Ana"');
});
