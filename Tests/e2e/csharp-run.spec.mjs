// Stage 8B: compiling and running C# through the app, with the real vendored
// .NET runtime and Roslyn (ui/vendor/dotnet). No mocked runtime.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";
import { getLesson, listLessons } from "../../ui/js/content/lessons/index.js";
import { CSHARP_LESSON_OUTPUT } from "../fixtures/csharp-lesson-output.mjs";

// Each page loads the real runtime (about 40 MB from the local server, a
// second or two to start; around a gigabyte of browser memory), so this
// file's tests run one after another.
test.describe.configure({ mode: "default", timeout: 180000 });

const BUSY = ["starting", "loading", "compiling", "preparing", "running"];
const FINAL = `#runStatus${BUSY.map((s) => `:not([data-state='${s}'])`).join("")}`;

async function run(page, code) {
  if (code !== undefined) await page.locator("#codeInput").fill(code);
  await page.locator("#runBtn").click();
  const status = page.locator(FINAL);
  await status.waitFor({ timeout: 120000 });
  return {
    state: await status.getAttribute("data-state"),
    status: await status.textContent(),
    output: (await page.locator("#runOutput").textContent()) || "",
    stderr: (await page.locator("#runOutput .run-stderr").allTextContents()).join(""),
    diagnostics: await page.locator(".run-diagnostics li").allTextContents(),
    frames: await page.locator(".run-frames li").allTextContents(),
    hints: await page.locator(".run-hint").allTextContents(),
    meta: (await page.locator(".run-meta").textContent()) || "",
  };
}

function trackRuntimeRequests(page) {
  const requests = [];
  page.on("request", (r) => {
    const path = new URL(r.url()).pathname;
    if (path.includes("/ui/vendor/dotnet/")) requests.push(path);
  });
  return requests;
}

