// ISeeCode application wiring.
//
// Every source change — typing, paste, upload, examples, lessons, draft
// restore, saved work, clear — goes through the source store. One
// subscriber then updates the editor, live explanation, stale markers,
// language suggestion and draft persistence, so all origins behave alike.

import { analyzeSource, findFocus, effectiveState } from "./analysis/analyze.js";
import { suggestLanguage } from "./analysis/detect.js";
import { DEFAULT_LANGUAGE_ID, getLanguage, isLanguageId, languageForFileName, runAvailability } from "./catalogues/index.js";
import { toPlainText } from "./catalogues/shared/text.js";
import { createSourceStore } from "./core/store.js";
import { createLatestWins } from "./core/scheduler.js";
import { createStorage } from "./core/storage.js";
import { createPreferences } from "./core/preferences.js";
import { downloadSource } from "./core/download.js";
import { getExamples, starterExample } from "./content/examples.js";
import { createEditorView } from "./views/editorView.js";
import { createLearningPanel } from "./views/learningPanel.js";
import { createNavigation } from "./views/navigation.js";
import { createLessonsView } from "./views/lessonsView.js";
import { createProfileView, failure as storageFailure } from "./views/profileView.js";
import { createMenuButton } from "./views/menu.js";
import { createSettingsView } from "./views/settingsView.js";
import { renderCoverage } from "./views/helpView.js";
import { clear, h, keepCodeBlocksReachable, keepScrollableReachable } from "./views/render.js";
import { createOutputView } from "./views/outputView.js";
import { createJavaScriptRunner } from "./run/javascriptRunner.js";
import { createPythonRunner } from "./run/pythonRunner.js";
import { createCSharpRunner } from "./run/csharpRunner.js";
import { checkProgramInput, PROGRAM_INPUT_MAX_BYTES } from "./run/programInput.js";

const MAX_UPLOAD_BYTES = 256 * 1024;
// Below this width the workspace stacks and the detailed walkthrough becomes
// a reading view (keep in step with layout.css).
const NARROW = "(max-width: 1023px)";

