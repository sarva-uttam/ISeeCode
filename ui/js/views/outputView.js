// The Output panel: what a run actually printed, kept separate from the
// static explanations. Program output is always plain text (textContent).

import { clear, h } from "./render.js";

// Names a beginner might use that Run deliberately doesn't provide.
const UNAVAILABLE_NAMES = new Set(["setTimeout", "setInterval", "fetch", "document", "window", "alert", "prompt", "confirm", "require", "process", "localStorage", "sessionStorage", "XMLHttpRequest", "navigator", "location"]);

const isPython = (result) => Boolean(result.runtime && result.runtime.id === "pyodide");
const isCSharp = (result) => Boolean(result.runtime && result.runtime.id === "dotnet");
const megabytes = (bytes) => (bytes / 1e6).toFixed(1);

function describePythonResult(result) {
  const f = result.failure || {};
  const at = f.location ? ` on line ${f.location.line}` : "";
  const mb = Math.round((result.limits.memoryMaxPages * 65536) / (1024 * 1024));
  switch (result.status) {
    case "succeeded": return result.output.length ? "Finished." : "Finished. The program printed nothing.";
    case "syntax": return `${f.name || "SyntaxError"}${at}: ${f.message}. Nothing was run.`;
    case "runtime": return f.message ? `${f.name || "Error"}${at}: ${f.message}` : `${f.name || "Error"}${at}.`;
    case "input-unsupported": return `Stopped${at}: this program asks for typed input (input()), which Run can't provide yet. Nothing was typed in for it, so it stopped there.`;
    case "timeout": return f.message === "the sandbox stopped responding"
      ? "Stopped: Python stopped responding, so it is being replaced. Press Run to try again."
      : `Stopped: the program ran for more than ${result.limits.deadlineMs / 1000} seconds. Check for a loop that never ends.`;
    case "memory": return `Stopped: the program used more memory than Run allows (${mb} MB for the Python engine).`;
    case "stack": return f.name === "RecursionError"
      ? `RecursionError${at}: too many nested function calls. Check for a function that keeps calling itself.`
      : "Stopped: too many nested function calls (stack limit). Check for a function that keeps calling itself.";
    case "output-limit": return `Stopped: the program printed more than ${result.limits.outputBytes / 1024} KB. The output below is cut off there.`;
    case "cancelled": return "Stopped by you.";
    case "sandbox-violation": return "Stopped: the program tried to get around Run's sandbox, so it was stopped.";
    case "load-failure": return `Couldn't start the Python runtime: ${f.message}. Nothing was run. Press Run to try again.`;
    default: return "The runner stopped unexpectedly. Press Run to try again.";
  }
}

function pythonHints(result, source) {
  const hints = [];
  const f = result.failure || {};
  if (f.name === "ModuleNotFoundError" || f.name === "ImportError") {
    hints.push("Run includes Python's standard library only. Packages such as requests or numpy can't be installed, and modules that need the network, threads or the browser don't work here.");
  }
  if (result.status === "input-unsupported") {
    hints.push('To try the rest of the program, replace input() with a fixed value for now, for example name = "Ana".');
  }
  if (result.status === "runtime" && f.name === "OSError" && /\b(socket|urllib|http|requests)\b/.test(source)) {
    hints.push("Run has no network access.");
  }
  return hints;
}


// --- C# (Stage 8B) -----------------------------------------------------------

const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
export const diagnosticPlace = (d) => (d.line ? `Line ${d.line}${d.column ? `, column ${d.column}` : ""}` : "No line");

// The fatal message the .NET runtime printed before it stopped, if any. It is
// quoted as the runtime's own report, not interpreted.
function runtimeReport(failure) {
  const lines = (failure && failure.log) || [];
  const line = lines.find((l) => /FATAL|Unhandled Exception|StackOverflow|OutOfMemory/i.test(l)) || lines.find((l) => l.startsWith("[MONO]")) || null;
  return line ? line.split("\n")[0].trim() : null;
}

