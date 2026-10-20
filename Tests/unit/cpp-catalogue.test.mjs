// Stage 5A: C++ functions, calls, parameters, arguments and the
// introductory foundation.
import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";

const cpp = (source) => analyzeSource({ languageId: "cpp", source });
const plain = (segments) => toPlainText(segments || []);
const at = (analysis, text) => {
  const r = analysis.results.find((x) => analysis.source.slice(x.item.start, x.item.end) === text);
  assert.ok(r, `construct ${JSON.stringify(text)}`);
  return r;
};
// [text, label] for every part, with exact source ranges checked.
function labels(analysis, result) {
  return result.parts.map((p) => {
    for (const i of p.tokens) assert.equal(analysis.source.slice(analysis.tokens[i].start, analysis.tokens[i].end), analysis.tokens[i].text);
    assert.ok(p.start >= result.item.start && p.end <= result.item.end, `${p.text} inside its construct`);
    return [p.text, p.label];
  });
}
const termOf = (result, text, n = 0) => result.parts.filter((p) => p.text === text)[n].term;

const PROGRAM = `int add(int a, int b) {
    int total = a + b;
    return total;
}

int twice(int n) {
    int n2 = n * 2;
    {
        int n = 7;
        n2 = n;
    }
    return n2 + n;
}

void show(string label, int value) {
    cout << label << ": " << value << endl;
}

int main() {
    int a = 1;
    int x = add(a, twice(3));
    show("sum", add(x,
                    2));
    greet();
    return 0;
}`;

test("definitions name parameters; calls name the function and label arguments", () => {
  const a = cpp(PROGRAM);
  assert.deepEqual(labels(a, at(a, "int add(int a, int b) {")), [
    ["int", "Return type"], ["add", "Function name"], ["( )", "Parameter list"], ["int", "Parameter type"], ["a", "Parameter"], [",", "Separator"], ["int", "Parameter type"], ["b", "Parameter"], ["{", "Body starts"],
  ]);
  const decl = at(a, "int x = add(a, twice(3));");
  assert.deepEqual(labels(a, decl), [
    ["int", "Type"], ["x", "Identifier"], ["=", "Introduces initializer"], ["add", "Function name"], ["( )", "Arguments"], ["a", "Argument"], [",", "Separator"], ["twice", "Function name"], ["( )", "Arguments"], ["3", "Argument"], [";", "Terminator"],
  ]);
  assert.match(termOf(decl, "a"), /^Argument 1 of the call to add, given to the parameter a\. Names the variable a \(declared on line 20\)/);
  assert.match(termOf(decl, "3"), /^Argument 1 of the call to twice, given to the parameter n\./);
  assert.match(termOf(decl, "( )", 0), /holding the 2 arguments of the call to add/);
});

test("a multi-line call: one construct, compact text, arguments paired with parameters", () => {
  const a = cpp(PROGRAM);
  const call = at(a, 'show("sum", add(x,\n                    2));');
  assert.deepEqual([call.item.startLine, call.item.endLine], [22, 23]);
  assert.equal(plain(call.quick), 'Calls show, passing "sum" and add(x, 2) as arguments.');
  assert.equal(plain(call.details[0]), 'show is defined on line 15. Each argument gives its value to the matching parameter: "sum" → label and add(x, 2) → value.');
  assert.deepEqual(labels(a, call).map(([, l]) => l), ["Function name", "Arguments", "Argument", "Separator", "Function name", "Arguments", "Argument", "Separator", "Argument", "Terminator"]);
});

