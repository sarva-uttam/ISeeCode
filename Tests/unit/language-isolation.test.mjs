// Stage 1: explanation stability and language ownership.
import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSource, STATES } from "../../ui/js/analysis/analyze.js";
import { LANGUAGES, runAvailability } from "../../ui/js/catalogues/index.js";

const IDS = LANGUAGES.map((l) => l.id);

function lineOf(source, offset) {
  return source.slice(0, offset).split("\n").length;
}

// main's explainOnly.js referenced `line`/`lineNumber` outside any loop, so
// every Explain threw a ReferenceError before rendering anything.
test("a representative C++ program explains without throwing and keeps source line numbers", () => {
  const source = '#include <iostream>\nusing namespace std;\n\nint main() {\n    int age = 45;\n    cout << "Age: " << age << endl;\n    return 0;\n}\n';
  const analysis = analyzeSource({ languageId: "cpp", source });
  assert.deepEqual(
    analysis.results.map((r) => [r.item.startLine, r.entryId]),
    [
      [1, "cpp.include"],
      [2, "cpp.using-namespace"],
      [4, "cpp.function-definition"],
      [5, "cpp.variable-declaration"],
      [6, "cpp.output"],
      [7, "cpp.return"],
      [8, "cpp.block-close"],
    ]
  );
  for (const r of analysis.results) {
    assert.equal(r.item.startLine, lineOf(source, r.item.start));
    assert.equal(r.item.endLine, lineOf(source, r.item.end));
  }
});

const SNIPPETS = {
  python: ['age = 45\nif age > 18:\n    print("adult")\n', ["python.assignment", "python.if", "python.print"]],
  javascript: ["let age = 45;\nconsole.log(age);\n", ["javascript.declaration", "javascript.console-log"]],
  csharp: ["int age = 45;\nConsole.WriteLine(age);\n", ["csharp.variable-declaration", "csharp.console-write"]],
};

for (const [languageId, [source, expected]] of Object.entries(SNIPPETS)) {
  test(`${languageId} snippets are explained by the ${languageId} catalogue`, () => {
    const analysis = analyzeSource({ languageId, source });
    assert.equal(analysis.languageId, languageId);
    assert.equal(analysis.catalogueVersion, LANGUAGES.find((l) => l.id === languageId).catalogue.version);
    assert.deepEqual(analysis.results.map((r) => r.entryId), expected);
  });
}

test("no language ever receives another language's catalogue entries", () => {
  const corpus = [
    '#include <iostream>\nint main() {\n  std::cout << "hi" << std::endl;\n  return 0;\n}',
    'def greet(name):\n    print("Hi", name)\n',
    'const x = 1;\nconsole.log(x === 1);\nfunction f(a) { return a; }',
    'using System;\nConsole.WriteLine("hi");\nstring s = "a";',
  ].join("\n");
  for (const languageId of IDS) {
    const { results } = analyzeSource({ languageId, source: corpus });
    for (const r of results) {
      if (r.entryId) assert.ok(r.entryId.startsWith(`${languageId}.`), `${languageId} got ${r.entryId}`);
    }
  }
});

test("C++-only diagnostics (preprocessor/header names) are not applied to other languages", () => {
  const source = "#include <iostream\nint x = 1;";
  const cpp = analyzeSource({ languageId: "cpp", source });
  assert.ok(cpp.items.some((item) => item.problems.some((p) => p.kind === "unterminatedHeader")));
  for (const languageId of ["python", "javascript", "csharp"]) {
    const analysis = analyzeSource({ languageId, source });
    assert.ok(!analysis.tokens.some((t) => t.type === "header" || t.type === "preprocessor"), languageId);
    const kinds = analysis.items.flatMap((item) => item.problems.map((p) => p.kind));
    assert.ok(!kinds.includes("unterminatedHeader"), `${languageId}: ${kinds}`);
  }
});

test("Python block structure comes from indentation, not braces", () => {
  const analysis = analyzeSource({ languageId: "python", source: "if x:\n    y = 1\n}" });
  const messages = analysis.items.flatMap((item) => item.problems.map((p) => p.message));
  assert.ok(!messages.some((m) => /has no matching \{/.test(m)), messages.join(" | "));
});

const AWKWARD = ["", "   \n\n\t", "int x =", "def f(", "if (", "{", "}", '"unterminated', "/* open", "x = [1, 2", "<<<>>>", "\u00e9\u4e2d = 1", "\0"];

test("empty, partial and unsupported input never throws and yields known states", () => {
  for (const languageId of IDS) {
    for (const source of AWKWARD) {
      const analysis = analyzeSource({ languageId, source });
      assert.equal(analysis.isEmpty, source.trim() === "", `${languageId} ${JSON.stringify(source)}`);
      for (const r of analysis.results) {
        assert.ok(STATES.includes(r.state), `${languageId} ${JSON.stringify(source)} → ${r.state}`);
        assert.ok(Array.isArray(r.quick) && r.quick.length > 0, "every construct has a short meaning");
      }
    }
  }
});

test("HTML-like source text is carried through analysis unchanged", () => {
  const source = 'cout << "<script>alert(1)</script>";';
  const analysis = analyzeSource({ languageId: "cpp", source });
  assert.equal(analysis.source, source);
  assert.equal(analysis.tokens.map((t) => t.text).join(""), source);
});

// Stage 7B and 7D (owner decisions): JavaScript runs with QuickJS and Python
// with Pyodide; C++ and C# stay explain-only. Run availability is
// independent of explanation support.
test("Run is available for JavaScript, Python and C# only, independently of explanation support", () => {
  const runtimes = { javascript: "quickjs", python: "pyodide", csharp: "dotnet" };
  for (const language of LANGUAGES) {
    assert.ok(language.capabilities.explain);
    const run = runAvailability(language.id);
    if (runtimes[language.id]) {
      assert.equal(run.available, true);
      assert.equal(run.runtime.id, runtimes[language.id]);
    } else {
      assert.equal(run.available, false);
      assert.match(run.message, new RegExp(`Running ${language.label.replace("+", "\\+")} code is not available`));
    }
  }
});
