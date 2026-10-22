// R4: the workspace documents model and their storage.
import test from "node:test";
import assert from "node:assert/strict";
import { createDocuments, untitledName, isUntitledName, cleanName, MAX_DOCUMENTS, NAME_MAX } from "../../ui/js/core/documents.js";
import { createStorage } from "../../ui/js/core/storage.js";
import { isLanguageId } from "../../ui/js/catalogues/index.js";

const DOCUMENTS = "iseecode.documents.v1";

function counter() {
  let n = 0;
  return () => `d${++n}`;
}

function backend(initial = {}) {
  const data = new Map(Object.entries(initial));
  const fail = { set: null };
  return {
    data,
    fail,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => {
      if (fail.set) throw Object.assign(new Error(fail.set), { name: fail.set === "quota" ? "QuotaExceededError" : "SecurityError" });
      data.set(k, String(v));
    },
    removeItem: (k) => data.delete(k),
  };
}

test("there is always one document; a new list starts with an empty Untitled 1", () => {
  const docs = createDocuments({ languageId: "cpp", makeId: counter() });
  assert.equal(docs.list.length, 1);
  assert.deepEqual(docs.active(), { id: "d1", name: "Untitled 1", languageId: "cpp", source: "", caret: { start: 0, end: 0 } });
});

test("untitled names take the smallest free number; names are cleaned and bounded", () => {
  assert.equal(untitledName([{ name: "Untitled 1" }, { name: "Untitled 3" }]), "Untitled 2");
  assert.equal(isUntitledName("Untitled 12"), true);
  assert.equal(isUntitledName("Untitled"), false);
  assert.equal(cleanName("  a \n  b  "), "a b");
  assert.equal(cleanName("x".repeat(200)).length, NAME_MAX);
});

test("add puts a document after the active one and refuses past the limit (except when forced)", () => {
  const docs = createDocuments({ languageId: "cpp", makeId: counter() });
  const b = docs.add({ name: "B", languageId: "python", source: "x = 1" });
  assert.deepEqual(docs.list.map((d) => d.name), ["Untitled 1", "B"]);
  docs.activate("d1");
  docs.add({});
  assert.deepEqual(docs.list.map((d) => d.name), ["Untitled 1", "Untitled 2", "B"]);
  assert.equal(b.languageId, "python");
  while (!docs.full) docs.add({});
  assert.equal(docs.list.length, MAX_DOCUMENTS);
  assert.equal(docs.add({}), null);
  assert.ok(docs.add({ name: "Recovered draft" }, { force: true }));
  assert.equal(docs.list.length, MAX_DOCUMENTS + 1);
});

test("rename refuses an empty name; remove activates the neighbour; removing the last leaves a new empty one in its language", () => {
  const docs = createDocuments({ languageId: "cpp", makeId: counter() });
  docs.add({ name: "B" });
  docs.activate("d2");
  docs.add({ name: "C" });
  assert.deepEqual(docs.rename("d2", "   "), { ok: false, error: "empty" });
  assert.deepEqual(docs.rename("d2", " Bee "), { ok: true, name: "Bee" });
  docs.activate("d2");
  assert.equal(docs.remove("d2"), "d3", "the right-hand neighbour");
  assert.equal(docs.remove("d3"), "d1", "the left-hand one when there is none to the right");
  docs.update("d1", { languageId: "javascript", source: "let a;" });
  const now = docs.remove("d1");
  assert.equal(docs.list.length, 1);
  assert.equal(now, docs.activeId);
  assert.deepEqual({ ...docs.active(), id: undefined }, { id: undefined, name: "Untitled 1", languageId: "javascript", source: "", caret: { start: 0, end: 0 } });
});

test("serialize keeps only the stored fields", () => {
  const docs = createDocuments({ documents: [{ id: "a", name: "A", languageId: "cpp", source: "int a;", caret: { start: 1, end: 2 }, extra: true }], activeId: "a", languageId: "cpp" });
  assert.deepEqual(docs.serialize(), { activeId: "a", documents: [{ id: "a", name: "A", languageId: "cpp", source: "int a;", caret: { start: 1, end: 2 } }] });
});

