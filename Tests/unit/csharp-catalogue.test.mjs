// Stage 5D: C# names, types, scopes, methods, parameters and arguments, and
// the introductory foundation. Rules follow Microsoft Learn and the C#
// language specification; see docs/product/CSHARP-COVERAGE.md.
import test from "node:test";
import assert from "node:assert/strict";
import { analyzeSource } from "../../ui/js/analysis/analyze.js";
import { toPlainText } from "../../ui/js/catalogues/shared/text.js";

const cs = (source) => analyzeSource({ languageId: "csharp", source });
const plain = (segments) => toPlainText(segments || []);
const at = (analysis, text, n = 0) => {
  const r = analysis.results.filter((x) => analysis.source.slice(x.item.start, x.item.end) === text)[n];
  assert.ok(r, `construct ${JSON.stringify(text)}`);
  return r;
};
// Labels of a result's parts, checking every part maps exactly to source.
function labels(analysis, result) {
  return result.parts.map((p) => {
    for (const i of p.tokens) assert.equal(analysis.source.slice(analysis.tokens[i].start, analysis.tokens[i].end), analysis.tokens[i].text);
    assert.ok(p.start >= result.item.start && p.end <= result.item.end, `${p.text} inside its construct`);
    assert.equal(analysis.source.slice(p.start, p.end).replace(/\s+/g, " ").length > 0, true);
    return [p.text, p.label];
  });
}
const termOf = (result, text, n = 0) => result.parts.filter((p) => p.text === text)[n].term;
const detailText = (result) => (result.details || []).map(plain).join(" ");

const PROGRAM = `using System;

class Program
{
    static int Twice(int n)
    {
        return n * 2;
    }

    static void Greet(string name, string greeting = "Hi")
    {
        Console.WriteLine(greeting + ", " + name);
    }

    static void Main(string[] args)
    {
        int age = 45;
        Console.WriteLine(Twice(age));
        Greet("Ada");
        Greet("Bo", greeting: "Hello");
        Greet();
        Twice(1, 2);
        int r = Twice(age) + Twice(
            3);
    }
}`;

test("class, type, method and variable names have distinct roles", () => {
  const a = cs(PROGRAM);
  assert.deepEqual(labels(a, at(a, "class Program\n{")), [["class", "Keyword"], ["Program", "Type name"], ["{", "Body starts"]]);
  const write = at(a, "Console.WriteLine(Twice(age));");
  assert.deepEqual(labels(a, write), [["Console", "Class"], [".", "Member access"], ["WriteLine", "Method name"], ["( )", "Arguments"], ["Twice", "Method name"], ["( )", "Arguments"], ["age", "Argument"], [";", "Terminator"]]);
  assert.match(termOf(write, "Console"), /a class \(a type\) in the System namespace/);
  assert.match(termOf(write, "WriteLine"), /a method of the Console class/);
  assert.match(detailText(write), /Console is a class \(a type\) and WriteLine is one of its methods/);
  assert.deepEqual(labels(a, at(a, "int age = 45;")).slice(0, 2), [["int", "Type"], ["age", "Identifier"]]);
  // A user class before a dot is a class; its method is a method name.
  const q = cs("class Helpers\n{\n    public static int Square(int x)\n    {\n        return x * x;\n    }\n}\nHelpers.Square(3);");
  assert.deepEqual(q.results[5].parts.slice(0, 3).map((p) => p.label), ["Class", "Member access", "Method name"]);
});

test("Main with and without parameters, and signatures that aren't the entry point", () => {
  const withArgs = cs("static void Main(string[] args) {\n}").results[0];
  assert.equal(plain(withArgs.quick), "Starts the Main method, where the program begins running.");
  assert.match(plain(withArgs.details[0]), /Its parameter args receives the command-line arguments/);
  const none = cs("static void Main() {\n}").results[0];
  assert.match(plain(none.details[0]), /takes no parameters.*both forms are valid/);
  const exitCode = cs("static int Main() {\n    return 0;\n}").results[0];
  assert.match(detailText(exitCode), /exit code/);
  const notStatic = cs("void Main() {\n}").results[0];
  assert.equal(notStatic.state, "recognized");
  assert.match(plain(notStatic.quick), /doesn't make it the program's starting point/);
  assert.match(detailText(notStatic), /must be static/);
  assert.match(plain(cs("static string Main(int q) {\n}").results[0].quick), /doesn't make it the program's starting point/);
});

