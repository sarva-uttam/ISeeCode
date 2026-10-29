// R6 inline lesson practice: the audit of the practice starters
// (ui/js/content/lessons/practice.js) and the run coordinator
// (ui/js/run/runCoordinator.js), without a browser. Starters are checked by
// their language's own tools where installed; a missing tool is a skip,
// never a pass.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getLesson, LESSON_SEQUENCE } from "../../ui/js/content/lessons/index.js";
import { getPractice, listPractice } from "../../ui/js/content/lessons/practice.js";
import { runAvailability } from "../../ui/js/catalogues/index.js";
import { createRunCoordinator } from "../../ui/js/run/runCoordinator.js";
import { PRACTICE_OUTPUT } from "../fixtures/practice-output.mjs";
import { findDotnet } from "./dotnet-sdk.mjs";

const has = (cmd, args = ["--version"]) => spawnSync(cmd, args, { encoding: "utf8" }).status === 0;
const dir = mkdtempSync(join(tmpdir(), "iseecode-practice-"));
test.after(() => rmSync(dir, { recursive: true, force: true }));

test("every lesson in Python, JavaScript and C# has one practice example; C++ has none", () => {
  const all = listPractice();
  assert.equal(all.length, 24);
  assert.equal(new Set(all.map((p) => p.id)).size, 24);
  for (const languageId of ["python", "javascript", "csharp"]) {
    assert.ok(runAvailability(languageId).available, `${languageId} can run`);
    for (const { id } of LESSON_SEQUENCE) {
      const p = getPractice(languageId, id);
      assert.ok(p, `${languageId}/${id}`);
      assert.equal(p.id, `${languageId}:${id}:try`);
      assert.ok(p.instruction.length > 20 && p.instruction.length < 200);
    }
  }
  assert.equal(runAvailability("cpp").available, false);
  for (const { id } of LESSON_SEQUENCE) assert.equal(getPractice("cpp", id), null);
});

