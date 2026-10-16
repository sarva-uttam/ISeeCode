// Shared lexical scanner. Each language supplies a lexicon describing its own
// comments, strings, operators and keywords; this module never decides what a
// token means in a particular language beyond its lexical category.
//
// Token categories: keyword, identifier, number, string, char, comment,
// operator, punctuation, preprocessor, header, whitespace, newline, unknown.

const IDENT_START = /[A-Za-z_]/;
const IDENT_PART = /[A-Za-z0-9_]/;
const DIGIT = /[0-9]/;

function startsWithAt(source, index, text) {
  return source.startsWith(text, index);
}

function scanNumber(source, index) {
  let i = index;
  if (source[i] === "0" && /[xXbB]/.test(source[i + 1] || "")) {
    i += 2;
    while (i < source.length && /[0-9A-Fa-f_']/.test(source[i])) i += 1;
  } else {
    while (i < source.length && /[0-9_']/.test(source[i])) i += 1;
    if (source[i] === "." && DIGIT.test(source[i + 1] || "")) {
      i += 1;
      while (i < source.length && /[0-9_]/.test(source[i])) i += 1;
    }
    if (/[eE]/.test(source[i] || "") && /[0-9+-]/.test(source[i + 1] || "")) {
      i += 2;
      while (i < source.length && DIGIT.test(source[i])) i += 1;
    }
  }
  // Suffixes such as 10L, 2.5f, 3.0m, 10n.
  while (i < source.length && /[A-Za-z]/.test(source[i])) i += 1;
  return i;
}

// Returns { end, unterminated } for a quoted literal starting at index.
function scanQuoted(source, index, rule) {
  let i = index + rule.open.length;
  while (i < source.length) {
    if (rule.doubledQuoteEscape && startsWithAt(source, i, rule.close + rule.close)) {
      i += rule.close.length * 2;
      continue;
    }
    if (startsWithAt(source, i, rule.close)) {
      return { end: i + rule.close.length, unterminated: false };
    }
    const ch = source[i];
    if (ch === "\n" && !rule.multiline) {
      return { end: i, unterminated: true };
    }
    if (ch === "\\" && rule.escapes) {
      i += 2;
      continue;
    }
    i += 1;
  }
  return { end: source.length, unterminated: true };
}

function findStringRule(lexicon, source, index) {
  for (const rule of lexicon.strings) {
    const prefix = rule.prefix || "";
    if (prefix instanceof RegExp) {
      const match = prefix.exec(source.slice(index, index + 4));
      const prefixText = match && match.index === 0 ? match[0] : null;
      if (prefixText === null) continue;
      if (!startsWithAt(source, index + prefixText.length, rule.open)) continue;
      // A prefix must not be the tail of a longer identifier (e.g. "elif").
      if (prefixText && index > 0 && IDENT_PART.test(source[index - 1])) continue;
      return { rule, prefixLength: prefixText.length };
    }
    if (startsWithAt(source, index, prefix + rule.open)) {
      if (prefix && index > 0 && IDENT_PART.test(source[index - 1])) continue;
      return { rule, prefixLength: prefix.length };
    }
  }
  return null;
}

function lineColAt(lineStarts, offset) {
  let low = 0;
  let high = lineStarts.length - 1;
  while (low < high) {
    const mid = (low + high + 1) >> 1;
    if (lineStarts[mid] <= offset) low = mid;
    else high = mid - 1;
  }
  return { line: low + 1, col: offset - lineStarts[low] + 1 };
}

export function computeLineStarts(source) {
  const starts = [0];
  for (let i = 0; i < source.length; i += 1) {
    if (source[i] === "\n") starts.push(i + 1);
  }
  return starts;
}

export function tokenize(source, lexicon) {
  const text = String(source ?? "");
  const tokens = [];
  const lineStarts = computeLineStarts(text);
  const operators = lexicon.operators; // longest first
  let i = 0;
  let atLineStart = true;

  function push(type, start, end, extra = {}) {
    const { line, col } = lineColAt(lineStarts, start);
    tokens.push({
      index: tokens.length,
      type,
      text: text.slice(start, end),
      start,
      end,
      line,
      col,
      ...extra,
    });
  }

  while (i < text.length) {
    const ch = text[i];
    const start = i;

    if (ch === "\n") {
      push("newline", i, i + 1);
      i += 1;
      atLineStart = true;
      continue;
    }

    if (ch === " " || ch === "\t" || ch === "\r" || ch === " ") {
      while (i < text.length && /[ \t\r ]/.test(text[i])) i += 1;
      push("whitespace", start, i);
      continue;
    }

    const lineComment = lexicon.lineComments.find((open) => startsWithAt(text, i, open));
    if (lineComment) {
      while (i < text.length && text[i] !== "\n") i += 1;
      push("comment", start, i, { commentStyle: "line" });
      atLineStart = false;
      continue;
    }

    const blockComment = lexicon.blockComments.find(([open]) => startsWithAt(text, i, open));
    if (blockComment) {
      const [open, close] = blockComment;
      const closeAt = text.indexOf(close, i + open.length);
      const end = closeAt === -1 ? text.length : closeAt + close.length;
      push("comment", start, end, {
        commentStyle: "block",
        unterminated: closeAt === -1,
      });
      i = end;
      atLineStart = false;
      continue;
    }

    if (lexicon.preprocessor && atLineStart && ch === "#") {
      let j = i + 1;
      while (j < text.length && /[ \t]/.test(text[j])) j += 1;
      while (j < text.length && IDENT_PART.test(text[j])) j += 1;
      push("preprocessor", start, j);
      i = j;
      atLineStart = false;
      const directive = text.slice(start, j).replace(/\s+/g, "");
      if (directive === "#include") {
        while (i < text.length && /[ \t]/.test(text[i])) {
          const wsStart = i;
          while (i < text.length && /[ \t]/.test(text[i])) i += 1;
          push("whitespace", wsStart, i);
        }
        if (text[i] === "<") {
          const close = text.indexOf(">", i);
          const newline = text.indexOf("\n", i);
          const unterminated = close === -1 || (newline !== -1 && newline < close);
          const end = unterminated ? (newline === -1 ? text.length : newline) : close + 1;
          push("header", i, end, { unterminated });
          i = end;
        }
      }
      continue;
    }

    const stringMatch = findStringRule(lexicon, text, i);
    if (stringMatch) {
      const { rule, prefixLength } = stringMatch;
      const { end, unterminated } = scanQuoted(text, i + prefixLength, rule);
      push(rule.kind, start, end, { unterminated, quote: rule.open });
      i = end;
      atLineStart = false;
      continue;
    }

    if (DIGIT.test(ch) || (ch === "." && DIGIT.test(text[i + 1] || ""))) {
      i = scanNumber(text, i);
      push("number", start, i);
      atLineStart = false;
      continue;
    }

    if (IDENT_START.test(ch) || (lexicon.identifierExtraStart || "").includes(ch)) {
      i += 1;
      while (
        i < text.length &&
        (IDENT_PART.test(text[i]) || (lexicon.identifierExtraPart || "").includes(text[i]))
      ) {
        i += 1;
      }
      const word = text.slice(start, i);
      const type = lexicon.keywords.has(word) ? "keyword" : "identifier";
      push(type, start, i);
      atLineStart = false;
      continue;
    }

    const op = operators.find((candidate) => startsWithAt(text, i, candidate));
    if (op) {
      push("operator", i, i + op.length);
      i += op.length;
      atLineStart = false;
      continue;
    }

    if (lexicon.punctuation.includes(ch)) {
      push("punctuation", i, i + 1);
      i += 1;
      atLineStart = false;
      continue;
    }

    push("unknown", i, i + 1);
    i += 1;
    atLineStart = false;
  }

  return { tokens, lineStarts };
}

export function isTrivia(token) {
  return token.type === "whitespace" || token.type === "newline";
}

export function sortOperatorsLongestFirst(list) {
  return [...new Set(list)].sort((a, b) => b.length - a.length);
}
