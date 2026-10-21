// Stage 3: drafts, saved work, legacy migration and download names.
import test from "node:test";
import assert from "node:assert/strict";
import { createStorage } from "../../ui/js/core/storage.js";
import { downloadFileName } from "../../ui/js/core/download.js";
import { isLanguageId } from "../../ui/js/catalogues/index.js";

const HISTORY = "iseecode-history";
const SAVED = "iseecode.saved.v2";
const DRAFT = "iseecode.draft.v2";

// In-memory localStorage with switchable failures.
function backend(initial = {}) {
  const data = new Map(Object.entries(initial));
  const fail = { set: null, remove: false, dropWrites: false };
  return {
    data,
    fail,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => {
      if (fail.set) throw Object.assign(new Error(fail.set), { name: fail.set === "quota" ? "QuotaExceededError" : "SecurityError" });
      if (!fail.dropWrites) data.set(k, String(v));
    },
    removeItem: (k) => {
      if (fail.remove) throw new Error("blocked");
      data.delete(k);
    },
  };
}

const legacyList = (...items) => JSON.stringify(items);
const saved = (b) => JSON.parse(b.data.get(SAVED));

test("migration copies History, verifies it, then removes the old list", () => {
  const b = backend({
    [HISTORY]: legacyList(
      { id: "h1", name: "Loop", source: "while (x) {}", createdAt: "2025-01-01T00:00:00Z" },
      { name: "No id", source: "print(1)" }
    ),
    "someone.else": "keep me",
  });
  const s = createStorage(b, { isLanguageId });
  assert.deepEqual(s.migrateLegacy(), { status: "migrated", copied: 2, keptUnreadable: 0 });
  assert.equal(b.data.has(HISTORY), false);
  const items = saved(b);
  assert.deepEqual(items.map((i) => [i.name, i.source, i.languageId]), [["Loop", "while (x) {}", null], ["No id", "print(1)", null]]);
  assert.equal(items[0].id, "legacy-h1");
  assert.match(items[1].id, /^legacy-[0-9a-f]{8}$/);
  assert.equal(b.data.get("someone.else"), "keep me", "unknown keys are not touched");
});

test("repeated startup does not duplicate entries", () => {
  const b = backend({ [HISTORY]: legacyList({ name: "A", source: "a" }, { name: "B", source: "b" }) });
  const s = createStorage(b, { isLanguageId });
  s.migrateLegacy();
  assert.deepEqual(s.migrateLegacy(), { status: "none" });
  assert.deepEqual(createStorage(b, { isLanguageId }).migrateLegacy(), { status: "none" });
  assert.equal(saved(b).length, 2);
});

test("deleting a migrated item really deletes it", () => {
  const b = backend({ [HISTORY]: legacyList({ id: "h1", name: "Secret", source: "password = 1" }) });
  const s = createStorage(b, { isLanguageId });
  s.migrateLegacy();
  assert.equal(s.deleteWork("legacy-h1").ok, true);
  assert.equal(s.listSaved().length, 0);
  assert.equal([...b.data.values()].some((v) => v.includes("password = 1")), false);
  // A later start doesn't bring it back.
  assert.deepEqual(createStorage(b, { isLanguageId }).migrateLegacy(), { status: "none" });
  assert.equal(s.listSaved().length, 0);
});

test("a failed write keeps the original; items stay visible with stable ids; a later start completes", () => {
  const b = backend({ [HISTORY]: legacyList({ name: "A", source: "a" }) });
  b.fail.set = "quota";
  const s = createStorage(b, { isLanguageId });
  assert.deepEqual(s.migrateLegacy(), { status: "failed", error: "quota" });
  assert.ok(b.data.has(HISTORY));
  assert.equal(b.data.has(SAVED), false);
  const first = s.listSaved();
  assert.equal(first.length, 1);
  assert.equal(s.listSaved()[0].id, first[0].id, "ids are stable while unmigrated");
  b.fail.set = null;
  assert.equal(s.migrateLegacy().status, "migrated");
  assert.equal(saved(b)[0].id, first[0].id);
});

test("a write that doesn't stick fails verification and keeps the original", () => {
  const b = backend({ [HISTORY]: legacyList({ name: "A", source: "a" }) });
  b.fail.dropWrites = true;
  assert.deepEqual(createStorage(b, { isLanguageId }).migrateLegacy(), { status: "failed", error: "verify" });
  assert.ok(b.data.has(HISTORY));
});

