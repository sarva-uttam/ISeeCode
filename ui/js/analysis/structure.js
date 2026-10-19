// Groups tokens into "items": statements, block headers, block closers,
// comments and directives. An item is a logical construct, not a visual line:
// one line can hold several items and one item can span several lines.
//
// Item shape:
//   { id, kind, tokens: [tokenIndex], comments: [tokenIndex], start, end,
//     startLine, endLine, depth, parent, terminated, problems: [] }
// kind: "statement" | "header" | "close" | "comment" | "directive"
// Headers also carry { openToken, closeItem, bodyItems }.
// Closers carry { opens } (the header id) or a problem when unmatched.

import { isTrivia } from "./tokenize.js";

const OPENERS = { "(": ")", "[": "]", "{": "}" };
const CLOSERS = { ")": "(", "]": "[", "}": "{" };

function createItem(id, kind, depth, parent) {
  return {
    id,
    kind,
    tokens: [],
    comments: [],
    start: 0,
    end: 0,
    startLine: 0,
    endLine: 0,
    depth,
    parent,
    terminated: false,
    problems: [],
  };
}

function finalizeRange(item, tokens) {
  const all = [...item.tokens, ...item.comments].sort((a, b) => a - b);
  if (!all.length) return item;
  const first = tokens[all[0]];
  const last = tokens[all[all.length - 1]];
  item.start = first.start;
  item.end = last.end;
  item.startLine = first.line;
  item.endLine = last.line + (last.text.match(/\n/g)?.length ?? 0);
  return item;
}

function tokenProblem(token) {
  if (!token.unterminated) return null;
  if (token.type === "comment") {
    return { kind: "unterminatedComment", token: token.index, message: "This comment is not closed with */." };
  }
  if (token.type === "header") {
    return { kind: "unterminatedHeader", token: token.index, message: "This header name is missing its closing >." };
  }
  return { kind: "unterminatedString", token: token.index, message: "This text value is missing its closing quote." };
}

// --- Brace languages: C++, JavaScript, C# ---------------------------------

const BLOCK_DECLARATION_WORDS = new Set([
  "class", "struct", "namespace", "enum", "union", "interface", "record",
  "get", "set", "init", "add", "remove",
]);

const STATEMENT_START_WORDS = new Set([
  "if", "else", "for", "foreach", "while", "do", "return", "break", "continue",
  "switch", "case", "default", "try", "catch", "finally", "throw",
  "let", "const", "var", "function", "class", "struct", "using", "namespace",
  "public", "private", "protected", "static", "import", "export",
]);

function isExpressionBrace(prev, current, tokens, languageId) {
  if (!prev) return false;
  if (prev.type === "operator" && ["=", "=>"].includes(prev.text)) return prev.text === "=";
  if (prev.type === "operator" && ["?", ":", "+=", "||", "&&", "??"].includes(prev.text)) return true;
  if (prev.type === "punctuation" && ["(", ",", "[", "{"].includes(prev.text)) return true;
  if (prev.type === "keyword" && ["return", "new", "yield"].includes(prev.text)) return true;
  // JavaScript destructuring: const { a, b } = obj; is a pattern, not a block.
  if (languageId === "javascript" && prev.type === "keyword" && ["let", "const", "var"].includes(prev.text)) return true;
  if (prev.type === "identifier" || (prev.type === "punctuation" && prev.text === "]")) {
    const words = current.map((index) => tokens[index].text);
    if (words.some((word) => BLOCK_DECLARATION_WORDS.has(word))) return false;
    if (words.includes("new") || words.includes("=") || words.includes("return")) return true;
    // C++ brace initialization: int x{5}; or std::string s{"hi"};
    if (languageId === "cpp" && !words.includes("(")) return current.length >= 2;
  }
  return false;
}

function lineLooksFinished(lastToken) {
  if (!lastToken) return false;
  if (lastToken.type === "operator") return ["++", "--"].includes(lastToken.text);
  if (lastToken.type === "punctuation") return [")", "]"].includes(lastToken.text);
  return ["identifier", "number", "string", "char", "keyword"].includes(lastToken.type);
}

