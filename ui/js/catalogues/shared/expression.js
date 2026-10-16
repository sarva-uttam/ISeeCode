// Labels the components of an expression. The walk is shared; the meaning of
// each operator, literal and name comes from the language's `describe`
// callbacks, so a Python `/` and a C++ `/` are explained by their own
// catalogue.

import { part } from "./match.js";

// describe = {
//   operator(token, info)  -> { label, term, explain? } | null
//   literal(token)         -> { label, term, explain? }
//   name(token, info)      -> { label, term, explain? }
//   keyword(token, info)   -> { label, term, role?, explain? } | null
// }
// info carries { isCall, isMemberName, isObject, prev, next, unary }.
export function expressionParts(tokens, describe, ctx, before = Infinity) {
  const parts = [];
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const prev = tokens[i - 1] || null;
    const next = tokens[i + 1] || null;
    const info = {
      prev,
      next,
      isCall: Boolean(next && next.text === "(" && next.type === "punctuation"),
      isMemberName: Boolean(prev && (prev.text === "." || prev.text === "?." || prev.text === "::")),
      isObject: Boolean(next && (next.text === "." || next.text === "?." || next.text === "::")),
      unary: !prev || (prev.type === "operator" && !["++", "--"].includes(prev.text)) ||
        (prev.type === "punctuation" && ["(", ",", "[", "{"].includes(prev.text)) ||
        (prev.type === "keyword" && ["return", "and", "or", "not", "in"].includes(prev.text)),
      ctx,
      before,
    };

    if (["number", "string", "char"].includes(token.type) ||
        (token.type === "keyword" && ctx.lexicon.literalKeywords.has(token.text))) {
      const d = describe.literal(token);
      parts.push(part(token, { role: "literal", ...d }));
      continue;
    }

    if (token.type === "identifier") {
      const d = describe.name(token, info);
      parts.push(part(token, { role: d.role || "identifier", ...d }));
      continue;
    }

    if (token.type === "operator") {
      const d = describe.operator(token, info);
      if (d) parts.push(part(token, { role: "operator", ...d }));
      continue;
    }

    if (token.type === "keyword") {
      const d = describe.keyword ? describe.keyword(token, info) : null;
      if (d) parts.push(part(token, { role: d.role || "keyword", ...d }));
      continue;
    }

    if (token.type === "punctuation" && token.text === "(") {
      const isCallParen = prev && prev.type === "identifier";
      const close = findClosing(tokens, i);
      const group = [token, close].filter(Boolean);
      parts.push(
        part(group, {
          role: "delimiter",
          label: isCallParen ? "Call parentheses" : "Grouping",
          term: isCallParen
            ? "Parentheses holding the arguments of a call"
            : "Parentheses grouping part of an expression so it is worked out first",
        })
      );
      continue;
    }

    if (token.type === "punctuation" && token.text === "[") {
      const close = findClosing(tokens, i);
      parts.push(
        part([token, close].filter(Boolean), {
          role: "delimiter",
          label: "Brackets",
          term: "Square brackets (an index or a list of values)",
        })
      );
      continue;
    }

    if (token.type === "punctuation" && token.text === ",") {
      parts.push(part(token, { role: "delimiter", label: "Separator", term: "Comma separating items in a list" }));
    }
  }
  return dedupe(parts.filter(Boolean));
}

function findClosing(tokens, openIndex) {
  const open = tokens[openIndex].text;
  const close = open === "(" ? ")" : open === "[" ? "]" : "}";
  let depth = 0;
  for (let j = openIndex; j < tokens.length; j += 1) {
    if (tokens[j].type !== "punctuation") continue;
    if (tokens[j].text === open) depth += 1;
    if (tokens[j].text === close) {
      depth -= 1;
      if (depth === 0) return tokens[j];
    }
  }
  return null;
}

// Closing parentheses are part of the opening part; drop standalone repeats.
function dedupe(parts) {
  const seen = new Set();
  return parts.filter((p) => {
    const key = p.tokens.join(",");
    for (const index of p.tokens) {
      if (seen.has(index)) return false;
    }
    p.tokens.forEach((index) => seen.add(index));
    return !seen.has(`k${key}`);
  });
}
