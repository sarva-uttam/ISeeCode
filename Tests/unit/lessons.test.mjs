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
  assert.deepEqual(notes.map((n) => [n.text, n.label]), [["int", "Type"], ["age", "Identifier"], ["=", "Introduces initializer"], ["45", "Literal"], [";", "Terminator"]]);
  assert.ok(notes.every((n) => n.fromCatalogue), "labels come from the catalogue, matching the editor");
});

test("TERM-02: the assignment lesson distinguishes assignment from initialization", () => {
  // LESSON-ASSIGNMENT: the first figure creates the variable (its = introduces
  // the initializer), the second assigns to it later.
  for (const id of ["cpp", "javascript", "csharp"]) {
    const lesson = getLesson(id, "assignment");
    const [create, later] = lesson.examples.map((e) => resolveAnnotations(analyzeSource({ languageId: id, source: e.code }), e.annotate));
    assert.equal(create.find((n) => n.text === "=").label, "Introduces initializer", id);
    const eq = later.find((n) => n.text === "=");
    assert.equal(eq.label, "Assignment", id);
    assert.ok(eq.start > lesson.examples[1].code.indexOf("\n"), `${id}: the assignment is the later line`);
  }
});

test("TERM-04: each language has its own variables example", () => {
  const codes = LANGUAGES.map((l) => getLesson(l.id, "variables").examples[0].code);
  assert.deepEqual(codes, ["int age = 45;", "age = 45", "let age = 45;", "int age = 45;"]);
  const pyNotes = resolveAnnotations(analyzeSource({ languageId: "python", source: "age = 45" }), getLesson("python", "variables").examples[0].annotate);
  assert.ok(!pyNotes.some((n) => n.label === "Type" || n.label === "Terminator" || n.label === "Initializer" || n.label === "Introduces initializer"), "Python lesson does not borrow C++ terminology");
});