test("interrupted migration (copy stored, removal failed) completes later without duplicates", () => {
  const b = backend({ [HISTORY]: legacyList({ name: "A", source: "a" }, { name: "B", source: "b" }) });
  b.fail.remove = true;
  const s = createStorage(b, { isLanguageId });
  assert.deepEqual(s.migrateLegacy(), { status: "failed", error: "blocked" });
  assert.equal(saved(b).length, 2);
  assert.ok(b.data.has(HISTORY));
  b.fail.remove = false;
  assert.equal(s.migrateLegacy().status, "migrated");
  assert.equal(saved(b).length, 2);
  assert.equal(b.data.has(HISTORY), false);
});

test("History already copied by the previous version: only the redundant old list is removed", () => {
  // The previous version copied History when saved work was first created
  // and kept the old list. Here the learner then deleted one copy.
  const b = backend({
    [HISTORY]: legacyList({ id: "h1", name: "Kept", source: "k" }, { id: "h2", name: "Deleted", source: "d" }),
    [SAVED]: JSON.stringify([{ id: "h1", name: "Kept", source: "k", languageId: null, legacy: true }, { id: "n1", name: "New", source: "n", languageId: "cpp" }]),
  });
  const s = createStorage(b, { isLanguageId });
  assert.deepEqual(s.migrateLegacy(), { status: "migrated", copied: 0, keptUnreadable: 0 });
  assert.deepEqual(s.listSaved().map((i) => i.name), ["Kept", "New"]);
  assert.equal(b.data.has(HISTORY), false);
});

test("malformed History is left untouched; mixed lists keep only their unreadable entries", () => {
  for (const raw of ["{not json", '"text"', "42", '{"a":1}']) {
    const b = backend({ [HISTORY]: raw });
    const s = createStorage(b, { isLanguageId });
    assert.deepEqual(s.migrateLegacy(), { status: "unreadable" });
    assert.equal(b.data.get(HISTORY), raw);
    assert.equal(s.savedStatus().legacyUnreadable, true);
  }
  const b = backend({ [HISTORY]: legacyList({ name: "Good", source: "g" }, null, { name: "No source", code: "x" }, "stray") });
  const s = createStorage(b, { isLanguageId });
  assert.deepEqual(s.migrateLegacy(), { status: "migrated", copied: 1, keptUnreadable: 3 });
  assert.deepEqual(JSON.parse(b.data.get(HISTORY)), [null, { name: "No source", code: "x" }, "stray"]);
  assert.deepEqual(s.migrateLegacy(), { status: "unreadable" });
  assert.equal(saved(b).length, 1, "no duplicate on the next start");
});

test("unreadable saved work blocks migration and is set aside, never overwritten", () => {
  const b = backend({ [SAVED]: "{broken", [HISTORY]: legacyList({ name: "A", source: "a" }) });
  const s = createStorage(b, { isLanguageId });
  assert.deepEqual(s.migrateLegacy(), { status: "failed", error: "unreadable" });
  assert.ok(b.data.has(HISTORY));
  assert.deepEqual(s.listSaved(), []);
  assert.equal(s.savedStatus().unreadableList, true);
  const result = s.saveWork({ name: "New", source: "n", languageId: "cpp" });
  assert.equal(result.ok, true);
  assert.equal(b.data.get(`${SAVED}.unreadable`), "{broken");
  assert.deepEqual(s.listSaved().map((i) => i.name), ["New"]);
});

test("saved entries this version can't read are kept through save, rename and delete", () => {
  const odd = [{ id: 7, name: "numeric id", source: "x" }, { note: "no source" }, "text"];
  const b = backend({ [SAVED]: JSON.stringify([{ id: "a", name: "A", source: "a", languageId: "cpp" }, ...odd]) });
  const s = createStorage(b, { isLanguageId });
  assert.equal(s.savedStatus().unreadableItems, 3);
  const { item } = s.saveWork({ name: "B", source: "b", languageId: "python" });
  assert.equal(s.renameWork("a", "A2").ok, true);
  assert.equal(s.deleteWork(item.id).ok, true);
  const stored = saved(b);
  assert.deepEqual(stored.slice(1), odd);
  assert.equal(stored[0].name, "A2");
});

