// Stage 6B.1: Try it code must be valid in its own language, checked by that
// language's own tools rather than by ISeeCode's catalogues. A tool that
// isn't installed is reported as a skip, never as a pass.
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { getLesson, LESSON_SEQUENCE } from "../../ui/js/content/lessons/index.js";
import { CSHARP_LESSON_OUTPUT } from "../fixtures/csharp-lesson-output.mjs";
import { findDotnet } from "./dotnet-sdk.mjs";

// Every lesson's Try it code, in every language with a checking tool here.
const LESSONS = LESSON_SEQUENCE.map((lesson) => lesson.id);
const has = (cmd, args = ["--version"]) => spawnSync(cmd, args, { encoding: "utf8" }).status === 0;

const CHECKS = {
  cpp: { ext: "cpp", tool: "g++", run: (file) => spawnSync("g++", ["-std=c++17", "-pedantic-errors", "-fsyntax-only", file], { encoding: "utf8" }) },
  python: { ext: "py", tool: "python3", run: (file) => spawnSync("python3", ["-I", "-c", "import ast, sys; ast.parse(open(sys.argv[1]).read(), sys.argv[1])", file], { encoding: "utf8" }) },
  javascript: { ext: "js", tool: process.execPath, run: (file) => spawnSync(process.execPath, ["--check", file], { encoding: "utf8" }) },
};

const dir = mkdtempSync(join(tmpdir(), "iseecode-examples-"));
test.after(() => rmSync(dir, { recursive: true, force: true }));

for (const [languageId, check] of Object.entries(CHECKS)) {
  const available = has(check.tool);
  for (const lessonId of LESSONS) {
    test(`${languageId}/${lessonId}: Try it code is accepted by ${check.tool === process.execPath ? "node --check" : check.tool}`, { skip: available ? false : `${check.tool} is not installed` }, () => {
      const file = join(dir, `${languageId}-${lessonId}.${check.ext}`);
      writeFileSync(file, `${getLesson(languageId, lessonId).tryCode}\n`);
      const result = check.run(file);
      assert.equal(result.status, 0, result.stderr);
    });
  }
}


// Lessons whose examples contain statements (assignments, if, for), which
// C++ only allows inside a function. Since Stage 8D.1 every lesson's Try it
// is a complete program with main.
test("C++ Try it statements are inside main, not at file level", () => {
  for (const lessonId of LESSONS) assert.match(getLesson("cpp", lessonId).tryCode, /(^|\n)int main\(\) \{\n[\s\S]*\n    return 0;\n\}$/, lessonId);
});

// Stage 8D.1 onwards: the reworked lessons' C++ programs are compiled and
// run natively (C++ Run is unavailable in ISeeCode), and must print what
// each lesson says it is expected to print.
const CPP_LESSON_OUTPUT = { "parts-of-code": "Big\n10\n", assignment: "46\n4\nage is 46\n", "program-structure": "Start\n5\n" };
for (const [lessonId, expected] of Object.entries(CPP_LESSON_OUTPUT)) {
  test(`cpp/${lessonId}: Try it program compiles with g++ and prints the expected output`, { skip: has("g++") ? false : "g++ is not installed" }, () => {
    const file = join(dir, `cpp-${lessonId}-run.cpp`);
    const exe = join(dir, `cpp-${lessonId}-run`);
    writeFileSync(file, `${getLesson("cpp", lessonId).tryCode}\n`);
    const compiled = spawnSync("g++", ["-std=c++17", "-Wall", "-Wextra", "-pedantic-errors", "-Werror", file, "-o", exe], { encoding: "utf8" });
    assert.equal(compiled.status, 0, compiled.stderr);
    const ran = spawnSync(exe, [], { encoding: "utf8", input: "", timeout: 10000 });
    assert.equal(ran.status, 0, ran.stderr);
    assert.equal(ran.stdout, expected);
  });
}

// C# (Stage 8B): compiled by the .NET SDK's own C# compiler (csc) against the
// .NET 10 reference assemblies, exactly as written, and run by the .NET
// runtime; the output must be the one recorded in CSHARP_LESSON_OUTPUT, which
// the browser tests also expect from Run. Uses DOTNET, or dotnet on the PATH;
// without an SDK each test is reported as a skip, never a pass.

const dotnet = findDotnet();

for (const lessonId of LESSONS) {
  test(`csharp/${lessonId}: Try it code compiles with csc and prints the recorded output`, { skip: dotnet ? false : "no .NET 10 SDK found (set DOTNET)" }, () => {
    const file = join(dir, `csharp-${lessonId}.cs`);
    const exe = join(dir, `csharp-${lessonId}.dll`);
    writeFileSync(file, `${getLesson("csharp", lessonId).tryCode}\n`);
    // Compiler options as Run uses them: C# 14, no implicit usings (none are
    // passed), nullable off, optimised.
    const rsp = join(dir, `csharp-${lessonId}.rsp`);
    writeFileSync(rsp, ["-nologo", "-target:exe", "-langversion:14", "-nullable:disable", "-optimize+", `-out:${exe}`, ...dotnet.refs.map((r) => `-r:${r}`), file].map((a) => `"${a}"`).join("\n"));
    const compiled = spawnSync(dotnet.exe, [dotnet.csc, `@${rsp}`], { encoding: "utf8" });
    assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
    writeFileSync(join(dir, `csharp-${lessonId}.runtimeconfig.json`), JSON.stringify({ runtimeOptions: { tfm: "net10.0", framework: { name: "Microsoft.NETCore.App", version: dotnet.runtime } } }));
    const ran = spawnSync(dotnet.exe, ["exec", exe], { encoding: "utf8", input: "", timeout: 30000 });
    assert.equal(ran.status, 0, ran.stderr);
    assert.equal(ran.stdout, CSHARP_LESSON_OUTPUT[lessonId]);
  });
}

// LESSON-PROGRAM-LAYOUT: the C# lesson's top-level-statements figure is a
// complete program too, and prints the same as the Main-based Try it.
test("csharp/program-structure: the top-level-statements figure compiles with csc and prints the same output", { skip: dotnet ? false : "no .NET 10 SDK found (set DOTNET)" }, () => {
  const figure = getLesson("csharp", "program-structure").examples.find((e) => /top-level statements/.test(e.heading));
  const file = join(dir, "csharp-top-level.cs");
  const exe = join(dir, "csharp-top-level.dll");
  writeFileSync(file, `${figure.code}\n`);
  const rsp = join(dir, "csharp-top-level.rsp");
  writeFileSync(rsp, ["-nologo", "-target:exe", "-langversion:14", "-nullable:disable", "-optimize+", `-out:${exe}`, ...dotnet.refs.map((r) => `-r:${r}`), file].map((a) => `"${a}"`).join("\n"));
  const compiled = spawnSync(dotnet.exe, [dotnet.csc, `@${rsp}`], { encoding: "utf8" });
  assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
  writeFileSync(join(dir, "csharp-top-level.runtimeconfig.json"), JSON.stringify({ runtimeOptions: { tfm: "net10.0", framework: { name: "Microsoft.NETCore.App", version: dotnet.runtime } } }));
  const ran = spawnSync(dotnet.exe, ["exec", exe], { encoding: "utf8", input: "", timeout: 30000 });
  assert.equal(ran.status, 0, ran.stderr);
  assert.equal(ran.stdout, CSHARP_LESSON_OUTPUT["program-structure"]);
});
