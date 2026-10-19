// Runs every catalogue entry's own verification cases and checks the entry
// contract. An entry without verification cases fails this suite.
import test from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES } from "../../ui/js/catalogues/index.js";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";
import { readFileSync } from "node:fs";

const REQUIRED = ["id", "conceptId", "title", "coverage", "match", "theory", "example", "commonMistakes", "lessonRefs", "verification"];

for (const language of LANGUAGES) {
  for (const entry of language.catalogue.entries) {
    test(`${entry.id}: entry contract`, () => {
      for (const field of REQUIRED) assert.ok(entry[field] !== undefined, `${entry.id} is missing ${field}`);
      assert.ok(entry.id.startsWith(`${language.id}.`), `${entry.id} must be owned by ${language.id}`);
      assert.ok(Array.isArray(entry.coverage.supported) && entry.coverage.supported.length, "coverage.supported");
      assert.ok(Array.isArray(entry.coverage.limitations), "coverage.limitations");
      assert.ok(entry.verification.length > 0, "needs verification cases");
      assert.ok(entry.example.code, "needs an example");
    });

    entry.verification.forEach((vc, index) => {
      test(`${entry.id}: case ${index + 1} ${JSON.stringify(vc.source).slice(0, 40)}`, () => {
        const analysis = analyzeSource({ languageId: language.id, source: vc.source });
        const result = analysis.results[vc.item ?? 0];
        assert.ok(result, "an item exists");
        assert.equal(result.entryId, entry.id, `matched ${result.entryId} with quick: ${toPlainText(result.quick)}`);
        assert.equal(result.state, vc.expect.state);
        if (vc.expect.quick) assert.equal(toPlainText(result.quick), vc.expect.quick);
        for (const [text, role] of Object.entries(vc.expect.roles || {})) {
          const p = result.parts.find((candidate) => candidate.text === String(text));
          assert.ok(p, `part ${text} exists`);
          assert.equal(p.role, role, `role of ${text}`);
        }
        for (const [text, label] of Object.entries(vc.expect.labels || {})) {
          const p = result.parts.find((candidate) => candidate.text === String(text));
          assert.ok(p, `part ${text} exists`);
          assert.equal(p.label, label, `label of ${text}`);
        }
        for (const p of result.parts) {
          for (const tokenIndex of p.tokens) {
            const token = analysis.tokens[tokenIndex];
            assert.equal(analysis.source.slice(token.start, token.end), token.text, "token range maps to source");
          }
          assert.ok(p.start >= result.item.start && p.end <= result.item.end, `part ${p.text} lies inside its construct`);
        }
      });
    });
  }
}

// EXP-08 (CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW): explanation text may
// say what code does when it runs ("print displays text"), but never that a
// run happened or what it produced. The catalogue text was also reviewed by
// hand; this scan guards the reviewed wording against regressions.
const OBSERVED_RUN = [
  /\b(ISeeCode|Explain) (ran|has run|executed|printed|shows? the output)\b/i,
  /\b(was|were|got) (printed|output|displayed|shown)\b/i,
  /\bthe (program|code|line|loop|function|method) (printed|ran|returned|output)\b/i,
  /\bprinted\s+(["'\d])/i,
  /\b(this|that|the) branch (ran|was taken)\b/i,
  /\boutput (was|is) ["'\d]/i,
  /\bdocumented expectation\b/i,
];
const PROGRAMS = {
  cpp: ["#include <iostream>\nint main() {\n    int age = 45;\n    std::cout << \"Age: \" << age << std::endl;\n    if (age > 18) {\n        std::cout << \"Adult\";\n    } else {\n        std::cout << \"Minor\";\n    }\n    for (int i = 0; i < 3; i++) {\n        std::cout << i;\n    }\n    return 0;\n}"],
  python: ["age = int(input())\nprint(\"Age:\", age)\nif age > 18:\n    print(\"Adult\")\nelse:\n    print(\"Minor\")\nfor i in range(3):\n    print(i)\ndef f(n):\n    return n * 2\nprint(f(2))"],
  javascript: ["let age = 45;\nconsole.log(\"Age:\", age);\nif (age > 18) {\n  console.log(\"Adult\");\n} else {\n  console.log(\"Minor\");\n}\nfor (let i = 0; i < 3; i++) {\n  console.log(i);\n}\nfunction f(n) {\n  return n * 2;\n}\nconsole.log(f(2));"],
  csharp: ["int age = int.Parse(Console.ReadLine());\nConsole.WriteLine($\"Age: {age}\");\nif (age > 18) {\n    Console.WriteLine(\"Adult\");\n} else {\n    Console.WriteLine(\"Minor\");\n}\nfor (int i = 0; i < 3; i++) {\n    Console.WriteLine(i);\n}\nstatic int F(int n) {\n    return n * 2;\n}\nConsole.WriteLine(F(2));"],
};
// Every template in the catalogue source, including paths no test reaches.
test("no catalogue template claims an observed run", () => {
  const dir = new URL("../../ui/js/catalogues/", import.meta.url);
  for (const id of ["cpp", "python", "javascript", "csharp"]) {
    const source = readFileSync(new URL(`${id}/catalogue.js`, dir), "utf8")
      .split("\n").filter((line) => !/^\s*\/\//.test(line)).join("\n");
    for (const pattern of [...OBSERVED_RUN, /\bprinted \$\{/i, /\b(was|were) \$\{[^}]*\} printed\b/i]) {
      const m = pattern.exec(source);
      assert.equal(m, null, `${id}: ${m && source.slice(Math.max(0, m.index - 60), m.index + 60)}`);
    }
  }
});

for (const language of LANGUAGES) {
  test(`${language.id}: no explanation claims an observed run`, () => {
    const texts = [];
    for (const entry of language.catalogue.entries) {
      texts.push(...entry.theory.map(toPlainText), entry.example.note || "", ...entry.commonMistakes.flatMap((m) => [toPlainText(m.mistake), toPlainText(m.hint)]));
    }
    const sources = [...language.catalogue.entries.flatMap((e) => e.verification.map((v) => v.source)), ...(PROGRAMS[language.id] || [])];
    for (const source of sources) {
      for (const r of analyzeSource({ languageId: language.id, source }).results) {
        texts.push(...[r.quick, r.whole, ...(r.details || []), ...(r.guidance || [])].map((x) => toPlainText(x || [])), ...r.parts.map((p) => p.term || ""));
      }
    }
    for (const text of texts) {
      for (const pattern of OBSERVED_RUN) assert.doesNotMatch(text, pattern, text);
    }
  });
}
