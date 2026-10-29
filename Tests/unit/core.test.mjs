import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createSourceStore } from "../../ui/js/core/store.js";
import { createLatestWins } from "../../ui/js/core/scheduler.js";
import { createStorage } from "../../ui/js/core/storage.js";
import { isLanguageId } from "../../ui/js/catalogues/index.js";

// --- Store -------------------------------------------------------------------

test("every source origin produces a new revision with its language", () => {
  const store = createSourceStore({ languageId: "cpp" });
  const seen = [];
  store.subscribe((state, change) => seen.push([change.type, change.origin, state.revision, state.languageId]));
  store.setSource("a", { origin: "typing" });
  store.setSource("ab", { origin: "paste" });
  store.load({ source: "x = 1", languageId: "python", origin: "upload" });
  store.load({ source: "let a", origin: "example" });
  store.load({ source: "y", origin: "draft" });
  store.load({ source: "z", origin: "saved" });
  store.setLanguage("csharp");
  assert.deepEqual(seen, [
    ["source", "typing", 2, "cpp"],
    ["source", "paste", 3, "cpp"],
    ["load", "upload", 4, "python"],
    ["load", "example", 5, "python"],
    ["load", "draft", 6, "python"],
    ["load", "saved", 7, "python"],
    ["language", "language", 8, "csharp"],
  ]);
});

test("caret moves do not change the revision", () => {
  const store = createSourceStore({ languageId: "cpp", source: "abc" });
  const before = store.getState().revision;
  store.setCaret(2);
  assert.equal(store.getState().revision, before);
  assert.deepEqual(store.getState().caret, { start: 2, end: 2 });
});

// --- Latest wins ---------------------------------------------------------------

function fakeTimers() {
  const queue = [];
  return {
    setTimer: (fn) => {
      queue.push(fn);
      return queue.length - 1;
    },
    clearTimer: (id) => {
      queue[id] = null;
    },
    async flush() {
      for (const fn of queue.splice(0)) if (fn) await fn();
    },
  };
}

test("LANG-06: an older job never applies over a newer revision", async () => {
  const store = createSourceStore({ languageId: "cpp", source: "" });
  const timers = fakeTimers();
  const runner = createLatestWins({ getKey: () => ({ revision: store.getState().revision, languageId: store.getState().languageId }), ...timers });
  const applied = [];
  let release;
  const slow = new Promise((resolve) => (release = resolve));

  store.setSource("old");
  runner.schedule(async () => { await slow; return "old result"; }, (r) => applied.push(r));
  const pending = timers.flush();
  store.setSource("new");
  release();
  await pending;
  assert.deepEqual(applied, [], "the old result is discarded");

  runner.schedule(() => "new result", (r) => applied.push(r));
  await timers.flush();
  assert.deepEqual(applied, ["new result"]);
});

test("a language change also invalidates pending work", async () => {
  const store = createSourceStore({ languageId: "cpp", source: "x" });
  const timers = fakeTimers();
  const runner = createLatestWins({ getKey: () => ({ revision: store.getState().revision, languageId: store.getState().languageId }), ...timers });
  const applied = [];
  runner.schedule(() => "cpp", (r) => applied.push(r));
  store.setLanguage("python");
  await timers.flush();
  assert.deepEqual(applied, []);
});

// --- Storage -------------------------------------------------------------------

function memoryBackend(initial = {}) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

test("drafts keep source, language and caret", () => {
  const backend = memoryBackend();
  const storage = createStorage(backend, { isLanguageId });
  storage.saveDraft({ source: "age = 1", languageId: "python", caret: { start: 3, end: 3 } });
  const draft = storage.loadDraft();
  assert.equal(draft.source, "age = 1");
  assert.equal(draft.languageId, "python");
  assert.deepEqual(draft.caret, { start: 3, end: 3 });
});

