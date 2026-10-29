// Display and editor preferences: one validated model, kept in this
// browser. Invalid or outdated stored values fall back to the defaults, and
// a storage failure never stops the settings from applying to this page.
//
// The selected language is stored alongside but is not a setting: a reset
// keeps it, and keeps code, drafts and saved work.
//
// ui/js/boot.js applies theme, motion and contrast before first paint with
// a copy of the THEMES/MOTION/CONTRAST rules below; keep the two in step.

export const FONT_SIZE = { min: 12, max: 28 };

export const LINE_HEIGHTS = [
  { value: 1.4, label: "Compact" },
  { value: 1.6, label: "Standard" },
  { value: 1.9, label: "Relaxed" },
];

export const THEMES = ["dark", "light", "system"];
export const MOTION = ["system", "reduce", "allow"];
// R7: high contrast (ui/css/contrast.css). "system" follows the device's
// "increase contrast" setting (prefers-contrast: more).
export const CONTRAST = ["system", "standard", "high"];
export const INDENTS = [2, 4];

export const DEFAULTS = Object.freeze({
  theme: "dark",
  fontSize: 16,
  lineHeight: 1.6,
  indent: 4,
  wrap: false,
  lineNumbers: true,
  currentLine: true,
  motion: "system",
  contrast: "system",
});

const VALIDATORS = {
  theme: (v) => (THEMES.includes(v) ? v : undefined),
  fontSize: (v) => {
    const n = typeof v === "number" ? v : typeof v === "string" && v.trim() !== "" ? Number(v) : NaN;
    return Number.isFinite(n) ? Math.min(FONT_SIZE.max, Math.max(FONT_SIZE.min, Math.round(n))) : undefined;
  },
  lineHeight: (v) => (LINE_HEIGHTS.some((o) => o.value === Number(v)) ? Number(v) : undefined),
  indent: (v) => (INDENTS.includes(Number(v)) ? Number(v) : undefined),
  wrap: (v) => (typeof v === "boolean" ? v : undefined),
  lineNumbers: (v) => (typeof v === "boolean" ? v : undefined),
  currentLine: (v) => (typeof v === "boolean" ? v : undefined),
  motion: (v) => (MOTION.includes(v) ? v : undefined),
  contrast: (v) => (CONTRAST.includes(v) ? v : undefined),
};

// Returns a complete, valid settings object; anything unknown or invalid
// takes its default.
export function normalize(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const out = {};
  for (const [key, fallback] of Object.entries(DEFAULTS)) {
    const valid = key in source ? VALIDATORS[key](source[key]) : undefined;
    out[key] = valid === undefined ? fallback : valid;
  }
  return out;
}

// matchMedia may be missing (tests, old browsers).
function media(query, win) {
  try {
    return win?.matchMedia ? win.matchMedia(query) : null;
  } catch {
    return null;
  }
}

export function resolveTheme(theme, win = globalThis) {
  if (theme !== "system") return theme;
  return media("(prefers-color-scheme: light)", win)?.matches ? "light" : "dark";
}

export function resolveContrast(contrast, win = globalThis) {
  if (contrast !== "system") return contrast;
  return media("(prefers-contrast: more)", win)?.matches ? "high" : "standard";
}

export function resolveMotion(motion, win = globalThis) {
  if (motion !== "system") return motion;
  return media("(prefers-reduced-motion: reduce)", win)?.matches ? "reduce" : "allow";
}

// storage: the app storage (loadPrefs/savePrefs/replacePrefs).
export function createPreferences(storage, win = globalThis) {
  let settings = normalize(storage.loadPrefs());
  let lastSave = { ok: true };
  const listeners = new Set();

  function emit(changed) {
    for (const listener of [...listeners]) listener(settings, changed);
  }

  // Follow the operating system while "system" is chosen.
  for (const [query, key] of [["(prefers-color-scheme: light)", "theme"], ["(prefers-reduced-motion: reduce)", "motion"], ["(prefers-contrast: more)", "contrast"]]) {
    media(query, win)?.addEventListener?.("change", () => {
      if (settings[key] === "system") emit([key]);
    });
  }

  return {
    get() {
      return settings;
    },
    get lastSave() {
      return lastSave;
    },
    resolved() {
      return { theme: resolveTheme(settings.theme, win), motion: resolveMotion(settings.motion, win), contrast: resolveContrast(settings.contrast, win) };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    // Applies immediately, then tries to save. Returns the save result.
    set(partial) {
      const next = normalize({ ...settings, ...partial });
      const changed = Object.keys(next).filter((key) => next[key] !== settings[key]);
      settings = next;
      lastSave = storage.savePrefs(Object.fromEntries(Object.keys(DEFAULTS).map((k) => [k, settings[k]])));
      if (changed.length) emit(changed);
      return lastSave;
    },
    // Back to defaults. Removes only settings keys; the selected language and
    // all code storage are untouched.
    reset() {
      const changed = Object.keys(DEFAULTS).filter((key) => DEFAULTS[key] !== settings[key]);
      settings = { ...DEFAULTS };
      lastSave = storage.removePrefs(Object.keys(DEFAULTS));
      if (changed.length) emit(changed);
      return lastSave;
    },
  };
}
