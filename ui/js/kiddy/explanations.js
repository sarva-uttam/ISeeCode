// Kiddy wording (K3): a presentation layer over the analysis the app has
// already computed (ui/js/analysis/analyze.js). It never parses code. It
// picks the reviewed-draft text for a construct by its catalogue entry, its
// effective state, its parts and a few named conditions read from the same
// tokens and parts (kid-mode/K2-EXPLANATIONS.md, section 4). Where nothing
// matches it says so with a visible label and the standard explanation
// stays beneath. The content is generated from the JSON in kid-mode/
// (scripts/kiddy-content.mjs), so it cannot drift from what was reviewed.

import { effectiveState } from "../analysis/analyze.js";
import { EXPLANATIONS } from "./content.js";

const CURLY = /[“”‘’]/;
const isString = (token) => token.type === "string";
const isQuoted = (text) => /^["']/.test(text);
const argumentsOf = (result) => result.parts.filter((p) => p.label === "Argument");

// Named conditions (K2-EXPLANATIONS.md, section 4). Quote checks use token
// roles: an apostrophe or curly quotation mark inside a valid string is
// part of the message, not a broken delimiter.
export const CONDITIONS = {
  singleStringArgument: (a, r) => { const args = argumentsOf(r); return args.length === 1 && isQuoted(args[0].text); },
  partIsString: (a, r, part) => Boolean(part) && isQuoted(part.text),
  stringsTerminated: (a) => a.tokens.every((t) => !isString(t) || !t.unterminated),
  unterminatedString: (a) => a.tokens.some((t) => isString(t) && t.unterminated),
  hasOpenParenthesis: (a) => a.tokens.some((t) => t.text === "("),
  noParenthesis: (a) => !a.tokens.some((t) => t.text === "("),
  noStringArgument: (a) => !a.tokens.some(isString),
  curlyQuotes: (a) => a.tokens.some((t) => !isString(t) && t.type !== "comment" && CURLY.test(t.text)),
  noCurlyQuotes: (a) => !CONDITIONS.curlyQuotes(a),
  calleeLowercaseIsPrint: (a, r) => { const name = r.parts.find((p) => p.label === "Function name"); return Boolean(name) && name.text !== "print" && name.text.toLowerCase() === "print"; },
  lessonExpectsString: (a, r, part, context) => Boolean(context.lessonExpectsString),
};

const shared = (id) => EXPLANATIONS.shared.entries.find((e) => e.id === id);
// The Python wording counts only for the catalogue it was reviewed against.
const pinned = (analysis) => analysis.languageId === EXPLANATIONS.python.languageId && analysis.catalogueVersion === EXPLANATIONS.python.catalogueVersion;

function matches(entry, analysis, result, state, context, part = null) {
  const m = entry.match;
  if (m.entryId && result.entryId !== m.entryId) return false;
  if (m.state && state !== m.state) return false;
  if (m.part && (!part || part.label !== m.part)) return false;
  return (m.when || []).every((name) => CONDITIONS[name](analysis, result, part, context));
}

// Text with its {slots} filled from source spans: [string | { code }].
function segments(text, slots) {
  return text.split(/(\{\w+\})/).filter(Boolean).map((piece) => {
    const slot = /^\{(\w+)\}$/.exec(piece);
    return slot && slots[slot[1]] !== undefined ? { code: slots[slot[1]] } : piece;
  });
}

export const plain = (parts) => parts.map((p) => (typeof p === "string" ? p : p.code)).join("");

function fallback(id, languageLabel) {
  const entry = shared(id);
  return { id, label: entry.label || "Draft wording", draft: true, fallback: Boolean(entry.label), parts: segments(entry.text.replace(/\{language\}/g, languageLabel), {}) };
}

// The Kiddy wording for one construct, or for the empty editor.
// context: { lessonExpectsString, inLesson }. Returns { id, label, draft,
// fallback, parts }. label is always shown: "Draft wording" (nothing here is
// owner-reviewed yet), or a fallback's own label.
export function kiddyWording(analysis, index, { focusIndex = -2, ...context } = {}) {
  if (analysis.isEmpty) return fallback("shared.empty", analysis.languageLabel);
  const result = analysis.results[index];
  if (!result) return null;
  const state = effectiveState(analysis, index, focusIndex);
  if (pinned(analysis)) {
    const entry = EXPLANATIONS.python.entries.find((e) => !e.match.part && matches(e, analysis, result, state, context));
    if (entry) {
      const string = argumentsOf(result).find((p) => isQuoted(p.text));
      return { id: entry.id, label: "Draft wording", draft: true, fallback: false, parts: segments(entry.text, { message: string ? string.text : "" }) };
    }
  }
  if (state === "unsupported") return fallback("shared.unsupported", analysis.languageLabel);
  if (state === "incomplete") return fallback("shared.still-writing", analysis.languageLabel);
  if (context.inLesson && analysis.languageId === "python" && state === "recognized") return fallback("shared.later-lesson", analysis.languageLabel);
  return fallback("shared.not-in-kiddy-words", analysis.languageLabel);
}

// The Kiddy wording for one part of a construct, or null.
export function kiddyPartWording(analysis, index, partIndex, context = {}) {
  const result = analysis.results[index];
  const part = result?.parts[partIndex];
  if (!part || !pinned(analysis)) return null;
  const state = effectiveState(analysis, index, -2);
  const entry = EXPLANATIONS.python.entries.find((e) => e.match.part && matches(e, analysis, result, state, context, part));
  return entry ? { id: entry.id, label: "Draft wording", parts: segments(entry.text, { message: part.text }) } : null;
}

// A named explanation (a lesson step's), only if it truly describes this
// code: a Python entry must match the current analysis.
export function explanationFor(id, analysis, context = {}) {
  const entry = shared(id);
  if (entry) return { id, parts: segments(entry.text.replace(/\{language\}/g, analysis.languageLabel), {}) };
  const python = EXPLANATIONS.python.entries.find((e) => e.id === id);
  if (!python || !pinned(analysis) || analysis.isEmpty) return null;
  for (let i = 0; i < analysis.results.length; i += 1) {
    const result = analysis.results[i];
    const state = effectiveState(analysis, i, -2);
    if (python.match.part) {
      const part = result.parts.find((p) => matches(python, analysis, result, state, context, p));
      if (part) return { id, parts: segments(python.text, { message: part.text }) };
    } else if (matches(python, analysis, result, state, context)) {
      const string = argumentsOf(result).find((p) => isQuoted(p.text));
      return { id, parts: segments(python.text, { message: string ? string.text : "" }) };
    }
  }
  return null;
}

// Shared panel texts (Walkthrough header, stale banner).
export const sharedText = (id) => shared(id)?.text || "";

// --- The pilot's code shape (lesson scope only) ------------------------------

// One print with exactly one plain string message: the shape the lesson
// teaches. Returns that message's source text (quotes included) or null.
export function lessonMessage(result) {
  if (!result || result.entryId !== "python.print" || result.state !== "recognized") return null;
  if (result.parts.some((p) => !["Built-in function", "Arguments", "Argument"].includes(p.label))) return null;
  const args = argumentsOf(result);
  return args.length === 1 && isQuoted(args[0].text) ? args[0].text : null;
}

// Every line is a lesson-shaped print.
export function lessonShaped(analysis) {
  return !analysis.isEmpty && analysis.results.every((r) => lessonMessage(r) !== null);
}

// The pilot's recognised mistakes (the fix.* steps), in the order the
// lesson checks them, from tokens, parts and states only. null: the code is
// lesson-shaped. "fix.unknown-shape": the lesson can't tell; it says so
// rather than guess.
export function classifyLessonSource(analysis) {
  if (analysis.isEmpty || !analysis.source.trim()) return "fix.empty";
  if (lessonShaped(analysis)) return null;
  if (CONDITIONS.curlyQuotes(analysis)) return "fix.curly-quotes";
  if (CONDITIONS.unterminatedString(analysis)) return "fix.no-end-quote";
  const result = analysis.results.find((r) => lessonMessage(r) === null);
  if (!result) return "fix.unknown-shape";
  if (result.entryId === "python.print") {
    if (result.state === "incomplete" && CONDITIONS.hasOpenParenthesis(analysis)) return "fix.no-close-paren";
    if (result.state === "malformed") return "fix.no-parens";
    if (result.state === "recognized" && CONDITIONS.noStringArgument(analysis)) return "fix.no-quotes";
  }
  if (result.entryId === "python.call" && result.state === "recognized" && CONDITIONS.calleeLowercaseIsPrint(analysis, result)) return "fix.capital-print";
  return "fix.unknown-shape";
}
