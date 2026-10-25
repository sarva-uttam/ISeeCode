// Resolves lesson annotations against the real analysis of the example, so
// every mark targets actual source text and uses the same terminology as
// the editor's explanations.
//
// An annotation (LESSON-VISUAL-DECOMPOSITION: explicit ranges):
//   { id, at: [start, end], find, label?, term?, theory?, role?, span?,
//     show?, level?, mark? }
//   id    — stable within its example; never derived from the text at run
//           time.
//   at    — the source offsets it marks. Text alone is never searched for:
//           a repeated int, = or ; would be ambiguous.
//   find  — the exact source text at those offsets, kept as a check (a
//           lesson whose code changed without its annotations fails loudly).
//   span  — the note describes a larger structure (an expression, a whole
//           statement, a block) rather than one token: "text" marks its exact
//           text, "lines" the whole lines it occupies.
//   show  — shorter text for the label of a long range ("{ … }"); defaults to
//           the text with line breaks and indentation collapsed.
//   level — "more": shown only after "Show all terms" (always in the list
//           arrangement and the parts list).
//   mark  — overrides the figure's choice of mark: "underline", "circle"
//           (where it fits; "oval" is the older name), "bracket" or "brace".
// When the range is exactly one catalogue part, its role, label and term are
// used unless the lesson overrides them.

import { isTrivia } from "../../analysis/tokenize.js";

const MARKS = new Set(["underline", "circle", "oval", "bracket", "brace"]);

// The range, checked: inside the source, on token boundaries (so "a" never
// marks part of "add"), and holding the text the lesson says it does.
function rangeOf(analysis, annotation) {
  const where = annotation.id ? `"${annotation.id}"` : JSON.stringify(annotation.find);
  if (!Array.isArray(annotation.at) || annotation.at.length !== 2) throw new Error(`Lesson annotation ${where} has no source range`);
  const [start, end] = annotation.at;
  if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > analysis.source.length || start >= end) throw new Error(`Lesson annotation ${where} has an invalid range`);
  if (!analysis.tokens.some((t) => t.start === start) || !analysis.tokens.some((t) => t.end === end)) throw new Error(`Lesson annotation ${where} doesn't start and end on token boundaries`);
  if (annotation.find !== undefined && analysis.source.slice(start, end) !== annotation.find) throw new Error(`Lesson annotation ${where} marks ${JSON.stringify(analysis.source.slice(start, end))}, not ${JSON.stringify(annotation.find)}`);
  return { start, end };
}

// Arithmetic operators (refinement checkpoint): on a figure their category
// is simply "Operator"; the explanation says what this one does, in this
// language. Which operation it is comes from the catalogue, which already
// tells binary from unary minus. Other operators and punctuation keep
// their own names (= introducing an initializer stays as it is).
const MULTIPLIES = "Multiplies the values on either side.";
const WHOLE_DIVISION = "Divides the value on the left by the value on the right. With two integers the result is a whole number (7 / 2 is 3).";
const ARITHMETIC = {
  Addition: {
    cpp: "Adds the values on either side. With a std::string it joins the text instead.",
    csharp: "Adds the values on either side, or joins them as text when one of them is a string.",
    javascript: "Adds the values on either side. If either one is a string, it joins them as text.",
    python: "Adds the values on either side, or joins two pieces of text.",
  },
  Subtraction: "Subtracts the value on the right from the value on the left.",
  Multiplication: { cpp: MULTIPLIES, csharp: MULTIPLIES, javascript: MULTIPLIES, python: "Multiplies the values on either side. With text and a whole number it repeats the text (\"ab\" * 2 is \"abab\")." },
  Division: {
    cpp: WHOLE_DIVISION,
    csharp: WHOLE_DIVISION,
    javascript: "Divides the value on the left by the value on the right (7 / 2 is 3.5).",
    python: "Divides the value on the left by the value on the right. The result is always a float (7 / 2 is 3.5).",
  },
  Remainder: "Gives the remainder after dividing the value on the left by the value on the right (7 % 2 is 1).",
  Negative: "Reverses the sign of the value after it (-5 is negative five).",
  Power: "Raises the value on the left to the power on the right (2 ** 3 is 8).",
  "Floor division": "Divides and rounds down to a whole number (7 // 2 is 3, and -7 // 2 is -4).",
};

// { label: "Operator", term } for an arithmetic operator token, else null.
export function arithmeticOperator(analysis, tokenIndex) {
  if (analysis.tokenRoles[tokenIndex] !== "operator") return null;
  const part = analysis.results.flatMap((r) => r.parts).find((p) => p.tokens.length === 1 && p.tokens[0] === tokenIndex);
  const entry = part && ARITHMETIC[part.label];
  if (!entry) return null;
  const term = typeof entry === "string" ? entry : entry[analysis.languageId];
  return term ? { label: "Operator", term } : null;
}

export function resolveAnnotations(analysis, annotations) {
  const allParts = analysis.results.flatMap((r) => r.parts);
  const ids = new Set();
  return annotations.map((annotation, index) => {
    const range = rangeOf(analysis, annotation);
    const id = annotation.id || `part-${index + 1}`;
    if (ids.has(id)) throw new Error(`Lesson annotation id "${id}" is used twice in one example`);
    ids.add(id);
    if (annotation.mark && !MARKS.has(annotation.mark)) throw new Error(`Lesson annotation "${id}" has an unknown mark: ${annotation.mark}`);
    const text = analysis.source.slice(range.start, range.end);
    const tokens = analysis.tokens.filter((t) => !isTrivia(t) && t.start < range.end && t.end > range.start).map((t) => t.index);
    if (!tokens.length) throw new Error(`Lesson annotation "${id}" has no tokens`);
    const exact = allParts.find((p) => p.start === range.start && p.end === range.end && p.tokens.length === tokens.length);
    const role = annotation.role || (exact ? exact.role : tokens.length === 1 ? analysis.tokenRoles[tokens[0]] : "range");
    const operator = tokens.length === 1 && !annotation.span ? arithmeticOperator(analysis, tokens[0]) : null;
    return {
      id,
      number: index + 1,
      start: range.start,
      end: range.end,
      text,
      display: annotation.show || text.replace(/\s+/g, " "),
      tokens,
      role,
      label: operator?.label || annotation.label || exact?.label || "Part",
      term: operator?.term || annotation.term || exact?.term || "",
      theory: annotation.theory || null,
      fromCatalogue: Boolean(exact),
      span: annotation.span || null,
      level: annotation.level === "more" ? "more" : "essential",
      mark: annotation.mark || null,
    };
  });
}
