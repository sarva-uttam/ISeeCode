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
    case "input-refused": return `Not run: ${f.message}.`;
    case "input-timeout": return `Stopped: the program waited ${Math.round(result.limits.inputIdleMs / 60000)} minutes for an answer, so it was stopped.`;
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
  // input() found end of input: the program asked for more lines than the
  // program input has (Python raises EOFError; ISeeCode doesn't invent one).
  if (result.status === "runtime" && f.name === "EOFError") {
    hints.push(result.interactive
      ? "The program asked for more input after you pressed End input. input() reads one line each time; once the input has ended, it raises EOFError."
      : "The program asked for more input than the Program input box holds. input() reads one line each time; when the text has ended, it raises EOFError. Add a line for each input() call, then run again.");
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
    case "input-refused": return `Not run: ${f.message}.`;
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
  if (result.status === "exception" && f.name === "System.PlatformNotSupportedException" && !/Console\s*\.\s*ReadKey\b/.test(source)) {
    add("That feature isn't available in the browser version of .NET that Run uses (for example starting a thread, or Console.ReadKey).");
  }
  if (result.status === "exception" && /System\.(Globalization\.)?CultureNotFoundException/.test(f.name || "")) {
    add("Run uses the invariant culture only; named cultures such as \"fr-FR\" aren't included.");
  }
  // A read found end of input before the exception: usually the program
  // used a missing line (Console.ReadLine() returned null).
  if (result.status === "exception" && result.endOfInput) {
    add("The program read past the end of its input: after the last line of the Program input box, Console.ReadLine() returns null and Console.Read() returns -1. Add the lines the program needs, or check for null before using a line.");
  }
  if (result.status === "exception" && f.name === "System.PlatformNotSupportedException" && /Console\s*\.\s*ReadKey\b/.test(source)) {
    add("Console.ReadKey() waits for a key press, which Run can't provide: input is given before the program runs. Use Console.ReadLine() to read a line of the Program input instead.");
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

// What the program was given as input (Stage 8C). The output shows only what
// the program printed, so the input isn't repeated there.
export function describeInput(input) {
  if (input == null) return null;
  if (input === "") return "Program input: none. A program that reads input finds end of input at once.";
  const lines = input.split("\n");
  const unterminated = !input.endsWith("\n");
  if (!unterminated) lines.pop();
  const bytes = new TextEncoder().encode(input).length;
  const count = `${lines.length} ${lines.length === 1 ? "line" : "lines"}`;
  return `Program input: ${count} (${bytes} ${bytes === 1 ? "byte" : "bytes"})${unterminated ? ", with no line break at the end" : ""}, given before the run. The output shows only what the program printed, not the input.`;
}

// Interactive input (INTERACTIVE-INPUT): what was answered while it ran.
function describeAnswers(answers) {
  if (!answers || (!answers.count && !answers.ended)) return null;
  const count = `${answers.count} ${answers.count === 1 ? "answer" : "answers"}`;
  return `You gave ${count} while the program ran${answers.ended ? ", then ended the input" : ""}. Your answers are shown in bold in the output; they are not part of what the program printed.`;
}

const ANSWER_REFUSALS = {
  "too-large": (limit) => `This answer would take the run over its input limit (${limit / 1024} KiB for all answers together). Shorten it, or press End input.`,
  "not-text": () => "This answer contains a broken character that can't be given to a program as text. Retype it.",
  "not-a-line": () => "Send one line at a time.",
  stale: () => "This question has ended, so the answer wasn't sent.",
};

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

// onSummary(text, { problem, stale }): a one-line summary of the output on
// screen, for the Output drawer's header while it is collapsed
// (FRONTEND-FINAL-A). The full text is always in the drawer itself.
// idPrefix: put before every id this view creates, so more than one view
// can be on the page (the lessons' inline practice, R6). staleText: one
// message for an out-of-date result, in place of the workspace's own.
export function createOutputView({ root, onSummary = () => {}, idPrefix = "", staleText = null }) {
  let stale = null;
  let pre = null;
  let status = null;
  let current = "quickjs"; // runtime of the run on screen
  let lifecycleNote = null;
  // Interactive input: the answer form (one per run, reused for each
  // question), the open question, and what was answered.
  let console_ = null;
  let answers = { count: 0, ended: false };

  function summarize(text = status ? status.textContent : "", problem = Boolean(status && status.classList.contains("is-problem"))) {
    onSummary(text, { problem, stale: Boolean(stale && !stale.hidden) });
  }

  function reset(...children) {
    clear(root);
    pre = null;
    stale = null;
    status = null;
    lifecycleNote = null;
    console_ = null;
    answers = { count: 0, ended: false };
    root.append(...children);
  }

  // An answer the program received, shown after the output so far: bold and
  // in the link colour (not colour alone), never mistaken for output.
  function echo(text, ended) {
    if (!pre) return;
    pre.hidden = false;
    pre.append(ended ? h("span", { class: "run-answer-end", dataset: { stream: "stdin" }, text: "(end of input)\n" }) : h("span", { class: "run-answer-echo", dataset: { stream: "stdin" }, text: `${text}\n` }));
  }

  // The answer form: a labelled one-line field, Send (or Enter) and End
  // input, under the output. Read-only between questions, so focus stays put.
  function buildConsole() {
    const field = h("input", { type: "text", id: `${idPrefix}runAnswer`, class: "run-answer-input", autocomplete: "off", autocapitalize: "off", spellcheck: "false", enterkeyhint: "send", "aria-describedby": `${idPrefix}runAnswerHelp ${idPrefix}runAnswerProblem` });
    const send = h("button", { type: "submit", class: "primary-btn run-answer-send", text: "Send" });
    const end = h("button", { type: "button", class: "secondary-btn run-answer-end-btn", text: "End input" });
    const problem = h("p", { class: "run-answer-problem", id: `${idPrefix}runAnswerProblem`, role: "status" });
    const form = h(
      "form",
      { class: "run-answer", "aria-label": "Answer the program" },
      h("label", { class: "run-answer-label", for: `${idPrefix}runAnswer`, text: "Your answer" }),
      h("div", { class: "run-answer-row" }, field, send, end),
      h("p", { class: "muted small run-answer-help", id: `${idPrefix}runAnswerHelp`, text: "Enter sends the line (empty is a blank line). End input: no more input." }),
      problem
    );
    const box = { form, field, send, end, problem, question: null, busy: false };
    const deliver = async (ended) => {
      const question = box.question;
      if (!question || box.busy) return;
      box.busy = true;
      field.readOnly = true;
      form.setAttribute("aria-busy", "true");
      const text = field.value;
      const outcome = await (ended ? question.end() : question.answer(text));
      box.busy = false;
      form.removeAttribute("aria-busy");
      if (box !== console_) return;
      if (!outcome.ok) {
        field.readOnly = false;
        problem.textContent = (ANSWER_REFUSALS[outcome.reason] || ANSWER_REFUSALS.stale)(question.limitBytes);
        if (outcome.reason === "stale") close();
        return;
      }
      problem.textContent = "";
      box.question = null;
      field.value = "";
      send.disabled = true;
      end.disabled = true;
      if (ended) answers.ended = true;
      else answers.count += 1;
      echo(text, ended);
      if (status) {
        status.dataset.state = "running";
        status.textContent = "Running…";
        summarize();
      }
    };
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      deliver(false);
    });
    end.addEventListener("click", () => deliver(true));
    return box;
  }

  // The run ended: the form goes (an answer can't reach a finished run).
  function close() {
    if (!console_) return;
    const hadFocus = console_.form.contains(document.activeElement);
    console_.form.remove();
    console_ = null;
    if (hadFocus) pre?.focus({ preventScroll: true });
  }

  return {
    idle({ runnable, label, note = "" }) {
      reset(h("p", { class: "muted", id: `${idPrefix}runNote`, text: runnable
        ? `Press Run to run this ${label} program on your device. What it prints appears here.${note ? ` ${note}` : ""}`
        : `Running ${label} code is not available yet. Explain and Lessons still work.` }));
      summarize("");
    },

    unavailable(message) {
      reset(
        h("p", { class: "output-unavailable" }, h("strong", { text: "Run is not available. " }), message),
        h("p", { class: "muted small", text: "Nothing was run, so there is no output. See Help for how Explain and Run differ." })
      );
      summarize("Run is not available.", true);
    },

    // R4: a document's output is kept while another document is shown.
    // detach() takes the output off the panel with what it needs to keep
    // working (its freshness note, status and Python's lifecycle note);
    // attach() puts it back.
    detach() {
      const saved = { nodes: [...root.childNodes], pre, stale, status, lifecycleNote, current, answers };
      clear(root);
      pre = null;
      stale = null;
      status = null;
      lifecycleNote = null;
      console_ = null;
      answers = { count: 0, ended: false };
      return saved;
    },

    attach(saved) {
      reset(...saved.nodes);
      ({ pre, stale, status, lifecycleNote, current, answers } = saved);
      summarize();
    },

    // The learner switched to another document while this one's program was
    // running: the run was cancelled, and nothing it printed is kept.
    interrupted() {
      reset(
        h("p", { class: "run-status is-problem", id: `${idPrefix}runStatus`, role: "status", "data-state": "interrupted" }, h("strong", { text: "Stopped. " }), "You switched to another document while this program was running, so the run was stopped. Press Run to run it again.")
      );
      summarize("Stopped: you switched documents while it ran.", true);
    },

    // Run was pressed but the program wasn't started (its input can't be
    // given to it in full).
    notRun(message) {
      reset(
        h("p", { class: "run-status is-problem", id: `${idPrefix}runStatus`, role: "status", "data-state": "not-run" }, h("strong", { text: "Not run. " }), message)
      );
      summarize("Not run: the program input can't be used.", true);
    },

    start({ runtimeId = "quickjs" } = {}) {
      current = runtimeId;
      const nextStatus = h("p", { class: "run-status", id: `${idPrefix}runStatus`, role: "status", "data-state": "starting", text: "Starting…" });
      const nextStale = h("p", { class: "run-stale", hidden: true });
      // A named, focusable group so the output can be reached and scrolled by
      // keyboard (a pre can't carry a name on its own). Not a live region: a
      // long output isn't read aloud line by line; the status announces the
      // outcome once.
      const nextPre = h("pre", { class: "run-output", id: `${idPrefix}runOutput`, role: "group", tabindex: "0", "aria-label": "Program output" });
      reset(nextStatus, nextStale, nextPre);
      status = nextStatus;
      stale = nextStale;
      pre = nextPre;
      summarize();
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
        summarize();
        return;
      }
      if (current !== "pyodide") {
        status.textContent = state === "loading" ? "Loading the JavaScript runtime (first run only)…" : "Running…";
        summarize();
        return;
      }
      if (state === "loading") {
        status.textContent = info.total
          ? `Downloading the Python runtime (first run only): ${megabytes(info.loaded || 0)} of ${megabytes(info.total)} MB…`
          : "Downloading the Python runtime (first run only)…";
      } else if (state === "starting") status.textContent = "Starting Python…";
      else if (state === "preparing") status.textContent = "Preparing a fresh Python for this run (a few seconds)…";
      else status.textContent = "Running…";
      summarize();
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
        lifecycleNote = h("p", { class: "muted small run-lifecycle", id: `${idPrefix}runLifecycle`, role: "status" });
        root.append(lifecycleNote);
      }
      lifecycleNote.dataset.state = state;
      lifecycleNote.textContent = message;
    },

    // The program asks for a line (INTERACTIVE-INPUT). question: { answer(text),
    // end(), limitBytes }. focus: move focus to the field (only when the
    // learner is already working with the run, never otherwise).
    ask(question, { focus = false } = {}) {
      if (!pre || !status) return;
      if (!console_) {
        console_ = buildConsole();
        pre.after(console_.form);
      }
      const box = console_;
      box.question = question;
      box.field.readOnly = false;
      box.send.disabled = false;
      box.end.disabled = false;
      box.problem.textContent = "";
      status.dataset.state = "waiting";
      status.textContent = "Waiting for your answer";
      summarize("Waiting for your answer");
      // The question (the end of the output) and the field, together.
      root.scrollTop = root.scrollHeight;
      if (focus) box.field.focus({ preventScroll: true });
    },

    get waiting() {
      return Boolean(console_ && console_.question);
    },

    append(stream, text) {
      if (!pre) return;
      const last = pre.lastElementChild;
      if (last && last.dataset.stream === stream) last.textContent += text;
      else pre.append(h("span", { class: `run-${stream}`, dataset: { stream }, text }));
    },

    // stoppedText: why a cancelled run stopped, when it wasn't the learner's
    // own Stop (another program started, the page was left).
    finish(result, { stale: isStale = false, source = "", input = null, stoppedText = null } = {}) {
      if (!status) return;
      close();
      status.dataset.state = result.status;
      status.textContent = result.status === "cancelled" && stoppedText ? stoppedText : describeResult(result);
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
      const given = result.status === "input-refused" ? null : result.interactive ? describeAnswers(answers) : describeInput(input);
      if (given) root.append(h("p", { class: "muted small run-input", text: given }));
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
      const waiting = result.interactive ? " Time spent waiting for your answers isn't counted." : "";
      root.append(h("p", { class: "muted small run-meta", text: `${ranWith}${timing ? ` ${timing[0].toUpperCase()}${timing.slice(1)}.` : ""} Limits: ${result.limits.deadlineMs / 1000} s, ${mb} MB engine memory, ${result.limits.outputBytes / 1024} KB output.${waiting}` }));
      if (isPython(result) && result.preparing) this.lifecycle("preparing");
      this.markStale(isStale);
    },

    // isStale: true (the code changed) or { code, input }: what changed.
    markStale(isStale) {
      if (!stale) return;
      const { code, input } = typeof isStale === "object" && isStale ? isStale : { code: Boolean(isStale), input: false };
      stale.hidden = !(code || input);
      summarize();
      stale.textContent = staleText
        ? staleText
        : code && input
        ? "The code and the program input have changed since this run. Run again to see the output for them."
        : input
          ? "The program input has changed since this run. Run again to see the output for the current input."
          : "The code has changed since this run. Run again to see the output for the current code.";
    },
  };
}