test("parameter uses link to their parameter; shadowing and scope are respected", () => {
  const a = cpp(PROGRAM);
  assert.deepEqual(labels(a, at(a, "int total = a + b;")).filter(([t]) => t === "a" || t === "b"), [["a", "Parameter"], ["b", "Parameter"]]);
  assert.match(termOf(at(a, "int total = a + b;"), "a"), /Uses the parameter a of the function add \(line 1\)/);
  // Inside the inner block, n is the local variable; after it, the parameter again.
  assert.deepEqual(labels(a, at(a, "n2 = n;")).find(([t]) => t === "n"), ["n", "Identifier"]);
  assert.match(termOf(at(a, "n2 = n;"), "n"), /declared on line 9/);
  assert.deepEqual(labels(a, at(a, "return n2 + n;")).find(([t]) => t === "n"), ["n", "Parameter"]);
  assert.deepEqual(labels(a, at(a, 'cout << label << ": " << value << endl;')).filter(([, l]) => l === "Parameter").map(([t]) => t), ["label", "value"]);
  // main's a is a variable, not add's parameter.
  assert.match(termOf(at(a, "int x = add(a, twice(3));"), "a"), /Names the variable a \(declared on line 20\)/);

  const s = cpp("int n = 1;\nint f(int n) {\n    for (int n = 0; n < 2; n++) {\n    }\n    return n;\n}\nint g = n;");
  assert.deepEqual(s.results[2].parts.filter((p) => p.text === "n").map((p) => p.label), ["Loop counter", "Identifier", "Identifier"]);
  assert.equal(s.results[4].parts.find((p) => p.text === "n").label, "Parameter");
  assert.match(s.results[6].parts.find((p) => p.text === "n").term, /declared on line 1/);
});

