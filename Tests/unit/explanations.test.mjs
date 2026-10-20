// Stage 4: explanation accuracy on representative programs in each language.
import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSource, effectiveState, findFocus } from "../../ui/js/analysis/analyze.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";
import { Cursor } from "../../ui/js/catalogues/shared/match.js";
import { tokenize, isTrivia } from "../../ui/js/analysis/tokenize.js";
import { getLanguage } from "../../ui/js/catalogues/index.js";

const explain = (languageId, source) => analyzeSource({ languageId, source });
const plain = (segments) => toPlainText(segments || []);
const at = (analysis, text) => analysis.results.find((r) => analysis.source.slice(r.item.start, r.item.end) === text);
const parts = (result) => result.parts.map((p) => [p.text, p.label]);

function cursorOver(source, languageId = "csharp") {
  const { tokens } = tokenize(source, getLanguage(languageId).lexicon);
  return new Cursor(tokens.filter((t) => !isTrivia(t)));
}

test("Cursor.until stops at a top-level opening brace and is not ended by a nested closer", () => {
  assert.deepEqual(cursorOver("Program : Base { x }").until(["{", ":"]).map((t) => t.text), ["Program"]);
  assert.deepEqual(cursorOver("greet(f(a), b) ) tail").until([")"]).map((t) => t.text), ["greet", "(", "f", "(", "a", ")", ",", "b", ")"]);
  assert.deepEqual(cursorOver('"{" x {').until(["{"]).map((t) => t.text), ['"{"', "x"]);
});

const CPP = `#include <iostream>
using namespace std;

// Doubles a number
int twice(int n) {
    return n * 2;
}

int main() {
    int age = 45;
    age = 46;
    int total =
        twice(age);
    if (age > 18) {
        cout << "Adult" << endl;
    }
    return 0;
}`;

test("C++: declaration, later assignment, multi-line statement, closers and output", () => {
  const a = explain("cpp", CPP);
  const decl = at(a, "int age = 45;");
  assert.equal(plain(decl.quick), "Creates a whole-number variable called age, starting at 45.");
  assert.deepEqual(parts(decl), [["int", "Type"], ["age", "Identifier"], ["=", "Introduces initializer"], ["45", "Literal"], [";", "Terminator"]]);
  const assign = at(a, "age = 46;");
  assert.equal(plain(assign.quick), "Changes age to 46.");
  assert.match(plain(assign.details[0]), /declared on line 10/);
  const multi = at(a, "int total =\n        twice(age);");
  assert.deepEqual([multi.item.startLine, multi.item.endLine], [12, 13]);
  assert.equal(plain(multi.quick), "Creates a whole-number variable called total, starting with the result of twice(age).");
  const closers = a.results.filter((r) => r.entryId === "cpp.block-close").map((r) => plain(r.quick));
  assert.deepEqual(closers, [
    "Closes the body of the function twice that starts on line 5.",
    "Closes the body of the if statement that starts on line 14.",
    "Closes the body of the main function that starts on line 9.",
  ]);
  const out = at(a, 'cout << "Adult" << endl;');
  assert.ok(out.details.some((d) => /has not run the program/.test(plain(d))), "output is not claimed as observed");
  // Lines are not statements: 18 lines, one blank, 15 constructs.
  assert.equal(a.lineStarts.length, 18);
  assert.equal(a.results.length, 15);
});

test("C++: the caret on either line of a multi-line statement focuses the whole statement", () => {
  const a = explain("cpp", CPP);
  const start = CPP.indexOf("int total");
  const second = CPP.indexOf("twice(age);") + 3;
  assert.equal(findFocus(a, start), findFocus(a, second));
  assert.equal(a.results[findFocus(a, second)].item.startLine, 12);
});

test("Python: first assignment creates, later assignment rebinds; nested calls in print are explained", () => {
  const src = 'def greet(name):\n    message = "Hi " + name\n    return message\n\ncount = 0\ncount = count + 1\nprint(greet("Ada"))';
  const a = explain("python", src);
  assert.equal(plain(at(a, "count = 0").quick), "Creates a variable called count and gives it 0.");
  assert.equal(plain(at(a, "count = count + 1").quick), "Changes count so it now refers to the result of count + 1.");
  assert.deepEqual(parts(at(a, "def greet(name):")).find(([t]) => t === "name"), ["name", "Parameter"]);
  const printed = at(a, 'print(greet("Ada"))');
  assert.equal(printed.state, "recognized");
  assert.equal(plain(printed.quick), 'Prints the result of greet("Ada"), then starts a new line.');
  // print is a built-in function, not a keyword.
  assert.deepEqual(parts(printed)[0], ["print", "Built-in function"]);
});

