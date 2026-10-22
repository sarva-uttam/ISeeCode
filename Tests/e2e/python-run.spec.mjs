// Stage 7D: running Python with the real vendored Pyodide runtime in its
// sandbox. No mocked runtime: every test loads ui/vendor/pyodide.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage, fileAction, fillProgramInput } from "./helpers.mjs";
import { getLesson, listLessons } from "../../ui/js/content/lessons/index.js";

// Exact output of each Python lesson's Try it program under CPython 3.14
// (python3 -I -c, recorded 18 October 2026; parts-of-code re-recorded with
// CPython 3.14.4 on 19 October 2026, Stage 8D.1; assignment likewise,
// LESSON-ASSIGNMENT; program-structure likewise, LESSON-PROGRAM-LAYOUT).
const LESSON_OUTPUT = {
  "code-structure": "2\n",
  "parts-of-code": "Big\n10\n",
  variables: "",
  assignment: "46\n4\nage is 46\n",
  conditions: "10\n",
  loops: "1\n2\n3\nDone\n1\n2\n3\n",
  functions: "5\n9\nNone\n",
  "program-structure": "Start\n5\n3.0\n",
};

// Each test loads the real runtime (about 14 MB, 2–3 s to start, around a
// hundred MB of memory per page), so this file's tests run one after another
// rather than all at once.
test.describe.configure({ mode: "default", timeout: 120000 });

const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running']):not([data-state='preparing'])";

function trackErrors(page) {
  const errors = [];
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  page.on("console", (m) => m.type() === "error" && errors.push(`console: ${m.text()}`));
  return errors;
}

async function setCode(page, code) {
  await page.locator("#codeInput").fill(code);
}

async function run(page, code) {
  if (code !== undefined) await setCode(page, code);
  await page.locator("#runBtn").click();
  const status = page.locator(FINAL);
  await status.waitFor({ timeout: 60000 });
  return {
    state: await status.getAttribute("data-state"),
    status: await status.textContent(),
    output: (await page.locator("#runOutput").textContent()) || "",
    stderr: (await page.locator("#runOutput .run-stderr").allTextContents()).join(""),
  };
}

// Starts an endless program and presses Stop while it runs (once it has
// printed `printed`, if given). The 2-second deadline is real, so if a slow,
// heavily loaded test machine misses that window (the run times out first),
// the attempt is repeated.
async function runThenStop(page, code, printed = null) {
  await expect(async () => {
    await page.locator(FINAL).or(page.locator("#runNote")).first().waitFor({ state: "attached", timeout: 60000 });
    await expect(page.locator("#runBtn")).toHaveText("Run");
    await setCode(page, code);
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "running", { timeout: 10000 });
    if (printed) await expect(page.locator("#runOutput")).toHaveText(printed, { timeout: 1500 });
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "cancelled", { timeout: 10000 });
  }).toPass({ timeout: 100000 });
}

const pyodideRequests = (page) => {
  const seen = [];
  page.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    if (path.includes("/ui/vendor/pyodide/")) seen.push(path);
  });
  return seen;
};

