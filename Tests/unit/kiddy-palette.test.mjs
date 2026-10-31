import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { isKiddyPalette, createPalettePreview } from "../../ui/js/core/palettePreview.js";

test("palette selection is explicit, URL-only and preserves document history state", () => {
  let location = new URL("https://example.test/ISeeCode/?review=1#/workspace");
  const listeners = {};
  const state = { homeStop: "modes", scroll: 24 };
  const root = { dataset: {} };
  const label = {};
  const win = {
    get location() { return location; },
    history: { state, replaceState(s, _, url) { assert.equal(s, state); location = new URL(url); } },
    addEventListener(name, fn) { listeners[name] = fn; },
  };
  const palette = createPalettePreview({ win, root, label });
  assert.equal(palette.enabled, false);
  assert.equal(label.hidden, true);
  palette.set(true);
  assert.equal(root.dataset.palette, "kiddy");
  assert.equal(location.searchParams.get("review"), "1");
  assert.equal(location.hash, "#/workspace");
  assert.equal(label.hidden, false);
  palette.set(false);
  assert.equal(root.dataset.palette, undefined);
  assert.equal(location.search, "?review=1");
  location = new URL("https://example.test/?palette=kiddy#/lessons");
  listeners.popstate();
  assert.equal(root.dataset.palette, "kiddy");
  location = new URL("https://example.test/#/workspace");
  listeners.popstate();
  assert.equal(root.dataset.palette, undefined);
});

test("first-paint and app selection agree, including encoded and duplicate parameters", () => {
  const boot = readFileSync(new URL("../../ui/js/boot.js", import.meta.url), "utf8");
  for (const search of ["", "?palette=kiddy", "?palette=normal", "?palette=%6biddy", "?palette=normal&palette=kiddy", "?palette=kiddy&review=1"]) {
    const attrs = {};
    vm.runInNewContext(boot, {
      URLSearchParams,
      document: { documentElement: { setAttribute(k, v) { attrs[k] = v; } } },
      localStorage: { getItem() { return null; } },
      window: { location: { search, hash: "#/workspace" }, innerWidth: 1400, innerHeight: 900 },
    });
    assert.equal(attrs["data-palette"] === "kiddy", isKiddyPalette(search), search);
  }
});

const tokens = readFileSync(new URL("../../ui/css/tokens.css", import.meta.url), "utf8");
const css = readFileSync(new URL("../../ui/css/kiddy-palette.css", import.meta.url), "utf8");
function block(text, selector) {
  const start = text.indexOf(selector + " {");
  assert.ok(start >= 0, selector);
  return text.slice(start, text.indexOf("}", start));
}
function vars(text) {
  return Object.fromEntries([...text.matchAll(/--([\w-]+):\s*(#[\da-f]{6})/gi)].map(m => [m[1], m[2]]));
}
function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}
function atLeast(fg, bg, min, name) {
  const [a, b] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  const ratio = (a + 0.05) / (b + 0.05);
  assert.ok(ratio >= min, `${name}: ${ratio.toFixed(2)} < ${min} (${fg} on ${bg})`);
}
for (const theme of ["light", "dark"]) {
  test(`Kiddy ${theme}: text, source roles, language labels, buttons and focus remain readable`, () => {
    const base = { ...vars(block(tokens, ":root")), ...(theme === "light" ? vars(block(tokens, ':root[data-theme="light"]')) : {}) };
    const selector = theme === "light"
      ? ':root[data-palette="kiddy"]:not([data-start-view="home"])[data-theme="light"]:not([data-contrast="high"]) body:not([data-current-view="home"])'
      : ':root[data-palette="kiddy"]:not([data-start-view="home"]):not([data-theme="light"]):not([data-contrast="high"]) body:not([data-current-view="home"])';
    const v = { ...base, ...vars(block(css, selector)) };
    const backgrounds = ["bg", "surface", "surface-2", "code-bg", "focus-band", "ws-header", "ws-tab-active", "menu-selected", "menu-hover"];
    for (const bg of backgrounds) {
      for (const fg of ["text", "text-soft", "muted", "link", "primary-text"]) atLeast(v[fg], v[bg], 4.5, `${fg}/${bg}`);
      for (const fg of ["border-strong", "focus"]) atLeast(v[fg], v[bg], 3, `${fg}/${bg}`);
    }
    for (const fg of ["role-type", "role-keyword", "role-identifier", "role-operator", "role-literal", "role-delimiter", "role-comment", "role-range"]) {
      for (const bg of ["code-bg", "surface", "focus-band"]) atLeast(v[fg], v[bg], 4.5, `${fg}/${bg}`);
    }
    for (const id of ["cpp", "python", "javascript", "csharp"]) {
      const language = vars(block(tokens, `${theme === "light" ? '[data-theme="light"] ' : ""}[data-language="${id}"]`));
      for (const bg of ["surface", "code-bg", "ws-tab-active"]) atLeast(language["lang-text"], v[bg], 4.5, `${id}/${bg}`);
    }
    for (const [fg, bg] of [["primary-ink", "primary"], ["primary-ink", "primary-hover"], ["kid-blue-ink", "kid-blue"], ["kid-blue-ink", "kid-blue-hover"], ["kid-yellow-ink", "kid-yellow"], ["kid-coral", "kid-coral-soft"], ["stop-ink", "danger"]]) atLeast(v[fg], v[bg], 4.5, `${fg}/${bg}`);
  });
}
