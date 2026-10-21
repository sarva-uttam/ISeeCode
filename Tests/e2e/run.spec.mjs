// Stage 7B: running JavaScript with the real vendored QuickJS runtime in its
// sandbox. No mocked runtime: every test loads ui/vendor/quickjs.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, fileAction } from "./helpers.mjs";
import { getLesson } from "../../ui/js/content/lessons/index.js";
import AxeBuilder from "@axe-core/playwright";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  return errors;
}

const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running'])";

async function setCode(page, code) {
  await page.locator("#codeInput").fill(code);
}

async function run(page, code) {
  if (code !== undefined) await setCode(page, code);
  await page.locator("#runBtn").click();
  const status = page.locator(FINAL);
  await status.waitFor({ timeout: 30000 });
  return {
    state: await status.getAttribute("data-state"),
    status: await status.textContent(),
    output: (await page.locator("#runOutput").textContent()) || "",
  };
}

test.describe("Run JavaScript", () => {
  test.beforeEach(async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
  });

  for (const [lessonId, expected] of [["parts-of-code", "Big\n10\n"], ["assignment", "46\n4\nage is 46\n"], ["conditions", "10\n"], ["loops", "1\n2\n3\nDone\n1\n2\n3\n"], ["functions", "5\n9\nundefined\n"], ["program-structure", "Start\n5\n"]]) {
    test(`the ${lessonId} lesson's Try it program prints exactly its output`, async ({ page }) => {
      const errors = trackErrors(page);
      const result = await run(page, getLesson("javascript", lessonId).tryCode);
      expect(result.state).toBe("succeeded");
      expect(result.output).toBe(expected);
      await expect(page.locator(".run-meta")).toContainText("QuickJS (quickjs-emscripten 0.32.0, release-sync build), not your browser's own JavaScript engine");
      expect(errors).toEqual([]);
    });
  }

  test("a program that prints nothing says so; formatting of values is bounded and documented", async ({ page }) => {
    expect((await run(page, getLesson("javascript", "variables").tryCode)).status).toBe("Finished. The program printed nothing.");
    const result = await run(page, 'const o = { a: 1, b: "x", n: [1, [2, [3]]] };\no.self = o;\nconsole.log(undefined, null, -0, 2n, true, [1, 2], o);\nconsole.log(function greet() {}, new Error("boom"), Symbol("s"));\nconsole.log(Array.from({ length: 150 }, (_, i) => i).length, Array.from({ length: 150 }, (_, i) => i));');
    expect(result.state).toBe("succeeded");
    const lines = result.output.split("\n");
    expect(lines[0]).toBe('undefined null -0 2n true [1, 2] { a: 1, b: "x", n: [1, [Array]], self: [Circular] }');
    expect(lines[1]).toBe("[Function: greet] Error: boom Symbol(s)");
    expect(lines[2]).toMatch(/^150 \[0, 1, 2, .*, 99, … 50 more items\]$/);
  });

  test("HTML-like output is shown literally, and console.error output is marked without relying on colour", async ({ page }) => {
    const result = await run(page, 'console.log("<b>bold?</b>");\nconsole.error("<img src=x onerror=alert(1)>");');
    expect(result.output).toBe("<b>bold?</b>\n<img src=x onerror=alert(1)>\n");
    expect(await page.locator("#runOutput b, #runOutput img, #outputContent img").count()).toBe(0);
    const stderr = page.locator("#runOutput .run-stderr");
    await expect(stderr).toHaveText("<img src=x onerror=alert(1)>\n");
    expect(await stderr.evaluate((el) => getComputedStyle(el).fontStyle)).toBe("italic");
    await expect(page.locator(".run-legend")).toContainText("shown in italics");
  });

  // DESKTOP-ACCESSIBILITY: Run's states pass the automated WCAG 2.2 A/AA
  // checks in both themes; the outcome is announced once through the status,
  // and the output itself is not a live region, so a flood isn't read aloud.
  test("accessibility: running, Stop, output, errors and a long output", async ({ page }) => {
    const axe = async () => (await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => window.__iseecode.preferences.set({ theme: t }), theme);
      expect((await run(page, 'console.log("Hello");')).state).toBe("succeeded");
      expect(await axe(), `${theme} succeeded`).toEqual([]);
      expect((await run(page, 'console.log("first");\nlet b = c + 1;')).state).toBe("runtime");
      expect(await axe(), `${theme} error`).toEqual([]);
      await setCode(page, 'for (let i = 0; i < 2000; i++) console.log("line " + i);');
      await page.evaluate(() => {
        window.__announced = [];
        if (window.__announceWatch) return;
        window.__announceWatch = new MutationObserver(() => { const t = document.getElementById("announcer").textContent; if (t) window.__announced.push(t); });
        window.__announceWatch.observe(document.getElementById("announcer"), { childList: true, characterData: true, subtree: true });
      });
      const flood = await run(page);
      expect(flood.state).toBe("succeeded");
      expect(await axe(), `${theme} long output`).toEqual([]);
      // The output can be reached and scrolled by keyboard, and isn't live.
      await expect(page.locator("#runOutput")).toHaveAttribute("tabindex", "0");
      await expect(page.locator("#runOutput")).toHaveAttribute("aria-label", "Program output");
      expect(await page.locator("#runOutput").evaluate((el) => el.closest("[aria-live], [role=status], [role=log], [role=alert]"))).toBeNull();
      await expect(page.locator("#runStatus")).toHaveAttribute("role", "status");
      // The run is announced once, as its status line; no printed line is
      // announced. (The live explanation may announce the line being edited.)
      await expect.poll(() => page.evaluate(() => window.__announced.filter((t) => t === document.getElementById("runStatus").textContent).length), { message: JSON.stringify(await page.evaluate(() => window.__announced)) }).toBe(1);
      expect(await page.evaluate(() => window.__announced.filter((t) => /line \d+$/m.test(t) && !/^Line \d+:/.test(t)))).toEqual([]);
      expect(flood.output.split("\n").length).toBeGreaterThan(100);
    }
    // While running, the button is named Stop and the state is a status.
    // (The scan can outlast the 2 s run deadline on a loaded machine, so
    // Stop is checked on a second run, pressed straight away.)
    await setCode(page, "while (true) {}");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await expect(page.locator("#runStatus")).toHaveAttribute("role", "status");
    expect(await axe(), "running").toEqual([]);
    await page.locator(FINAL).waitFor({ timeout: 30000 });
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await page.locator("#runBtn").press("Enter");
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "cancelled");
    expect(await axe(), "stopped").toEqual([]);
  });

  // LESSON-PROGRAM-LAYOUT: what the lesson says about this runner holds here.
  test("program layout: a function declaration can be called above it; a const can't be used before its line; no page or modules", async ({ page }) => {
    const hoisted = await run(page, "console.log(add(2, 3));\nfunction add(a, b) {\n  return a + b;\n}");
    expect(hoisted.state).toBe("succeeded");
    expect(hoisted.output).toBe("5\n");
    const early = await run(page, "console.log(total);\nconst total = 5;");
    expect(early.state).toBe("runtime");
    expect(early.status).toMatch(/^ReferenceError on line 1/);
    expect((await run(page, "document.title;")).status).toMatch(/^ReferenceError on line 1, column \d+: 'document' is not defined$/);
    expect((await run(page, 'import x from "y";')).state).toBe("syntax");
  });

  test("syntax and runtime errors are reported with their location; output before a runtime error is kept", async ({ page }) => {
    const syntax = await run(page, "let x = ;");
    expect(syntax.state).toBe("syntax");
    expect(syntax.status).toBe("Syntax error on line 1, column 9: unexpected token in expression: ';'. Nothing was run.");
    expect(syntax.output).toBe("");
    const runtime = await run(page, 'console.log("first");\nlet b = c + 1;');
    expect(runtime.state).toBe("runtime");
    expect(runtime.status).toBe("ReferenceError on line 2, column 9: 'c' is not defined");
    expect(runtime.output).toBe("first\n");
    const thrown = await run(page, 'throw new TypeError("custom");');
    expect(thrown.status).toMatch(/^TypeError on line 1, column \d+: custom$/);
    // A bare thrown value with plenty of memory is a runtime error, not "out of memory".
    const bare = await run(page, "throw undefined;");
    expect(bare.state).toBe("runtime");
  });

  test("unsupported features are explained, not hidden", async ({ page }) => {
    await run(page, "setTimeout(() => {}, 10);");
    await expect(page.locator(".run-hint")).toContainText("setTimeout isn't available here");
    const promise = await run(page, 'Promise.resolve().then(() => console.log("later"));\nconsole.log("now");');
    expect(promise.state).toBe("succeeded");
    expect(promise.output).toBe("now\n");
    await expect(page.locator(".run-hint")).toContainText("Promise callbacks (then, async functions) were not run");
    const module = await run(page, 'import fs from "fs";');
    expect(module.state).toBe("syntax");
    await expect(page.locator(".run-hint")).toContainText("Modules (import and export) aren't supported");
  });

  test("learner code can't reach host capabilities, the page or the network", async ({ page }) => {
    const requests = [];
    page.on("request", (r) => requests.push(r.url()));
    const result = await run(page, [
      'const names = ["fetch", "XMLHttpRequest", "WebSocket", "importScripts", "postMessage", "self", "window", "document", "localStorage", "indexedDB", "caches", "navigator", "require", "process", "setTimeout", "WebAssembly", "__iseecode_emit"];',
      'console.log(names.map((n) => n + ":" + typeof globalThis[n]).join(" "));',
      'const g = (function () { return this; })();',
      'console.log(g === globalThis, Function("return typeof fetch")(), eval("typeof document"));',
      'console.log(Object.getOwnPropertyNames(globalThis).filter((n) => /emit|iseecode|quickjs|wasm/i.test(n)).join(",") || "none");',
    ].join("\n"));
    expect(result.state).toBe("succeeded");
    const [first, second, third] = result.output.split("\n");
    for (const pair of first.split(" ")) expect(pair).toMatch(/:undefined$/);
    expect(second).toBe("true undefined undefined");
    expect(third).toBe("none");
    // After the runtime files are loaded, running makes no network requests.
    requests.length = 0;
    await run(page, 'console.log("again")');
    expect(requests).toEqual([]);
  });

  test("the sandbox frame is opaque-origin with a strict policy, and is reused", async ({ page }) => {
    await run(page, 'console.log("one")');
    const frame = page.locator("iframe.run-sandbox");
    await expect(frame).toHaveCount(1);
    expect(await frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(await frame.getAttribute("aria-hidden")).toBe("true");
    const srcdoc = await frame.getAttribute("srcdoc");
    expect(srcdoc).toContain("connect-src 'none'");
    expect(srcdoc).toContain("default-src 'none'");
    expect(srcdoc).not.toContain("allow-same-origin");
    // The application can't reach into it, and it can't reach the application.
    expect(await frame.evaluate((el) => { try { return el.contentWindow.document.title; } catch (e) { return e.name; } })).toBe("SecurityError");
    for (let i = 0; i < 8; i++) expect((await run(page, `console.log(${i})`)).output).toBe(`${i}\n`);
    await expect(page.locator("iframe.run-sandbox")).toHaveCount(1);
  });

  test("defence in depth: under the sandbox policy, the frame and its worker can't use the network or this site's storage", async ({ page }) => {
    const leaks = [];
    page.on("request", (r) => r.url().includes("leak=1") && leaks.push(r.url()));
    await page.evaluate(() => localStorage.setItem("probe-secret", "app-data"));
    const seen = await page.evaluate(async () => {
      const { sandboxPolicy } = await import("./ui/js/run/sandboxFrame.js");
      const nonce = "n" + Math.random().toString(16).slice(2);
      const target = new URL("index.html?leak=1", document.baseURI).href;
      const script = `
        const report = (v) => parent.postMessage(v, "*");
        try { report("frame storage: " + localStorage.getItem("probe-secret")); } catch (e) { report("frame storage: " + e.name); }
        try { report("frame parent: " + parent.document.title); } catch (e) { report("frame parent: " + e.name); }
        fetch(${JSON.stringify(target)}).then(() => report("frame fetch: allowed"), (e) => report("frame fetch: " + e.name));
        const w = new Worker(URL.createObjectURL(new Blob([\`
          fetch(${JSON.stringify(target)}).then(() => postMessage("worker fetch: allowed"), (e) => postMessage("worker fetch: " + e.name));
          try { importScripts(${JSON.stringify(target)}); postMessage("worker importScripts: allowed"); } catch (e) { postMessage("worker importScripts: " + e.name); }
          try { indexedDB.open("x"); postMessage("worker indexedDB: allowed"); } catch (e) { postMessage("worker indexedDB: " + e.name); }
        \`], { type: "text/javascript" })));
        w.onmessage = (e) => report(e.data);
      `;
      const frame = document.createElement("iframe");
      frame.setAttribute("sandbox", "allow-scripts");
      frame.srcdoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="${sandboxPolicy(nonce)}"><script nonce="${nonce}">${script}<\/script>`;
      const results = [];
      window.addEventListener("message", (e) => e.source === frame.contentWindow && results.push(e.data));
      document.body.append(frame);
      const deadline = Date.now() + 5000;
      while (results.length < 6 && Date.now() < deadline) await new Promise((r) => setTimeout(r, 50));
      frame.remove();
      return results.sort();
    });
    expect(seen).toEqual(["frame fetch: TypeError", "frame parent: SecurityError", "frame storage: SecurityError", "worker fetch: TypeError", "worker importScripts: NetworkError", "worker indexedDB: SecurityError"]);
    expect(leaks).toEqual([]);
  });

  test("Run becomes Stop while running; Stop cancels, keeps earlier output, and the next run works", async ({ page }) => {
    await setCode(page, 'console.log("started");\nwhile (true) {}');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "running");
    await expect(page.locator("#runOutput")).toHaveText("started\n");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "cancelled");
    await expect(page.locator("#runStatus")).toHaveText("Stopped by you.");
    await expect(page.locator("#runOutput")).toHaveText("started\n");
    await expect(page.locator("#runBtn")).toHaveText("Run");
    const next = await run(page, 'console.log("next")');
    expect(next.output).toBe("next\n");
  });

  test("editing marks output from older code; switching language cancels the run and clears it", async ({ page }) => {
    await run(page, 'console.log("v1")');
    await expect(page.locator(".run-stale")).toBeHidden();
    await page.locator("#codeInput").press("End");
    await page.keyboard.insertText("\n// edited");
    await expect(page.locator(".run-stale")).toBeVisible();
    await expect(page.locator(".run-stale")).toHaveText("The code has changed since this run. Run again to see the output for the current code.");
    // Edit while a run is in progress: the result arrives marked as older.
    await setCode(page, 'let s = 0; for (let i = 0; i < 2e6; i++) s += i; console.log("done");');
    await page.locator("#runBtn").click();
    await page.locator("#codeInput").press("End");
    await page.keyboard.insertText(" ");
    await page.locator(FINAL).waitFor({ timeout: 30000 });
    await expect(page.locator(".run-stale")).toBeVisible();
    // Language change during a run: cancelled, and no old output remains.
    await setCode(page, "while (true) {}");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await selectLanguage(page, "C++");
    await expect(page.locator("#runOutput")).toHaveCount(0);
    await expect(page.locator("#runNote")).toHaveText("Running C++ code is not available yet. Program output will appear here, separate from explanations.");
    await expect(page.locator("#runBtn")).toHaveText("Run");
    await expect(page.locator("#runBtn")).toBeHidden();
    await expect(page.locator("#outputDrawer")).toBeHidden();
  });

  test("Clear and loading other code stop a run in progress", async ({ page }) => {
    await setCode(page, "while (true) {}");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await expect(page.locator("#runBtn")).toHaveText("Run");
    await expect(page.locator("#runNote")).toContainText("Press Run to run this JavaScript on your device");
  });

  test("Explain still works and stays separate from output", async ({ page }) => {
    await run(page, 'let age = 20;\nconsole.log(age);');
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-item")).toHaveCount(2);
    // The walkthrough is the static explanation; the observed output stays in the Output panel.
    await expect(page.locator("#detailView #runOutput, #detailView .run-status")).toHaveCount(0);
    await expect(page.locator("#runOutput")).toHaveText("20\n");
  });
});

test.describe("Run JavaScript: loading", () => {
  test("cancelling while the runtime loads, then running normally", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    let release;
    const gate = new Promise((resolve) => (release = resolve));
    await page.route("**/ui/vendor/quickjs/quickjs.wasm", async (route) => {
      await gate;
      await route.continue().catch(() => {}); // the cancelled request may already be gone
    });
    await setCode(page, 'console.log("x")');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "loading");
    await expect(page.locator("#runStatus")).toHaveText("Loading the JavaScript runtime (first run only)…");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "cancelled");
    release();
    expect((await run(page)).output).toBe("x\n");
  });

  test("a missing or altered runtime file is a clear load failure, and Run recovers", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await page.route("**/ui/vendor/quickjs/quickjs.wasm", (route) => route.fulfill({ status: 404, body: "missing" }));
    const missing = await run(page, 'console.log("x")');
    expect(missing.state).toBe("load-failure");
    expect(missing.status).toBe("Couldn't start the JavaScript runtime: ui/vendor/quickjs/quickjs.wasm could not be downloaded (HTTP 404). Nothing was run. Press Run to try again.");
    await page.unroute("**/ui/vendor/quickjs/quickjs.wasm");
    await page.route("**/ui/vendor/quickjs/quickjs-runtime.js", (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "globalThis.tampered = true;" }));
    const altered = await run(page);
    expect(altered.state).toBe("load-failure");
    expect(altered.status).toContain("doesn't match its recorded checksum");
    await page.unroute("**/ui/vendor/quickjs/quickjs-runtime.js");
    expect((await run(page)).output).toBe("x\n");
  });

  test("a load that takes too long fails with a bounded timeout", async ({ page }) => {
    await freshPage(page);
    await page.route("**/ui/vendor/quickjs/quickjs.wasm", () => {}); // never answers
    const result = await page.evaluate(async () => {
      const { createJavaScriptRunner } = await import("./ui/js/run/javascriptRunner.js");
      const { RUN_LIMITS } = await import("./ui/js/run/runtimeManifest.js");
      const runner = createJavaScriptRunner({ limits: { ...RUN_LIMITS, loadTimeoutMs: 1500 } });
      const started = performance.now();
      const r = await runner.run('console.log("x")');
      return { status: r.status, message: r.failure.message, ms: performance.now() - started };
    });
    expect(result.status).toBe("load-failure");
    expect(result.message).toBe("loading took too long");
    expect(result.ms).toBeLessThan(5000);
  });

  test("runs under a /ISeeCode-VI/ subpath, loading the runtime from that path", async ({ page }) => {
    // The test server serves the site under /ISeeCode-VI/ too (like GitHub
    // Pages); these are the browser's real requests, not rewritten ones.
    const vendor = [];
    page.on("request", (request) => {
      const url = new URL(request.url());
      if (url.pathname.includes("/ui/vendor/quickjs/")) vendor.push(url.pathname);
    });
    await page.goto("/ISeeCode-VI/#/workspace");
    expect(new URL(page.url()).pathname).toBe("/ISeeCode-VI/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await selectLanguage(page, "JavaScript");
    const result = await run(page, 'console.log("from a subpath")');
    expect(result.output).toBe("from a subpath\n");
    expect(vendor.sort()).toEqual(["/ISeeCode-VI/ui/vendor/quickjs/quickjs-runtime.js", "/ISeeCode-VI/ui/vendor/quickjs/quickjs.wasm"]);
  });
});