test.describe("Run Python", () => {
  test.beforeEach(async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
  });

  test("every Python lesson's Try it program prints exactly CPython's output", async ({ page }) => {
    const errors = trackErrors(page);
    const ids = listLessons("python").map(({ id }) => id);
    expect(ids.sort()).toEqual(Object.keys(LESSON_OUTPUT).sort());
    for (const id of ids) {
      const result = await run(page, getLesson("python", id).tryCode);
      expect(result.state, id).toBe("succeeded");
      expect(result.output, id).toBe(LESSON_OUTPUT[id]);
      expect(result.status, id).toBe(LESSON_OUTPUT[id] ? "Finished." : "Finished. The program printed nothing.");
    }
    await expect(page.locator(".run-meta")).toContainText("Ran on this device with Pyodide 314.0.7 (CPython 3.14.2 compiled to WebAssembly), in a fresh interpreter used only for this run.");
    await expect(page.locator(".run-meta")).toContainText("Limits: 2 s, 64 MB engine memory, 64 KB output.");
    expect(errors).toEqual([]);
  });

  test("syntax and runtime errors are structured, with Python's own traceback; output before an error is kept", async ({ page }) => {
    const syntax = await run(page, 'print("never")\nif True\n    print(1)');
    expect(syntax.state).toBe("syntax");
    expect(syntax.status).toBe("SyntaxError on line 2: expected ':'. Nothing was run.");
    expect(syntax.output).toBe('  File "main.py", line 2\n    if True\n           ^\nSyntaxError: expected \':\'\n');
    const indent = await run(page, "def f():\nprint(1)");
    expect(indent.state).toBe("syntax");
    expect(indent.status).toBe("IndentationError on line 2: expected an indented block after function definition on line 1. Nothing was run.");
    const runtime = await run(page, 'print("before")\ntotal = 1\nprint(totl)');
    expect(runtime.state).toBe("runtime");
    expect(runtime.status).toBe("NameError on line 3: name 'totl' is not defined");
    expect(runtime.output).toBe("before\nTraceback (most recent call last):\n  File \"main.py\", line 3, in <module>\n    print(totl)\n          ^^^^\nNameError: name 'totl' is not defined. Did you mean: 'total'?\n");
    expect(runtime.stderr).toContain("Traceback (most recent call last):");
    await expect(page.locator(".run-legend")).toHaveText("Error output (standard error, such as tracebacks) is shown in italics.");
    // Frames from inside the runner never appear; only the learner's file.
    const nested = await run(page, "def half(n):\n    return n / 0\nprint(half(4))");
    expect(nested.status).toBe("ZeroDivisionError on line 2: division by zero");
    expect(nested.output).not.toContain("_pyodide");
    expect(nested.output).not.toContain("<exec>");
    expect(nested.output.match(/File "main.py"/g)).toHaveLength(2);
    // exit() with no error code is a normal finish.
    expect((await run(page, 'print("bye")\nimport sys\nsys.exit()\nprint("not reached")')).output).toBe("bye\n");
  });

  test("with an empty Program input given before running, input() reaches end of input (EOFError), as in Python; nothing is invented", async ({ page }) => {
    // Stage 8C: the program's standard input is the Program input box, which
    // is empty here. Python raises EOFError, which a program may catch.
    // (INTERACTIVE-INPUT: the box is used when "Provide input before
    // running" is open; otherwise Python asks in Output.)
    await fillProgramInput(page, "");
    const asked = await run(page, 'print("Hi")\nname = input("Your name? ")\nprint("Hello", name)');
    expect(asked.state).toBe("runtime");
    expect(asked.status).toBe("EOFError on line 2: EOF when reading a line");
    expect(asked.output.startsWith("Hi\nYour name? Traceback")).toBe(true);
    expect(asked.stderr).toContain("EOFError: EOF when reading a line");
    expect(asked.output).not.toContain("OSError");
    await expect(page.locator(".run-hint")).toContainText("more input than the Program input box holds");
    await expect(page.locator(".run-input")).toHaveText("Program input: none. A program that reads input finds end of input at once.");
    const stdin = await run(page, "import sys\nline = sys.stdin.readline()\nprint(repr(line))");
    expect(stdin.state).toBe("succeeded");
    expect(stdin.output).toBe("''\n");
    const caught = await run(page, 'try:\n    x = input()\nexcept EOFError:\n    x = "fallback"\nprint(x)');
    expect(caught.state).toBe("succeeded");
    expect(caught.output).toBe("fallback\n");
  });

  test("the standard library modules Run documents work; packages and the network don't", async ({ page }) => {
    const modules = ["math", "random", "string", "collections", "itertools", "functools", "datetime", "json", "re", "statistics", "fractions", "decimal", "textwrap", "time", "heapq", "bisect", "dataclasses", "enum", "typing", "copy", "operator"];
    const program = [
      `for name in ${JSON.stringify(modules)}:`,
      "    __import__(name)",
      "import math, random, statistics, json, re, datetime, collections, fractions, decimal, textwrap",
      "random.seed(1)",
      "print(math.isqrt(17), statistics.mean([1, 2, 3, 4]), json.dumps({'a': [1, 2]}), re.findall(r'\\d+', 'a1b22'))",
      "print(collections.Counter('banana').most_common(1), fractions.Fraction(1, 3) + fractions.Fraction(1, 6), decimal.Decimal('0.1') + decimal.Decimal('0.2'))",
      "print(datetime.date(2026, 10, 18).isoformat(), textwrap.shorten('hello there world', 12), random.randint(1, 100))",
    ].join("\n");
    const ok = await run(page, program);
    expect(ok.state).toBe("succeeded");
    expect(ok.output).toBe("4 2.5 {\"a\": [1, 2]} ['1', '22']\n[('a', 3)] 1/2 0.3\n2026-10-18 hello [...] 18\n");
    const missing = await run(page, "import requests");
    expect(missing.status).toBe("ModuleNotFoundError on line 1: No module named 'requests'");
    await expect(page.locator(".run-hint")).toContainText("Run includes Python's standard library only.");
    const requests = [];
    page.on("request", (r) => r.url().includes("leak=1") && requests.push(r.url()));
    const network = await run(page, 'import urllib.request\nurllib.request.urlopen("http://127.0.0.1:1/?leak=1")');
    expect(network.state).toBe("runtime");
    const install = await run(page, 'import micropip');
    expect(install.status).toBe("ModuleNotFoundError on line 1: No module named 'micropip'");
    expect(requests).toEqual([]);
  });

  test("learner code can't reach the page, storage, the network or the runner's internals (strict policy)", async ({ page }) => {
    const requests = [];
    page.context().on("request", (r) => r.url().includes("leak=1") && requests.push(r.url()));
    const result = await run(page, [
      // The js module is an empty object: no browser globals behind it.
      "import js",
      "print('js:', [n for n in ('document', 'window', 'self', 'fetch', 'localStorage', 'postMessage', 'XMLHttpRequest', 'Worker') if hasattr(js, n)])",
      "from pyodide.ffi import to_js",
      "try:",
      "    g = to_js([]).constructor.constructor('return globalThis')()",
      "    print('escape: reached', g)",
      "except Exception as e:",
      "    print('escape:', type(e).__name__, 'EvalError' in str(e))",
      "import pyodide_js",
      "try:",
      "    pyodide_js.loadPackage('numpy')",
      "    print('loadPackage: called')",
      "except Exception as e:",
      "    print('loadPackage:', type(e).__name__)",
    ].join("\n"));
    expect(result.state).toBe("succeeded");
    const lines = result.output.split("\n");
    expect(lines[0]).toBe("js: []");
    expect(lines[1]).toBe("escape: JsException True");
    expect(lines[2]).toMatch(/^loadPackage: /);
    // Once loaded, running makes no requests at all.
    const after = pyodideRequests(page);
    await run(page, 'print("again")');
    expect(after).toEqual([]);
    expect(requests).toEqual([]);
  });

  test("the Python sandbox frame is opaque-origin with the strict policy, separate from JavaScript's, and reused", async ({ page }) => {
    await run(page, 'print("one")');
    const frame = page.locator("iframe.run-sandbox[data-runtime='python']");
    await expect(frame).toHaveCount(1);
    expect(await frame.getAttribute("sandbox")).toBe("allow-scripts");
    expect(await frame.getAttribute("aria-hidden")).toBe("true");
    const srcdoc = await frame.getAttribute("srcdoc");
    expect(srcdoc).toContain("default-src 'none'");
    expect(srcdoc).toContain("connect-src 'none'");
    expect(srcdoc).not.toContain("'unsafe-eval'");
    expect(srcdoc).not.toContain("allow-same-origin");
    expect(await frame.evaluate((el) => { try { return el.contentWindow.document.title; } catch (e) { return e.name; } })).toBe("SecurityError");
    for (let i = 0; i < 5; i++) expect((await run(page, `print(${i})`)).output).toBe(`${i}\n`);
    await expect(page.locator("iframe.run-sandbox")).toHaveCount(1);
    // JavaScript keeps its own runtime and frame.
    await selectLanguage(page, "JavaScript");
    expect((await run(page, 'console.log("js")')).output).toBe("js\n");
    await expect(page.locator("iframe.run-sandbox")).toHaveCount(2);
    await selectLanguage(page, "Python");
    expect((await run(page, 'print("py")')).output).toBe("py\n");
    await expect(page.locator("iframe.run-sandbox")).toHaveCount(2);
  });

  test("each run starts clean: variables, imports, builtins and files from earlier runs are gone", async ({ page }) => {
    await run(page, [
      "secret = 42",
      "import builtins, random, sys",
      "builtins.extra = 'leaked'",
      "random.seed(5)",
      "sys.setrecursionlimit(50)",
      "open('notes.txt', 'w').write('x')",
    ].join("\n"));
    const second = await run(page, [
      "import builtins, os, sys",
      "print('secret' in globals(), hasattr(builtins, 'extra'), sys.getrecursionlimit() > 50, os.path.exists('notes.txt'))",
    ].join("\n"));
    expect(second.output).toBe("False False True False\n");
  });

  test("Run becomes Stop while running; Stop cancels, keeps earlier output, says a fresh Python is being prepared, and the next run works", async ({ page }) => {
    await run(page, 'print("warm")');
    // Output printed before the loop arrives while it runs (not only at the end).
    await setCode(page, 'print("started")\nwhile True:\n    pass');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await expect(page.locator("#runOutput")).toHaveText("started\n");
    await page.locator(FINAL).waitFor({ timeout: 60000 });
    await expect(page.locator("#runLifecycle")).toHaveText("A fresh Python is ready for the next run.", { timeout: 30000 });
    await runThenStop(page, 'print("started")\nwhile True:\n    pass', "started\n");
    await expect(page.locator("#runStatus")).toHaveText("Stopped by you.");
    await expect(page.locator("#runOutput")).toHaveText("started\n");
    await expect(page.locator("#runBtn")).toHaveText("Run");
    // A fresh interpreter follows every run: the panel says so until it's ready.
    await expect(page.locator("#runLifecycle")).toHaveText("Preparing a fresh Python for the next run (a few seconds). Run will wait for it.");
    await expect(page.locator("#runLifecycle")).toHaveText("A fresh Python is ready for the next run.", { timeout: 30000 });
    expect((await run(page, 'print("next")')).output).toBe("next\n");
  });

  test("a run started while a fresh Python is being prepared says so, then runs (after Stop and after a normal finish)", async ({ page }) => {
    await run(page, 'print("warm")');
    await runThenStop(page, "while True:\n    pass");
    await setCode(page, 'print("after stop")');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "preparing");
    await expect(page.locator("#runStatus")).toHaveText("Preparing a fresh Python for this run (a few seconds)…");
    await page.locator(FINAL).waitFor({ timeout: 60000 });
    await expect(page.locator("#runOutput")).toHaveText("after stop\n");
    // Straight after a run that finished normally, the next run waits too.
    await setCode(page, 'print("next")');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "preparing");
    await page.locator(FINAL).waitFor({ timeout: 60000 });
    await expect(page.locator("#runOutput")).toHaveText("next\n");
  });

  test("editing marks output from older code; switching language or loading other code cancels the run and clears it", async ({ page }) => {
    await run(page, 'print("v1")');
    await expect(page.locator(".run-stale")).toBeHidden();
    await page.locator("#codeInput").press("End");
    await page.keyboard.insertText("\n# edited");
    await expect(page.locator(".run-stale")).toBeVisible();
    await setCode(page, "while True:\n    pass");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await selectLanguage(page, "C++");
    await expect(page.locator("#runOutput")).toHaveCount(0);
    await expect(page.locator("#runNote")).toHaveText("Running C++ code is not available yet. Program output will appear here, separate from explanations.");
    await expect(page.locator("#runBtn")).toHaveText("Run");
    await selectLanguage(page, "Python");
    await setCode(page, "while True:\n    pass");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    page.once("dialog", (d) => d.accept());
    await fileAction(page, "clearBtn");
    await expect(page.locator("#runBtn")).toHaveText("Run");
    await expect(page.locator("#runNote")).toContainText("Press Run to run this Python on your device");
    expect((await run(page, 'print("fine")')).output).toBe("fine\n");
  });

  test("Explain still works and stays separate from output", async ({ page }) => {
    await run(page, "age = 20\nprint(age)");
    await page.getByRole("button", { name: "Explain", exact: true }).click();
    await expect(page.locator(".walk-item")).toHaveCount(2);
    await expect(page.locator("#detailView #runOutput, #detailView .run-status")).toHaveCount(0);
    await expect(page.locator("#runOutput")).toHaveText("20\n");
  });
});

