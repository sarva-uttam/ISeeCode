// Stage 7D: Python Run's limits and sandbox boundaries, with the real
// vendored Pyodide runtime. Every stress case is bounded: 2 s deadline,
// 64 MiB engine memory, 64 KB output.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";

// Each test loads the real runtime (about 14 MB, 2–3 s to start) and some
// spin a CPU for seconds, so they get more time than the default.
test.describe.configure({ mode: "serial", timeout: 120000 });

const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running']):not([data-state='preparing'])";

async function run(page, code) {
  await page.locator("#codeInput").fill(code);
  await page.locator("#runBtn").click();
  const status = page.locator(FINAL);
  await status.waitFor({ timeout: 60000 });
  return {
    state: await status.getAttribute("data-state"),
    status: await status.textContent(),
    output: (await page.locator("#runOutput").textContent()) || "",
  };
}

async function stillWorks(page) {
  const result = await run(page, 'print("still works")');
  expect(result.state).toBe("succeeded");
  expect(result.output).toBe("still works\n");
}

// Runs programs with a runner made in the page (not the app's), returning
// plain results.
async function withRunner(page, programs, { weaken = false } = {}) {
  return page.evaluate(async ({ programs, weaken }) => {
    const { createPythonRunner } = await import("./ui/js/run/pythonRunner.js");
    const { buildPythonSandboxDocument } = await import("./ui/js/run/pythonSandboxFrame.js");
    // weaken: the same sandbox with 'unsafe-eval' added, so Python certainly
    // reaches the worker's global object. Measures what an escape would
    // expose; never used by the app.
    const buildDocument = weaken
      ? (options) => buildPythonSandboxDocument(options).replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' 'unsafe-eval'")
      : buildPythonSandboxDocument;
    const runner = createPythonRunner({ buildDocument });
    window.__probeRunner = runner;
    const results = [];
    for (const source of programs) {
      let messages = 0;
      const r = await runner.run(source, { onOutput: () => (messages += 1) });
      results.push({ status: r.status, failure: r.failure, output: r.output.map((o) => o.text).join(""), stderr: r.output.filter((o) => o.stream === "stderr").map((o) => o.text).join(""), messages, durationMs: r.durationMs, preparing: r.preparing, engineMemoryBytes: r.engineMemoryBytes });
    }
    const stats = await runner.stats();
    return { results, stats, frames: document.querySelectorAll("iframe.run-sandbox").length };
  }, { programs, weaken });
}

