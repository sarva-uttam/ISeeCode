import { sortOperatorsLongestFirst } from "../../analysis/tokenize.js";

// ECMAScript reserved words plus let/static/yield/await used as keywords in
// modern code. undefined is a global property (an identifier), and "of" is
// contextual inside for...of.
const KEYWORDS = `await break case catch class const continue debugger default delete do else
export extends false finally for function if import in instanceof let new null return
static super switch this throw true try typeof var void while with yield`.split(/\s+/);

export const javascriptLexicon = {
  id: "javascript",
  keywords: new Set(KEYWORDS),
  typeKeywords: new Set(),
  literalKeywords: new Set(["true", "false", "null"]),
  lineComments: ["//"],
  blockComments: [["/*", "*/"]],
  preprocessor: false,
  identifierExtraStart: "$",
  identifierExtraPart: "$",
  strings: [
    { open: "`", close: "`", kind: "string", escapes: true, multiline: true },
    { open: '"', close: '"', kind: "string", escapes: true },
    { open: "'", close: "'", kind: "string", escapes: true },
  ],
  operators: sortOperatorsLongestFirst([
    ">>>=", "===", "!==", "**=", "...", "<<=", ">>=", ">>>", "&&=", "||=", "??=",
    "=>", "==", "!=", "<=", ">=", "&&", "||", "??", "?.", "++", "--",
    "+=", "-=", "*=", "/=", "%=", "**", "<<", ">>", "&=", "|=", "^=",
    "+", "-", "*", "/", "%", "<", ">", "=", "!", "&", "|", "^", "~", "?", ".", ":",
  ]),
  punctuation: "(){}[];,",
};
