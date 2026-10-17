// Stage 5C: JavaScript names, scopes, calls, parameters and arguments, and
// the introductory foundation. Rules follow MDN (let, var, const, functions,
// default parameters, logical OR); see docs/product/JAVASCRIPT-COVERAGE.md.
import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";

const js = (source) => analyzeSource({ languageId: "javascript", source });
const plain = (segments) => toPlainText(segments || []);
const at = (analysis, text, n = 0) => {
  const r = analysis.results.filter((x) => analysis.source.slice(x.item.start, x.item.end) === text)[n];
  assert.ok(r, `construct ${JSON.stringify(text)}`);
  return r;
};
function labels(analysis, result) {
  return result.parts.map((p) => {
    for (const i of p.tokens) assert.equal(analysis.source.slice(analysis.tokens[i].start, analysis.tokens[i].end), analysis.tokens[i].text);
    assert.ok(p.start >= result.item.start && p.end <= result.item.end, `${p.text} inside its construct`);
    return [p.text, p.label];
  });
}
const termOf = (result, text, n = 0) => result.parts.filter((p) => p.text === text)[n].term;

const PROGRAM = `function greet(person, greeting = "Hi") {
  const message = greeting + ", " + person;
  return message;
}

function nothing(x) {
  let total = x * 2;
}

console.log(greet("Ada"));
greet();
greet("A", "B", "C");
const result = greet("Bo",
  "Hello");`;

test("let, const and var are declaration keywords, not types", () => {
  const a = js("let age = 45;\nconst MAX = 10;\nvar old = 1;");
  for (const r of a.results) {
    assert.equal(r.parts[0].label, "Declaration");
    assert.ok(r.details.some((d) => /declaration keyword, not a type/.test(plain(d))));
  }
  assert.ok(at(a, "var old = 1;").details.some((d) => /belongs to the whole function \(or the whole script\)/.test(plain(d))));
});

test("definitions name parameters and defaults; calls name the function and label arguments", () => {
  const a = js(PROGRAM);
  assert.deepEqual(labels(a, at(a, 'function greet(person, greeting = "Hi") {')), [
    ["function", "Keyword"], ["greet", "Function name"], ["( )", "Parameter list"], ["person", "Parameter"], [",", "Separator"], ["greeting", "Parameter"], ["=", "Default"], ['"Hi"', "Literal"], ["{", "Body starts"],
  ]);
  const log = at(a, 'console.log(greet("Ada"));');
  assert.deepEqual(labels(a, log).slice(4), [["greet", "Function name"], ["( )", "Arguments"], ['"Ada"', "Argument"], [";", "Terminator"]]);
  assert.match(termOf(log, '"Ada"'), /^Argument 1 of the call to greet, given to the parameter person\./);
  assert.deepEqual(labels(a, at(a, 'const message = greeting + ", " + person;')).filter(([, l]) => l === "Parameter").map(([t]) => t), ["greeting", "person"]);
  assert.match(termOf(at(a, 'const message = greeting + ", " + person;'), "person"), /parameter person of the function greet \(line 1\).*or undefined if none was given/);
});

test("missing and extra arguments are explained, never flagged as errors", () => {
  const a = js(PROGRAM);
  const none = at(a, "greet();");
  assert.equal(none.state, "recognized");
  assert.ok(none.details.some((d) => /No argument is given for person, so that parameter is undefined inside the function\. JavaScript allows this/.test(plain(d))));
  assert.ok(none.details.some((d) => /greeting uses its default value/.test(plain(d))));
  const extra = at(a, 'greet("A", "B", "C");');
  assert.equal(extra.state, "recognized");
  assert.ok(extra.details.some((d) => /"A" → person and "B" → greeting/.test(plain(d))));
  assert.ok(extra.details.some((d) => /"C" has no matching parameter\. JavaScript allows extra arguments/.test(plain(d))));
  const rest = js("function sum(first, ...more) {\n  return first;\n}\nsum(1, 2, 3);");
  assert.ok(rest.results[3].details.some((d) => /collected into the rest parameter more/.test(plain(d))));
});

