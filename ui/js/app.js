// ISeeCode application wiring.
//
// R4: the workspace holds several documents (tabs). The source store always
// holds the active one; switching documents loads another into it, and what
// belongs to a document only while the page is open (scroll, walkthrough,
// output, program input) is kept beside it.
//
// Every source change — typing, paste, upload, lessons, draft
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
import { cleanName, createDocuments, isUntitledName, MAX_DOCUMENTS, NAME_MAX } from "./core/documents.js";
import { createPreferences } from "./core/preferences.js";
import { createPalettePreview } from "./core/palettePreview.js";
import { downloadSource } from "./core/download.js";
import { createEditorView } from "./views/editorView.js";
import { createLearningPanel } from "./views/learningPanel.js";
import { createHeaderMenus } from "./views/headerMenus.js";
import { createNavigation } from "./views/navigation.js";
import { createHomeView } from "./views/homeView.js";
import { createLessonsView } from "./views/lessonsView.js";
import { createLessonPractice } from "./views/lessonPractice.js";
import { createProfileView, failure as storageFailure } from "./views/profileView.js";
import { createContextMenu, createMenuButton } from "./views/menu.js";
import { createSettingsView } from "./views/settingsView.js";
import { createHelpView } from "./views/helpView.js";
import { createTour } from "./views/tour.js";
import { append, clear, h, keepCodeBlocksReachable, keepScrollableReachable } from "./views/render.js";
import { createOutputView } from "./views/outputView.js";
import { createJavaScriptRunner } from "./run/javascriptRunner.js";
import { createPythonRunner } from "./run/pythonRunner.js";
import { createCSharpRunner } from "./run/csharpRunner.js";
import { createRunCoordinator } from "./run/runCoordinator.js";
import { checkProgramInput, PROGRAM_INPUT_MAX_BYTES } from "./run/programInput.js";
import { interactiveInputSupported } from "./run/runtimeManifest.js";
import { createLessonEngine } from "./kiddy/lessonEngine.js";
import { createChatView } from "./kiddy/chatView.js";
import { createAttention } from "./kiddy/attention.js";
import { CONTENT } from "./kiddy/content.js";

const MAX_UPLOAD_BYTES = 256 * 1024;
// Below this width the workspace stacks and the detailed walkthrough becomes
// a reading view (keep in step with layout.css).
const NARROW = "(max-width: 1023px)";

