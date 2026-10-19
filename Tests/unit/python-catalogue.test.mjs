// Stage 5B: Python names, scopes, calls, parameters and arguments, and the
// introductory foundation. Behaviour follows the Python reference (execution
// model, calls) and library docs; see docs/product/PYTHON-COVERAGE.md.
import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";

const py = (source) => analyzeSource({ languageId: "python", source });
const plain = (segments) => toPlainText(segments || []);
const at = (analysis, text) => {
  const r = analysis.results.find((x) => analysis.source.slice(x.item.start, x.item.end) === text);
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

const PROGRAM = `count = 0

def greet(person, greeting="Hi"):
    message = greeting + ", " + person
    return message

def bump():
    count = count + 1
    return count

def show():
    print(count)

def nothing(x):
    total = x * 2

print(greet("Ada"))
result = greet(person,
               "Hello")
greet(person="Ann", greeting="Yo")
print(total)`;

test("definitions name parameters; calls name the function and label arguments", () => {
  const a = py(PROGRAM);
  assert.deepEqual(labels(a, at(a, 'def greet(person, greeting="Hi"):')), [
    ["def", "Keyword"], ["greet", "Function name"], ["( )", "Parameter list"], ["person", "Parameter"], ["greeting", "Parameter"], ["=", "Default"], ['"Hi"', "Literal"], [":", "Colon"],
  ]);
  const nested = at(a, 'print(greet("Ada"))');
  assert.deepEqual(labels(a, nested), [["print", "Built-in function"], ["( )", "Arguments"], ["greet", "Function name"], ["( )", "Arguments"], ['"Ada"', "Argument"]]);
  assert.match(termOf(nested, '"Ada"'), /^Argument 1 of the call to greet, given to the parameter person\./);
  assert.equal(plain(nested.quick), 'Prints the result of greet("Ada"), then starts a new line.');
});

test("a multi-line call is one statement with exact ranges and compact text", () => {
  const a = py(PROGRAM);
  const r = at(a, 'result = greet(person,\n               "Hello")');
  assert.deepEqual([r.item.startLine, r.item.endLine], [18, 19]);
  assert.equal(plain(r.quick), 'Creates a variable called result and gives it the result of greet(person, "Hello").');
  assert.deepEqual(labels(a, r).map(([, l]) => l), ["Name", "Assignment", "Function name", "Arguments", "Argument", "Separator", "Argument"]);
});

test("keyword arguments fill parameters by name; = there is not an assignment", () => {
  const a = py(PROGRAM);
  const r = at(a, 'greet(person="Ann", greeting="Yo")');
  assert.equal(r.state, "recognized");
  assert.equal(plain(r.quick), 'Calls greet, passing person="Ann" and greeting="Yo".');
  assert.deepEqual(labels(a, r).slice(2, 5), [["person", "Keyword argument"], ["=", "Keyword ="], ['"Ann"', "Argument"]]);
  assert.match(termOf(r, "=", 0), /does not assign a variable/);
  assert.match(plain(r.details[0]), /"Ann" → person and "Yo" → greeting/);
});

test("Python scope: parameters, locals, globals, and names local to another function", () => {
  const a = py(PROGRAM);
  assert.deepEqual(labels(a, at(a, 'message = greeting + ", " + person')).filter(([, l]) => l === "Parameter").map(([t]) => t), ["greeting", "person"]);
  assert.match(plain(at(a, 'message = greeting + ", " + person').details[1]), /message is local to the function greet/);
  assert.match(termOf(at(a, "print(count)"), "count"), /global variable count \(assigned at module level on line 1\)/);
  // total belongs to nothing(); at module level it is not visible.
  assert.match(termOf(at(a, "print(total)"), "total"), /can't see where it is assigned/);
});

test("assigning in a function makes the name local: count = count + 1 is UnboundLocalError", () => {
  const a = py(PROGRAM);
  const r = at(a, "count = count + 1");
  assert.equal(r.state, "malformed");
  assert.match(plain(r.quick), /Python treats it as a local name here\. The right side reads it before it has a value.*UnboundLocalError/);
  assert.match(plain(r.details[0]), /There is a global count \(line 1\).*global count/);
  const aug = py("count = 0\ndef bump():\n    count += 1").results[2];
  assert.equal(aug.state, "malformed");
  const fixed = py("count = 0\ndef bump():\n    global count\n    count += 1");
  assert.equal(fixed.results[3].state, "recognized");
  assert.equal(fixed.results[2].entryId, "python.global");
});

test("a later binding in a loop is not called an error; a module name used too early is reported", () => {
  const a = py("def f():\n    for i in range(3):\n        if i:\n            print(last)\n        last = i\nprint(later)\nlater = 1");
  assert.match(termOf(at(a, "print(last)"), "last"), /local variable last of the function f/);
  assert.match(termOf(at(a, "print(later)"), "later"), /first assigned later, on line 7/);
});

test("enclosing function names and builtins resolve; shadowing by a parameter wins", () => {
  const a = py("n = 0\ndef outer():\n    n = 1\n    def inner():\n        return n\n    return inner\ndef p(n):\n    return n\nx = len");
  assert.match(termOf(at(a, "return n"), "n"), /from the enclosing function outer \(line 3\)/);
  const second = a.results.filter((r) => a.source.slice(r.item.start, r.item.end) === "return n")[1];
  assert.equal(second.parts.find((p) => p.text === "n").label, "Parameter");
  assert.equal(at(a, "x = len").parts.find((p) => p.text === "len").label, "Built-in name");
});

test("rebinding versus creating; global versus local wording", () => {
  const a = py("age = 1\nage = 2\ndef f(age):\n    age = 3\ndef g():\n    age = 4");
  assert.equal(plain(at(a, "age = 2").quick), "Changes age so it now refers to 2.");
  assert.match(plain(at(a, "age = 3").details[0]), /age is a parameter of this function/);
  const g = at(a, "age = 4");
  assert.equal(plain(g.quick), "Creates a variable called age and gives it 4.");
  assert.match(plain(g.details[1]), /local to the function g\. The global age on line 1 is a different name/);
});

test("argument counts are checked only when the def is certain", () => {
  const pre = 'def greet(name, greeting="Hi"):\n    return greeting + name\n';
  const last = (s) => { const a = py(pre + s); return a.results[a.results.length - 1]; };
  assert.equal(last('greet("A")').state, "recognized");
  assert.match(plain(last('greet("A")').details[1]), /greeting uses its default value/);
  assert.equal(plain(last("greet()").quick), "Calls greet without a value for name, a parameter of greet (line 1) with no default.");
  assert.equal(plain(last('greet("A", "B", "C")').quick), "Calls greet with 3 positional arguments, but greet (line 1) takes at most 2 parameters.");
  assert.equal(plain(last('greet("A", name="B")').quick), "Gives the parameter name a value twice: once by position and once by keyword.");
  assert.equal(plain(last('greet(nam="A")').quick), "Calls greet with the keyword nam, but greet (line 1) has no parameter with that name.");
  for (const src of ["@cache\ndef h(a):\n    return a\nh()", "def k(*args):\n    return args\nk(1, 2, 3)", "def k(a: int):\n    return a\nk()", "def k(a):\n    return a\nk = 5\nk()", "greet(*names)"]) {
    const a = py(pre + src);
    assert.equal(a.results[a.results.length - 1].state, "recognized", src);
  }
});

test("conditions: = is a syntax error in Python, := is not taught, == compares", () => {
  const a = py("x = 1\nif x = 1:\n    pass\nif (n := 3) > 2:\n    pass\nwhile x == 1:\n    pass");
  assert.equal(a.results[1].state, "malformed");
  assert.equal(plain(a.results[1].quick), "In Python, = can't be used in a condition: this line is a syntax error. To compare, write ==.");
  assert.equal(a.results[3].state, "unsupported");
  assert.match(plain(a.results[3].quick), /:= \(an assignment expression\), which ISeeCode doesn't teach yet/);
  assert.equal(a.results[5].state, "recognized");
});

test("input returns text; ISeeCode doesn't take input; print describes values", () => {
  const a = py('name = input("Name? ")\nage = int(input())\nprint(None, True, 2.50)');
  assert.equal(plain(a.results[0].quick), 'When the program runs, shows "Name? ", reads a line the user types and stores it as text (a str) in name.');
  assert.ok(a.results[0].details.some((d) => /returns the typed line as text \(a str\), without the final newline/.test(plain(d))));
  assert.ok(a.results[0].details.some((d) => /type the line into Program input first/.test(plain(d))));
  assert.match(plain(a.results[1].quick), /converts it to a whole number \(int\)/);
  assert.equal(plain(a.results[2].quick), "Prints the value None, the value True and the number 2.50 separated by spaces, then starts a new line.");
});

test("range excludes its stop value; the detail matches the form used", () => {
  const a = py("for i in range(3):\n    pass\nfor i in range(1, 4):\n    pass\nfor i in range(2, 10, 3):\n    pass");
  const fors = a.results.filter((r) => r.entryId === "python.for");
  assert.equal(plain(fors[0].quick), "Repeats the indented block below for each whole number from 0 to 2 (from range(3)), storing it in i.");
  assert.match(plain(fors[1].details[0]), /^range\(start, stop\) counts from start up to, but not including, stop/);
  assert.match(plain(fors[2].quick), /each number in 2, 5, 8/);
  assert.match(plain(fors[2].details[0]), /^range\(start, stop, step\)/);
});

test("/ and // are different operators; // floors", () => {
  const a = py("x = 7 / 2\ny = -7 // 2");
  assert.equal(a.results[0].parts.find((p) => p.text === "/").label, "Division");
  const floor = a.results[1].parts.find((p) => p.text === "//");
  assert.equal(floor.label, "Floor division");
  assert.match(floor.term, /-7 \/\/ 2 is -4/);
});

test("a function with no returned value gives back None", () => {
  const a = py("def hi():\n    print(1)\ndef two():\n    return 2\ndef gen():\n    yield 1");
  assert.match(plain(a.results[0].details.at(-1)), /no return with a value, so a call to it gives back None/);
  assert.ok(!a.results[2].details.some((d) => /gives back None/.test(plain(d))));
  assert.ok(!a.results[4].details.some((d) => /gives back None/.test(plain(d))), "generators are not described");
});

test("augmented assignment shows its real equivalent", () => {
  const a = py("x = 1\nx *= y + 1\nx += 1");
  assert.equal(plain(a.results[1].whole), "An augmented assignment: x *= y + 1 works like x = x * (y + 1).");
  assert.equal(plain(a.results[2].whole), "An augmented assignment: x += 1 works like x = x + 1.");
});

test("comments, blank lines, indentation and misleading punctuation inside strings", () => {
  const a = py('# a comment: with = signs\n\nx = "if y = 1: # not a comment"\nif x:\n    y = 2\nz = 3');
  assert.deepEqual(a.results.map((r) => r.entryId), ["python.comment", "python.assignment", "python.if", "python.assignment", "python.assignment"]);
  assert.ok(a.results.every((r) => r.state === "recognized"));
  assert.equal(labels(a, a.results[1]).find(([, l]) => l === "Literal")[0], '"if y = 1: # not a comment"');
  assert.equal(a.results[3].item.depth, 1);
  assert.equal(a.results[4].item.depth, 0);
});

test("lambdas and comprehensions are a coverage boundary, not forced through other rules", () => {
  const a = py("n = 10\nsquares = [n * n for n in range(3)]\nf = lambda y: y");
  assert.match(plain(a.results[1].quick), /result of a comprehension \(comprehensions aren't taught in ISeeCode yet\)/);
  assert.ok(a.results[1].parts.filter((p) => p.text === "n").every((p) => /inside a comprehension/.test(p.term)), "n is not linked to line 1");
  assert.match(plain(a.results[2].quick), /result of a lambda/);
});

test("unfinished code says what is missing", () => {
  const pre = "def greet(name):\n    return name\n";
  for (const [src, quick] of [
    ["greet(", "Still being written: close the call with )."],
    ["x = greet(", "Still being written: this ( has no matching )."],
    ["if x", "End the if line with a colon :; then indent the lines that belong to it."],
    ["def f(", "A function definition reads def name(parameters):. Keep going."],
  ]) {
    const a = py(pre + src);
    const r = a.results[a.results.length - 1];
    assert.equal(r.state, "incomplete", src);
    assert.equal(plain(r.quick), quick, src);
  }
});

test("JavaScript and C# are not routed through Python rules", () => {
  // JavaScript labels calls itself (Stage 5C), without Python's wording.
  const js = analyzeSource({ languageId: "javascript", source: "function f(n) {\n  return n;\n}\nf(2);" });
  assert.equal(js.results[3].entryId, "javascript.call");
  assert.deepEqual(js.results[3].parts.map((p) => p.label), ["Function name", "Arguments", "Argument", "Terminator"]);
  assert.doesNotMatch(js.results[3].parts[0].term, /defined on line/, "JavaScript wording, not Python's");
  // C# labels calls itself (Stage 5D), by C#'s rules: a missing argument is
  // an error only because F's declaration is visible and has no default.
  const cs = analyzeSource({ languageId: "csharp", source: "static int F(int n) {\n    return n;\n}\nint x = F(2);\nF();" });
  assert.equal(cs.results[3].entryId, "csharp.variable-declaration");
  assert.deepEqual(cs.results[3].parts.slice(3, 6).map((p) => p.label), ["Method name", "Arguments", "Argument"]);
  assert.equal(cs.results[4].state, "malformed");
  assert.doesNotMatch(toPlainText(cs.results[4].quick), /TypeError|positional/, "C# wording, not Python's");
});

test("print's sep changes the separator; return and nonlocal outside their places are syntax errors", () => {
  assert.equal(plain(py('print("a", "b", sep="-")').results[0].quick), 'Prints "a" and "b" separated by "-", then starts a new line.');
  const ret = py("return 5").results[0];
  assert.equal(ret.state, "malformed");
  assert.match(plain(ret.quick), /only be used inside a function/);
  assert.equal(py("nonlocal z").results[0].state, "malformed");
  assert.equal(py("def o():\n    z = 1\n    def i():\n        nonlocal z").results[3].state, "recognized");
  assert.match(plain(py("global z").results[0].quick), /At module level, global changes nothing/);
});

// --- CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW: Python findings ---------------
// Checked on generated explanations; each error was confirmed with CPython 3.14.

const pyResult = (source, index) => { const a = py(source); return a.results[index ?? a.results.length - 1]; };
const pyText = (r) => [r.quick, r.whole, ...(r.details || [])].map((x) => plain(x)).join(" ");

test("review Python: chained and multiple assignment are explained as Python binds them", () => {
  assert.equal(plain(pyResult("a = b = 0").quick), "Makes a and b both refer to 0.");
  assert.equal(plain(pyResult("a = b = c = 1").quick), "Makes a, b and c all refer to 1.");
  assert.doesNotMatch(pyText(pyResult("a = b = 0")), /result of b = 0/);
  assert.equal(plain(pyResult("a, b = 1, 2").quick), "Assigns several names at once: a refers to 1 and b refers to 2.");
});

test("review Python: else, elif, break and continue need their if or loop", () => {
  assert.equal(pyResult("else:\n    print(1)", 0).state, "malformed");
  assert.equal(pyResult("elif x > 1:\n    print(1)", 0).state, "malformed");
  assert.equal(pyResult("x = 1\nif x:\n    pass\nelse:\n    pass", 3).state, "recognized");
  const loopElse = pyResult("for i in range(2):\n    pass\nelse:\n    print(1)", 2);
  assert.equal(loopElse.state, "recognized");
  assert.match(plain(loopElse.quick), /once the for loop above finishes normally, that is, without stopping at a break/);
  assert.equal(pyResult("break").state, "malformed");
  assert.equal(pyResult("for i in range(3):\n    def f():\n        break").state, "malformed");
  assert.equal(pyResult("for i in range(3):\n    break").state, "recognized");
  assert.equal(pyResult("while True:\n    continue").state, "recognized");
});

test("review Python: a header followed by an unindented line is an IndentationError; at the end it is still being typed", () => {
  const r = pyResult("x = 1\nif x > 1:\nprint(x)", 1);
  assert.equal(r.state, "malformed");
  assert.match(plain(r.quick), /line 3 isn't indented\. Python reports an error here \(IndentationError: expected an indented block\)/);
  assert.equal(pyResult("x = 1\nif x > 1:").state, "incomplete");
  assert.equal(pyResult("for i in range(3):\nprint(i)", 0).state, "malformed");
});

test("review Python: conditions describe their operator or Python's truth rules", () => {
  assert.match(pyText(pyResult("items = []\nif items:\n    pass", 1)), /an empty list \[\] and None count as false/);
  const both = pyText(pyResult("a = 1\nb = 1\nif a > 0 and b > 0:\n    pass", 2));
  assert.match(both, /> compares two values and gives True or False/);
  assert.match(both, /and is true only when both sides are true/);
  assert.match(pyText(pyResult("done = False\nif not done:\n    pass", 1)), /not turns true into false/);
  assert.equal(plain(pyResult("x = 3\nif x > 2: print(x)", 1).quick), "Checks whether x > 2 is true. If it is, the statement after the colon runs.");
  assert.match(plain(pyResult("while True:\n    break", 0).quick), /the condition True never becomes false/);
});

test("review Python: names that don't exist at that point are noted where they are printed", () => {
  assert.match(pyText(pyResult("def f():\n    x = 1\n    return x\n\nprint(x)")), /The x on line 2 is local to the function f, so it doesn't exist here\. Python reports an error \(NameError\)/);
  assert.match(pyText(pyResult("print(score)")), /can't see score being assigned before this line/);
  assert.match(pyText(pyResult("print(n)\nn = 1", 0)), /n is first assigned later, on line 2/);
  assert.doesNotMatch(pyText(pyResult("n = 1\nprint(n)")), /NameError/);
});

test("review Python: C-style ++, lowercase true and import aliases are corrected", () => {
  const inc = pyResult("count = 0\ncount++");
  assert.equal(inc.state, "malformed");
  assert.match(plain(inc.quick), /Python has no \+\+ operator, so this line is a syntax error\. Write count \+= 1/);
  const lower = pyResult("done = true");
  assert.equal(lower.state, "malformed");
  assert.match(plain(lower.quick), /The value is written True, with a capital T/);
  assert.equal(pyResult("true = 1\ndone = true").state, "recognized");
  assert.match(pyText(pyResult("import math as m")), /after this line write m\.…, not math\.…, because only m is defined/);
});

test("review Python: division, input errors, augmented verbs and ranges are taught accurately", () => {
  assert.match(pyText(pyResult("r = 7 / 2")), /\/ always gives a decimal \(a float\), even for whole numbers: 7 \/ 2 is 3\.5/);
  assert.match(pyText(pyResult('age = int(input("Age? "))')), /int\(\) raises ValueError\. If there is no line left to read at all, input\(\) raises EOFError/);
  assert.match(pyText(pyResult("input()")), /The line it reads isn't stored anywhere, so it is lost/);
  const verbs = py("s = 10\ns *= 3\ns /= 2\ns //= 2\ns %= 3\ns **= 2").results.slice(1).map((r) => plain(r.quick));
  assert.deepEqual(verbs, ["Multiplies s by 3.", "Divides s by 2; the result is a decimal (a float).", "Divides s by 2 and drops the fraction (floor division).", "Replaces s with the remainder after dividing it by 3.", "Raises s to the power 2."]);
  assert.match(plain(pyResult("for i in range(n):\n    pass", 0).quick), /each whole number from 0 up to n - 1/);
  assert.match(plain(pyResult('for ch in "hi":\n    pass', 0).quick), /each character in "hi"/);
  assert.equal(plain(pyResult("total = 1 + \\\n    2").quick), "Creates a variable called total and gives it the result of 1 + 2.");
});

// Cross-language consistency pass (docs/product/CATALOGUE-REVIEW.md, section 6).
test("review Python: if True, text +=, and text plus a number", () => {
  assert.equal(plain(pyResult("if True:\n    pass", 0).quick), "The condition is the value True, so the indented block below always runs.");
  assert.equal(plain(pyResult("t = \"a\"\nt += \"b\"").quick), "Adds the text \"b\" to the end of t.");
  // TypeError: can only concatenate str (not "int") to str.
  assert.match(pyText(pyResult("x = \"5\" + 1")), /can't use \+ on text and a number together, so this line stops with an error \(TypeError\)/);
  assert.doesNotMatch(pyText(pyResult("x = \"5\" + \"1\"")), /TypeError/);
  // IndentationError: unindent does not match any outer indentation level.
  assert.match(plain(pyResult("if True:\n        a = 1\n    b = 2").quick), /IndentationError/);
});
