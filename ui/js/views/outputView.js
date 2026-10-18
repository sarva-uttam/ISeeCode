// The Output panel: what a run actually printed, kept separate from the
// static explanations. Program output is always plain text (textContent).

import { clear, h } from "./render.js";

// Names a beginner might use that Run deliberately doesn't provide.
const UNAVAILABLE_NAMES = new Set(["setTimeout", "setInterval", "fetch", "document", "window", "alert", "prompt", "confirm", "require", "process", "localStorage", "sessionStorage", "XMLHttpRequest", "navigator", "location"]);

const isPython = (result) => Boolean(result.runtime && result.runtime.id === "pyodide");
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

export function describeResult(result) {
  if (isPython(result)) return describePythonResult(result);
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
      if (result.output.some((o) => o.stream === "stderr")) {
        root.append(isPython(result)
          ? h("p", { class: "muted small run-legend" }, "Error output (standard error, such as tracebacks) is shown in italics.")
          : h("p", { class: "muted small run-legend" }, "Lines from ", h("code", { text: "console.error" }), " and ", h("code", { text: "console.warn" }), " are shown in italics."));
      }
      for (const hint of resultHints(result, source)) root.append(h("p", { class: "run-hint", text: hint }));
      const timing = [result.loadMs != null ? `runtime loaded in ${result.loadMs} ms` : null, result.durationMs != null ? `ran for ${result.durationMs} ms` : null].filter(Boolean).join(" · ");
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