test.describe("Run C#", () => {
  test("nothing is downloaded at startup or for other languages; the download is explained first", async ({ page }) => {
    const requests = trackRuntimeRequests(page);
    await freshPage(page);
    await selectLanguage(page, "JavaScript");
    await page.locator("#codeInput").fill('console.log("js");');
    await page.locator("#runBtn").click();
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "succeeded", { timeout: 60000 });
    await selectLanguage(page, "C#");
    await expect(page.locator("#runNote")).toContainText("The first C# run downloads the C# compiler and the .NET runtime from this site: about 40 MB, or less if the site compresses it. Nothing is downloaded until you press Run.");
    expect(requests).toEqual([]);
    const result = await run(page, 'using System;\nConsole.WriteLine("Hello from C#");\n');
    expect(result.state).toBe("succeeded");
    expect(result.output).toBe("Hello from C#\n");
    // The manifest, every framework file once, and the reference assemblies.
    expect(requests.filter((p) => p.endsWith("/manifest.json"))).toHaveLength(1);
    expect(requests.filter((p) => p.endsWith("/references.bin"))).toHaveLength(1);
    expect(new Set(requests).size).toBe(requests.length);
    // A second run downloads nothing more.
    const before = requests.length;
    expect((await run(page)).state).toBe("succeeded");
    expect(requests.length).toBe(before);
    expect(result.meta).toContain("Roslyn 5.9.0 (C# 14)");
    expect(result.meta).toContain(".NET 10.0.13");
  });

  test("every C# lesson's Try it program prints exactly what the .NET SDK prints", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    const ids = listLessons("csharp").map((l) => l.id);
    expect(ids.sort()).toEqual(Object.keys(CSHARP_LESSON_OUTPUT).sort());
    for (const id of ids) {
      const result = await run(page, getLesson("csharp", id).tryCode);
      expect(result.state, id).toBe("succeeded");
      expect(result.output, id).toBe(CSHARP_LESSON_OUTPUT[id]);
    }
    // The variables lesson assigns values it never reads: the compiler's
    // warnings are shown, and the program still ran.
    const variables = await run(page, getLesson("csharp", "variables").tryCode);
    expect(variables.diagnostics.join("\n")).toMatch(/Line 1, column 5: warning CS0219: The variable 'age' is assigned but its value is never used/);
  });

  test("supported entry points: top-level statements, Main forms, async Main", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    const cases = [
      ['using System;\nclass Program\n{\n    static void Main()\n    {\n        Console.WriteLine("void Main");\n    }\n}\n', "succeeded", "void Main\n"],
      ['using System;\nclass Program\n{\n    static void Main(string[] args)\n    {\n        Console.WriteLine(args.Length);\n    }\n}\n', "succeeded", "0\n"],
      ['using System;\nclass App\n{\n    static int Main()\n    {\n        Console.WriteLine("returning 3");\n        return 3;\n    }\n}\n', "exit-code", "returning 3\n"],
      ['using System;\nusing System.Threading.Tasks;\nclass Program\n{\n    static async Task Main()\n    {\n        await Task.Delay(10);\n        Console.WriteLine("async Main");\n    }\n}\n', "succeeded", "async Main\n"],
      ['using System;\nusing System.Threading.Tasks;\nclass Program\n{\n    static async Task<int> Main()\n    {\n        await Task.Yield();\n        return 5;\n    }\n}\n', "exit-code", ""],
      ['using System;\nusing System.Threading.Tasks;\nawait Task.Delay(10);\nConsole.WriteLine("top-level await");\n', "succeeded", "top-level await\n"],
      ['using System;\nConsole.WriteLine(Twice(4));\nstatic int Twice(int n) => n * 2;\n', "succeeded", "8\n"],
      ['namespace Lesson\n{\n    static class Start\n    {\n        static void Main() => System.Console.WriteLine("namespaced");\n    }\n}\n', "succeeded", "namespaced\n"],
    ];
    for (const [code, state, output] of cases) {
      const result = await run(page, code);
      expect(result.state, code).toBe(state);
      expect(result.output, code).toBe(output);
    }
    const three = await run(page, cases[2][0]);
    expect(three.status).toBe("Compiled and finished with exit code 3 (the value Main returned).");
  });

  test("the program is compiled exactly as written: no using directives or Main are added", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    const noUsing = await run(page, 'Console.WriteLine("needs System");\n');
    expect(noUsing.state).toBe("compile-error");
    expect(noUsing.status).toBe("Didn't compile: 1 error. Nothing was run.");
    expect(noUsing.diagnostics).toEqual(["Line 1, column 1: error CS0103: The name 'Console' does not exist in the current context"]);
    expect(noUsing.hints.join(" ")).toContain('Console is in the System namespace. Add "using System;" at the top of the program, or write System.Console. Run compiles your code exactly as written and doesn\'t add using directives for you.');
    expect(noUsing.output).toBe("");

    const list = await run(page, "using System;\nvar names = new List<string>();\nConsole.WriteLine(names.Count);\n");
    expect(list.diagnostics[0]).toMatch(/^Line 2, column 17: error CS0246: The type or namespace name 'List<>' could not be found/);
    expect(list.hints.join(" ")).toContain("List is in the System.Collections.Generic namespace");

    const linq = await run(page, "using System;\nint[] a = { 3, 1, 2 };\nConsole.WriteLine(a.Where(x => x > 1).Count());\n");
    expect(linq.diagnostics.join("\n")).toContain("CS1061");
    expect(linq.hints.join(" ")).toContain('Add "using System.Linq;"');

    const noEntry = await run(page, "class Program\n{\n    static void Helper() { }\n}\n");
    expect(noEntry.state).toBe("compile-error");
    expect(noEntry.diagnostics.join("\n")).toMatch(/No line: error CS5001: Program does not contain a static 'Main' method suitable for an entry point/);
    expect(noEntry.hints.join(" ")).toContain("A C# program needs a starting point");

    // Top-level statements and a Main: the compiler uses the top-level
    // statements and warns that Main isn't the entry point.
    const both = await run(page, 'using System;\nConsole.WriteLine("top");\nclass Other { static void Main() { } }\n');
    expect(both.state).toBe("succeeded");
    expect(both.output).toBe("top\n");
    expect(both.diagnostics.join("\n")).toContain("warning CS7022");

    // Two Main methods: no single entry point.
    const two = await run(page, "class A { static void Main() { } }\nclass B { static void Main() { } }\n");
    expect(two.state).toBe("compile-error");
    expect(two.diagnostics.join("\n")).toContain("error CS0017");
    expect(two.hints.join(" ")).toContain("more than one starting point");
  });

  test("compiler errors carry Roslyn's IDs, lines and columns", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    const cases = [
      ["using System;\nint age = 45\nConsole.WriteLine(age);\n", "Line 2, column 13: error CS1003: Syntax error, ',' expected"],
      ["using System;\nint total = 3;\nConsole.WriteLine(totl);\n", "Line 3, column 19: error CS0103: The name 'totl' does not exist in the current context"],
      ['using System;\nint n = "five";\nConsole.WriteLine(n);\n', "Line 2, column 9: error CS0029: Cannot implicitly convert type 'string' to 'int'"],
      ['using System;\nint x = 3;\nif (x = 8) Console.WriteLine("eight");\n', "Line 3, column 5: error CS0029: Cannot implicitly convert type 'int' to 'bool'"],
    ];
    for (const [code, first] of cases) {
      const result = await run(page, code);
      expect(result.state, code).toBe("compile-error");
      expect(result.diagnostics[0], code).toBe(first);
      expect(result.output).toBe("");
    }
    // Warnings that accompany errors are listed separately.
    const both = await run(page, cases[1][0]);
    expect(both.diagnostics).toEqual([cases[1][1], "Line 2, column 5: warning CS0219: The variable 'total' is assigned but its value is never used"]);
  });

  test("runtime errors and abnormal endings are reported as what they are", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    const parse = await run(page, 'using System;\nConsole.WriteLine("before");\nint.Parse("twelve");\n');
    expect(parse.state).toBe("exception");
    expect(parse.status).toBe("The program stopped with an unhandled exception: System.FormatException: The input string 'twelve' was not in a correct format.");
    expect(parse.output).toBe("before\n");
    expect(parse.frames[parse.frames.length - 1]).toBe("at Program.<Main>$(String[] args)");
    // No source locations are invented: the runtime reports none.
    expect(parse.frames.join("\n")).not.toMatch(/line \d|:\d+\)/i);

    const thrown = await run(page, 'using System;\nthrow new InvalidOperationException("Something went wrong");\n');
    expect(thrown.status).toBe("The program stopped with an unhandled exception: System.InvalidOperationException: Something went wrong");

    const caught = await run(page, 'using System;\ntry { int z = 0; Console.WriteLine(10 / z); }\ncatch (DivideByZeroException) { Console.WriteLine("caught"); }\n');
    expect(caught.state).toBe("succeeded");
    expect(caught.output).toBe("caught\n");

    const exit = await run(page, 'using System;\nConsole.WriteLine("before exit");\nEnvironment.Exit(4);\nConsole.WriteLine("after exit");\n');
    expect(exit.state).toBe("exited");
    expect(exit.status).toBe("The program ended itself by calling Environment.Exit(4).");
    expect(exit.output).toBe("before exit\n");

    const stack = await run(page, "using System;\nstatic int F(int n) => n == 0 ? 0 : 1 + F(n - 1);\nConsole.WriteLine(F(10));\nConsole.WriteLine(F(100000000));\n");
    expect(stack.state).toBe("ended");
    expect(stack.status).toBe("The program ended unexpectedly: the .NET runtime stopped before the program finished.");
    expect(stack.output).toBe("10\n");
    expect(stack.hints.join(" ")).toContain("The .NET runtime reported:");
    expect(stack.hints.join(" ")).toContain("Run can't tell which from here");

    const failFast = await run(page, 'using System;\nEnvironment.FailFast("boom");\n');
    expect(failFast.state).toBe("ended");

    const stderr = await run(page, 'using System;\nConsole.Error.WriteLine("to stderr");\nConsole.WriteLine("to stdout");\n');
    expect(stderr.stderr).toBe("to stderr\n");
    expect(stderr.output).toBe("to stderr\nto stdout\n");
  });

  test("with no Program input, reads are at end of input, the failure is explained, and nothing is invented", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    const read = await run(page, 'using System;\nstring line = Console.ReadLine();\nConsole.WriteLine(line == null ? "null" : "got " + line);\nConsole.WriteLine(Console.Read());\nConsole.WriteLine(Console.In.ReadToEnd().Length);\n');
    expect(read.state).toBe("succeeded");
    expect(read.output).toBe("null\n-1\n0\n");
    expect(read.hints).toEqual([]);
    await expect(page.locator(".run-input")).toHaveText("Program input: none. A program that reads input finds end of input at once.");
    const parse = await run(page, "using System;\nint age = int.Parse(Console.ReadLine());\n");
    expect(parse.state).toBe("exception");
    expect(parse.status).toContain("System.ArgumentNullException");
    expect(parse.hints.join(" ")).toContain("The program read past the end of its input");
    const key = await run(page, "using System;\nConsole.ReadKey();\n");
    expect(key.state).toBe("exception");
    expect(key.status).toContain("System.PlatformNotSupportedException");
    expect(key.hints.join(" ")).toContain("Console.ReadKey() waits for a key press, which Run can't provide");
  });

  test("Thread.Sleep waits for the time asked, and counts towards the time limit", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    const sleep = await run(page, "using System;\nusing System.Diagnostics;\nfor (int i = 0; i < 5; i++)\n{\n    var sw = Stopwatch.StartNew();\n    var before = DateTime.UtcNow;\n    System.Threading.Thread.Sleep(150);\n    Console.WriteLine(sw.ElapsedMilliseconds >= 149 && (DateTime.UtcNow - before).TotalMilliseconds >= 149 ? \"slept\" : \"short \" + sw.ElapsedMilliseconds);\n}\n");
    expect(sleep.state).toBe("succeeded");
    expect(sleep.output).toBe("slept\n".repeat(5));
    const long = await run(page, 'using System;\nConsole.WriteLine("start");\nSystem.Threading.Thread.Sleep(5000);\nConsole.WriteLine("after");\n');
    expect(long.state).toBe("timeout");
    expect(long.output).toBe("start\n");
  });

  test("Stop, stale output and language changes behave as for the other languages", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    expect((await run(page, 'System.Console.WriteLine("warm");')).state).toBe("succeeded");
    // Stop while running.
    await page.locator("#codeInput").fill('using System;\nConsole.WriteLine("looping");\nwhile (true) { }\n');
    await page.locator("#runBtn").click();
    await expect(page.locator("#runOutput")).toHaveText("looping\n", { timeout: 30000 });
    await expect(page.locator("#runBtn")).toHaveText("Stop");
    await page.locator("#runBtn").click();
    await expect(page.locator(FINAL)).toHaveAttribute("data-state", "cancelled");
    await expect(page.locator("#runStatus")).toHaveText("Stopped by you.");
    expect((await run(page, 'System.Console.WriteLine("after stop");')).output).toBe("after stop\n");
    // Editing after a run marks the output as from older code.
    await page.locator("#codeInput").fill('System.Console.WriteLine("edited");');
    await expect(page.locator(".run-stale")).toBeVisible();
    // Changing language during a run cancels it and clears the output.
    await page.locator("#codeInput").fill("while (true) { }\n");
    await page.locator("#runBtn").click();
    await expect(page.locator("#runStatus")).toHaveAttribute("data-state", /compiling|running|preparing/);
    await selectLanguage(page, "Python");
    await expect(page.locator("#runStatus")).toHaveCount(0);
    await expect(page.locator("#runBtn")).toHaveText("Run");
    await selectLanguage(page, "C#");
    expect((await run(page, 'System.Console.WriteLine("back");')).output).toBe("back\n");
  });

  test("switching between JavaScript, Python and C# keeps one sandbox per runtime and nothing piles up", async ({ page }) => {
    await freshPage(page);
    const stats = () => page.evaluate(async () => {
      const r = window.__iseecode.runners;
      return {
        frames: [...document.querySelectorAll("iframe.run-sandbox")].map((f) => f.dataset.runtime || "quickjs").sort(),
        python: (await r.python.stats()).frame,
        csharp: (await r.csharp.stats()).frame,
        busy: r.javascript.busy || r.python.busy || r.csharp.busy,
      };
    });
    for (let round = 0; round < 3; round++) {
      await selectLanguage(page, "JavaScript");
      expect((await run(page, 'console.log("js")')).output).toBe("js\n");
      await selectLanguage(page, "Python");
      expect((await run(page, 'print("py")')).output).toBe("py\n");
      await selectLanguage(page, "C#");
      expect((await run(page, 'System.Console.WriteLine("cs");')).output).toBe("cs\n");
      // A C# run in progress when the language changes is cancelled.
      await page.locator("#codeInput").fill("while (true) { }");
      await page.locator("#runBtn").click();
      await expect(page.locator("#runStatus")).toHaveAttribute("data-state", /compiling|preparing|running/);
      await selectLanguage(page, "JavaScript");
      await expect(page.locator("#runBtn")).toHaveText("Run");
    }
    await expect.poll(async () => (await stats()).busy).toBe(false);
    const s = await stats();
    expect(s.frames).toEqual(["dotnet", "python", "quickjs"]);
    expect(s.python.workersAlive).toBe(1);
    expect(s.python.workersAliveMax).toBe(1);
    expect(s.csharp.workersAlive).toBeLessThanOrEqual(2);
    expect(s.csharp.workersAliveMax).toBe(2);
    expect(s.csharp.compilersCreated).toBe(1);
    expect(s.csharp.portsOpen).toBe(s.csharp.workersAlive);
    expect(s.csharp.urlsOutstanding).toBe(0);
    expect(s.csharp.violations).toBe(0);
  });

  test("program output is plain text", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    const result = await run(page, 'System.Console.WriteLine("<b>bold</b><img src=x onerror=alert(1)>");');
    expect(result.output).toBe("<b>bold</b><img src=x onerror=alert(1)>\n");
    await expect(page.locator("#runOutput b, #runOutput img")).toHaveCount(0);
  });

  test("a missing or altered runtime file is refused, and Run works once it is back", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    let mode = "tamper";
    await page.route("**/ui/vendor/dotnet/framework/System.Private.CoreLib.*.wasm", async (route) => {
      if (mode === "pass") return route.continue();
      if (mode === "missing") return route.fulfill({ status: 404, body: "" });
      const response = await route.fetch();
      const body = Buffer.from(await response.body());
      body[body.length - 10] ^= 0xff;
      return route.fulfill({ response, body });
    });
    const tampered = await run(page, 'System.Console.WriteLine("x");');
    expect(tampered.state).toBe("load-failure");
    expect(tampered.status).toMatch(/^Couldn't start C#: ui\/vendor\/dotnet\/framework\/System\.Private\.CoreLib\.[a-z0-9]+\.wasm doesn't match its recorded checksum\. Nothing was run\./);
    mode = "missing";
    const missing = await run(page);
    expect(missing.state).toBe("load-failure");
    expect(missing.status).toContain("could not be downloaded (HTTP 404)");
    mode = "pass";
    const ok = await run(page);
    expect(ok.state).toBe("succeeded");
    expect(ok.output).toBe("x\n");
  });

  test("an altered file list is refused", async ({ page }) => {
    await freshPage(page);
    await selectLanguage(page, "C#");
    await page.route("**/ui/vendor/dotnet/manifest.json", async (route) => {
      const response = await route.fetch();
      const text = (await response.text()).replace('"language": "C# 14"', '"language": "C# 15"');
      return route.fulfill({ response, body: text });
    });
    const result = await run(page, 'System.Console.WriteLine("x");');
    expect(result.state).toBe("load-failure");
    expect(result.status).toContain("manifest.json doesn't match its recorded checksum");
  });

  test("runs under a /ISeeCode-VI/ subpath, loading the runtime from that path", async ({ page }) => {
    const requests = trackRuntimeRequests(page);
    const outside = [];
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.protocol.startsWith("http") && !url.pathname.startsWith("/ISeeCode-VI/") && url.pathname !== "/favicon.ico") outside.push(url.pathname);
    });
    await page.goto("/ISeeCode-VI/#/workspace");
    await selectLanguage(page, "C#");
    const result = await run(page, getLesson("csharp", "functions").tryCode);
    expect(result.state).toBe("succeeded");
    expect(result.output).toBe(CSHARP_LESSON_OUTPUT.functions);
    expect(requests.length).toBeGreaterThan(100);
    expect(requests.every((p) => p.startsWith("/ISeeCode-VI/ui/vendor/dotnet/"))).toBe(true);
    expect(outside).toEqual([]);
  });
});
