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

// C# is not compiled here: no C# compiler is assumed in this environment
// (see docs/product/STRUCTURE-LESSONS.md, "Lesson coverage").

// Lessons whose examples contain statements (assignments, if, for), which
// C++ only allows inside a function. (Parts of code is declarations only,
// which are valid at file level.)
test("C++ Try it statements are inside main, not at file level", () => {
  for (const lessonId of ["variables", "code-structure", "assignment", "conditions", "loops", "functions", "program-structure"]) assert.match(getLesson("cpp", lessonId).tryCode, /(^|\n)int main\(\) \{\n[\s\S]*\n    return 0;\n\}$/, lessonId);
});

// C# is reported as skipped rather than silently ignored.
test("csharp: Try it code compiles", { skip: "no C# compiler is assumed here (dotnet/csc not run by this suite)" }, () => {});
