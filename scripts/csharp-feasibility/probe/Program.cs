using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Loader;
using System.Text;
using System.Text.Json;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;

// Disposable Stage 8A probe. Not production code.
public static partial class Probe
{
    static readonly List<MetadataReference> Refs = new();
    static byte[] Image;

    public static void Main() { }

    [JSImport("globalThis.iscOut")]
    internal static partial void Out(string stream, string text);

    [JSExport]
    public static void AddReference(string name, byte[] bytes) =>
        Refs.Add(MetadataReference.CreateFromImage(bytes, filePath: name));

    [JSExport]
    public static string Versions() => JsonSerializer.Serialize(new
    {
        runtime = Environment.Version.ToString(),
        framework = System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
        roslyn = typeof(CSharpCompilation).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion,
        langMax = LanguageVersionFacts.ToDisplayString(LanguageVersion.Latest.MapSpecifiedToEffectiveVersion()),
        os = System.Runtime.InteropServices.RuntimeInformation.OSDescription,
    });

    [JSExport]
    public static string Compile(string source, string langVersion)
    {
        var sw = System.Diagnostics.Stopwatch.StartNew();
        LanguageVersionFacts.TryParse(langVersion, out var lv);
        var tree = CSharpSyntaxTree.ParseText(source, new CSharpParseOptions(lv), path: "Program.cs");
        var comp = CSharpCompilation.Create("learner", new[] { tree }, Refs,
            new CSharpCompilationOptions(OutputKind.ConsoleApplication, optimizationLevel: OptimizationLevel.Release,
                allowUnsafe: false, concurrentBuild: false, deterministic: true));
        using var ms = new MemoryStream();
        var result = comp.Emit(ms);
        Image = result.Success ? ms.ToArray() : null;
        var diags = result.Diagnostics.Where(d => d.Severity >= DiagnosticSeverity.Warning).Take(20).Select(d =>
        {
            var span = d.Location.GetLineSpan();
            return new { id = d.Id, severity = d.Severity.ToString(), line = span.StartLinePosition.Line + 1, column = span.StartLinePosition.Character + 1, message = d.GetMessage() };
        }).ToArray();
        return JsonSerializer.Serialize(new { ok = result.Success, ms = sw.ElapsedMilliseconds, bytes = Image?.Length ?? 0, diagnostics = diags });
    }

    sealed class JsWriter : TextWriter
    {
        readonly string stream; readonly StringBuilder buf = new();
        public JsWriter(string s) { stream = s; }
        public override Encoding Encoding => Encoding.UTF8;
        public override void Write(char c) { buf.Append(c); if (c == '\n' || buf.Length >= 1024) Flush(); }
        public override void Write(string s) { if (s == null) return; buf.Append(s); if (buf.Length >= 1024 || s.Contains('\n')) Flush(); }
        public override void Flush() { if (buf.Length > 0) { Out(stream, buf.ToString()); buf.Clear(); } }
    }

    [JSExport]
    public static byte[] GetImage() => Image;

    [JSExport]
    public static void SetImage(byte[] image) => Image = image;

    [JSExport]
    public static async System.Threading.Tasks.Task<string> Run(string stdin)
    {
        if (Image == null) return "{\"status\":\"no-image\"}";
        var sw = System.Diagnostics.Stopwatch.StartNew();
        var outW = new JsWriter("stdout"); var errW = new JsWriter("stderr");
        Console.SetOut(outW); Console.SetError(errW);
        Console.SetIn(stdin == null ? TextReader.Null : new StringReader(stdin));
        var alc = new AssemblyLoadContext("learner", isCollectible: true);
        string status = "ok", detail = null; int exitCode = 0;
        try
        {
            var asm = alc.LoadFromStream(new MemoryStream(Image));
            var entry = asm.EntryPoint;
            // An async Main (or top-level await) compiles to a synthesized
            // <Main> that blocks on the task, which this single-threaded
            // runtime refuses ("Cannot wait on monitors"). Call the async
            // method itself and await it instead.
            if (entry.Name == "<Main>")
            {
                var asyncMain = entry.DeclaringType.GetMethods(BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic)
                    .FirstOrDefault(m => m != entry && (m.Name == "<Main>$" || m.Name == "Main") && typeof(System.Threading.Tasks.Task).IsAssignableFrom(m.ReturnType));
                if (asyncMain != null) entry = asyncMain;
            }
            var args = entry.GetParameters().Length == 0 ? null : new object[] { Array.Empty<string>() };
            var r = entry.Invoke(null, args);
            if (r is System.Threading.Tasks.Task t)
            {
                await t;
                var p = t.GetType().GetProperty("Result");
                if (p != null && p.PropertyType == typeof(int)) r = p.GetValue(t);
            }
            if (r is int code) exitCode = code;
        }
        catch (Exception e)
        {
            var inner = e is TargetInvocationException && e.InnerException != null ? e.InnerException : e;
            status = inner is InsufficientExecutionStackException || inner is StackOverflowException ? "stack" : inner is OutOfMemoryException ? "memory" : "exception";
            detail = inner.GetType().FullName + ": " + inner.Message + "\n" + string.Join("\n", (inner.StackTrace ?? "").Split('\n').Take(6));
        }
        finally { outW.Flush(); errW.Flush(); alc.Unload(); }
        return JsonSerializer.Serialize(new { status, exitCode, detail, ms = sw.ElapsedMilliseconds });
    }
}
