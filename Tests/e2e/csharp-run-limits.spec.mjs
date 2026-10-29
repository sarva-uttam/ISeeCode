// Stage 8B: C# Run's limits, Stop, fresh state and sandbox boundaries, with
// the real vendored .NET runtime and Roslyn. Every stress case is bounded by
// the frame: 20 s to compile, 2 s to run, 512 MiB compiler and 128 MiB
// program memory, 64 KB output.
import { test, expect } from "@playwright/test";
import { freshPage } from "./helpers.mjs";
import { startStallWatch, stopStallWatch } from "./stalls.mjs";

test.describe.configure({ mode: "default", timeout: 240000 });

// Runs programs with a runner made in the page (not the app's), returning
// plain results. cancel: { state, afterMs } stops the run that long after it
// first reports that state. fresh: use a new runner (nothing loaded yet).
async function runAll(page, programs, { fresh = false, cancel = null, limits = null } = {}) {
  return page.evaluate(async ({ programs, fresh, cancel, limits }) => {
    const { createCSharpRunner } = await import("./ui/js/run/csharpRunner.js");
    const { CSHARP_RUN_LIMITS } = await import("./ui/js/run/runtimeManifest.js");
    if (fresh || limits || !window.__cs) {
      if (window.__cs) window.__cs.dispose();
      window.__cs = createCSharpRunner(limits ? { limits: { ...CSHARP_RUN_LIMITS, ...limits } } : {});
    }
    const runner = window.__cs;
    const results = [];
    for (const [i, source] of programs.entries()) {
      const states = [];
      let timer = 0;
      let messages = 0;
      const started = performance.now();
      const r = await runner.run(source, {
        onState: (state) => {
          states.push(state);
          if (cancel && i === 0 && state === cancel.state && !timer) timer = setTimeout(() => runner.cancel(), cancel.afterMs);
        },
        onOutput: () => (messages += 1),
      });
      clearTimeout(timer);
      results.push({ status: r.status, phase: r.phase, failure: r.failure, exitCode: r.exitCode, diagnostics: r.diagnostics, output: r.output.map((o) => o.text).join(""), outputBytes: new TextEncoder().encode(r.output.map((o) => o.text).join("")).length, messages, states, wallMs: Math.round(performance.now() - started), startedAt: Math.round(performance.timeOrigin + started), compileMs: r.compileMs, durationMs: r.durationMs });
    }
    const stats = await runner.stats();
    return { results, stats, frames: document.querySelectorAll("iframe.run-sandbox").length };
  }, { programs, fresh, cancel, limits });
}

const OK = 'System.Console.WriteLine("ok");';

// Calls a global JavaScript function from C#, the way the JSImport source
// generator does (public .NET API), as a deliberate attempt to reach the
// host. Returns nothing; failures surface as exceptions.
function callJs(fn, ...args) {
  const types = ["Discard", ...args.map(() => "String")].map((t) => `System.Runtime.InteropServices.JavaScript.JSMarshalerType.${t}`).join(", ");
  const sets = args.map((a, i) => `js[${i + 2}].ToJS(${JSON.stringify(a)});`).join(" ");
  return `{ var b = System.Runtime.InteropServices.JavaScript.JSFunctionBinding.BindJSFunction("${fn}", null, new System.Runtime.InteropServices.JavaScript.JSMarshalerType[] { ${types} });
  System.Span<System.Runtime.InteropServices.JavaScript.JSMarshalerArgument> js = new System.Runtime.InteropServices.JavaScript.JSMarshalerArgument[${args.length + 2}];
  js[0].Initialize(); js[1].Initialize(); ${sets}
  System.Runtime.InteropServices.JavaScript.JSFunctionBinding.InvokeJS(b, js); }`;
}
const attempt = (label, body) => `try { ${body} Console.WriteLine("${label}: called"); } catch (Exception e) { Console.WriteLine("${label}: " + e.GetType().Name + " " + e.Message.Split('\\n')[0]); }`;

