// Runs every catalogue entry's own verification cases and checks the entry
// contract. An entry without verification cases fails this suite.
import test from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES } from "../../ui/js/catalogues/index.js";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";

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
