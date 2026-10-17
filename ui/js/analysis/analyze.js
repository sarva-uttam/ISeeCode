// Selected language + source → structured teaching result.
//
// Only the selected language's lexicon and catalogue are consulted. Other
// catalogues are never asked to explain the code; language detection lives
// in detect.js and can only suggest a switch.

import { tokenize, isTrivia } from "./tokenize.js";
import { buildBraceStructure, buildIndentStructure } from "./structure.js";
import { getLanguage } from "../catalogues/index.js";
import { say, code } from "../catalogues/shared/text.js";

export const STATES = ["empty", "recognized", "incomplete", "malformed", "unsupported"];

function defaultRole(token, lexicon) {
  switch (token.type) {
    case "keyword":
      if (lexicon.literalKeywords.has(token.text)) return "literal";
      if (lexicon.typeKeywords.has(token.text)) return "type";
      return "keyword";
    case "identifier":
      return "identifier";
    case "number":
    case "string":
    case "char":
    case "header":
      return "literal";
    case "operator":
      return "operator";
    case "punctuation":
      return "delimiter";
    case "comment":
      return "comment";
    case "preprocessor":
      return "keyword";
    default:
      return null;
  }
}

function createContext(language, source, tokens, items) {
  const declarations = [];
  const itemById = new Map(items.map((item) => [item.id, item]));
  const matches = new Map();

  return {
    languageId: language.id,
    lexicon: language.lexicon,
    source,
    tokens,
    items,
    item(id) {
      return itemById.get(id) || null;
    },
    sig(item) {
      return item.tokens.map((index) => tokens[index]);
    },
    text(item) {
      return source.slice(item.start, item.end);
    },
    declare(entry) {
      declarations.push(entry);
    },
    // The closest earlier declaration of a name (variables, parameters)
    // whose scope still contains the offset.
    lookup(name, beforeOffset) {
      let found = null;
      for (const decl of declarations) {
        if (decl.name !== name || decl.kind === "function") continue;
        if (decl.offset >= beforeOffset) continue;
        if (decl.scopeEnd !== undefined && decl.scopeEnd !== null && beforeOffset > decl.scopeEnd) continue;
        found = decl;
      }
      return found;
    },
    // End offset of the block that contains an item (null at top level).
    scopeEndOf(item) {
      let parent = item.parent !== null && item.parent !== undefined ? itemById.get(item.parent) : null;
      if (!parent) return null;
      if (parent.closeItem !== undefined && parent.closeItem !== null) return itemById.get(parent.closeItem)?.end ?? null;
      if (parent.bodyItems && parent.bodyItems.length) {
        let last = itemById.get(parent.bodyItems[parent.bodyItems.length - 1]);
        return last ? last.end : null;
      }
      return null;
    },
    // Functions may be called before or after their definition in the source.
    lookupFunction(name) {
      return declarations.find((decl) => decl.name === name && decl.kind === "function") || null;
    },
    // Every function declared with this name, once each (definitions are
    // recorded in both passes), so overloads can be recognised as ambiguous.
    lookupFunctions(name) {
      const seen = new Set();
      return declarations.filter((decl) => {
        if (decl.name !== name || decl.kind !== "function" || seen.has(decl.offset)) return false;
        seen.add(decl.offset);
        return true;
      });
    },
    matchOf(id) {
      return matches.get(id) || null;
    },
    _declarations: declarations,
    _matches: matches,
  };
}

function runCatalogue(language, item, ctx) {
  for (const entry of language.catalogue.entries) {
    if (entry.kinds && !entry.kinds.includes(item.kind)) continue;
    const match = entry.match(item, ctx);
    if (match) {
      return { entry, ...match };
    }
  }
  return null;
}

function unsupportedResult(language, item, ctx) {
  const text = ctx.text(item);
  const looksForeign = language.catalogue.foreignHint ? language.catalogue.foreignHint(item, ctx) : null;
  return {
    entry: null,
    state: "unsupported",
    parts: [],
    quick: looksForeign
      ? looksForeign
      : say`ISeeCode's ${language.label} lessons don't cover this form yet, so it can't explain it in detail. That doesn't mean the code is wrong.`,
    whole: say`This is outside the ${language.label} forms ISeeCode currently teaches: ${code(text.length > 60 ? `${text.slice(0, 57)}…` : text)}.`,
    details: [],
    guidance: [],
    // An unfinished construct that no entry recognises yet: shown as "still
    // being written" while it is the line being edited.
    pending: item.terminated || looksForeign ? null : say`This is still being written. ISeeCode will explain it once it recognises the ${language.label} statement.`,
  };
}

