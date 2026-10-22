// Stage 8C: program input (standard input given before the run) for Python
// and C#, with the real vendored runtimes. No mocked runtime.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, fillProgramInput, fileAction, openOutput } from "./helpers.mjs";
import { CSHARP_INPUT_CASES, PYTHON_INPUT_CASES } from "../fixtures/program-input-cases.mjs";
import AxeBuilder from "@axe-core/playwright";

// Each page loads the Python runtime (about 14 MB) and often the C# runtime
// (about 40 MB), so this file's tests run one after another.
test.describe.configure({ mode: "default", timeout: 240000 });

const BUSY = ["starting", "loading", "compiling", "preparing", "running"];
const FINAL = `#runStatus${BUSY.map((s) => `:not([data-state='${s}'])`).join("")}`;
const INPUT = "#programInput";

async function run(page, code) {
  if (code !== undefined) await page.locator("#codeInput").fill(code);
  await page.locator("#runBtn").click();
  const status = page.locator(FINAL);
  await status.waitFor({ timeout: 120000 });
  return {
    state: await status.getAttribute("data-state"),
    status: await status.textContent(),
    output: (await page.locator("#runOutput").count()) ? (await page.locator("#runOutput").textContent()) || "" : "",
    hints: await page.locator(".run-hint").allTextContents(),
    given: (await page.locator(".run-input").count()) ? await page.locator(".run-input").textContent() : null,
  };
}

// Runs fixture cases through the app's own runner (the same one Run uses).
async function runCases(page, runnerName, cases) {
  return page.evaluate(async ({ runnerName, cases }) => {
    const runner = window.__iseecode.runners[runnerName];
    const results = [];
    for (const c of cases) {
      const r = await runner.run(c.source, { input: c.input });
      results.push({
        id: c.id,
        status: r.status,
        error: r.failure && r.failure.name ? r.failure.name : null,
        stdout: r.output.filter((o) => o.stream === "stdout").map((o) => o.text).join(""),
      });
    }
    return results;
  }, { runnerName, cases });
}