test.describe("Run Python: limits", () => {
  test.beforeEach(async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
  });

  test("an infinite loop is stopped at the 2-second deadline by terminating the worker; the page stays responsive", async ({ page }) => {
    await run(page, 'print("warm")');
    // Every run is followed by preparing a fresh interpreter (1–3 s, several
    // more when the machine is busy). Wait for it, so the time below measures
    // the run and its 2-second deadline, not that preparation (Stage 8B.1:
    // measured 2.6–2.8 s idle and 5.1–5.7 s under parallel C# tests, while
    // running → timeout stayed 2.0–2.1 s).
    await expect(page.locator("#runLifecycle")).toHaveText("A fresh Python is ready for the next run.", { timeout: 30000 });
    await page.locator("#codeInput").fill('print("looping")\nwhile True:\n    pass');
    const started = Date.now();
    await page.locator("#runBtn").click();
    // The page is not blocked while Python spins.
    expect(await page.evaluate(() => 6 * 7)).toBe(42);
    await page.locator(FINAL).waitFor({ timeout: 30000 });
    const elapsed = Date.now() - started;
    await expect(page.locator("#runStatus")).toHaveText("Stopped: the program ran for more than 2 seconds. Check for a loop that never ends.");
    await expect(page.locator("#runOutput")).toHaveText("looping\n");
    expect(elapsed).toBeGreaterThanOrEqual(1900);
    expect(elapsed).toBeLessThan(6000);
    await expect(page.locator("#runLifecycle")).toHaveText("A fresh Python is ready for the next run.", { timeout: 30000 });
    await stillWorks(page);
  });

  test("recursion: Python's own limit gives a RecursionError; a raised limit that overflows the browser's stack is stopped and the worker replaced", async ({ page }) => {
    const deep = await run(page, "def down(n):\n    return down(n + 1)\ndown(0)");
    expect(deep.state).toBe("stack");
    expect(deep.status).toBe("RecursionError on line 2: too many nested function calls. Check for a function that keeps calling itself.");
    expect(deep.output).toContain("RecursionError: maximum recursion depth exceeded");
    const raised = await run(page, "import sys\nsys.setrecursionlimit(1000000)\ndef down(n):\n    return down(n + 1)\ndown(0)");
    expect(raised.state).toBe("stack");
    await stillWorks(page);
  });

  test("allocation pressure stops at the 64 MiB engine memory, in every allocation pattern, and the next run works", async ({ page }) => {
    const { results, stats } = await withRunner(page, [
      // 1 MiB at a time, reporting progress: MemoryError below 64 MiB.
      "blocks = []\nwhile True:\n    blocks.append(bytearray(1 << 20))\n    if len(blocks) % 8 == 0:\n        print(len(blocks))",
      // Many small objects: the interpreter itself runs out.
      "items = []\nwhile True:\n    items.append([0] * 64)",
      // Catching MemoryError and trying again: the deadline still holds.
      "blocks = []\nwhile True:\n    try:\n        blocks.append(bytearray(1 << 20))\n    except MemoryError:\n        blocks = blocks[1:]",
      // One huge request.
      "x = bytearray(200 * 1024 * 1024)",
      'print("after memory")',
    ]);
    const [blocks, small, retry, huge, after] = results;
    expect(blocks.status).toBe("memory");
    const counted = blocks.output.trim().split("\n").map(Number);
    // Allocation progress printed by the program itself: it got past 32 MiB
    // but never reached 64 MiB.
    expect(Math.max(...counted)).toBeGreaterThanOrEqual(32);
    expect(Math.max(...counted)).toBeLessThan(64);
    expect(["memory", "internal-error"]).toContain(small.status);
    expect(["memory", "timeout"]).toContain(retry.status);
    expect(huge.status).toBe("memory");
    expect(after.status).toBe("succeeded");
    expect(after.output).toBe("after memory\n");
    for (const r of [blocks, small, retry, huge]) expect(r.preparing).toBe(true);
    // Diagnostic only (reported by the untrusted worker): never above the cap.
    expect(after.engineMemoryBytes).toBeLessThanOrEqual(64 * 1024 * 1024);
    expect(stats.frame.workersAlive).toBe(1);
  });

  test("an output flood stops at exactly 64 KB, sent in a bounded number of messages", async ({ page }) => {
    const { results } = await withRunner(page, [
      'while True:\n    print("flood flood flood")',
      'print("x" * 10_000_000)',
      'print("é" * 40000)',
      'print("fits")',
    ]);
    const [flood, line, wide, fits] = results;
    expect(flood.status).toBe("output-limit");
    expect(new TextEncoder().encode(flood.output).length).toBe(65536);
    expect(flood.output.startsWith("flood flood flood\n")).toBe(true);
    // Output is batched: thousands of prints arrive in a few dozen messages.
    expect(flood.messages).toBeLessThan(100);
    expect(line.status).toBe("output-limit");
    expect(line.output).toBe("x".repeat(65536));
    expect(wide.status).toBe("output-limit");
    // Cut at a whole character: never a broken one.
    expect(wide.output).toBe("é".repeat(32768));
    expect(fits.output).toBe("fits\n");
    await expect(async () => {
      const r = await run(page, 'for i in range(100000):\n    print("line", i)');
      expect(r.state).toBe("output-limit");
      expect(r.status).toBe("Stopped: the program printed more than 64 KB. The output below is cut off there.");
    }).toPass({ timeout: 60000 });
  });

  test("the outer boundary holds even if Python reaches the worker's JavaScript (deliberately weakened sandbox)", async ({ page }) => {
    // A blocked attempt may still appear as a request that fails before it
    // leaves the browser; what must never happen is a response.
    const reached = [];
    const failed = [];
    page.context().on("response", (r) => r.url().includes("leak=1") && reached.push(r.url()));
    page.context().on("requestfinished", (r) => r.url().includes("leak=1") && reached.push(r.url()));
    page.context().on("requestfailed", (r) => r.url().includes("leak=1") && failed.push(r.failure()?.errorText || ""));
    await page.evaluate(() => localStorage.setItem("probe-secret", "app-data"));
    const leak = new URL("/index.html?leak=1", page.url()).href;
    const probe = [
      "from pyodide.ffi import to_js",
      "g = to_js([]).constructor.constructor('return globalThis')()",
      "out = []",
      "def attempt(name, fn):",
      "    try:",
      "        value = fn()",
      "        out.append(f'{name}: ok {type(value).__name__}')",
      "    except Exception as e:",
      "        text = str(e)",
      "        kind = next((k for k in ['SecurityError', 'NetworkError', 'NS_ERROR_FAILURE', 'TypeError', 'blocked by the sandbox', 'AttributeError'] if k in text or k == type(e).__name__), type(e).__name__)",
      "        out.append(f'{name}: {kind}')",
      "attempt('global', lambda: g.constructor.name)",
      "attempt('parent', lambda: g.parent.document)",
      "attempt('localStorage', lambda: g.localStorage.getItem('probe-secret'))",
      "attempt('indexedDB', lambda: g.indexedDB.open('x'))",
      "attempt('caches', lambda: g.caches.keys())",
      `attempt('xhr', lambda: (lambda x: (x.open('GET', '${leak}', False), x.send()))(g.XMLHttpRequest.new()))`,
      `attempt('importScripts', lambda: g.WorkerGlobalScope.prototype.importScripts.call(g, '${leak}'))`,
      `attempt('fetch', lambda: g.WorkerGlobalScope.prototype.fetch.call(g, '${leak}'))`,
      `attempt('websocket', lambda: g.WebSocket.new('${leak.replace("http", "ws")}'))`,
      `attempt('import', lambda: g.eval("import('${leak}')"))`,
      "attempt('worker', lambda: g.Worker.new('data:text/javascript,1'))",
      // Is the private port reachable from the global object?
      "ports = g.eval('Object.getOwnPropertyNames(self).filter((n) => { try { return self[n] instanceof MessagePort; } catch (e) { return false; } }).length')",
      "out.append('ports: ' + str(ports))",
      "print(chr(10).join(out))",
    ].join("\n");
    const { results, stats } = await withRunner(page, [
      probe,
      // Forging a result on the worker's default channel.
      "from pyodide.ffi import to_js\ng = to_js([]).constructor.constructor('return globalThis')()\ng.postMessage('forged')\nprint('still running')\nwhile True:\n    pass",
      'print("after forgery")',
      // Bypassing the output cap by posting directly.
      "from pyodide.ffi import to_js\ng = to_js([]).constructor.constructor('return globalThis')()\ng.postMessage('y' * 2_000_000)\nwhile True:\n    pass",
      'print("after bypass")',
    ], { weaken: true });
    const [escape, forged, afterForged, bypass, afterBypass] = results;
    expect(escape.status).toBe("succeeded");
    const seen = Object.fromEntries(escape.output.trim().split("\n").map((line) => line.split(": ")));
    expect(seen.global).toBe("ok str"); // reached the worker's global object
    expect(seen.parent).toBe("AttributeError");
    expect(["AttributeError", "SecurityError"]).toContain(seen.localStorage);
    expect(seen.indexedDB).toBe("SecurityError");
    expect(["AttributeError", "SecurityError", "NS_ERROR_FAILURE"]).toContain(seen.caches); // Firefox has caches, but using it fails
    expect(seen.xhr).toBe("NetworkError");
    expect(["NetworkError", "TypeError"]).toContain(seen.importScripts);
    expect(seen.worker).toBe("AttributeError");
    expect(seen.ports).toBe("0");
    expect(forged.status).toBe("sandbox-violation");
    expect(forged.output).not.toContain("forged");
    expect(afterForged.output).toBe("after forgery\n");
    expect(bypass.status).toBe("sandbox-violation");
    expect(bypass.output.length).toBeLessThan(100);
    expect(afterBypass.output).toBe("after bypass\n");
    expect(stats.frame.violations).toBe(2);
    expect(stats.frame.workersAlive).toBe(1);
    // Asynchronous attempts (fetch, WebSocket, import) had time to fail.
    await page.waitForTimeout(1000);
    expect(reached).toEqual([]);
    for (const reason of failed) expect(reason).toMatch(/csp|CSP|blocked|NS_ERROR/i);
  });

  test("lifecycle: a bounded mix of runs, failures, Stops and restarts leaves one worker, one port and nothing outstanding", async ({ page }) => {
    const report = await page.evaluate(async () => {
      const { createPythonRunner } = await import("./ui/js/run/pythonRunner.js");
      const runner = createPythonRunner();
      const statuses = [];
      const snapshots = [];
      const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
      // A worker being prepared holds its script URL until it is ready; counts
      // are taken once the fresh worker is ready.
      const ready = async () => {
        for (let i = 0; i < 300 && runner.lifecycle !== "ready"; i++) await sleep(100);
      };
      // Cancel while loading, twice in a row.
      const loading = runner.run('print("x")');
      runner.cancel();
      runner.cancel();
      statuses.push((await loading).status);
      for (let round = 0; round < 2; round++) {
        statuses.push((await runner.run('print("ok")')).status);
        statuses.push((await runner.run("x = ")).status);
        statuses.push((await runner.run("None.x")).status);
        statuses.push((await runner.run("x = input()")).status);
        statuses.push((await runner.run("b = []\nwhile True:\n    b.append(bytearray(1 << 20))")).status);
        statuses.push((await runner.run("def f():\n    f()\nf()")).status);
        statuses.push((await runner.run('while True:\n    print("flood flood flood")')).status);
        const busy = runner.run("while True:\n    pass");
        await sleep(300);
        runner.cancel();
        statuses.push((await busy).status);
        // Immediately again while the fresh worker is prepared, then stop straight away.
        const quick = runner.run("while True:\n    pass");
        runner.cancel();
        statuses.push((await quick).status);
        statuses.push((await runner.run("while True:\n    pass")).status);
        await ready();
        snapshots.push(await runner.stats());
      }
      statuses.push((await runner.run('print("still works")')).status);
      await ready();
      const final = await runner.stats();
      return { statuses, snapshots, final, frames: document.querySelectorAll("iframe.run-sandbox").length };
    });
    expect(report.statuses[0]).toBe("cancelled");
    expect(report.statuses.slice(1, 11)).toEqual(["succeeded", "syntax", "runtime", "input-unsupported", "memory", "stack", "output-limit", "cancelled", "cancelled", "timeout"]);
    expect(report.statuses.at(-1)).toBe("succeeded");
    for (const s of [...report.snapshots, report.final]) {
      expect(s.active).toBe(false);
      expect(s.listeners).toBe(0);
      expect(s.frame.workersAlive).toBe(1);
      expect(s.frame.workersAliveMax).toBe(1);
      expect(s.frame.portsOpen).toBe(1);
      expect(s.frame.urlsOutstanding).toBe(0);
      expect(s.frame.running).toBe(false);
    }
    // A new worker after every run that reached Python: up to 9 per round,
    // plus the first and the last run. A Stop that arrives while the fresh
    // worker is still being prepared (both Stops in a round, on a fast
    // machine) has run nothing, so that worker is kept.
    expect(report.final.frame.workersCreated).toBeGreaterThanOrEqual(1 + 7 * 2 + 1);
    expect(report.final.frame.workersCreated).toBeLessThanOrEqual(1 + 9 * 2 + 1);
    expect(report.frames).toBe(1);
  });

  test("rapid Run/Stop clicks in the interface stay consistent", async ({ page }) => {
    await run(page, 'print("warm")');
    await page.locator("#codeInput").fill("while True:\n    pass");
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