function nextStartsStatement(nextToken) {
  if (!nextToken) return false;
  if (nextToken.type === "identifier") return true;
  if (nextToken.type === "keyword") return true;
  if (nextToken.type === "preprocessor") return true;
  if (nextToken.type === "operator") return ["++", "--"].includes(nextToken.text);
  return false;
}

export function buildBraceStructure(tokens, lexicon) {
  const items = [];
  const blockStack = []; // header items waiting for their closing brace
  let groupStack = []; // ( [ and expression { inside the current statement
  let current = null;

  const significant = tokens.filter((token) => !isTrivia(token));
  const nextSignificant = new Map();
  for (let i = 0; i < significant.length; i += 1) {
    nextSignificant.set(significant[i].index, significant[i + 1] || null);
  }

  function depth() {
    return blockStack.length;
  }

  function parentId() {
    return blockStack.length ? blockStack[blockStack.length - 1].id : null;
  }

  function begin(kind = "statement") {
    current = createItem(items.length, kind, depth(), parentId());
    items.push(current);
    return current;
  }

  function finish({ terminated = false, implicitEnd = false } = {}) {
    if (!current) return;
    current.terminated = terminated;
    if (implicitEnd) current.implicitEnd = true;
    for (const open of groupStack) {
      current.problems.push({
        kind: "unclosed",
        token: open,
        message: `This ${tokens[open].text} has no matching ${OPENERS[tokens[open].text]}.`,
      });
    }
    groupStack = [];
    finalizeRange(current, tokens);
    current = null;
  }

  function lastSignificantIn(item) {
    return item.tokens.length ? tokens[item.tokens[item.tokens.length - 1]] : null;
  }

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];

    if (token.type === "newline") {
      // A finished-looking line followed by the start of a new statement
      // ends the statement even without ';'. Catalogues decide whether the
      // missing ';' is an error (C++, C#) or automatic insertion (JavaScript).
      if (current && current.kind === "statement" && groupStack.length === 0) {
        const last = lastSignificantIn(current);
        const next = nextSignificant.get(last?.index) ?? null;
        if (last && lineLooksFinished(last) && nextStartsStatement(next) && next.line > last.line) {
          finish({ implicitEnd: true });
        }
      }
      continue;
    }
    if (token.type === "whitespace") continue;

    const problem = tokenProblem(token);

    if (token.type === "comment") {
      if (current) {
        current.comments.push(i);
      } else {
        const item = createItem(items.length, "comment", depth(), parentId());
        item.tokens.push(i);
        item.terminated = true;
        if (problem) item.problems.push(problem);
        items.push(finalizeRange(item, tokens));
      }
      continue;
    }

    if (token.type === "preprocessor") {
      finish();
      const item = begin("directive");
      item.tokens.push(i);
      let j = i + 1;
      while (j < tokens.length && tokens[j].type !== "newline") {
        if (tokens[j].type === "comment") item.comments.push(j);
        else if (!isTrivia(tokens[j])) item.tokens.push(j);
        const nested = tokenProblem(tokens[j]);
        if (nested) item.problems.push(nested);
        j += 1;
      }
      item.terminated = true;
      finish({ terminated: true });
      i = j - 1;
      continue;
    }

    const text = token.text;
    const isPunct = token.type === "punctuation";

    if (isPunct && text === "{") {
      const prev = current ? lastSignificantIn(current) : null;
      if (current && (groupStack.length > 0 || isExpressionBrace(prev, current.tokens, tokens, lexicon.id))) {
        current.tokens.push(i);
        groupStack.push(i);
        continue;
      }
      const header = current && current.kind === "statement" ? current : begin("statement");
      header.kind = "header";
      header.tokens.push(i);
      header.openToken = i;
      header.bodyItems = [];
      header.terminated = true;
      finish({ terminated: true });
      header.closeItem = null;
      blockStack.push(header);
      continue;
    }

    if (isPunct && text === "}") {
      if (current && groupStack.length && tokens[groupStack[groupStack.length - 1]].text === "{") {
        groupStack.pop();
        current.tokens.push(i);
        continue;
      }
      finish();
      const header = blockStack.pop() || null;
      const closer = createItem(items.length, "close", depth(), parentId());
      closer.tokens.push(i);
      closer.terminated = true;
      closer.opens = header ? header.id : null;
      if (header) {
        header.closeItem = closer.id;
      } else {
        closer.problems.push({
          kind: "unexpectedCloser",
          token: i,
          message: "This } has no matching { before it.",
        });
      }
      items.push(finalizeRange(closer, tokens));
      continue;
    }

    // "};" ends a statement whose value contained a block (an arrow function
    // or class body). The ; belongs to the closer, not to a new statement.
    if (!current && isPunct && text === ";") {
      const last = items[items.length - 1];
      if (last && last.kind === "close" && tokens[last.tokens[last.tokens.length - 1]].line === token.line) {
        last.tokens.push(i);
        last.endsStatement = true;
        finalizeRange(last, tokens);
        continue;
      }
    }

    if (!current) begin("statement");
    current.tokens.push(i);
    if (problem) current.problems.push(problem);

    if (isPunct && (text === "(" || text === "[")) {
      groupStack.push(i);
      continue;
    }

    if (isPunct && (text === ")" || text === "]")) {
      const top = groupStack[groupStack.length - 1];
      if (top !== undefined && tokens[top].text === CLOSERS[text]) {
        groupStack.pop();
      } else {
        current.problems.push({
          kind: "unexpectedCloser",
          token: i,
          message: `This ${text} has no matching ${CLOSERS[text]} before it.`,
        });
      }
      continue;
    }

    if (isPunct && text === ";" && !groupStack.some((index) => tokens[index].text === "(")) {
      if (groupStack.length === 0) {
        finish({ terminated: true });
      }
    }
  }

  finish();

  for (const header of blockStack) {
    header.problems.push({
      kind: "unclosedBlock",
      token: header.openToken,
      message: "This { has no matching } yet.",
    });
  }

  linkBodies(items);
  return items;
}

