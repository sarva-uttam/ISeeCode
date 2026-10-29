import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { DEFAULTS, normalize, createPreferences, resolveTheme, resolveMotion, resolveContrast } from "../../ui/js/core/preferences.js";
import { createStorage } from "../../ui/js/core/storage.js";

function memoryBackend(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

// A matchMedia whose answers can change, with change listeners.
function fakeWindow(matches = {}) {
  const lists = new Map();
  return {
    set(query, value) {
      matches[query] = value;
      for (const fn of lists.get(query) || []) fn({ matches: value });
    },
    matchMedia(query) {
      return {
        get matches() {
          return !!matches[query];
        },
        addEventListener(_, fn) {
          if (!lists.has(query)) lists.set(query, []);
          lists.get(query).push(fn);
        },
      };
    },
  };
}

const PREFS = "iseecode.prefs.v1";

test("defaults: dark theme, 16px, standard spacing, 4 spaces, no wrap, numbers and current line on, motion follows system", () => {
  assert.deepEqual(normalize(undefined), { ...DEFAULTS });
  assert.deepEqual(DEFAULTS, { theme: "dark", fontSize: 16, lineHeight: 1.6, indent: 4, wrap: false, lineNumbers: true, currentLine: true, motion: "system", contrast: "system" });
});

test("invalid and outdated stored values fall back per setting", () => {
  const s = normalize({ theme: "neon", fontSize: "huge", lineHeight: 3, indent: 8, wrap: "yes", lineNumbers: 0, currentLine: null, motion: "fast", legacy: 1 });
  assert.deepEqual(s, { ...DEFAULTS });
  for (const raw of [null, "text", 42, [], [1, 2]]) assert.deepEqual(normalize(raw), { ...DEFAULTS });
});

test("valid values are kept; font size is rounded and clamped to 12–28", () => {
  const s = normalize({ theme: "light", fontSize: 99, lineHeight: "1.9", indent: "2", wrap: true, lineNumbers: false, currentLine: false, motion: "reduce", contrast: "high" });
  assert.deepEqual(s, { theme: "light", fontSize: 28, lineHeight: 1.9, indent: 2, wrap: true, lineNumbers: false, currentLine: false, motion: "reduce", contrast: "high" });
  assert.equal(normalize({ contrast: "max" }).contrast, "system");
  assert.equal(normalize({ fontSize: 3 }).fontSize, 12);
  assert.equal(normalize({ fontSize: "17.6" }).fontSize, 18);
  assert.equal(normalize({ fontSize: "" }).fontSize, 16);
});

test("stored preferences that are not an object load as empty", () => {
  for (const stored of ["5", "null", "[1]", "{broken", '"text"']) {
    const storage = createStorage(memoryBackend({ [PREFS]: stored }));
    assert.deepEqual(storage.loadPrefs(), {});
    assert.deepEqual(createPreferences(storage, fakeWindow()).get(), { ...DEFAULTS });
  }
});

test("set applies, persists and reports which settings changed", () => {
  const backend = memoryBackend();
  const prefs = createPreferences(createStorage(backend), fakeWindow());
  const seen = [];
  prefs.subscribe((_, changed) => seen.push(changed));
  assert.equal(prefs.set({ wrap: true, fontSize: 20 }).ok, true);
  assert.deepEqual(seen, [["fontSize", "wrap"]]);
  assert.equal(JSON.parse(backend.data.get(PREFS)).wrap, true);
  const reloaded = createPreferences(createStorage(backend), fakeWindow()).get();
  assert.equal(reloaded.wrap, true);
  assert.equal(reloaded.fontSize, 20);
});

test("storage failure keeps the setting for this page and reports it", () => {
  for (const error of [Object.assign(new Error("full"), { name: "QuotaExceededError" }), new Error("denied")]) {
    const backend = { getItem: () => null, setItem: () => { throw error; }, removeItem: () => { throw error; } };
    const prefs = createPreferences(createStorage(backend), fakeWindow());
    const result = prefs.set({ theme: "light" });
    assert.equal(result.ok, false);
    assert.equal(prefs.get().theme, "light");
    assert.equal(prefs.reset().ok, false);
    assert.equal(prefs.get().theme, "dark");
  }
  // No storage at all (blocked site data).
  const prefs = createPreferences(createStorage(null), fakeWindow());
  assert.equal(prefs.set({ indent: 2 }).ok, false);
  assert.equal(prefs.get().indent, 2);
});

test("reset restores defaults but keeps the language, draft and saved work", () => {
  const backend = memoryBackend();
  const storage = createStorage(backend);
  storage.savePrefs({ languageId: "python" });
  storage.saveDraft({ source: "print(1)", languageId: "python", caret: { start: 0, end: 0 } });
  storage.saveWork({ name: "Mine", source: "x = 1", languageId: "python" });
  const prefs = createPreferences(storage, fakeWindow());
  prefs.set({ theme: "light", wrap: true, indent: 2 });
  assert.equal(prefs.reset().ok, true);
  assert.deepEqual(prefs.get(), { ...DEFAULTS });
  assert.deepEqual(storage.loadPrefs(), { languageId: "python" });
  assert.equal(storage.loadDraft().source, "print(1)");
  assert.equal(storage.listSaved().length, 1);
});

test("System theme and motion follow the operating system, including later changes", () => {
  const win = fakeWindow();
  const prefs = createPreferences(createStorage(memoryBackend()), win);
  prefs.set({ theme: "system", motion: "system" });
  assert.deepEqual(prefs.resolved(), { theme: "dark", motion: "allow", contrast: "standard" });
  const changes = [];
  prefs.subscribe((_, changed) => changes.push(...changed));
  win.set("(prefers-color-scheme: light)", true);
  win.set("(prefers-reduced-motion: reduce)", true);
  win.set("(prefers-contrast: more)", true);
  assert.deepEqual(prefs.resolved(), { theme: "light", motion: "reduce", contrast: "high" });
  assert.deepEqual(changes, ["theme", "motion", "contrast"]);
  // An explicit choice ignores the system.
  prefs.set({ theme: "dark", motion: "allow", contrast: "standard" });
  changes.length = 0;
  win.set("(prefers-color-scheme: light)", false);
  win.set("(prefers-contrast: more)", false);
  assert.deepEqual(changes, []);
  assert.deepEqual(prefs.resolved(), { theme: "dark", motion: "allow", contrast: "standard" });
  assert.equal(resolveTheme("system", {}), "dark");
  assert.equal(resolveMotion("system", {}), "allow");
  assert.equal(resolveContrast("system", {}), "standard");
});

// The boot script must apply the same rules before the app loads.
function runBoot(stored, matches = {}) {
  const attrs = {};
  const context = {
    document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
    localStorage: { getItem: (k) => (k === PREFS ? stored : null) },
    window: { matchMedia: (q) => ({ matches: !!matches[q] }) },
    JSON,
  };
  vm.runInNewContext(readFileSync(new URL("../../ui/js/boot.js", import.meta.url), "utf8"), context);
  return attrs;
}

test("boot script applies theme and motion before the app loads, matching the preferences model", () => {
  const LIGHT = "(prefers-color-scheme: light)";
  const REDUCE = "(prefers-reduced-motion: reduce)";
  const MORE = "(prefers-contrast: more)";
  const cases = [
    [null, {}],
    ['{"theme":"light"}', {}],
    ['{"theme":"system"}', { [LIGHT]: true }],
    ['{"theme":"system"}', {}],
    ['{"theme":"neon","motion":"fast"}', { [REDUCE]: true }],
    ['{"motion":"reduce"}', {}],
    ['{"motion":"allow"}', { [REDUCE]: true }],
    ['{"contrast":"high"}', {}],
    ['{"contrast":"system"}', { [MORE]: true }],
    ['{"contrast":"standard"}', { [MORE]: true }],
    ['{"contrast":"loud"}', { [MORE]: true }],
    ["{broken", {}],
    ["null", {}],
  ];
  for (const [stored, matches] of cases) {
    const parsed = (() => { try { return JSON.parse(stored); } catch { return {}; } })();
    const s = normalize(parsed);
    const win = { matchMedia: (q) => ({ matches: !!matches[q] }) };
    const { "data-theme": theme, "data-motion": motion, "data-contrast": contrast } = runBoot(stored, matches);
    assert.deepEqual({ "data-theme": theme, "data-motion": motion, "data-contrast": contrast }, { "data-theme": resolveTheme(s.theme, win), "data-motion": resolveMotion(s.motion, win), "data-contrast": resolveContrast(s.contrast, win) }, String(stored));
  }
  // Blocked storage: getItem throws.
  const attrs = {};
  vm.runInNewContext(readFileSync(new URL("../../ui/js/boot.js", import.meta.url), "utf8"), {
    document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
    localStorage: { getItem: () => { throw new Error("blocked"); } },
    window: {},
    JSON,
  });
  assert.deepEqual(attrs, { "data-theme": "dark", "data-motion": "allow", "data-contrast": "standard", "data-home-mode": "still" });
});

// HOME-SCROLL-JOURNEY: Home's layout is chosen before the first paint, as
// ui/js/views/journey/journey.js would choose it: the scroll journey only
// with motion allowed and a window of at least 64 × 40 rem (HOME-JOURNEY:
// no Skip animation; Settings > Motion is the preference).
test("boot script chooses Home's journey or still page before the first paint", () => {
  const boot = readFileSync(new URL("../../ui/js/boot.js", import.meta.url), "utf8");
  const homeMode = ({ prefs = null, width = 1400, height = 900, still = null, reduce = false, sessionThrows = false } = {}) => {
    const attrs = {};
    vm.runInNewContext(boot, {
      document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
      localStorage: { getItem: () => prefs },
      sessionStorage: { getItem: (k) => { if (sessionThrows) throw new Error("blocked"); return k === "iseecode.home.still" ? still : null; } },
      window: { matchMedia: (q) => ({ matches: reduce && q === "(prefers-reduced-motion: reduce)" }), innerWidth: width, innerHeight: height, location: { hash: "" } },
      JSON,
    });
    return attrs["data-home-mode"];
  };
  assert.equal(homeMode(), "journey");
  assert.equal(homeMode({ width: 1024, height: 640 }), "journey");
  assert.equal(homeMode({ width: 1023 }), "still");
  assert.equal(homeMode({ height: 639 }), "still");
  assert.equal(homeMode({ reduce: true }), "still");
  assert.equal(homeMode({ prefs: '{"motion":"reduce"}' }), "still");
  assert.equal(homeMode({ prefs: '{"motion":"allow"}', reduce: true }), "journey");
  // The old session Skip is gone: it changes nothing.
  assert.equal(homeMode({ still: "1" }), "journey");
  assert.equal(homeMode({ sessionThrows: true }), "journey");
});

// R5: a page opened at the root URL is marked so its first frame shows Home.
test("boot script marks a root-URL load as starting on Home, and no other", () => {
  const boot = readFileSync(new URL("../../ui/js/boot.js", import.meta.url), "utf8");
  const startView = (hash) => {
    const attrs = {};
    vm.runInNewContext(boot, {
      document: { documentElement: { setAttribute: (k, v) => (attrs[k] = v) } },
      localStorage: { getItem: () => null },
      window: { matchMedia: () => ({ matches: false }), location: { hash } },
      JSON,
    });
    return attrs["data-start-view"];
  };
  assert.equal(startView(""), "home");
  assert.equal(startView("#"), "home");
  assert.equal(startView("#/workspace"), undefined);
  assert.equal(startView("#/help"), undefined);
});
