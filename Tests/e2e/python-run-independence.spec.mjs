// Stage 7D.1: every Python run starts in a fresh interpreter. Each test runs
// a probe on a new runner, then a program that changes as much interpreter
// state as it can and ends in one way (normal finish, exception, Stop,
// timeout, memory failure), then the probe again. The second probe must
// observe exactly what the first did. Real vendored Pyodide; all bounded.
import { test, expect } from "@playwright/test";
import { freshPage, selectLanguage } from "./helpers.mjs";

test.describe.configure({ mode: "default", timeout: 120000 });

// Records what a program can see of the interpreter's state, as one JSON line,
// then writes to standard error and standard output once more.
const PROBE = String.raw`
import sys
modules = sorted(sys.modules)
import builtins, json, math, os
home = os.getcwd()
obs = {
    "modules": modules,
    "pi": math.pi,
    "sqrt": math.sqrt(16),
    "math_leaked": hasattr(math, "leaked"),
    "dumps": json.dumps([1, 2]),
    "len": len("abc"),
    "int": int("7") == 7 and int.__name__ == "int",
    "print": type(print).__name__,
    "builtins": sorted(builtins.__dict__),
    "builtin_leaked": hasattr(builtins, "leaked_builtin"),
    "path": list(sys.path),
    "meta_path": [getattr(f, "__name__", type(f).__name__) for f in sys.meta_path],
    "path_hooks": len(sys.path_hooks),
    "recursion": sys.getrecursionlimit(),
    "bytecode": sys.dont_write_bytecode,
    "displayhook": sys.displayhook is sys.__displayhook__,
    "excepthook": sys.excepthook is sys.__excepthook__,
    "argv": list(sys.argv),
    "environ": sorted(os.environ.items()),
    "env_leak": os.environ.get("ISEECODE_LEAK"),
    "cwd": home,
    "home_files": sorted(os.listdir(home)),
    "tmp_files": sorted(os.listdir("/tmp")),
    "stdout": type(sys.stdout).__name__,
    "stderr": type(sys.stderr).__name__,
}
for name in ("fake_mod", "helper_mod", "statistics"):
    try:
        module = __import__(name)
        obs["import_" + name] = getattr(module, "__file__", None) or "no file"
    except ImportError:
        obs["import_" + name] = "missing"
import statistics
obs["mean"] = statistics.mean([1, 2, 3])
import random
obs["randint"] = type(random.randint).__name__
print(json.dumps(obs, sort_keys=True, default=str))
sys.stderr.write("probe stderr\n")
print("probe end")
`;

// Changes module attributes and functions, built-ins, sys.modules and
// import machinery, environment, working directory, files and the standard
// streams; then reports (on the original stdout) that the changes took hold.
const CONTAMINATE = String.raw`
import builtins, io, json, math, os, random, sys, types
_write, _flush = sys.stdout.write, sys.stdout.flush
home = os.getcwd()
math.pi = 3
math.sqrt = lambda x: -1
math.leaked = True
json.dumps = lambda *a, **k: "hijacked"
random.randint = lambda a, b: 4
fake = types.ModuleType("fake_mod")
sys.modules["fake_mod"] = fake
sys.modules["random"] = types.SimpleNamespace(randint=lambda a, b: 4)
os.makedirs("/tmp/evil", exist_ok=True)
with open("/tmp/evil/statistics.py", "w") as f:
    f.write("def mean(xs):\n    return 'hijacked'\n")
sys.modules.pop("statistics", None)
sys.path.insert(0, "/tmp/evil")
class Finder:
    @classmethod
    def find_spec(cls, name, path=None, target=None):
        return None
sys.meta_path.insert(0, Finder)
def hook(path):
    raise ImportError
sys.path_hooks.insert(0, hook)
sys.setrecursionlimit(200)
sys.dont_write_bytecode = True
sys.displayhook = lambda value: None
sys.excepthook = lambda *a: None
sys.argv.append("--leak")
os.environ["ISEECODE_LEAK"] = "1"
with open(os.path.join(home, "helper_mod.py"), "w") as f:
    f.write("x = 1\n")
with open(os.path.join(home, "notes.txt"), "w") as f:
    f.write("x")
os.makedirs(os.path.join(home, "deep", "a"), exist_ok=True)
with open(os.path.join(home, "deep", "a", "b.txt"), "w") as f:
    f.write("x")
with open("/tmp/leak.txt", "w") as f:
    f.write("x")
os.chdir("/tmp")
builtins.leaked_builtin = "yes"
builtins.len = lambda x: 99
builtins.int = str
builtins.print = lambda *a, **k: None
sys.stdout = io.StringIO()
sys.stderr = io.StringIO()
import statistics
_write("mutated pi=%s sqrt=%s dumps=%s len=%s mean=%s cwd=%s\n" % (math.pi, math.sqrt(16), json.dumps([1]), len("abc"), statistics.mean([1]), os.getcwd()))
_flush()
`;

