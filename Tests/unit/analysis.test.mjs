import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSource, findFocus, effectiveState } from "../../ui/js/analysis/analyze.js";
import { tokenize } from "../../ui/js/analysis/tokenize.js";
import { suggestLanguage } from "../../ui/js/analysis/detect.js";
import { getLanguage, LANGUAGES, runAvailability, languageForFileName } from "../../ui/js/catalogues/index.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";

const quick = (analysis, index = 0) => toPlainText(analysis.results[index].quick);
const types = (source, id) =>
  tokenize(source, getLanguage(id).lexicon).tokens.filter((t) => t.type !== "whitespace" && t.type !== "newline").map((t) => `${t.type}:${t.text}`);

// --- Lexical context is language-owned ------------------------------------

test("C++ string is a library type name (identifier); C# string is a keyword", () => {
  assert.deepEqual(types("string s;", "cpp").slice(0, 1), ["identifier:string"]);
  assert.deepEqual(types("string s;", "csharp").slice(0, 1), ["keyword:string"]);
});

test("Python print is an identifier, not a keyword", () => {
  assert.deepEqual(types("print(1)", "python")[0], "identifier:print");
});

test("Python # inside a string is not a comment", () => {
  assert.deepEqual(types('s = "#1"', "python"), ["identifier:s", "operator:=", 'string:"#1"']);
});

test("C++ preprocessor directive and header name", () => {
  assert.deepEqual(types("#include <iostream>", "cpp"), ["preprocessor:#include", "header:<iostream>"]);
});

test("JavaScript template literal spans lines; C# verbatim string keeps backslashes", () => {
  assert.deepEqual(types("`a\nb`", "javascript"), ["string:`a\nb`"]);
  assert.deepEqual(types('@"C:\\dir"', "csharp"), ['string:@"C:\\dir"']);
});

test("Python triple-quoted string and f-string prefix", () => {
  assert.deepEqual(types('x = f"{a}"', "python"), ["identifier:x", "operator:=", 'string:f"{a}"']);
  assert.deepEqual(types('"""a\nb"""', "python"), ['string:"""a\nb"""']);
});

test("C++ stream << versus arithmetic << are explained differently", () => {
  const stream = analyzeSource({ languageId: "cpp", source: 'cout << "Hi";' });
  const shift = analyzeSource({ languageId: "cpp", source: "int x = 1 << 3;" });
  const label = (a) => a.results[0].parts.find((p) => p.text === "<<").label;
  assert.equal(label(stream), "Insertion");
  assert.equal(label(shift), "Shift left");
});

// --- Statements are not lines -----------------------------------------------

test("two statements on one line are two constructs", () => {
  const a = analyzeSource({ languageId: "cpp", source: "int a = 1; int b = 2;" });
  assert.equal(a.results.length, 2);
  assert.equal(a.results[0].item.startLine, a.results[1].item.startLine);
});

test("one statement across lines is one construct with a multi-line range", () => {
  const a = analyzeSource({ languageId: "cpp", source: "int total =\n    1 +\n    2;" });
  assert.equal(a.results.length, 1);
  assert.equal(a.results[0].item.startLine, 1);
  assert.equal(a.results[0].item.endLine, 3);
  assert.equal(a.results[0].entryId, "cpp.variable-declaration");
});

test("Python bracketed continuation is one logical line", () => {
  const a = analyzeSource({ languageId: "python", source: "total = (1 +\n         2)\nprint(total)" });
  assert.equal(a.results.length, 2);
  assert.equal(a.results[0].item.endLine, 2);
});

test("semicolons inside a for header are separators, not terminators", () => {
  const a = analyzeSource({ languageId: "cpp", source: "for (int i = 0; i < 3; i++) {\n}" });
  const semis = a.results[0].parts.filter((p) => p.text === ";");
  assert.equal(semis.length, 2);
  assert.ok(semis.every((p) => p.label === "Separator"));
});

test("closing brace names the block it closes, including nested blocks", () => {
  const a = analyzeSource({ languageId: "cpp", source: "int main() {\n    while (true) {\n    }\n}" });
  assert.equal(quick(a, 2), "Closes the body of the while loop that starts on line 2.");
  assert.equal(quick(a, 3), "Closes the body of the main function that starts on line 1.");
});

test("an unmatched closing brace is reported as malformed", () => {
  const a = analyzeSource({ languageId: "javascript", source: "let a = 1;\n}" });
  assert.equal(a.results[1].state, "malformed");
  assert.equal(quick(a, 1), "This } has no matching { before it.");
});

