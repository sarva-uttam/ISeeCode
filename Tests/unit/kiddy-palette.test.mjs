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
function ratio(fg, bg) {
  const [a, b] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (a + 0.05) / (b + 0.05);
}
function atLeast(fg, bg, min, name) {
  const r = ratio(fg, bg);
  assert.ok(r >= min, `${name}: ${r.toFixed(2)} < ${min} (${fg} on ${bg})`);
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
    // Text on every coloured region, button and badge (4.5:1).
    for (const [fg, bg] of [
      ["primary-ink", "primary"], ["primary-ink", "primary-hover"], ["stop-ink", "danger"],
      ["k-editor-head-ink", "k-editor-head"], ["k-learn-head-ink", "k-learn-head"], ["k-output-head-ink", "k-output-head"],
      ["k-tour-ink", "k-tour"], ["text", "k-tour"], ["k-label-ink", "k-label"],
      ["k-run-ink", "k-run"], ["k-run-ink", "k-run-hover"], ["k-explain-ink", "k-explain"], ["k-explain-ink", "k-explain-hover"],
      ["text", "k-tool"], ["text", "k-tool-hover"], ["text", "k-view-tab"], ["text-soft", "k-view-tab"], ["text", "ws-tab-active"],
      ["k-yellow-ink", "k-yellow"], ["k-coral-ink", "k-coral-soft"], ["link", "k-output-head"],
    ]) atLeast(v[fg], v[bg], 4.5, `${fg}/${bg}`);
    // Control boundaries, focus and selection bars against what surrounds
    // them (3:1).
    for (const bg of ["k-editor-head", "k-learn-head", "k-output-head", "k-tour", "ws-header", "k-view-tab", "ws-tab-active"]) atLeast(v.focus, v[bg], 3, `focus/${bg}`);
    for (const [fg, bg] of [
      ["k-tool-edge", "k-editor-head"], ["k-tool-edge", "ws-header"], ["k-tool-edge", "k-tour"], ["k-tool-edge", "k-learn-head"],
      ["k-run", "k-editor-head"], ["k-explain-edge", "k-editor-head"], ["k-explain-edge", "k-tour"],
      ["k-nav-indicator", "ws-header"], ["k-view-indicator", "k-view-tab"], ["k-view-indicator", "surface"],
      ["k-doc-indicator", "ws-tab-active"], ["k-doc-indicator", "surface"],
    ]) atLeast(v[fg], v[bg], 3, `${fg}/${bg}`);
    // The preview label is bounded by its outline (Light, on yellow) or by
    // its own fill (Dark, on navy): one of them must reach 3:1.
    const best = Math.max(ratio(v["k-label-ink"], v["ws-header"]), ratio(v["k-label"], v["ws-header"]));
    assert.ok(best >= 3, `label boundary on the header: ${best.toFixed(2)}`);
  });
}