function compileBomb(depth) {
  let body = Array.from({ length: depth }, (_, i) => `x${i + 1}.Length`).join(" + ");
  for (let i = depth; i > 0; i--) body = `O.M(x${i} => ${body})`;
  return `using System;\nint r = ${body};\nConsole.WriteLine(r);\nstatic class O { public static int M(Func<string, int> f) => 1; public static int M(Func<int, int> f) => 2; }\n`;
}
// Doubling a string constant: the compiler folds it, so it needs about
// 10 × 2^n characters of memory.
const doubling = (n) => `const string c0 = "0123456789";\n${Array.from({ length: n }, (_, i) => `const string c${i + 1} = c${i} + c${i};`).join("\n")}\nSystem.Console.WriteLine(c${n}.Length);\n`;

test.describe("Run C#: limits, Stop and boundaries", () => {
  test.beforeEach(async ({ page }) => {
    await freshPage(page);
  });

  test("program limits: time, output and memory, each followed by a working run", async ({ page }) => {
    // The page's longest main-thread pause during the runs, and when it
    // ended (DESKTOP-ACCEPTANCE-REVIEW: so a failure says which program was
    // running). TEST-RELIABILITY: only the part of a pause the application
    // could have caused counts towards the 1 s limit (stalls.mjs); the limit
    // is unchanged.
    await startStallWatch(page);
    const { results, stats } = await runAll(page, [
      "while (true) { }",
      OK,
      'while (true) System.Console.Write("x");',
      OK,
      "for (long i = 0; ; i++) System.Console.WriteLine(i);",
      OK,
      "var a = new long[200_000_000];\nSystem.Console.WriteLine(a.Length);",
      OK,
      'string s = "x";\nwhile (true) s += s;',
      OK,
      "var keep = new System.Collections.Generic.List<byte[]>();\nwhile (true) { var b = new byte[1 << 20]; b[0] = 1; keep.Add(b); }",
      OK,
      "await System.Threading.Tasks.Task.Delay(-1);",
      OK,
    ]);
    const pause = await stopStallWatch(page);
    // Recorded on every run, passing or not, so margins can be compared
    // between runs and machine conditions (TEST-RELIABILITY).
    test.info().annotations.push({ type: "timing", description: JSON.stringify({ pause, runMs: results.map((r) => r.durationMs), wallMs: results.map((r) => r.wallMs), statuses: results.map((r) => r.status) }) });
    const [loop, , flood, , lines, , big, , grow, , alloc, , never] = results;
    expect(loop.status).toBe("timeout");
    expect(loop.phase).toBe("run");
    expect(loop.durationMs).toBeGreaterThanOrEqual(1900);
    expect(loop.durationMs).toBeLessThan(4000);
    for (const r of [flood, lines]) {
      // The cap is checked by the frame; in a slower browser the deadline
      // can come first. Either way the output never exceeds 64 KB.
      expect(["output-limit", "timeout"]).toContain(r.status);
      expect(r.outputBytes).toBeLessThanOrEqual(64 * 1024);
    }
    expect(flood.status).toBe("output-limit");
    expect(flood.outputBytes).toBe(64 * 1024);
    expect(big.status).toBe("exception");
    expect(big.failure.name).toBe("System.OutOfMemoryException");
    expect(grow.status).toBe("exception");
    expect(grow.failure.name).toBe("System.OutOfMemoryException");
    expect(alloc.status).toBe("ended");
    expect(never.status).toBe("timeout");
    for (let i = 1; i < results.length; i += 2) expect(results[i].output, `run after ${i - 1}`).toBe("ok\n");
    const during = results.reduce((found, r, i) => (r.startedAt <= pause.endedAt ? i : found), -1);
    expect(pause.appMs, `longest main-thread pause ${pause.totalMs} ms during program ${during} (${results[during]?.status}), of which ${pause.machineMs} ms with the reference worker stopped too (the process or machine was stopped) and ${pause.appMs} ms with the page's own thread blocked`).toBeLessThan(1000);
    expect(stats.frame.workersAlive).toBeLessThanOrEqual(2);
    expect(stats.frame.violations).toBe(0);
  });

  test("compiler limits: time, memory and program size, each followed by a working run", async ({ page }) => {
    const { results, stats } = await runAll(page, [
      OK,
      compileBomb(18),
      OK,
      doubling(26),
      OK,
      doubling(20),
      OK,
    ]);
    const [, slow, afterSlow, memory, afterMemory, huge, afterHuge] = results;
    expect(slow.status).toBe("timeout");
    expect(slow.phase).toBe("compile");
    expect(slow.wallMs).toBeGreaterThanOrEqual(19000);
    expect(slow.wallMs).toBeLessThan(26000);
    expect(memory.status).toBe("compiler-failure");
    expect(memory.failure.message).toBe("Out of memory");
    expect(huge.status).toBe("too-large");
    for (const r of [afterSlow, afterMemory, afterHuge]) expect(r.output).toBe("ok\n");
    // Replaced after the timeout and after running out of memory; kept after
    // a compiled program that was too large.
    expect(stats.frame.compilersCreated).toBe(3);
    expect(stats.frame.violations).toBe(0);
  });

  test("Stop while downloading, while the compiler starts, while compiling and while running", async ({ page }) => {
    const download = await runAll(page, [OK, OK], { fresh: true, cancel: { state: "loading", afterMs: 0 } });
    expect(download.results[0].status).toBe("cancelled");
    expect(download.results[1].output).toBe("ok\n");

    const starting = await runAll(page, [OK, OK], { fresh: true, cancel: { state: "starting", afterMs: 0 } });
    expect(starting.results[0].status).toBe("cancelled");
    expect(starting.results[1].output).toBe("ok\n");

    const compiling = await runAll(page, [compileBomb(18), OK], { cancel: { state: "compiling", afterMs: 300 } });
    expect(compiling.results[0].status).toBe("cancelled");
    expect(compiling.results[0].wallMs).toBeLessThan(3000);
    expect(compiling.results[1].output).toBe("ok\n");

    const running = await runAll(page, ['System.Console.WriteLine("started");\nwhile (true) { }', OK], { cancel: { state: "running", afterMs: 300 } });
    expect(running.results[0].status).toBe("cancelled");
    expect(running.results[0].output).toBe("started\n");
    expect(running.results[1].output).toBe("ok\n");

    // Straight after a run, the next program's fresh runtime is still being
    // prepared, so a quick compile waits for it ("preparing").
    let preparing = null;
    for (let i = 0; i < 5 && !preparing; i++) {
      const r = await runAll(page, [OK, OK, OK], { cancel: { state: "preparing", afterMs: 0 } });
      if (r.results[0].states.includes("preparing")) preparing = r;
    }
    expect(preparing, "a run that waited for its fresh runtime").not.toBeNull();
    expect(preparing.results[0].status).toBe("cancelled");
    expect(preparing.results[1].output).toBe("ok\n");
    expect(preparing.stats.frame.workersAlive).toBeLessThanOrEqual(2);
  });

  test("loading timeouts: a slow download and a runtime that doesn't start in time are reported, then Run recovers", async ({ page }) => {
    await page.route("**/ui/vendor/dotnet/references.bin", async (route) => {
      await new Promise((r) => setTimeout(r, 3000));
      return route.continue().catch(() => {});
    });
    const slow = await runAll(page, [OK], { limits: { downloadTimeoutMs: 1000 } });
    expect(slow.results[0].status).toBe("load-failure");
    expect(slow.results[0].failure.message).toBe("downloading the C# runtime took too long");
    await page.unroute("**/ui/vendor/dotnet/references.bin");
    const start = await runAll(page, [OK], { limits: { startTimeoutMs: 1 } });
    expect(start.results[0].status).toBe("load-failure");
    expect(start.results[0].failure.message).toMatch(/took too long to start/);
    expect(start.frames).toBeLessThanOrEqual(1);
    const ok = await runAll(page, [OK], { fresh: true });
    expect(ok.results[0].output).toBe("ok\n");
  });

  test("every program starts from fresh state", async ({ page }) => {
    const { results } = await runAll(page, [
      [
        "using System;",
        'Environment.SetEnvironmentVariable("ISEECODE_MARK", "set");',
        'AppContext.SetData("iseecode.mark", "set");',
        'System.IO.File.WriteAllText("/mark.txt", "set");',
        'AppDomain.CurrentDomain.ProcessExit += (s, e) => Console.WriteLine("old handler");',
        "Counter.Value = 42;",
        "Console.SetOut(System.IO.TextWriter.Null);",
        'Console.WriteLine("hidden");',
        "static class Counter { public static int Value; }",
      ].join("\n"),
      [
        "using System;",
        'Console.WriteLine("env: " + (Environment.GetEnvironmentVariable("ISEECODE_MARK") ?? "none"));',
        'Console.WriteLine("data: " + (AppContext.GetData("iseecode.mark") ?? "none"));',
        'Console.WriteLine("file: " + System.IO.File.Exists("/mark.txt"));',
        'Console.WriteLine("counter: " + Counter.Value);',
        "static class Counter { public static int Value; }",
      ].join("\n"),
      'System.Environment.Exit(0);',
      OK,
    ]);
    expect(results[0].status).toBe("succeeded");
    expect(results[0].output).toBe("");
    expect(results[1].output).toBe("env: none\ndata: none\nfile: False\ncounter: 0\n");
    // The earlier ProcessExit handler belonged to an earlier runtime.
    expect(results[2].status).toBe("exited");
    expect(results[2].output).toBe("");
    expect(results[3].output).toBe("ok\n");
  });

  test("the sandbox holds against deliberate host-bridge access", async ({ page }) => {
    const reached = [];
    const failed = [];
    page.context().on("response", (r) => r.url().includes("leak=1") && reached.push(r.url()));
    page.context().on("requestfinished", (r) => r.url().includes("leak=1") && reached.push(r.url()));
    page.context().on("requestfailed", (r) => r.url().includes("leak=1") && failed.push(r.failure()?.errorText || ""));
    const leak = new URL("/index.html?leak=1", page.url()).href;
    const probe = [
      "using System;",
      "using System.Net.Http;",
      // Reflection reaches the worker's JavaScript without any reference.
      'var t = Type.GetType("System.Runtime.InteropServices.JavaScript.JSHost, System.Runtime.InteropServices.JavaScript");',
      'var g = t.GetProperty("GlobalThis").GetValue(null);',
      'Console.WriteLine("origin: " + g.GetType().GetMethod("GetPropertyAsString").Invoke(g, new object[] { "origin" }));',
      // The page's and the application's things aren't there at all.
      'var has = g.GetType().GetMethod("HasProperty");',
      'foreach (var n in new[] { "document", "parent", "top", "localStorage", "sessionStorage", "opener" }) Console.WriteLine("has " + n + ": " + has.Invoke(g, new object[] { n }));',
      attempt("fetch", callJs("globalThis.fetch", leak)),
      attempt("importScripts", callJs("globalThis.importScripts", leak)),
      attempt("eval", callJs("globalThis.eval", "1+1")),
      attempt("indexedDB", callJs("globalThis.indexedDB.open", "iseecode")),
      attempt("worker", callJs("globalThis.Worker", "data:text/javascript,1")),
      attempt("caches", callJs("globalThis.caches.open", "iseecode")),
      `try { await System.Runtime.InteropServices.JavaScript.JSHost.ImportAsync("m", "${leak}"); Console.WriteLine("import: loaded"); } catch (Exception e) { Console.WriteLine("import: " + e.GetType().Name); }`,
      // Code from a data: URL (a way to get new JavaScript without eval).
      'try { await System.Runtime.InteropServices.JavaScript.JSHost.ImportAsync("d", "data:text/javascript,export default 1"); Console.WriteLine("import-data: loaded"); } catch (Exception e) { Console.WriteLine("import-data: " + e.GetType().Name); }',
      `try { var s = await new HttpClient().GetStringAsync("${leak}"); Console.WriteLine("http: " + s.Length); } catch (Exception e) { Console.WriteLine("http: " + e.GetType().Name); }`,
      'try { System.IO.File.ReadAllText("/etc/passwd"); Console.WriteLine("file: read"); } catch (Exception e) { Console.WriteLine("file: " + e.GetType().Name); }',
    ].join("\n");
    const { results, stats, frames } = await runAll(page, [
      probe,
      // Forging a message on the worker's default channel.
      `using System;\n${callJs("globalThis.postMessage", '{"type":"result","status":"succeeded"}')}\nConsole.WriteLine("still running");\nwhile (true) { }`,
      OK,
      // Bypassing the output cap: one oversized output message.
      `${callJs("globalThis.iseecodeWrite", "stdout", "y".repeat(20000))}\nwhile (true) { }`,
      OK,
      // An output message on a stream that doesn't exist.
      `${callJs("globalThis.iseecodeWrite", "stdin", "z\n")}\nwhile (true) { }`,
      OK,
      // Many maximum-size messages: still capped at 64 KB by the frame.
      `for (int i = 0; i < 50; i++) ${callJs("globalThis.iseecodeWrite", "stdout", "w".repeat(16000))}`,
      OK,
      // A malformed exit report.
      `${callJs("globalThis.iseecodeExiting", "7")}\nwhile (true) { }`,
      OK,
    ]);
    const [escape, forged, afterForged, oversized, afterOversized, badStream, afterBadStream, many, afterMany] = results;
    expect(escape.status).toBe("succeeded");
    const seen = Object.fromEntries(escape.output.trim().split("\n").map((line) => [line.slice(0, line.indexOf(":")), line.slice(line.indexOf(":") + 2)]));
    expect(seen.origin).toBe("null");
    for (const n of ["document", "parent", "top", "localStorage", "sessionStorage", "opener"]) expect(seen[`has ${n}`], n).toBe("False");
    // Cache storage: absent in Chromium's opaque-origin worker, refused in
    // Firefox's.
    expect(seen.caches).toMatch(/^JSException/);
    expect(seen["import-data"]).toBe("JSException");
    expect(seen.eval).toMatch(/^JSException .*(Content Security Policy|CSP|eval)/i);
    expect(seen.indexedDB).toMatch(/^JSException .*(SecurityError|insecure|denied)/i);
    expect(seen.importScripts).toMatch(/^JSException/);
    expect(seen.worker).toMatch(/^JSException/);
    expect(seen.import).toBe("JSException");
    expect(seen.http).toBe("HttpRequestException");
    expect(seen.file).toMatch(/FileNotFoundException|DirectoryNotFoundException/);
    expect(forged.status).toBe("sandbox-violation");
    expect(oversized.status).toBe("sandbox-violation");
    expect(oversized.output).toBe("");
    expect(badStream.status).toBe("sandbox-violation");
    expect(many.status).toBe("output-limit");
    expect(many.outputBytes).toBe(64 * 1024);
    for (const r of [afterForged, afterOversized, afterBadStream, afterMany]) expect(r.output).toBe("ok\n");
    expect(results[9].status).toBe("sandbox-violation");
    expect(results[10].output).toBe("ok\n");
    expect(stats.frame.violations).toBe(4);
    expect(stats.frame.workersAlive).toBeLessThanOrEqual(2);
    expect(frames).toBe(1);
    // Asynchronous attempts had time to fail.
    await page.waitForTimeout(1000);
    expect(reached).toEqual([]);
    for (const reason of failed) expect(reason).toMatch(/csp|CSP|blocked|NS_ERROR/i);
  });

  test("lifecycle: nothing piles up across many runs and failures, and dispose cleans up", async ({ page }) => {
    const programs = [];
    for (let i = 0; i < 4; i++) programs.push(OK, "while (true) { }", "int x = ;", 'throw new System.Exception("e");', "System.Environment.Exit(1);");
    const { results, stats, frames } = await runAll(page, programs);
    expect(results.map((r) => r.status)).toEqual(Array(4).fill(["succeeded", "timeout", "compile-error", "exception", "exited"]).flat());
    expect(stats.listeners).toBe(0);
    expect(stats.active).toBe(false);
    expect(stats.frame.workersAlive).toBeLessThanOrEqual(2);
    expect(stats.frame.workersAliveMax).toBe(2);
    expect(stats.frame.portsOpen).toBe(stats.frame.workersAlive);
    expect(stats.frame.urlsOutstanding).toBe(0);
    expect(stats.frame.compilersCreated).toBe(1);
    expect(stats.frame.programsCreated).toBeGreaterThanOrEqual(17);
    expect(frames).toBe(1);
    const after = await page.evaluate(() => {
      window.__cs.dispose();
      return document.querySelectorAll("iframe.run-sandbox").length;
    });
    expect(after).toBe(0);
  });
});
