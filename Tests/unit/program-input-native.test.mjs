// Program input (Stage 8C) against the native languages: each case in
// Tests/fixtures/program-input-cases.mjs is run by CPython (python3) and by
// the .NET 10 SDK (csc and the .NET runtime) with its input piped to the
// program, and must print exactly the recorded output and end with the
// recorded exception. The browser tests expect the same from Run. Without
// python3 or a .NET 10 SDK (set DOTNET) a case is reported as a skip.

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CSHARP_INPUT_CASES, PYTHON_INPUT_CASES, PYTHON_INTERACTIVE_CASES } from "../fixtures/program-input-cases.mjs";
import { findDotnet } from "./dotnet-sdk.mjs";

const dir = mkdtempSync(join(tmpdir(), "iseecode-input-"));
const env = { ...process.env, LANG: "C.UTF-8", LC_ALL: "C.UTF-8", PYTHONIOENCODING: "", PYTHONUTF8: "" };
const python = spawnSync("python3", ["--version"], { encoding: "utf8" });
const pythonVersion = python.status === 0 ? python.stdout.trim() : null;

PYTHON_INPUT_CASES.forEach((c, i) => {
  test(`python input (${pythonVersion || "no python3"}): ${c.id}`, { skip: pythonVersion && /^Python 3\.1[4-9]/.test(pythonVersion) ? false : "no python3 3.14 or later found" }, () => {
    const file = join(dir, `case-${i}.py`);
    writeFileSync(file, `${c.source}\n`);
    const ran = spawnSync("python3", ["-I", file], { encoding: "utf8", input: c.input, env, timeout: 30000 });
    assert.equal(ran.stdout, c.stdout);
    if (c.error) {
      assert.notEqual(ran.status, 0);
      const last = ran.stderr.trim().split("\n").pop();
      assert.equal(/^(\w+)/.exec(last)[1], c.error, ran.stderr);
    } else assert.equal(ran.status, 0, ran.stderr);
  });
});

// INTERACTIVE-INPUT: answers typed while the program runs are the same
// standard input as those lines piped in (each answer and its "\n"; End
// input is the end of the pipe).
PYTHON_INTERACTIVE_CASES.forEach((c, i) => {
  test(`python interactive input (${pythonVersion || "no python3"}): ${c.id}`, { skip: pythonVersion && /^Python 3\.1[4-9]/.test(pythonVersion) ? false : "no python3 3.14 or later found" }, () => {
    const file = join(dir, `interactive-${i}.py`);
    writeFileSync(file, `${c.source}\n`);
    const ran = spawnSync("python3", ["-I", file], { encoding: "utf8", input: c.answers.map((a) => `${a}\n`).join(""), env, timeout: 30000 });
    assert.equal(ran.stdout, c.stdout);
    if (c.error) {
      assert.notEqual(ran.status, 0);
      const last = ran.stderr.trim().split("\n").pop();
      assert.equal(/^(\w+)/.exec(last)[1], c.error, ran.stderr);
    } else assert.equal(ran.status, 0, ran.stderr);
  });
});

const dotnet = findDotnet();
CSHARP_INPUT_CASES.forEach((c, i) => {
  test(`csharp input (native .NET): ${c.id}`, { skip: dotnet ? false : "no .NET 10 SDK found (set DOTNET)" }, () => {
    const file = join(dir, `case-${i}.cs`);
    const exe = join(dir, `case-${i}.dll`);
    writeFileSync(file, `${c.source}\n`);
    // Compiler options as Run uses them (see lesson-examples.test.mjs).
    const rsp = join(dir, `case-${i}.rsp`);
    writeFileSync(rsp, ["-nologo", "-target:exe", "-langversion:14", "-nullable:disable", "-optimize+", `-out:${exe}`, ...dotnet.refs.map((r) => `-r:${r}`), file].map((a) => `"${a}"`).join("\n"));
    const compiled = spawnSync(dotnet.exe, [dotnet.csc, `@${rsp}`], { encoding: "utf8" });
    assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
    writeFileSync(join(dir, `case-${i}.runtimeconfig.json`), JSON.stringify({ runtimeOptions: { tfm: "net10.0", framework: { name: "Microsoft.NETCore.App", version: dotnet.runtime } } }));
    const ran = spawnSync(dotnet.exe, ["exec", exe], { encoding: "utf8", input: c.input, env, timeout: 30000 });
    assert.equal(ran.stdout, c.stdout);
    if (c.error) {
      assert.notEqual(ran.status, 0);
      assert.equal(/Unhandled exception\. ([\w.]+):/.exec(ran.stderr)?.[1], c.error, ran.stderr);
    } else assert.equal(ran.status, 0, ran.stderr);
  });
});
