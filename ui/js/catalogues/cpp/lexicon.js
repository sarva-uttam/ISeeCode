import { sortOperatorsLongestFirst } from "../../analysis/tokenize.js";

// Reserved words of standard C++ (C++20). Library names such as std, cout
// and string are identifiers, not keywords.
const KEYWORDS = `alignas alignof and and_eq asm auto bitand bitor bool break case catch
char char8_t char16_t char32_t class compl concept const consteval constexpr constinit
const_cast continue co_await co_return co_yield decltype default delete do double
dynamic_cast else enum explicit export extern false float for friend goto if inline int
long mutable namespace new noexcept not not_eq nullptr operator or or_eq private
protected public register reinterpret_cast requires return short signed sizeof static
static_assert static_cast struct switch template this thread_local throw true try
typedef typeid typename union unsigned using virtual void volatile wchar_t while xor
xor_eq`.split(/\s+/);

export const cppLexicon = {
  id: "cpp",
  keywords: new Set(KEYWORDS),
  typeKeywords: new Set([
    "int", "double", "float", "char", "bool", "void", "long", "short",
    "unsigned", "signed", "auto", "wchar_t", "char8_t", "char16_t", "char32_t",
  ]),
  literalKeywords: new Set(["true", "false", "nullptr"]),
  lineComments: ["//"],
  blockComments: [["/*", "*/"]],
  preprocessor: true,
  strings: [
    { open: '"', close: '"', kind: "string", escapes: true },
    { open: "'", close: "'", kind: "char", escapes: true },
  ],
  operators: sortOperatorsLongestFirst([
    "<<=", ">>=", "<=>", "->*", "...",
    "::", "->", "++", "--", "<<", ">>", "<=", ">=", "==", "!=", "&&", "||",
    "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=",
    "+", "-", "*", "/", "%", "<", ">", "=", "!", "&", "|", "^", "~", "?", ".", ":",
  ]),
  punctuation: "(){}[];,",
};