test("starters are the lesson's own Try it program, or a companion that only adds output to it", () => {
  for (const p of listPractice()) {
    const tryCode = getLesson(p.languageId, p.lessonId).tryCode;
    if (p.from === "try") assert.equal(p.starter, tryCode, p.id);
    else {
      assert.equal(p.from, "companion", p.id);
      // Every line of the Try it program is kept, in order; the additions
      // are output statements.
      const added = p.starter.split("\n").filter((line) => !tryCode.split("\n").includes(line));
      for (const line of added) assert.match(line, /^(print\(|console\.log\(|Console\.WriteLine\(|using System;|$)/, `${p.id}: ${line}`);
    }
    // Complete programs that print something and read no input.
    assert.match(p.starter, /print\(|console\.log\(|Console\.Write/, p.id);
    assert.doesNotMatch(p.starter, /input\(|Console\.Read|prompt\(|readline/, p.id);
    assert.ok(PRACTICE_OUTPUT[p.id], `${p.id} has recorded output`);
  }
  // The four companions, exactly.
  assert.deepEqual(listPractice().filter((p) => p.from === "companion").map((p) => p.id).sort(), ["csharp:variables:try", "javascript:code-structure:try", "javascript:variables:try", "python:variables:try"]);
});

for (const p of listPractice().filter((x) => x.languageId === "python")) {
  test(`${p.id}: runs with python3 and prints the recorded output`, { skip: has("python3") ? false : "python3 is not installed" }, () => {
    const file = join(dir, `${p.lessonId}.py`);
    writeFileSync(file, `${p.starter}\n`);
    const ran = spawnSync("python3", ["-I", file], { encoding: "utf8", input: "", timeout: 10000 });
    assert.equal(ran.status, 0, ran.stderr);
    assert.equal(ran.stdout, PRACTICE_OUTPUT[p.id]);
  });
}

for (const p of listPractice().filter((x) => x.languageId === "javascript")) {
  test(`${p.id}: runs with node and prints the recorded output`, () => {
    const file = join(dir, `${p.lessonId}.js`);
    writeFileSync(file, `${p.starter}\n`);
    const ran = spawnSync(process.execPath, [file], { encoding: "utf8", timeout: 10000 });
    assert.equal(ran.status, 0, ran.stderr);
    assert.equal(ran.stdout, PRACTICE_OUTPUT[p.id]);
  });
}

const dotnet = findDotnet();
for (const p of listPractice().filter((x) => x.languageId === "csharp" && x.from === "companion")) {
  test(`${p.id}: compiles with csc and prints the recorded output`, { skip: dotnet ? false : "no .NET 10 SDK found (set DOTNET)" }, () => {
    const file = join(dir, `${p.lessonId}.cs`);
    const exe = join(dir, `${p.lessonId}.dll`);
    writeFileSync(file, `${p.starter}\n`);
    const rsp = join(dir, `${p.lessonId}.rsp`);
    writeFileSync(rsp, ["-nologo", "-target:exe", "-langversion:14", "-nullable:disable", "-optimize+", `-out:${exe}`, ...dotnet.refs.map((r) => `-r:${r}`), file].map((a) => `"${a}"`).join("\n"));
    const compiled = spawnSync(dotnet.exe, [dotnet.csc, `@${rsp}`], { encoding: "utf8" });
    assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
    writeFileSync(join(dir, `${p.lessonId}.runtimeconfig.json`), JSON.stringify({ runtimeOptions: { tfm: "net10.0", framework: { name: "Microsoft.NETCore.App", version: dotnet.runtime } } }));
    const ran = spawnSync(dotnet.exe, ["exec", exe], { encoding: "utf8", input: "", timeout: 30000 });
    assert.equal(ran.stdout, PRACTICE_OUTPUT[p.id]);
  });
}

// --- The run coordinator, with fake runners -----------------------------------

function fakeRunner() {
  let active = null;
  return {
    calls: [],
    run(source, options) {
      if (active) return Promise.reject(new Error("a program is already running"));
      this.calls.push(source);
      options.onState?.("running");
      return new Promise((resolve) => {
        active = {
          finish: (status) => {
            active = null;
            resolve({ status, output: [] });
          },
          options,
        };
      });
    },
    cancel() {
      active?.finish("cancelled");
    },
    get busy() {
      return Boolean(active);
    },
    get active() {
      return active;
    },
  };
}

test("coordinator: one program at a time; a second start is refused until the first settles", async () => {
  const runner = fakeRunner();
  const c = createRunCoordinator({ runners: { quickjs: runner } });
  const seen = [];
  c.subscribe((owner) => seen.push(owner?.id ?? null));
  const a = c.start({ id: "workspace", label: "W" }, "quickjs", "a", {});
  assert.equal(c.owner.id, "workspace");
  const b = c.start({ id: "practice:x", label: "P" }, "quickjs", "b", {});
  await assert.rejects(b.promise);
  assert.deepEqual(runner.calls, ["a"]);
  runner.active.finish("succeeded");
  assert.equal((await a.promise).status, "succeeded");
  assert.equal(c.owner, null);
  assert.deepEqual(seen, ["workspace", null]);
});

test("coordinator: stopOthers cancels the other owner's run, records why, and waits for it", async () => {
  const runner = fakeRunner();
  const c = createRunCoordinator({ runners: { quickjs: runner } });
  const a = c.start({ id: "workspace", label: "W" }, "quickjs", "a", {});
  await c.stopOthers("practice:x");
  assert.equal((await a.promise).status, "cancelled");
  assert.equal(a.reason, "superseded");
  assert.equal(c.owner, null);
  // Its own run isn't stopped by itself.
  const b = c.start({ id: "practice:x", label: "P" }, "quickjs", "b", {});
  await c.stopOthers("practice:x");
  assert.equal(c.owner.id, "practice:x");
  // cancel() for another owner does nothing.
  await c.cancel("workspace");
  assert.equal(c.owner.id, "practice:x");
  await c.cancel("practice:x", "left");
  assert.equal(b.reason, "left");
});

test("coordinator: callbacks from a run that is no longer active are dropped", async () => {
  const runner = fakeRunner();
  const c = createRunCoordinator({ runners: { quickjs: runner } });
  const got = [];
  const a = c.start({ id: "workspace", label: "W" }, "quickjs", "a", { onOutput: (s, t) => got.push(t), onState: (s) => got.push(s) });
  const late = runner.active.options.onOutput;
  late("stdout", "first");
  await c.cancel("workspace");
  await a.promise;
  late("stdout", "late");
  assert.deepEqual(got, ["running", "first"]);
});

test("coordinator: Stop right after Run reaches the run (it starts synchronously)", async () => {
  const runner = fakeRunner();
  const c = createRunCoordinator({ runners: { quickjs: runner } });
  const a = c.start({ id: "practice:x", label: "P" }, "quickjs", "a", {});
  c.cancel("practice:x");
  assert.equal((await a.promise).status, "cancelled");
  assert.equal(a.reason, "user");
  assert.equal(c.owner, null);
});