test("storage: documents round-trip; the active id falls back to the first", () => {
  const b = backend();
  const storage = createStorage(b, { isLanguageId });
  assert.deepEqual(storage.loadDocuments(), { status: "absent", documents: [] });
  const documents = [
    { id: "a", name: "A", languageId: "cpp", source: "int a;", caret: { start: 0, end: 0 } },
    { id: "b", name: "B", languageId: "python", source: "x = 1", caret: { start: 2, end: 2 } },
  ];
  assert.deepEqual(storage.saveDocuments({ documents, activeId: "b" }), { ok: true });
  const loaded = storage.loadDocuments();
  assert.equal(loaded.status, "ok");
  assert.equal(loaded.activeId, "b");
  assert.deepEqual(loaded.documents, documents);
  b.data.set(DOCUMENTS, JSON.stringify({ activeId: "gone", documents }));
  assert.equal(storage.loadDocuments().activeId, "a");
  assert.deepEqual(storage.clearDocuments(), { ok: true });
  assert.equal(b.data.has(DOCUMENTS), false);
});

test("storage: unreadable documents are copied aside before anything replaces them", () => {
  const b = backend({ [DOCUMENTS]: "{not json" });
  const storage = createStorage(b, { isLanguageId });
  assert.equal(storage.loadDocuments().status, "unreadable");
  assert.equal(b.data.get(`${DOCUMENTS}.unreadable`), "{not json");

  // One bad entry: the readable ones load, and the whole value is kept aside.
  const mixed = JSON.stringify({ activeId: "a", documents: [{ id: "a", name: "A", languageId: "klingon", source: "x", caret: { start: "0" } }, { id: 7 }] });
  const c = backend({ [DOCUMENTS]: mixed });
  const loaded = createStorage(c, { isLanguageId }).loadDocuments();
  assert.equal(loaded.status, "ok");
  assert.equal(loaded.skipped, 1);
  assert.deepEqual(loaded.documents, [{ id: "a", name: "A", languageId: null, source: "x", caret: { start: 0, end: 0 } }]);
  assert.equal(c.data.get(`${DOCUMENTS}.unreadable`), mixed);
});

test("storage: a refused save is reported, not claimed", () => {
  const b = backend();
  b.fail.set = "quota";
  const storage = createStorage(b, { isLanguageId });
  assert.deepEqual(storage.saveDocuments({ documents: [], activeId: null }), { ok: false, error: "quota" });
});

// Refinement checkpoint: pinned tabs. Pinned documents come first in pin
// order; pinning changes nothing else; unpinned documents have no pinned
// field (stored or in memory), so older data and older versions agree.
test("pinning moves a document to the end of the pinned ones; unpinning to the start of the others", () => {
  let n = 0;
  const docs = createDocuments({ languageId: "cpp", makeId: () => `d${++n}` });
  docs.add();
  docs.add();
  docs.add();
  const order = () => docs.list.map((d) => d.id);
  assert.deepEqual(order(), ["d1", "d4", "d3", "d2"]);
  assert.equal(docs.setPinned("d2", true), true);
  assert.deepEqual(order(), ["d2", "d1", "d4", "d3"]);
  assert.equal(docs.setPinned("d2", true), false);
  docs.setPinned("d3", true);
  assert.deepEqual(order(), ["d2", "d3", "d1", "d4"]);
  // A new document goes after the pinned ones even when a pinned one is active.
  docs.activate("d2");
  const added = docs.add();
  assert.deepEqual(order(), ["d2", "d3", added.id, "d1", "d4"]);
  docs.setPinned("d2", false);
  assert.deepEqual(order(), ["d3", "d2", added.id, "d1", "d4"]);
  assert.equal("pinned" in docs.get("d2"), false);
  assert.deepEqual(docs.serialize().documents.map((d) => d.pinned), [true, undefined, undefined, undefined, undefined]);
  assert.equal(docs.activeId, "d2");
});

test("pinned documents load first, in their stored order; a non-true pinned value is ignored", () => {
  const docs = createDocuments({
    documents: [
      { id: "a", name: "A", languageId: "cpp", source: "", caret: { start: 0, end: 0 } },
      { id: "b", name: "B", languageId: "cpp", source: "", caret: { start: 0, end: 0 }, pinned: true },
      { id: "c", name: "C", languageId: "cpp", source: "", caret: { start: 0, end: 0 }, pinned: "yes" },
    ],
    activeId: "a",
    languageId: "cpp",
  });
  assert.deepEqual(docs.list.map((d) => d.id), ["b", "a", "c"]);
  assert.equal("pinned" in docs.get("c"), false);
});