test("JavaScript: let/const are declaration keywords; reassignment refers to the declaration", () => {
  const src = "let score = 1;\nscore = 2;\nconst total = add(score,\n  3);";
  const a = explain("javascript", src);
  assert.deepEqual(parts(at(a, "let score = 1;"))[0], ["let", "Declaration"]);
  assert.match(plain(at(a, "score = 2;").details[0]), /declared on line 1/);
  const total = at(a, "const total = add(score,\n  3);");
  assert.deepEqual([total.item.startLine, total.item.endLine], [3, 4]);
  assert.equal(plain(total.quick), "Creates a constant called total, starting with the result of add(score, 3).");
});

test("C#: class name and body brace are separate parts; Main's detail matches its parameters", () => {
  const a = explain("csharp", "class Program {\n    static void Main() {\n        Console.WriteLine(Twice(4));\n    }\n}");
  const cls = at(a, "class Program {");
  assert.deepEqual(parts(cls), [["class", "Keyword"], ["Program", "Type name"], ["{", "Body starts"]]);
  const main = at(a, "static void Main() {");
  assert.match(plain(main.details[0]), /takes no parameters/);
  assert.doesNotMatch(plain(main.details[0]), /string\[\] args/);
  const withArgs = explain("csharp", "static void Main(string[] args) {\n}").results[0];
  assert.match(plain(withArgs.details[0]), /Its parameter args receives the command-line arguments/);
  const write = at(a, "Console.WriteLine(Twice(4));");
  assert.equal(write.state, "recognized");
  assert.equal(plain(write.quick), "Writes the result of Twice(4), then moves to a new line.");
});

test("states: incomplete while being written, a check-this note once left, unsupported is not an error", () => {
  const a = explain("cpp", "int age =\nint b = 2;\nint c = 3;");
  assert.equal(effectiveState(a, 0, 0), "incomplete");
  assert.equal(effectiveState(a, 0, 1), "malformed");
  const u = explain("cpp", "template <typename T> T id(T x);");
  assert.equal(u.results[0].state, "unsupported");
  assert.match(plain(u.results[0].quick), /doesn't mean the code is wrong/);
});

test("an unfinished = followed by a new declaration is not presented as its value", () => {
  for (const [lang, src, name] of [["cpp", "int age =\nint b = 2;", "age"], ["javascript", "let a =\nlet b = 2;", "a"], ["csharp", "int age =\nint b = 2;", "age"]]) {
    const [first] = explain(lang, src).results;
    assert.equal(first.state, "incomplete", lang);
    assert.equal(plain(first.quick), `The declaration of ${name} is still waiting for its starting value after =: line 2 starts a new declaration.`);
    assert.ok(first.parts.every((p) => p.start < src.indexOf("\n")), `${lang}: no parts from line 2`);
  }
  // A value that genuinely continues on the next line is still explained.
  assert.equal(plain(explain("cpp", "int age =\n    2 + 3;").results[0].quick), "Creates a whole-number variable called age, starting with the result of 2 + 3.");
});

test("no explanation in the representative programs claims output or values from running", () => {
  const programs = [
    ["cpp", CPP],
    ["python", 'name = "Ada"\nprint(name)\nprint("Hi", name)'],
    ["javascript", 'let a = 2;\nconsole.log(a * 3);\nconsole.log("x");'],
    ["csharp", 'int a = 2;\nConsole.WriteLine(a * 3);\nConsole.Write("x");'],
  ];
  for (const [lang, src] of programs) {
    for (const r of explain(lang, src).results) {
      const text = [r.quick, r.whole, ...(r.details || [])].map(plain).join(" ");
      assert.doesNotMatch(text, /\b(outputs?|prints?|shows?|displays?) (the number )?\d+\b|\bwill print\b|\bthe output is\b/i, `${lang}: ${text}`);
    }
  }
});