function problemResult(item, ctx) {
  const problem = item.problems[0];
  return {
    entry: null,
    state: "malformed",
    parts: [],
    quick: say`${problem.message}`,
    whole: say`${problem.message}`,
    details: [],
    guidance: [],
  };
}

// Items whose problems are structural (an unmatched closer, an unexpected
// indent) are reported directly; other problems are left to the entry so it
// can explain them in context.
const STRUCTURAL_PROBLEMS = new Set(["unexpectedCloser", "unexpectedIndent", "inconsistentDedent"]);

export function analyzeSource({ languageId, source }) {
  const language = getLanguage(languageId);
  const text = String(source ?? "").replace(/\r\n?/g, "\n");
  const { tokens, lineStarts } = tokenize(text, language.lexicon);
  const items =
    language.structure === "indent"
      ? buildIndentStructure(tokens)
      : buildBraceStructure(tokens, language.lexicon);

  // Pass 1 collects declarations so pass 2 can describe relationships
  // (a later call to a function defined further down, for example).
  const collect = createContext(language, text, tokens, items);
  for (const item of items) runCatalogue(language, item, collect);

  const ctx = createContext(language, text, tokens, items);
  for (const decl of collect._declarations.filter((d) => d.kind === "function")) ctx.declare(decl);

  const results = items.map((item) => {
    let result;
    const structural = item.problems.find((problem) => STRUCTURAL_PROBLEMS.has(problem.kind));
    if (structural) {
      result = problemResult({ ...item, problems: [structural] }, ctx);
      const matched = runCatalogue(language, item, ctx);
      if (matched) result.parts = matched.parts;
    } else {
      result = runCatalogue(language, item, ctx) || unsupportedResult(language, item, ctx);
    }
    for (const p of result.parts) {
      if (!p) continue;
      const contiguous = p.tokens.every(
        (index, k) => k === 0 || tokens.slice(p.tokens[k - 1] + 1, index).every(isTrivia)
      );
      p.text = contiguous ? text.slice(p.start, p.end) : p.tokens.map((index) => tokens[index].text).join(" ");
    }
    result.parts = result.parts.filter(Boolean).sort((a, b) => a.start - b.start);
    ctx._matches.set(item.id, result);
    return { item, ...result, entryId: result.entry ? result.entry.id : null };
  });

  // Every significant token gets a role; catalogue parts refine it.
  const tokenRoles = tokens.map((token) => (isTrivia(token) ? null : defaultRole(token, language.lexicon)));
  const tokenParts = new Array(tokens.length).fill(null);
  results.forEach((result, resultIndex) => {
    result.parts.forEach((p, partIndex) => {
      for (const index of p.tokens) {
        tokenRoles[index] = p.role;
        tokenParts[index] = { result: resultIndex, part: partIndex };
      }
    });
  });

  return {
    languageId: language.id,
    languageLabel: language.label,
    catalogueVersion: language.catalogue.version,
    source: text,
    tokens,
    tokenRoles,
    tokenParts,
    lineStarts,
    items,
    results,
    isEmpty: text.trim() === "",
  };
}

// The result index for a caret offset: the construct containing the caret,
// else the last construct that ends on the caret's line before the caret,
// else -1 (blank line or empty source).
export function findFocus(analysis, caret) {
  const offset = Math.max(0, Math.min(caret ?? 0, analysis.source.length));
  const { results } = analysis;
  let best = -1;
  for (let i = 0; i < results.length; i += 1) {
    const { start, end } = results[i].item;
    if (offset >= start && offset <= end) {
      // Prefer the innermost/latest construct when ranges touch.
      best = i;
    }
  }
  if (best !== -1) return best;

  const line = lineOfOffset(analysis, offset);
  for (let i = results.length - 1; i >= 0; i -= 1) {
    const { item } = results[i];
    if (item.startLine <= line && item.endLine >= line && item.start <= offset) return i;
  }
  return -1;
}

export function lineOfOffset(analysis, offset) {
  const starts = analysis.lineStarts;
  let line = 1;
  for (let i = 0; i < starts.length; i += 1) {
    if (starts[i] <= offset) line = i + 1;
    else break;
  }
  return line;
}

// Is this result the one being written right now? Incomplete constructs are
// gentle guidance while being written and a "check this" note elsewhere.
export function effectiveState(analysis, resultIndex, focusIndex) {
  const result = analysis.results[resultIndex];
  if (!result) return "empty";
  const isEditing = resultIndex === focusIndex || resultIndex === analysis.results.length - 1;
  if (result.state === "unsupported" && result.pending) return isEditing ? "incomplete" : "unsupported";
  if (result.state !== "incomplete") return result.state;
  return isEditing ? "incomplete" : "malformed";
}