test("a legacy plain-text draft is restored without a language", () => {
  const storage = createStorage(memoryBackend({ "iseecode-current-draft": "let x = 1;" }), { isLanguageId });
  const draft = storage.loadDraft();
  assert.equal(draft.source, "let x = 1;");
  assert.equal(draft.languageId, null);
  assert.equal(draft.legacy, true);
});

test("saved work: save, rename, delete; unknown languages fall back to null", () => {
  const storage = createStorage(memoryBackend(), { isLanguageId });
  const { item } = storage.saveWork({ name: "  First  ", source: "int a;", languageId: "cpp" });
  assert.equal(item.name, "First");
  storage.renameWork(item.id, "Renamed");
  assert.equal(storage.listSaved()[0].name, "Renamed");
  storage.deleteWork(item.id);
  assert.equal(storage.listSaved().length, 0);

  const odd = createStorage(memoryBackend({ "iseecode.saved.v2": JSON.stringify([{ id: "1", name: "x", source: "s", languageId: "cobol" }]) }), { isLanguageId });
  assert.equal(odd.listSaved()[0].languageId, null);
});

test("UX-07: quota and blocked storage fail softly", () => {
  const full = { getItem: () => null, setItem: () => { const e = new Error("full"); e.name = "QuotaExceededError"; throw e; }, removeItem: () => {} };
  const storage = createStorage(full, { isLanguageId });
  assert.deepEqual(storage.saveWork({ name: "a", source: "b", languageId: "cpp" }), { ok: false, error: "quota" });
  const blocked = { getItem: () => { throw new Error("no"); }, setItem: () => { throw new Error("no"); }, removeItem: () => { throw new Error("no"); } };
  const s2 = createStorage(blocked, { isLanguageId });
  assert.equal(s2.loadDraft(), null);
  assert.deepEqual(s2.listSaved(), []);
  assert.doesNotThrow(() => s2.clearDraft());
  assert.equal(createStorage(null).saveDraft({ source: "x", languageId: "cpp", caret: { start: 0, end: 0 } }).ok, false);
});

// --- Colour contrast (WCAG 2.x relative luminance) -------------------------------

const css = readFileSync(new URL("../../ui/css/tokens.css", import.meta.url), "utf8");

function block(selector) {
  const start = css.indexOf(`${selector} {`);
  assert.ok(start >= 0, `${selector} exists`);
  return css.slice(start, css.indexOf("}", start));
}

function vars(text) {
  return Object.fromEntries([...text.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]));
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

const THEMES = {
  dark: { root: vars(block(":root")), lang: (id) => vars(block(`[data-language="${id}"]`)) },
  light: { root: { ...vars(block(":root")), ...vars(block(':root[data-theme="light"]')) }, lang: (id) => vars(block(`[data-theme="light"] [data-language="${id}"]`)) },
  // WORKSPACE palette checkpoint: the workspace's own Light surfaces.
  "light workspace": {
    root: { ...vars(block(":root")), ...vars(block(':root[data-theme="light"]')), ...vars(block(':root[data-theme="light"] body:not([data-current-view="home"])')) },
    lang: (id) => vars(block(`[data-theme="light"] [data-language="${id}"]`)),
  },
};

// R7: high contrast (ui/css/contrast.css), on top of each theme.
const contrastCss = readFileSync(new URL("../../ui/css/contrast.css", import.meta.url), "utf8");
const hcBlock = (start) => {
  const i = contrastCss.indexOf(start);
  assert.ok(i >= 0, `${start} exists`);
  return contrastCss.slice(i, contrastCss.indexOf("}", i));
};
const HC_LIGHT = ':root[data-contrast="high"][data-theme="light"] :is(body, .journey-frame)';
const HC_DARK = ':root[data-contrast="high"]:not([data-theme="light"]) body';
THEMES["light high contrast"] = {
  root: { ...THEMES["light workspace"].root, ...vars(hcBlock(HC_LIGHT)) },
  lang: (id) => vars(hcBlock(`:root[data-contrast="high"][data-theme="light"] [data-language="${id}"]`)),
  high: true,
};
THEMES["dark high contrast"] = {
  root: { ...THEMES.dark.root, ...vars(hcBlock(HC_DARK)) },
  lang: (id) => vars(hcBlock(`:root[data-contrast="high"]:not([data-theme="light"]) [data-language="${id}"]`)),
  high: true,
};

