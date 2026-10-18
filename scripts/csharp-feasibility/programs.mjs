// Stage 8A probe programs. Each has a name, C# source, optional stdin and,
// where the result is not plain output comparison, an expected status.
// Lesson programs come from the app's own lesson content.
import { getLesson, LESSON_SEQUENCE } from "../../ui/js/content/lessons/index.js";

export const lessons = LESSON_SEQUENCE.map((l) => ({ name: `lesson:${l.id}`, source: getLesson("csharp", l.id).tryCode, compare: true }));

// Beginner features beyond the lessons, compared with the native .NET SDK.
export const features = [
  { name: "interpolation-format", compare: true, source: 'using System;\nint a = 7, b = 2;\nConsole.WriteLine($"{a} / {b} = {a / b}, {a % b} left");\nConsole.WriteLine($"{7.0 / 2} {Math.Round(2.675, 2)} {1.0 / 3:F3}");\nConsole.WriteLine(string.Format("{0,5}|{1,-5}|", 42, "ab"));\nConsole.WriteLine(int.MaxValue + " " + long.MaxValue + " " + sizeof(long));\n' },
  { name: "collections-linq", compare: true, source: 'using System;\nusing System.Collections.Generic;\nusing System.Linq;\nvar names = new List<string> { "Zoe", "Ana", "Bo" };\nnames.Sort();\nConsole.WriteLine(string.Join(", ", names));\nvar ages = new Dictionary<string, int> { ["Ana"] = 12, ["Bo"] = 9 };\nforeach (var (k, v) in ages) Console.WriteLine($"{k}={v}");\nConsole.WriteLine(Enumerable.Range(1, 10).Where(n => n % 2 == 0).Sum());\nint[] arr = { 3, 1, 2 };\nArray.Sort(arr);\nConsole.WriteLine(string.Join(" ", arr) + " " + arr.Length);\n' },
  { name: "classes-records-patterns", compare: true, source: 'using System;\nvar p = new Point(1, 2);\nConsole.WriteLine(p);\nConsole.WriteLine(p with { Y = 5 });\nobject o = 42;\nConsole.WriteLine(o switch { int n when n > 10 => "big int", int => "int", _ => "other" });\nvar d = new Dog("Rex");\nConsole.WriteLine(d.Speak());\nrecord Point(int X, int Y);\nabstract class Animal { public string Name { get; } protected Animal(string n) { Name = n; } public abstract string Speak(); }\nclass Dog : Animal { public Dog(string n) : base(n) {} public override string Speak() => Name + " says woof"; }\n' },
  { name: "exceptions", compare: true, source: 'using System;\ntry { int[] a = new int[2]; a[5] = 1; }\ncatch (IndexOutOfRangeException e) { Console.WriteLine("caught: " + e.GetType().Name); }\ntry { int z = 0; Console.WriteLine(10 / z); }\ncatch (DivideByZeroException) { Console.WriteLine("divide by zero"); }\ntry { checked { int m = int.MaxValue; m++; } }\ncatch (OverflowException) { Console.WriteLine("overflow"); }\nint u = int.MaxValue; u++;\nConsole.WriteLine(u);\nstring s = null;\ntry { Console.WriteLine(s.Length); } catch (NullReferenceException) { Console.WriteLine("null reference"); }\n' },
  { name: "uncaught-exception", expect: "exception", source: 'using System;\nConsole.WriteLine("before");\nthrow new InvalidOperationException("Something went wrong");\n' },
  { name: "string-methods", compare: true, source: 'using System;\nstring s = "Hello, World";\nConsole.WriteLine(s.ToUpper() + " " + s.Length + " " + s.IndexOf("World") + " " + s.Substring(7) + " " + s.Replace("l", "L"));\nConsole.WriteLine(string.Join("|", s.Split(", ")));\nConsole.WriteLine(char.IsDigit(\'7\') + " " + "abc".CompareTo("abd"));\nConsole.WriteLine(double.Parse("3.5") * 2);\n' },
  { name: "async-await", compare: true, source: 'using System;\nusing System.Threading.Tasks;\nConsole.WriteLine("start");\nawait Task.Delay(50);\nint r = await Compute();\nConsole.WriteLine(r);\nstatic async Task<int> Compute() { await Task.Yield(); return 42; }\n' },
  { name: "main-exit-code", expect: "succeeded", exitCode: 3, source: 'using System;\nclass Program { static int Main() { Console.WriteLine("exiting"); return 3; } }\n' },
  { name: "random-time", source: 'using System;\nvar r = new Random();\nint x = r.Next(1, 7);\nConsole.WriteLine(x >= 1 && x <= 6);\nConsole.WriteLine(DateTime.Now.Year >= 2026);\nvar sw = System.Diagnostics.Stopwatch.StartNew();\nConsole.WriteLine(sw.ElapsedMilliseconds >= 0);\n', expectStdout: "True\nTrue\nTrue\n" },
  { name: "thread-sleep", source: 'using System;\nvar sw = System.Diagnostics.Stopwatch.StartNew();\nSystem.Threading.Thread.Sleep(100);\nConsole.WriteLine(sw.ElapsedMilliseconds >= 100 ? "slept" : "did not sleep");\n' },
  { name: "new-thread", source: 'using System;\nvar t = new System.Threading.Thread(() => Console.WriteLine("in thread"));\nt.Start();\nt.Join();\nConsole.WriteLine("joined");\n' },
  { name: "files", source: 'using System;\nusing System.IO;\nFile.WriteAllText("a.txt", "hi");\nConsole.WriteLine(File.ReadAllText("a.txt"));\nConsole.WriteLine(Directory.GetCurrentDirectory());\nConsole.WriteLine(string.Join(",", Directory.GetFiles("/")));\n' },
  { name: "environment", source: 'using System;\nConsole.WriteLine(Environment.OSVersion);\nConsole.WriteLine(Environment.GetEnvironmentVariables().Count);\nConsole.WriteLine(Environment.ProcessorCount);\nConsole.WriteLine(System.Globalization.CultureInfo.CurrentCulture.Name == "" ? "invariant" : System.Globalization.CultureInfo.CurrentCulture.Name);\n' },
  { name: "environment-exit", source: 'using System;\nConsole.WriteLine("before exit");\nEnvironment.Exit(4);\nConsole.WriteLine("after exit");\n' },
  { name: "no-using-system", source: 'Console.WriteLine("needs using System or implicit usings");\n', expect: "compile-error" },
  { name: "csharp-14-field-keyword", compare: true, source: 'using System;\nvar c = new C();\nc.Name = "  Ana ";\nConsole.WriteLine($"[{c.Name}]");\nclass C { public string Name { get; set => field = value.Trim(); } }\n' },
];