// --- Python ------------------------------------------------------------------

function indentWidth(text) {
  let width = 0;
  for (const ch of text) {
    if (ch === " ") width += 1;
    else if (ch === "\t") width += 8 - (width % 8);
    else break;
  }
  return width;
}

export function buildIndentStructure(tokens) {
  const items = [];
  const indentStack = [{ width: 0, header: null }];
  let pendingHeader = null;
  let lineTokens = [];
  let lineComments = [];
  let bracketStack = [];
  let lineIndent = null;
  let continued = false;

  function closeLevelsTo(width, item) {
    while (indentStack.length > 1 && width < indentStack[indentStack.length - 1].width) {
      indentStack.pop();
    }
    if (width !== indentStack[indentStack.length - 1].width) {
      item.problems.push({
        kind: "inconsistentDedent",
        token: item.tokens[0],
        message: "This line's indentation does not match any outer block, so Python reports an error (IndentationError).",
      });
    }
  }

  function emitLogicalLine() {
    if (!lineTokens.length) {
      if (lineComments.length) {
        for (const index of lineComments) {
          const item = createItem(items.length, "comment", indentStack.length - 1, indentStack[indentStack.length - 1].header?.id ?? null);
          item.tokens.push(index);
          item.terminated = true;
          items.push(finalizeRange(item, tokens));
        }
      }
      lineComments = [];
      return;
    }

    // Split simple statements separated by ';' on one logical line.
    const groups = [[]];
    let depth = 0;
    for (const index of lineTokens) {
      const text = tokens[index].text;
      if ("([{".includes(text) && tokens[index].type === "punctuation") depth += 1;
      if (")]}".includes(text) && tokens[index].type === "punctuation") depth -= 1;
      if (text === ";" && depth === 0 && tokens[index].type === "punctuation") {
        groups[groups.length - 1].push(index);
        groups.push([]);
        continue;
      }
      groups[groups.length - 1].push(index);
    }

    const width = lineIndent ?? 0;
    const top = indentStack[indentStack.length - 1];
    const first = createItem(items.length, "statement", 0, null);

    if (pendingHeader) {
      if (width > indentWidth(" ".repeat(pendingHeader.indent))) {
        indentStack.push({ width, header: pendingHeader });
      } else {
        pendingHeader.problems.push({
          kind: "missingBody",
          token: pendingHeader.tokens[pendingHeader.tokens.length - 1],
          message: "A line ending with : needs an indented block after it.",
        });
        closeLevelsTo(width, first);
      }
      pendingHeader = null;
    } else if (width > top.width) {
      first.problems.push({
        kind: "unexpectedIndent",
        token: lineTokens[0],
        message: "This line is indented, but the line before it does not start a block. Only a line ending with : (such as an if or def line) starts an indented block.",
      });
    } else if (width < top.width) {
      closeLevelsTo(width, first);
    }

    const level = indentStack[indentStack.length - 1];
    groups.filter((group) => group.length).forEach((group, groupIndex) => {
      const item = groupIndex === 0 ? first : createItem(items.length, "statement", 0, null);
      item.id = items.length;
      item.depth = indentStack.length - 1;
      item.parent = level.header ? level.header.id : null;
      item.indent = width;
      item.tokens = group;
      const last = tokens[group[group.length - 1]];
      if (last.text === ";") item.terminated = true;
      for (const index of group) {
        const problem = tokenProblem(tokens[index]);
        if (problem) item.problems.push(problem);
      }
      if (last.type === "punctuation" && last.text === ":") {
        item.kind = "header";
        item.terminated = true;
        item.bodyItems = [];
        pendingHeader = item;
      } else {
        item.terminated = true;
      }
      items.push(item);
    });

    const lastItem = items[items.length - 1];
    lastItem.comments.push(...lineComments);
    for (const open of bracketStack) {
      lastItem.problems.push({
        kind: "unclosed",
        token: open,
        message: `This ${tokens[open].text} has no matching ${OPENERS[tokens[open].text]}.`,
      });
      lastItem.terminated = false;
    }
    for (let k = items.length - groups.filter((g) => g.length).length; k < items.length; k += 1) {
      finalizeRange(items[k], tokens);
    }

    lineTokens = [];
    lineComments = [];
    bracketStack = [];
  }

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];

    if (token.type === "newline") {
      if (bracketStack.length || continued) {
        continued = false;
        continue;
      }
      emitLogicalLine();
      lineIndent = null;
      continue;
    }

    if (token.type === "whitespace") {
      continue;
    }

    if (token.type === "comment") {
      lineComments.push(i);
      continue;
    }

    if (token.type === "unknown" && token.text === "\\") {
      continued = true;
      continue;
    }
    continued = false;

    if (lineIndent === null && !lineTokens.length) {
      const prev = tokens[i - 1];
      lineIndent = prev && prev.type === "whitespace" && (i < 2 || tokens[i - 2].type === "newline")
        ? indentWidth(prev.text)
        : 0;
    }

    lineTokens.push(i);
    if (token.type === "punctuation" && "([{".includes(token.text)) bracketStack.push(i);
    if (token.type === "punctuation" && ")]}".includes(token.text)) {
      const top = bracketStack[bracketStack.length - 1];
      if (top !== undefined && tokens[top].text === CLOSERS[token.text]) bracketStack.pop();
    }
  }

  emitLogicalLine();

  if (pendingHeader) {
    pendingHeader.problems.push({
      kind: "missingBody",
      token: pendingHeader.tokens[pendingHeader.tokens.length - 1],
      message: "A line ending with : needs an indented block after it.",
    });
  }

  for (const item of items) {
    if (item.kind === "header" && item.indent === undefined) item.indent = 0;
  }

  linkBodies(items);
  return items;
}

function linkBodies(items) {
  const byId = new Map(items.map((item) => [item.id, item]));
  for (const item of items) {
    if (item.parent === null || item.parent === undefined) continue;
    const parent = byId.get(item.parent);
    if (parent && parent.bodyItems) parent.bodyItems.push(item.id);
  }
}