test("Python unexpected indentation is reported", () => {
  const a = analyzeSource({ languageId: "python", source: "x = 1\n    y = 2" });
  assert.equal(a.results[1].state, "malformed");
});

// --- Declaration, initialization and assignment -----------------------------

test("C++ declaration and later assignment are distinguished", () => {
  const a = analyzeSource({ languageId: "cpp", source: "int age = 45;\nage = 46;" });
  assert.equal(a.results[0].entryId, "cpp.variable-declaration");
  assert.equal(a.results[1].entryId, "cpp.assignment");
  assert.equal(a.results[0].parts.find((p) => p.text === "=").label, "Introduces initializer");
  assert.equal(a.results[1].parts.find((p) => p.text === "=").label, "Assignment");
  assert.match(toPlainText(a.results[1].details[0]), /declared on line 1/);
});

test("TERM-01: int age = 45; has exactly five components at exact source ranges", () => {
  const source = "int age = 45;";
  const a = analyzeSource({ languageId: "cpp", source });
  const parts = a.results[0].parts;
  assert.deepEqual(parts.map((p) => [p.text, p.label, source.slice(p.start, p.end)]), [
    ["int", "Type", "int"],
    ["age", "Identifier", "age"],
    ["=", "Introduces initializer", "="],
    ["45", "Literal", "45"],
    [";", "Terminator", ";"],
  ]);
});

test("TERM-05: keywords, names and literals are not all labelled keywords", () => {
  for (const [id, source] of [["cpp", "int age = 45;"], ["javascript", "let age = 45;"], ["csharp", "int age = 45;"], ["python", "age = 45"]]) {
    const roles = analyzeSource({ languageId: id, source }).results[0].parts.map((p) => p.role);
    assert.ok(roles.includes("identifier"), id);
    assert.ok(roles.includes("literal"), id);
    assert.ok(roles.filter((r) => r === "keyword").length <= 1, id);
  }
});

test("JavaScript let is a declaration keyword, never a type", () => {
  const p = analyzeSource({ languageId: "javascript", source: "let age = 45;" }).results[0].parts[0];
  assert.equal(p.role, "keyword");
  assert.doesNotMatch(p.term, /type/i);
});

test("Python first assignment creates a name; a later one rebinds it", () => {
  const a = analyzeSource({ languageId: "python", source: "age = 45\nage = 46" });
  assert.equal(quick(a, 0), "Creates a variable called age and gives it 45.");
  assert.equal(quick(a, 1), "Changes age so it now refers to 46.");
});

test("parameter versus argument", () => {
  const a = analyzeSource({ languageId: "python", source: "def greet(name):\n    pass\ngreet(\"Sam\")" });
  assert.equal(a.results[0].parts.find((p) => p.text === "name").label, "Parameter");
  assert.match(toPlainText(a.results[2].details[0]), /defined on line 1/);
});

test("C++ parameter assignment refers to the parameter, not a same-named global", () => {
  const a = analyzeSource({ languageId: "cpp", source: "int a = 1;\nvoid f(int a) {\n    a = 2;\n}" });
  assert.match(a.results[2].parts[0].term, /parameter a \(declared on line 2\)/);
});

// --- Language isolation ------------------------------------------------------

const SNIPPETS = {
  cpp: '#include <iostream>\nint main() {\n    std::cout << "Hi";\n}',
  python: 'def greet(name):\n    print("Hi", name)\n\ngreet("Ana")',
  javascript: 'function greet(name) {\n  console.log("Hi " + name);\n}\ngreet("Ana");',
  csharp: 'using System;\nclass P {\n    static void Main() {\n        Console.WriteLine("Hi");\n    }\n}',
};

for (const selected of LANGUAGES) {
  for (const [sourceLanguage, source] of Object.entries(SNIPPETS)) {
    test(`isolation: ${sourceLanguage} code under ${selected.id} only uses ${selected.id} entries`, () => {
      const a = analyzeSource({ languageId: selected.id, source });
      for (const r of a.results) {
        if (r.entryId) assert.ok(r.entryId.startsWith(`${selected.id}.`), `${r.entryId} leaked into ${selected.id}`);
      }
      assert.equal(a.languageId, selected.id);
    });
  }
}