function describeCSharpResult(result) {
  const f = result.failure || {};
  const l = result.limits;
  const errors = result.diagnostics.filter((d) => d.severity === "error");
  switch (result.status) {
    case "succeeded": return result.output.length ? "Compiled and finished." : "Compiled and finished. The program printed nothing.";
    case "exit-code": return `Compiled and finished with exit code ${result.exitCode} (the value Main returned).`;
    case "compile-error": {
      const n = result.counts && result.counts.errors ? result.counts.errors : errors.length;
      return `Didn't compile: ${plural(n, "error")}. Nothing was run.`;
    }
    case "exception": return `The program stopped with an unhandled exception: ${f.name}${f.message ? `: ${f.message}` : ""}`;
    case "exited": return `The program ended itself by calling Environment.Exit(${result.exitCode != null ? result.exitCode : "…"}).`;
    case "ended": return "The program ended unexpectedly: the .NET runtime stopped before the program finished.";
    case "timeout":
      if (f.message === "the sandbox stopped responding") return "Stopped: C# stopped responding, so it is being restarted. Press Run to try again.";
      return f.phase === "compile"
        ? `Stopped: compiling took more than ${l.compileDeadlineMs / 1000} seconds, so the compiler was stopped. Nothing was run.`
        : `Stopped: the program ran for more than ${l.runDeadlineMs / 1000} seconds. Check for a loop that never ends.`;
    case "too-large": return `Compiled, but the compiled program is larger than Run allows (${l.imageBytes / (1024 * 1024)} MB), so it wasn't run.`;
    case "compiler-failure": return `The C# compiler stopped unexpectedly, so nothing was run. It is being restarted; press Run to try again.`;
    case "output-limit": return `Stopped: the program printed more than ${l.outputBytes / 1024} KB. The output below is cut off there.`;
    case "cancelled": return "Stopped by you.";
    case "sandbox-violation": return "Stopped: the program tried to get around Run's sandbox, so it was stopped.";
    case "load-failure": return `Couldn't start C#: ${f.message}. Nothing was run. Press Run to try again.`;
    default: return "The runner stopped unexpectedly. Press Run to try again.";
  }
}

// Where a missing name usually comes from. Run compiles the program exactly
// as written, so it never adds these; the hint says what to add.
const NAMESPACES = {
  System: ["Console", "Math", "Convert", "Random", "DateTime", "TimeSpan", "Environment", "Exception", "ArgumentException", "InvalidOperationException", "Array", "Int32", "Double", "Char", "String", "StringComparison", "Func", "Action", "Tuple", "Guid"],
  "System.Collections.Generic": ["List", "Dictionary", "HashSet", "Queue", "Stack", "KeyValuePair", "LinkedList", "SortedList", "SortedDictionary"],
  "System.Linq": ["Enumerable"],
  "System.Text": ["StringBuilder", "Encoding"],
  "System.IO": ["File", "Directory", "Path", "StreamReader", "StreamWriter", "StringReader", "StringWriter", "TextReader", "TextWriter"],
  "System.Threading": ["Thread", "Interlocked", "CancellationToken"],
  "System.Threading.Tasks": ["Task", "Parallel"],
};
const NAMESPACE_OF = new Map(Object.entries(NAMESPACES).flatMap(([ns, names]) => names.map((n) => [n, ns])));
const LINQ_METHODS = new Set(["Where", "Select", "OrderBy", "OrderByDescending", "Sum", "Average", "Max", "Min", "Count", "First", "FirstOrDefault", "Last", "Any", "All", "ToList", "ToArray", "Distinct", "Skip", "Take", "Reverse", "Contains", "GroupBy"]);

