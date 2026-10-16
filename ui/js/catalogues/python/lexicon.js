import { sortOperatorsLongestFirst } from "../../analysis/tokenize.js";

// Python 3 hard keywords. print, input, range, int and str are built-in
// function/type names: identifiers, not keywords.
const KEYWORDS = `False None True and as assert async await break class continue def del
elif else except finally for from global if import in is lambda nonlocal not or pass
raise return try while with yield`.split(/\s+/);

const PREFIX = /^(?:[rR][bBfF]?|[bBfF][rR]?|[uU])?/;

export const pythonLexicon = {
  id: "python",
  keywords: new Set(KEYWORDS),
  typeKeywords: new Set(),
  literalKeywords: new Set(["True", "False", "None"]),
  lineComments: ["#"],
  blockComments: [],
  preprocessor: false,
  strings: [
    { prefix: PREFIX, open: '"""', close: '"""', kind: "string", escapes: true, multiline: true },
    { prefix: PREFIX, open: "'''", close: "'''", kind: "string", escapes: true, multiline: true },
    { prefix: PREFIX, open: '"', close: '"', kind: "string", escapes: true },
    { prefix: PREFIX, open: "'", close: "'", kind: "string", escapes: true },
  ],
  operators: sortOperatorsLongestFirst([
    "**=", "//=", ">>=", "<<=",
    "**", "//", "->", ":=", "==", "!=", "<=", ">=", "+=", "-=", "*=", "/=", "%=",
    "&=", "|=", "^=", "<<", ">>",
    "+", "-", "*", "/", "%", "<", ">", "=", "&", "|", "^", "~", ".", "@",
  ]),
  punctuation: "(){}[];,:",
};