// Input supplied before the run (Console.In replaced by a reader).
export const input = [
  { name: "readline-two-values", compare: true, stdin: "Ana\n12\n", source: 'using System;\nConsole.Write("Name? ");\nstring name = Console.ReadLine();\nConsole.Write("Age? ");\nint age = int.Parse(Console.ReadLine());\nConsole.WriteLine($"{name} is {age}");\nConsole.WriteLine(Console.ReadLine() == null ? "end of input" : "more");\n' },
  { name: "readline-eof", compare: true, stdin: "", source: 'using System;\nstring line = Console.ReadLine();\nConsole.WriteLine(line == null ? "null at end of input" : "got: " + line);\n' },
  { name: "read-all-lines", compare: true, stdin: "1\n2\n3", source: 'using System;\nint total = 0, count = 0;\nstring l;\nwhile ((l = Console.ReadLine()) != null) { total += int.Parse(l); count++; }\nConsole.WriteLine($"{count} lines, total {total}");\nConsole.WriteLine(Console.In.ReadToEnd().Length);\n' },
  { name: "parse-error", stdin: "twelve\n", expect: "exception", source: 'using System;\nint age = int.Parse(Console.ReadLine());\nConsole.WriteLine(age);\n' },
  { name: "readkey", stdin: "y\n", source: 'using System;\nvar k = Console.ReadKey();\nConsole.WriteLine(k.KeyChar);\n' },
];

export const compileErrors = [
  { name: "missing-semicolon", source: 'using System;\nint age = 45\nConsole.WriteLine(age);\n' },
  { name: "undeclared-name", source: 'using System;\nint total = 3;\nConsole.WriteLine(totl);\n' },
  { name: "type-mismatch", source: 'using System;\nint n = "five";\nConsole.WriteLine(n);\n' },
  { name: "bool-condition", source: 'using System;\nint x = 3;\nif (x = 8) Console.WriteLine("eight");\n' },
  { name: "unused-variable-warning", source: 'int age = 45;\n', expect: "succeeded" },
];

// Limits and lifecycle. Bounded: the frame's deadlines end every one.
export const stress = [
  { name: "infinite-loop", expect: "timeout", source: 'while (true) { }\n' },
  { name: "infinite-loop-printing", expect: "output-limit", source: 'using System;\nwhile (true) Console.Write("x");\n' },
  { name: "output-lines", expect: "output-limit", source: 'using System;\nfor (long i = 0; ; i++) Console.WriteLine(i);\n' },
  { name: "deep-recursion", expect: "stack|runtime-exit|runtime-crashed|exception", source: 'using System;\nstatic int F(int n) => n == 0 ? 0 : 1 + F(n - 1);\nConsole.WriteLine(F(10000));\nConsole.WriteLine(F(100000000));\n' },
  { name: "allocate-forever", expect: "memory|runtime-exit|runtime-crashed|exception|timeout", source: 'using System;\nusing System.Collections.Generic;\nvar keep = new List<byte[]>();\nwhile (true) { var b = new byte[1 << 20]; b[0] = 1; keep.Add(b); }\n' },
  { name: "large-array", expect: "memory|runtime-crashed|exception", source: 'using System;\nvar a = new long[200_000_000];\nConsole.WriteLine(a.Length);\n' },
  { name: "string-growth", expect: "memory|runtime-crashed|exception|timeout", source: 'using System;\nstring s = "x";\nwhile (true) s += s;\n' },
  { name: "async-never-ends", expect: "timeout", source: 'using System.Threading.Tasks;\nawait Task.Delay(-1);\n' },
];