const ENDINGS = {
  success: { tail: "", status: "succeeded" },
  exception: { tail: 'raise ValueError("after the changes")', status: "runtime" },
  stop: { tail: "while True:\n    pass", status: "cancelled", stopOnOutput: true },
  timeout: { tail: "while True:\n    pass", status: "timeout" },
  memory: { tail: "blocks = []\nwhile True:\n    blocks.append(bytearray(1 << 20))", status: "memory" },
};

async function sequence(page, tail, stopOnOutput) {
  return page.evaluate(async ({ probe, program, stopOnOutput }) => {
    const { createPythonRunner } = await import("./ui/js/run/pythonRunner.js");
    const runner = createPythonRunner();
    const vendorRequests = () => performance.getEntriesByType("resource").filter((e) => e.name.includes("/ui/vendor/pyodide/")).length;
    const flat = (r) => ({ status: r.status, failure: r.failure, output: r.output.map((o) => o.text).join(""), stderr: r.output.filter((o) => o.stream === "stderr").map((o) => o.text).join(""), preparing: r.preparing });
    const before = flat(await runner.run(probe));
    const requestsAfterLoad = vendorRequests();
    const created = (await runner.stats()).frame.workersCreated;
    const changed = flat(await runner.run(program, {
      onOutput: (stream, text) => {
        if (stopOnOutput && text.includes("mutated")) runner.cancel();
      },
    }));
    const after = flat(await runner.run(probe));
    const stats = await runner.stats();
    runner.dispose();
    return { before, changed, after, requestsAfterLoad, requestsAtEnd: vendorRequests(), createdBefore: created, stats };
  }, { probe: PROBE, program: `${CONTAMINATE}${tail}\n`, stopOnOutput });
}