test("parameters in declarations, arguments at calls, and parameter uses", () => {
  const a = cs(PROGRAM);
  assert.deepEqual(labels(a, at(a, 'static void Greet(string name, string greeting = "Hi")\n    {')), [
    ["static", "Modifier"], ["void", "Return type"], ["Greet", "Method name"], ["( )", "Parameter list"],
    ["string", "Parameter type"], ["name", "Parameter"], [",", "Separator"], ["string", "Parameter type"], ["greeting", "Parameter"], ["=", "Default"], ['"Hi"', "Literal"], ["{", "Body starts"],
  ]);
  const body = at(a, 'Console.WriteLine(greeting + ", " + name);');
  assert.deepEqual(labels(a, body).filter(([, l]) => l === "Parameter").map(([t]) => t), ["greeting", "name"]);
  assert.match(termOf(body, "name"), /parameter name of the method Greet \(line 10\)/);
  assert.equal(at(a, "return n * 2;").parts.find((p) => p.text === "n").label, "Parameter");
  // Nested call: the argument is paired with Twice's parameter.
  assert.match(termOf(at(a, "Console.WriteLine(Twice(age));"), "age"), /^Argument 1 of the call to Twice, given to the parameter n\./);
  const one = at(a, 'Greet("Ada");');
  assert.equal(one.state, "recognized");
  assert.match(detailText(one), /"Ada" → name/);
  assert.match(detailText(one), /greeting is left out, so it uses its default value \("Hi"\)/);
  // Zero arguments for a method without parameters.
  assert.equal(plain(cs("static void Hi() {\n}\nHi();").results[2].quick), "Calls Hi.");
});