test("zero, one and several arguments; wrong counts are flagged only when certain", () => {
  const pre = "int add(int a, int b) {\n    return a + b;\n}\nvoid hi() {\n}\nvoid opt(int a, int b = 2) {\n}\nint many(int a, ...) {\n}\n";
  const last = (s) => { const a = cpp(pre + s); return a.results[a.results.length - 1]; };
  assert.equal(plain(last("hi();").quick), "Calls the function hi.");
  assert.equal(plain(last("add(1, 2);").quick), "Calls add, passing 1 and 2 as arguments.");
  assert.equal(last("add(1, 2);").state, "recognized");
  assert.equal(last("add(1);").state, "malformed");
  assert.equal(plain(last("add(1);").quick), "Calls add with 1 argument, but add (line 1) has 2 parameters: a and b.");
  assert.equal(plain(last("hi(5);").quick), "Calls hi with 1 argument, but hi (line 4) has 0 parameters.");
  assert.equal(last("opt(1);").state, "recognized", "a default argument may be left out");
  assert.match(plain(last("opt(1);").details[1]), /default arguments/);
  assert.equal(last("many(1, 2, 3);").state, "recognized", "variadic");
  assert.match(plain(last("mystery(1);").details[0]), /can't see a definition of mystery/);
});

test("prototypes and overloads: no false certainty", () => {
  const proto = cpp("int add(int a, int b);\nint main() {\n    add(1);\n}\nint add(int a, int b) {\n    return a + b;\n}");
  assert.equal(proto.results[2].state, "malformed", "checked against the definition, not called an overload");
  const onlyProto = cpp("int f(int);\nf(1, 2);");
  assert.equal(onlyProto.results[1].state, "recognized");
  assert.match(plain(onlyProto.results[1].details[0]), /declared on line 1 \(a prototype\).*doesn't check the arguments/);
  const overloads = cpp("int f(int a) {\n}\nint f(double a) {\n}\nf(1);");
  assert.equal(overloads.results[4].state, "recognized");
  assert.match(plain(overloads.results[4].details[0]), /2 functions named f \(lines 1, 3\).*ISeeCode doesn't work out which/);
  assert.match(overloads.results[4].parts[0].term, /There are 2 functions with this name/);
});

test("= in a condition is explained as assignment, not comparison", () => {
  const a = cpp("int x = 1;\nif (x = 5) {\n}\nwhile (x == 5) {\n}\nif ((x = 5) > 1) {\n}");
  const bad = a.results[1];
  assert.equal(bad.state, "malformed");
  assert.equal(plain(bad.quick), "This condition stores 5 in x instead of comparing them: = assigns. To compare, write ==.");
  assert.match(plain(bad.details[0]), /any value other than 0 counts as true/);
  assert.equal(a.results[3].state, "recognized", "== is a comparison");
  assert.equal(a.results[5].state, "recognized", "a bracketed assignment inside a larger condition is not flagged");
});

test("initialization versus assignment; compound assignment shows its real equivalent", () => {
  const a = cpp("int x = 1;\nx = 2;\nx += 3;\nx *= y + 1;");
  assert.match(plain(at(a, "int x = 1;").details.at(-1)), /This = is part of the declaration/);
  assert.match(plain(at(a, "x = 2;").details[0]), /already exists \(declared on line 1\)/);
  assert.equal(plain(at(a, "x += 3;").details.at(-1)), "x += 3 works like x = x + 3.");
  // The whole right side is worked out first (cppreference: E1 op= E2 behaves like E1 = E1 op E2).
  assert.equal(plain(at(a, "x *= y + 1;").details.at(-1)), "x *= y + 1 works like x = x * (y + 1).");
});

test("cout insertion versus shift, cin without implying ISeeCode runs it", () => {
  const a = cpp("int x = 2;\ncout << x << endl;\nint y = x << 2;\nint age;\ncin >> age;");
  assert.deepEqual(labels(a, at(a, "cout << x << endl;")).filter(([t]) => t === "<<").map(([, l]) => l), ["Insertion", "Insertion"]);
  assert.equal(labels(a, at(a, "int y = x << 2;")).find(([t]) => t === "<<")[1], "Shift left");
  const cin = at(a, "cin >> age;");
  assert.equal(plain(cin.quick), "When the program runs, reads a value typed by the user and stores it in age.");
  assert.ok(cin.details.some((d) => /without running it, so there is no place to type input/.test(plain(d))));
});

test("strings and comments containing punctuation don't change structure", () => {
  const src = 'cout << "a; b { } ) // not a comment" << endl; // trailing } ;\nint x = 1;';
  const a = cpp(src);
  assert.deepEqual(a.results.map((r) => r.entryId), ["cpp.output", "cpp.comment", "cpp.variable-declaration"]);
  assert.ok(a.results.every((r) => r.state === "recognized"));
  assert.equal(labels(a, a.results[0]).find(([, l]) => l === "Text")[0], '"a; b { } ) // not a comment"');
});

test("unfinished forms say what is missing without inventing meaning", () => {
  const pre = "int add(int a, int b) {\n    return a + b;\n}\n";
  const last = (s) => { const a = cpp(pre + s); return a.results[a.results.length - 1]; };
  for (const [src, quick] of [
    ["add(", "Close the argument list with )."],
    ["add(1, 2)", "End the call with ;."],
    ["int x = add(", "Still being written: the call to add needs its closing )."],
    ["x = add(1", "Still being written: the call to add needs its closing )."],
    ["cout << (1 + 2", "Still being written: this ( needs a matching )."],
    ["int x = add(1, 2)", "Almost done: this declares a whole-number variable x starting with the result of add(1, 2). End the statement with ;."],
  ]) {
    const r = last(src);
    assert.equal(r.state, "incomplete", src);
    assert.equal(plain(r.quick), quick, src);
  }
});

test("lines are not statements; for-header semicolons are separators", () => {
  const a = cpp("int a = 1; int b = 2;\nfor (int i = 0; i < 3; i++) {\n}");
  assert.equal(a.results.filter((r) => r.item.startLine === 1).length, 2);
  const header = a.results.find((r) => r.entryId === "cpp.for");
  assert.deepEqual(header.parts.filter((p) => p.text === ";").map((p) => p.label), ["Separator", "Separator"]);
});

test("other languages keep their own call labels (C++ changes don't leak)", () => {
  // Python has its own call labelling (Stage 5B), worded by Python's rules.
  const py = analyzeSource({ languageId: "python", source: "def f(n):\n    return n\nx = f(2)" });
  assert.deepEqual(py.results[2].parts.map((p) => p.label), ["Name", "Assignment", "Function name", "Arguments", "Argument"]);
  assert.doesNotMatch(py.results[2].parts[2].term, /declared/, "Python wording, not C++'s");
  // JavaScript labels calls itself (Stage 5C): routed to its own catalogue,
  // and it never applies C++'s argument-count check.
  const js = analyzeSource({ languageId: "javascript", source: "function f(n) {\n  return n;\n}\nlet x = f(2);\nf();" });
  assert.equal(js.results[3].entryId, "javascript.declaration");
  assert.ok(js.results[3].parts.some((p) => p.label === "Argument"));
  assert.equal(js.results[4].state, "recognized", "a missing argument is not an error in JavaScript");
  // C# labels calls itself (Stage 5D): its own catalogue and wording.
  const cs = analyzeSource({ languageId: "csharp", source: "static int F(int n) {\n    return n;\n}\nint x = F(2);" });
  assert.equal(cs.results[3].entryId, "csharp.variable-declaration");
  assert.equal(cs.results[3].parts.find((p) => p.text === "F").label, "Method name", "C# says method, not function");
  assert.equal(cs.results[1].parts.find((p) => p.text === "n").label, "Parameter");
});

test("output describes literal values instead of claiming printed text", () => {
  const out = (s) => plain(cpp(s).results[0].quick);
  assert.equal(out("cout << 1 << 2.50;"), "Prints the number 1 and the number 2.50.");
  // cout shows true as 1 unless std::boolalpha is set (cppreference, std::boolalpha).
  assert.equal(out("cout << true << 'c';"), "Prints the value true (which cout shows as 1 by default) and the character 'c'.");
  assert.equal(out('cout << "Hi" << endl;'), 'Prints "Hi", then moves to a new line.');
});

test("pointers, references and brace initialization are described without overclaiming", () => {
  const p = cpp("int* p = nullptr;").results[0];
  assert.equal(plain(p.quick), "Creates a variable called p of type int*, starting with nullptr. Pointers and references aren't taught in ISeeCode yet.");
  assert.equal(p.coverageNote, true);
  const r = cpp("int x = 1;\nint& r = x;").results[1];
  assert.ok(!r.details.some((d) => /changes the value of the variable/.test(plain(d))), "no assignment claim for a reference");
  assert.match(plain(cpp("int* make() {\n}").results[0].quick), /returns a value of type int\* \(pointers and references aren't taught yet\)/);
  const brace = cpp("double p{2.5};").results[0];
  assert.ok(brace.details.some((d) => /brace initialization/.test(plain(d))));
  assert.ok(!brace.details.some((d) => /This = is part of the declaration/.test(plain(d))));
});

// --- CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW: C++ findings ------------------
// Each case is checked on the generated explanation, not on string constants.

const result = (source, index) => { const a = cpp(source); return a.results[index ?? a.results.length - 1]; };
const allText = (r) => [r.quick, r.whole, ...(r.details || [])].map((x) => plain(x)).join(" ");

test("review C++: a braceless if body on the next line is recognised, not 'still being written'", () => {
  const r = result("int x = 3;\nif (x > 2)\n    x = 0;", 1);
  assert.equal(r.state, "recognized");
  assert.equal(plain(r.quick), "Checks whether x > 2 is true. If it is, the statement on line 3 runs.");
  assert.match(allText(r), /Without braces, only that one statement depends on the condition/);
  const same = result("int x = 3;\nif (x > 2) x = 0;", 1);
  assert.equal(plain(same.quick), "Checks whether x > 2 is true. If it is, the statement after it runs.");
  const loop = result("int i = 0;\nwhile (i < 3)\n    i++;", 1);
  assert.equal(loop.state, "recognized");
  assert.match(plain(loop.quick), /^Repeats the statement on line 3 while i < 3 stays true\./);
  const counting = result("int t = 0;\nfor (int i = 0; i < 3; i++)\n    t += i;", 1);
  assert.equal(counting.state, "recognized");
  assert.match(plain(counting.quick), /^Repeats the statement on line 3, starting i at 0/);
});

test("review C++: a ; straight after a condition is an empty body, never the body itself", () => {
  const r = result("int x = 3;\nif (x > 2);\n{\n    x = 0;\n}", 1);
  assert.equal(r.state, "malformed");
  assert.match(plain(r.quick), /ends this if with an empty statement, so nothing depends on x > 2: the lines below run every time/);
  assert.doesNotMatch(allText(r), /single statement without braces/);
  assert.equal(result("int x = 3;\nwhile (x > 2);", 1).state, "malformed");
  assert.equal(result("for (int i = 0; i < 3; i++);").state, "malformed");
  // The block after it is a plain block, explained as one.
  assert.equal(cpp("int x = 3;\nif (x > 2);\n{\n    x = 0;\n}").results[2].entryId, "cpp.block");
});

test("review C++: the end of a do … while is not explained as a while loop", () => {
  const a = cpp("int i = 0;\ndo {\n    i++;\n} while (i < 3);");
  const tail = a.results[a.results.length - 1];
  assert.equal(tail.entryId, "cpp.while");
  assert.equal(tail.state, "unsupported");
  assert.match(plain(tail.quick), /ends a do … while loop, which ISeeCode's C\+\+ lessons don't cover yet\. The block above runs once, then again each time i < 3 is true/);
});

test("review C++: else without an if before it is an error; a real else is recognised", () => {
  assert.equal(result("else {\n}", 0).state, "malformed");
  assert.match(plain(result("int a = 1;\nelse {\n}", 1).quick), /has no if before it/);
  assert.equal(result("if (x) {\n} else {\n}", 2).state, "recognized");
  assert.equal(result("if (x) {\n} else if (y) {\n}", 2).state, "recognized");
  assert.equal(result("int y = 0;\nif (y) y = 1;\nelse y = 2;", 2).state, "recognized");
});

test("review C++: conditions are described by what they contain", () => {
  const cmp = allText(result("int age = 1;\nif (age > 18) {\n}", 1));
  assert.match(cmp, /> compares two values and gives true or false/);
  assert.doesNotMatch(cmp, />= produce/);
  const both = allText(result("int a = 1;\nint b = 2;\nif (a > 0 && b > 0) {\n}", 2));
  assert.match(both, /&& is true only when both sides are true/);
  assert.match(allText(result("bool ready = true;\nif (ready) {\n}", 1)), /ready is a true\/false \(bool\) variable, so its value is the condition/);
  assert.match(allText(result("int n = 2;\nif (n) {\n}", 1)), /zero is false, and any other value is true/);
  assert.match(plain(result("while (true) {\n}", 0).quick), /the condition true never becomes false, so only something inside the loop \(such as break or return\) can end it/);
  assert.match(plain(result("for (;;) {\n}", 0).quick), /with no condition, so it keeps going until something inside it/);
  assert.equal(plain(result("if (x > 2 {\n}", 0).quick), "Close the condition x > 2 with ) before {.");
});

test("review C++: semicolons in a for header separate parts; they never 'end a line'", () => {
  const r = result("for (int i = 0; i < 3; i++) {\n}", 0);
  const semis = r.parts.filter((p) => p.text === ";");
  assert.equal(semis.length, 2);
  assert.ok(semis.every((p) => !/end a line/.test(p.term)), semis.map((p) => p.term).join(" | "));
  assert.match(semis[0].term, /here it does not end a statement/);
});

test("review C++: several variables in one declaration are each declared", () => {
  const a = cpp("int a = 1, b = 2;\nb = 3;");
  assert.equal(plain(a.results[0].quick), "Creates two whole-number variables in one statement: a starting at 1 and b starting at 2.");
  assert.deepEqual(a.results[0].parts.filter((p) => p.label === "Identifier").map((p) => p.text), ["a", "b"]);
  assert.match(allText(a.results[1]), /b already exists \(declared on line 1\)/);
  assert.equal(plain(cpp("int x, y;").results[0].quick), "Creates two whole-number variables in one statement: x with no starting value yet and y with no starting value yet.");
});

test("review C++: a decimal stored in an int, and integer division, are explained", () => {
  const n = result("int x = 5.7;");
  assert.match(plain(n.quick), /It starts at 5, not 5\.7: the type int holds only whole numbers, so the fraction is dropped/);
  assert.match(plain(result("int x = -2.5;").quick), /It starts at -2, not -2\.5/);
  assert.match(plain(result("double d = 5.7;").quick), /starting at 5\.7/);
  const d = allText(result("int a = 7;\nint b = 2;\ndouble r = a / b;"));
  assert.match(d, /Both sides of \/ are whole numbers, so this is integer division: the remainder is dropped \(7 \/ 2 gives 3\), before the result is stored in r/);
  assert.doesNotMatch(allText(result("double a = 7;\nint b = 2;\ndouble r = a / b;")), /integer division/);
});

test("review C++: text and other literal values read naturally; numbers 'start at'", () => {
  assert.equal(plain(result('std::string name = "Ana";').quick), 'Creates a text variable called name, with the starting value "Ana".');
  assert.equal(plain(result("char grade = 'A';").quick), "Creates a single-character variable called grade, with the starting value 'A'.");
  assert.equal(plain(result("int age = 45;").quick), "Creates a whole-number variable called age, starting at 45.");
});

test("review C++: return errors and main's return type are diagnosed with certainty", () => {
  const voidValue = result("void f() {\n    return 1;\n}", 1);
  assert.equal(voidValue.state, "malformed");
  assert.doesNotMatch(plain(voidValue.quick), /gives back/);
  assert.equal(result("int f() {\n    return;\n}", 1).state, "malformed");
  assert.match(plain(result("int f() {\n    return;\n}", 1).quick), /must return a value of type int/);
  assert.equal(result("void f() {\n    return;\n}", 1).state, "recognized");
  assert.equal(result("void main() {\n}", 0).state, "malformed");
  assert.match(allText(result("return 0;")), /can't see a function around this line/);
  assert.match(plain(result("int main() {\n    return 3;\n}", 1).quick), /reporting 3 as its exit status/);
});

test("review C++: names out of scope or undeclared are reported for assignment and ++", () => {
  const a = cpp("int main() {\n    {\n        int inner = 1;\n    }\n    inner = 2;\n    return 0;\n}");
  assert.match(allText(a.results[4]), /inner was declared on line 3, inside a block that ended on line 4, so it no longer exists here/);
  assert.match(allText(result("count++;")), /can't see a declaration of count/);
  assert.equal(allText(result("int i = 0;\ni++;", 1)).includes("can't see"), false);
});

test("review C++: std::endl ends the line; an unclosed string is reported as such", () => {
  assert.equal(plain(result("int a = 1;\nstd::cout << a << std::endl;").quick), "Prints the value of a, then moves to a new line.");
  assert.deepEqual(result("std::cout << 1 << std::endl;").parts.filter((p) => p.label === "End line").map((p) => p.text), ["std::endl"]);
  const s = result('std::string s = "hello;');
  assert.equal(s.state, "incomplete");
  assert.match(plain(s.quick), /The text in quotes isn't closed yet: add the closing "\. The ; you typed is still inside the quotes/);
});

// Cross-language consistency pass (docs/product/CATALOGUE-REVIEW.md, section 6).
test("review C++: break and continue, if (true) and compound wording match the other languages", () => {
  const a = cpp("int main() {\n    for (int i = 0; i < 3; i++) {\n        if (i == 1) {\n            continue;\n        }\n        break;\n    }\n}");
  assert.equal(plain(a.results[3].quick), "Skips the rest of this repetition of the for loop on line 2 and goes on to the next one.");
  assert.equal(plain(a.results[5].quick), "Leaves the for loop on line 2 straight away; the program continues after its closing }.");
  // g++: "break statement not within loop or switch"; "continue statement not within a loop" (a lambda is a boundary).
  const outside = result("int main() {\n    break;\n}", 1);
  assert.equal(outside.state, "malformed");
  assert.equal(outside.details.length, 0, "no claim about an outer loop when there is none");
  const lambda = result("int main() {\n    for (int i = 0; i < 3; i++) {\n        auto f = []() {\n            continue;\n        };\n    }\n}", 3);
  assert.equal(lambda.state, "malformed");
  assert.match(plain(lambda.details[0]), /A loop outside the function \(or lambda\) doesn't count/);
  assert.equal(plain(result("int main() {\n    if (true) {\n    }\n}", 1).quick), "The condition is the value true, so the block below always runs.");
  assert.equal(plain(result("int main() {\n    int s = 2;\n    s *= 3;\n}", 2).quick), "Multiplies s by 3.");
  assert.equal(plain(result("int main() {\n    std::string t = \"a\";\n    t += \"b\";\n}", 2).quick), "Adds the text \"b\" to the end of t.");
});
