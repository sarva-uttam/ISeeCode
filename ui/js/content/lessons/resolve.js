// Resolves lesson annotations against the real analysis of the example, so
// every arrow targets actual source text and uses the same terminology as
// the editor's explanations.
//
// An annotation: { find, nth = 0, label?, term?, theory?, role?, span? }
//   find  — exact source text to point at (its nth occurrence)
//   span  — the note describes a larger structure (an expression, a whole
//           statement, a block) rather than one token: "text" marks its exact
//           text with a bracket underneath, "lines" marks the lines it
//           occupies with a brace to the right of the code.
//   show  — shorter text for the label of a long range ("{ … }"); defaults to
//           the found text with line breaks and indentation collapsed.
// When the text is exactly one catalogue part, its role, label and term are
// used unless the lesson overrides them.

import { isTrivia } from "../../analysis/tokenize.js";

// The nth occurrence of the text that starts and ends on token boundaries
// (so "a" never matches inside "add").
function locate(analysis, find, nth) {
  const starts = new Set(analysis.tokens.map((t) => t.start));
  const ends = new Set(analysis.tokens.map((t) => t.end));
  let seen = -1;
  let index = analysis.source.indexOf(find);
  while (index !== -1) {
    if (starts.has(index) && ends.has(index + find.length)) {
      seen += 1;
      if (seen === nth) return { start: index, end: index + find.length };
    }
    index = analysis.source.indexOf(find, index + 1);
  }
  return null;
}

export function resolveAnnotations(analysis, annotations) {
  const allParts = analysis.results.flatMap((r) => r.parts);
  return annotations.map((annotation, index) => {
    const range = locate(analysis, annotation.find, annotation.nth || 0);
    if (!range) throw new Error(`Lesson annotation not found in example: ${annotation.find}`);
    const tokens = analysis.tokens.filter((t) => !isTrivia(t) && t.start < range.end && t.end > range.start).map((t) => t.index);
    if (!tokens.length) throw new Error(`Lesson annotation has no tokens: ${annotation.find}`);
    const exact = allParts.find((p) => p.start === range.start && p.end === range.end && p.tokens.length === tokens.length);
    const role = annotation.role || (exact ? exact.role : tokens.length === 1 ? analysis.tokenRoles[tokens[0]] : "range");
    return {
      number: index + 1,
      start: range.start,
      end: range.end,
      text: annotation.find,
      display: annotation.show || annotation.find.replace(/\s+/g, " "),
      tokens,
      role,
      label: annotation.label || exact?.label || "Part",
      term: annotation.term || exact?.term || "",
      theory: annotation.theory || null,
      fromCatalogue: Boolean(exact),
      span: annotation.span || null,
    };
  });
}
