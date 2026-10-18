// The C# runner used by Run (Stage 8B). One assembly, two roles, each in its
// own worker with its own .NET runtime:
//   - compiler: Roslyn compiles the learner's source text exactly as written
//     (no added using directives, class or Main) against the .NET reference
//     assemblies the sandbox passes in, and returns the compiled program;
//   - program: a fresh runtime loads that program and calls its entry point.
// The sandbox frame, not this code, enforces time, memory and output limits:
// once learner code runs, everything in this worker is untrusted.

using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.InteropServices.JavaScript;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.CSharp;

namespace ISeeCode;

public static partial class Runner
{
    public const LanguageVersion Language = LanguageVersion.CSharp14;
    const int MaxDiagnostics = 50;
    const int MaxMessageChars = 500;
    const int MaxFrames = 20;

    static readonly List<MetadataReference> References = new();
    static byte[] compiledImage;

    public static void Main() { }

    // Provided by the worker: sends program output to the sandbox frame.
    [JSImport("globalThis.iseecodeWrite")]
    internal static partial void SendOutput(string stream, string text);

    // Provided by the worker: the program is exiting through Environment.Exit
    // (or the end of the process), with this exit code.
    [JSImport("globalThis.iseecodeExiting")]
    internal static partial void Exiting(int exitCode);

    [JSExport]
    public static void AddReference(string name, byte[] image) =>
        References.Add(MetadataReference.CreateFromImage(image, filePath: name));

    [JSExport]
    public static string Versions() => JsonSerializer.Serialize(new Dictionary<string, string>
    {
        ["runtime"] = System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
        ["compiler"] = typeof(CSharpCompilation).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion?.Split('+')[0] ?? "",
        ["language"] = LanguageVersionFacts.ToDisplayString(Language),
        ["references"] = References.Count.ToString(),
    });

    // Compiles the learner's source as a console application. Returns JSON:
    // { ok, diagnostics: [{ id, severity, line, column, endLine, endColumn, message }] }.
    // Locations are Roslyn's own (1-based); diagnostics without a source
    // location (for example "no Main method") have line null.
    [JSExport]
    public static string Compile(string source)
    {
        compiledImage = null;
        var tree = CSharpSyntaxTree.ParseText(source, new CSharpParseOptions(Language), path: "Program.cs", encoding: Encoding.UTF8);
        var options = new CSharpCompilationOptions(OutputKind.ConsoleApplication)
            .WithOptimizationLevel(OptimizationLevel.Release)
            .WithAllowUnsafe(false)
            .WithConcurrentBuild(false)
            .WithDeterministic(true)
            .WithNullableContextOptions(NullableContextOptions.Disable)
            .WithWarningLevel(9999);
        var compilation = CSharpCompilation.Create("Program", new[] { tree }, References, options);
        // No debug symbols: Roslyn's symbol writer blocks on a task, which
        // this single-threaded runtime refuses, and the runtime doesn't use
        // symbols for line numbers in stack traces anyway.
        using var image = new MemoryStream();
        var result = compilation.Emit(image);
        var diagnostics = result.Diagnostics
            .Where(d => d.Severity == DiagnosticSeverity.Error || (d.Severity == DiagnosticSeverity.Warning && !d.IsSuppressed))
            .OrderBy(d => d.Severity == DiagnosticSeverity.Error ? 0 : 1)
            .ThenBy(d => d.Location.SourceSpan.Start)
            .Take(MaxDiagnostics)
            .Select(d =>
            {
                var inSource = d.Location.IsInSource;
                var span = d.Location.GetLineSpan();
                return new Dictionary<string, object>
                {
                    ["id"] = d.Id,
                    ["severity"] = d.Severity == DiagnosticSeverity.Error ? "error" : "warning",
                    ["line"] = inSource ? span.StartLinePosition.Line + 1 : null,
                    ["column"] = inSource ? span.StartLinePosition.Character + 1 : null,
                    ["endLine"] = inSource ? span.EndLinePosition.Line + 1 : null,
                    ["endColumn"] = inSource ? span.EndLinePosition.Character + 1 : null,
                    ["message"] = Truncate(d.GetMessage(System.Globalization.CultureInfo.InvariantCulture), MaxMessageChars),
                };
            })
            .ToArray();
        if (result.Success)
        {
            compiledImage = image.ToArray();
        }
        return JsonSerializer.Serialize(new Dictionary<string, object>
        {
            ["ok"] = result.Success,
            ["diagnostics"] = diagnostics,
            ["errorCount"] = result.Diagnostics.Count(d => d.Severity == DiagnosticSeverity.Error),
            ["warningCount"] = result.Diagnostics.Count(d => d.Severity == DiagnosticSeverity.Warning && !d.IsSuppressed),
        });
    }

    [JSExport]
    public static byte[] CompiledImage() => compiledImage;

    // Sends output to the frame as it is written: every Write call is one
    // message, so output printed just before a program hangs isn't lost.
    // The frame counts and caps it; nothing here is trusted for that.
    sealed class FrameWriter : TextWriter
    {
        const int Chunk = 4096;
        readonly string stream;
        public FrameWriter(string stream) { this.stream = stream; }
        public override Encoding Encoding => Encoding.UTF8;
        public override void Write(char value) => Send(value.ToString());
        public override void Write(string value) { if (!string.IsNullOrEmpty(value)) Send(value); }
        public override void Write(char[] buffer, int index, int count) { if (count > 0) Send(new string(buffer, index, count)); }
        public override void WriteLine(string value) => Send((value ?? "") + new string(CoreNewLine));
        void Send(string text)
        {
            for (var i = 0; i < text.Length; i += Chunk) SendOutput(stream, text.Substring(i, Math.Min(Chunk, text.Length - i)));
        }
    }