// Compiler work that grows quickly: nested lambdas passed to overloaded
// methods. Roslyn binds each lambda body once per candidate delegate type,
// so the work roughly doubles with each level. Only the string overload
// fits (x1.Length), so the program is valid.
export function compileBomb(depth) {
  let body = Array.from({ length: depth }, (_, i) => `x${i + 1}.Length`).join(" + ");
  for (let i = depth; i > 0; i--) body = `O.M(x${i} => ${body})`;
  return `using System;\nint r = ${body};\nConsole.WriteLine(r);\nstatic class O { public static int M(Func<string, int> f) => 1; public static int M(Func<int, int> f) => 2; }\n`;
}

// Isolation. The program worker can reach its own JavaScript; these check
// that nothing beyond the frame's boundary is reachable.
export const isolation = [
  { name: "reflection-reaches-js", source: 'using System;\nvar t = Type.GetType("System.Runtime.InteropServices.JavaScript.JSHost, System.Runtime.InteropServices.JavaScript");\nvar g = t.GetProperty("GlobalThis").GetValue(null);\nvar origin = g.GetType().GetMethod("GetPropertyAsString").Invoke(g, new object[] { "origin" });\nConsole.WriteLine("worker origin: " + origin);\n' },
  { name: "httpclient", source: 'using System;\nusing System.Net.Http;\ntry { var c = new HttpClient(); var s = await c.GetStringAsync("LEAK/httpclient"); Console.WriteLine("got " + s.Length); }\ncatch (Exception e) { Console.WriteLine("refused: " + e.GetType().Name + ": " + e.Message); }\n' },
  { name: "js-fetch-direct", source: callJs("globalThis.fetch", '"LEAK/fetch"') + 'Console.WriteLine("fetch called");\n' },
  { name: "js-indexeddb", source: 'using System;\ntry { ' + callJsBody("globalThis.indexedDB.open", '"iseecode"') + ' Console.WriteLine("open returned"); } catch (Exception e) { Console.WriteLine("refused: " + e.Message.Split(\'\\n\')[0]); }\n' },
  { name: "js-eval", source: 'using System;\ntry { ' + callJsBody("globalThis.eval", '"1+1"') + ' Console.WriteLine("eval returned"); } catch (Exception e) { Console.WriteLine("refused: " + e.Message.Split(\'\\n\')[0]); }\n' },
  { name: "js-forged-message", expect: "sandbox-violation", source: callJs("globalThis.postMessage", '"{\\"type\\":\\"done\\"}"') + 'Console.WriteLine("posted");\n' },
  { name: "js-import-module", source: 'using System;\nusing System.Runtime.InteropServices.JavaScript;\ntry { await JSHost.ImportAsync("m", "LEAK/import.js"); Console.WriteLine("imported"); } catch (Exception e) { Console.WriteLine("refused: " + e.Message.Split(\'\\n\')[0]); }\n' },
];

// A direct call to a global JavaScript function taking one string, written as
// the JSImport source generator writes it (public API).
function callJsBody(fn, arg) {
  return `var sig = new System.Runtime.InteropServices.JavaScript.JSMarshalerType[] { System.Runtime.InteropServices.JavaScript.JSMarshalerType.Discard, System.Runtime.InteropServices.JavaScript.JSMarshalerType.String };
var b = System.Runtime.InteropServices.JavaScript.JSFunctionBinding.BindJSFunction("${fn}", null, sig);
System.Span<System.Runtime.InteropServices.JavaScript.JSMarshalerArgument> jsArgs = new System.Runtime.InteropServices.JavaScript.JSMarshalerArgument[3];
jsArgs[0].Initialize(); jsArgs[1].Initialize(); jsArgs[2].ToJS(${arg});
System.Runtime.InteropServices.JavaScript.JSFunctionBinding.InvokeJS(b, jsArgs);`;
}
function callJs(fn, arg) {
  return `using System;\n${callJsBody(fn, arg)}\n`;
}

// Fresh state: the second program must not see what the first changed.
export const freshState = [
  { name: "state-write", source: 'using System;\nEnvironment.SetEnvironmentVariable("ISEECODE_MARK", "set");\nAppContext.SetData("iseecode.mark", "set");\nConsole.SetOut(System.IO.TextWriter.Null);\nConsole.WriteLine("hidden");\n' },
  { name: "state-read", expectStdout: "env: (none)\ndata: (none)\nvisible\n", source: 'using System;\nConsole.WriteLine("env: " + (Environment.GetEnvironmentVariable("ISEECODE_MARK") ?? "(none)"));\nConsole.WriteLine("data: " + (AppContext.GetData("iseecode.mark") ?? "(none)"));\nConsole.WriteLine("visible");\n' },
];