function csharpHints(result, source) {
  const hints = [];
  const seen = new Set();
  const add = (hint) => {
    if (!seen.has(hint)) {
      seen.add(hint);
      hints.push(hint);
    }
  };
  for (const d of result.diagnostics) {
    if (d.severity !== "error") continue;
    const name = /The (?:type or namespace )?name '([A-Za-z_]\w*)(?:<[^']*>)?' (?:does not exist|could not be found)/.exec(d.message);
    if ((d.id === "CS0103" || d.id === "CS0246") && name && NAMESPACE_OF.has(name[1])) {
      const ns = NAMESPACE_OF.get(name[1]);
      add(`${name[1]} is in the ${ns} namespace. Add "using ${ns};" at the top of the program, or write ${ns}.${name[1]}. Run compiles your code exactly as written and doesn't add using directives for you.`);
    }
    const linq = /does not contain a definition for '(\w+)'/.exec(d.message);
    if (d.id === "CS1061" && linq && LINQ_METHODS.has(linq[1]) && !/using\s+System\.Linq\s*;/.test(source)) {
      add(`${linq[1]} is a LINQ method. Add "using System.Linq;" at the top of the program to use it.`);
    }
    if (d.id === "CS5001") add("A C# program needs a starting point: statements at the top of the file (top-level statements), or a static Main method in a class.");
    if (d.id === "CS0017") add("The program has more than one starting point (more than one Main, or a Main as well as top-level statements). Keep one.");
    if (d.id === "CS8803") add("Top-level statements must come before any class or other type declarations in the file.");
  }
  const f = result.failure || {};
  if (result.status === "exception" && f.name === "System.PlatformNotSupportedException") {
    add("That feature isn't available in the browser version of .NET that Run uses (for example starting a thread, or Console.ReadKey).");
  }
  if (result.status === "exception" && /System\.(Globalization\.)?CultureNotFoundException/.test(f.name || "")) {
    add("Run uses the invariant culture only; named cultures such as \"fr-FR\" aren't included.");
  }
  if (/Console\s*\.\s*(ReadLine|Read|In\b)/.test(source) && result.status !== "compile-error") {
    add("Run doesn't take typed input yet. Standard input is empty, so Console.ReadLine() returns null (end of input) and Console.Read() returns -1. Nothing is typed in for the program.");
  }
  if (result.status === "ended") {
    const report = runtimeReport(f);
    if (report) add(`The .NET runtime reported: ${report}`);
    add("This can happen when a program runs out of stack (for example a function that calls itself without stopping) or out of memory, but Run can't tell which from here.");
  }
  if (result.status === "compiler-failure") add(`The compiler has ${Math.round((result.limits.compilerMaxPages * 65536) / (1024 * 1024))} MB of memory; a very large or deeply nested program can exceed it.`);
  return hints;
}

function csharpDiagnosticList(list) {
  return h("ul", { class: "run-diagnostics" }, ...list.map((d) => h("li", { dataset: { severity: d.severity, id: d.id } },
    h("strong", { text: `${diagnosticPlace(d)}: ` }),
    `${d.severity === "error" ? "error" : "warning"} `,
    h("code", { text: d.id }),
    `: ${d.message}`)));
}

export function describeResult(result) {
  if (isPython(result)) return describePythonResult(result);
  if (isCSharp(result)) return describeCSharpResult(result);
  const f = result.failure || {};
  const at = f.location ? ` on line ${f.location.line}${f.location.column ? `, column ${f.location.column}` : ""}` : "";
  const mb = Math.round((result.limits.memoryMaxPages * 65536) / (1024 * 1024));
  switch (result.status) {
    case "succeeded": return result.output.length ? "Finished." : "Finished. The program printed nothing.";
    case "syntax": return `Syntax error${at}: ${f.message}. Nothing was run.`;
    case "runtime": return `${f.name || "Error"}${at}: ${f.message}`;
    case "timeout": return `Stopped: the program ran for more than ${result.limits.deadlineMs / 1000} seconds. Check for a loop that never ends.`;
    case "memory": return `Stopped: the program used more memory than Run allows (${mb} MB for the JavaScript engine).`;
    case "stack": return "Stopped: too many nested function calls (stack limit). Check for a function that keeps calling itself.";
    case "output-limit": return `Stopped: the program printed more than ${result.limits.outputBytes / 1024} KB. The output below is cut off there.`;
    case "cancelled": return "Stopped by you.";
    case "load-failure": return `Couldn't start the JavaScript runtime: ${f.message}. Nothing was run. Press Run to try again.`;
    default: return "The runner stopped unexpectedly. Press Run to try again.";
  }
}