function hue(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return (h * 60 + 360) % 360;
}

const atLeast = (fg, bg, min, label) => assert.ok(contrast(fg, bg) >= min, `${label}: ${contrast(fg, bg).toFixed(2)} < ${min}`);

for (const [theme, { root, lang }] of Object.entries(THEMES)) {
  test(`TERM-09 (${theme}): role colours meet 4.5:1 on code, surfaces and linked highlight`, () => {
    for (const role of ["type", "keyword", "identifier", "operator", "literal", "delimiter", "comment", "range"]) {
      for (const bg of ["code-bg", "surface", "surface-2", "linked-bg"]) atLeast(root[`role-${role}`], root[bg], 4.5, `${role} on ${bg}`);
    }
  });

  // LESSON-VISUAL-DECOMPOSITION: lesson syntax roles, the neutral
  // annotation text and the annotation colours are text or thin marks, so
  // 4.5:1 wherever they appear: the page, code chips, the explanation
  // panel, hover, selection.
  test(`lesson figure colours (${theme}) meet 4.5:1 on every surface they use`, () => {
    for (const name of ["lesson-type", "lesson-keyword", "lesson-identifier", "lesson-literal", "lesson-operator", "lesson-delimiter", "ann-text", "ann-gold", "ann-teal", "ann-purple"]) {
      for (const bg of ["bg", "code-bg", "surface", "surface-2", "linked-bg", "primary-soft"]) atLeast(root[name], root[bg], 4.5, `${name} on ${bg}`);
    }
    // Annotation colours are not red (red is for errors), and the three
    // annotation colours and the identifier colour are distinct hues.
    for (const name of ["ann-gold", "ann-teal", "ann-purple"]) {
      const h = hue(root[name]);
      assert.ok(h > 25 && h < 340, `${name} is not red (${h.toFixed(0)}°)`);
    }
    const hues = ["ann-gold", "ann-teal", "ann-purple", "lesson-identifier"].map((n) => hue(root[n]));
    for (let i = 0; i < hues.length; i += 1) for (let j = i + 1; j < hues.length; j += 1) assert.ok(Math.abs(hues[i] - hues[j]) >= 15, `hues ${i} and ${j} differ`);
    // Solid, distinct syntax colours (refinement checkpoint): types,
    // keywords, names and values each have their own hue, and keywords are
    // not mistaken for the selected-operator purple. The annotation text is
    // neutral (barely any colour), so it is never a syntax colour.
    const syntax = ["lesson-type", "lesson-keyword", "lesson-literal"].map((n) => hue(root[n]));
    for (let i = 0; i < syntax.length; i += 1) for (let j = i + 1; j < syntax.length; j += 1) assert.ok(Math.abs(syntax[i] - syntax[j]) >= 40, `syntax hues ${i} and ${j} differ`);
    assert.ok(Math.abs(hue(root["lesson-keyword"]) - hue(root["ann-purple"])) >= 20, "keyword and selection purple differ");
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(root["ann-text"].slice(i, i + 2), 16));
    assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 16, "annotation text is neutral");
  });

  test(`TERM-09 (${theme}): text, state badges and actions meet contrast minimums`, () => {
    for (const fg of ["text", "text-soft", "muted"]) {
      for (const bg of ["bg", "surface", "surface-2", "code-bg"]) atLeast(root[fg], root[bg], 4.5, `${fg} on ${bg}`);
    }
    for (const state of ["recognized", "incomplete", "malformed", "unsupported"]) {
      atLeast(root[`state-${state}-fg`], root[`state-${state}-bg`], 4.5, state);
    }
    atLeast(root["primary-ink"], root.primary, 4.5, "primary button text");
    atLeast(root["primary-ink"], root["primary-hover"], 4.5, "primary button text on hover");
    for (const bg of ["bg", "surface", "surface-2", "primary-soft"]) atLeast(root["primary-text"], root[bg], 4.5, `primary text on ${bg}`);
    atLeast(root.text, root["primary-soft"], 4.5, "text on selected background");
    // R5.5: ordinary links and informational accents are slate blue.
    for (const bg of ["bg", "surface", "surface-2", "code-bg", "primary-soft"]) atLeast(root.link, root[bg], 4.5, `link on ${bg}`);
    for (const bg of ["surface-2", "primary-soft"]) atLeast(root.focus, root[bg], 3, `focus ring on ${bg}`);
    // Surfaces are visibly layered: the editor and raised surfaces differ
    // from the page and panels.
    for (const [a, b] of [["bg", "surface"], ["surface", "surface-2"], ["surface", "code-bg"]]) assert.notEqual(root[a], root[b], `${a} and ${b} differ`);
    atLeast(root.danger, root["surface-2"], 4.5, "danger text");
    // Non-text: focus rings and control borders need 3:1 (WCAG 1.4.11).
    for (const bg of ["bg", "surface", "code-bg"]) atLeast(root.focus, root[bg], 3, `focus ring on ${bg}`);
    for (const bg of ["surface", "surface-2", "code-bg"]) atLeast(root["border-strong"], root[bg], 3, `control border on ${bg}`);
    // DESKTOP-ACCESSIBILITY: the ring around code linked to an explanation
    // (light was 2.3:1).
    for (const bg of ["code-bg", "linked-bg"]) atLeast(root["linked-ring"], root[bg], 3, `linked-code ring on ${bg}`);
  });

  test(`TERM-09 (${theme}): language identities are readable and Python/JavaScript stay distinct`, () => {
    const langs = {};
    for (const id of ["cpp", "python", "javascript", "csharp"]) {
      const v = (langs[id] = lang(id));
      for (const bg of ["bg", "surface"]) atLeast(v["lang-text"], root[bg], 4.5, `${id} text on ${bg}`);
      atLeast(v["lang-text"], v["lang-soft"], 4.5, `${id} chip text`);
      atLeast(root.text, v["lang-soft"], 4.5, `${id} body text on chip background`);
      atLeast(v.lang, root.surface, 3, `${id} identity mark on surface`);
    }
    const gap = Math.abs(hue(langs.python.lang) - hue(langs.javascript.lang));
    assert.ok(gap >= 12, `Python and JavaScript hues differ by ${gap.toFixed(1)}°`);
  });
}

