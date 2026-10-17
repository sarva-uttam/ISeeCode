// Stage 7B: the execution boundary under hostile programs, with the real
// vendored runtime. Each case is bounded by the limits it tests (2 s, 32 MiB
// engine memory, 128 KiB stack, 64 KiB output) and the cases run one after
// another in a single worker, so they never pile up on the machine.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";

test.describe.configure({ mode: "serial" });

const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running'])";

async function run(page, code) {
  await page.locator("#codeInput").fill(code);
  const started = Date.now();
  await page.locator("#runBtn").click();
  const status = page.locator(FINAL);
  await status.waitFor({ timeout: 30000 });
  return {
    state: await status.getAttribute("data-state"),
    status: await status.textContent(),
    output: (await page.locator("#runOutput").textContent()) || "",
    ms: Date.now() - started,
  };
}

async function stillWorks(page) {
  const after = await run(page, 'console.log("still works", 6 * 7);');
  expect(after.state).toBe("succeeded");
  expect(after.output).toBe("still works 42\n");
}

test.describe("Run limits", () => {
  test.beforeEach(async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await run(page, "1;"); // load the runtime first, so timings are execution only
  });

  test("an infinite loop stops at the 2-second deadline while the page stays responsive", async ({ page }) => {
    await page.locator("#codeInput").fill('console.log("start");\nwhile (true) {}');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "running");
    // The interface responds while the program runs: open and close a menu.
    const t = Date.now();
    await page.getByRole("button", { name: "Languages", exact: true }).click();
    await expect(page.getByRole("menuitemradio", { name: /^Python/ })).toBeVisible();
    await page.keyboard.press("Escape");
    expect(Date.now() - t).toBeLessThan(1500);
    await page.locator(FINAL).waitFor({ timeout: 10000 });
    await expect(page.locator("#runStatus")).toHaveText("Stopped: the program ran for more than 2 seconds. Check for a loop that never ends.");
    await expect(page.locator("#runOutput")).toHaveText("start\n");
    await stillWorks(page);
  });

  test("a hostile getter in printed output is stopped by the deadline, and toString/toJSON hooks are never called", async ({ page }) => {
    const hooks = await run(page, 'const o = { toString() { while (true) {} }, toJSON() { while (true) {} }, x: 1 };\nconsole.log(o, "after");');
    expect(hooks.state).toBe("succeeded");
    expect(hooks.output).toBe("{ toString: [Function: toString], toJSON: [Function: toJSON], x: 1 } after\n");
    const getter = await run(page, "const o = { get x() { while (true) {} } };\nconsole.log(o);");
    expect(getter.state).toBe("timeout");
    await stillWorks(page);
  });

  test("runaway recursion hits the stack limit, not the browser", async ({ page }) => {
    for (let i = 0; i < 3; i++) {
      const result = await run(page, "function f(n) { return f(n + 1); }\nf(0);");
      expect(result.state).toBe("stack");
      expect(result.status).toBe("Stopped: too many nested function calls (stack limit). Check for a function that keeps calling itself.");
    }
    const depth = await run(page, "function sum(n) { return n === 0 ? 0 : n + sum(n - 1); }\nconsole.log(sum(400));");
    expect(depth.output).toBe("80200\n");
    await stillWorks(page);
  });

  test("allocation pressure stops at the engine's 32 MB memory, in every allocation pattern", async ({ page }) => {
    for (const program of [
      "let a = [];\nwhile (true) a.push(new Uint8Array(1 << 20));",
      "let a = [];\nwhile (true) a.push({ i: a.length, s: 'v' + a.length });",
      "let a = [];\nlet i = 0;\nwhile (true) a.push('item ' + (i++) + 'y'.repeat(200));",
      "new Uint8Array(200 * 1024 * 1024);",
    ]) {
      const result = await run(page, program);
      expect(result.state, program).toBe("memory");
      expect(result.status).toBe("Stopped: the program used more memory than Run allows (32 MB for the JavaScript engine).");
      await stillWorks(page);
    }
    // A program that catches the out-of-memory error and keeps going is stopped by the deadline.
    const caught = await run(page, "let n = 0;\nwhile (true) { try { const a = []; while (true) a.push(new Uint8Array(1 << 20)); } catch (e) { n++; } }");
    expect(["timeout", "memory"]).toContain(caught.state);
    await stillWorks(page);
  });

  test("the shipped build really caps the engine's memory at 32 MiB", async ({ page }) => {
    const sizes = await page.evaluate(async () => {
      const { createJavaScriptRunner } = await import("./ui/js/run/javascriptRunner.js");
      const runner = createJavaScriptRunner();
      const out = [];
      for (const program of ["let a = []; while (true) a.push(new Uint8Array(1 << 20));", "let a = []; while (true) a.push({ i: a.length });", 'console.log("small")']) {
        const r = await runner.run(program);
        out.push([r.status, r.engineMemoryBytes]);
      }
      runner.dispose();
      return out;
    });
    expect(sizes.map(([status]) => status)).toEqual(["memory", "memory", "succeeded"]);
    for (const [, bytes] of sizes) {
      expect(bytes).toBeGreaterThan(0);
      expect(bytes).toBeLessThanOrEqual(32 * 1024 * 1024);
    }
  });

  test("an output flood stops at 64 KB, keeping exactly what fits", async ({ page }) => {
    const result = await run(page, 'for (let i = 0; i < 100000; i++) console.log("line " + i);');
    expect(result.state).toBe("output-limit");
    expect(result.status).toBe("Stopped: the program printed more than 64 KB. The output below is cut off there.");
    expect(new TextEncoder().encode(result.output).length).toBe(64 * 1024);
    expect(result.output.startsWith("line 0\nline 1\n")).toBe(true);
    const huge = await run(page, 'console.log("x".repeat(200000));');
    expect(huge.state).toBe("output-limit");
    await stillWorks(page);
  });

  test("the frame's watchdog terminates a worker the guest interrupt can't reach", async ({ page }) => {
    // One long native operation (BigInt to string, about 2 s here) gives the
    // interrupt handler no chance to run. With a 0.5 s deadline and 0.5 s
    // grace, only the external watchdog can stop it, at about 1 s.
    const result = await page.evaluate(async () => {
      const { createJavaScriptRunner } = await import("./ui/js/run/javascriptRunner.js");
      const { RUN_LIMITS } = await import("./ui/js/run/runtimeManifest.js");
      const runner = createJavaScriptRunner({ limits: { ...RUN_LIMITS, deadlineMs: 500, watchdogGraceMs: 500 } });
      await runner.run("1;");
      const t = performance.now();
      const stuck = await runner.run('console.log("before");\nconst x = 7n ** 300000n;\nconsole.log(x.toString().length);');
      const ms = performance.now() - t;
      const after = await runner.run('console.log("after watchdog")');
      runner.dispose();
      return { status: stuck.status, message: stuck.failure.message, output: stuck.output.map((o) => o.text).join(""), ms, after: after.output.map((o) => o.text).join("") };
    });
    expect(result.status).toBe("timeout");
    expect(result.message).toBe("stopped by the watchdog");
    expect(result.output).toBe("before\n");
    expect(result.ms).toBeLessThan(1800);
    expect(result.after).toBe("after watchdog\n");
  });

  test("repeated failures and cancellations leave one sandbox and a working runtime", async ({ page }) => {
    // Fast failures run to their own result (they can finish before any
    // click could stop them); the endless loop is stopped while running.
    for (const [program, expected] of [["function f() { f(); } f();", "stack"], ["let a = []; while (true) a.push(new Uint8Array(1 << 20));", "memory"]]) {
      expect((await run(page, program)).state).toBe(expected);
      await expect(page.locator("#runBtn")).toHaveText("Run");
    }
    for (let i = 0; i < 3; i++) {
      await page.locator("#codeInput").fill("while (true) {}");
      await page.locator("#runBtn").click();
      await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "running");
      await expect(page.locator("#runBtn")).toHaveText("Stop");
      await page.locator("#runBtn").click();
      await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "cancelled");
      await expect(page.locator("#runBtn")).toHaveText("Run");
    }
    await stillWorks(page);
    await expect(page.locator("iframe.run-sandbox")).toHaveCount(1);
  });

  test("lifecycle: a bounded mix of runs, failures and cancellations leaves nothing piling up", async ({ page }) => {
    const report = await page.evaluate(async () => {
      const { createJavaScriptRunner } = await import("./ui/js/run/javascriptRunner.js");
      const runner = createJavaScriptRunner();
      const statuses = [];
      const snapshots = [];
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      // Cancel while loading, immediately, twice in a row.
      const loading = runner.run('console.log("x")');
      runner.cancel();
      runner.cancel();
      statuses.push((await loading).status);
      for (let round = 0; round < 3; round++) {
        statuses.push((await runner.run('console.log("ok")')).status);
        statuses.push((await runner.run("let x = ;")).status);
        statuses.push((await runner.run("null.x;")).status);
        statuses.push((await runner.run("let a = []; while (true) a.push(new Uint8Array(1 << 20));")).status);
        statuses.push((await runner.run("function f() { f(); } f();")).status);
        statuses.push((await runner.run('for (;;) console.log("flood flood flood");')).status);
        // Stop while running, then run again at once.
        const busy = runner.run("while (true) {}");
        await sleep(100);
        runner.cancel();
        statuses.push((await busy).status);
        // Immediate repeated actions: start, cancel straight away, start again.
        const quick = runner.run("while (true) {}");
        runner.cancel();
        statuses.push((await quick).status);
        snapshots.push(await runner.stats());
      }
      statuses.push((await runner.run('console.log("still works")')).status);
      const final = await runner.stats();
      return { statuses, snapshots, final, frames: document.querySelectorAll("iframe.run-sandbox").length };
    });
    expect(report.statuses[0]).toBe("cancelled");
    expect(report.statuses.slice(1, 9)).toEqual(["succeeded", "syntax", "runtime", "memory", "stack", "output-limit", "cancelled", "cancelled"]);
    expect(report.statuses.at(-1)).toBe("succeeded");
    // Nothing accumulates: one frame, at most one worker, no outstanding
    // object URLs, no leftover listeners or active runs, round after round.
    for (const s of [...report.snapshots, report.final]) {
      expect(s.active).toBe(false);
      expect(s.listeners).toBe(0);
      expect(s.frame.workersAlive).toBeLessThanOrEqual(1);
      expect(s.frame.urlsOutstanding).toBe(0);
      expect(s.frame.running).toBe(false);
    }
    expect(report.frames).toBeLessThanOrEqual(2); // this runner's frame (plus the page's own, if it ran)
  });

  test("rapid Run/Stop clicks in the interface stay consistent", async ({ page }) => {
    await page.locator("#codeInput").fill("while (true) {}");
    for (let i = 0; i < 5; i++) {
      await page.locator("#runBtn").click();
      await page.locator("#runBtn").click();
    }
    await expect(page.locator("#runBtn")).toHaveText("Run");
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "cancelled");
    await stillWorks(page);
    await expect(page.locator("iframe.run-sandbox")).toHaveCount(1);
  });
});
