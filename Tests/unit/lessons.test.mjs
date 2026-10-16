import test from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES } from "../../ui/js/catalogues/index.js";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { getLesson, listLessons, LESSON_SEQUENCE } from "../../ui/js/content/lessons/index.js";
import { resolveAnnotations } from "../../ui/js/content/lessons/resolve.js";

const REQUIRED_LESSONS = ["code-structure", "parts-of-code", "variables", "assignment", "conditions", "loops", "functions"];

for (const language of LANGUAGES) {
  test(`${language.id}: every required lesson exists`, () => {
    const ids = listLessons(language.id).map((l) => l.id);
    for (const id of REQUIRED_LESSONS) assert.ok(ids.includes(id), `${language.id} is missing ${id}`);
  });

  for (const { id } of LESSON_SEQUENCE) {
    test(`${language.id}/${id}: annotations resolve to real source ranges`, () => {
      const lesson = getLesson(language.id, id);
      assert.ok(lesson, "lesson exists");
      assert.ok(lesson.intro.length && lesson.examples.length && lesson.tryCode);
      for (const example of lesson.examples) {
        const analysis = analyzeSource({ languageId: language.id, source: example.code });
        const notes = resolveAnnotations(analysis, example.annotate);
        assert.ok(notes.length >= 3, "at least three components");
        for (const note of notes) {
          assert.equal(analysis.source.slice(note.start, note.end), note.text);
          assert.ok(note.label && note.label !== "Part", `${note.text} needs a label`);
          assert.ok(note.term || note.theory, `${note.text} needs theory`);
        }
      }
      // The example must be explainable by the same language's catalogue.
      const tryAnalysis = analyzeSource({ languageId: language.id, source: lesson.tryCode });
      assert.ok(tryAnalysis.results.every((r) => r.state === "recognized"), `tryCode is fully explained: ${tryAnalysis.results.filter((r) => r.state !== "recognized").map((r) => r.item.startLine)}`);
    });
  }
}

test("TERM-01: the C++ worked example has five components with the owner's labels", () => {
  const lesson = getLesson("cpp", "variables");
  const analysis = analyzeSource({ languageId: "cpp", source: lesson.examples[0].code });
  const notes = resolveAnnotations(analysis, lesson.examples[0].annotate);
  assert.deepEqual(notes.map((n) => [n.text, n.label]), [["int", "Type"], ["age", "Identifier"], ["=", "Initializer"], ["45", "Literal"], [";", "Terminator"]]);
  assert.ok(notes.every((n) => n.fromCatalogue), "labels come from the catalogue, matching the editor");
});

test("TERM-02: the assignment lesson distinguishes assignment from initialization", () => {
  for (const id of ["cpp", "javascript", "csharp"]) {
    const lesson = getLesson(id, "assignment");
    const analysis = analyzeSource({ languageId: id, source: lesson.examples[0].code });
    const eq = resolveAnnotations(analysis, lesson.examples[0].annotate).find((n) => n.text === "=");
    assert.equal(eq.label, "Assignment", id);
  }
});

test("TERM-04: each language has its own variables example", () => {
  const codes = LANGUAGES.map((l) => getLesson(l.id, "variables").examples[0].code);
  assert.deepEqual(codes, ["int age = 45;", "age = 45", "let age = 45;", "int age = 45;"]);
  const pyNotes = resolveAnnotations(analyzeSource({ languageId: "python", source: "age = 45" }), getLesson("python", "variables").examples[0].annotate);
  assert.ok(!pyNotes.some((n) => n.label === "Type" || n.label === "Terminator"), "Python lesson does not borrow C++ terminology");
});

test("annotation text matches token boundaries only", () => {
  const analysis = analyzeSource({ languageId: "cpp", source: "int add(int a) {\n}" });
  const [note] = resolveAnnotations(analysis, [{ find: "a", label: "Parameter" }]);
  assert.equal(note.start, "int add(int ".length);
});
