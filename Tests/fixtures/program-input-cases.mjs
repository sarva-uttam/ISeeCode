// Program input (Stage 8C): programs that read standard input, the input
// given before the run, and exactly what each prints. The same cases are
// checked natively (CPython 3.14 and the .NET 10 SDK on Linux, with the input
// redirected from a pipe) by Tests/unit/program-input-native.test.mjs and in
// the browser, with the shipped runtimes, by Tests/e2e/program-input.spec.mjs.
//
// stdout: the program's exact standard output. error: the exception that
// ends the program (Python: its type name; C#: its full type name), or null.

import { getExamples } from "../../ui/js/content/examples.js";

// The Examples menu's input program for a language.
const example = (languageId) => getExamples(languageId).find((e) => e.id === "input").code;

export const PYTHON_INPUT_CASES = [
  { id: "prompt", source: 'name = input("Name? ")\nprint("Hello, " + name)', input: "Ana\n", stdout: "Name? Hello, Ana\n", error: null },
  { id: "two reads", source: "a = input()\nb = input()\nprint(a + \"|\" + b)", input: "one\ntwo\n", stdout: "one|two\n", error: null },
  { id: "no final newline", source: "print(repr(input()))\nprint(repr(input()))", input: "x\ny", stdout: "'x'\n'y'\n", error: null },
  { id: "blank line, then end of input", source: "print(repr(input()))\nprint(repr(input()))", input: "\n", stdout: "''\n", error: "EOFError" },
  { id: "no input at all", source: 'print("before")\nname = input("Name? ")\nprint("after")', input: "", stdout: "before\nName? ", error: "EOFError" },
  { id: "readline keeps the line break; '' at end", source: "import sys\nfor _ in range(4):\n    print(repr(sys.stdin.readline()))", input: "a\n\nb", stdout: "'a\\n'\n'\\n'\n'b'\n''\n", error: null },
  { id: "read() returns the rest", source: "import sys\nfirst = sys.stdin.readline()\nprint(repr(sys.stdin.read()))\nprint(repr(sys.stdin.read()))", input: "l1\nl2\nl3", stdout: "'l2\\nl3'\n''\n", error: null },
  { id: "CR LF is kept as written", source: "import sys\nprint(repr(sys.stdin.readline()))\nprint(repr(input()))", input: "a\r\nb\r\n", stdout: "'a\\r\\n'\n'b\\r'\n", error: null },
  { id: "Unicode", source: "s = input()\nprint(len(s), s.upper())", input: "héllo 😀 ok\n", stdout: "10 HÉLLO 😀 OK\n", error: null },
  { id: "conversion error is the program's", source: 'age = int(input("Age? "))\nprint(age + 1)', input: "twelve\n", stdout: "Age? ", error: "ValueError" },
  { id: "conversion", source: 'age = int(input("Age? "))\nprint(age + 1)', input: "12\n", stdout: "Age? 13\n", error: null },
  { id: "the Examples menu's input program", source: example("python"), input: "Ana\n12\n", stdout: "Name? Age? Hello, Ana\nNext year you will be 13\n", error: null },
  { id: "iterating over sys.stdin", source: "import sys\nfor line in sys.stdin:\n    print(line.rstrip(\"\\n\").upper())", input: "a\nb\n", stdout: "A\nB\n", error: null },
];