test("argument counts are checked only against a visible declaration", () => {
  const a = cs(PROGRAM);
  const missing = at(a, "Greet();");
  assert.equal(missing.state, "malformed");
  assert.equal(plain(missing.quick), "Calls Greet without an argument for name. Greet (line 10) needs it, because it has no default value. C# reports an error.");
  const extra = at(a, "Twice(1, 2);");
  assert.equal(extra.state, "malformed");
  assert.equal(plain(extra.quick), "Calls Twice with 2 arguments, but Twice (line 5) has 1 parameter: n. C# reports an error.");
  // A method ISeeCode can't see is never called wrong.
  const unknown = cs("Library.Do(1, 2, 3);\nHelper(1);");
  assert.ok(unknown.results.every((r) => r.state === "recognized"));
  assert.match(detailText(unknown.results[1]), /can't see a declaration of Helper/);
  // A base class (inherited methods), a partial class or using static could
  // add more methods with the same name: no error is claimed.
  for (const head of ["class P : Base\n{", "partial class P\n{"]) {
    const r = cs(`${head}\n    static void F(int a)\n    {\n    }\n    static void Main()\n    {\n        F();\n    }\n}`);
    const call = r.results.find((x) => x.entryId === "csharp.call");
    assert.equal(call.state, "recognized", head);
    assert.match(detailText(call), /doesn't check this call's arguments/);
  }
});

test("named and optional arguments", () => {
  const a = cs(PROGRAM);
  const named = at(a, 'Greet("Bo", greeting: "Hello");');
  assert.equal(named.state, "recognized");
  assert.deepEqual(labels(a, named), [["Greet", "Method name"], ["( )", "Arguments"], ['"Bo"', "Argument"], [",", "Separator"], ["greeting:", "Named argument"], ['"Hello"', "Argument"], [";", "Terminator"]]);
  assert.match(termOf(named, '"Hello"'), /given to the parameter greeting/);
  assert.equal(plain(named.quick), 'Calls Greet, passing "Bo" and "Hello" as greeting.');
  assert.match(detailText(named), /greeting: is a named argument/);
  const swapped = cs('static void G(string a, string b) {\n}\nG(b: "x", a: "y");').results[2];
  assert.equal(swapped.state, "recognized");
  assert.match(detailText(swapped), /"x" → b and "y" → a/);
  const wrongName = cs('static void G(string a) {\n}\nG(c: "x");').results[2];
  assert.equal(wrongName.state, "malformed");
  assert.match(plain(wrongName.quick), /has no parameter called c/);
  // Optional parameters must come after required ones.
  assert.equal(cs("static void F(int a = 1, int b) {\n}").results[0].state, "malformed");
});

test("overloads are acknowledged, not resolved", () => {
  const src = "static int Add(int a, int b) {\n    return a + b;\n}\nstatic int Add(int a, int b, int c) {\n    return a + b + c;\n}\n";
  const a = cs(`${src}Add(1, 2);\nAdd(1);`);
  const ok = a.results[6];
  assert.equal(ok.state, "recognized");
  assert.match(detailText(ok), /There are 2 methods named Add \(lines 1, 4\).*overload resolution.*doesn't work out which one runs/);
  assert.ok(!ok.parts.some((p) => /given to the parameter/.test(p.term)), "no pairing with overloads");
  assert.match(termOf(ok, "Add"), /There are 2 methods with this name/);
  const none = a.results[7];
  assert.equal(none.state, "malformed");
  assert.equal(plain(none.quick), "No method named Add takes 1 argument: the versions on lines 1, 4 take 2 and 3.");
  assert.match(detailText(a.results[0]), /There is another method named Add \(line 4\).*overloading/);
});

test("multi-line calls keep exact ranges", () => {
  const a = cs(PROGRAM);
  const r = at(a, "int r = Twice(age) + Twice(\n            3);");
  assert.deepEqual([r.item.startLine, r.item.endLine], [23, 24]);
  assert.deepEqual(labels(a, r).map(([, l]) => l), ["Type", "Identifier", "Introduces initializer", "Method name", "Arguments", "Argument", "Addition", "Method name", "Arguments", "Argument", "Terminator"]);
  assert.equal(plain(r.quick), "Creates a whole-number variable called r, starting with the result of Twice(age) + Twice(3).");
  const multi = cs("static int Twice(int n) {\n    return n;\n}\nConsole.WriteLine(\n    Twice(4));").results[3];
  assert.deepEqual([multi.item.startLine, multi.item.endLine], [4, 5]);
  assert.equal(multi.parts.find((p) => p.text === "4").label, "Argument");
});

test("local scope: use before declaration, nested redeclaration, sibling blocks", () => {
  const a = cs(`class P
{
    static int total2 = 0;
    static void Main()
    {
        total = 5;
        int total = 0;
        if (total > 0)
        {
            int total = 3;
        }
        {
            int inner = 1;
        }
        int inner = 2;
        for (int i = 0; i < 3; i++)
        {
        }
        for (int i = 0; i < 2; i++)
        {
        }
        Console.WriteLine(later);
    }
    static int later = 1;
    static void Other(int a)
    {
        int a = 1;
    }
}`);
  const before = at(a, "total = 5;");
  assert.equal(before.state, "malformed");
  assert.match(plain(before.quick), /^total is declared later in this block \(line 7\)\. C# doesn't allow using a local variable before its declaration/);
  assert.equal(at(a, "int total = 0;").state, "recognized");
  assert.match(plain(at(a, "int total = 3;").quick), /already declared in an enclosing block on line 7.*doesn't allow a second local variable/);
  assert.match(detailText(at(a, "int total = 3;")), /Unlike C\+\+ or JavaScript, C# doesn't let an inner block hide/);
  // An inner block written before the outer declaration still clashes.
  assert.match(plain(at(a, "int inner = 1;").quick), /An enclosing block also declares inner \(line 15\)/);
  assert.match(plain(at(a, "int inner = 2;").quick), /also declared in an inner block \(line 13\)/);
  // Two for loops side by side may each declare i.
  for (const r of a.results.filter((x) => x.entryId === "csharp.for")) assert.equal(r.state, "recognized");
  // Class members can be used before they are written.
  const later = at(a, "Console.WriteLine(later);");
  assert.equal(later.state, "recognized");
  assert.match(termOf(later, "later"), /field later of the class P/);
  assert.match(plain(at(a, "int a = 1;").quick), /already declared as a parameter of this method/);
  // Parameter uses don't leak to other methods.
  const two = cs("static int F(int n) {\n    return n;\n}\nstatic int G() {\n    return n;\n}");
  assert.match(termOf(two.results[4], "n"), /can't see where it is declared/);
});

test("reading a variable in its own starting value; assigning there first is allowed", () => {
  assert.equal(cs("int x = x + 1;").results[0].state, "malformed");
  assert.match(plain(cs("int x = x + 1;").results[0].quick), /use of unassigned local variable/);
  assert.equal(cs("int j = (j = 1);").results[0].state, "recognized");
  // Unassigned locals elsewhere are not guessed from line order.
  const later = cs("int y;\nif (true) {\n    y = 1;\n}\nConsole.WriteLine(y);");
  assert.ok(later.results.every((r) => r.state === "recognized"));
  assert.match(detailText(later.results[0]), /won't let you read y until it has definitely been given a value/);
});

test("integer versus floating-point division", () => {
  const a = cs("int age = 45;\ndouble half = age / 2;\ndouble ok = age / 2.0;\ndouble cast = (double)age / 2;\nConsole.WriteLine(7 / 2);\nint mixed = age / count;");
  const half = a.results[1];
  assert.match(termOf(half, "/"), /^Integer division: both sides are whole numbers \(int and int\)/);
  assert.match(detailText(half), /age \/ 2 divides two whole numbers, so C# uses integer division: the fraction is dropped before the result is stored in half\. Storing it in a double doesn't bring the fraction back.*age \/ 2\.0/);
  assert.match(termOf(a.results[2], "/"), /^Floating-point division/);
  assert.doesNotMatch(detailText(a.results[2]), /integer division/);
  assert.equal(a.results[3].parts.find((p) => p.label === "Cast").text, "( )");
  assert.match(termOf(a.results[3], "/"), /^Floating-point division/);
  assert.match(detailText(a.results[4]), /7 \/ 2 divides two whole numbers \(int and int\)/);
  // An operand of unknown type: no claim.
  assert.doesNotMatch(detailText(a.results[5]), /integer division/);
});

test("conditions must be bool; = in a condition depends on the type", () => {
  const a = cs("int age = 1;\nbool done = false;\nstring name = \"A\";\nif (age = 5) {\n}\nif (done = true) {\n}\nif (done = Check()) {\n}\nif (other = 1) {\n}\nif (age) {\n}\nwhile (1) {\n}\nif (name) {\n}\nwhile (true) {\n}\nif (age == 5 && !done) {\n}");
  const cond = a.results.filter((r) => r.entryId === "csharp.if" || r.entryId === "csharp.while");
  const [assignInt, assignBoolConst, assignBool, assignUnknown, intCond, literal, stringCond, whileTrue, compare] = cond;
  assert.equal(assignInt.state, "malformed");
  assert.equal(plain(assignInt.quick), "This condition stores 5 in age instead of comparing them: = assigns. age is an int, not a bool, so C# reports an error. To compare, write ==.");
  assert.match(detailText(assignInt), /Unlike JavaScript or Python, C# doesn't treat numbers, text or null as true or false/);
  assert.equal(assignBoolConst.state, "malformed");
  assert.match(detailText(assignBoolConst), /valid C# because done is a bool.*compiler warns/);
  assert.equal(assignBool.state, "recognized");
  assert.match(plain(assignBool.quick), /= assigns/);
  assert.equal(assignUnknown.state, "recognized", "unknown type: not claimed invalid");
  assert.match(plain(assignUnknown.quick), /only valid C# if other is a bool/);
  assert.equal(intCond.state, "malformed");
  assert.equal(plain(intCond.quick), "age is an int, not a bool. C# conditions must be true or false; write a comparison, such as age > 0.");
  assert.equal(literal.state, "malformed");
  assert.equal(stringCond.state, "malformed");
  assert.equal(whileTrue.state, "recognized");
  assert.equal(compare.state, "recognized");
});

test("void, return, const, readonly and var", () => {
  const voidValue = cs("static void F() {\n    return 1;\n}").results[1];
  assert.equal(voidValue.state, "malformed");
  assert.match(plain(voidValue.quick), /declared void, so it can't give back a value/);
  assert.match(detailText(voidValue), /doesn't mean null/);
  assert.equal(cs("static int F() {\n    return;\n}").results[1].state, "malformed");
  const v = cs("static void Hello() {\n}").results[0];
  assert.match(termOf(v, "void"), /gives back no value/);
  assert.doesNotMatch([plain(v.quick), detailText(v), termOf(v, "void")].join(" "), /returns null/);
  const c = cs("const int Max = 5;\nMax = 6;\nint n = 2;\nconst int Bad = n;\nconst int NoValue;");
  assert.match(detailText(c.results[0]), /fixed when the program is compiled.*readonly is different/);
  assert.doesNotMatch(detailText(c.results[0]), /Later, Max = …; without the type is an assignment/);
  assert.equal(c.results[1].state, "malformed");
  assert.equal(c.results[3].state, "malformed");
  assert.equal(c.results[4].state, "malformed");
  const f = cs("class P\n{\n    static readonly int Limit = 3;\n    static void M()\n    {\n        readonly int x = 1;\n    }\n}");
  assert.match(plain(f.results[1].quick), /field called Limit/);
  assert.match(detailText(f.results[1]), /readonly: Limit can be given its value only here or in a constructor.*Unlike const/);
  assert.equal(f.results[3].state, "malformed");
  const varDecl = cs("var total = 10;").results[0];
  assert.match(detailText(varDecl), /doesn't mean “any type”: the compiler works out the type from the starting value \(here int\)/);
  assert.doesNotMatch(detailText(varDecl), /dynamic/);
});

test("using, Console.ReadLine and output describe without running", () => {
  const u = cs("using System;").results[0];
  assert.match(detailText(u), /doesn't install, download or run anything/);
  const read = cs("string line = Console.ReadLine();").results[0];
  assert.equal(plain(read.quick), "When the program runs, waits for the user to type a line and stores the text in line.");
  assert.match(detailText(read), /nothing is read here/);
  const out = cs("int a = 2;\nConsole.WriteLine(a * 3);\nConsole.WriteLine(45);");
  assert.equal(plain(out.results[2].quick), "Writes the number 45, then moves to a new line.");
  for (const r of out.results) assert.doesNotMatch([plain(r.quick), detailText(r)].join(" "), /\b(prints?|outputs?) \d|the output is/i);
});

test("strings, chars and comments with misleading punctuation", () => {
  const a = cs('Console.WriteLine("a; b { } ) // not a comment"); // trailing } ;\nchar semi = \';\';\nConsole.WriteLine($"Age: {semi}; ok");');
  assert.deepEqual(a.results.map((r) => r.entryId), ["csharp.console-write", "csharp.comment", "csharp.variable-declaration", "csharp.console-write"]);
  assert.ok(a.results.every((r) => r.state === "recognized"));
  assert.match(plain(a.results[3].quick), /the text built from/);
});

test("unfinished and unsupported code is honest", () => {
  assert.equal(cs("Twice(").results[0].state, "incomplete");
  assert.equal(cs("static void Greet(string name").results[0].state, "incomplete");
  assert.equal(cs('Console.WriteLine("x")').results[0].state, "incomplete");
  assert.equal(cs("int age =").results[0].state, "incomplete");
  for (const src of ["switch (x) {\n}", "try {\n}", "static T Id<T>(T v) {\n}", "static int Sq(int v) => v * v;"]) {
    const r = cs(src).results[0];
    assert.equal(r.state, "unsupported", src);
    assert.match(plain(r.quick), /doesn't mean the code is wrong/);
  }
  assert.equal(cs("Func<int, int> f = x => x * 2;").results[0].coverageNote, true);
});

test("C# rules stay in C#: JavaScript and Python keep theirs", () => {
  const js = analyzeSource({ languageId: "javascript", source: "function f(n) {\n  return n;\n}\nf();\nlet x = 1;\nif (x = 2) {\n}" });
  assert.equal(js.results[3].state, "recognized", "JavaScript allows a missing argument");
  assert.match(plain(js.results[5].quick), /===/, "JavaScript's own suggestion");
  const py = analyzeSource({ languageId: "python", source: "def f(n):\n    return n\nf()" });
  assert.equal(py.results[2].state, "malformed");
  assert.doesNotMatch(plain(py.results[2].quick), /C# reports/);
  const c = cs("static int F(int n) {\n    return n;\n}\nF();");
  assert.equal(c.results[3].state, "malformed");
  assert.doesNotMatch(plain(c.results[3].quick), /undefined|TypeError/);
  assert.equal(c.catalogueVersion, "csharp-1.1.0");
});

test("assignment targets: array elements, parameters, foreach variables; library members", () => {
  const a = cs("static void F(int p) {\n    p = 2;\n}\nint[] nums = { 1, 2 };\nnums[0] = 9;\nforeach (int n in nums) {\n    n = 2;\n}\nint big = Math.Max(1, 2);");
  assert.match(detailText(at(a, "p = 2;")), /changes this method's own copy/);
  assert.equal(at(a, "p = 2;").parts[0].label, "Parameter");
  assert.match(detailText(at(a, "nums[0] = 9;")), /changes one element of the array nums/);
  assert.doesNotMatch(detailText(at(a, "nums[0] = 9;")), /replaces its value/);
  assert.equal(at(a, "n = 2;").state, "malformed");
  assert.match(plain(at(a, "n = 2;").quick), /foreach loop variable.*read-only/);
  const max = at(a, "int big = Math.Max(1, 2);");
  assert.deepEqual(max.parts.slice(3, 6).map((p) => [p.text, p.label]), [["Math", "Class"], [".", "Member access"], ["Max", "Method name"]]);
  const st = cs("using static System.Math;").results[0];
  assert.equal(st.state, "recognized");
  assert.match(plain(st.quick), /static members of System\.Math/);
});

// Catalogue engineering and editorial review (docs/product/CATALOGUE-REVIEW.md,
// section 5). Each claimed error was reproduced with the .NET 10 C# compiler.

test("review C#: several variables in one declaration, and var or const with several", () => {
  const a = cs("int a = 1, b = 2;\nConsole.WriteLine(b);");
  assert.equal(plain(a.results[0].quick), "Creates two whole-number variables in one statement: a starting at 1 and b starting at 2.");
  assert.deepEqual(labels(a, a.results[0]).filter(([, l]) => l === "Identifier").map(([t]) => t), ["a", "b"]);
  assert.equal(a.results[1].state, "recognized");
  assert.match(plain(cs("int a, b;").results[0].quick), /a with no value yet and b with no value yet/);
  // CS0819 and CS0145.
  assert.equal(cs("var a = 1, b = 2;").results[0].state, "malformed");
  assert.equal(cs("const int A = 1, B;").results[0].state, "malformed");
  assert.match(detailText(cs("const int A = 1, B = 2;").results[0]), /const int A = 1; const int B = 2;/);
  // Fields start with their type's default value.
  const f = cs("class P {\n    static int a = 1, b;\n    static bool done;\n}");
  assert.match(plain(f.results[1].quick), /b with the default value 0/);
  assert.match(plain(f.results[2].quick), /holds the default value false/);
});

test("review C#: a single literal that doesn't fit the declared type is flagged", () => {
  const cases = [
    ['int age = "45";', /"45" is text \(a string\), but age is an int/], // CS0029
    ["int x = 5.7;", /5\.7 has a fractional part, but x is an int/], // CS0266
    ["float f = 2.5;", /Write 2\.5F/], // CS0664
    ["decimal d = 2.5;", /Write 2\.5M/], // CS0664
    ["int n = null;", /can't be null/], // CS0037
    ["string s = 'a';", /'a' is a character \(a char\), but s is a string/], // CS0029
    ["bool b = 1;", /1 is an int, but b is a bool|1 is .*bool/], // CS0029
    ["int age = 1;\nage = \"45\";", /"45" is text \(a string\), but age is an int/],
  ];
  for (const [src, quick] of cases) {
    const r = cs(src).results.at(-1);
    assert.equal(r.state, "malformed", src);
    assert.match(plain(r.quick), quick, src);
  }
  // Allowed implicit conversions stay recognised.
  for (const src of ["double d = 5;", "int c = 'a';", "long n = 5;", "string s = null;", "object o = 5;"]) {
    assert.equal(cs(src).results[0].state, "recognized", src);
  }
});

test("review C#: braceless and empty bodies, orphan else, the end of a do … while", () => {
  const next = cs("int x = 3;\nif (x > 2)\n    Console.WriteLine(x);");
  assert.equal(next.results[1].state, "recognized");
  assert.equal(plain(next.results[1].quick), "Checks whether x > 2 is true. If it is, the statement on line 3 runs.");
  const empty = cs("int x = 3;\nif (x > 2);\n{\n    Console.WriteLine(x);\n}");
  assert.equal(empty.results[1].state, "malformed");
  assert.match(detailText(empty.results[1]), /Possible mistaken empty statement/); // CS0642
  assert.equal(empty.results[2].entryId, "csharp.block");
  assert.equal(cs("int i = 0;\nwhile (i < 3);").results[1].state, "malformed");
  assert.equal(cs("for (int i = 0; i < 3; i++);").results[0].state, "malformed");
  const loop = cs("for (int i = 0; i < 3; i++)\n    Console.WriteLine(i);\nConsole.WriteLine(i);");
  assert.equal(plain(loop.results[0].quick), "Repeats the statement on line 2, starting i at 0, while i < 3 is true, running i++ after each repetition.");
  assert.doesNotMatch(detailText(loop.results[1]), /can't see a declaration/, "the loop's own variable is in scope in its body");
  assert.match(detailText(loop.results[2]), /i was declared on line 1, in a loop that ends on line 2/); // CS0103
  assert.equal(cs("else {\n}").results[0].state, "malformed"); // CS8641
  const doWhile = cs("int i = 0;\ndo {\n    i++;\n} while (i < 3);");
  assert.equal(doWhile.results[4].state, "unsupported");
  assert.match(plain(doWhile.results[4].quick), /ends a do … while loop/);
  assert.match(plain(cs("int x = 3;\nif (x > 2 {\n}").results[1].quick), /^Close the condition x > 2 with \) before \{\.$/);
});

test("review C#: conditions, break and continue, return at the top level", () => {
  assert.match(detailText(cs("string s = \"a\";\nif (s == \"a\") {\n}").results[1]), /compares two strings by their text/);
  assert.match(detailText(cs("bool ok = true;\nif (ok) {\n}").results[1]), /ok is a bool variable, so its value is the condition/);
  assert.doesNotMatch(detailText(cs("if (true) {\n}").results[0]), /can't say which/);
  assert.equal(plain(cs("if (true) {\n}").results[0].quick), "The condition is the value true, so the block below always runs.");
  const loop = cs("for (int i = 0; i < 4; i++) {\n    if (i % 2 == 0) {\n        continue;\n    }\n    break;\n}");
  assert.equal(plain(loop.results[2].quick), "Skips the rest of this repetition of the for loop on line 1 and goes on to the next one.");
  assert.equal(plain(loop.results[4].quick), "Leaves the for loop on line 1 straight away; the program continues after its closing }.");
  assert.equal(cs("break;").results[0].state, "malformed"); // CS0139
  assert.equal(cs("for (int i = 0; i < 3; i++) {\n    void H() {\n        continue;\n    }\n}").results[2].state, "malformed");
  const ret = cs("return 5;").results[0];
  assert.match(plain(ret.quick), /or the whole program when it is written at the top level/);
  assert.match(detailText(ret), /becomes the program's exit code/);
});

test("review C#: definite assignment, missing return, case and missing names", () => {
  const read = cs("int x;\nConsole.WriteLine(x);").results[1];
  assert.equal(read.state, "malformed"); // CS0165
  assert.match(plain(read.quick), /x has no value yet/);
  assert.equal(cs("int x;\nint y = x + 1;").results[1].state, "malformed");
  assert.equal(cs("class P {\n    static void Main() {\n        int x;\n        Console.WriteLine(x);\n    }\n}").results[3].state, "malformed");
  // Anything that mentions the name in between, or a local function, stops the check.
  for (const src of ["int x;\nif (true) {\n    x = 1;\n}\nConsole.WriteLine(x);", "int n;\nint.TryParse(\"5\", out n);\nConsole.WriteLine(n);", "int x;\nF();\nConsole.WriteLine(x);\nvoid F() {\n    x = 1;\n}"]) {
    assert.notEqual(cs(src).results.find((r) => /WriteLine\(/.test(cs(src).source.slice(r.item.start, r.item.end)))?.state, "malformed", src);
  }
  // CS0161, but not for an empty body still being written, or one that throws or loops forever.
  assert.equal(cs("static int F() {\n    int a = 1;\n}").results[0].state, "malformed");
  for (const src of ["static int F() {\n}", "static int F() {\n    throw new Exception();\n}", "static int F() {\n    while (true) {\n    }\n}"]) {
    assert.equal(cs(src).results[0].state, "recognized", src);
  }
  assert.equal(cs("console.writeline(\"Hi\");").results[0].state, "malformed"); // CS0103
  assert.match(plain(cs("Console.writeline(\"Hi\");").results[0].quick), /write Console\.WriteLine/); // CS0117
  assert.equal(cs("Console.WriteLine \"Hi\";").results[0].state, "malformed"); // CS1002
  assert.match(detailText(cs("{\n    int inner = 1;\n}\nConsole.WriteLine(inner);").results[3]), /inner was declared on line 2, inside a block that ends on line 3/);
  assert.match(detailText(cs("count++;").results[0]), /can't see a declaration of count/);
  assert.notEqual(cs("let x = 5;").results[0].entryId, "csharp.variable-declaration");
  assert.match(plain(cs("let x = 5;").results[0].quick), /resembles JavaScript/);
});

test("review C#: wording of values, operators and output", () => {
  assert.equal(plain(cs("string name = \"Ana\";").results[0].quick), "Creates a text variable called name, with the starting value \"Ana\".");
  assert.doesNotMatch(detailText(cs("int age = 45;").results[0]), /Three levels/);
  const ops = cs("int s = 10;\ns *= 3;\ns /= 2;\ns %= 4;\nstring m = \"Hi\";\nm += \"!\";");
  assert.deepEqual([1, 2, 3, 5].map((i) => plain(ops.results[i].quick)), ["Multiplies s by 3.", "Divides s by 2.", "Replaces s with the remainder after dividing it by 4.", "Adds the text \"!\" to the end of m."]);
  assert.match(detailText(cs("string s = \"5\" + 1;").results[0]), /"5" \+ 1 gives "51"/);
  assert.match(detailText(cs("Console.WriteLine(\"Hi\");").results[0]), /Run shows what the program actually prints/);
  assert.equal(plain(cs("string s = \"abc").results[0].quick), "Still being written: this text value is missing its closing quote.");
  assert.match(plain(cs("foreach (char c in \"hi\") {\n}").results[0].quick), /each character in "hi"/);
});