function initApp() {
  const palette = createPalettePreview();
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
  const preferred = isLanguageId(prefs.languageId) ? prefs.languageId : DEFAULT_LANGUAGE_ID;

  // R4: the open documents. The single draft kept before R4 becomes the
  // first document (or, when documents are already stored, a "Recovered
  // draft" beside them, unless one of them holds the same code). The draft is
  // removed only once documents holding it are stored and read back.
  const stored = storage.loadDocuments();
  const docs = createDocuments({
    documents: stored.documents.map((d) => ({ ...d, languageId: d.languageId || preferred })),
    activeId: stored.activeId,
    languageId: preferred,
  });
  const draft = storage.loadDraft();
  let pendingDraft = null;
  if (draft && draft.source) {
    const languageId = isLanguageId(draft.languageId) ? draft.languageId : preferred;
    pendingDraft = draft.source;
    const only = docs.list.length === 1 && !docs.list[0].source ? docs.list[0] : null;
    if (only) docs.update(only.id, { source: draft.source, languageId, caret: draft.caret });
    else if (!docs.list.some((d) => d.source === draft.source && d.languageId === languageId)) {
      docs.activate(docs.add({ name: "Recovered draft", source: draft.source, languageId, caret: draft.caret }, { force: true }).id);
    }
  }
  const startLanguage = docs.active().languageId;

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

  // Kiddy Mode: what a guided lesson listens to (kiddy/lessonEngine.js): the
  // workspace's own source, document, Explain and run events, each with the
  // document and revision it belongs to. Set up with the lesson, below.
  let emitLesson = () => {};
  // Kiddy Chat's idle scene and catalogue (set up with the lesson, below):
  // whether the scene can be seen changed; the active document's language
  // changed.
  let refreshKiddyScene = () => {};
  let kiddyLanguageChanged = () => {};
  // The editor tokens a lesson step points at.
  let lessonSpot = [];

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
    // Kid mode calls the walkthrough "Summary".
    walkName: () => (palette.enabled ? "Summary" : "Walkthrough"),
  });

  // The header's Modes and Languages lists (created below, once Home is).
  let headerMenus = null;
  // The lessons' inline practice (R6; created with the runners, below).
  let practice = null;
  const nav = createNavigation({
    // Leaving the workspace: remember the editor's place while it is still
    // shown (saved after hiding, the scroll position read as 0).
    onLeave: (from, to) => {
      headerMenus?.close();
      if (from === "workspace" && to !== "workspace" && (!savedEditorView || document.activeElement === editor.textarea)) savedEditorView = editor.getView();
      // Lessons: remember the place for Resume; coming back starts at the
      // first lesson (lessons.enter).
      if (from === "lessons" && to !== "lessons") lessons.leave();
      if (from === "workspace" && to !== "workspace") tour.leave();
      if (from === "home" && to !== "home") home.hide();
    },
    onView: (view, { initial, history: how } = {}) => {
      emitLesson({ type: "view", view });
      refreshKiddyScene();
      if (view === "workspace") {
        requestAnimationFrame(() => editor.restoreView(savedEditorView, { focus: false }));
        tour.showOffer();
        return;
      }
      // Back or Forward to Home: back to the place it was left (its stop
      // and scroll position, HOME-SCROLL-JOURNEY); otherwise its top.
      updateAccent();
      if (view === "home") home.show({ restore: !initial && how === "none" ? history.state : null });
      if (view === "lessons") lessons.enter();
      if (view === "help") help.show();
      if (view === "profile") profile.render();
      if (view === "settings") settings.render();
    },
  });

  const help = createHelpView({ root: document.querySelector('[data-view="help"]') });

  // A language chosen at Home's brain or in the header's Languages list
  // opens the workspace with it, without replacing any code: an empty
  // active document takes the language; one with code in another language
  // is kept and a new, empty document opens in the chosen language (like
  // New document). At the document limit nothing changes and the limit is
  // explained. From Lessons (the header's Languages list), the same, but
  // the reader stays in Lessons, which shows that language's lessons.
  function openWithLanguage(id, { stay = false } = {}) {
    syncActive();
    const { source, languageId } = store.getState();
    let refused = false;
    if (languageId !== id) {
      if (!source.trim()) store.setLanguage(id);
      else if (canOpen()) openDocument({ source: "", languageId: id, origin: "home" });
      else refused = true;
    }
    if (stay) {
      renderDocTabs();
      if (refused) announce(LIMIT_MESSAGE);
      return;
    }
    nav.show("workspace");
    editor.textarea.focus({ preventScroll: true });
    if (refused) {
      setEditorStatus(LIMIT_MESSAGE);
      announce(LIMIT_MESSAGE);
    } else renderDocTabs();
  }

  // Choosing a language while reading Lessons (language checkpoint, 3
  // November 2026): Lessons opens that language's first lesson (the
  // language already shown changes nothing), and the choice becomes a
  // history entry with the same URL, so Back returns to the earlier
  // language and lesson and Forward to this one. The entries record only
  // { languageId, lessonId } beside whatever state they already had. The
  // workspace's own handling (openWithLanguage) comes first, unchanged.
  function chooseLessonLanguage(id) {
    const before = lessons.place;
    if (!lessons.selectLanguage(id)) return;
    const state = history.state && typeof history.state === "object" ? history.state : {};
    history.replaceState({ ...state, lessons: before }, "");
    history.pushState({ ...state, lessons: lessons.place }, "");
  }
  // Back or Forward to one of those entries restores its place; it is not a
  // new choice, so no document changes.
  window.addEventListener("popstate", (event) => {
    const place = event.state && typeof event.state === "object" ? event.state.lessons : null;
    if (place && nav.current === "lessons") lessons.restore(place);
  });

  // The page's language accent (body[data-accent], tokens.css): the
  // language of what is on screen. The workspace (and Help, Profile,
  // Settings) use the active document's; Lessons the catalogue's; Home has
  // its own design and none.
  function updateAccent() {
    const view = nav.current;
    const id = view === "home" ? null : view === "lessons" ? lessons?.languageId : store.getState().languageId;
    if (id) document.body.dataset.accent = id;
    else delete document.body.dataset.accent;
  }

  // Home (HOME-JOURNEY).
  const home = createHomeView({
    root: document.querySelector('[data-view="home"]'),
    getLanguageId: () => store.getState().languageId,
    onChooseLanguage: openWithLanguage,
    onOpenWorkspace: () => nav.show("workspace"),
    // A lesson at the brain: that lesson, as the learning panel opens one.
    onOpenLesson: (id) => {
      nav.show("lessons");
      lessons.open(id, { focus: true });
    },
  });

  // Header Modes: Kid previews the palette in the existing workspace;
  // Normal exits it. Otherwise Normal and Pro open their Home details.
  // No mode choice replaces the active document or changes its language.
  headerMenus = createHeaderMenus({
    onMode: (id) => {
      if (id === "kiddy") {
        palette.set(true);
        modeChanged();
        if (nav.current !== "workspace") nav.show("workspace");
        editor.textarea.focus({ preventScroll: true });
        return;
      }
      if (id === "normal" && palette.enabled) {
        palette.set(false);
        modeChanged();
        if (nav.current !== "workspace") nav.show("workspace");
        editor.textarea.focus({ preventScroll: true });
        return;
      }
      if (palette.enabled) {
        palette.set(false);
        modeChanged();
      }
      if (nav.current !== "home") nav.show("home");
      home.openMode(id);
    },
    onLanguage: (id) => {
      const inLessons = nav.current === "lessons";
      openWithLanguage(id, { stay: inLessons });
      // After the workspace's handling, which redraws the lesson shown.
      if (inLessons) chooseLessonLanguage(id);
    },
    getLanguageId: () => store.getState().languageId,
  });

  // Modes (footer): Home, at its Modes section. The navigation has shown
  // Home by now (its click handler runs first).
  for (const link of document.querySelectorAll("[data-nav-anchor]")) {
    link.addEventListener("click", (event) => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      home.goTo(link.dataset.navAnchor);
    });
  }

  const lessons = createLessonsView({
    root: document.querySelector('[data-view="lessons"]'),
    getLanguageId: () => store.getState().languageId,
    onLanguageShown: () => updateAccent(),
    // A history entry that records a place in Lessons (one made by choosing
    // a language there) follows the reader to other lessons, so Back and
    // Forward return to where they were.
    onPlace: (place) => {
      const state = history.state;
      if (nav.current === "lessons" && state && typeof state === "object" && state.lessons) history.replaceState({ ...state, lessons: place }, "");
    },
    onTry: (code, languageId) => {
      if (!confirmReplace(code)) return;
      store.load({ source: code, languageId, origin: "lesson" });
      nav.show("workspace");
      editor.textarea.focus();
    },
    onBack: () => nav.show("workspace"),
    getPractice: () => practice,
  });

  const profile = createProfileView({
    root: document.querySelector('[data-view="profile"]'),
    storage,
    onNew: () => newSnippet(),
    onGoToEditor: () => {
      nav.show("workspace");
      requestAnimationFrame(() => document.getElementById("saveBtn").focus());
    },
    // R4: saved work opens in its own document (or the empty active one),
    // so nothing in the editor is replaced. Saved before languages were
    // recorded: the selected language, with a switch offered if the code
    // clearly looks like another one.
    onOpen: (item) => {
      if (!canOpen()) {
        profile.say(LIMIT_MESSAGE);
        return;
      }
      openDocument({ name: item.name, source: item.source, languageId: item.languageId || store.getState().languageId, origin: "saved" });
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

  // Quick tour (R5.4): offered on the first visit to the workspace, and
  // replayable from the top bar and Help. It only points at controls.
  const tour = createTour({
    root: document.body,
    storage,
    getLanguageId: () => store.getState().languageId,
    isWorkspace: () => nav.current === "workspace",
    // The workspace tutorial and the lesson never run at once.
    onStart: () => emitLesson({ type: "tour" }),
    onClose: () => emitLesson({ type: "tour-closed" }),
  });
  for (const link of document.querySelectorAll("[data-tour-start]")) {
    link.addEventListener("click", () => {
      nav.show("workspace");
      requestAnimationFrame(() => tour.start());
    });
  }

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
    sessionOf(docs.activeId).walk = { analysis: fresh, focusIndex, source: state.source, languageId: state.languageId };
    setDetailed(true);
    announce(`Detailed explanation ready: ${fresh.results.length} constructs.`);
    emitLesson({ type: "explain", docId: docs.activeId, revision: state.revision });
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
    refreshKiddyScene();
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

    // A lesson demonstration went through the editor's own undoable insert
    // (editor.insertAs): the editor already shows it.
    const programmatic = !["typing", "paste", "keyboard", "lesson-demo"].includes(change.origin);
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
      renderDocTabs();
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

    // Switching documents restores that document's walkthrough itself
    // (enterDocument).
    if (change.origin !== "document") {
      if (learning.snapshot && learning.snapshot.languageId !== state.languageId) {
        const previous = getLanguage(learning.snapshot.languageId).label;
        learning.discard();
        sessionOf(docs.activeId).walk = null;
        if (detailed) {
          setDetailed(false);
          announce(`The ${previous} walkthrough was removed. Explaining as ${getLanguage(state.languageId).label}.`);
        }
      } else if (learning.snapshot) {
        learning.markStale(learning.snapshot.revision !== state.revision);
      }
    }
    scheduleAnalysis(change.origin === "typing" ? 40 : 0);

    clearTimeout(suggestTimer);
    if (change.origin === "typing") suggestTimer = setTimeout(updateSuggestion, 1200);
    else updateSuggestion();

    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDocumentsNow, change.origin === "typing" ? 400 : 0);
    updateEmptyPrompt();
    emitLesson({ type: "source", docId: docs.activeId, revision: state.revision, origin: change.origin, changeType: change.type, languageId: state.languageId });
  });

  // --- Draft ------------------------------------------------------------------------

  const editorStatus = document.getElementById("editorStatus");
  let draftProblem = false;

  function setEditorStatus(text, { warning = false } = {}) {
    editorStatus.textContent = text;
    editorStatus.classList.toggle("is-warning", warning);
  }

  // The active document's code, language and caret, from the store.
  function syncActive() {
    const { source, languageId, caret } = store.getState();
    docs.update(docs.activeId, { source, languageId, caret });
  }

  // Stores every open document, always from the latest state (never a
  // stale snapshot), and says so when the browser refuses: the code stays in
  // the editor either way. An empty workspace (one empty "Untitled 1")
  // stores nothing.
  function saveDocumentsNow() {
    clearTimeout(draftTimer);
    draftTimer = null;
    syncActive();
    const list = docs.list;
    const empty = list.length === 1 && !list[0].source && list[0].name === "Untitled 1";
    const result = empty ? storage.clearDocuments() : storage.saveDocuments(docs.serialize());
    document.body.dataset.draft = result.ok ? "saved" : "unsaved";
    if (!result.ok && !draftProblem) {
      draftProblem = true;
      setEditorStatus(
        result.error === "quota"
          ? "Your code isn't being saved: this browser's storage is full. It stays here while this page is open. To keep a copy, use File, then Download code."
          : "Your code isn't being saved: storage is blocked in this browser. It stays here while this page is open. To keep a copy, use File, then Download code.",
        { warning: true }
      );
    } else if (result.ok) {
      // Also retires an earlier "Downloaded …" note once work continues.
      draftProblem = false;
      setEditorStatus("");
    }
    // The draft from before R4 goes once the stored documents hold its code
    // (or the learner has emptied the workspace since).
    if (result.ok && pendingDraft !== null && (empty || storage.loadDocuments().documents.some((d) => d.source === pendingDraft))) {
      storage.clearDraft();
      pendingDraft = null;
    }
  }

  // Leaving or hiding the page saves documents still waiting to be stored.
  window.addEventListener("pagehide", () => {
    if (draftTimer) saveDocumentsNow();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden" && draftTimer) saveDocumentsNow();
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
    document.body.dataset.language = languageId;
    updateAccent();
    kiddyLanguageChanged(languageId);
    showProgramInput(takesInput(languageId));
    tour?.refresh();
    // Languages that can't run yet get no Output drawer and no Run button.
    const runnable = runAvailability(languageId).available;
    document.getElementById("outputDrawer").hidden = !runnable;
    workspace.classList.toggle("is-runnable", runnable);
    updateDrawerHead();
    storage.savePrefs({ languageId });
    if (nav.current === "lessons") lessons.refresh();
    renderOutputIdle();
  }

  // --- Documents (R4) -------------------------------------------------------------
  // A tab for each open document. What a document keeps only while the page
  // is open: the editor's scroll, whether its walkthrough was showing, the
  // walkthrough itself, the output of its last finished run and its program
  // input (never stored). Switching runs through leaveDocument and
  // enterDocument, so every way of switching (a tab, opening, closing)
  // behaves the same.
  const session = new Map();
  function sessionOf(id) {
    if (!session.has(id)) session.set(id, { view: null, detailed: false, walk: null, output: null, interrupted: false, input: "" });
    return session.get(id);
  }
  const docTabs = document.getElementById("docTabs");
  const LIMIT_MESSAGE = `Up to ${MAX_DOCUMENTS} documents can be open at once. Close one to open another.`;

  // The tab being renamed in place, and the name typed so far (kept when
  // the tabs are redrawn meanwhile, for example by a language change).
  let renaming = null;

  const PIN_ICON = '<svg class="doc-pin" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M6 2.5h4l-.6 4 2.1 2.2v1H4.5v-1L6.6 6.5zM8 9.7V14" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const pinIcon = () => {
    const holder = document.createElement("span");
    holder.innerHTML = PIN_ICON;
    return holder.firstChild;
  };

  function renderDocTabs() {
    // The active document's language and name follow the store.
    syncActive();
    const hadFocus = docTabs.contains(document.activeElement);
    const renameFocused = document.activeElement?.classList.contains("doc-rename");
    const scrolled = docTabs.scrollLeft;
    clear(docTabs);
    for (const doc of docs.list) {
      const active = doc.id === docs.activeId;
      const item = h("li", { class: `doc-item${active ? " is-active" : ""}${doc.pinned ? " is-pinned" : ""}`, dataset: { doc: doc.id } });
      if (renaming?.id === doc.id) {
        item.classList.add("is-renaming");
        item.append(
          h("input", {
            type: "text",
            class: "doc-rename",
            value: renaming.value,
            maxlength: String(NAME_MAX),
            spellcheck: "false",
            autocomplete: "off",
            "aria-label": `Rename ${doc.name}`,
            "aria-describedby": "renameHelp",
            "aria-invalid": renaming.invalid ? "true" : "false",
          })
        );
      } else {
        append(item, [
          h(
            "button",
            {
              type: "button",
              class: "doc-tab",
              "aria-current": active ? "true" : null,
              tabindex: active ? "0" : "-1",
              title: doc.pinned ? `${doc.name} (pinned)` : doc.name,
              dataset: { doc: doc.id },
              onclick: () => switchDocument(doc.id),
            },
            doc.pinned ? pinIcon() : null,
            h("span", { class: "doc-tab-name", text: doc.name }),
            // A space, so the name reads "Untitled 1 C++" (not shown: flex).
            " ",
            h("span", { class: "doc-tab-lang", text: getLanguage(doc.languageId).label }),
            doc.pinned ? h("span", { class: "sr-only", text: ", pinned" }) : null
          ),
          // Tab actions (Rename, Pin, Close), also on a right-click or
          // Shift+F10 on the tab. Shown on the active tab.
          active
            ? h(
                "button",
                {
                  type: "button",
                  class: "doc-actions",
                  "aria-label": `Actions for ${doc.name}`,
                  title: "Tab actions",
                  "aria-haspopup": "menu",
                  "aria-expanded": "false",
                  "aria-controls": "tabMenu",
                  onclick: (event) => (tabMenu.isOpen ? tabMenu.close() : openTabMenu(doc.id, { at: event.currentTarget, button: event.currentTarget })),
                },
                h("span", { "aria-hidden": "true", text: "⋯" })
              )
            : null,
          // Reached by pointer; from the keyboard, Delete on a tab, the tab
          // menu or File → Close document closes it. A pinned tab has no ×
          // (Close tab in its menu still asks first, like any close).
          doc.pinned ? null : h("button", { type: "button", class: "doc-close", tabindex: "-1", "aria-label": `Close ${doc.name}`, title: `Close ${doc.name}`, onclick: () => closeDocument(doc.id) }, h("span", { "aria-hidden": "true", text: "×" })),
        ]);
      }
      docTabs.append(item);
    }
    // The strip keeps its place, then scrolls sideways just enough to show
    // the active tab (or the one being renamed).
    docTabs.scrollLeft = scrolled;
    const shown = (docTabs.querySelector(".doc-item.is-renaming") || docTabs.querySelector(".doc-item.is-active")).getBoundingClientRect();
    const strip = docTabs.getBoundingClientRect();
    if (shown.left < strip.left) docTabs.scrollLeft -= strip.left - shown.left;
    else if (shown.right > strip.right) docTabs.scrollLeft += shown.right - strip.right;
    if (renameFocused) docTabs.querySelector(".doc-rename")?.focus({ preventScroll: true });
    else if (hadFocus) docTabs.querySelector(".doc-tab[aria-current]")?.focus({ preventScroll: true });
  }

  const tabFor = (id) => docTabs.querySelector(`.doc-tab[data-doc="${CSS.escape(id)}"]`);

  // Focus on a tab, which becomes the tab stop of the strip.
  function focusTab(id) {
    const tab = tabFor(id);
    if (!tab) return;
    for (const other of docTabs.querySelectorAll(".doc-tab")) other.tabIndex = other === tab ? 0 : -1;
    tab.focus();
  }

  // --- Tab menu: Rename, Pin tab / Unpin tab, Close tab ---------------------
  // Acts on the tab it was opened for, which needn't be the active one:
  // renaming or pinning another tab doesn't switch to it.
  const tabMenu = createContextMenu({ label: "Tab actions", id: "tabMenu" });

  function openTabMenu(id, { at, button = null }) {
    const doc = docs.get(id);
    if (!doc) return;
    tabMenu.element.dataset.for = id;
    tabMenu.open({
      at,
      button,
      focusTo: button || tabFor(id),
      entries: [
        { id: "rename", label: "Rename", onSelect: () => startRename(id) },
        { id: "pin", label: doc.pinned ? "Unpin tab" : "Pin tab", onSelect: () => togglePin(id) },
        {
          id: "close",
          label: "Close tab",
          onSelect: () => {
            closeDocument(id);
            // Closed, or kept after Cancel: focus stays on the tabs.
            if (!docTabs.contains(document.activeElement)) focusTab(docs.get(id) ? id : docs.activeId);
          },
        },
      ],
    });
  }

  docTabs.addEventListener("contextmenu", (event) => {
    const item = event.target.closest(".doc-item");
    if (!item || item.classList.contains("is-renaming")) return;
    event.preventDefault();
    // Already opened by Shift+F10 or the context-menu key (keydown below).
    if (tabMenu.isOpen && tabMenu.element.dataset.for === item.dataset.doc) return;
    // A right-click opens at the pointer; anything else, under the tab.
    openTabMenu(item.dataset.doc, { at: event.button === 2 ? { x: event.clientX, y: event.clientY } : item });
  });

  function togglePin(id) {
    const doc = docs.get(id);
    if (!doc) return;
    syncActive();
    docs.setPinned(id, !doc.pinned);
    renderDocTabs();
    saveDocumentsNow();
    focusTab(id);
    announce(doc.pinned ? `Pinned ${doc.name}. Pinned tabs stay first.` : `Unpinned ${doc.name}.`);
  }

  // Renaming in place: Enter keeps the new name, Escape keeps the old one; a
  // blank name isn't accepted (Enter says so, leaving the field open; moving
  // away keeps the old name). Code, language, input, cursor and scroll are
  // untouched.
  function startRename(id = docs.activeId) {
    const doc = docs.get(id);
    if (!doc) return;
    renaming = { id, value: doc.name, invalid: false };
    setEditorStatus("");
    renderDocTabs();
    const field = docTabs.querySelector(".doc-rename");
    field.focus();
    field.select();
  }

  function finishRename({ keep, refocus = true }) {
    if (!renaming) return;
    const { id, value } = renaming;
    if (keep) {
      const result = docs.rename(id, value);
      if (!result.ok) {
        renaming.invalid = true;
        const field = docTabs.querySelector(".doc-rename");
        field?.setAttribute("aria-invalid", "true");
        setEditorStatus("A tab needs a name. Type one, or press Escape to keep the old name.", { warning: true });
        announce("A tab needs a name. Type one, or press Escape to keep the old name.");
        return;
      }
      renaming = null;
      setEditorStatus("");
      renderDocTabs();
      saveDocumentsNow();
      announce(`Renamed to ${result.name}.`);
    } else {
      renaming = null;
      if (editorStatus.classList.contains("is-warning") && !draftProblem) setEditorStatus("");
      renderDocTabs();
    }
    if (refocus) focusTab(id);
  }

  docTabs.addEventListener("input", (event) => {
    if (!event.target.classList.contains("doc-rename") || !renaming) return;
    renaming.value = event.target.value;
    if (renaming.invalid && event.target.value.trim()) {
      renaming.invalid = false;
      event.target.setAttribute("aria-invalid", "false");
    }
  });
  docTabs.addEventListener("keydown", (event) => {
    if (!event.target.classList.contains("doc-rename")) return;
    if (event.key === "Enter") {
      event.preventDefault();
      finishRename({ keep: true });
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      finishRename({ keep: false });
    }
  });
  // Moving away keeps a usable name and drops a blank one.
  docTabs.addEventListener("focusout", (event) => {
    if (!event.target.classList.contains("doc-rename") || !renaming) return;
    if (!event.target.isConnected) return;
    finishRename({ keep: Boolean(cleanName(renaming.value)), refocus: false });
  });

  // Double-click renames. Listened for on the list: the first click of a
  // double-click on another tab switches to it and redraws the tabs.
  docTabs.addEventListener("dblclick", (event) => {
    const tab = event.target.closest(".doc-tab");
    if (tab) startRename(tab.dataset.doc);
  });

  // Arrow keys, Home and End move between the tabs; Enter or Space opens
  // one; Delete closes it (asking first when its code isn't in saved work);
  // Shift+F10 or the context-menu key opens its menu.
  docTabs.addEventListener("keydown", (event) => {
    const tabs = [...docTabs.querySelectorAll(".doc-tab")];
    const at = tabs.indexOf(document.activeElement);
    if (at < 0) return;
    if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) {
      event.preventDefault();
      openTabMenu(tabs[at].dataset.doc, { at: tabs[at].closest(".doc-item") });
      return;
    }
    if (event.key === "Delete") {
      event.preventDefault();
      closeDocument(tabs[at].dataset.doc);
      return;
    }
    const next = { ArrowRight: tabs[(at + 1) % tabs.length], ArrowLeft: tabs[(at - 1 + tabs.length) % tabs.length], Home: tabs[0], End: tabs[tabs.length - 1] }[event.key];
    if (!next) return;
    event.preventDefault();
    for (const tab of tabs) tab.tabIndex = tab === next ? 0 : -1;
    next.focus();
  });

  function leaveDocument() {
    const kept = sessionOf(docs.activeId);
    syncActive();
    kept.view = nav.current === "workspace" ? editor.getView() : savedEditorView;
    kept.detailed = detailed;
    kept.input = inputBox.value;
    kept.output = null;
    kept.interrupted = false;
    if (shownRun && !shownRun.finished) {
      // One run at a time: a run still going belongs to this document, so it
      // is cancelled. Its late result can't reach another document's output:
      // runProgram drops a result whose run is no longer shownRun.
      shownRun = null;
      cancelRuns();
      kept.interrupted = true;
    } else if (shownRun) {
      kept.output = { run: shownRun, saved: output.detach() };
      shownRun = null;
    }
  }

  function enterDocument({ focusEditor = false } = {}) {
    const doc = docs.active();
    const kept = sessionOf(doc.id);
    store.load({ source: doc.source, languageId: doc.languageId, origin: "document", caret: doc.caret });
    inputBox.value = kept.input;
    renderInputStatus();
    if (kept.output) {
      // Output and walkthrough are fresh only if the code is what they were
      // made from (revisions start again when a document is loaded).
      shownRun = kept.output.run;
      shownRun.revision = shownRun.source === doc.source ? store.getState().revision : -1;
      output.attach(kept.output.saved);
      output.markStale(staleness());
      if (shownRun.runtimeId === "pyodide" && !pythonRunner.busy) output.lifecycle(pythonRunner.lifecycle);
    } else if (kept.interrupted) {
      output.interrupted();
    }
    kept.output = null;
    kept.interrupted = false;
    updateRunButton();
    updateDrawerHead();
    if (kept.walk && kept.walk.languageId === doc.languageId) {
      const fresh = kept.walk.source === doc.source;
      learning.buildDetailed({ analysis: kept.walk.analysis, focusIndex: kept.walk.focusIndex, key: { revision: fresh ? store.getState().revision : -1, languageId: doc.languageId } });
      learning.markStale(!fresh);
    } else {
      learning.discard();
    }
    if (kept.detailed) {
      if (!learning.snapshot) learning.showPlaceholder();
      setDetailed(true);
    } else if (detailed) {
      setDetailed(false);
    }
    renderDocTabs();
    const view = kept.view || { caret: doc.caret, scrollTop: 0, scrollLeft: 0 };
    if (nav.current === "workspace") {
      savedEditorView = null;
      requestAnimationFrame(() => editor.restoreView(view, { focus: focusEditor }));
    } else {
      savedEditorView = view;
    }
    emitLesson({ type: "document", docId: doc.id });
  }

  function switchDocument(id) {
    if (id === docs.activeId || !docs.get(id)) return;
    leaveDocument();
    docs.activate(id);
    enterDocument();
    saveDocumentsNow();
    const doc = docs.active();
    announce(`${doc.name}, ${getLanguage(doc.languageId).label}.`);
  }

  // An empty, untitled active document is used for new code rather than
  // left behind empty.
  const reusable = () => !store.getState().source && isUntitledName(docs.active().name);
  const canOpen = () => reusable() || !docs.full;

  // Opens code in a new document after the active one (or in the empty
  // active one). Returns false when the limit is reached.
  function openDocument({ name, source, languageId = store.getState().languageId, origin }) {
    if (reusable()) {
      if (name) docs.rename(docs.activeId, name);
      store.load({ source, languageId, origin });
      renderDocTabs();
      return true;
    }
    syncActive();
    const doc = docs.add({ name, source, languageId });
    if (!doc) return false;
    leaveDocument();
    docs.activate(doc.id);
    enterDocument();
    saveDocumentsNow();
    return true;
  }

  function newDocument() {
    syncActive();
    const doc = docs.add({ languageId: store.getState().languageId });
    if (!doc) {
      setEditorStatus(LIMIT_MESSAGE);
      announce(LIMIT_MESSAGE);
      return false;
    }
    leaveDocument();
    docs.activate(doc.id);
    enterDocument({ focusEditor: true });
    saveDocumentsNow();
    announce(`New document: ${doc.name}.`);
    return true;
  }

  // A document's code is "in saved work" when saved work holds exactly that
  // code in that language. Closing anything else asks first.
  function inSavedWork(doc) {
    return storage.listSaved().some((item) => item.source === doc.source && (item.languageId || doc.languageId) === doc.languageId);
  }

  function closeDocument(id = docs.activeId) {
    syncActive();
    const doc = docs.get(id);
    if (!doc) return;
    if (doc.source.trim() && !inSavedWork(doc) && !window.confirm(`Close “${doc.name}”? Its code isn't in saved work, so closing removes it from this browser. To keep it, cancel, then use Save or File → Download code.`)) return;
    const wasActive = id === docs.activeId;
    const hadFocus = docTabs.contains(document.activeElement);
    if (wasActive && shownRun) {
      if (!shownRun.finished) cancelRuns();
      shownRun = null;
    }
    session.delete(id);
    docs.remove(id);
    if (wasActive) enterDocument();
    else renderDocTabs();
    if (hadFocus || wasActive) docTabs.querySelector(".doc-tab[aria-current]")?.focus();
    saveDocumentsNow();
    announce(`Closed ${doc.name}.`);
    emitLesson({ type: "closed", docId: id });
  }

  document.getElementById("newDocBtn").addEventListener("click", newDocument);

  // --- Toolbar actions -------------------------------------------------------------

  function confirmReplace(next) {
    const current = store.getState().source;
    if (!current.trim() || current === next) return true;
    return window.confirm("Replace the code in the editor? (Saved work in Profile is not affected.)");
  }

  // --- Settings ------------------------------------------------------------------

  const EDITOR_KEYS = ["fontSize", "lineHeight", "wrap", "lineNumbers", "currentLine"];

  // --- Empty editor ----------------------------------------------------------
  // "Write your code here." is the editor's placeholder, never part of the
  // code. While the editor is empty, a note under it points to Lessons for
  // examples (the workspace has no example menu of its own).

  const emptyNote = document.getElementById("emptyNote");
  // Pressing the Lessons link mustn't take focus from the editor first: the
  // editor's key hints would disappear and move the link from under the
  // pointer before the click. (The keyboard is unaffected.)
  emptyNote.addEventListener("mousedown", (event) => {
    if (event.target.closest("a")) event.preventDefault();
  });
  function updateEmptyPrompt() {
    emptyNote.hidden = store.getState().source.length > 0;
  }

  function applySettings(changed = null) {
    const s = preferences.get();
    const { theme, motion, contrast } = preferences.resolved();
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.motion = motion;
    document.documentElement.dataset.contrast = contrast;
    const keys = changed || EDITOR_KEYS;
    const display = Object.fromEntries(keys.filter((k) => EDITOR_KEYS.includes(k)).map((k) => [k, s[k]]));
    if (Object.keys(display).length) editor.setDisplay(display);
    editor.setIndent(s.indent);
    practice?.setDisplay({ fontSize: s.fontSize, lineHeight: s.lineHeight, indent: s.indent });
    refreshKiddyScene();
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
    const languageId = store.getState().languageId;
    const input = takesInput(languageId);
    const advance = usesAdvanceInput(languageId);
    // With interactive input, the program asks in Output: no box to open.
    inputToggle.hidden = drawerOpen || !input || !advance;
    advanceToggle.hidden = !drawerOpen || !input || !interactiveFor(languageId);
    inputIndicator.hidden = drawerOpen || !advance || !inputBox.value;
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

  // INTERACTIVE-INPUT: Python (where the browser supports JSPI) asks for
  // input in Output while it runs; the box is then optional, behind "Provide
  // input before running", and used only when that is open. C# (and Python
  // without JSPI) reads only input given before the run: the box is shown.
  const advanceToggle = document.getElementById("advanceInputToggle");
  const inputHelp = document.getElementById("programInputHelp");
  let advanceOpen = false;
  function interactiveFor(languageId) {
    const run = runAvailability(languageId);
    return Boolean(run.available && run.runtime.id === "pyodide" && interactiveInputSupported());
  }
  // Whether the next run of this language uses the box (else it asks).
  const usesAdvanceInput = (languageId) => takesInput(languageId) && (!interactiveFor(languageId) || advanceOpen);

  function showProgramInput(shown) {
    const optional = shown && interactiveFor(store.getState().languageId);
    // Optional and closed: no box at all (the header's toggle opens it).
    inputArea.hidden = !shown || (optional && !advanceOpen);
    inputArea.classList.toggle("is-optional", optional);
    advanceToggle.hidden = !optional || !drawerOpen;
    advanceToggle.setAttribute("aria-expanded", String(advanceOpen));
    advanceToggle.textContent = advanceOpen ? "Answer while it runs instead" : "Provide input before running";
    inputHelp.textContent = optional
      ? "Used instead of answering while the program runs: one line for each answer. When this text ends, the program reaches end of input."
      : "Enter input before running. When this text ends, the program reaches end of input.";
    workspace.classList.toggle("has-program-input", shown && (!optional || advanceOpen));
  }

  advanceToggle.addEventListener("click", () => {
    advanceOpen = !advanceOpen;
    showProgramInput(takesInput(store.getState().languageId));
    updateDrawerHead();
    if (shownRun) output.markStale(staleness());
    if (advanceOpen) inputBox.focus();
  });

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
  let runSerial = 0; // identifies each workspace run in the lesson's events

  // One learner program at a time, across the workspace and the lessons'
  // inline practice (R6, runCoordinator.js). The workspace's own runs have
  // the owner "workspace"; cancelling them never stops a lesson example.
  const coordinator = createRunCoordinator({ runners });
  const WORKSPACE = { id: "workspace", label: "The workspace program" };
  const workspaceBusy = () => coordinator.isRunning(WORKSPACE.id);
  function cancelRuns() {
    coordinator.cancel(WORKSPACE.id);
  }
  // Run becomes Stop (and back) whichever owner's run starts or ends.
  coordinator.subscribe(() => updateRunButton());

  // The lessons' inline practice (R6). Open in workspace puts the example's
  // current code in the workspace the safe way (openDocument: the empty
  // active document takes it, otherwise a new document opens; at the
  // document limit nothing changes and the example keeps its code). It
  // never runs it.
  practice = createLessonPractice({
    coordinator,
    runAvailability,
    loaded: (runtimeId) => runners[runtimeId]?.loaded,
    announce,
    subscribePython: (listener) => pythonRunner.subscribe(listener),
    pythonLifecycle: () => pythonRunner.lifecycle,
    onOpenInWorkspace: ({ name, source, languageId }) => {
      if (!openDocument({ name, source, languageId, origin: "lesson" })) return { ok: false, message: `${LIMIT_MESSAGE} The example keeps your code.` };
      nav.show("workspace");
      editor.textarea.focus();
      return { ok: true };
    },
  });
  applySettings();

  // Every Python run is followed by a fresh interpreter; the panel says so
  // until it's ready.
  pythonRunner.subscribe((state) => {
    if (shownRun && shownRun.runtimeId === "pyodide" && shownRun.finished && !pythonRunner.busy) output.lifecycle(state);
  });

  // JavaScript, Python and C#: Run is the primary action and Explain the
  // secondary one. C++: no Run button; Explain is primary and a short note
  // says execution isn't available (FRONTEND-FINAL-A).
  function updateRunButton() {
    const running = workspaceBusy();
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
    const runtimeId = runAvailability(snapshot.languageId).runtime.id;
    // Interactive (INTERACTIVE-INPUT): the program asks in Output while it
    // runs, and input stays null here (nothing given before the run).
    const interactive = takesInput(snapshot.languageId) && !usesAdvanceInput(snapshot.languageId);
    const input = usesAdvanceInput(snapshot.languageId) ? inputBox.value : null;
    const current = { revision: snapshot.revision, source: snapshot.source, languageId: snapshot.languageId, runtimeId, input, finished: false };
    const docId = docs.activeId;
    const runId = ++runSerial;
    shownRun = current;
    output.start({ runtimeId });
    emitLesson({ type: "run-start", docId, revision: snapshot.revision, runId, source: snapshot.source });
    const started = coordinator.start(WORKSPACE, runtimeId, snapshot.source, {
      ...(input !== null ? { input } : interactive ? { input: null } : {}),
      onState: (state, info) => {
        if (shownRun !== current) return;
        output.state(state, info);
        emitLesson({ type: "run-state", docId, runId, state });
      },
      onOutput: (stream, text) => shownRun === current && output.append(stream, text),
      onInputRequest: (question) => {
        if (shownRun !== current) return;
        // The field takes focus only when the learner is already working
        // with the run (Run, the drawer or the field); otherwise the status
        // says so and focus stays where it is.
        const active = document.activeElement;
        const focus = !active || active === document.body || runBtn.contains(active) || drawer.contains(active);
        if (!drawerOpen) setDrawer(true);
        // More room for the question and the answer while the run asks.
        workspace.classList.add("is-answering");
        output.ask({ ...question, limitBytes: PROGRAM_INPUT_MAX_BYTES }, { focus });
        if (!focus) announce("The program is waiting for your answer in Output.");
      },
    });
    updateRunButton();
    const result = await started.promise.catch(() => null);
    // Not started: another program was still running.
    if (!result) {
      if (shownRun === current) {
        shownRun = null;
        output.notRun("Another program is still running. Press Run again in a moment.");
        emitLesson({ type: "run-result", docId, revision: snapshot.revision, runId, result: { status: "not-run", output: [] } });
      }
      updateRunButton();
      return;
    }
    // A newer run or a language change has replaced this output.
    if (shownRun !== current) {
      if (!shownRun || shownRun.finished) workspace.classList.remove("is-answering");
      updateRunButton();
      return;
    }
    current.finished = true;
    workspace.classList.remove("is-answering");
    output.finish(result, { stale: staleness(), source: snapshot.source, input, stoppedText: started.reason === "superseded" ? "Stopped: an example in Lessons was run, and only one program runs at a time. Press Run to run this one again." : null });
    // The fresh interpreter may already be ready while the result was on its way.
    if (result.preparing && pythonRunner.lifecycle !== "preparing") output.lifecycle(pythonRunner.lifecycle);
    updateRunButton();
    announce(document.getElementById("runStatus")?.textContent || "");
    emitLesson({ type: "run-result", docId, revision: snapshot.revision, runId, result });
  }

  runBtn.addEventListener("click", () => {
    if (workspaceBusy()) {
      cancelRuns();
      return;
    }
    requestRun();
  });

  // Run, as the Run button does when nothing of the workspace's is running
  // (the Kiddy lesson's demonstration presses it the same way). Resolves
  // true once a run has started, false when it didn't.
  async function requestRun() {
    if (workspaceBusy()) return false;
    // A lesson example is running: only one program runs at a time.
    if (coordinator.owner) {
      if (!window.confirm(`${coordinator.owner.label} is running in Lessons. Running this program will stop it. Stop it and run this program?`)) return false;
      await coordinator.stopOthers(WORKSPACE.id);
      if (coordinator.owner) return false;
    }
    setDrawer(true);
    const run = runAvailability(store.getState().languageId);
    if (!run.available) {
      shownRun = null;
      output.unavailable(run.message);
      updateRunButton();
      announce(run.message);
      return false;
    }
    // Input that can't be given to the program in full isn't cut down: the
    // program isn't run.
    const problem = usesAdvanceInput(store.getState().languageId) ? inputProblem() : "";
    if (problem) {
      shownRun = null;
      output.notRun(problem);
      updateRunButton();
      announce(`Not run. ${problem}`);
      return false;
    }
    runProgram();
    return true;
  }

  // Empties the editor (Clear code, New snippet), once the learner agreed.
  function emptyEditor() {
    clearTimeout(draftTimer);
    draftTimer = null;
    clearTimeout(suggestTimer);
    liveRunner.cancel();
    cancelRuns();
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

  // Profile's New document: a new, empty document in the workspace; the
  // others stay open.
  function newSnippet() {
    if (!newDocument()) {
      profile.say(LIMIT_MESSAGE);
      return;
    }
    nav.show("workspace");
    requestAnimationFrame(() => editor.textarea.focus());
  }

  // File menu: New, Upload, Rename, Download, Clear, Close.
  const fileMenu = createMenuButton({ button: document.getElementById("fileBtn"), menu: document.getElementById("fileMenu") });

  document.getElementById("newDocMenuBtn").addEventListener("click", () => {
    fileMenu.close();
    newDocument();
  });
  document.getElementById("renameDocBtn").addEventListener("click", () => {
    fileMenu.close();
    startRename();
  });
  document.getElementById("closeDocBtn").addEventListener("click", () => {
    fileMenu.close();
    closeDocument();
  });

  document.getElementById("downloadBtn").addEventListener("click", () => {
    fileMenu.close({ focusButton: true });
    // Save a draft still waiting from earlier typing now, so that save can't
    // fire after this note and clear it as if work had continued.
    if (draftTimer) saveDocumentsNow();
    const { source, languageId } = store.getState();
    if (!source) {
      setEditorStatus("There is no code to download yet.");
      return;
    }
    const name = downloadSource(source, languageId);
    setEditorStatus(`Downloaded ${name}. It contains only the code in the editor, not saved work or settings.`);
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
    if (draftTimer) saveDocumentsNow();
    const { source, languageId } = store.getState();
    if (!source.trim()) {
      setEditorStatus("There is no code to save yet.");
      announce("There is no code to save yet.");
      return;
    }
    const name = docs.active().name;
    saveName.value = isUntitledName(name) ? `My ${getLanguage(languageId).label} code` : name;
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
    // The document takes the saved name; later edits change the document,
    // not the saved copy (Save again keeps another copy).
    docs.rename(docs.activeId, result.item.name);
    renderDocTabs();
    saveDocumentsNow();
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
      window.alert(`That file is larger than ${MAX_UPLOAD_BYTES / 1024} KB. Choose a smaller code file.`);
      return;
    }
    const text = await file.text();
    if (text.includes("\u0000")) {
      window.alert("That doesn't look like a text code file.");
      return;
    }
    // R4: a file opens in its own document, named after the file.
    if (!openDocument({ name: file.name, source: text, origin: "upload" })) {
      setEditorStatus(LIMIT_MESSAGE);
      announce(LIMIT_MESSAGE);
      return;
    }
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

  // --- Kiddy Mode: Chat, contextual guidance and the guided lesson ------------
  // Kid mode (palette.enabled) presents the workspace as code on the left
  // and Chat on the right (kiddy-chat.css). With no lesson, Chat is a scene
  // with Let's learn!, which opens Kiddy's own catalogue; starting a lesson
  // it opens its own Python document through openDocument, so no code is
  // replaced. The lesson's place lives only in memory (kiddy/lessonEngine.js),
  // and its characters exist only while it is active.

  const kiddyChat = document.getElementById("kiddyChat");
  const tourBtn = document.getElementById("tourBtn");
  const lessonListeners = new Set();
  emitLesson = (event) => {
    for (const listener of [...lessonListeners]) listener(event);
  };
  const LESSON_LIMIT = `${MAX_DOCUMENTS} documents are open, the most ISeeCode allows. Close one, then start the lesson again.`;
  const ENDED = {
    finished: (name) => `Lesson finished. Your code and Output are still in the “${name}” tab.`,
    exit: (name) => `Lesson closed. Your code is still in the “${name}” tab.`,
    navigated: (name) => `The lesson ended when you left the workspace. Your code is still in the “${name}” tab.`,
    mode: (name) => `The lesson ended when you left Kid mode. Your code is still in the “${name}” tab.`,
    closed: () => "The lesson ended because its tab was closed.",
  };

  // Labels that differ in Kid mode; Normal keeps the page's own.
  const staleText = document.querySelector("#staleBanner span");
  const NORMAL_LABELS = { liveTab: liveTab.textContent, walkTab: walkTab.textContent, stale: staleText.innerHTML };

  function modeChanged() {
    const kiddy = palette.enabled;
    liveTab.textContent = kiddy ? "Chat" : NORMAL_LABELS.liveTab;
    walkTab.textContent = kiddy ? "Summary" : NORMAL_LABELS.walkTab;
    staleText.innerHTML = kiddy ? "<strong>Code changed.</strong> This summary describes the earlier code." : NORMAL_LABELS.stale;
    // The panel's own wording follows the mode; a kept walkthrough keeps
    // its freshness.
    paint();
    const walk = learning.snapshot && sessionOf(docs.activeId).walk;
    if (walk) {
      const stale = learning.snapshot.revision !== store.getState().revision;
      learning.buildDetailed({ analysis: walk.analysis, focusIndex: walk.focusIndex, key: learning.snapshot });
      learning.markStale(stale);
    } else if (!learning.snapshot) learning.showPlaceholder();
    kiddyChat.hidden = !kiddy;
    chat.setEnabled(kiddy);
    // Kid mode has no Tutorial button or first-visit offer: Mr. Bwoo and
    // Ms. Bloo introduce each tool when a lesson needs it. Hiding the
    // offer records no answer, so Normal still offers it.
    tourBtn.classList.toggle("is-kiddy-hidden", kiddy);
    tour.setSuppressed(kiddy);
    if (kiddy && tour.open) tour.close({ quiet: true });
    emitLesson({ type: "mode", kiddy });
  }

  // "Say hello", or "Say hello 2" and so on when that name is open.
  function lessonDocumentName(base) {
    const used = new Set(docs.list.map((d) => d.name));
    if (!used.has(base)) return base;
    let n = 2;
    while (used.has(`${base} ${n}`)) n += 1;
    return `${base} ${n}`;
  }

  function startLesson() {
    if (lesson.active) return;
    syncActive();
    const problem = (message) => {
      chat.say(message);
      announce(message);
    };
    if (!canOpen()) return problem(LESSON_LIMIT);
    // Opening another tab stops a program running in this one (one runs at a
    // time, in the tab on screen): ask first; Cancel changes nothing.
    if (!reusable() && workspaceBusy() && !window.confirm(`A program is running in “${docs.active().name}”. The lesson opens its own tab, which stops that program. Stop it and start the lesson?`)) return;
    if (!openDocument({ name: lessonDocumentName(CONTENT.lesson.document.name), source: "", languageId: CONTENT.lesson.languageId, origin: "lesson" })) return problem(LESSON_LIMIT);
    if (detailed) backToLive({ focus: false });
    lesson.start(docs.activeId);
    announce(`Lesson started in the “${docs.active().name}” tab.`);
  }

  function setLessonSpot(tokens) {
    if (tokens.join() === lessonSpot.join()) return;
    lessonSpot = tokens;
    editor.setSpotlight(tokens);
  }

  const attention = createAttention({
    // On a phone Chat is below the code: the tip offers the way back.
    onBackToChat: () => document.getElementById("kiddyLesson")?.scrollIntoView({ block: "start" }),
  });
  const chat = createChatView({
    root: kiddyChat,
    onAction: (id) => lesson.act(id),
    onStart: () => startLesson(),
    getLanguageId: () => store.getState().languageId,
    motionReduced: () => document.documentElement.dataset.motion !== "allow",
  });
  refreshKiddyScene = () => chat.refreshScene();
  kiddyLanguageChanged = (id) => palette.enabled && chat.languageChanged(id);
  const lesson = createLessonEngine({
    view: chat,
    attention,
    host: {
      state: () => {
        const { source, revision, languageId } = store.getState();
        return { docId: docs.activeId, source, revision, languageId };
      },
      analyze: (source) => analyzeSource({ languageId: "python", source }),
      documentName: (id) => docs.get(id)?.name || "",
      // The example goes only into the lesson's own document, on screen, as
      // one undoable step that the store hears as "lesson-demo".
      insertExample: (start, end, text) => {
        if (docs.activeId !== lesson.docId || nav.current !== "workspace") return false;
        editor.insertAs("lesson-demo", start, end, text);
        return true;
      },
      switchTo: (id) => {
        if (id === docs.activeId || !docs.get(id)) return;
        if (workspaceBusy() && !window.confirm(`A program is running in “${docs.active().name}”. Going back to the lesson's tab stops it. Stop it and go back?`)) return;
        switchDocument(id);
      },
      spotlight: setLessonSpot,
      confirm: (message) => window.confirm(message),
      motionReduced: () => document.documentElement.dataset.motion !== "allow",
      tourOpen: () => tour.open,
      ended: (reason, docId) => {
        const message = ENDED[reason]?.(docs.get(docId)?.name || "") || "";
        if (message) {
          chat.say(message);
          announce(message);
        }
        // Focus that was in the lesson's controls goes to Let's learn!
        if (!document.activeElement || document.activeElement === document.body) chat.startButton.focus({ preventScroll: true });
      },
    },
  });
  lessonListeners.add((event) => lesson.handle(event));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") emitLesson({ type: "hidden" });
  });
  // Back or Forward can add or remove ?palette=kiddy.
  window.addEventListener("popstate", () => requestAnimationFrame(modeChanged));

  // --- Start --------------------------------------------------------------------

  applySettings();
  setDrawer(false);
  applyLanguageChrome(startLanguage);
  const first = docs.active();
  if (first.source) {
    store.load({ source: first.source, languageId: first.languageId, origin: "draft", caret: first.caret });
  } else {
    scheduleAnalysis(0);
  }
  renderDocTabs();
  if (pendingDraft !== null) saveDocumentsNow();
  updateEmptyPrompt();
  nav.start();
  modeChanged();
  // Diagnostics for tests and measurements (runners: lifecycle and stats).
  window.__iseecode = { store, documents: docs, preferences, runners: { javascript: jsRunner, python: pythonRunner, csharp: csharpRunner }, coordinator, get analysis() { return analysis; } };
}

document.addEventListener("DOMContentLoaded", initApp);