test("LANG-03: Python in C++ context is limited/unsupported, never a Python explanation", () => {
  const a = analyzeSource({ languageId: "cpp", source: "def greet(name):\n    print(name)" });
  assert.equal(a.results[0].state, "unsupported");
  assert.match(quick(a, 0), /doesn't look like C\+\+/);
  assert.ok(a.results.every((r) => !String(r.entryId).startsWith("python.")));
});

test("unsupported syntax is a coverage limit, not an error", () => {
  const a = analyzeSource({ languageId: "cpp", source: "template <typename T> T id(T x);" });
  assert.equal(a.results[0].state, "unsupported");
  assert.match(quick(a, 0), /doesn't mean the code is wrong/);
});

// --- Partial input -----------------------------------------------------------

test("partial input never throws in any language", () => {
  const fragments = ["", " ", "\n\n", "int", "int age =", "(", ")", "{", "}", "\"unterminated", "/* open", "if (", "for (", "def", "def f(", "x =", "console.", "Console.", "let", "#include", "#include <", "else", "elif", ":", "]", "}}}{{{", "\t\tx", "a ==", "return", "'", "`", "@\""];
  for (const language of LANGUAGES) {
    for (const source of fragments) {
      assert.doesNotThrow(() => analyzeSource({ languageId: language.id, source }), `${language.id}: ${JSON.stringify(source)}`);
    }
  }
});

test("incomplete while editing; malformed when left behind", () => {
  const a = analyzeSource({ languageId: "cpp", source: "int age = 45\nint b = 1;" });
  assert.equal(a.results[0].state, "incomplete");
  assert.equal(effectiveState(a, 0, 0), "incomplete");
  assert.equal(effectiveState(a, 0, 1), "malformed");
});

test("unrecognised unfinished text is 'still being written' only while focused", () => {
  const a = analyzeSource({ languageId: "cpp", source: "x.y.z\nint b = 1;" });
  assert.equal(a.results[0].state, "unsupported");
  assert.equal(effectiveState(a, 0, 0), "incomplete");
  assert.equal(effectiveState(a, 0, 1), "unsupported");
});

test("empty source has no constructs", () => {
  const a = analyzeSource({ languageId: "python", source: "   \n" });
  assert.equal(a.isEmpty, true);
  assert.equal(a.results.length, 0);
});

// --- Caret focus ---------------------------------------------------------------

test("focus follows the caret, including earlier lines and blank lines", () => {
  const source = "int a = 1;\n\nint b = 2;";
  const a = analyzeSource({ languageId: "cpp", source });
  assert.equal(findFocus(a, 0), 0);
  assert.equal(findFocus(a, source.length), 1);
  assert.equal(findFocus(a, source.indexOf("\n\n") + 1), -1);
});

test("focus picks the right construct when two share a line", () => {
  const source = "} else {";
  const a = analyzeSource({ languageId: "cpp", source: `if (x) {\n${source}\n}` });
  const lineStart = "if (x) {\n".length;
  assert.equal(a.results[findFocus(a, lineStart)].entryId, "cpp.block-close");
  assert.equal(a.results[findFocus(a, lineStart + 4)].entryId, "cpp.else");
});

// --- Detection is advisory ------------------------------------------------------

test("detection suggests a switch only with clear evidence", () => {
  assert.equal(suggestLanguage(SNIPPETS.python, "cpp"), "python");
  assert.equal(suggestLanguage(SNIPPETS.cpp, "python"), "cpp");
  assert.equal(suggestLanguage(SNIPPETS.javascript, "cpp"), "javascript");
  assert.equal(suggestLanguage(SNIPPETS.csharp, "javascript"), "csharp");
  assert.equal(suggestLanguage(SNIPPETS.cpp, "cpp"), null);
  assert.equal(suggestLanguage("x = 1", "cpp"), null);
  assert.equal(suggestLanguage("", "cpp"), null);
});

// --- Capabilities --------------------------------------------------------------

test("Run is reported unavailable for every language without a verified runtime", () => {
  for (const language of LANGUAGES.filter((l) => !["javascript", "python", "csharp"].includes(l.id))) {
    const run = runAvailability(language.id);
    assert.equal(run.available, false);
    assert.match(run.message, new RegExp(language.label.replace("+", "\\+")));
  }
  assert.equal(runAvailability("javascript").available, true);
  assert.equal(runAvailability("python").available, true);
  assert.equal(runAvailability("csharp").available, true);
});

test("file extensions map to languages", () => {
  assert.equal(languageForFileName("main.cpp").id, "cpp");
  assert.equal(languageForFileName("App.CS").id, "csharp");
  assert.equal(languageForFileName("script.py").id, "python");
  assert.equal(languageForFileName("notes.txt"), null);
});
