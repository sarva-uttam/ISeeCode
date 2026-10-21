// Workspace documents (R4): independent pieces of code open side by side as
// tabs. Each has a stable id, a name, its own language, its code and its
// caret; nothing links one document to another. Exactly one is active, and
// there is always at least one. This module holds only what is stored; what
// lives only while the page is open (scroll position, walkthrough, output,
// program input) is kept by the app beside it.

export const MAX_DOCUMENTS = 10;
export const NAME_MAX = 80;

const UNTITLED = /^Untitled (\d+)$/;
export const isUntitledName = (name) => UNTITLED.test(name);

// "Untitled n" with the smallest n not already used.
export function untitledName(documents) {
  const used = new Set(documents.map((d) => d.name));
  let n = 1;
  while (used.has(`Untitled ${n}`)) n += 1;
  return `Untitled ${n}`;
}

function defaultId() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === "function") return globalThis.crypto.randomUUID();
  return `doc-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export const cleanName = (name) => String(name ?? "").replace(/\s+/g, " ").trim().slice(0, NAME_MAX);

export function createDocuments({ documents = [], activeId = null, languageId, makeId = defaultId }) {
  let list = documents.map((d) => ({ ...d }));
  let active = list.some((d) => d.id === activeId) ? activeId : list[0]?.id ?? null;

  function blank(fields = {}) {
    return {
      id: makeId(),
      name: cleanName(fields.name) || untitledName(list),
      languageId: fields.languageId || languageId,
      source: fields.source ?? "",
      caret: fields.caret || { start: 0, end: 0 },
    };
  }

  if (!list.length) {
    list = [blank()];
    active = list[0].id;
  }

  const get = (id) => list.find((d) => d.id === id) || null;

  return {
    get list() {
      return list;
    },
    get activeId() {
      return active;
    },
    active: () => get(active),
    get,
    get full() {
      return list.length >= MAX_DOCUMENTS;
    },

    // A new document after the active one. Returns null when the limit is
    // reached (force: a recovered draft is never refused).
    add(fields = {}, { force = false } = {}) {
      if (list.length >= MAX_DOCUMENTS && !force) return null;
      const doc = blank(fields);
      const at = list.findIndex((d) => d.id === active);
      list.splice(at + 1, 0, doc);
      return doc;
    },

    activate(id) {
      if (get(id)) active = id;
    },

    update(id, patch) {
      const doc = get(id);
      if (doc) Object.assign(doc, patch);
    },

    rename(id, name) {
      const clean = cleanName(name);
      if (!clean) return { ok: false, error: "empty" };
      const doc = get(id);
      if (!doc) return { ok: false, error: "missing" };
      doc.name = clean;
      return { ok: true, name: clean };
    },

    // Removes a document. The neighbour to its right (or left) becomes
    // active if it was; closing the last one leaves a new empty document in
    // the same language. Returns the id that is now active.
    remove(id) {
      const at = list.findIndex((d) => d.id === id);
      if (at < 0) return active;
      const [removed] = list.splice(at, 1);
      if (!list.length) {
        list = [blank({ languageId: removed.languageId, name: "Untitled 1" })];
        active = list[0].id;
      } else if (active === id) {
        active = list[Math.min(at, list.length - 1)].id;
      }
      return active;
    },

    serialize() {
      return { activeId: active, documents: list.map(({ id, name, languageId, source, caret }) => ({ id, name, languageId, source, caret })) };
    },
  };
}