test("saved work: identity, and failures are never reported as success", () => {
  const b = backend();
  const s = createStorage(b, { isLanguageId });
  const { item } = s.saveWork({ name: "  First  ", source: "int a;\r\n\tb", languageId: "cpp" });
  assert.equal(s.listSaved()[0].id, item.id);
  assert.equal(s.listSaved()[0].source, "int a;\r\n\tb", "source is stored exactly");
  assert.deepEqual(s.renameWork(item.id, "   "), { ok: false, error: "empty" });
  assert.deepEqual(s.renameWork("nope", "X"), { ok: false, error: "missing" });
  assert.deepEqual(s.deleteWork("nope"), { ok: false, error: "missing" });
  b.fail.set = "blocked";
  assert.deepEqual(s.renameWork(item.id, "X"), { ok: false, error: "blocked" });
  assert.deepEqual(s.deleteWork(item.id), { ok: false, error: "blocked" });
  assert.equal(s.listSaved()[0].name, "First");
  b.fail.set = null;
  assert.equal(s.renameWork(item.id, "Second").ok, true);
  assert.equal(s.listSaved()[0].id, item.id, "renaming keeps the id");
});

test("an unreadable draft is set aside before it can be overwritten", () => {
  const b = backend({ [DRAFT]: "{half a dra" });
  const s = createStorage(b, { isLanguageId });
  assert.equal(s.loadDraft(), null);
  assert.equal(b.data.get(`${DRAFT}.unreadable`), "{half a dra");
  s.saveDraft({ source: "new", languageId: "cpp", caret: { start: 0, end: 0 } });
  assert.equal(b.data.get(`${DRAFT}.unreadable`), "{half a dra");
  assert.equal(s.loadDraft().source, "new");
});

test("draft save, clear and failure results", () => {
  const b = backend({ "iseecode-current-draft": "old plain draft" });
  const s = createStorage(b, { isLanguageId });
  assert.equal(s.loadDraft().legacy, true);
  assert.equal(s.saveDraft({ source: "x", languageId: "cpp", caret: { start: 1, end: 1 } }).ok, true);
  assert.equal(b.data.has("iseecode-current-draft"), false, "legacy draft removed once a newer one is stored");
  assert.equal(s.saveDraft({ source: "  ", languageId: "cpp", caret: { start: 0, end: 0 } }).ok, true);
  assert.equal(s.loadDraft(), null);
  b.fail.set = "quota";
  assert.deepEqual(s.saveDraft({ source: "y", languageId: "cpp", caret: { start: 0, end: 0 } }), { ok: false, error: "quota" });
  assert.equal(createStorage(null, { isLanguageId }).saveDraft({ source: "", languageId: "cpp", caret: { start: 0, end: 0 } }).ok, false);
});

test("download names use the selected language's extension and the local date", () => {
  const day = new Date(2026, 9, 7, 23, 30);
  assert.equal(downloadFileName("cpp", day), "iseecode-2026-10-07.cpp");
  assert.equal(downloadFileName("python", day), "iseecode-2026-10-07.py");
  assert.equal(downloadFileName("javascript", day), "iseecode-2026-10-07.js");
  assert.equal(downloadFileName("csharp", day), "iseecode-2026-10-07.cs");
});

// R5.4: the quick tour stores only whether its offer was answered.
test("tour offer: absent until answered, one small key, unreadable or blocked treated as unanswered", () => {
  const b = backend();
  const storage = createStorage(b, { isLanguageId });
  assert.equal(storage.loadTourOffer(), null);
  assert.equal(b.data.size, 0);
  assert.deepEqual(storage.saveTourOffer("dismissed"), { ok: true });
  assert.deepEqual([...b.data.keys()], ["iseecode.tour.v1"]);
  assert.equal(b.data.get("iseecode.tour.v1"), '{"offer":"dismissed"}');
  assert.equal(storage.loadTourOffer(), "dismissed");
  storage.saveTourOffer("taken");
  assert.equal(storage.loadTourOffer(), "taken");
  b.data.set("iseecode.tour.v1", "{not json");
  assert.equal(storage.loadTourOffer(), null);
  b.data.set("iseecode.tour.v1", '{"offer":"later"}');
  assert.equal(storage.loadTourOffer(), null);
  b.fail.set = "blocked";
  assert.equal(storage.saveTourOffer("taken").ok, false);
  assert.equal(createStorage(null, { isLanguageId }).loadTourOffer(), null);
  assert.equal(createStorage(null, { isLanguageId }).saveTourOffer("taken").ok, false);
});