test.describe("Run Python: loading", () => {
  test("the Python runtime is not downloaded on startup or for JavaScript, only on the first Python run", async ({ page }) => {
    const seen = pyodideRequests(page);
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await page.locator("#codeInput").fill('console.log("js")');
    await page.locator("#runBtn").click();
    await page.locator(FINAL).waitFor({ timeout: 30000 });
    await selectLanguage(page, "Python");
    await expect(page.locator("#runNote")).toHaveText("Press Run to run this Python on your device. Its output will appear here, separate from explanations. The first Python run downloads the Python runtime (about 14 MB) from this site.");
    expect(seen).toEqual([]);
    const result = await run(page, 'print("now")');
    expect(result.output).toBe("now\n");
    expect(seen.sort()).toEqual(["/ui/vendor/pyodide/pyodide-capped.asm.wasm", "/ui/vendor/pyodide/pyodide-runtime.js", "/ui/vendor/pyodide/python_stdlib.zip"]);
  });

  test("Stop during the download cancels it, and a later run loads normally", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    let release;
    const gate = new Promise((resolve) => (release = resolve));
    await page.route("**/ui/vendor/pyodide/pyodide-capped.asm.wasm", async (route) => {
      await gate;
      await route.continue().catch(() => {});
    });
    await setCode(page, 'print("x")');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "loading");
    await expect(page.locator("#runStatus")).toContainText("Downloading the Python runtime (first run only)");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", "cancelled");
    await expect(page.locator("#runBtn")).toHaveText("Run");
    release();
    await page.unroute("**/ui/vendor/pyodide/pyodide-capped.asm.wasm");
    expect((await run(page)).output).toBe("x\n");
    await expect(page.locator("iframe.run-sandbox[data-runtime='python']")).toHaveCount(1);
  });

  test("Stop while Python starts, then running normally", async ({ page }) => {
    await freshPage(page);
    const result = await page.evaluate(async () => {
      const { createPythonRunner } = await import("./ui/js/run/pythonRunner.js");
      const runner = createPythonRunner();
      const states = [];
      runner.subscribe((s) => states.push(s));
      const first = runner.run('print("x")', { onState: (s) => s === "starting" && runner.cancel() });
      const stopped = await first;
      const frames = document.querySelectorAll("iframe.run-sandbox").length;
      const next = await runner.run('print("y")');
      const stats = await runner.stats();
      runner.dispose();
      return { stopped: stopped.status, frames, next: next.output.map((o) => o.text).join(""), stats, states };
    });
    expect(result.stopped).toBe("cancelled");
    expect(result.frames).toBe(0);
    expect(result.next).toBe("y\n");
    expect(result.stats.frame.workersAlive).toBe(1);
    expect(result.states).toContain("starting");
  });

  test("a missing, altered or wrongly sized runtime file is a clear load failure, and Run recovers", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "Python");
    const wasm = "**/ui/vendor/pyodide/pyodide-capped.asm.wasm";
    await page.route(wasm, (route) => route.fulfill({ status: 404, body: "missing" }));
    const missing = await run(page, 'print("x")');
    expect(missing.state).toBe("load-failure");
    expect(missing.status).toBe("Couldn't start the Python runtime: ui/vendor/pyodide/pyodide-capped.asm.wasm could not be downloaded (HTTP 404). Nothing was run. Press Run to try again.");
    await page.unroute(wasm);
    // One flipped byte: same size, different checksum.
    await page.route(wasm, async (route) => {
      const response = await route.fetch();
      const body = await response.body();
      body[body.length - 1] ^= 0xff;
      await route.fulfill({ response, body });
    });
    const altered = await run(page);
    expect(altered.state).toBe("load-failure");
    expect(altered.status).toContain("doesn't match its recorded checksum");
    await page.unroute(wasm);
    await page.route("**/ui/vendor/pyodide/pyodide-runtime.js", (route) => route.fulfill({ status: 200, contentType: "text/javascript", body: "globalThis.tampered = true;" }));
    const short = await run(page);
    expect(short.status).toContain("ui/vendor/pyodide/pyodide-runtime.js is not the expected size");
    await page.unroute("**/ui/vendor/pyodide/pyodide-runtime.js");
    expect((await run(page)).output).toBe("x\n");
  });

  test("the frame refuses a runtime whose memory maximum isn't the expected 64 MiB, even when its checksum is accepted", async ({ page }) => {
    await freshPage(page);
    const result = await page.evaluate(async () => {
      const { createPythonRunner } = await import("./ui/js/run/pythonRunner.js");
      const { PYODIDE_RUNTIME } = await import("./ui/js/run/runtimeManifest.js");
      const { setWasmMemoryMaximum } = await import("./ui/js/run/wasmMemory.js");
      const original = new Uint8Array(await (await fetch("ui/vendor/pyodide/pyodide-capped.asm.wasm")).arrayBuffer());
      const outcomes = {};
      for (const pages of [2048, 65536]) {
        const changed = setWasmMemoryMaximum(original, pages).bytes;
        const hex = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", changed)), (b) => b.toString(16).padStart(2, "0")).join("");
        // A runner whose manifest accepts the altered file: only the frame's
        // own check of the bytes it compiles stands in the way.
        const runtime = { ...PYODIDE_RUNTIME, files: { ...PYODIDE_RUNTIME.files, wasm: { ...PYODIDE_RUNTIME.files.wasm, sha256: hex } } };
        const fetchImpl = (url, options) => String(url).endsWith(".wasm") ? Promise.resolve(new Response(changed.slice(0))) : fetch(url, options);
        const runner = createPythonRunner({ runtime, fetchImpl });
        const r = await runner.run('print("should not run")');
        outcomes[pages] = { status: r.status, message: r.failure.message, output: r.output.length };
        runner.dispose();
      }
      return outcomes;
    });
    expect(result[2048]).toEqual({ status: "load-failure", message: "the Python runtime's memory limits are not the expected ones (480–2048 pages)", output: 0 });
    expect(result[65536]).toEqual({ status: "load-failure", message: "the Python runtime's memory limits are not the expected ones (480–65536 pages)", output: 0 });
  });

  test("a download that takes too long fails with a bounded timeout", async ({ page }) => {
    await freshPage(page);
    await page.route("**/ui/vendor/pyodide/pyodide-capped.asm.wasm", () => {}); // never answers
    const result = await page.evaluate(async () => {
      const { createPythonRunner } = await import("./ui/js/run/pythonRunner.js");
      const { PYTHON_RUN_LIMITS } = await import("./ui/js/run/runtimeManifest.js");
      const runner = createPythonRunner({ limits: { ...PYTHON_RUN_LIMITS, downloadTimeoutMs: 1500 } });
      const started = performance.now();
      const r = await runner.run('print("x")');
      return { status: r.status, message: r.failure.message, ms: performance.now() - started };
    });
    expect(result.status).toBe("load-failure");
    expect(result.message).toBe("downloading the Python runtime took too long");
    expect(result.ms).toBeLessThan(5000);
  });

  test("runs under a /ISeeCode-VI/ subpath, loading the runtime from that path", async ({ page }) => {
    const vendor = pyodideRequests(page);
    await page.goto("/ISeeCode-VI/#/workspace");
    expect(new URL(page.url()).pathname).toBe("/ISeeCode-VI/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await selectLanguage(page, "Python");
    const result = await run(page, 'print("from a subpath")');
    expect(result.output).toBe("from a subpath\n");
    expect(vendor.sort()).toEqual(["/ISeeCode-VI/ui/vendor/pyodide/pyodide-capped.asm.wasm", "/ISeeCode-VI/ui/vendor/pyodide/pyodide-runtime.js", "/ISeeCode-VI/ui/vendor/pyodide/python_stdlib.zip"]);
  });
});