function initApp() {
  // Reading localStorage itself can throw when site data is blocked.
  let backend = null;
  try {
    backend = globalThis.localStorage;
  } catch {
    backend = null;
  }
  const storage = createStorage(backend, { isLanguageId });
  // Copy any old History into saved work before anything reads it; on
  // failure the old data stays and this is tried again next time.
  storage.migrateLegacy();
  const prefs = storage.loadPrefs();
  const draft = storage.loadDraft();
  const startLanguage = isLanguageId(draft?.languageId) ? draft.languageId : isLanguageId(prefs.languageId) ? prefs.languageId : DEFAULT_LANGUAGE_ID;

  const store = createSourceStore({ languageId: startLanguage, source: "" });
  const workspace = document.getElementById("workspace");
  const announcer = document.getElementById("announcer");
  const outputContent = document.getElementById("outputContent");
  // Scrolling panels with only text in them get a tab stop while they scroll.
  keepScrollableReachable(outputContent, "Output");
  keepScrollableReachable(document.getElementById("liveView"), "Meaning");
  keepScrollableReachable(document.getElementById("detailView"), "Detailed explanation");
  for (const id of ["liveView", "detailView"]) keepCodeBlocksReachable(document.getElementById(id), "pre.live-code, pre.walk-code, pre.example-code");
  const suggestionEl = document.getElementById("suggestion");

  let analysis = analyzeSource({ languageId: startLanguage, source: "" });
  let analysisKey = { revision: 0, languageId: startLanguage };
  let focusIndex = -1;
  let detailed = false;
  let savedEditorView = null;
  const preferences = createPreferences(storage);
  let declinedSuggestion = null;
  let forcedSuggestion = null;
  let draftTimer = null;
  let suggestTimer = null;
  let announceTimer = null;
  let lastAnnouncedFocus = null;

  function announce(message) {
    announcer.textContent = "";
    requestAnimationFrame(() => {
      announcer.textContent = message;
    });
  }

  // --- Views -----------------------------------------------------------------

  const editor = createEditorView({
    root: document.getElementById("editorRoot").closest(".editor-panel"),
    store,
    onExplain: explain,
  });

  const learning = createLearningPanel({
    root: document.getElementById("learningPanel"),
    onExplain: explain,
    onBackToLive: backToLive,
    onOpenLesson: (id) => {
      nav.show("lessons");
      lessons.open(id, { focus: true });
    },
    onShowConstruct: (item) => {
      if (window.matchMedia(NARROW).matches) backToLive({ focus: false });
      editor.moveCaretTo(item.start);
    },
    onLinkTokens: (tokens) => editor.setLinked(tokens),
    onLoadStarter: () => loadStarter(),
  });

  const nav = createNavigation({
    getLanguageId: () => store.getState().languageId,
    onLanguage: (id) => store.setLanguage(id),
    // Leaving the workspace: remember the editor's place while it is still
    // shown (saved after hiding, the scroll position read as 0).
    onLeave: (from, to) => {
      if (from === "workspace" && to !== "workspace" && (!savedEditorView || document.activeElement === editor.textarea)) savedEditorView = editor.getView();
    },
    onView: (view) => {
      if (view === "workspace") {
        requestAnimationFrame(() => editor.restoreView(savedEditorView, { focus: false }));
        return;
      }
      if (view === "lessons") lessons.open(null, { focus: true });
      if (view === "help") {
        renderCoverage(document.getElementById("coverage"));
        document.querySelector('[data-view="help"] h1')?.focus?.();
      }
      if (view === "profile") profile.render();
      if (view === "settings") settings.render();
    },
  });

  const lessons = createLessonsView({
    root: document.querySelector('[data-view="lessons"]'),
    getLanguageId: () => store.getState().languageId,
    onTry: (code, languageId) => {
      if (!confirmReplace(code)) return;
      store.load({ source: code, languageId, origin: "lesson" });
      nav.show("workspace");
      editor.textarea.focus();
    },
    onBack: () => nav.show("workspace"),
  });

  const profile = createProfileView({
    root: document.querySelector('[data-view="profile"]'),
    storage,
    onNew: () => newSnippet(),
    onGoToEditor: () => {
      nav.show("workspace");
      requestAnimationFrame(() => document.getElementById("saveBtn").focus());
    },
    onOpen: (item) => {
      if (!confirmReplace(item.source)) return;
      if (item.languageId) {
        store.load({ source: item.source, languageId: item.languageId, origin: "saved" });
      } else {
        // Saved before languages were recorded: keep the selected language
        // and offer a switch if the code clearly looks like another one.
        store.load({ source: item.source, origin: "saved" });
      }
      nav.show("workspace");
      editor.textarea.focus();
    },
    announce,
  });

  const settings = createSettingsView({
    root: document.querySelector('[data-view="settings"]'),
    preferences,
    announce,
  });

  document.querySelectorAll("[data-back-to-editor]").forEach((b) => b.addEventListener("click", () => nav.show("workspace")));

  // --- Analysis (latest wins) -------------------------------------------------

  const liveRunner = createLatestWins({
    getKey: () => ({ revision: store.getState().revision, languageId: store.getState().languageId }),
    delay: 40,
  });

  function caretToken() {
    const { caret } = store.getState();
    const at = caret.start;
    let best = -1;
    for (const token of analysis.tokens) {
      if (token.type === "whitespace" || token.type === "newline") continue;
      if (token.start <= at && at <= token.end) best = token.index;
      if (token.start > at) break;
    }
    return best;
  }

  function problemLines() {
    const lines = new Set();
    analysis.results.forEach((r, i) => {
      if (effectiveState(analysis, i, focusIndex) === "malformed") lines.add(r.item.startLine);
    });
    return lines;
  }

  function paint() {
    focusIndex = findFocus(analysis, store.getState().caret.start);
    const token = caretToken();
    editor.render(analysis, { focusItem: focusIndex >= 0 ? analysis.results[focusIndex].item : null, caretToken: token, problemLines: problemLines() });
    learning.renderLive({ analysis, focusIndex, caretToken: token });
  }

  function scheduleAnalysis(delay) {
    const apply = (result, key) => {
      analysis = result;
      analysisKey = key;
      paint();
    };
    const compute = (key) => analyzeSource({ languageId: key.languageId, source: store.getState().source });
    if (delay === 0) {
      const state = store.getState();
      apply(compute({ languageId: state.languageId }), { revision: state.revision, languageId: state.languageId });
      liveRunner.cancel();
    } else {
      liveRunner.schedule(compute, apply);
    }
  }

  // --- Explain / detailed ------------------------------------------------------

  function explain() {
    const state = store.getState();
    const fresh = analyzeSource({ languageId: state.languageId, source: state.source });
    analysis = fresh;
    analysisKey = { revision: state.revision, languageId: state.languageId };
    paint();
    if (window.matchMedia(NARROW).matches) savedEditorView = editor.getView();
    learning.buildDetailed({ analysis: fresh, focusIndex, key: analysisKey });
    setDetailed(true);
    announce(`Detailed explanation ready: ${fresh.results.length} constructs.`);
  }

  function setDetailed(on) {
    detailed = on;
    workspace.classList.toggle("is-detailed", on);
    document.getElementById("liveView").hidden = on;
    document.getElementById("detailView").hidden = !on;
    document.getElementById("backToLiveBtn").hidden = !on;
    for (const [tab, selected] of [[liveTab, !on], [walkTab, on]]) {
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    if (on && window.matchMedia(NARROW).matches) document.getElementById("learningTitle").focus?.();
  }

  // The Live meaning and Walkthrough tabs only change the view (R1): the
  // Walkthrough tab shows the last walkthrough (marked if the code changed
  // since) or, before the first Explain, says how to get one. Nothing is
  // analysed or run by switching.
  const liveTab = document.getElementById("liveTab");
  const walkTab = document.getElementById("walkTab");
  function showWalkthrough() {
    if (detailed) return;
    const state = store.getState();
    if (learning.snapshot) learning.markStale(learning.snapshot.revision !== state.revision);
    else learning.showPlaceholder();
    if (window.matchMedia(NARROW).matches) savedEditorView = editor.getView();
    setDetailed(true);
  }
  liveTab.addEventListener("click", () => {
    if (detailed) backToLive({ focus: false });
  });
  walkTab.addEventListener("click", showWalkthrough);
  for (const tab of [liveTab, walkTab]) {
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? liveTab : event.key === "End" ? walkTab : tab === liveTab ? walkTab : liveTab;
      next.focus();
      next.click();
    });
  }

  function backToLive({ focus = true } = {}) {
    setDetailed(false);
    paint();
    if (focus) {
      editor.restoreView(savedEditorView || editor.getView());
      savedEditorView = null;
    }
  }

  // --- Language suggestion -------------------------------------------------------

  function renderSuggestion(suggested, reason) {
    clear(suggestionEl);
    if (!suggested) {
      suggestionEl.hidden = true;
      return;
    }
    const current = getLanguage(store.getState().languageId).label;
    const label = getLanguage(suggested).label;
    suggestionEl.append(
      h("span", { text: reason || `This looks like ${label}. Switch to ${label}?` }),
      h(
        "span",
        { class: "suggestion-actions" },
        h("button", {
          type: "button",
          class: "primary-btn",
          text: `Switch to ${label}`,
          onclick: () => {
            forcedSuggestion = null;
            renderSuggestion(null);
            store.setLanguage(suggested, { origin: "suggestion" });
            editor.textarea.focus();
          },
        }),
        h("button", {
          type: "button",
          class: "secondary-btn",
          text: `Keep ${current}`,
          onclick: () => {
            declinedSuggestion = suggested;
            forcedSuggestion = null;
            renderSuggestion(null);
            editor.textarea.focus();
          },
        })
      )
    );
    suggestionEl.hidden = false;
  }

  function updateSuggestion() {
    const state = store.getState();
    if (forcedSuggestion && forcedSuggestion.languageId !== state.languageId) {
      renderSuggestion(forcedSuggestion.languageId, forcedSuggestion.reason);
      return;
    }
    const suggested = suggestLanguage(state.source, state.languageId);
    renderSuggestion(suggested && suggested !== declinedSuggestion ? suggested : null);
  }

  // --- Store subscription: the one pipeline -------------------------------------

  store.subscribe((state, change) => {
    if (change.type === "caret") {
      if (analysisKey.revision === state.revision && analysisKey.languageId === state.languageId) {
        const before = focusIndex;
        paint();
        if (focusIndex !== before) scheduleAnnounce();
      }
      return;
    }

    const programmatic = !["typing", "paste", "keyboard"].includes(change.origin);
    if (change.type === "load" || (change.type === "source" && programmatic)) {
      editor.setValue(state.source, state.caret);
    }
    if (change.type === "language" || change.type === "load") {
      // Program input belongs to the code it was typed for: another language
      // or replaced code (a lesson, example, saved work, upload or Clear)
      // starts with none.
      clearProgramInput();
      applyLanguageChrome(state.languageId);
      editor.repaintQuick();
    }
    // Run output never silently sits under different code: another language
    // cancels the run and clears it; edits mark it as from older code.
    if (shownRun && shownRun.languageId !== state.languageId) {
      cancelRuns();
      renderOutputIdle();
    } else if (shownRun) {
      output.markStale(staleness());
    } else {
      updateRunButton();
    }
    if (change.type === "load") {
      declinedSuggestion = null;
      forcedSuggestion = null;
    }

    if (learning.snapshot && learning.snapshot.languageId !== state.languageId) {
      const previous = getLanguage(learning.snapshot.languageId).label;
      learning.discard();
      if (detailed) {
        setDetailed(false);
        announce(`The ${previous} walkthrough was removed. Explaining as ${getLanguage(state.languageId).label}.`);
      }
    } else if (learning.snapshot) {
      learning.markStale(learning.snapshot.revision !== state.revision);
    }
    scheduleAnalysis(change.origin === "typing" ? 40 : 0);

    clearTimeout(suggestTimer);
    if (change.origin === "typing") suggestTimer = setTimeout(updateSuggestion, 1200);
    else updateSuggestion();

    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraftNow, change.origin === "typing" ? 400 : 0);
    updateEmptyPrompt();
  });

  // --- Draft ------------------------------------------------------------------------

  const editorStatus = document.getElementById("editorStatus");
  let draftProblem = false;

  function setEditorStatus(text, { warning = false } = {}) {
    editorStatus.textContent = text;
    editorStatus.classList.toggle("is-warning", warning);
  }

  // Always saves the latest state (never a stale snapshot), and says so when
  // the browser refuses: the code stays in the editor either way.
  function saveDraftNow() {
    clearTimeout(draftTimer);
    draftTimer = null;
    const state = store.getState();
    const result = storage.saveDraft({ source: state.source, languageId: state.languageId, caret: state.caret });
    document.body.dataset.draft = result.ok ? "saved" : "unsaved";
    if (!result.ok && !draftProblem) {
      draftProblem = true;
      setEditorStatus(
        result.error === "quota"
          ? "Your draft isn't being saved: this browser's storage is full. Your code stays here while this page is open. Use Download to keep a copy."
          : "Your draft isn't being saved: storage is blocked in this browser. Your code stays here while this page is open. Use Download to keep a copy.",
        { warning: true }
      );
    } else if (result.ok) {
      // Also retires an earlier "Downloaded …" note once work continues.
      draftProblem = false;
      setEditorStatus("");
    }
  }

  // Leaving or hiding the page saves a draft that is still waiting.
  window.addEventListener("pagehide", () => {
    if (draftTimer) saveDraftNow();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && draftTimer) saveDraftNow();
  });

  function scheduleAnnounce() {
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      if (focusIndex < 0 || focusIndex === lastAnnouncedFocus) return;
      lastAnnouncedFocus = focusIndex;
      const result = analysis.results[focusIndex];
      if (result) announce(`Line ${result.item.startLine}: ${toPlainText(result.quick)}`);
    }, 700);
  }

  function applyLanguageChrome(languageId) {
    const label = getLanguage(languageId).label;
    document.body.dataset.language = languageId;
    showProgramInput(takesInput(languageId));
    document.getElementById("currentLanguage").textContent = label;
    document.getElementById("emptyPromptLanguage").textContent = label;
    // Languages that can't run yet get no Output drawer and no Run button.
    const runnable = runAvailability(languageId).available;
    document.getElementById("outputDrawer").hidden = !runnable;
    workspace.classList.toggle("is-runnable", runnable);
    updateDrawerHead();
    storage.savePrefs({ languageId });
    if (nav.current === "lessons") lessons.refresh();
    renderOutputIdle();
  }

  // --- Toolbar actions -------------------------------------------------------------

  function confirmReplace(next) {
    const current = store.getState().source;
    if (!current.trim() || current === next) return true;
    return window.confirm("Replace the code in the editor? (Saved work in Profile is not affected.)");
  }

  // --- Settings ------------------------------------------------------------------

  const EDITOR_KEYS = ["fontSize", "lineHeight", "wrap", "lineNumbers", "currentLine"];

  // --- Empty editor (FRONTEND-FINAL-A) ---------------------------------------------
  // A prompt inside the empty editor, never part of the code; both it and the
  // empty Meaning panel load the starter example through the usual example
  // path (with its replacement confirmation).

  const emptyPrompt = document.getElementById("emptyPrompt");
  function updateEmptyPrompt() {
    emptyPrompt.hidden = store.getState().source.length > 0;
  }

  function loadExample(code) {
    if (!confirmReplace(code)) return false;
    store.load({ source: code, origin: "example", caret: { start: code.length, end: code.length } });
    editor.textarea.focus();
    return true;
  }

  function loadStarter() {
    const example = starterExample(store.getState().languageId);
    if (loadExample(example.code)) announce(`Loaded the example “${example.title}”.${example.runnable ? " Press Run to run it, or Explain to study it." : " Press Explain to study it; running C++ isn't available yet."}`);
  }
  document.getElementById("emptyExampleBtn").addEventListener("click", loadStarter);

  function applySettings(changed = null) {
    const s = preferences.get();
    const { theme, motion } = preferences.resolved();
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.motion = motion;
    const keys = changed || EDITOR_KEYS;
    const display = Object.fromEntries(keys.filter((k) => EDITOR_KEYS.includes(k)).map((k) => [k, s[k]]));
    if (Object.keys(display).length) editor.setDisplay(display);
    editor.setIndent(s.indent);
  }

  preferences.subscribe((_, changed) => applySettings(changed));

  document.getElementById("explainBtn").addEventListener("click", explain);

  // --- Run (JavaScript since Stage 7B, Python since Stage 7D, C# since Stage 8B) ---
  // Output belongs to one run of one source snapshot. A result for older code
  // is marked as such; a language change cancels the run and clears it.
  // Each language has its own runner and runtime; the Python and C# runtimes
  // are only downloaded when a program in that language is first run.

  const runBtn = document.getElementById("runBtn");
  const runLabel = document.getElementById("runLabel");
  const explainBtn = document.getElementById("explainBtn");

  // --- Output drawer (FRONTEND-FINAL-A) ---------------------------------------------
  // Collapsed on a fresh visit; Run opens it. Collapsing never stops a run
  // or discards its result, and streamed output doesn't reopen it.
  const drawer = document.getElementById("outputDrawer");
  const drawerBody = document.getElementById("outputBody");
  const drawerToggle = document.getElementById("outputToggle");
  const drawerSummary = document.getElementById("outputSummary");
  const inputIndicator = document.getElementById("inputIndicator");
  const inputToggle = document.getElementById("programInputToggle");
  let drawerOpen = false;

  function setDrawer(open) {
    drawerOpen = open;
    drawer.dataset.open = String(open);
    drawerBody.hidden = !open;
    drawerToggle.setAttribute("aria-expanded", String(open));
    drawerToggle.setAttribute("aria-label", open ? "Output, collapse" : "Output, expand");
    workspace.classList.toggle("has-output-open", open);
    updateDrawerHead();
  }

  function updateDrawerHead() {
    const input = takesInput(store.getState().languageId);
    inputToggle.hidden = drawerOpen || !input;
    inputIndicator.hidden = drawerOpen || !input || !inputBox.value;
    drawerSummary.hidden = drawerOpen || !drawerSummary.textContent;
  }

  drawerToggle.addEventListener("click", () => setDrawer(!drawerOpen));
  inputToggle.addEventListener("click", () => {
    setDrawer(true);
    inputBox.focus();
  });

  // --- Program input (Stage 8C) ---------------------------------------------------
  // Standard input for Python and C#, typed before Run. It is held only in
  // this text box: never in the draft, saved work, downloads, the address or
  // anywhere else, and it is cleared when the language changes or the code
  // is replaced. Each run takes the text as it is when Run is pressed.
  const inputArea = document.getElementById("programInputArea");
  const inputBox = document.getElementById("programInput");
  const inputStatus = document.getElementById("programInputStatus");
  inputBox.value = "";

  function takesInput(languageId) {
    const run = runAvailability(languageId);
    return Boolean(run.available && run.runtime.stdin);
  }

  function showProgramInput(shown) {
    inputArea.hidden = !shown;
    workspace.classList.toggle("has-program-input", shown);
  }

  function inputProblem(check = checkProgramInput(inputBox.value)) {
    if (check.ok) return "";
    if (check.reason === "too-large") {
      const bytes = new TextEncoder().encode(inputBox.value).length;
      return `This input is ${bytes.toLocaleString("en")} bytes. Run accepts at most ${PROGRAM_INPUT_MAX_BYTES.toLocaleString("en")} bytes (64 KiB) of input, so the program won't run with it. Nothing has been cut off: remove some text to run.`;
    }
    return "This input contains a broken character that can't be given to a program as text. Retype or remove the last characters you pasted.";
  }

  function renderInputStatus() {
    const problem = inputProblem();
    // Only when it changes: the status is a live region, and rewriting the
    // same text on every keystroke can be read out again.
    if (inputStatus.textContent !== problem) inputStatus.textContent = problem;
    inputStatus.classList.toggle("is-problem", Boolean(problem));
    inputBox.setAttribute("aria-invalid", String(Boolean(problem)));
  }

  function clearProgramInput() {
    if (!inputBox.value) return;
    inputBox.value = "";
    renderInputStatus();
    updateDrawerHead();
  }

  // What has changed since the run on screen: its code, its input or both.
  function staleness() {
    if (!shownRun) return { code: false, input: false };
    return { code: shownRun.revision !== store.getState().revision, input: shownRun.input !== null && shownRun.input !== inputBox.value };
  }

  inputBox.addEventListener("input", () => {
    updateDrawerHead();
    renderInputStatus();
    if (shownRun) output.markStale(staleness());
  });
  document.getElementById("clearInputBtn").addEventListener("click", () => {
    clearProgramInput();
    if (shownRun) output.markStale(staleness());
    inputBox.focus();
  });
  const output = createOutputView({
    root: outputContent,
    onSummary: (text, { problem, stale }) => {
      drawerSummary.textContent = text ? `${text}${stale ? " (out of date)" : ""}` : "";
      drawerSummary.title = drawerSummary.textContent;
      drawerSummary.classList.toggle("is-problem", problem);
      updateDrawerHead();
    },
  });
  const jsRunner = createJavaScriptRunner();
  const pythonRunner = createPythonRunner();
  const csharpRunner = createCSharpRunner();
  const runners = { quickjs: jsRunner, pyodide: pythonRunner, dotnet: csharpRunner };
  let shownRun = null; // { revision, languageId, runtimeId } of the output on screen

  const runnerFor = (languageId) => {
    const run = runAvailability(languageId);
    return run.available ? runners[run.runtime.id] : null;
  };
  const anyBusy = () => jsRunner.busy || pythonRunner.busy || csharpRunner.busy;
  function cancelRuns() {
    jsRunner.cancel();
    pythonRunner.cancel();
    csharpRunner.cancel();
  }

  // Every Python run is followed by a fresh interpreter; the panel says so
  // until it's ready.
  pythonRunner.subscribe((state) => {
    if (shownRun && shownRun.runtimeId === "pyodide" && shownRun.finished && !pythonRunner.busy) output.lifecycle(state);
  });

  // JavaScript, Python and C#: Run is the primary action and Explain the
  // secondary one. C++: no Run button; Explain is primary and a short note
  // says execution isn't available (FRONTEND-FINAL-A).
  function updateRunButton() {
    const running = anyBusy();
    const available = runAvailability(store.getState().languageId).available;
    runLabel.textContent = running ? "Stop" : "Run";
    runBtn.classList.toggle("is-running", running);
    runBtn.hidden = !available && !running;
    runBtn.setAttribute("aria-describedby", shownRun ? "runStatus" : "runNote");
    document.getElementById("runUnavailable").hidden = available || running;
    explainBtn.classList.toggle("primary-btn", !available && !running);
    explainBtn.classList.toggle("secondary-btn", available || running);
  }

  // New code was loaded or the language changed: any run in progress belongs
  // to the old code, so it is stopped and its output cleared.
  function renderOutputIdle() {
    const { languageId } = store.getState();
    cancelRuns();
    shownRun = null;
    const run = runAvailability(languageId);
    const note = run.available && run.runtime.id === "pyodide" && !pythonRunner.loaded
      ? `The first Python run downloads the Python runtime (about ${Math.round(run.runtime.downloadBytes / 1e6)} MB) from this site.`
      : run.available && run.runtime.id === "dotnet" && !csharpRunner.loaded
        ? `The first C# run downloads the C# compiler and the .NET runtime from this site: about ${Math.round(run.runtime.downloadBytes / 1e6)} MB, or less if the site compresses it. Nothing is downloaded until you press Run.`
        : "";
    output.idle({ runnable: run.available, label: getLanguage(languageId).label, note });
    updateRunButton();
  }

  async function runProgram() {
    // The run's snapshot: the code and, where the language reads it, the
    // program input, both as they are now. Later edits only mark the result.
    const snapshot = store.getState();
    const runner = runnerFor(snapshot.languageId);
    const runtimeId = runAvailability(snapshot.languageId).runtime.id;
    const input = takesInput(snapshot.languageId) ? inputBox.value : null;
    const current = { revision: snapshot.revision, languageId: snapshot.languageId, runtimeId, input, finished: false };
    shownRun = current;
    output.start({ runtimeId });
    const running = runner.run(snapshot.source, {
      ...(input !== null ? { input } : {}),
      onState: (state, info) => shownRun === current && output.state(state, info),
      onOutput: (stream, text) => shownRun === current && output.append(stream, text),
    });
    updateRunButton();
    const result = await running;
    // A newer run or a language change has replaced this output.
    if (shownRun !== current) {
      updateRunButton();
      return;
    }
    current.finished = true;
    output.finish(result, { stale: staleness(), source: snapshot.source, input });
    // The fresh interpreter may already be ready while the result was on its way.
    if (result.preparing && pythonRunner.lifecycle !== "preparing") output.lifecycle(pythonRunner.lifecycle);
    updateRunButton();
    announce(document.getElementById("runStatus")?.textContent || "");
  }

  runBtn.addEventListener("click", () => {
    if (anyBusy()) {
      cancelRuns();
      return;
    }
    setDrawer(true);
    const run = runAvailability(store.getState().languageId);
    if (!run.available) {
      shownRun = null;
      output.unavailable(run.message);
      updateRunButton();
      announce(run.message);
      return;
    }
    // Input that can't be given to the program in full isn't cut down: the
    // program isn't run.
    const problem = takesInput(store.getState().languageId) ? inputProblem() : "";
    if (problem) {
      shownRun = null;
      output.notRun(problem);
      updateRunButton();
      announce(`Not run. ${problem}`);
      return;
    }
    runProgram();
  });

  // Empties the editor (Clear code, New snippet), once the learner agreed.
  function emptyEditor() {
    clearTimeout(draftTimer);
    draftTimer = null;
    clearTimeout(suggestTimer);
    liveRunner.cancel();
    cancelRuns();
    storage.clearDraft();
    store.load({ source: "", origin: "clear" });
    if (detailed) setDetailed(false);
    renderOutputIdle();
    editor.textarea.focus();
  }

  document.getElementById("clearBtn").addEventListener("click", () => {
    fileMenu.close();
    if (store.getState().source.trim() && !window.confirm("Clear the editor? (Saved work in Profile is not affected.)")) return;
    emptyEditor();
  });

  // Profile's New snippet: the same replacement confirmation as other code
  // that replaces the editor's; cancelling changes nothing.
  function newSnippet() {
    if (!confirmReplace("")) return;
    emptyEditor();
    nav.show("workspace");
    requestAnimationFrame(() => editor.textarea.focus());
  }

  // File menu: Upload, Download, Clear.
  const fileMenu = createMenuButton({ button: document.getElementById("fileBtn"), menu: document.getElementById("fileMenu") });

  document.getElementById("downloadBtn").addEventListener("click", () => {
    fileMenu.close({ focusButton: true });
    // Save a draft still waiting from earlier typing now, so that save can't
    // fire after this note and clear it as if work had continued.
    if (draftTimer) saveDraftNow();
    const { source, languageId } = store.getState();
    if (!source) {
      setEditorStatus("There is no code to download yet.");
      return;
    }
    const name = downloadSource(source, languageId);
    setEditorStatus(`Downloaded ${name}. It contains only the code in the editor, not saved work or settings.`);
  });

  // Examples menu
  const examplesBtn = document.getElementById("examplesBtn");
  const examplesMenu = document.getElementById("examplesMenu");
  const examples = createMenuButton({
    button: examplesBtn,
    menu: examplesMenu,
    onOpen: () => {
      clear(examplesMenu);
      for (const example of getExamples(store.getState().languageId)) {
        examplesMenu.append(
          h(
            "button",
            {
              type: "button",
              role: "menuitem",
              class: "menu-item",
              onclick: () => {
                examples.close();
                loadExample(example.code);
              },
            },
            h("span", { class: "menu-item-title", text: example.title }),
            h("span", { class: "menu-item-status", text: example.status })
          )
        );
      }
    },
  });

  // --- Save (FRONTEND-FINAL-A) --------------------------------------------------
  // Names a copy of the editor's code and keeps it in saved work. Nothing in
  // the editor changes; Program input is never saved. Success is reported
  // only when storage accepted it.
  const saveBtn = document.getElementById("saveBtn");
  const saveDialog = document.getElementById("saveDialog");
  const saveForm = document.getElementById("saveDialogForm");
  const saveName = document.getElementById("saveName");
  const saveMessage = document.getElementById("saveNameMessage");

  function setSaveMessage(text, { invalid = false, problem = false } = {}) {
    saveMessage.textContent = text;
    saveMessage.classList.toggle("is-problem", invalid || problem);
    saveName.setAttribute("aria-invalid", String(invalid));
  }

  saveBtn.addEventListener("click", () => {
    if (draftTimer) saveDraftNow();
    const { source, languageId } = store.getState();
    if (!source.trim()) {
      setEditorStatus("There is no code to save yet.");
      announce("There is no code to save yet.");
      return;
    }
    saveName.value = `My ${getLanguage(languageId).label} code`;
    setSaveMessage("");
    saveDialog.showModal();
    saveName.focus();
    saveName.select();
  });

  saveName.addEventListener("input", () => {
    const name = saveName.value.trim();
    const taken = name && storage.listSaved().some((item) => item.name === name);
    setSaveMessage(taken ? `Saved work called “${name}” already exists. Saving keeps both.` : "");
  });

  saveForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = saveName.value.trim();
    if (!name) {
      setSaveMessage("Enter a name for this saved work.", { invalid: true });
      saveName.focus();
      return;
    }
    const { source, languageId } = store.getState();
    const result = storage.saveWork({ name, source, languageId, catalogueVersion: analysis.catalogueVersion });
    if (!result.ok) {
      setSaveMessage(`Couldn't save: ${storageFailure(result)}. Your code is still in the editor.`, { problem: true });
      announce(saveMessage.textContent);
      return;
    }
    saveDialog.close("saved");
    const message = `Saved “${result.item.name}” in this browser. It is listed in Profile.`;
    setEditorStatus(message);
    announce(message);
  });

  document.getElementById("saveCancelBtn").addEventListener("click", () => saveDialog.close("cancel"));
  saveDialog.addEventListener("close", () => saveBtn.focus());

  // Upload
  const fileInput = document.getElementById("fileInput");
  document.getElementById("uploadBtn").addEventListener("click", () => {
    fileMenu.close({ focusButton: true });
    fileInput.click();
  });
  fileInput.addEventListener("change", async () => {
    const file = fileInput.files && fileInput.files[0];
    fileInput.value = "";
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      renderSuggestion(null);
      announce("That file is too large to open here.");
      window.alert(`That file is larger than ${MAX_UPLOAD_BYTES / 1024} KB. Please open a smaller code file.`);
      return;
    }
    const text = await file.text();
    if (text.includes("\u0000")) {
      window.alert("That doesn't look like a text code file.");
      return;
    }
    if (!confirmReplace(text)) return;
    store.load({ source: text, origin: "upload" });
    const byExtension = languageForFileName(file.name);
    if (byExtension && byExtension.id !== store.getState().languageId) {
      forcedSuggestion = { languageId: byExtension.id, reason: `${file.name} looks like a ${byExtension.label} file. Switch to ${byExtension.label}?` };
      updateSuggestion();
    }
    editor.textarea.focus();
    announce(`Opened ${file.name}.`);
  });

  // Keyboard: Escape leaves detailed view.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && detailed && document.getElementById("detailView").contains(document.activeElement)) backToLive();
  });

  // Narrow ↔ wide changes keep the right panel visible.
  window.matchMedia(NARROW).addEventListener?.("change", () => {
    if (detailed) setDetailed(true);
  });

  // --- Start --------------------------------------------------------------------

  applySettings();
  setDrawer(false);
  applyLanguageChrome(startLanguage);
  if (draft && draft.source) {
    store.load({ source: draft.source, languageId: startLanguage, origin: "draft", caret: draft.caret });
  } else {
    scheduleAnalysis(0);
  }
  updateEmptyPrompt();
  nav.start();
  // Diagnostics for tests and measurements (runners: lifecycle and stats).
  window.__iseecode = { store, preferences, runners: { javascript: jsRunner, python: pythonRunner, csharp: csharpRunner }, get analysis() { return analysis; } };
}

document.addEventListener("DOMContentLoaded", initApp);
