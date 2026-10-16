// Local-only persistence for the current draft and saved work. Everything is
// kept in this browser's localStorage: there is no account, cloud backup or
// sync. Every read and write is guarded so a blocked or full storage area
// never breaks learning.

const DRAFT_KEY = "iseecode.draft.v2";
const SAVED_KEY = "iseecode.saved.v2";
const PREFS_KEY = "iseecode.prefs.v1";
const LEGACY_DRAFT_KEY = "iseecode-current-draft";
const LEGACY_HISTORY_KEY = "iseecode-history";

function safeParse(text, fallback) {
  try {
    return text ? JSON.parse(text) : fallback;
  } catch {
    return fallback;
  }
}

function makeId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") return globalThis.crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createStorage(backend = globalThis.localStorage, { isLanguageId = () => true } = {}) {
  function read(key) {
    try {
      return backend ? backend.getItem(key) : null;
    } catch {
      return null;
    }
  }

  function write(key, value) {
    try {
      if (!backend) return { ok: false, error: "unavailable" };
      backend.setItem(key, value);
      return { ok: true };
    } catch (error) {
      const quota = error && (error.name === "QuotaExceededError" || error.code === 22);
      return { ok: false, error: quota ? "quota" : "blocked" };
    }
  }

  function remove(key) {
    try {
      backend?.removeItem(key);
    } catch {
      /* storage blocked: nothing to remove */
    }
  }

  // --- Draft -----------------------------------------------------------------

  function loadDraft() {
    const draft = safeParse(read(DRAFT_KEY), null);
    if (draft && typeof draft.source === "string") {
      return {
        source: draft.source,
        languageId: isLanguageId(draft.languageId) ? draft.languageId : null,
        caret: draft.caret && Number.isInteger(draft.caret.start) ? draft.caret : { start: 0, end: 0 },
        legacy: false,
      };
    }
    // Drafts from before languages were recorded hold plain source text.
    const legacy = read(LEGACY_DRAFT_KEY);
    if (legacy && legacy.trim()) return { source: legacy, languageId: null, caret: { start: 0, end: 0 }, legacy: true };
    return null;
  }

  function saveDraft({ source, languageId, caret }) {
    if (!source.trim()) {
      remove(DRAFT_KEY);
      return { ok: true };
    }
    const result = write(DRAFT_KEY, JSON.stringify({ source, languageId, caret, savedAt: new Date().toISOString() }));
    if (result.ok) remove(LEGACY_DRAFT_KEY);
    return result;
  }

  function clearDraft() {
    remove(DRAFT_KEY);
    remove(LEGACY_DRAFT_KEY);
  }

  // --- Saved work --------------------------------------------------------------

  function migrateLegacyHistory() {
    const legacy = safeParse(read(LEGACY_HISTORY_KEY), null);
    if (!Array.isArray(legacy) || !legacy.length) return [];
    return legacy
      .filter((item) => item && typeof item.source === "string")
      .map((item) => ({
        id: item.id || makeId(),
        name: String(item.name || "Untitled code").slice(0, 80),
        source: item.source,
        languageId: null,
        createdAt: item.createdAt || new Date().toISOString(),
        updatedAt: item.createdAt || new Date().toISOString(),
        legacy: true,
      }));
  }

  function listSaved() {
    const items = safeParse(read(SAVED_KEY), null);
    if (Array.isArray(items)) {
      return items
        .filter((item) => item && typeof item.source === "string" && item.id)
        .map((item) => ({ ...item, languageId: isLanguageId(item.languageId) ? item.languageId : null }));
    }
    // First run after the update: carry over old History entries. They are
    // kept (not deleted) under the old key as well.
    const migrated = migrateLegacyHistory();
    if (migrated.length) write(SAVED_KEY, JSON.stringify(migrated));
    return migrated;
  }

  function writeSaved(items) {
    return write(SAVED_KEY, JSON.stringify(items));
  }

  function saveWork({ name, source, languageId, catalogueVersion }) {
    const now = new Date().toISOString();
    const item = {
      id: makeId(),
      name: String(name || "").trim().slice(0, 80) || "Untitled code",
      source,
      languageId,
      catalogueVersion,
      createdAt: now,
      updatedAt: now,
    };
    const result = writeSaved([item, ...listSaved()]);
    return result.ok ? { ok: true, item } : result;
  }

  function renameWork(id, name) {
    const clean = String(name || "").trim().slice(0, 80);
    if (!clean) return { ok: false, error: "empty" };
    return writeSaved(listSaved().map((item) => (item.id === id ? { ...item, name: clean, updatedAt: new Date().toISOString() } : item)));
  }

  function deleteWork(id) {
    return writeSaved(listSaved().filter((item) => item.id !== id));
  }

  // --- Preferences ---------------------------------------------------------------

  // Always an object, whatever was stored.
  function loadPrefs() {
    const prefs = safeParse(read(PREFS_KEY), {});
    return prefs && typeof prefs === "object" && !Array.isArray(prefs) ? prefs : {};
  }

  function savePrefs(prefs) {
    return write(PREFS_KEY, JSON.stringify({ ...loadPrefs(), ...prefs }));
  }

  // Remove some preference keys, keeping the others (such as the language).
  function removePrefs(keys) {
    const kept = loadPrefs();
    for (const key of keys) delete kept[key];
    return write(PREFS_KEY, JSON.stringify(kept));
  }

  return { loadDraft, saveDraft, clearDraft, listSaved, saveWork, renameWork, deleteWork, loadPrefs, savePrefs, removePrefs };
}
