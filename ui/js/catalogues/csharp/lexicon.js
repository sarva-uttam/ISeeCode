import { sortOperatorsLongestFirst } from "../../analysis/tokenize.js";

// C# reserved keywords. In C#, int, string and bool are keywords (aliases of
// System types). "var" is contextual but is treated as a keyword here because
// beginners meet it only in declarations.
const KEYWORDS = `abstract as base bool break byte case catch char checked class const continue
decimal default delegate do double else enum event explicit extern false finally fixed
float for foreach goto if implicit in int interface internal is lock long namespace new
null object operator out override params private protected public readonly ref return
sbyte sealed short sizeof stackalloc static string struct switch this throw true try
typeof uint ulong unchecked unsafe ushort using virtual void volatile while var`.split(/\s+/);

export const csharpLexicon = {
  id: "csharp",
  keywords: new Set(KEYWORDS),
  typeKeywords: new Set([
    "int", "double", "float", "decimal", "bool", "char", "string", "long", "short",
    "byte", "sbyte", "uint", "ulong", "ushort", "object", "void", "var",
  ]),
  literalKeywords: new Set(["true", "false", "null"]),
  lineComments: ["//"],
  blockComments: [["/*", "*/"]],
  preprocessor: false,
  identifierExtraStart: "@",
  strings: [
    { prefix: /^(?:\$@|@\$|@)/, open: '"', close: '"', kind: "string", escapes: false, multiline: true, doubledQuoteEscape: true },
    { prefix: /^\$/, open: '"', close: '"', kind: "string", escapes: true },
    { open: '"', close: '"', kind: "string", escapes: true },
    { open: "'", close: "'", kind: "char", escapes: true },
  ],
  operators: sortOperatorsLongestFirst([
    "??=", "<<=", ">>=", "=>", "??", "?.", "::", "==", "!=", "<=", ">=", "&&", "||",
    "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<", ">>",
    "+", "-", "*", "/", "%", "<", ">", "=", "!", "&", "|", "^", "~", "?", ".", ":",
  ]),
  punctuation: "(){}[];,",
};