test.describe("Program input", () => {
  test("Python: every native-checked case prints exactly what CPython prints", async ({ page }) => {
    await freshPage(page);
    const results = await runCases(page, "python", PYTHON_INPUT_CASES);
    for (const [i, c] of PYTHON_INPUT_CASES.entries()) {
      expect(results[i].stdout, c.id).toBe(c.stdout);
      expect(results[i].status, c.id).toBe(c.error ? "runtime" : "succeeded");
      expect(results[i].error, c.id).toBe(c.error || null);
    }
  });

  test("C#: every native-checked case prints exactly what .NET prints", async ({ page }) => {
    await freshPage(page);
    const results = await runCases(page, "csharp", CSHARP_INPUT_CASES);
    for (const [i, c] of CSHARP_INPUT_CASES.entries()) {
      expect(results[i].stdout, c.id).toBe(c.stdout);
      expect(results[i].status, c.id).toBe(c.error ? "exception" : "succeeded");
      expect(results[i].error, c.id).toBe(c.error || null);
    }
  });

  test("the box is shown for C# and optional for Python; JavaScript is unchanged and C++ doesn't run", async ({ page }) => {
    await freshPage(page);
    // FRONTEND-FINAL-A: the Output drawer starts collapsed, and its header then
    // offers a Program input button for C# (and nothing for JavaScript or
    // C++), so the box is reachable before Run. INTERACTIVE-INPUT: Python
    // asks in Output while it runs; the box is behind "Provide input before
    // running" in the open drawer's header.
    for (const [label, header, box, optional] of [["Python", false, false, true], ["C#", true, true, false], ["JavaScript", false, false, false], ["C++", false, false, false]]) {
      await selectLanguage(page, label);
      await expect(page.locator("#programInputToggle"), label).toBeVisible({ visible: header });
      if (label !== "C++") {
        await openOutput(page);
        await expect(page.locator("#programInputArea"), label).toBeVisible({ visible: box });
        await expect(page.getByRole("button", { name: "Provide input before running" }), label).toBeVisible({ visible: optional });
        await page.locator("#outputToggle").click();
      }
    }
    await selectLanguage(page, "Python");
    await openOutput(page);
    const advance = page.getByRole("button", { name: "Provide input before running" });
    await expect(advance).toHaveAttribute("aria-expanded", "false");
    await expect(advance).toHaveAttribute("aria-controls", "programInputArea");
    await advance.click();
    await expect(page.getByRole("button", { name: "Answer while it runs instead" })).toHaveAttribute("aria-expanded", "true");
    await expect(page.getByRole("textbox", { name: "Program input" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Program input" })).toBeFocused();
    await expect(page.locator("#programInputHelp")).toHaveText("Used instead of answering while the program runs: one line for each answer. When this text ends, the program reaches end of input.");
    await page.getByRole("button", { name: "Answer while it runs instead" }).click();
    await expect(page.locator("#programInputArea")).toBeHidden();
    await page.locator("#outputToggle").click();
    await selectLanguage(page, "C#");
    await page.locator("#programInputToggle").click();
    await expect(page.getByRole("textbox", { name: "Program input" })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Program input" })).toBeFocused();
    await expect(page.locator("#programInputHelp")).toHaveText("Enter input before running. When this text ends, the program reaches end of input.");
    await expect(page.locator(INPUT)).toHaveAttribute("aria-describedby", "programInputHelp programInputStatus");
    // JavaScript: no box, no invented input API, output as before.
    await selectLanguage(page, "JavaScript");
    const js = await run(page, 'console.log(typeof input, typeof prompt, typeof process, typeof readline);\nconsole.log("js");');
    expect(js.state).toBe("succeeded");
    expect(js.output).toBe("undefined undefined undefined undefined\njs\n");
    expect(js.given).toBeNull();
    // C++: Run is still unavailable.
    await selectLanguage(page, "C++");
    await page.locator("#codeInput").fill("int main() { return 0; }");
    await expect(page.locator("#runBtn")).toBeHidden();
    await expect(page.locator("#runUnavailable")).toHaveText("C++ execution is not available yet");
    await expect(page.locator("#programInputToggle")).toBeHidden();
  });

  test("Python through the box: prompts are output, the input isn't echoed, and the result says what was given", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await fillProgramInput(page, "Ana\n12");
    const r = await run(page, 'name = input("Name? ")\nage = int(input("Age? "))\nprint("Hello,", name, "next year", age + 1)');
    expect(r.state).toBe("succeeded");
    expect(r.output).toBe("Name? Age? Hello, Ana next year 13\n");
    expect(r.given).toBe("Program input: 2 lines (6 bytes), with no line break at the end, given before the run. The output shows only what the program printed, not the input.");
    // A conversion error is the program's own, not repaired.
    await fillProgramInput(page, "Ana\ntwelve\n");
    const bad = await run(page);
    expect(bad.state).toBe("runtime");
    expect(bad.status).toBe("ValueError on line 2: invalid literal for int() with base 10: 'twelve'");
    // Ordinary runs in the same language keep the input.
    await expect(page.locator(INPUT)).toHaveValue("Ana\ntwelve\n");
  });

  test("editing the input during a run affects only the next run, and marks the result", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    // Warm up so the timed run below isn't the first download.
    await run(page, "print(1)");
    await expect(page.locator("#runLifecycle")).toHaveText("A fresh Python is ready for the next run.", { timeout: 60000 });
    await page.locator("#codeInput").fill("import time\nt = time.time()\nwhile time.time() - t < 1.2:\n    pass\nprint(input())");
    await fillProgramInput(page, "first");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "running", { timeout: 30000 });
    await fillProgramInput(page, "second");
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "succeeded", { timeout: 30000 });
    await expect(page.locator("#runOutput")).toHaveText("first\n");
    await expect(page.locator(".run-stale")).toHaveText("The program input has changed since this run. Run again to see the output for the current input.");
    // Changing it back to what the run used isn't a change.
    await fillProgramInput(page, "first");
    await expect(page.locator(".run-stale")).toBeHidden();
    await fillProgramInput(page, "second");
    await page.locator("#codeInput").press("End");
    await page.keyboard.type(" ");
    await expect(page.locator(".run-stale")).toHaveText("The code and the program input have changed since this run. Run again to see the output for them.");
    const next = await run(page);
    expect(next.output).toBe("second\n");
    await expect(page.locator(".run-stale")).toBeHidden();
  });

  test("the input is cleared on language change, accepted replacement and Clear, and kept when they are cancelled", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    const box = page.locator(INPUT);
    await page.locator("#codeInput").fill('print("mine")');
    await fillProgramInput(page, "kept");
    // Cancelled replacement (a lesson's Try it over existing code): kept.
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    page.once("dialog", (d) => d.dismiss());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await page.getByRole("button", { name: "Workspace", exact: true }).click();
    await expect(page.locator("#codeInput")).toHaveValue('print("mine")');
    await expect(box).toHaveValue("kept");
    // Cancelled Clear: kept.
    page.once("dialog", (d) => d.dismiss());
    await fileAction(page, "clearBtn");
    await expect(box).toHaveValue("kept");
    // Accepted replacement: cleared.
    await page.getByRole("button", { name: "Lessons", exact: true }).click();
    page.once("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Try it in the editor" }).click();
    await expect(page.locator("#codeInput")).not.toHaveValue('print("mine")');
    await expect(box).toHaveValue("");
    await page.locator("#codeInput").fill('name = input("Name? ")\nage = int(input("Age? "))\nprint("Hello,", name)\nprint("Next year you will be", age + 1)\n');
    await fillProgramInput(page, "Ana\n12\n");
    const r = await run(page);
    expect(r.output).toBe("Name? Age? Hello, Ana\nNext year you will be 13\n");
    // Confirmed Clear: cleared.
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await expect(box).toHaveValue("");
    // Language change: cleared.
    await fillProgramInput(page, "for python");
    await selectLanguage(page, "C#");
    await expect(box).toHaveValue("");
    // Clear input: cleared, and the box keeps focus.
    await fillProgramInput(page, "x");
    await page.getByRole("button", { name: "Clear input" }).click();
    await expect(box).toHaveValue("");
    await expect(box).toBeFocused();
  });

  test("64 KiB of UTF-8 is accepted; one byte more is refused with a message, never cut off", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    const box = page.locator(INPUT);
    const status = page.locator("#programInputStatus");
    await page.locator("#codeInput").fill("import sys\ndata = sys.stdin.read()\nprint(len(data), len(data.encode()))");
    await fillProgramInput(page, "a".repeat(65536));
    await expect(status).toBeHidden();
    expect((await run(page)).output).toBe("65536 65536\n");
    await fillProgramInput(page, "é".repeat(32768));
    expect((await run(page)).output).toBe("32768 65536\n");
    await fillProgramInput(page, "é".repeat(32768) + "a");
    await expect(status).toHaveText("This input is 65,537 bytes. Run accepts at most 65,536 bytes (64 KiB) of input, so the program won't run with it. Nothing has been cut off: remove some text to run.");
    await expect(box).toHaveAttribute("aria-invalid", "true");
    const refused = await run(page);
    expect(refused.state).toBe("not-run");
    expect(refused.status).toContain("Not run. This input is 65,537 bytes.");
    // Nothing was cut off.
    expect(await box.inputValue()).toHaveLength(32769);
    await box.press("End");
    await box.press("Backspace");
    await expect(status).toBeHidden();
    await expect(box).toHaveAttribute("aria-invalid", "false");
    // C#: 16,384 emoji are 65,536 bytes and 32,768 UTF-16 characters.
    await selectLanguage(page, "C#");
    await page.locator("#codeInput").fill("using System;\n\nstring all = Console.In.ReadToEnd();\nConsole.WriteLine(all.Length + \" \" + System.Text.Encoding.UTF8.GetByteCount(all));");
    await fillProgramInput(page, "😀".repeat(16384));
    expect((await run(page)).output).toBe("32768 65536\n");
    await fillProgramInput(page, "😀".repeat(16384) + "!");
    expect((await run(page)).state).toBe("not-run");
  });

  test("the sandbox frames refuse oversized input themselves, and runners refuse it before sending", async ({ page }) => {
    await freshPage(page);
    const report = await page.evaluate(async () => {
      const { createPythonRunner } = await import("./ui/js/run/pythonRunner.js");
      const { createCSharpRunner } = await import("./ui/js/run/csharpRunner.js");
      const { buildPythonSandboxDocument } = await import("./ui/js/run/pythonSandboxFrame.js");
      const { buildCSharpSandboxDocument } = await import("./ui/js/run/csharpSandboxFrame.js");
      const { PYTHON_RUN_LIMITS, CSHARP_RUN_LIMITS } = await import("./ui/js/run/runtimeManifest.js");
      const big = "a".repeat(65537);
      const out = {};
      // The application's own check: refused before anything is sent.
      const app = window.__iseecode.runners.python;
      out.appBig = (await app.run("print(1)", { input: big })).status;
      out.appBroken = (await app.run("print(1)", { input: "a\uD83D" })).status;
      out.appType = (await app.run("print(1)", { input: 42 })).status;
      out.appLoaded = app.loaded;
      // A runner whose own limit is raised, with a frame that keeps the real
      // one: the frame refuses the message.
      const py = createPythonRunner({ limits: { ...PYTHON_RUN_LIMITS, inputBytes: 1 << 20 }, buildDocument: (o) => buildPythonSandboxDocument({ ...o, limits: PYTHON_RUN_LIMITS }) });
      const pyBig = await py.run("print(1)", { input: big });
      out.pyFrame = [pyBig.status, pyBig.failure.message];
      out.pyAfter = (await py.run("print(input())", { input: "ok\n" })).output.map((o) => o.text).join("");
      py.dispose();
      const cs = createCSharpRunner({ limits: { ...CSHARP_RUN_LIMITS, inputBytes: 1 << 20 }, buildDocument: (o) => buildCSharpSandboxDocument({ ...o, limits: CSHARP_RUN_LIMITS }) });
      const csBig = await cs.run("System.Console.WriteLine(1);", { input: big });
      out.csFrame = [csBig.status, csBig.failure.message];
      out.csAfter = (await cs.run("System.Console.WriteLine(System.Console.ReadLine());", { input: "ok\n" })).output.map((o) => o.text).join("");
      const stats = await cs.stats();
      out.csViolations = stats.frame.violations;
      cs.dispose();
      return out;
    });
    expect(report.appBig).toBe("input-refused");
    expect(report.appBroken).toBe("input-refused");
    expect(report.appType).toBe("input-refused");
    expect(report.appLoaded).toBe(false);
    expect(report.pyFrame).toEqual(["input-refused", "the program input is too large"]);
    expect(report.pyAfter).toBe("ok\n");
    expect(report.csFrame).toEqual(["input-refused", "the program input is too large"]);
    expect(report.csAfter).toBe("ok\n");
    expect(report.csViolations).toBe(0);
  });

  test("the input is not stored, downloaded, put in the address or sent anywhere", async ({ page }) => {
    const secret = "SECRET-INPUT-7f3a";
    const leaks = [];
    page.on("request", (r) => {
      if (r.url().includes(secret) || (r.postData() || "").includes(secret)) leaks.push(r.url());
    });
    await freshPage(page);
    await selectLanguage(page, "Python");
    await page.locator("#codeInput").fill("print(input())");
    await fillProgramInput(page, secret);
    expect((await run(page)).output).toBe(`${secret}\n`);
    // Saved work, then draft and preferences.
    await page.evaluate(() => new Promise((r) => setTimeout(r, 600)));
    const stored = await page.evaluate(() => Object.entries(localStorage).map(([k, v]) => k + v).join("\n") + Object.entries(sessionStorage).map(([k, v]) => k + v).join("\n"));
    expect(stored).not.toContain(secret);
    expect(stored).toContain("print(input())");
    expect(page.url()).not.toContain(secret);
    const [download] = await Promise.all([page.waitForEvent("download"), fileAction(page, "downloadBtn")]);
    const file = await download.createReadStream();
    let text = "";
    for await (const chunk of file) text += chunk;
    expect(text).toBe("print(input())");
    expect(leaks).toEqual([]);
    // A reload restores the draft but not the input.
    await page.reload();
    await expect(page.locator("#codeInput")).toHaveValue("print(input())");
    await expect(page.locator(INPUT)).toHaveValue("");
  });

  test("Stop, the time limit and later runs: each run reads its input from the start", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    await fillProgramInput(page, "line\n");
    // Reading after end of input forever is an ordinary endless loop.
    const looping = await run(page, "import sys\nwhile True:\n    sys.stdin.readline()");
    expect(looping.state).toBe("timeout");
    expect((await run(page, "import sys\nprint(repr(sys.stdin.read()))")).output).toBe("'line\\n'\n");
    await expect(page.locator("#runLifecycle")).toHaveText("A fresh Python is ready for the next run.", { timeout: 60000 });
    await page.locator("#codeInput").fill("print(input())\nwhile True:\n    pass");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runOutput")).toHaveText("line\n", { timeout: 30000 });
    await page.locator("#runBtn").click();
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "cancelled");
    expect((await run(page, "print(input(), input())")).state).toBe("runtime");
    await selectLanguage(page, "C#");
    await fillProgramInput(page, "one\ntwo\n");
    const csLoop = await run(page, "using System;\n\nwhile (true) Console.ReadLine();");
    expect(csLoop.state).toBe("timeout");
    const csNext = await run(page, 'using System;\n\nConsole.WriteLine(Console.ReadLine() + "+" + Console.ReadLine());\nwhile (true) { }');
    expect(csNext.state).toBe("timeout");
    expect(csNext.output).toBe("one+two\n");
    expect((await run(page, "using System;\n\nConsole.WriteLine(Console.In.ReadToEnd().Length);")).output).toBe("8\n");
  });

  // DESKTOP-ACCESSIBILITY: the Python and C# result views (traceback and
  // end-of-input hint; compiler diagnostics; given input; a stale result)
  // pass the automated WCAG 2.2 A/AA checks in both themes.
  test("accessibility: Python and C# results, errors, hints and stale input", async ({ page }) => {
    const axe = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await freshPage(page);
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => window.__iseecode.preferences.set({ theme: t }), theme);
      await selectLanguage(page, "Python");
      await fillProgramInput(page, "Ana");
      const py = await run(page, 'name = input("Name? ")\nage = input("Age? ")');
      expect(py.state).toBe("runtime");
      expect(py.hints.join(" ")).toContain("more input");
      expect(await axe(), `${theme} Python EOFError`).toEqual([]);
      await fillProgramInput(page, "Ana\n12");
      expect(await axe(), `${theme} Python stale input`).toEqual([]);
      await selectLanguage(page, "C#");
      const cs = await run(page, 'using System;\nConsole.WriteLine(missing);');
      expect(cs.state).toBe("compile-error");
      expect(await axe(), `${theme} C# compile error`).toEqual([]);
      await fillProgramInput(page, "Ana\n");
      const ok = await run(page, 'using System;\nConsole.WriteLine("Hi " + Console.ReadLine());');
      expect(ok.output).toBe("Hi Ana\n");
      expect(await axe(), `${theme} C# output with input`).toEqual([]);
    }
  });
});