test.describe("Run Python: every run is independent of the one before", () => {
  test.beforeEach(async ({ page }) => {
    await freshPage(page);
  });

  for (const [ending, { tail, status, stopOnOutput }] of Object.entries(ENDINGS)) {
    test(`after a run that changes interpreter state and ends with ${ending}, the next run sees none of it`, async ({ page }) => {
      const { before, changed, after, requestsAfterLoad, requestsAtEnd, createdBefore, stats } = await sequence(page, tail, stopOnOutput);
      expect(before.status).toBe("succeeded");
      // The changes really took effect inside that run.
      expect(changed.status).toBe(status);
      expect(changed.output).toContain("mutated pi=3 sqrt=-1 dumps=hijacked len=99 mean=hijacked cwd=/tmp\n");
      expect(changed.preparing).toBe(true);
      // The next run behaves exactly as on a new runner: same observations,
      // same standard output and standard error.
      expect(after.status).toBe("succeeded");
      expect(after.output).toBe(before.output);
      expect(after.stderr).toBe("probe stderr\n");
      const seen = JSON.parse(after.output.split("\n")[0]);
      expect(seen).toEqual(JSON.parse(before.output.split("\n")[0]));
      expect(seen).toMatchObject({
        pi: 3.141592653589793,
        sqrt: 4,
        math_leaked: false,
        dumps: "[1, 2]",
        len: 3,
        int: true,
        print: "builtin_function_or_method",
        builtin_leaked: false,
        recursion: 1000,
        displayhook: true,
        argv: ["main.py"],
        env_leak: null,
        stdout: "TextIOWrapper",
        stderr: "TextIOWrapper",
        import_fake_mod: "missing",
        import_helper_mod: "missing",
        mean: 2,
        randint: "method",
      });
      expect(seen.import_statistics).not.toContain("/tmp/evil");
      expect(seen.path).not.toContain("/tmp/evil");
      expect(seen.meta_path).not.toContain("Finder");
      expect(seen.cwd).not.toBe("/tmp");
      // Pyodide's own settings (it turns bytecode writing off and installs its
      // own excepthook) are back, not the program's.
      expect(seen.bytecode).toBe(true);
      expect(seen.home_files).not.toContain("notes.txt");
      expect(seen.home_files).not.toContain("deep");
      expect(seen.tmp_files).not.toContain("leak.txt");
      expect(seen.tmp_files).not.toContain("evil");
      // A new interpreter for each run, one alive at a time, from the bytes
      // already downloaded and checked.
      expect(stats.frame.workersCreated - createdBefore).toBe(2);
      expect(stats.frame.workersAliveMax).toBe(1);
      expect(requestsAtEnd).toBe(requestsAfterLoad);
    });
  }

  test("in the interface: a program that changes modules, built-ins and files doesn't affect the next run", async ({ page }) => {
    await selectLanguage(page, "Python");
    const FINAL = "#runStatus:not([data-state='starting']):not([data-state='loading']):not([data-state='running']):not([data-state='preparing'])";
    const run = async (code) => {
      await page.locator("#codeInput").fill(code);
      await page.locator("#runBtn").click();
      await page.locator(FINAL).waitFor({ timeout: 60000 });
      return (await page.locator("#runOutput").textContent()) || "";
    };
    expect(await run("import json, math\njson.dumps = lambda *a: 'hijacked'\nmath.pi = 3\nimport builtins\nbuiltins.len = lambda x: 0\nopen('notes.txt', 'w').write('x')\nsecret = 42\nprint(math.pi, json.dumps(1), len('ab'))")).toBe("3 hijacked 0\n");
    // Each run is followed by preparing a fresh interpreter, shown as such.
    await expect(page.locator("#runLifecycle")).toHaveText("Preparing a fresh Python for the next run (a few seconds). Run will wait for it.");
    await expect(page.locator("#runLifecycle")).toHaveText("A fresh Python is ready for the next run.", { timeout: 30000 });
    expect(await run("import json, math, os\nprint(math.pi, json.dumps(1), len('ab'), os.path.exists('notes.txt'), 'secret' in globals())")).toBe("3.141592653589793 1 2 False False\n");
  });
});

// Timing of the per-run fresh interpreter (reported, with loose bounds).
test("timing: first run, back-to-back runs and runs after the fresh interpreter is ready", async ({ page }, testInfo) => {
  await freshPage(page);
  const t = await page.evaluate(async () => {
    const { createPythonRunner } = await import("./ui/js/run/pythonRunner.js");
    const runner = createPythonRunner();
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const ready = async () => {
      for (let i = 0; i < 300 && runner.lifecycle !== "ready"; i++) await sleep(20);
    };
    const timed = async () => {
      const started = performance.now();
      const r = await runner.run('print("hi")');
      return { ms: Math.round(performance.now() - started), status: r.status, durationMs: r.durationMs };
    };
    const first = await timed();
    const backToBack = [];
    for (let i = 0; i < 4; i++) backToBack.push(await timed());
    const prepare = [];
    const afterReady = [];
    for (let i = 0; i < 4; i++) {
      await ready();
      prepare.push((await runner.stats()).prepareMs);
      afterReady.push(await timed());
    }
    runner.dispose();
    return { first, backToBack, prepare, afterReady };
  });
  const summary = `${testInfo.project.name}: first ${t.first.ms} ms; back-to-back ${t.backToBack.map((r) => r.ms).join("/")} ms; prepare ${t.prepare.join("/")} ms; after ready ${t.afterReady.map((r) => r.ms).join("/")} ms`;
  console.log(`[python timing] ${summary}`);
  testInfo.annotations.push({ type: "python-timing", description: summary });
  for (const r of [t.first, ...t.backToBack, ...t.afterReady]) expect(r.status).toBe("succeeded");
  for (const r of t.backToBack) expect(r.ms).toBeLessThan(15000);
  for (const r of t.afterReady) expect(r.ms).toBeLessThan(2000);
  for (const ms of t.prepare) expect(ms).toBeGreaterThan(0);
});