test("multi-line calls keep exact ranges; nested calls are labelled", () => {
  const a = js(PROGRAM);
  const r = at(a, 'const result = greet("Bo",\n  "Hello");');
  assert.deepEqual([r.item.startLine, r.item.endLine], [13, 14]);
  assert.deepEqual(labels(a, r).map(([, l]) => l), ["Declaration", "Identifier", "Initializer", "Function name", "Arguments", "Argument", "Separator", "Argument", "Terminator"]);
  assert.equal(plain(r.quick), 'Creates a constant called result, starting with the result of greet("Bo", "Hello").');
});

test("pairing only when the function is certain", () => {
  const pre = "function greet(name) {\n  return name;\n}\n";
  for (const src of ["greet = 5;\ngreet(1);", "greet(...names);", "const add = (a, b) => a + b;\nadd(1);"]) {
    const a = js(pre + src);
    const r = a.results[a.results.length - 1];
    assert.equal(r.state, "recognized", src);
    assert.ok(!r.details.some((d) => /→/.test(plain(d))), `no pairing: ${src}`);
  }
  // A function used before its declaration is fine: declarations are hoisted.
  const hoisted = js("say(1);\nfunction say(x) {\n  return x;\n}");
  assert.match(hoisted.results[0].parts[0].term, /Calls the function say \(declared on line 2\)/);
});

