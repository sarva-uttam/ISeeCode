// Inline lesson practice (R6): "Try it here" in a lesson's Try it section.
// An editable copy of the lesson's practice program (content/lessons/
// practice.js), Run/Stop, Reset example and Open in workspace, and the
// program's real output, from the application's own runners.
//
// State: one entry per example, keyed by its id (language:lesson:try),
// created the first time the example is shown and kept for this page load
// only (in memory: never in localStorage, saved work or a document; a
// reload starts from the lesson's program). An entry keeps its own section
// element, so returning to the lesson brings back the edited code, its
// selection and the last result. There are at most 24 entries (one per
// runnable lesson), and each output is bounded by the runner's limits.
//
// Runs: through the run coordinator (runCoordinator.js), so only one
// program runs at a time across the workspace and every example. A run
// uses the code as it was when Run was pressed; editing afterwards marks
// the result as from an earlier version. The programs get no input
// (Python and C# see end of input at once; JavaScript has none): the
// examples don't read input, and the workspace's Program input is the
// place for programs that do.
//
// Cancellation: leaving the example (another lesson, another language,
// another page) stops its run; so do Reset, Open in workspace and Stop. A
// run in the workspace is never stopped by opening Lessons: only by
// running an example, after asking.
//
// The lesson's figures explain its original program; this copy is
// labelled as separate and gets no explanations.

import { getLanguage } from "../catalogues/index.js";
import { getPractice } from "../content/lessons/practice.js";
import { createCodeKeys } from "./codeKeys.js";
import { createOutputView } from "./outputView.js";
import { h } from "./render.js";

const INTRO = "Change something small, then run the example to see what happens.";
const STALE = "This output is from an earlier version. Run again to update it.";
const STOPPED = {
  superseded: "Stopped: another program was run, and only one program runs at a time. Press Run to run this example again.",
  left: "Stopped: you left this example while it was running. Press Run to run it again.",
  handoff: "Stopped: the example was opened in the workspace.",
};