export const CSHARP_INPUT_CASES = [
  { id: "prompt", source: 'using System;\n\nConsole.Write("Name? ");\nstring name = Console.ReadLine();\nConsole.WriteLine("Hello, " + name);', input: "Ana\n", stdout: "Name? Hello, Ana\n", error: null },
  { id: "blank line differs from end of input", source: 'using System;\n\nConsole.WriteLine(Console.ReadLine() ?? "null");\nConsole.WriteLine(Console.ReadLine() ?? "null");', input: "\n", stdout: "\nnull\n", error: null },
  { id: "no input at all", source: "using System;\n\nConsole.WriteLine(Console.ReadLine() == null);\nConsole.WriteLine(Console.Read());", input: "", stdout: "True\n-1\n", error: null },
  { id: "no final newline", source: 'using System;\n\nConsole.WriteLine(Console.ReadLine());\nConsole.WriteLine(Console.ReadLine());\nConsole.WriteLine(Console.ReadLine() ?? "null");', input: "x\ny", stdout: "x\ny\nnull\n", error: null },
  { id: "Read returns every character, then -1", source: 'using System;\n\nint c;\nwhile ((c = Console.Read()) != -1) Console.Write(c + " ");\nConsole.WriteLine(c);', input: "a\r\nb", stdout: "97 13 10 98 -1\n", error: null },
  { id: "ReadToEnd returns the rest", source: 'using System;\n\nConsole.ReadLine();\nConsole.WriteLine("[" + Console.In.ReadToEnd() + "]");\nConsole.WriteLine("[" + Console.In.ReadToEnd() + "]");', input: "first\nx\n\ny", stdout: "[x\n\ny]\n[]\n", error: null },
  { id: "ReadLine accepts LF, CR LF and CR", source: 'using System;\n\nstring line;\nwhile ((line = Console.ReadLine()) != null) Console.WriteLine("[" + line + "]");', input: "1\r\n2\n\r\n3\r4", stdout: "[1]\n[2]\n[]\n[3]\n[4]\n", error: null },
  { id: "Unicode", source: 'using System;\n\nstring s = Console.ReadLine();\nConsole.WriteLine(s.Length + " " + s.ToUpperInvariant());', input: "héllo 😀 ok\n", stdout: "11 HÉLLO 😀 OK\n", error: null },
  { id: "parsing a missing line", source: "using System;\n\nint age = int.Parse(Console.ReadLine());\nConsole.WriteLine(age + 1);", input: "", stdout: "", error: "System.ArgumentNullException" },
  { id: "conversion error is the program's", source: 'using System;\n\nConsole.Write("Age? ");\nint age = int.Parse(Console.ReadLine());\nConsole.WriteLine(age + 1);', input: "twelve\n", stdout: "Age? ", error: "System.FormatException" },
  { id: "the Examples menu's input program", source: example("csharp"), input: "Ana\n12\n", stdout: "Name? Age? Hello, Ana\nNext year you will be 13\n", error: null },
  { id: "conversion", source: 'using System;\n\nConsole.Write("Age? ");\nint age = int.Parse(Console.ReadLine());\nConsole.WriteLine(age + 1);', input: "12\n", stdout: "Age? 13\n", error: null },
];

// INTERACTIVE-INPUT: Python programs answered while they run. answers: each
// line typed (Enter sends it with "\n"); end: End input is pressed after the
// last answer. The same text piped to native CPython (the answers, each with
// "\n") must print exactly stdout and end with error, so an answered run
// behaves as the program would with that input (checked natively by
// Tests/unit/program-input-native.test.mjs, in the browser by
// Tests/e2e/python-interactive.spec.mjs).
export const PYTHON_INTERACTIVE_CASES = [
  { id: "two questions, prompts without a line break", source: 'name = input("Name? ")\nprint("Hello,", name)\nage = int(input("Age? "))\nprint("Next year you will be", age + 1)', answers: ["Ana", "12"], end: false, stdout: "Name? Hello, Ana\nAge? Next year you will be 13\n", error: null },
  { id: "a blank line, then end of input", source: "print(repr(input()))\nprint(repr(input()))", answers: [""], end: true, stdout: "''\n", error: "EOFError" },
  { id: "end of input at the first question", source: 'print("before")\nname = input("Name? ")\nprint("after")', answers: [], end: true, stdout: "before\nName? ", error: "EOFError" },
  { id: "Unicode", source: "s = input()\nprint(len(s), s.upper())", answers: ["héllo 😀 ok"], end: false, stdout: "10 HÉLLO 😀 OK\n", error: null },
  { id: "characters, a line and the rest", source: "import sys\nprint(repr(sys.stdin.read(1)))\nprint(repr(sys.stdin.read(2)))\nprint(repr(sys.stdin.readline()))\nprint(repr(sys.stdin.read()))", answers: ["abcdef", "x", "y"], end: true, stdout: "'a'\n'bc'\n'def\\n'\n'x\\ny\\n'\n", error: null },
  { id: "invalid numeric conversion is the program's error", source: 'age = int(input("Age? "))\nprint(age + 1)', answers: ["twelve"], end: false, stdout: "Age? ", error: "ValueError" },
  { id: "iterating over sys.stdin until end of input", source: "import sys\nfor line in sys.stdin:\n    print(line.rstrip(\"\\n\").upper())", answers: ["a", "b"], end: true, stdout: "A\nB\n", error: null },
  { id: "repeated reads until end of input", source: "n = 0\nwhile True:\n    try:\n        input()\n    except EOFError:\n        break\n    n += 1\nprint(n)", answers: ["1", "2", "3"], end: true, stdout: "3\n", error: null },
  { id: "readline keeps the line break, '' at end", source: "import sys\nprint(repr(sys.stdin.readline()))\nprint(repr(sys.stdin.readline()))\nprint(repr(sys.stdin.readline()))", answers: ["a", ""], end: true, stdout: "'a\\n'\n'\\n'\n''\n", error: null },
];
