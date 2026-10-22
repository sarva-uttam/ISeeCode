// Local-only persistence for the open documents, saved work and settings. Everything is
// kept in this browser's localStorage: there is no account, cloud backup or
// sync. Every read and write is guarded so a blocked or full storage area
// never breaks learning.
//
// Data-loss rules:
// - Stored data this version can't read is never silently overwritten: an
//   unreadable draft or saved-work list is first copied aside under
//   "<key>.unreadable", and saved entries it can't read are kept as they are
//   when the list is rewritten.
// - Operations report failure honestly (storage blocked or full, item not
//   found); they never report success for a change that wasn't stored.
//
// Documents (R4): every open document (name, language, code, caret) and
// which one is active, under one key. Before R4 there was one draft
// ("iseecode.draft.v2"); the app turns it into the first document, and the
// draft is removed only once the documents holding it are stored and read
// back.
//
// Legacy data (versions before saved work had languages):
// - "iseecode-current-draft": plain-text draft. Used when there is no newer
//   draft; removed once a newer draft has been stored.
// - "iseecode-history": the old History list. migrateLegacy() copies it into
//   saved work, checks the copy, and only then removes the old list, so
//   deleting a migrated item in Profile really deletes it.

const DOCUMENTS_KEY = "iseecode.documents.v1";
const DRAFT_KEY = "iseecode.draft.v2";
const SAVED_KEY = "iseecode.saved.v2";
const PREFS_KEY = "iseecode.prefs.v1";
const TOUR_KEY = "iseecode.tour.v1";
const LEGACY_DRAFT_KEY = "iseecode-current-draft";
const LEGACY_HISTORY_KEY = "iseecode-history";
const UNREADABLE = ".unreadable";

export const STORAGE_KEYS = { DOCUMENTS_KEY, DRAFT_KEY, SAVED_KEY, PREFS_KEY, TOUR_KEY, LEGACY_DRAFT_KEY, LEGACY_HISTORY_KEY, UNREADABLE };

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