    // Standard input: the program input given before the run, read as text
    // (Stage 8C). It behaves like a StringReader over that text, which is
    // what Console.In is when input is redirected from a file: ReadLine ends
    // a line at "\n", "\r" or "\r\n" and returns null at end of input,
    // Read returns each character (line breaks included) and -1 at end of
    // input. It also notes whether a read found end of input, which the
    // Output panel uses to explain a failure (a diagnostic only).
    sealed class ProgramInput : TextReader
    {
        readonly StringReader reader;
        public bool ReadPastEnd;
        public ProgramInput(string text) { reader = new StringReader(text); }
        public override int Peek() => reader.Peek();
        public override int Read() { var c = reader.Read(); if (c < 0) ReadPastEnd = true; return c; }
        public override int Read(char[] buffer, int index, int count) { var n = reader.Read(buffer, index, count); if (n == 0 && count > 0) ReadPastEnd = true; return n; }
        public override int Read(Span<char> buffer) { var n = reader.Read(buffer); if (n == 0 && buffer.Length > 0) ReadPastEnd = true; return n; }
        public override string ReadLine() { var line = reader.ReadLine(); if (line == null) ReadPastEnd = true; return line; }
        public override string ReadToEnd() => reader.ReadToEnd();
    }

    // Runs a compiled program once, with input as its standard input.
    // Returns JSON: { status: "returned" | "exception", exitCode,
    // exception: { type, message, frames }, endOfInput }.
    [JSExport]
    public static async Task<string> Run(byte[] image, string input)
    {
        Console.SetOut(new FrameWriter("stdout"));
        Console.SetError(new FrameWriter("stderr"));
        var stdin = new ProgramInput(input ?? "");
        Console.SetIn(stdin);
        AppDomain.CurrentDomain.ProcessExit += (_, _) => Exiting(Environment.ExitCode);
        var exitCode = 0;
        try
        {
            var assembly = Assembly.Load(image);
            var entry = assembly.EntryPoint ?? throw new InvalidOperationException("the compiled program has no entry point");
            // An async Main or top-level await compiles to a synthesized
            // <Main> that blocks on the task, which this single-threaded
            // runtime can't do; call the async method and await it instead.
            if (entry.Name == "<Main>")
            {
                var asyncMain = entry.DeclaringType.GetMethods(BindingFlags.Static | BindingFlags.Public | BindingFlags.NonPublic)
                    .FirstOrDefault(m => m != entry && (m.Name == "<Main>$" || m.Name == "Main") && typeof(Task).IsAssignableFrom(m.ReturnType)
                        && m.GetParameters().Length == entry.GetParameters().Length);
                if (asyncMain != null) entry = asyncMain;
            }
            var args = entry.GetParameters().Length == 0 ? null : new object[] { Array.Empty<string>() };
            object returned;
            try
            {
                returned = entry.Invoke(null, BindingFlags.DoNotWrapExceptions, null, args, null);
            }
            catch (Exception e)
            {
                return Failure(e, stdin.ReadPastEnd);
            }
            if (returned is Task task)
            {
                try
                {
                    await task;
                }
                catch (Exception e)
                {
                    return Failure(e, stdin.ReadPastEnd);
                }
                if (task.GetType().GetProperty("Result") is PropertyInfo p && p.PropertyType == typeof(int)) returned = p.GetValue(task);
            }
            if (returned is int code) exitCode = code;
        }
        finally
        {
            Console.Out.Flush();
            Console.Error.Flush();
        }
        return JsonSerializer.Serialize(new Dictionary<string, object> { ["status"] = "returned", ["exitCode"] = exitCode, ["endOfInput"] = stdin.ReadPastEnd });
    }

    static string Failure(Exception e, bool endOfInput)
    {
        Console.Out.Flush();
        Console.Error.Flush();
        // Frames as the runtime reports them, up to the point where the
        // runner called the program. The runtime reports no line numbers
        // (there are no debug symbols), and none are added here.
        var frames = (e.StackTrace ?? "").Split('\n')
            .Select(l => l.TrimEnd('\r'))
            .TakeWhile(l => !l.TrimStart().StartsWith("at System.Reflection.", StringComparison.Ordinal) && !l.TrimStart().StartsWith("at ISeeCode.", StringComparison.Ordinal))
            .Where(l => l.Trim().Length > 0)
            .Take(MaxFrames)
            .Select(l => Truncate(l.Trim(), 300))
            .ToArray();
        return JsonSerializer.Serialize(new Dictionary<string, object>
        {
            ["status"] = "exception",
            ["exception"] = new Dictionary<string, object>
            {
                ["type"] = Truncate(e.GetType().FullName ?? "Exception", 200),
                ["message"] = Truncate(e.Message ?? "", MaxMessageChars),
                ["frames"] = frames,
            },
            ["endOfInput"] = endOfInput,
        });
    }

    static string Truncate(string s, int max) => s.Length <= max ? s : s.Substring(0, max);
}
