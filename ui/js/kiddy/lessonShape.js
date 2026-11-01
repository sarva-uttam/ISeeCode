// Kiddy pilot: what the "say hello" lesson recognises in the learner's
// code, read only from the analysis the app already computes
// (ui/js/analysis/analyze.js): token types, parts and states. It never
// parses code itself. Quote checks use token roles, so an apostrophe or a
// curly quotation mark inside a valid string is message text, not a broken
// delimiter (kid-mode/K2-EXPLANATIONS.md, section 4).

const CURLY = /[“”‘’]/;
const isString = (token) => token.type === "string";
const isQuoted = (text) => /^["']/.test(text);
const argumentsOf = (result) => result.parts.filter((p) => p.label === "Argument");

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
  lessonExpectsString: (a, r, part, context = {}) => Boolean(context.lessonExpectsString),
};

// One print with exactly one plain string message: the shape the lesson
// teaches. Returns that message's source text (quotes included) or null.
export function lessonMessage(result) {
  if (!result || result.entryId !== "python.print" || result.state !== "recognized") return null;
  if (result.parts.some((p) => !["Built-in function", "Arguments", "Argument"].includes(p.label))) return null;
  const args = argumentsOf(result);
  return args.length === 1 && isQuoted(args[0].text) ? args[0].text : null;
}

// Every line is a lesson-shaped print (Python only).
export function lessonShaped(analysis) {
  return analysis.languageId === "python" && !analysis.isEmpty && analysis.results.every((r) => lessonMessage(r) !== null);
}

// The pilot's recognised problems (the lesson's fix.* steps), in the order
// the lesson checks them. null: the code is lesson-shaped.
// "fix.outside-scope": valid code that uses ideas the lesson doesn't teach.
// "fix.unknown-shape": the lesson can't tell; it says so rather than guess.
export function classifyLessonSource(analysis, { ran = null } = {}) {
  if (analysis.isEmpty || !analysis.source.trim()) return "fix.empty";
  if (lessonShaped(analysis)) return null;
  if (CONDITIONS.curlyQuotes(analysis)) return "fix.curly-quotes";
  if (CONDITIONS.unterminatedString(analysis)) return "fix.no-end-quote";
  const result = analysis.results.find((r) => lessonMessage(r) === null);
  if (result?.entryId === "python.print") {
    if (result.state === "incomplete" && CONDITIONS.hasOpenParenthesis(analysis)) return "fix.no-close-paren";
    if (result.state === "malformed") return "fix.no-parens";
    if (result.state === "recognized" && CONDITIONS.noStringArgument(analysis)) return "fix.no-quotes";
  }
  if (result?.entryId === "python.call" && result.state === "recognized" && CONDITIONS.calleeLowercaseIsPrint(analysis, result)) return "fix.capital-print";
  // A program Python ran successfully is not a mistake, only beyond this
  // lesson.
  if (ran === "succeeded") return "fix.outside-scope";
  return "fix.unknown-shape";
}

// The message the learner's print gives Python (the text between the quotes
// of the first lesson-shaped line), for the change steps' spotlight.
export function firstMessage(analysis) {
  for (const result of analysis.results || []) {
    const message = lessonMessage(result);
    if (message) return { result, part: argumentsOf(result)[0] };
  }
  return null;
}