// WORKSPACE palette checkpoint: menus and the selected tabs keep text,
// selected-state green and focus readable in both themes.
for (const [theme, { root }] of Object.entries(THEMES)) {
  test(`menus and selected tabs (${theme}) keep text and focus readable`, () => {
    for (const bg of ["menu-surface", "menu-hover", "menu-selected", "ws-tab-active", "ws-header"]) {
      atLeast(root.text, root[bg], 4.5, `text on ${bg}`);
      atLeast(root.focus, root[bg], 3, `focus ring on ${bg}`);
    }
    for (const bg of ["menu-surface", "menu-selected"]) atLeast(root["primary-text"], root[bg], 4.5, `primary text on ${bg}`);
    atLeast(root.muted, root["menu-surface"], 4.5, "muted text in a menu");
    assert.notEqual(root["menu-hover"], root["menu-surface"]);
    assert.notEqual(root["menu-selected"], root["menu-surface"]);
  });
}

// R7: the high-contrast palettes go further than the minimums above.
for (const [theme, { root, lang, high }] of Object.entries(THEMES)) {
  if (!high) continue;
  test(`high contrast (${theme}): text, code, links and states at least 7:1; borders and focus at least 4.5:1`, () => {
    const surfaces = ["bg", "surface", "surface-2", "code-bg"];
    for (const fg of ["text", "text-soft", "muted", "link", "primary-text", "danger"]) for (const bg of surfaces) atLeast(root[fg], root[bg], 7, `${fg} on ${bg}`);
    for (const role of ["type", "keyword", "identifier", "operator", "literal", "delimiter", "comment", "range"]) for (const bg of surfaces) atLeast(root[`role-${role}`], root[bg], 7, `${role} on ${bg}`);
    for (const state of ["recognized", "incomplete", "malformed", "unsupported"]) atLeast(root[`state-${state}-fg`], root[`state-${state}-bg`], 7, state);
    atLeast(root["primary-ink"], root.primary, 7, "primary button text");
    atLeast(root["primary-ink"], root["primary-hover"], 7, "primary button text on hover");
    atLeast(root.text, root["primary-soft"], 7, "text on selected background");
    for (const bg of ["menu-surface", "menu-hover", "menu-selected", "ws-tab-active", "ws-header", "primary-soft"]) atLeast(root.text, root[bg], 7, `text on ${bg}`);
    for (const fg of ["border", "border-strong", "focus", "menu-border"]) for (const bg of ["bg", "surface", "code-bg"]) atLeast(root[fg], root[bg], 4.5, `${fg} on ${bg}`);
    for (const bg of ["surface-2", "primary-soft", "menu-hover"]) atLeast(root.focus, root[bg], 4.5, `focus on ${bg}`);
    for (const id of ["cpp", "python", "javascript", "csharp"]) {
      const v = lang(id);
      for (const bg of ["bg", "surface"]) atLeast(v["lang-text"], root[bg], 7, `${id} text on ${bg}`);
      atLeast(v["lang-text"], v["lang-soft"], 7, `${id} chip text`);
      atLeast(root.text, v["lang-soft"], 7, `${id} body text on chip`);
    }
  });
}

