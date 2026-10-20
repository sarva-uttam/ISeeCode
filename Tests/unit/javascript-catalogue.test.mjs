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
  assert.deepEqual(labels(a, r).map(([, l]) => l), ["Declaration", "Identifier", "Introduces initializer", "Function name", "Arguments", "Argument", "Separator", "Argument", "Terminator"]);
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

// Catalogue engineering and editorial review (docs/product/CATALOGUE-REVIEW.md,
// section 4). Each claim was checked with Node.js 24.

test("review JavaScript: several names in one declaration are each declared", () => {
  const a = js("let a = 1, b = 2;\nconsole.log(b);");
  assert.equal(plain(a.results[0].quick), "Creates two variables in one statement: a starting at 1 and b starting at 2.");
  assert.doesNotMatch(plain(a.results[0].quick), /result of 1, b/);
  assert.deepEqual(labels(a, a.results[0]).filter(([, l]) => l === "Identifier").map(([t]) => t), ["a", "b"]);
  assert.match(termOf(a.results[1], "b"), /declared with let on line 1/);
  assert.match(plain(js("let a, b;").results[0].quick), /a with no starting value yet \(undefined\) and b/);
  // const needs every value (SyntaxError: Missing initializer in const declaration).
  assert.equal(js("const a = 1, b;").results[0].state, "malformed");
  // Commas inside a call or an arrow function's parameters are not declarators.
  assert.match(plain(js("let x = Math.max(1, 2);").results[0].quick), /^Creates a variable called x, starting with the result of Math\.max\(1, 2\)\.$/);
  assert.match(plain(js("let f = (a, b) => a + b;").results[0].quick), /holds an arrow function/);
});

test("review JavaScript: braceless and empty bodies, orphan else and the end of a do … while", () => {
  const next = js("let x = 3\nif (x > 2)\n  console.log(x)");
  assert.equal(next.results[1].state, "recognized");
  assert.equal(plain(next.results[1].quick), "Checks whether x > 2 is true. If it is, the statement on line 3 runs.");
  const same = js("let a = 1\nif (a) {\n} else console.log(1)");
  assert.equal(plain(same.results[3].quick), "Runs the statement after it when the condition of the if before it was false.");
  // if (x > 2); has an empty body; the block below always runs.
  const empty = js("let x = 3\nif (x > 2);\n{\n  console.log(x);\n}");
  assert.equal(empty.results[1].state, "malformed");
  assert.doesNotMatch(plain(empty.results[1].quick), /single statement/);
  assert.equal(empty.results[2].entryId, "javascript.block");
  assert.equal(js("let x = 1\nwhile (x);").results[1].state, "malformed");
  assert.equal(js("for (let i = 0; i < 3; i++);").results[0].state, "malformed");
  const loop = js("for (const n of [1, 2])\n  console.log(n)");
  assert.equal(plain(loop.results[0].quick), "Repeats the statement on line 2 once for each value in [1, 2], storing it in n.");
  assert.ok(loop.results[0].details.some((d) => /only that one statement is repeated/.test(plain(d))));
  // else with no if: SyntaxError: Unexpected token 'else'.
  assert.equal(js("else {\n}").results[0].state, "malformed");
  const doWhile = js("let i = 0\ndo {\n  i++\n} while (i < 3)");
  assert.equal(doWhile.results[4].state, "unsupported");
  assert.match(plain(doWhile.results[4].quick), /ends a do … while loop/);
  assert.match(plain(js("if (x > 2 {\n}").results[0].quick), /^Close the condition x > 2 with \) before \{\.$/);
});

test("review JavaScript: condition details name the operator and the truthiness rule", () => {
  const detailsOf = (src, n) => js(src).results[n].details.map(plain).join(" | ");
  assert.match(detailsOf("let a = 20\nif (a == \"20\") {\n}", 1), /compares loosely: .*"5" == 5 is true\. === compares without converting/);
  assert.match(detailsOf("let a = 20\nif (a === 20) {\n}", 1), /=== compares two values/);
  assert.match(detailsOf("let a = 1, b = 2\nif (a > 1 && b > 1) {\n}", 1), /&& needs both sides to count as true/);
  assert.match(detailsOf("let name = \"\"\nif (name) {\n}", 1), /"" \(empty text\).*count as false/);
  assert.match(detailsOf("let done = false\nif (!done) {\n}", 1), /! reverses the result/);
  assert.equal(plain(js("if (true) {\n}").results[0].quick), "The condition is the value true, so the block below always runs.");
  assert.match(plain(js("while (true) {\n}").results[0].quick), /never becomes false, so only something inside the loop/);
  assert.match(plain(js("for (;;) {\n}").results[0].quick), /with no condition between the semicolons/);
});