// FNV-1a: a stable fingerprint so a legacy entry without an id gets the same
// id every time it is read (no duplicates if migration is repeated).
function fingerprint(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

const isCaret = (caret) => !!caret && Number.isInteger(caret.start) && Number.isInteger(caret.end);
const isDocument = (doc) => !!doc && typeof doc === "object" && typeof doc.id === "string" && doc.id !== "" && typeof doc.name === "string" && typeof doc.source === "string";

const isSavedItem = (item) => !!item && typeof item === "object" && typeof item.source === "string" && typeof item.id === "string" && item.id !== "";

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
      if (!backend) return { ok: false, error: "unavailable" };
      backend.removeItem(key);
      return backend.getItem(key) === null ? { ok: true } : { ok: false, error: "blocked" };
    } catch {
      return { ok: false, error: "blocked" };
    }
  }

  // Keep an unreadable value before anything replaces it. One copy per key;
  // an existing copy is not overwritten.
  function setAside(key, raw) {
    if (raw === null || read(key + UNREADABLE) !== null) return;
    write(key + UNREADABLE, raw);
  }

  // --- Documents ---------------------------------------------------------------

  // The stored documents, or why there are none. Documents this version
  // can't read are left out, and the whole stored value is copied aside
  // first, so the next save can't destroy them.
  function loadDocuments() {
    const raw = read(DOCUMENTS_KEY);
    if (raw === null) return { status: "absent", documents: [] };
    const parsed = safeParse(raw, undefined);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.documents)) {
      setAside(DOCUMENTS_KEY, raw);
      return { status: "unreadable", documents: [] };
    }
    const documents = parsed.documents.filter(isDocument).map((doc) => ({
      id: doc.id,
      name: doc.name,
      languageId: isLanguageId(doc.languageId) ? doc.languageId : null,
      source: doc.source,
      caret: isCaret(doc.caret) ? doc.caret : { start: 0, end: 0 },
      // Since the tab menu: stored only when true, so documents stored
      // before it (and by it, unpinned) read the same.
      ...(doc.pinned === true ? { pinned: true } : {}),
    }));
    const skipped = parsed.documents.length - documents.length;
    if (skipped) setAside(DOCUMENTS_KEY, raw);
    const activeId = documents.some((d) => d.id === parsed.activeId) ? parsed.activeId : documents[0]?.id ?? null;
    return { status: documents.length ? "ok" : "unreadable", documents, activeId, skipped };
  }

  function saveDocuments({ documents, activeId }) {
    return write(DOCUMENTS_KEY, JSON.stringify({ activeId, documents, savedAt: new Date().toISOString() }));
  }

  // An empty workspace (one empty, untitled document) stores nothing.
  function clearDocuments() {
    return remove(DOCUMENTS_KEY);
  }

  // --- Draft (before R4) -----------------------------------------------------------------

  function loadDraft() {
    const raw = read(DRAFT_KEY);
    const draft = safeParse(raw, null);
    if (draft && typeof draft === "object" && typeof draft.source === "string") {
      return {
        source: draft.source,
        languageId: isLanguageId(draft.languageId) ? draft.languageId : null,
        caret: draft.caret && Number.isInteger(draft.caret.start) && Number.isInteger(draft.caret.end) ? draft.caret : { start: 0, end: 0 },
        legacy: false,
      };
    }
    if (raw !== null) setAside(DRAFT_KEY, raw);
    // Drafts from before languages were recorded hold plain source text.
    const legacy = read(LEGACY_DRAFT_KEY);
    if (legacy && legacy.trim()) return { source: legacy, languageId: null, caret: { start: 0, end: 0 }, legacy: true };
    return null;
  }

  function saveDraft({ source, languageId, caret }) {
    if (!source.trim()) {
      const result = remove(DRAFT_KEY);
      if (result.ok) remove(LEGACY_DRAFT_KEY);
      return result;
    }
    const result = write(DRAFT_KEY, JSON.stringify({ source, languageId, caret, savedAt: new Date().toISOString() }));
    if (result.ok) remove(LEGACY_DRAFT_KEY);
    return result;
  }

  function clearDraft() {
    const result = remove(DRAFT_KEY);
    remove(LEGACY_DRAFT_KEY);
    return result;
  }

  // --- Legacy History ------------------------------------------------------------

  // The old History list as saved-work items with stable ids.
  function readLegacyHistory() {
    const raw = read(LEGACY_HISTORY_KEY);
    if (raw === null) return { status: "absent", items: [] };
    const parsed = safeParse(raw, undefined);
    if (!Array.isArray(parsed)) return { status: "unreadable", items: [] };
    const used = new Set();
    const items = [];
    const unreadable = [];
    parsed.forEach((entry, index) => {
      if (!entry || typeof entry !== "object" || typeof entry.source !== "string") {
        unreadable.push(entry);
        return;
      }
      const name = String(entry.name || "Untitled code").slice(0, 80) || "Untitled code";
      const createdAt = typeof entry.createdAt === "string" ? entry.createdAt : null;
      let id = typeof entry.id === "string" && entry.id ? `legacy-${entry.id}` : `legacy-${fingerprint(`${name}\u0000${entry.source}\u0000${createdAt}`)}`;
      if (used.has(id)) id = `${id}-${index}`;
      used.add(id);
      const when = createdAt || new Date(0).toISOString();
      items.push({ id, name, source: entry.source, languageId: null, createdAt: when, updatedAt: when, legacy: true, migratedFrom: LEGACY_HISTORY_KEY });
    });
    // Only unreadable entries left (e.g. after an earlier migration): there
    // is nothing to copy, and they are kept untouched.
    if (!items.length && unreadable.length) return { status: "unreadable", items: [], unreadable };
    return { status: "ok", items, unreadable };
  }

  // --- Saved work --------------------------------------------------------------

  // The stored list exactly as stored (including entries this version can't
  // read), or why it can't be used.
  function readSavedRaw() {
    const raw = read(SAVED_KEY);
    if (raw === null) return { status: "absent", raw: null, items: [] };
    const parsed = safeParse(raw, undefined);
    if (!Array.isArray(parsed)) return { status: "unreadable", raw, items: [] };
    return { status: "ok", raw, items: parsed };
  }

  function present(item) {
    return { ...item, languageId: isLanguageId(item.languageId) ? item.languageId : null };
  }

  function listSaved() {
    const saved = readSavedRaw();
    if (saved.status === "ok") return saved.items.filter(isSavedItem).map(present);
    // Not migrated yet (for example, storage refused the migration): show the
    // old History so nothing seems lost. Ids are stable, so later actions work.
    if (saved.status === "absent") return readLegacyHistory().items.map(present);
    return [];
  }

  // What Profile should mention: entries or lists that couldn't be read.
  function savedStatus() {
    const saved = readSavedRaw();
    const legacy = readLegacyHistory();
    return {
      unreadableList: saved.status === "unreadable" || read(SAVED_KEY + UNREADABLE) !== null,
      unreadableItems: saved.status === "ok" ? saved.items.filter((item) => !isSavedItem(item)).length : 0,
      legacyUnreadable: legacy.status === "unreadable" || (legacy.unreadable?.length ?? 0) > 0,
    };
  }

  // Apply a change to the stored list. Entries this version can't read are
  // passed through unchanged. An unreadable list is set aside first.
  function updateSaved(change) {
    const saved = readSavedRaw();
    let base;
    if (saved.status === "ok") base = saved.items;
    else if (saved.status === "absent") base = readLegacyHistory().items;
    else {
      setAside(SAVED_KEY, saved.raw);
      if (read(SAVED_KEY + UNREADABLE) === null) return { ok: false, error: "unreadable" };
      base = [];
    }
    const next = change(base);
    if (next.error) return { ok: false, error: next.error };
    const result = write(SAVED_KEY, JSON.stringify(next.items));
    return result.ok ? { ok: true, ...next.extra } : result;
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
    return updateSaved((items) => ({ items: [item, ...items], extra: { item } }));
  }

  function renameWork(id, name) {
    const clean = String(name || "").trim().slice(0, 80);
    if (!clean) return { ok: false, error: "empty" };
    return updateSaved((items) => {
      if (!items.some((item) => isSavedItem(item) && item.id === id)) return { error: "missing" };
      return { items: items.map((item) => (isSavedItem(item) && item.id === id ? { ...item, name: clean, updatedAt: new Date().toISOString() } : item)) };
    });
  }

  function deleteWork(id) {
    return updateSaved((items) => {
      if (!items.some((item) => isSavedItem(item) && item.id === id)) return { error: "missing" };
      return { items: items.filter((item) => !(isSavedItem(item) && item.id === id)) };
    });
  }

  // Copy the old History list into saved work, verify the stored copy, then
  // remove the old list. Safe to run on every start:
  // - no old list: nothing to do;
  // - old list unreadable: left untouched; readable entries are copied and
  //   unreadable ones stay in the old list;
  // - saved work already exists: the old list was already copied (every
  //   version that creates saved work copies History first), so only the
  //   redundant old list is removed and items the learner deleted stay deleted;
  // - saved work unreadable, or a write, check or removal fails: the old list
  //   stays and the migration is tried again next time.
  function migrateLegacy() {
    const legacy = readLegacyHistory();
    if (legacy.status === "absent") return { status: "none" };
    if (legacy.status === "unreadable") return { status: "unreadable" };

    const saved = readSavedRaw();
    if (saved.status === "unreadable") return { status: "failed", error: "unreadable" };
    if (saved.status === "absent") {
      const written = write(SAVED_KEY, JSON.stringify(legacy.items));
      if (!written.ok) return { status: "failed", error: written.error };
      const check = readSavedRaw();
      const stored = new Map(check.status === "ok" ? check.items.filter(isSavedItem).map((item) => [item.id, item.source]) : []);
      if (!legacy.items.every((item) => stored.get(item.id) === item.source)) return { status: "failed", error: "verify" };
    }

    // The copies are safe: drop them from the old list. Entries that couldn't
    // be read stay in it, untouched.
    const removed = legacy.unreadable.length ? write(LEGACY_HISTORY_KEY, JSON.stringify(legacy.unreadable)) : remove(LEGACY_HISTORY_KEY);
    if (!removed.ok) return { status: "failed", error: removed.error };
    return { status: "migrated", copied: saved.status === "absent" ? legacy.items.length : 0, keptUnreadable: legacy.unreadable.length };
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

  // --- Quick tour (R5.4) ------------------------------------------------------------
  // Only whether the workspace's tour offer has been answered ("taken" or
  // "dismissed"), written when the learner answers it. Nothing else about
  // the tour is stored. Unreadable or blocked: treated as not answered.
  function loadTourOffer() {
    const stored = safeParse(read(TOUR_KEY), null);
    return stored && ["taken", "dismissed"].includes(stored.offer) ? stored.offer : null;
  }

  function saveTourOffer(offer) {
    return write(TOUR_KEY, JSON.stringify({ offer }));
  }

  return { loadDocuments, saveDocuments, clearDocuments, loadDraft, saveDraft, clearDraft, listSaved, savedStatus, saveWork, renameWork, deleteWork, migrateLegacy, loadPrefs, savePrefs, removePrefs, loadTourOffer, saveTourOffer };
}
