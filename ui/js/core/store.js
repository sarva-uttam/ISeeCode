// The single source of truth for what the learner is working on. Every way
// code reaches the editor (typing, paste, upload, examples, lessons, draft
// restore, saved work) goes through setSource/load, so the same pipeline
// updates explanations, persistence and stale markers.
//
// A revision identifies one (source, language) pair. Changing either
// increments it; moving the caret does not.

export function createSourceStore({ languageId, source = "" }) {
  let state = {
    languageId,
    source,
    revision: 1,
    origin: "init",
    caret: { start: 0, end: 0 },
  };
  const listeners = new Set();

  function emit(change) {
    for (const listener of [...listeners]) listener(state, change);
  }

  return {
    getState() {
      return state;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    // origin: "typing" | "paste" | "upload" | "example" | "lesson" |
    //         "draft" | "saved" | "clear" | "keyboard" | "lesson-demo"
    //         (a Kiddy lesson's demonstration, made through the editor's
    //         undoable insert: the editor already shows it)
    setSource(source, { origin = "typing", caret = null } = {}) {
      const text = String(source ?? "");
      if (text === state.source && origin === "typing") {
        if (caret) this.setCaret(caret.start, caret.end);
        return;
      }
      state = {
        ...state,
        source: text,
        revision: state.revision + 1,
        origin,
        caret: caret || state.caret,
      };
      emit({ type: "source", origin });
    },

    setLanguage(languageId, { origin = "language" } = {}) {
      if (languageId === state.languageId) return;
      state = { ...state, languageId, revision: state.revision + 1, origin };
      emit({ type: "language", origin });
    },

    // Replace source and language together as one revision.
    load({ source, languageId = state.languageId, origin, caret = { start: 0, end: 0 } }) {
      state = {
        ...state,
        source: String(source ?? ""),
        languageId,
        revision: state.revision + 1,
        origin,
        caret,
      };
      emit({ type: "load", origin });
    },

    setCaret(start, end = start) {
      if (state.caret.start === start && state.caret.end === end) return;
      state = { ...state, caret: { start, end } };
      emit({ type: "caret" });
    },
  };
}