// coordinator: the run coordinator; runAvailability(languageId); loaded(
// runtimeId): whether that runtime is already downloaded (for the first-run
// note); onOpenInWorkspace({ name, source, languageId }) → { ok, message };
// confirm(text) → boolean; announce(text); subscribePython(listener): the
// Python runner's lifecycle (a fresh interpreter is prepared after each
// run; the last Python result says when it's ready).
export function createLessonPractice({ coordinator, runAvailability, loaded = () => false, onOpenInWorkspace, confirm = (text) => window.confirm(text), announce = () => {}, subscribePython = () => {}, pythonLifecycle = () => null }) {
  const entries = new Map();
  subscribePython((state) => {
    for (const entry of entries.values()) {
      if (entry.snapshot && !entry.run && entry.runtimeId === "pyodide") entry.output.lifecycle(state);
    }
  });
  let display = { fontSize: null, lineHeight: null, indent: 4 };

  const slug = (id) => `practice-${id.replace(/[^a-z0-9]+/gi, "-")}`;

  function applyDisplay(entry) {
    const style = entry.el.style;
    if (display.fontSize) style.setProperty("--practice-font-size", `${display.fontSize}px`);
    if (display.lineHeight) style.setProperty("--practice-line-height", String(display.lineHeight));
  }

  function idleNote(languageId) {
    const run = runAvailability(languageId);
    if (!run.available || loaded(run.runtime.id)) return "";
    if (run.runtime.id === "pyodide") return `The first Python run downloads the Python runtime (about ${Math.round(run.runtime.downloadBytes / 1e6)} MB) from this site.`;
    if (run.runtime.id === "dotnet") return `The first C# run downloads the C# compiler and the .NET runtime from this site: about ${Math.round(run.runtime.downloadBytes / 1e6)} MB, or less if the site compresses it.`;
    return "";
  }

  function showIdle(entry) {
    entry.output.idle({ runnable: true, label: getLanguage(entry.practice.languageId).label, note: idleNote(entry.practice.languageId) });
    entry.snapshot = null;
  }

  function updateButtons(entry) {
    const running = coordinator.isRunning(entry.id);
    entry.runLabel.textContent = running ? "Stop" : "Run";
    entry.runBtn.classList.toggle("is-running", running);
    entry.runBtn.setAttribute("aria-describedby", entry.snapshot ? `${entry.prefix}runStatus` : `${entry.prefix}runNote`);
  }

  function create(practice, lesson) {
    const id = practice.id;
    const prefix = `${slug(id)}-`;
    const label = getLanguage(practice.languageId).label;
    const titleId = `${prefix}title`;
    const codeId = `${prefix}code`;
    const keysId = `${prefix}keys`;
    const textarea = h("textarea", {
      id: codeId,
      class: "practice-code",
      spellcheck: "false",
      autocapitalize: "off",
      autocomplete: "off",
      autocorrect: "off",
      wrap: "off",
      rows: String(Math.min(18, Math.max(4, practice.starter.split("\n").length + 1))),
      "aria-describedby": keysId,
      dataset: { language: practice.languageId },
    });
    textarea.value = practice.starter;
    const keyHint = h("span", { class: "practice-keys-live", "aria-live": "polite" });
    const runLabel = h("span", { text: "Run" });
    const runBtn = h("button", { type: "button", class: "primary-btn practice-run", "aria-label": null }, runIcon(), runLabel);
    const resetBtn = h("button", { type: "button", class: "secondary-btn practice-reset", text: "Reset example" });
    const openBtn = h("button", { type: "button", class: "secondary-btn practice-open", text: "Open in workspace" });
    const message = h("p", { class: "practice-message", role: "status" });
    const outputRoot = h("div", { class: "practice-output output-content", role: "region", "aria-label": `Output of the ${lesson.short} example` });
    const el = h(
      "section",
      { class: "lesson-practice", "aria-labelledby": titleId, dataset: { practice: id, language: practice.languageId } },
      h("h3", { id: titleId, text: "Try it here" }),
      h("p", { class: "practice-instruction", text: `${INTRO} ${practice.instruction}` }),
      h("label", { class: "practice-label", for: codeId, text: `${label} example to edit and run` }),
      h("p", { class: "muted small practice-note", text: "An editable copy of the program. The figures above explain the original, not your changes." }),
      textarea,
      h("p", { class: "muted small practice-keys", id: keysId }, "Tab indents. Press Esc, then Tab, to move to the next control. ", keyHint),
      h("div", { class: "practice-actions" }, runBtn, resetBtn, openBtn),
      message,
      outputRoot
    );
    const entry = {
      id,
      prefix,
      practice,
      owner: { id: `practice:${id}`, label: `The ${lesson.short} example (${label})` },
      el,
      textarea,
      runBtn,
      runLabel,
      message,
      output: createOutputView({ root: outputRoot, idPrefix: prefix, staleText: STALE }),
      snapshot: null,
      run: null,
      starting: false,
    };
    entry.id = entry.owner.id;
    const keys = createCodeKeys({ textarea, indent: () => " ".repeat(display.indent || 4), languageId: () => practice.languageId, onHint: (text) => (keyHint.textContent = text) });
    textarea.addEventListener("keydown", (event) => keys.onKeyDown(event));
    textarea.addEventListener("blur", () => keys.disarm());
    // Editing after a run: the result stays, marked as from an earlier
    // version (a run in progress keeps using the code it started with).
    textarea.addEventListener("input", () => {
      message.textContent = "";
      if (entry.snapshot && !entry.run) entry.output.markStale(textarea.value !== entry.snapshot.source);
    });
    runBtn.addEventListener("click", () => runOrStop(entry));
    resetBtn.addEventListener("click", () => reset(entry));
    openBtn.addEventListener("click", () => handOff(entry));
    showIdle(entry);
    applyDisplay(entry);
    updateButtons(entry);
    return entry;
  }

  async function runOrStop(entry) {
    if (coordinator.isRunning(entry.id)) {
      coordinator.cancel(entry.id, "user");
      return;
    }
    // A second press while the first is still starting does nothing.
    if (entry.starting || entry.run) return;
    const run = runAvailability(entry.practice.languageId);
    if (!run.available) return;
    entry.message.textContent = "";
    if (coordinator.owner) {
      if (!confirm(`${coordinator.owner.label} is running. Running this example will stop it. Stop it and run this example?`)) return;
      entry.starting = true;
      await coordinator.stopOthers(entry.id);
      entry.starting = false;
      // Left meanwhile, or something else started.
      if (coordinator.owner || !entry.el.isConnected) return;
    }
    start(entry, run.runtime.id);
  }

  async function start(entry, runtimeId) {
    // The run's snapshot: the code as it is now. No input is given (see
    // above); JavaScript takes none.
    const source = entry.textarea.value;
    const input = runtimeId === "quickjs" ? null : "";
    entry.snapshot = { source, input };
    entry.runtimeId = runtimeId;
    entry.output.start({ runtimeId });
    const options = { onState: (state, info) => entry.output.state(state, info), onOutput: (stream, text) => entry.output.append(stream, text) };
    if (input !== null) options.input = input;
    const handle = coordinator.start(entry.owner, runtimeId, source, options);
    entry.run = handle;
    updateButtons(entry);
    const result = await handle.promise.catch(() => null);
    if (entry.run !== handle) return;
    entry.run = null;
    if (!result) {
      entry.snapshot = null;
      entry.output.notRun("Another program is still running. Press Run again in a moment.");
    } else {
      entry.output.finish(result, { stale: entry.textarea.value !== source, source, input, stoppedText: STOPPED[handle.reason] || null });
      // The fresh interpreter may already be ready while the result was on its way.
      if (result.preparing && pythonLifecycle() && pythonLifecycle() !== "preparing") entry.output.lifecycle(pythonLifecycle());
      if (entry.el.isConnected) announce(entry.el.querySelector(".run-status")?.textContent || "");
    }
    updateButtons(entry);
  }

  async function reset(entry) {
    const changed = entry.textarea.value !== entry.practice.starter;
    if (changed && !confirm("Reset this example? Your changes to it will be lost, and the lesson's program comes back.")) return;
    if (coordinator.isRunning(entry.id)) await coordinator.cancel(entry.id, "reset");
    entry.run = null;
    entry.textarea.value = entry.practice.starter;
    entry.textarea.scrollTop = 0;
    entry.message.textContent = "";
    showIdle(entry);
    updateButtons(entry);
    announce("The example is back to the lesson's program.");
  }

  async function handOff(entry) {
    if (coordinator.isRunning(entry.id)) await coordinator.cancel(entry.id, "handoff");
    entry.run = null;
    updateButtons(entry);
    const lessonName = entry.owner.label.replace(/^The /, "").replace(/ example \(.*\)$/, "");
    const outcome = onOpenInWorkspace({ name: `${lessonName} example`, source: entry.textarea.value, languageId: entry.practice.languageId });
    // Not opened (the document limit): the example keeps its code.
    if (!outcome.ok) {
      entry.message.textContent = outcome.message;
      announce(outcome.message);
    }
  }

  function runIcon() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 16 16");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "btn-icon");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M5 3.5v9l7-4.5z");
    path.setAttribute("fill", "currentColor");
    svg.append(path);
    return svg;
  }

  return {
    // The "Try it here" section for a lesson (its kept state, if it was
    // shown before in this page load), or null when it has no practice.
    section(languageId, lesson) {
      const practice = getPractice(languageId, lesson.id);
      if (!practice || !runAvailability(languageId).available) return null;
      let entry = entries.get(practice.id);
      if (!entry) {
        entry = create(practice, lesson);
        entries.set(practice.id, entry);
      }
      updateButtons(entry);
      return entry.el;
    },
    // Leaving the shown example (another lesson or language, or Lessons
    // itself): its run, if any, is stopped. A workspace run is untouched.
    leave() {
      const owner = coordinator.owner;
      if (owner && owner.id.startsWith("practice:")) coordinator.cancel(owner.id, "left");
    },
    // Settings: code text size, line spacing and indentation.
    setDisplay(next) {
      display = { ...display, ...next };
      for (const entry of entries.values()) applyDisplay(entry);
    },
    // For tests and the audit: the ids of the examples created so far.
    get created() {
      return [...entries.keys()];
    },
  };
}
