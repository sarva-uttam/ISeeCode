// The Output panel: what a run actually printed, kept separate from the
// static explanations. Program output is always plain text (textContent).

import { clear, h } from "./render.js";

// Names a beginner might use that Run deliberately doesn't provide.
const UNAVAILABLE_NAMES = new Set(["setTimeout", "setInterval", "fetch", "document", "window", "alert", "prompt", "confirm", "require", "process", "localStorage", "sessionStorage", "XMLHttpRequest", "navigator", "location"]);

export function describeResult(result) {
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

  function reset(...children) {
    clear(root);
    pre = null;
    stale = null;
    status = null;
    root.append(...children);
  }

  return {
    idle({ runnable, label }) {
      reset(h("p", { class: "muted", id: "runNote", text: runnable
        ? `Press Run to run this ${label} on your device. Its output will appear here, separate from explanations.`
        : `Running ${label} code is not available yet. Program output will appear here, separate from explanations.` }));
    },

    unavailable(message) {
      reset(
        h("p", { class: "output-unavailable" }, h("strong", { text: "Run is not available. " }), message),
        h("p", { class: "muted small", text: "Nothing was run, so there is no output. See Help for how Explain and Run differ." })
      );
    },

    start() {
      const nextStatus = h("p", { class: "run-status", id: "runStatus", role: "status", "data-state": "starting", text: "Starting…" });
      const nextStale = h("p", { class: "run-stale", hidden: true, text: "The code has changed since this run. Run again to see the output for the current code." });
      const nextPre = h("pre", { class: "run-output", id: "runOutput", tabindex: "0", "aria-label": "Program output" });
      reset(nextStatus, nextStale, nextPre);
      status = nextStatus;
      stale = nextStale;
      pre = nextPre;
    },

    state(state) {
      if (!status) return;
      status.dataset.state = state;
      status.textContent = state === "loading" ? "Loading the JavaScript runtime (first run only)…" : "Running…";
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
        root.append(h("p", { class: "muted small run-legend" }, "Lines from ", h("code", { text: "console.error" }), " and ", h("code", { text: "console.warn" }), " are shown in italics."));
      }
      for (const hint of resultHints(result, source)) root.append(h("p", { class: "run-hint", text: hint }));
      const timing = [result.loadMs != null ? `runtime loaded in ${result.loadMs} ms` : null, result.durationMs != null ? `ran for ${result.durationMs} ms` : null].filter(Boolean).join(" · ");
      const mb = Math.round((result.limits.memoryMaxPages * 65536) / (1024 * 1024));
      root.append(h("p", { class: "muted small run-meta", text: `Ran on this device with ${result.runtime.label} (${result.runtime.version}, ${result.runtime.build} build), not your browser's own JavaScript engine.${timing ? ` ${timing[0].toUpperCase()}${timing.slice(1)}.` : ""} Limits: ${result.limits.deadlineMs / 1000} s, ${mb} MB engine memory, ${result.limits.outputBytes / 1024} KB output.` }));
      this.markStale(isStale);
    },

    markStale(isStale) {
      if (stale) stale.hidden = !isStale;
    },
  };
}