export function resultHints(result, source = "") {
  if (isPython(result)) return pythonHints(result, source);
  if (isCSharp(result)) return csharpHints(result, source);
  const hints = [];
  const f = result.failure || {};
  const missing = f.name === "ReferenceError" && /^'?([A-Za-z_$][\w$]*)'? is not defined/.exec(f.message || "");
  if (missing && UNAVAILABLE_NAMES.has(missing[1])) {
    hints.push(`${missing[1]} isn't available here. Run supports plain JavaScript with console output; browser features such as the page (document, window), timers, fetch, prompt and modules aren't included.`);
  }
  if (result.status === "syntax" && /^\s*(import|export)\b/m.test(source)) hints.push("Modules (import and export) aren't supported by Run.");
  if (result.pendingJobs) hints.push("Promise callbacks (then, async functions) were not run: Run doesn't support asynchronous JavaScript.");
  return hints;
}

export function createOutputView({ root }) {
  let stale = null;
  let pre = null;
  let status = null;
  let current = "quickjs"; // runtime of the run on screen
  let lifecycleNote = null;

  function reset(...children) {
    clear(root);
    pre = null;
    stale = null;
    status = null;
    lifecycleNote = null;
    root.append(...children);
  }

  return {
    idle({ runnable, label, note = "" }) {
      reset(h("p", { class: "muted", id: "runNote", text: runnable
        ? `Press Run to run this ${label} on your device. Its output will appear here, separate from explanations.${note ? ` ${note}` : ""}`
        : `Running ${label} code is not available yet. Program output will appear here, separate from explanations.` }));
    },

    unavailable(message) {
      reset(
        h("p", { class: "output-unavailable" }, h("strong", { text: "Run is not available. " }), message),
        h("p", { class: "muted small", text: "Nothing was run, so there is no output. See Help for how Explain and Run differ." })
      );
    },

    start({ runtimeId = "quickjs" } = {}) {
      current = runtimeId;
      const nextStatus = h("p", { class: "run-status", id: "runStatus", role: "status", "data-state": "starting", text: "Starting…" });
      const nextStale = h("p", { class: "run-stale", hidden: true, text: "The code has changed since this run. Run again to see the output for the current code." });
      const nextPre = h("pre", { class: "run-output", id: "runOutput", tabindex: "0", "aria-label": "Program output" });
      reset(nextStatus, nextStale, nextPre);
      status = nextStatus;
      stale = nextStale;
      pre = nextPre;
    },

    state(state, info = {}) {
      if (!status) return;
      status.dataset.state = state;
      if (current === "dotnet") {
        if (state === "loading") {
          status.textContent = info.total
            ? `Downloading the C# compiler and .NET runtime (first run only): ${megabytes(info.loaded || 0)} of ${megabytes(info.total)} MB…`
            : "Downloading the C# compiler and .NET runtime (first run only)…";
        } else if (state === "starting") status.textContent = "Starting the C# compiler…";
        else if (state === "compiling") status.textContent = "Compiling…";
        else if (state === "preparing") status.textContent = "Compiled. Preparing a fresh .NET runtime for this run…";
        else status.textContent = "Compiled. Running…";
        return;
      }
      if (current !== "pyodide") {
        status.textContent = state === "loading" ? "Loading the JavaScript runtime (first run only)…" : "Running…";
        return;
      }
      if (state === "loading") {
        status.textContent = info.total
          ? `Downloading the Python runtime (first run only): ${megabytes(info.loaded || 0)} of ${megabytes(info.total)} MB…`
          : "Downloading the Python runtime (first run only)…";
      } else if (state === "starting") status.textContent = "Starting Python…";
      else if (state === "preparing") status.textContent = "Preparing a fresh Python for this run (a few seconds)…";
      else status.textContent = "Running…";
    },

    // After every Python run a fresh interpreter is prepared for the next
    // one: says so until it's ready.
    lifecycle(state) {
      if (!status || current !== "pyodide") return;
      const message = state === "preparing"
        ? "Preparing a fresh Python for the next run (a few seconds). Run will wait for it."
        : state === "ready"
          ? "A fresh Python is ready for the next run."
          : state === "failed"
            ? "Python couldn't be prepared. Press Run to try again."
            : null;
      if (!message) return;
      if (!lifecycleNote) {
        lifecycleNote = h("p", { class: "muted small run-lifecycle", id: "runLifecycle", role: "status" });
        root.append(lifecycleNote);
      }
      lifecycleNote.dataset.state = state;
      lifecycleNote.textContent = message;
    },

    append(stream, text) {
      if (!pre) return;
      const last = pre.lastElementChild;
      if (last && last.dataset.stream === stream) last.textContent += text;
      else pre.append(h("span", { class: `run-${stream}`, dataset: { stream }, text }));
    },

    finish(result, { stale: isStale = false, source = "" } = {}) {
      if (!status) return;
      status.dataset.state = result.status;
      status.textContent = describeResult(result);
      status.classList.toggle("is-problem", result.status !== "succeeded");
      if (pre && !pre.childNodes.length) pre.hidden = true;
      if (isCSharp(result)) {
        const errors = result.diagnostics.filter((d) => d.severity === "error");
        const warnings = result.status === "compile-error" ? result.diagnostics.filter((d) => d.severity === "warning") : result.warnings;
        if (errors.length) root.append(h("p", { class: "small run-diagnostics-title", text: "Compiler errors (from the C# compiler):" }), csharpDiagnosticList(errors));
        if (warnings.length) root.append(h("p", { class: "small run-diagnostics-title", text: result.status === "compile-error" ? "Compiler warnings:" : "Compiler warnings (the program still compiled and ran):" }), csharpDiagnosticList(warnings));
        const f = result.failure || {};
        if (result.status === "exception" && f.frames && f.frames.length) {
          root.append(
            h("p", { class: "small", text: "Where it happened, as reported by .NET (most recent call first):" }),
            h("ul", { class: "run-frames" }, ...f.frames.map((frame) => h("li", {}, h("code", { text: frame }))))
          );
        }
      }
      if (result.output.some((o) => o.stream === "stderr")) {
        root.append(isPython(result) || isCSharp(result)
          ? h("p", { class: "muted small run-legend" }, isCSharp(result) ? "Error output (standard error, such as Console.Error) is shown in italics." : "Error output (standard error, such as tracebacks) is shown in italics.")
          : h("p", { class: "muted small run-legend" }, "Lines from ", h("code", { text: "console.error" }), " and ", h("code", { text: "console.warn" }), " are shown in italics."));
      }
      for (const hint of resultHints(result, source)) root.append(h("p", { class: "run-hint", text: hint }));
      const timing = [result.loadMs != null ? `runtime loaded in ${result.loadMs} ms` : null, result.compileMs != null ? `compiled in ${result.compileMs} ms` : null, result.durationMs != null ? `ran for ${result.durationMs} ms` : null].filter(Boolean).join(" · ");
      if (isCSharp(result)) {
        const programMb = Math.round((result.limits.programMaxPages * 65536) / (1024 * 1024));
        root.append(h("p", { class: "muted small run-meta", text: `Compiled with ${result.runtime.compiler} (${result.runtime.language}) and run on this device with ${result.runtime.version} compiled to WebAssembly, in a fresh runtime used only for this run.${timing ? ` ${timing[0].toUpperCase()}${timing.slice(1)}.` : ""} Limits: ${result.limits.compileDeadlineMs / 1000} s to compile, ${result.limits.runDeadlineMs / 1000} s to run, ${programMb} MB program memory, ${result.limits.outputBytes / 1024} KB output.` }));
        this.markStale(isStale);
        return;
      }
      const mb = Math.round((result.limits.memoryMaxPages * 65536) / (1024 * 1024));
      const ranWith = isPython(result)
        ? `Ran on this device with ${result.runtime.version} (${result.runtime.python} compiled to WebAssembly), in a fresh interpreter used only for this run.`
        : `Ran on this device with ${result.runtime.label} (${result.runtime.version}, ${result.runtime.build} build), not your browser's own JavaScript engine.`;
      root.append(h("p", { class: "muted small run-meta", text: `${ranWith}${timing ? ` ${timing[0].toUpperCase()}${timing.slice(1)}.` : ""} Limits: ${result.limits.deadlineMs / 1000} s, ${mb} MB engine memory, ${result.limits.outputBytes / 1024} KB output.` }));
      if (isPython(result) && result.preparing) this.lifecycle("preparing");
      this.markStale(isStale);
    },

    markStale(isStale) {
      if (stale) stale.hidden = !isStale;
    },
  };
}