test("review JavaScript: break and continue belong to a loop in the same function", () => {
  const nested = js("for (let i = 0; i < 4; i++) {\n  if (i === 1) {\n    continue;\n  }\n  break;\n}");
  assert.equal(plain(nested.results[2].quick), "Skips the rest of this repetition of the for loop on line 1 and goes on to the next one.");
  assert.match(plain(nested.results[2].details[0]), /the update \(such as i\+\+\) still runs/);
  assert.equal(plain(nested.results[4].quick), "Leaves the for loop on line 1 straight away; the program continues after its closing }.");
  // SyntaxError: Illegal break statement (a function body is its own boundary).
  assert.equal(js("break;").results[0].state, "malformed");
  const crossed = js("while (true) {\n  function g() {\n    continue;\n  }\n}");
  assert.equal(crossed.results[2].state, "malformed");
  assert.match(plain(crossed.results[2].details[0]), /A loop outside the function doesn't count/);
});

test("review JavaScript: text joining, compound operators and missing names", () => {
  const join = js("let x = \"5\" + 1;").results[0];
  assert.ok(join.details.some((d) => /joins the two into one piece of text.*"5" \+ 1 gives "51"/.test(plain(d))));
  assert.ok(!js("let x = 5 + 1;").results[0].details.some((d) => /joins/.test(plain(d))));
  const ops = js("let s = 10;\ns *= 3;\ns /= 2;\ns %= 4;\ns **= 2;\ns += \"!\";");
  assert.deepEqual(ops.results.slice(1).map((r) => plain(r.quick)), [
    "Multiplies s by 3.", "Divides s by 2.", "Replaces s with the remainder after dividing it by 4.", "Raises s to the power 2.", "Adds the text \"!\" to the end of s.",
  ]);
  // The undeclared-assignment detail: no doubled semicolon, and sloppy mode is named.
  const undeclared = js("score = 5;").results[0].details.map(plain).join(" ");
  assert.doesNotMatch(undeclared, /;;/);
  assert.match(undeclared, /ReferenceError\) in strict mode; outside strict mode it quietly creates a global variable/);
  // ReferenceError: inner is not defined.
  const ended = js("if (true) {\n  let inner = 1;\n}\nconsole.log(inner);").results[3];
  assert.ok(ended.details.some((d) => /inner was declared with let on line 2, inside a block that ends on line 3/.test(plain(d))));
  assert.ok(js("count++;").results[0].details.some((d) => /can't see a declaration of count/.test(plain(d))));
  // TypeError: Assignment to constant variable.
  assert.equal(js("const c = 1;\nc++;").results[1].state, "malformed");
});

test("review JavaScript: Run's missing browser features and output wording", () => {
  const p = js("let name = prompt(\"Name?\");").results[0];
  assert.ok(p.details.some((d) => /Run in ISeeCode doesn't provide prompt/.test(plain(d))));
  assert.ok(js("document.title = \"Hi\";").results[0].details.some((d) => /Run in ISeeCode has no page/.test(plain(d))));
  assert.ok(js("print(\"Hi\");").results[0].details.some((d) => /use console\.log/.test(plain(d))));
  const log = js("console.log(\"Hi\");").results[0];
  assert.ok(log.details.some((d) => /Run shows it in the Output panel/.test(plain(d))));
  assert.equal(js("console.log \"Hi\";").results[0].state, "malformed");
  assert.equal(plain(js("let s = \"abc").results[0].quick), "Still being written: this text value is missing its closing quote.");
  // Literal starting values: numbers "start at", other literals are "the starting value".
  assert.equal(plain(js("let name = \"Ana\";").results[0].quick), "Creates a variable called name, with the starting value \"Ana\".");
  assert.ok(!js("let age = 45;").results[0].details.some((d) => /Three levels/.test(plain(d))));
});

test("review JavaScript: reading a missing name, and a braceless loop's own variable", () => {
  // ReferenceError: nope is not defined (in every mode, unlike assignment).
  const read = js("console.log(nope);").results[0].details.map(plain).join(" ");
  assert.match(read, /Reading a name that was never declared is an error \(ReferenceError\)/);
  assert.doesNotMatch(read, /strict mode/);
  const loop = js("for (let i = 0; i < 3; i++)\n  console.log(i)\nconsole.log(i)");
  assert.ok(!loop.results[1].details.some((d) => /declar/.test(plain(d))), "i is in scope in the loop's body");
  assert.ok(loop.results[2].details.some((d) => /i was declared with let on line 1, in a loop that ends on line 2/.test(plain(d))));
});