test("high contrast defines the same colour tokens in both themes, and every token it changes exists", () => {
  const light = Object.keys(vars(hcBlock(HC_LIGHT))).sort();
  const dark = Object.keys(vars(hcBlock(HC_DARK))).sort();
  assert.deepEqual(light, dark);
  const known = new Set([...Object.keys(vars(block(":root"))), "ws-head", "home-raised", "home-line", "home-cream", "home-blue"]);
  for (const key of light) assert.ok(known.has(key), `--${key} is a known token`);
});

test("changing language changes only the identity tokens, not actions or focus", () => {
  for (const id of ["cpp", "python", "javascript", "csharp"]) {
    assert.deepEqual(Object.keys(THEMES.dark.lang(id)).sort(), ["lang", "lang-soft", "lang-text"]);
    assert.deepEqual(Object.keys(THEMES.light.lang(id)).sort(), ["lang", "lang-soft", "lang-text"]);
  }
});

test("the light theme defines every colour token the dark theme does", () => {
  const dark = Object.keys(vars(block(":root")));
  const light = Object.keys(vars(block(':root[data-theme="light"]')));
  assert.deepEqual(dark.filter((k) => !light.includes(k)), []);
});

// DESKTOP-ACCESSIBILITY: the editor's frame is a text-field boundary, so it
// uses --border-strong (3:1, checked above), not --border (1.3–1.6:1); and
// linked code is underlined as well as tinted, so it isn't colour alone.
test("the editor frame uses the 3:1 control border and linked code is underlined", () => {
  const editorCss = readFileSync(new URL("../../ui/css/editor.css", import.meta.url), "utf8");
  const rule = (selector) => editorCss.match(new RegExp(`(^|\\n)${selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`))?.[2] || "";
  assert.match(rule(".editor"), /border: 1px solid var\(--border-strong\);/);
  assert.match(rule(".tok.is-linked"), /text-decoration: underline/);
});