test("let/const block scope, shadowing, and var function scope", () => {
  const a = js("let count = 0;\n{\n  let count = 5;\n  console.log(count);\n}\nconsole.log(count);\nfunction g() {\n  if (true) {\n    var v = 1;\n  }\n  return v;\n}\nconsole.log(v);\nfor (let i = 0; i < 2; i++) {\n}\nconsole.log(i);");
  assert.match(termOf(at(a, "console.log(count);", 0), "count"), /declared with let on line 3/);
  assert.match(termOf(at(a, "console.log(count);", 1), "count"), /declared with let on line 1/);
  assert.match(termOf(at(a, "return v;"), "v"), /declared with var on line 9/);
  assert.match(termOf(at(a, "console.log(v);"), "v"), /can't see where it is declared/);
  assert.match(termOf(at(a, "console.log(i);"), "i"), /can't see where it is declared/);
});

test("temporal dead zone: reported only when certain", () => {
  const a = js("let count = 1;\n{\n  console.log(count);\n  let count = 5;\n}\nfunction later() {\n  return soon;\n}\nconst soon = 1;\nlet z = z + 1;");
  const shadowed = at(a, "console.log(count);");
  assert.equal(shadowed.state, "malformed");
  assert.equal(plain(shadowed.quick), "count is declared with let later in this block (line 4). Using it before that line runs is an error (ReferenceError).");
  assert.equal(at(a, "return soon;").state, "recognized", "a function body runs when called, so no error is claimed");
  const self = at(a, "let z = z + 1;");
  assert.equal(self.state, "malformed");
  assert.match(plain(self.quick), /still being declared on this line/);
  // var is hoisted: no error claimed.
  assert.equal(js("console.log(h);\nvar h = 1;").results[0].state, "recognized");
});

test("const prevents reassignment, not changes to the contents", () => {
  const a = js("const items = [1, 2, 3];\nitems[0] = 9;\nitems = [];\nconst box = { size: 1 };\nbox.size = 2;");
  assert.ok(at(a, "const items = [1, 2, 3];").details.some((d) => /doesn't freeze the array itself.*items\.push/.test(plain(d))));
  assert.equal(at(a, "items[0] = 9;").state, "recognized");
  assert.ok(at(a, "items[0] = 9;").details.some((d) => /changes something inside it, not the name itself, so it is allowed/.test(plain(d))));
  assert.equal(at(a, "items = [];").state, "malformed");
  assert.equal(at(a, "box.size = 2;").state, "recognized");
});

test("= in a condition is explained as assignment; == and === are both comparisons", () => {
  const a = js("let x = 1;\nif (x = 5) {\n}\nif (x == 5 || x === 5) {\n}");
  const bad = a.results[1];
  assert.equal(bad.state, "malformed");
  assert.equal(plain(bad.quick), "This condition stores 5 in x instead of comparing them: = assigns. To compare, write === (or ==).");
  assert.match(plain(bad.details[0]), /JavaScript allows this.*Falsy values such as 0/);
  const ok = a.results[3];
  assert.equal(ok.state, "recognized");
  assert.equal(ok.parts.find((p) => p.text === "==").label, "Loosely equal");
  assert.doesNotMatch(ok.parts.find((p) => p.text === "==").term, /error|must/);
  assert.equal(ok.parts.find((p) => p.text === "===").label, "Strictly equal");
});

test("&& and || give one of their operands", () => {
  const r = js('let maybe = null;\nlet pick = maybe || "default";').results[1];
  assert.match(r.parts.find((p) => p.text === "||").term, /gives the left value if it is truthy, otherwise the right value/);
});

test("null, undefined and implicit return", () => {
  const a = js("let empty;\nlet none = null;\nconsole.log(undefined, null);\nfunction noReturn() {\n  let a = 1;\n}\nfunction gives() {\n  return 1;\n}");
  assert.equal(plain(a.results[0].quick), "Creates a variable called empty without a starting value, so it is undefined for now.");
  assert.match(a.results[1].parts.find((p) => p.text === "null").term, /deliberately/);
  assert.equal(plain(a.results[2].quick), "Prints the value undefined and the value null separated by spaces to the console.");
  assert.ok(a.results[3].details.some((d) => /gives back undefined/.test(plain(d))));
  assert.ok(!a.results[6].details.some((d) => /gives back undefined/.test(plain(d))));
});

test("numbers are not C++ integers; console.log describes values", () => {
  const a = js("console.log(7 / 2, 2.50);");
  assert.match(a.results[0].parts.find((p) => p.text === "/").term, /7 \/ 2 is 3\.5/);
  assert.equal(plain(a.results[0].quick), "Prints the result of 7 / 2 and the number 2.50 separated by spaces to the console.");
  assert.ok(a.results[0].details.some((d) => /It is a method call: log belongs to the console object/.test(plain(d))));
});

test("strings, comments and templates with misleading punctuation", () => {
  const src = 'console.log("a; b { } ) // not a comment"); // trailing } ;\nlet name = "A";\nlet s = `Hi ${name}`;';
  const a = js(src);
  assert.deepEqual(a.results.map((r) => r.entryId), ["javascript.console-log", "javascript.comment", "javascript.declaration", "javascript.declaration"]);
  assert.ok(a.results.every((r) => r.state === "recognized"));
  assert.match(plain(a.results[3].quick), /text built from the template `Hi \$\{name\}` \(its \$\{…\} parts are filled in when the line runs\)/);
});

test("semicolons: a missing one is explained, not an error", () => {
  const r = js("let a = 1").results[0];
  assert.equal(r.state, "recognized");
  assert.ok(r.details.some((d) => /automatic semicolon insertion/.test(plain(d))));
});

test("return outside a function, and unsupported forms, are honest", () => {
  assert.equal(js("return 5;").results[0].state, "malformed");
  for (const src of ["class A {\n}", "switch (x) {\n}"]) {
    assert.equal(js(src).results[0].state, "unsupported", src);
  }
  // Destructuring is one statement, named but only briefly explained (its
  // braces are a pattern, not a block).
  const d = js("const { a, b } = obj;");
  assert.equal(d.results.length, 1);
  assert.equal(d.results[0].coverageNote, true);
  assert.match(plain(d.results[0].quick), /destructuring/);
});

test("Python and C# are not routed through JavaScript rules", () => {
  const py = analyzeSource({ languageId: "python", source: "def f(n):\n    return n\nf()" });
  assert.equal(py.results[2].state, "malformed", "Python still checks missing arguments by its own rules");
  // C# never applies JavaScript's permissive argument rule.
  const cs = analyzeSource({ languageId: "csharp", source: "static int F(int n) {\n    return n;\n}\nF();" });
  assert.equal(cs.results[3].entryId, "csharp.call");
  assert.equal(cs.results[3].state, "malformed", "a missing argument is a C# compile error");
  assert.doesNotMatch(plain(cs.results[3].quick), /undefined/);
});
