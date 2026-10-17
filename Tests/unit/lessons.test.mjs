import test from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES } from "../../ui/js/catalogues/index.js";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { getLesson, listLessons, lessonTitle, LESSON_SEQUENCE } from "../../ui/js/content/lessons/index.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";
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
  assert.ok(!pyNotes.some((n) => n.label === "Type" || n.label === "Terminator" || n.label === "Initializer"), "Python lesson does not borrow C++ terminology");
});

// Stage 6A: the variables lesson in every language.
const notesOf = (languageId, example) => resolveAnnotations(analyzeSource({ languageId, source: example.code }), example.annotate);
const allText = (lesson) => [
  ...lesson.intro,
  ...lesson.examples.flatMap((e) => [e.caption, ...e.annotate.map((a) => a.theory), ...(e.after || []).flatMap((s) => s.body)]),
  ...lesson.sections.flatMap((s) => s.body),
].map((x) => toPlainText(x || [])).join(" ");

test("Stage 6A: variables lesson labels per language, from the same catalogue as the editor", () => {
  const expected = {
    cpp: [["int", "Type"], ["age", "Identifier"], ["=", "Initializer"], ["45", "Literal"], [";", "Terminator"]],
    csharp: [["int", "Type"], ["age", "Identifier"], ["=", "Initializer"], ["45", "Literal"], [";", "Terminator"]],
    javascript: [["let", "Declaration"], ["age", "Identifier"], ["=", "Initializer"], ["45", "Literal"], [";", "Terminator"]],
    python: [["age", "Name"], ["=", "Assignment"], ["45", "Literal"]],
  };
  for (const [id, labels] of Object.entries(expected)) {
    const lesson = getLesson(id, "variables");
    const notes = notesOf(id, lesson.examples[0]);
    assert.deepEqual(notes.map((n) => [n.text, n.label]), labels, id);
    assert.ok(notes.every((n) => n.fromCatalogue), `${id}: labels match the editor's explanation`);
    assert.ok(notes.every((n) => n.theory), `${id}: every component has theory`);
  }
});

test("Stage 6A: = introduces the initializer; 45 is the initializer expression", () => {
  for (const id of ["cpp", "csharp", "javascript"]) {
    const notes = notesOf(id, getLesson(id, "variables").examples[0]);
    const eq = notes.find((n) => n.text === "=");
    assert.match(eq.term, /introduces the initializer/, id);
    assert.doesNotMatch(eq.term, /initializer expression/, id);
    assert.match(notes.find((n) => n.text === "45").term, /also the whole initializer expression/, id);
  }
  const js = notesOf("javascript", getLesson("javascript", "variables").examples[0]);
  assert.match(toPlainText(js.find((n) => n.text === "let").theory), /declaration keyword.*not a type/);
  assert.match(toPlainText(js.find((n) => n.text === ";").theory), /automatic semicolon insertion/);
  const py = allText(getLesson("python", "variables"));
  assert.doesNotMatch(py, /introduces the initializer|initializer expression|declaration with initialization/i, "Python is taught as name binding");
  assert.match(py, /binds/);
});

test("Stage 6A: later assignment is contrasted with the first statement", () => {
  const second = { cpp: "int age = 45;\nage = 46;", csharp: "int age = 45;\nage = 46;", javascript: "let age = 45;\nage = 46;", python: "age = 45\nage = 46" };
  for (const [id, code] of Object.entries(second)) {
    const lesson = getLesson(id, "variables");
    const example = lesson.examples[1];
    assert.equal(example.code, code, id);
    const notes = notesOf(id, example);
    assert.ok(notes.every((n) => n.start > example.code.indexOf("\n")), `${id}: annotations point at the later line`);
    assert.equal(notes.find((n) => n.text === "=").label, "Assignment", id);
    // The editor explains the same code without problems.
    assert.ok(analyzeSource({ languageId: id, source: code }).results.every((r) => r.state === "recognized"), id);
    const text = allText(lesson);
    assert.match(text, id === "python" ? /rebound|rebinding/ : /already exists/, id);
    assert.match(text, /scope|function/, `${id}: assignment isn't presented as always legal`);
  }
  assert.match(allText(getLesson("javascript", "variables")), /const age = 45;.*error/);
  assert.match(allText(getLesson("cpp", "variables")), /age = "old";.*error/);
});

test("Stage 6A: lesson titles belong to the language", () => {
  assert.equal(lessonTitle("variables", "python"), "Variables: names and assignment");
  assert.equal(lessonTitle("variables", "cpp"), "Variables: declaration and initialization");
  assert.equal(listLessons("python").find((l) => l.id === "variables").title, "Variables: names and assignment");
  assert.equal(getLesson("python", "variables").title, "Variables: names and assignment");
});

test("Stage 6A: no lesson text claims a program ran", () => {
  for (const id of ["cpp", "csharp", "javascript", "python"]) {
    assert.doesNotMatch(allText(getLesson(id, "variables")), /\b(prints|outputs|the output is|run it|click Run)\b/i, id);
  }
});

test("annotation text matches token boundaries only", () => {
  const analysis = analyzeSource({ languageId: "cpp", source: "int add(int a) {\n}" });
  const [note] = resolveAnnotations(analysis, [{ find: "a", label: "Parameter" }]);
  assert.equal(note.start, "int add(int ".length);
});