// Stage 6A: the variables lesson in every language.
// Stage 7D.1: lesson figures and walkthroughs are explanations, never
// recorded executions; where Run exists they point to it, where it doesn't
// they say so. Stage 8B: C# runs.
const RUNNABLE = new Set(["javascript", "python", "csharp"]);
const LABELS = { cpp: "C++", csharp: "C#", javascript: "JavaScript", python: "Python" };
function assertExecutionNote(id, text) {
  assert.ok(text.includes("it is not a recorded execution"), `${id}: not a recorded execution`);
  assert.doesNotMatch(text, /ISeeCode doesn't run it/, `${id}: no claim that nothing can run`);
  if (RUNNABLE.has(id)) {
    assert.ok(text.includes("Use Try it, then Run in the editor, to execute supported code."), `${id}: points to Run`);
    assert.doesNotMatch(text, /not available/, id);
  } else {
    assert.ok(text.includes(`Running ${LABELS[id]} code is not available in ISeeCode yet.`), `${id}: Run unavailable`);
    assert.doesNotMatch(text, /Run in the editor/, id);
  }
}

const notesOf = (languageId, example) => resolveAnnotations(analyzeSource({ languageId, source: example.code }), example.annotate);
const allText = (lesson) => [
  ...lesson.intro,
  ...lesson.examples.flatMap((e) => [e.intro, e.caption, ...e.annotate.map((a) => a.theory), ...(e.after || []).flatMap((s) => [...(s.body || []), ...(s.steps || [])])]),
  ...lesson.sections.flatMap((s) => [...(s.body || []), ...(s.steps || [])]),
].map((x) => toPlainText(x || [])).join(" ");

test("Stage 6A: variables lesson labels per language, from the same catalogue as the editor", () => {
  const expected = {
    cpp: [["int", "Type"], ["age", "Identifier"], ["=", "Introduces initializer"], ["45", "Literal"], [";", "Terminator"]],
    csharp: [["int", "Type"], ["age", "Identifier"], ["=", "Introduces initializer"], ["45", "Literal"], [";", "Terminator"]],
    javascript: [["let", "Declaration"], ["age", "Identifier"], ["=", "Introduces initializer"], ["45", "Literal"], [";", "Terminator"]],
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

test("annotation ranges are explicit, on token boundaries, and match their text", () => {
  const analysis = analyzeSource({ languageId: "cpp", source: "int add(int a) {\n}" });
  const at = "int add(int ".length;
  const [note] = resolveAnnotations(analysis, [{ id: "a", at: [at, at + 1], find: "a", label: "Parameter" }]);
  assert.equal(note.start, at);
  assert.equal(note.id, "a");
  // Text alone is never searched for.
  assert.throws(() => resolveAnnotations(analysis, [{ find: "a", label: "Parameter" }]), /no source range/);
  // Inside "add" is not a token boundary.
  assert.throws(() => resolveAnnotations(analysis, [{ id: "x", at: [4, 5] }]), /token boundaries/);
  // A range whose text isn't the stated text fails loudly.
  assert.throws(() => resolveAnnotations(analysis, [{ id: "x", at: [0, 3], find: "add" }]), /marks "int", not "add"/);
  assert.throws(() => resolveAnnotations(analysis, [{ id: "x", at: [0, 3] }, { id: "x", at: [4, 7] }]), /used twice/);
});

// LESSON-VISUAL-DECOMPOSITION: every figure's annotations have stable ids and
// explicit ranges; repeated tokens (int, =, ;) are told apart by offset.
test("every lesson annotation has an id and an explicit range", () => {
  let count = 0;
  for (const { id: languageId } of LANGUAGES) {
    for (const { id } of listLessons(languageId)) {
      for (const example of getLesson(languageId, id).examples) {
        for (const a of example.annotate) {
          assert.ok(typeof a.id === "string" && a.id && Array.isArray(a.at), `${languageId}/${id}: ${a.find}`);
          count += 1;
        }
      }
    }
  }
  assert.ok(count > 400, `${count} annotations`);
});

test("the two-line declaration example names each part by its own occurrence", () => {
  for (const id of ["cpp", "csharp"]) {
    const example = structure(id).examples[1];
    assert.equal(example.code, "int price = 4;\nint total = price * 3\n    + 10;");
    const notes = notesOf(id, example);
    const at = (text, nth = 0) => notes.filter((n) => n.text === text)[nth];
    assert.deepEqual(notes.filter((n) => n.text === "int").map((n) => [n.start, n.label]), [[0, "Type"], [15, "Type"]], id);
    assert.deepEqual(notes.filter((n) => n.text === "=").map((n) => [n.start, n.label]), [[10, "Introduces initializer"], [25, "Introduces initializer"]], id);
    assert.deepEqual(notes.filter((n) => n.text === ";").map((n) => [n.start, n.label]), [[13, "Terminator"], [45, "Terminator"]], id);
    assert.equal(at("price").label, "Identifier");
    assert.equal(at("total").label, "Identifier");
    // Arithmetic operators: the category is Operator; the term says what
    // each one does (refinement checkpoint).
    assert.deepEqual([at("*").label, at("*").term], ["Operator", "Multiplies the values on either side."]);
    assert.equal(at("+").label, "Operator");
    assert.match(at("+").term, /^Adds the values on either side/);
    for (const literal of ["4", "3", "10"]) assert.equal(at(literal).label, "Integer literal", `${id}: ${literal}`);
    // The initializer expression spans two physical lines and excludes = and ;.
    const expression = notes.find((n) => n.label === "Initializer expression");
    assert.equal(expression.text, "price * 3\n    + 10");
    const statements = notes.filter((n) => n.label === "Declaration statement");
    assert.deepEqual(statements.map((n) => n.text), ["int price = 4;", "int total = price * 3\n    + 10;"]);
    assert.ok(contains(statements[1], expression) && !contains(statements[0], expression));
    // No mark calls the whole declaration an expression, or = alone "Initializer".
    assert.ok(!notes.some((n) => n.label === "Initializer"));
    assert.ok(!notes.some((n) => /expression/i.test(n.label) && n.text.startsWith("int")));
  }
});

// --- Stage 6B: lines, expressions, statements and blocks -----------------------

const structure = (id) => getLesson(id, "code-structure");
const contains = (outer, inner) => outer.start <= inner.start && inner.end <= outer.end && outer.end - outer.start > inner.end - inner.start;
const byLabel = (notes, label) => notes.filter((n) => n.label === label || n.label.startsWith(`${label} `));

test("Stage 6B: one structure lesson per language, defining all four terms without line = statement", () => {
  for (const { id } of LANGUAGES) {
    const lesson = structure(id);
    assert.equal(lesson.title, "Lines, expressions, statements and blocks", id);
    assert.equal(listLessons(id).filter((l) => /statement/i.test(l.title) && /block/i.test(l.title)).length, 1, `${id}: no duplicate lesson`);
    const intro = lesson.intro.map((p) => toPlainText(p)).join(" ");
    assert.match(intro, /An expression .{0,60}(evaluated|resolves) to/i, id);
    assert.match(intro, /statement (is (a|the)?\s*(unit|complete command)|performs an action)/i, id);
    assert.match(intro, /block/i, id);
    assert.match(intro, /line/i, id);
    const text = allText(lesson);
    assert.doesNotMatch(text, /statement is (a|one) line|line ending with a semicolon|every (line|statement) (ends|must end) with/i, id);
    assert.doesNotMatch(text, /\b(prints|outputs|the output is|run it|click Run)\b/i, `${id}: no claim that anything ran`);
  }
});

test("Stage 6B: the expression range sits inside the whole statement, and token roles stay separate", () => {
  for (const { id } of LANGUAGES) {
    const example = structure(id).examples[0];
    const notes = notesOf(id, example);
    const expression = byLabel(notes, "Expression")[0];
    const statement = notes.find((n) => n.span && n !== expression);
    assert.equal(expression.text, "price * 3", id);
    assert.equal(expression.span, "text", id);
    assert.ok(contains(statement, expression), `${id}: the expression is inside the statement`);
    assert.equal(example.code.slice(statement.start, statement.end), example.code.split("\n")[1], `${id}: the statement is the whole of line 2`);
    const name = notes.find((n) => n.text === "total");
    assert.ok(!name.span && name.fromCatalogue && contains(statement, name) && !contains(expression, name), `${id}: total is a token in the statement, outside the expression`);
    // The = is part of the statement but not of the expression.
    assert.ok(!example.code.slice(expression.start, expression.end).includes("="), id);
  }
  assert.match(allText(structure("python")), /assignment is a statement/);
  assert.match(allText(structure("javascript")), /assignment.{0,30}is itself an expression/);
  assert.match(allText(structure("csharp")), /price \* 3;.{0,20}is an error/);
});

test("Stage 6B: one statement over two lines is one statement to the editor too", () => {
  for (const { id } of LANGUAGES) {
    const example = structure(id).examples[1];
    const notes = notesOf(id, example);
    const statement = notes.find((n) => n.span === "lines");
    assert.ok(statement.text.includes("\n"), `${id}: the statement spans a line break`);
    assert.equal(statement.end, example.code.length, `${id}: it ends on the last line`);
    const results = analyzeSource({ languageId: id, source: example.code }).results;
    assert.deepEqual(results.map((r) => [r.item.startLine, r.item.endLine, r.state]), [[1, 1, "recognized"], [2, 3, "recognized"]], id);
  }
  // A line with two statements, where the lesson shows one.
  for (const id of ["cpp", "csharp"]) {
    const example = structure(id).examples[2];
    assert.ok(!example.code.includes("\n"));
    assert.equal(analyzeSource({ languageId: id, source: example.code }).results.length, 2, id);
    assert.equal(byLabel(notesOf(id, example), "Statement").length, 2, id);
  }
  assert.match(allText(structure("python")), /logical line/);
  assert.match(allText(structure("javascript")), /automatic semicolon insertion/);
  assert.match(allText(structure("javascript")), /not every line needs one/);
});

test("Stage 6B: blocks — braces in C++, JavaScript and C#, indentation in Python", () => {
  for (const { id } of LANGUAGES) {
    const example = structure(id).examples.at(-1);
    const notes = notesOf(id, example);
    const block = notes.find((n) => n.label === "Block");
    const statements = byLabel(notes, "Statement");
    const ifStatement = notes.find((n) => n.label === "if statement");
    assert.equal(statements.length, 2, id);
    assert.ok(statements.every((s) => contains(block, s)), `${id}: both statements are in the block`);
    assert.ok(contains(ifStatement, block), `${id}: the block is inside the if statement`);
    assert.ok(block.text.split("\n").length >= 2, `${id}: the block covers several lines`);
    assert.ok(example.intro, `${id}: the if is introduced before it is used`);
    if (id === "python") {
      assert.ok(!/[{};]/.test(example.code), "no braces or semicolons in the Python block");
      assert.ok(block.text.split("\n").slice(1).every((line) => line.startsWith("    ")), "the block is the indented lines");
      assert.ok(!contains(ifStatement, notes.find((n) => n.text === "print(level)")), "print(level) is outside the if");
      assert.doesNotMatch(allText(structure(id)), /braces (define|mark)|semicolons? (define|end) (a|the) block/i);
    } else {
      assert.ok(block.text.startsWith("{") && block.text.endsWith("}"), id);
    }
  }
  // C#'s block starts on a different line from its if statement.
  const cs = notesOf("csharp", structure("csharp").examples.at(-1));
  assert.notEqual(cs.find((n) => n.label === "Block").text.split("\n").length, cs.find((n) => n.label === "if statement").text.split("\n").length);
});

test("Stage 6B: Try it code is a valid program in the lesson's language", () => {
  assert.match(structure("cpp").tryCode, /^int main\(\) \{[\s\S]*return 0;\n\}$/);
  assert.match(toPlainText(structure("csharp").intro[2]), /top-level statements.*Both are valid/);
  assert.ok(!/[{};]/.test(structure("python").tryCode));
  for (const { id } of LANGUAGES) {
    const results = analyzeSource({ languageId: id, source: structure(id).tryCode }).results;
    assert.ok(results.length > 5 && results.every((r) => r.state === "recognized"), id);
  }
});

test("Stage 6B: explanations of declarations and assignments link to the structure lesson", () => {
  for (const [id, source] of [["cpp", "int total = 4 * 3;"], ["javascript", "let total = 4 * 3;"], ["csharp", "int total = 4 * 3;"], ["python", "total = 4 * 3"]]) {
    const [result] = analyzeSource({ languageId: id, source }).results;
    assert.ok(result.entry.lessonRefs.includes("code-structure"), id);
  }
});

// --- Stage 6C: conditions and comparisons --------------------------------------

const conditions = (id) => getLesson(id, "conditions");
const exampleNamed = (id, pattern) => conditions(id).examples.find((e) => pattern.test(e.heading));

test("Stage 6C: one conditions lesson per language, teaching comparison, result, condition, branch and else", () => {
  for (const { id } of LANGUAGES) {
    const lesson = conditions(id);
    assert.equal(lesson.title, "Conditions and comparisons", id);
    const intro = lesson.intro.map((p) => toPlainText(p)).join(" ");
    for (const word of [/comparison/, /true|True/, /condition/, /block/, /else/]) assert.match(intro, word, `${id}: ${word}`);
    assert.doesNotMatch(allText(lesson), /\b(prints|outputs|the output is|click Run)\b|(?<!doesn't )\brun it\b/i, `${id}: no claim that anything ran`);
    const branch = lesson.examples.map((e) => toPlainText(e.caption)).find((c) => /recorded execution/.test(c));
    assert.ok(branch, `${id}: the branch figure is described as what would happen`);
    assertExecutionNote(id, branch);
  }
});

test("Stage 6C: the comparison figure separates operands, operator and the whole comparison", () => {
  for (const { id } of LANGUAGES) {
    const example = exampleNamed(id, /^A comparison/);
    const notes = notesOf(id, example);
    const comparison = notes.find((n) => n.label === "Comparison");
    assert.equal(comparison.text, "age >= 18", id);
    for (const label of ["Left operand", "Comparison operator", "Right operand"]) {
      const part = notes.find((n) => n.label === label);
      assert.ok(part && !part.span && contains(comparison, part), `${id}: ${label} is a token inside the comparison`);
    }
    // The age it compares is declared in the same example.
    assert.match(example.code.split("\n")[0], /age = 20/, id);
  }
});

test("Stage 6C: if header and branches — keyword, condition, branch bodies and else", () => {
  for (const { id } of LANGUAGES) {
    const header = notesOf(id, exampleNamed(id, /^The (first line|header)/));
    assert.ok(header.find((n) => n.text === "if" && n.label === "Keyword"), id);
    assert.equal(header.find((n) => n.label === "Condition").text, "age >= 18", id);
    if (id === "python") {
      assert.ok(header.find((n) => n.text === ":" && n.label === "Colon"));
      assert.ok(!header.some((n) => n.text === "("), "Python needs no parentheses");
    } else {
      assert.deepEqual(header.filter((n) => n.label === "Parenthesis").map((n) => n.text), ["(", ")"], id);
    }
    const branches = notesOf(id, exampleNamed(id, /^Two branches/));
    const ifStatement = branches.find((n) => n.label === "if statement");
    const whenTrue = branches.find((n) => n.label === "Branch if true");
    const otherwise = branches.find((n) => n.label === "else branch");
    assert.ok(contains(ifStatement, whenTrue) && contains(ifStatement, otherwise), `${id}: both branches are inside the if statement`);
    assert.ok(whenTrue.end <= otherwise.start, `${id}: the branches don't overlap`);
    assert.match(whenTrue.text, /price = 10/, id);
    assert.match(otherwise.text, /price = 5/, id);
    if (id === "python") {
      assert.ok(!/[{}]/.test(ifStatement.text), "Python branches are indentation, not braces");
      assert.equal(whenTrue.text, "price = 10");
    } else {
      assert.ok(whenTrue.text.startsWith("{") && whenTrue.text.endsWith("}"), id);
      assert.ok(otherwise.text.startsWith("else") && otherwise.text.endsWith("}"), id);
    }
  }
  const elif = notesOf("python", exampleNamed("python", /elif/));
  assert.deepEqual(elif.map((n) => n.label), ["if branch", "elif branch", "else branch"]);
});

test("Stage 6C: = assigns, == (=== in JavaScript) compares", () => {
  for (const { id } of LANGUAGES) {
    const example = conditions(id).examples.find((e) => /assigns/.test(e.heading));
    const notes = notesOf(id, example);
    const assignment = notes.find((n) => n.label === "Assignment");
    const comparison = notes.find((n) => n.label === "Comparison");
    const equality = notes.find((n) => /equality/i.test(n.label));
    assert.equal(equality.text, id === "javascript" ? "===" : "==", id);
    assert.ok(contains(comparison, equality) && !contains(comparison, assignment), id);
    assert.ok(assignment.start > example.code.lastIndexOf("\n"), `${id}: the assignment is the last line`);
  }
});

test("Stage 6C: each language's own condition rules", () => {
  const cpp = allText(conditions("cpp"));
  assert.match(cpp, /if \(score = 8\) compiles/);
  assert.match(cpp, /zero is false, anything else true/);
  assert.match(cpp, /doesn't have to be a comparison/);
  const py = allText(conditions("python"));
  assert.match(py, /if score = 8: is a SyntaxError/);
  assert.match(py, /truthiness/);
  assert.match(py, /elif/);
  const js = allText(conditions("javascript"));
  assert.match(js, /==, loose equality\. It is valid/);
  assert.doesNotMatch(js, /== is (invalid|wrong|an error)/i);
  assert.match(js, /falsy/);
  assert.match(js, /if \(score = 8\) is allowed/);
  const cs = allText(conditions("csharp"));
  assert.match(cs, /must be a bool/);
  assert.match(cs, /if \(score = 8\) is an error/);
  assert.doesNotMatch(cs, /truthy|falsy|truthiness|counts as (true|false)/i, "C# doesn't borrow truthiness");
});

// --- Stage 6D: loops and repetition --------------------------------------------

const loops = (id) => getLesson(id, "loops");
const loopFigure = (id, pattern) => loops(id).examples.find((e) => pattern.test(e.heading));

test("Stage 6D: one loops lesson per language, starting from repetition by hand", () => {
  for (const { id } of LANGUAGES) {
    const lesson = loops(id);
    assert.equal(lesson.title, "Loops", id);
    assert.equal(listLessons(id).filter((l) => /loop/i.test(l.title)).length, 1, `${id}: no duplicate lesson`);
    const intro = lesson.intro.map((p) => toPlainText(p)).join(" ");
    for (const word of [/repeat/, /iteration/, /condition|values of a sequence/, /body/]) assert.match(intro, word, `${id}: ${word}`);
    const [manual] = lesson.examples;
    assert.equal(manual.heading, "Repeating by hand", id);
    assert.equal(manual.code.split("\n").length, 3, id);
    assert.deepEqual(notesOf(id, manual).map((n) => n.label), ["Time 1", "Time 2", "Time 3"], id);
  }
});

test("Stage 6D: while loop parts — starting value, condition, update inside the body", () => {
  for (const { id } of LANGUAGES) {
    const example = loopFigure(id, /while loop/);
    const notes = notesOf(id, example);
    const get = (label) => notes.find((n) => n.label === label);
    assert.ok(get("Keyword").text === "while", id);
    const start = get("Starting value");
    const condition = get("Condition");
    const update = get("Update");
    const body = get("Body");
    assert.equal(condition.text, "count <= 3", id);
    assert.ok(start.end < example.code.indexOf("while"), `${id}: the starting value comes before the loop`);
    assert.ok(contains(body, update) && !contains(body, condition) && !contains(body, start), `${id}: only the update is inside the body`);
    assert.match(update.text, /^count = count \+ 1;?$/, id);
    if (id === "python") assert.ok(!/[{}]/.test(body.text) && body.text.split("\n").every((l, i) => i === 0 || l.startsWith("    ")), "Python body is the indented lines");
    else assert.ok(body.text.startsWith("{") && body.text.endsWith("}"), id);
  }
});

test("Stage 6D: the loop body versus the statement after the loop", () => {
  for (const { id } of LANGUAGES) {
    const example = loopFigure(id, /Inside the loop or after it/);
    const notes = notesOf(id, example);
    const after = notes.find((n) => n.label === "After the loop");
    const inside = notes.filter((n) => n.label === "In the body");
    assert.ok(inside.length >= 1, id);
    assert.ok(inside.every((n) => n.end < after.start), id);
    assert.ok(after.end === example.code.length && !example.code.slice(after.start).includes("\n"), `${id}: the following statement is the last line`);
    if (id === "python") assert.ok(!example.code.split("\n").at(-1).startsWith(" "), "Python: the statement after the loop is not indented");
    else assert.ok(example.code.lastIndexOf("}") < after.start, `${id}: it comes after the closing brace`);
  }
});

test("Stage 6D: counting for loops — a C-style header in C++, JavaScript and C#; iteration over range in Python", () => {
  for (const id of ["cpp", "javascript", "csharp"]) {
    const notes = notesOf(id, loopFigure(id, /counting for loop/));
    const labels = notes.map((n) => n.label);
    for (const label of ["Initialization", "Condition", "Update"]) assert.ok(labels.includes(label), `${id}: ${label}`);
    const [init, cond, update] = ["Initialization", "Condition", "Update"].map((l) => notes.find((n) => n.label === l));
    assert.ok(init.end < cond.start && cond.end < update.start, `${id}: header sections in order`);
  }
  assert.equal(notesOf("javascript", loopFigure("javascript", /counting for loop/)).find((n) => n.label === "Initialization").text, "let i = 1");
  assert.match(allText(loops("csharp")), /must be a bool/);
  const py = notesOf("python", loopFigure("python", /for loop over range/));
  assert.deepEqual(py.map((n) => n.label), ["Keyword", "Loop variable", "Keyword", "Values to go through", "Colon"]);
  assert.ok(!py.some((n) => /Initialization|Condition|Update/.test(n.label)), "Python's for is not described as a C-style header");
  const pyText = allText(loops("python"));
  assert.match(pyText, /stops before 4/);
  assert.match(pyText, /there is no update to write/);
  assert.doesNotMatch(allText(loops("javascript")), /for\.\.\.in|iterator/);
});

test("Stage 6D: the walkthrough is labelled as what the code would do, and stops at the boundary", () => {
  for (const { id } of LANGUAGES) {
    const walkthrough = loops(id).sections.find((s) => /^Teaching walkthrough/.test(s.heading));
    assert.ok(walkthrough, id);
    assertExecutionNote(id, toPlainText(walkthrough.body[0]));
    const steps = walkthrough.steps.map((s) => toPlainText(s));
    assert.equal(steps.length, 5, id);
    assert.match(steps[0], /starts at 1/, id);
    assert.ok(steps.slice(1, 4).every((s) => /is (true|True)/.test(s) && /would/.test(s)), `${id}: three iterations, described with "would"`);
    assert.match(steps[4], /4 <= 3 is false, so the loop stops/, id);
    assert.doesNotMatch(allText(loops(id)), /ISeeCode (ran|runs) (it|this)|the output (is|was)|click Run/i, id);
  }
});

test("Stage 6D: common mistakes — missing update, off by one, zero iterations, outside the body", () => {
  for (const { id } of LANGUAGES) {
    const text = allText(loops(id));
    assert.match(text, /infinite loop/, id);
    assert.match(text, /on purpose/, `${id}: not every infinite loop is a mistake`);
    assert.match(text, /Off by one/, id);
    assert.match(text, /zero times/, id);
    assert.match(text, /if checks its condition once/, `${id}: repeating versus choosing`);
    assert.match(text, id === "python" ? /were not indented/ : /moved after the }/, id);
  }
});

// --- Stage 6E: functions and methods -------------------------------------------

const functionsLesson = (id) => getLesson(id, "functions");
const fnFigure = (id, pattern) => functionsLesson(id).examples.find((e) => pattern.test(e.heading));

test("Stage 6E: titles, and definition versus call explained before the figures", () => {
  assert.equal(lessonTitle("functions", "csharp"), "Methods: parameters, arguments and return");
  for (const id of ["cpp", "python", "javascript"]) assert.equal(lessonTitle("functions", id), "Functions: parameters, arguments and return", id);
  for (const { id } of LANGUAGES) {
    const intro = functionsLesson(id).intro.map((p) => toPlainText(p)).join(" ");
    assert.match(intro, /doesn't run/, `${id}: defining doesn't run the body`);
    assert.match(intro, /only then does the body run/, `${id}: the call starts the work`);
    assert.deepEqual(functionsLesson(id).examples.map((e) => e.heading.replace(/function|method/, "X")), ["The " + (id === "csharp" ? "declaration" : "definition") + "'s first line", "The body and return", "Calling the X", "Showing is not returning", "Local names"], id);
  }
});

test("Stage 6E: header parts per language — typed parameters in C++ and C#, names only in Python and JavaScript", () => {
  for (const { id } of LANGUAGES) {
    const notes = notesOf(id, functionsLesson(id).examples[0]);
    const labels = notes.map((n) => n.label);
    const p1 = notes.find((n) => n.label === "Parameter 1");
    const p2 = notes.find((n) => n.label === "Parameter 2");
    assert.ok(p1.start < p2.start, id);
    if (id === "cpp" || id === "csharp") {
      assert.ok(labels.includes("Return type"), id);
      assert.deepEqual([p1.text, p2.text], ["int a", "int b"], id);
    } else {
      assert.ok(!labels.includes("Return type"), `${id}: no return type`);
      assert.deepEqual([p1.text, p2.text], ["a", "b"], id);
    }
    assert.ok(labels.includes(id === "csharp" ? "Method name" : "Function name"), id);
  }
  assert.ok(notesOf("csharp", functionsLesson("csharp").examples[0]).some((n) => n.text === "static" && /without creating an object/.test(toPlainText(n.theory))));
  const pyText = allText(functionsLesson("python"));
  assert.doesNotMatch(pyText, /return type|typed parameter/i, "Python doesn't borrow typed-declaration terms");
  const csText = allText(functionsLesson("csharp"));
  assert.doesNotMatch(csText, /\bfunction\b/i, "C# says method throughout");
});

test("Stage 6E: return inside the body; arguments in the call, matched by position in the table", () => {
  for (const { id } of LANGUAGES) {
    const body = notesOf(id, fnFigure(id, /^The body and return/));
    const block = body.find((n) => n.label === "Body");
    for (const label of ["return", "Returned value"]) assert.ok(contains(block, body.find((n) => n.label === label)), `${id}: ${label} inside the body`);
    const call = notesOf(id, fnFigure(id, /^Calling/));
    const callSpan = call.find((n) => n.label === "Call");
    const args = ["Argument 1", "Argument 2"].map((l) => call.find((n) => n.label === l));
    assert.deepEqual(args.map((a) => a.text), ["2", "3"], id);
    assert.ok(args.every((a) => contains(callSpan, a)), `${id}: arguments are inside the call`);
    assert.ok(!contains(callSpan, call.find((n) => n.label === "Uses the result")), `${id}: the variable receiving the result is outside the call`);
    // The mapping table pairs the header's parameters with the call's arguments, in order.
    const table = functionsLesson(id).sections.find((s) => s.table).table;
    const params = notesOf(id, functionsLesson(id).examples[0]).filter((n) => /^Parameter/.test(n.label)).map((n) => n.text);
    assert.deepEqual(table.rows.map((r) => toPlainText(r[1])), params, id);
    assert.deepEqual(table.rows.map((r) => toPlainText(r[2])), args.map((a) => a.text), id);
    assert.deepEqual(table.head.map((c) => toPlainText(c)), ["Order", "Parameter", "Argument"], id);
    assert.match(allText(functionsLesson(id)), /not (to )?the name x/, `${id}: parameters receive values, not the caller's names`);
  }
});

test("Stage 6E: return is not display; None, undefined and void", () => {
  const expectations = { cpp: /void, meaning “returns no value”/, python: /returns None, so shown would be None/, javascript: /gives back undefined, so shown would be undefined/, csharp: /That is not the same as returning null/ };
  for (const { id } of LANGUAGES) {
    const figure = fnFigure(id, /^Showing is not returning/);
    const notes = notesOf(id, figure);
    const display = notes.find((n) => n.label === "Displays");
    assert.ok(display && !/return/.test(display.text), id);
    assert.match(toPlainText(figure.caption), expectations[id], id);
    assert.match(allText(functionsLesson(id)), /ends that call of the (function|method)/, id);
    assert.match(allText(functionsLesson(id)), /(displaying|printing|logging|writing) a value doesn't return it/, id);
    assert.doesNotMatch(allText(functionsLesson(id)), /ISeeCode (ran|runs) (it|this)|the output (is|was)|click Run/i, id);
  }
});

test("Stage 6E: local names stay inside the function or method", () => {
  for (const { id } of LANGUAGES) {
    const notes = notesOf(id, fnFigure(id, /^Local names/));
    const scope = notes.find((n) => n.label === "Scope");
    const local = notes.find((n) => n.label === "Local variable");
    assert.ok(contains(scope, local), id);
    assert.match(toPlainText(fnFigure(id, /^Local names/).caption), /(error|Error)/, `${id}: using the local outside is an error`);
  }
  assert.match(allText(functionsLesson("python")), /not to a smaller block inside it/);
  assert.match(allText(functionsLesson("javascript")), /var follows different rules/);
});

test("Stage 6E: JavaScript doesn't claim argument-count errors", () => {
  const text = allText(functionsLesson("javascript"));
  assert.match(text, /doesn't check the number of arguments/);
  assert.doesNotMatch(text, /TypeError|argument.count error|too (many|few) arguments is an error/i);
});

test("Stage 6E: walkthrough of the call is labelled as an explanation", () => {
  for (const { id } of LANGUAGES) {
    const walk = functionsLesson(id).sections.find((s) => /^Teaching walkthrough/.test(s.heading));
    assertExecutionNote(id, toPlainText(walk.body[0]));
    assert.equal(walk.steps.length, 5, id);
    assert.match(toPlainText(walk.steps[3]), /ends this call/, id);
  }
});

test("Stage 6E: Loops wording is qualified (no absolute 'never ends'; after-loop runs if reached)", () => {
  for (const { id } of LANGUAGES) {
    const text = allText(getLesson(id, "loops"));
    assert.doesNotMatch(text, /never ends|never stop|loop would never end/, id);
    assert.match(text, /until something else ends it/, id);
    assert.match(text, /if the program gets that far/, id);
  }
});

test("Stage 7D.1: no lesson says ISeeCode can't run code where Run is available", () => {
  for (const { id } of LANGUAGES) {
    for (const { id: lessonId } of listLessons(id)) {
      const text = allText(getLesson(id, lessonId));
      assert.doesNotMatch(text, /ISeeCode (doesn't|does not|can't|cannot) run/, `${id}/${lessonId}`);
      if (!RUNNABLE.has(id)) assert.doesNotMatch(text, /Run in the editor/, `${id}/${lessonId}`);
    }
  }
});

// --- Stage 8D.1: keywords, identifiers, literals, operators and punctuation ----

const partsLesson = (id) => getLesson(id, "parts-of-code");
const PUNCT = { cpp: "Punctuation", python: "Delimiter", javascript: "Punctuation", csharp: "Punctuation" };
const NAME = { cpp: "Identifier", python: "Name", javascript: "Identifier", csharp: "Identifier" };

test("Stage 8D.1: objective, prerequisite and three figures in every language", () => {
  assert.equal(lessonTitle("parts-of-code", "python"), "Keywords, names, literals, operators and delimiters");
  for (const id of ["cpp", "javascript", "csharp"]) assert.equal(lessonTitle("parts-of-code", id), "Keywords, identifiers, literals, operators and punctuation", id);
  for (const { id } of LANGUAGES) {
    const lesson = partsLesson(id);
    const intro = lesson.intro.map((p) => toPlainText(p)).join(" ");
    assert.match(intro, /^Goal: point at any piece/, `${id}: states the objective first`);
    assert.match(intro, /Before you start/, `${id}: prerequisite`);
    assert.match(intro, /tokens/, id);
    assert.match(intro, /comments separate tokens; they are not tokens/, id);
    assert.deepEqual(lesson.examples.map((e) => e.heading), [id === "python" ? "Four kinds in one statement" : "Five kinds in one statement", "Kinds of literal", id === "cpp" || id === "csharp" ? "Keyword or library name?" : "Keyword or built-in name?"], id);
    assert.equal(lesson.examples[0].after[0].heading, "How the parts work together", id);
  }
  assert.match(partsLesson("python").intro.map((p) => toPlainText(p)).join(" "), /line break that ends a statement, and the indentation of a block, as tokens/);
  assert.match(partsLesson("cpp").intro.map((p) => toPlainText(p)).join(" "), /header names/);
});

test("Stage 8D.1: the first figure labels every token with its kind, in each language's own terms", () => {
  const expected = {
    cpp: [["int", "Keyword"], ["total", "Identifier"], ["=", "Punctuation"], ["price", "Identifier"], ["*", "Operator"], ["2", "Literal"], [";", "Punctuation"]],
    csharp: [["int", "Keyword"], ["total", "Identifier"], ["=", "Punctuation"], ["price", "Identifier"], ["*", "Operator"], ["2", "Literal"], [";", "Punctuation"]],
    javascript: [["const", "Keyword"], ["total", "Identifier"], ["=", "Punctuation"], ["price", "Identifier"], ["*", "Operator"], ["2", "Literal"], [";", "Punctuation"]],
    python: [["total", "Name"], ["=", "Delimiter"], ["price", "Name"], ["*", "Operator"], ["2", "Literal"]],
  };
  for (const [id, labels] of Object.entries(expected)) {
    const example = partsLesson(id).examples[0];
    const notes = notesOf(id, example);
    assert.deepEqual(notes.map((n) => [n.text, n.label]), labels, id);
    // One note per token, in source order, covering the whole statement.
    const analysis = analyzeSource({ languageId: id, source: example.code });
    assert.equal(notes.length, analysis.tokens.filter((t) => t.text.trim()).length, `${id}: every token is labelled`);
    assert.ok(notes.every((n, i) => i === 0 || n.start > notes[i - 1].start), `${id}: in reading order`);
    assert.ok(notes.every((n) => n.term && n.theory), `${id}: term and theory for each`);
    // LESSON-ASSIGNMENT correction: the grammatical label (punctuation or
    // delimiter) is kept apart from what happens when the statement runs.
    const eqTheory = toPlainText(notes.find((n) => n.text === "=").theory);
    assert.doesNotMatch(eqTheory, /computes nothing/, id);
    assert.match(eqTheory, /is evaluated/, `${id}: the right-hand expression is evaluated`);
    if (id === "python") assert.match(eqTheory, /assignment is a statement.*the statement itself produces no value/, id);
    else {
      assert.match(eqTheory, /introduces the initializer/, id);
      assert.match(eqTheory, /not the assignment operator/, id);
      assert.match(eqTheory, /is the assignment operator: an expression that stores 5 .*(its result is|its value is)/, `${id}: assignment expressions have a result`);
    }
  }
  assert.match(toPlainText(notesOf("python", partsLesson("python").examples[0]).find((n) => n.text === "=").theory), /lists = among the delimiters, not the operators/);
  for (const id of ["cpp", "javascript", "csharp"]) assert.match(allText(partsLesson(id)), /labels are grammatical.*A punctuation label doesn't mean nothing happens/, id);
  assert.match(allText(partsLesson("python")), /Ordinary assignment is a statement, so its = produces no value/);
  assert.match(toPlainText(partsLesson("python").examples[0].caption), /no keyword here/);
});

test("Stage 8D.1: literals and the keyword-or-library figure, per language", () => {
  const literal = { cpp: ["4.5", "'A'", "true"], python: ["4.5", '"Ana"', "True"], javascript: ["4.5", '"Ana"', "true"], csharp: ["4.5", '"Ana"', "true"] };
  const library = { cpp: ["std", "cout"], python: ["print"], javascript: ["console", "log"], csharp: ["Console", "WriteLine"] };
  for (const { id } of LANGUAGES) {
    const [, literals, names] = partsLesson(id).examples;
    const lit = notesOf(id, literals);
    assert.deepEqual(lit.filter((n) => /literal/i.test(n.label)).map((n) => n.text), literal[id], id);
    assert.match(lit.find((n) => /^(true|True)$/.test(n.text)).label, /^(Keyword and literal|Literal and (keyword|reserved word))$/, id);
    const nn = notesOf(id, names);
    assert.equal(nn.find((n) => n.text === "if").label, "Keyword", id);
    for (const name of library[id]) assert.equal(nn.find((n) => n.text === name).label, NAME[id], `${id}: ${name} is a name, not a keyword`);
    assert.ok(nn.some((n) => n.label === PUNCT[id]), id);
  }
  assert.equal(notesOf("cpp", partsLesson("cpp").examples[2]).find((n) => n.text === "::").label, "Operator");
  assert.equal(notesOf("csharp", partsLesson("csharp").examples[2]).find((n) => n.text === ".").label, "Operator");
  assert.equal(notesOf("javascript", partsLesson("javascript").examples[2]).find((n) => n.text === ".").label, "Punctuation");
  assert.match(allText(partsLesson("javascript")), /undefined is different: it is a built-in name, not a reserved word/);
  assert.match(allText(partsLesson("csharp")), /string is a keyword/);
  assert.match(allText(partsLesson("cpp")), /string are identifiers, not keywords/);
});

test("Stage 8D.1: the summary table lists the five kinds in order", () => {
  for (const { id } of LANGUAGES) {
    const table = partsLesson(id).sections.find((s) => s.table).table;
    assert.deepEqual(table.head.map((c) => toPlainText(c)), ["Kind", "What it does", id === "python" ? "Examples above" : "In the figure"], id);
    assert.deepEqual(table.rows.map((r) => toPlainText(r[0])), ["Keyword", NAME[id], "Literal", "Operator", PUNCT[id]], id);
  }
});

test("Stage 8D.1: common mistakes — keyword as name, quotes, capital letters, name rules", () => {
  for (const { id } of LANGUAGES) {
    const mistakes = partsLesson(id).sections.find((s) => s.heading === "Common mistakes").body.map((p) => toPlainText(p)).join(" ");
    assert.match(mistakes, /A keyword as a name: .*class.* is (a SyntaxError|an error|a compile error)/, id);
    assert.match(mistakes, /Quotes change the kind/, id);
    assert.match(mistakes, /case-sensitive/, id);
    assert.match(mistakes, /can't start with a digit/, id);
  }
  assert.match(allText(partsLesson("python")), /print = 5 is allowed.*TypeError/);
  assert.match(allText(partsLesson("javascript")), /Console\.log fails with ReferenceError/);
  assert.match(allText(partsLesson("csharp")), /CS0103/);
  assert.match(allText(partsLesson("csharp")), /adds no using directives/);
  assert.match(allText(partsLesson("cpp")), /without #include <iostream>/);
});

test("Stage 8D.1: Try it is a complete program; expected output is not a recorded run; Run availability per language", () => {
  for (const { id } of LANGUAGES) {
    const lesson = partsLesson(id);
    const tryIt = toPlainText(lesson.sections.find((s) => s.heading === "Try it").body[0]);
    assert.match(tryIt, /expected (output is|to print) Big and then 10/, id);
    assert.match(tryIt, /not a recorded run/, id);
    if (RUNNABLE.has(id)) assert.match(tryIt, /Run in the editor/, id);
    else assert.match(tryIt, /Running C\+\+ code is not available in ISeeCode yet/, id);
    assert.doesNotMatch(allText(lesson), /ISeeCode (ran|runs) (it|this)|the output (is|was)|click Run/i, id);
  }
  assert.match(partsLesson("cpp").tryCode, /^#include <iostream>\n\nint main\(\) \{/);
  assert.match(partsLesson("csharp").tryCode, /^using System;\n/);
  // JavaScript has no input here; nothing suggests otherwise.
  const js = allText(partsLesson("javascript"));
  assert.match(js, /no way to read input: the runner offers no prompt\(\) and no standard input/);
  assert.doesNotMatch(js, /Program input|input\(\)|document\./);
  for (const id of ["python", "csharp"]) assert.match(allText(partsLesson(id)), /reads no input, so Program input can stay empty/, id);
});

test("Stage 8D.1: explanation links into the lesson still resolve in every language", () => {
  for (const { id } of LANGUAGES) assert.ok(listLessons(id).some((l) => l.id === "parts-of-code"), id);
  const linked = { cpp: ['cout << "Hi" << endl;', "int age;\ncin >> age;"], python: ['print("Hi")'], javascript: ['console.log("Hi");'], csharp: ['Console.WriteLine("Hi");'] };
  for (const [id, sources] of Object.entries(linked)) {
    for (const source of sources) {
      const refs = analyzeSource({ languageId: id, source }).results.flatMap((r) => r.entry?.lessonRefs || []);
      assert.ok(refs.includes("parts-of-code"), `${id}: ${source}`);
    }
  }
});

// --- LESSON-ASSIGNMENT: assignment -----------------------------------------------

const assignLesson = (id) => getLesson(id, "assignment");

test("LESSON-ASSIGNMENT: goal, prerequisites and the progression create → assign later → use the old value", () => {
  assert.equal(lessonTitle("assignment", "python"), "Assignment: binding a name again");
  for (const id of ["cpp", "javascript", "csharp"]) assert.equal(lessonTitle("assignment", id), "Assignment: changing a variable", id);
  const codes = {
    cpp: ["int age = 45;", "int age = 45;\nage = 46;", "int count = 1;\ncount = count + 1;", "age = 46;\nbool same = age == 46;", "count += 2;"],
    python: ["age = 45", "age = 45\nage = 46", "count = 1\ncount = count + 1", "age = 46\nsame = age == 46", "count += 2"],
    javascript: ["let age = 45;", "let age = 45;\nage = 46;", "let count = 1;\ncount = count + 1;", "age = 46;\nconst same = age === 46;", "count += 2;"],
    csharp: ["int age = 45;", "int age = 45;\nage = 46;", "int count = 1;\ncount = count + 1;", "age = 46;\nbool same = age == 46;", "count += 2;"],
  };
  for (const { id } of LANGUAGES) {
    const lesson = assignLesson(id);
    const intro = lesson.intro.map((p) => toPlainText(p)).join(" ");
    assert.match(intro, /^Goal: read an assignment/, id);
    assert.match(intro, /Before you start/, id);
    assert.deepEqual(lesson.examples.map((e) => e.code), codes[id], id);
    assert.ok(lesson.sections.some((s) => s.heading === "How the parts work together"), id);
  }
});

test("LESSON-ASSIGNMENT: the target, the right-hand expression evaluated first, and the value read", () => {
  for (const { id } of LANGUAGES) {
    const [, later, update] = assignLesson(id).examples;
    const l = notesOf(id, later);
    const target = l.find((n) => n.label === "Target");
    assert.equal(target.text, "age", id);
    assert.ok(target.start > later.code.indexOf("\n"), `${id}: the target is on the later line`);
    assert.equal(l.find((n) => n.text === "=").label, "Assignment", id);
    const u = notesOf(id, update);
    const rhs = u.find((n) => n.label === "Right-hand expression");
    const read = u.find((n) => n.label === "Reads the value");
    const tgt = u.find((n) => n.label === "Target");
    assert.equal(rhs.text, "count + 1", id);
    assert.ok(contains(rhs, read) && !contains(rhs, tgt), `${id}: the value read is inside the right side; the target is not`);
    assert.match(rhs.term, /Evaluated first/, id);
    assert.ok(tgt.start < u.find((n) => n.text === "=").start && rhs.start > u.find((n) => n.text === "=").start, `${id}: target left of =, expression right`);
  }
});

test("LESSON-ASSIGNMENT: assignment, initializer and equality are labelled differently", () => {
  const eq = { cpp: "==", python: "==", javascript: "===", csharp: "==" };
  for (const { id } of LANGUAGES) {
    const [create, , , compare] = assignLesson(id).examples;
    const first = notesOf(id, create).find((n) => n.text === "=");
    assert.equal(first.label, id === "python" ? "Assignment" : "Introduces initializer", `${id}: Python binds; the others initialize`);
    const c = notesOf(id, compare);
    const [assign, second] = c.filter((n) => n.text === "=");
    assert.equal(assign.label, "Assignment", id);
    assert.equal(second.label, id === "python" ? "Assignment" : "Introduces initializer", id);
    const cmp = c.find((n) => n.text === eq[id]);
    assert.match(cmp.label, /^(Equal to|Strictly equal)$/, id);
    assert.ok(contains(c.find((n) => n.label === "Comparison"), cmp), id);
  }
  const csFirst = toPlainText(notesOf("cpp", assignLesson("cpp").examples[0]).find((n) => n.text === "=").theory);
  assert.match(csFirst, /not the assignment operator/);
});

test("LESSON-ASSIGNMENT: assignment as an expression with a result, except Python's statement", () => {
  for (const id of ["cpp", "javascript", "csharp"]) assert.match(allText(assignLesson(id)), /An assignment is itself an expression.*a = b = 0;/, id);
  assert.match(allText(assignLesson("cpp")), /its result is the target variable/);
  assert.match(allText(assignLesson("javascript")), /its value is the value assigned/);
  assert.match(allText(assignLesson("csharp")), /its result is the value assigned.*if \(score = 8\) is still a compile error/);
  const py = allText(assignLesson("python"));
  assert.match(py, /Assignment is a statement, not an expression, so it has no value: if age = 46: is a SyntaxError/);
  assert.match(py, /binds|rebinds/);
  assert.doesNotMatch(py, /declaration with initialization|introduces the initializer/i, "Python is taught as binding");
});

test("LESSON-ASSIGNMENT: compound assignment is not claimed identical for every type", () => {
  for (const id of ["cpp", "javascript", "csharp"]) {
    const caption = toPlainText(assignLesson(id).examples[4].caption);
    assert.match(caption, /For a number variable like count, count \+= 2; does the same as count = count \+ 2;, except that count itself is evaluated only once/, id);
  }
  const py = toPlainText(assignLesson("python").examples[4].caption);
  assert.match(py, /With a number such as count/);
  assert.match(py, /“similar, but not exactly equal”: the target is evaluated only once, and for some objects, such as lists, the change is made in place/);
  for (const { id } of LANGUAGES) assert.doesNotMatch(allText(assignLesson(id)), /always (the same as|identical to) count = count/i, id);
});

test("LESSON-ASSIGNMENT: language rules — scope and types, binding and function locals, let and const, definite assignment", () => {
  const cpp = allText(assignLesson("cpp"));
  assert.match(cpp, /age = "old"; is a compile error/);
  assert.match(cpp, /age = 46\.7; compiles, but age is an int, so it keeps only 46/);
  assert.match(cpp, /scope/);
  const py = allText(assignLesson("python"));
  assert.match(py, /doesn't need a declaration first/);
  assert.match(py, /local to the whole function.*UnboundLocalError/);
  const js = allText(assignLesson("javascript"));
  assert.match(js, /A const binding can't: .*TypeError/);
  assert.match(js, /const fixes the binding, not the value/);
  assert.match(js, /== is also a valid comparison, loose equality/);
  assert.doesNotMatch(js, /== is (invalid|wrong|an error)/);
  const cs = allText(assignLesson("csharp"));
  assert.match(cs, /CS0029.*CS0266/);
  assert.match(cs, /can't be read until it has been assigned.*CS0165/);
  assert.match(cs, /After age = 45; it can be read/);
});

test("LESSON-ASSIGNMENT: walkthrough and Try it are expected behaviour, not recorded runs", () => {
  for (const { id } of LANGUAGES) {
    const lesson = assignLesson(id);
    const walk = lesson.sections.find((s) => /^Teaching walkthrough/.test(s.heading));
    assertExecutionNote(id, toPlainText(walk.body[0]));
    const steps = walk.steps.map((s) => toPlainText(s));
    assert.equal(steps.length, 5, id);
    assert.match(steps[3], /the right side, 1 \+ 1, gives 2; then/, id);
    assert.match(steps[4], /4/, id);
    const tryIt = toPlainText(lesson.sections.find((s) => s.heading === "Try it").body[0]);
    assert.match(tryIt, /expected (output is|to print) 46, then 4, then age is 46/, id);
    assert.match(tryIt, /not a recorded run/, id);
    assert.match(tryIt, /reads no input/, id);
    if (!RUNNABLE.has(id)) assert.match(tryIt, /Running C\+\+ code is not available in ISeeCode yet/);
    const mistakes = lesson.sections.find((s) => s.heading === "Common mistakes").body.map((p) => toPlainText(p)).join(" ");
    assert.match(mistakes, /= instead of ===?/, id);
    assert.match(mistakes, /The wrong way round: 46 = age/, id);
  }
  assert.match(assignLesson("cpp").tryCode, /^#include <iostream>\n\nint main\(\) \{/);
  assert.match(assignLesson("csharp").tryCode, /^using System;\n/);
});

test("LESSON-ASSIGNMENT: explanation links into the lesson resolve", () => {
  const linked = { python: "age = 45\nage = 46", csharp: "int age = 45;\nage = 46;" };
  for (const [id, source] of Object.entries(linked)) {
    const refs = analyzeSource({ languageId: id, source }).results.flatMap((r) => r.entry?.lessonRefs || []);
    assert.ok(refs.includes("assignment"), id);
  }
});

// --- LESSON-PROGRAM-LAYOUT: how a program is laid out ------------------------------

const layoutLesson = (id) => getLesson(id, "program-structure");
const ENTRY = { cpp: "Entry point", python: "Top-level statements", javascript: "Top-level statements", csharp: "Entry point" };

test("LESSON-PROGRAM-LAYOUT: goal, prerequisites, an overview first, then focused figures", () => {
  const headings = {
    cpp: ["The whole program", "Names from the library", "Defining a function doesn't run it", "Inside main: statements in order and a call"],
    python: ["The whole program", "Importing a module", "def runs; the body waits", "Top-level statements in order, and a call"],
    javascript: ["The whole program", "Declaring a function doesn't run it", "Top-level statements in order, and a call"],
    csharp: ["The whole program", "using, class and static", "Defining a method doesn't run it", "Inside Main: statements in order and a call", "The same program with top-level statements"],
  };
  for (const { id } of LANGUAGES) {
    const lesson = layoutLesson(id);
    assert.equal(lesson.title, "How a program is laid out", id);
    const intro = lesson.intro.map((p) => toPlainText(p)).join(" ");
    assert.match(intro, /^Goal: look at a small complete/, id);
    assert.match(intro, /Before you start/, id);
    assert.deepEqual(lesson.examples.map((e) => e.heading), headings[id], id);
    // The overview is the complete Try it program, marked only in whole sections.
    const overview = lesson.examples[0];
    assert.equal(overview.code, lesson.tryCode, `${id}: the overview is the Try it program`);
    const notes = notesOf(id, overview);
    assert.ok(notes.filter((n) => n.span === "lines").length >= 2, id);
    assert.ok(notes.some((n) => n.label === ENTRY[id]), `${id}: shows where running starts`);
    assert.ok(notes.some((n) => /^(Function definition|Function declaration|Method)$/.test(n.label)), id);
    // No figure is crowded: every figure has at most six notes.
    for (const example of lesson.examples) assert.ok(example.annotate.length <= 6, `${id}: ${example.heading}`);
  }
});

test("LESSON-PROGRAM-LAYOUT: sections don't cover unrelated code; the call sits inside its statement", () => {
  for (const { id } of LANGUAGES) {
    const lesson = layoutLesson(id);
    const order = lesson.examples.find((e) => /in order/.test(e.heading));
    const notes = notesOf(id, order);
    const runs = notes.filter((n) => /^Runs \d/.test(n.label));
    assert.ok(runs.length >= 3, id);
    assert.ok(runs.every((n, i) => i === 0 || n.start > runs[i - 1].end), `${id}: statements in order, not overlapping`);
    const call = notes.find((n) => n.label === "Call");
    const second = notes.find((n) => n.label === "Runs 2nd");
    assert.ok(contains(second, call), `${id}: the call is inside the second statement`);
    assert.ok(runs.filter((n) => n !== second).every((n) => !contains(n, call)), id);
    // The definition figure's body is only the body.
    const def = lesson.examples.find((e) => /doesn't run it|the body waits/.test(e.heading));
    const body = notesOf(id, def).find((n) => n.label === "Body");
    assert.match(body.term, /only when (add|Add) is called/, id);
    assert.doesNotMatch(body.text, /def |function |static |int add/, `${id}: the body range excludes the header`);
  }
  // The overview's sections are separate (C#: methods inside the class).
  const cs = notesOf("csharp", layoutLesson("csharp").examples[0]);
  const cls = cs.find((n) => n.label === "Class");
  assert.ok(contains(cls, cs.find((n) => n.label === "Method")) && contains(cls, cs.find((n) => n.label === "Entry point")));
  assert.ok(!contains(cls, cs.find((n) => n.label === "Namespace")));
});

test("LESSON-PROGRAM-LAYOUT: definition versus invocation, and the walkthrough's four kinds of step", () => {
  for (const { id } of LANGUAGES) {
    const lesson = layoutLesson(id);
    const walk = lesson.sections.find((s) => /^Teaching walkthrough/.test(s.heading));
    assertExecutionNote(id, toPlainText(walk.body[0]));
    assert.match(toPlainText(walk.body[0]), /kept to what the example needs/, id);
    const steps = walk.steps.map((s) => toPlainText(s));
    const at = (pattern) => steps.findIndex((s) => pattern.test(s));
    const arrangement = at(/^Source arrangement/), definition = at(/^Definition/), call = at(/^Call/), back = at(/^Return to the caller/);
    assert.ok(arrangement === 0 && definition > arrangement && call > definition && back === call + 1, `${id}: ${steps.join(" | ")}`);
    assert.match(steps[definition], /body doesn't run|Neither body runs/, id);
    assert.match(steps[call], /gives back 5/, id);
    assert.match(allText(lesson), /(nothing here runs|Writing it runs none of the body|doesn't run the function's body)/, `${id}: defining doesn't run the body`);
  }
  assert.match(allText(layoutLesson("python")), /“is an executable statement”.*“does not execute the function body/);
  assert.match(allText(layoutLesson("cpp")), /C\+\+ initializes certain global objects; this example has none of its own/);
});

test("LESSON-PROGRAM-LAYOUT: language rules stay distinct", () => {
  const cpp = allText(layoutLesson("cpp"));
  assert.match(cpp, /#include is a preprocessor directive/);
  assert.match(cpp, /:: picks a name out of a namespace/);
  assert.match(cpp, /C\+\+ doesn't look ahead for later functions/);
  assert.match(cpp, /int add\(int a, int b\);/);
  assert.match(layoutLesson("cpp").tryCode, /int add\(int a, int b\) \{[\s\S]*\nint main\(\) \{/, "add is defined before main");
  assert.doesNotMatch(layoutLesson("cpp").tryCode, /using namespace std/, "explicit std:: names");
  const py = allText(layoutLesson("python"));
  assert.match(py, /There is no required main function/);
  assert.match(py, /NameError, because the name add isn't bound yet/);
  assert.match(py, /It is optional: a script like this one doesn't need it/);
  assert.doesNotMatch(layoutLesson("python").tryCode, /__name__/);
  const js = allText(layoutLesson("javascript"));
  assert.match(js, /ordinary synchronous script/);
  assert.match(js, /hoisted/);
  assert.match(js, /A web page \(document\), Node\.js features \(require, process\) and modules \(import, export\) aren't available there/);
  assert.doesNotMatch(layoutLesson("javascript").tryCode, /document|require|import|process/);
  const cs = allText(layoutLesson("csharp"));
  assert.match(layoutLesson("csharp").tryCode, /^using System;\n\nclass Program\n\{\n    static int Add[\s\S]*static void Main\(\)/);
  assert.match(cs, /Main must be static so the runtime can call it/);
  assert.match(cs, /Not every C# program writes Main out/);
  assert.match(cs, /Run in ISeeCode adds no using directives/);
  assert.match(cs, /CS5001.*CS0120.*CS0103/);
});

test("LESSON-PROGRAM-LAYOUT: Try it needs no input; how to run it per language", () => {
  const expected = { cpp: /expected to print Start and then 5/, python: /expected output is Start, then 5, then 3\.0/, javascript: /expected output is Start and then 5/, csharp: /expected output is Start and then 5/ };
  for (const { id } of LANGUAGES) {
    const tryIt = toPlainText(layoutLesson(id).sections.find((s) => s.heading === "Try it").body[0]);
    assert.match(tryIt, expected[id], id);
    assert.match(tryIt, /reads no input/, id);
    assert.match(tryIt, /not a recorded run/, id);
    if (RUNNABLE.has(id)) assert.match(tryIt, /use Run in the editor to execute it/, id);
    else assert.match(tryIt, /study it with Explain.*Running C\+\+ code is not available in ISeeCode yet/, id);
  }
});

test("LESSON-PROGRAM-LAYOUT: explanations of includes, imports, using, classes and definitions link to the lesson", () => {
  const linked = {
    cpp: ["#include <iostream>", "int add(int a, int b) {\n    return a + b;\n}"],
    python: ["import math", "def add(a, b):\n    return a + b"],
    javascript: ["function add(a, b) {\n  return a + b;\n}"],
    csharp: ["using System;", "class Program\n{\n}"],
  };
  for (const [id, sources] of Object.entries(linked)) {
    for (const source of sources) {
      const refs = analyzeSource({ languageId: id, source }).results.flatMap((r) => r.entry?.lessonRefs || []);
      assert.ok(refs.includes("program-structure"), `${id}: ${source}`);
    }
  }
});

// Refinement checkpoint: arithmetic operators are labelled "Operator" and
// explained by what they do in that language; other symbols keep their
// accurate names.
test("arithmetic operators are labelled Operator with a language-accurate explanation; other symbols are not", async () => {
  const { analyzeSource } = await import("../../ui/js/analysis/analyze.js");
  const { arithmeticOperator } = await import("../../ui/js/content/lessons/resolve.js");
  const describe = (languageId, source, text, nth = 0) => {
    const analysis = analyzeSource({ languageId, source });
    const token = analysis.tokens.filter((t) => t.text === text)[nth];
    return arithmeticOperator(analysis, token.index);
  };
  assert.match(describe("cpp", "int a = 7 / 2;", "/").term, /whole number \(7 \/ 2 is 3\)/);
  assert.match(describe("csharp", "int a = 7 / 2;", "/").term, /whole number/);
  assert.match(describe("python", "a = 7 / 2", "/").term, /always a float/);
  assert.match(describe("javascript", "let a = 7 / 2;", "/").term, /3\.5/);
  assert.match(describe("javascript", "let s = t + u;", "+").term, /joins them as text/);
  assert.match(describe("python", "a = b // 2", "//").term, /rounds down/);
  assert.equal(describe("cpp", "int a = 7 % 2;", "%").label, "Operator");
  // Unary minus is told apart from subtraction.
  assert.match(describe("cpp", "int a = b - -c;", "-", 0).term, /^Subtracts/);
  assert.match(describe("cpp", "int a = b - -c;", "-", 1).term, /^Reverses the sign/);
  // Not arithmetic: the initializer's =, assignment, ;, ::, << and comparison.
  assert.equal(describe("cpp", "int a = 1;", "="), null);
  assert.equal(describe("python", "a = 1", "="), null);
  assert.equal(describe("cpp", "int a = 1;", ";"), null);
  assert.equal(describe("cpp", "std::cout << a;", "::"), null);
  assert.equal(describe("cpp", "std::cout << a;", "<<"), null);
  assert.equal(describe("javascript", "let ok = a < b;", "<"), null);
});
