// Code editor: a native textarea (caret, selection, undo, IME, screen
// readers) layered over a highlight overlay that shows component roles.
// The textarea's text is transparent; the overlay mirrors it exactly.
//
// This module is the only keyboard handler for the editor.

import { tokenize, isTrivia } from "../analysis/tokenize.js";
import { getLanguage } from "../catalogues/index.js";
import { clear, h } from "./render.js";

const INDENT = "    ";
const LINE_HEIGHT = 1.6;

function lineStartOf(text, index) {
  return text.lastIndexOf("\n", index - 1) + 1;
}

function lineEndOf(text, index) {
  const end = text.indexOf("\n", index);
  return end === -1 ? text.length : end;
}

// Insert text at the selection so the browser's undo history keeps it.
function insertText(textarea, text) {
  textarea.focus();
  let ok = false;
  try {
    ok = document.execCommand && document.execCommand("insertText", false, text);
  } catch {
    ok = false;
  }
  if (!ok) {
    const { selectionStart, selectionEnd } = textarea;
    textarea.setRangeText(text, selectionStart, selectionEnd, "end");
    textarea.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: text }));
  }
}

function replaceRange(textarea, start, end, text, caretStart, caretEnd = caretStart) {
  textarea.focus();
  textarea.setSelectionRange(start, end);
  insertText(textarea, text);
  textarea.setSelectionRange(caretStart, caretEnd);
}

export function createEditorView({ root, store, onExplain, onCaret }) {
  const textarea = root.querySelector("#codeInput");
  const overlay = root.querySelector("#codeOverlay");
  const overlayCode = overlay.querySelector("code");
  const gutter = root.querySelector("#codeGutter");
  const band = root.querySelector("#focusBand");
  const hint = root.querySelector("#editorKeyHint");

  let escapeArmed = false;
  let lastInputType = "";
  let currentAnalysis = null;
  let focusRange = null;
  let linked = new Set();

  function languageId() {
    return store.getState().languageId;
  }

  function lineHeightPx() {
    const size = parseFloat(getComputedStyle(textarea).fontSize) || 16;
    return size * LINE_HEIGHT;
  }

  // --- Overlay painting ---------------------------------------------------

  function paintTokens(source, tokens, roles, caretToken) {
    clear(overlayCode);
    const fragment = document.createDocumentFragment();
    let cursor = 0;
    for (const token of tokens) {
      if (token.start > cursor) fragment.append(document.createTextNode(source.slice(cursor, token.start)));
      const role = roles ? roles[token.index] : null;
      if (role) {
        const classes = [`tok`, `role-${role}`];
        if (token.index === caretToken) classes.push("is-caret-token");
        if (linked.has(token.index)) classes.push("is-linked");
        fragment.append(h("span", { class: classes.join(" "), dataset: { token: String(token.index) }, text: token.text }));
      } else {
        fragment.append(document.createTextNode(token.text));
      }
      cursor = token.end;
    }
    if (cursor < source.length) fragment.append(document.createTextNode(source.slice(cursor)));
    // A trailing newline needs a character after it to occupy a line.
    fragment.append(document.createTextNode(" "));
    overlayCode.append(fragment);
  }

  // Immediate paint while typing, from tokens alone, so text never lags.
  function paintQuick(source) {
    const lexicon = getLanguage(languageId()).lexicon;
    const { tokens } = tokenize(source, lexicon);
    const roles = tokens.map((t) => {
      if (isTrivia(t)) return null;
      if (t.type === "keyword") return lexicon.literalKeywords.has(t.text) ? "literal" : lexicon.typeKeywords.has(t.text) ? "type" : "keyword";
      return { identifier: "identifier", number: "literal", string: "literal", char: "literal", header: "literal", operator: "operator", punctuation: "delimiter", comment: "comment", preprocessor: "keyword" }[t.type] || null;
    });
    paintTokens(source, tokens, roles, -1);
    paintGutter(source);
  }

  function paintGutter(source, focus = null, problemLines = new Set()) {
    const lines = source.split("\n").length;
    clear(gutter);
    const fragment = document.createDocumentFragment();
    for (let n = 1; n <= lines; n += 1) {
      const inFocus = focus && n >= focus.startLine && n <= focus.endLine;
      const problem = problemLines.has(n);
      fragment.append(
        h("div", { class: `gutter-line${inFocus ? " is-focus" : ""}${problem ? " has-problem" : ""}`, text: problem ? `! ${n}` : String(n) })
      );
    }
    gutter.append(fragment);
  }

  function positionBand() {
    if (!focusRange) {
      band.hidden = true;
      return;
    }
    const lh = lineHeightPx();
    const padTop = parseFloat(getComputedStyle(textarea).paddingTop) || 0;
    band.hidden = false;
    band.style.top = `${padTop + (focusRange.startLine - 1) * lh - textarea.scrollTop}px`;
    band.style.height = `${(focusRange.endLine - focusRange.startLine + 1) * lh}px`;
  }

  function syncScroll() {
    overlay.scrollTop = textarea.scrollTop;
    overlay.scrollLeft = textarea.scrollLeft;
    gutter.style.transform = `translateY(${-textarea.scrollTop}px)`;
    positionBand();
  }

  // Full paint from an analysis: contextual roles, focus band and markers.
  function render(analysis, { focusItem = null, caretToken = -1, problemLines = new Set() } = {}) {
    currentAnalysis = analysis;
    if (analysis.source !== textarea.value.replace(/\r\n?/g, "\n")) return;
    paintTokens(analysis.source, analysis.tokens, analysis.tokenRoles, caretToken);
    focusRange = focusItem ? { startLine: focusItem.startLine, endLine: focusItem.endLine } : null;
    paintGutter(analysis.source, focusRange, problemLines);
    syncScroll();
  }

  function setLinked(tokenIndexes) {
    linked = new Set(tokenIndexes);
    for (const span of overlayCode.querySelectorAll(".tok")) {
      span.classList.toggle("is-linked", linked.has(Number(span.dataset.token)));
    }
  }

  // --- Keyboard -------------------------------------------------------------

  function blockOpenerBefore(text, caret) {
    const before = text.slice(lineStartOf(text, caret), caret).trimEnd();
    if (languageId() === "python") return before.endsWith(":");
    return before.endsWith("{");
  }

  function handleEnter(event) {
    const text = textarea.value;
    const { selectionStart: start, selectionEnd: end } = textarea;
    const line = text.slice(lineStartOf(text, start), start);
    const indent = (line.match(/^[ \t]*/) || [""])[0];
    const opens = blockOpenerBefore(text, start);
    const nextChar = text[end];
    event.preventDefault();
    if (opens && nextChar === "}" && languageId() !== "python") {
      const inner = `\n${indent}${INDENT}`;
      replaceRange(textarea, start, end, `${inner}\n${indent}`, start + inner.length);
      return;
    }
    insertText(textarea, `\n${indent}${opens ? INDENT : ""}`);
  }

  function handleTab(event) {
    const text = textarea.value;
    const { selectionStart: start, selectionEnd: end } = textarea;
    event.preventDefault();
    const multiLine = text.slice(start, end).includes("\n");
    if (!event.shiftKey && !multiLine) {
      insertText(textarea, INDENT);
      return;
    }
    const blockStart = lineStartOf(text, start);
    const blockEnd = lineEndOf(text, end > start && text[end - 1] === "\n" ? end - 1 : end);
    const lines = text.slice(blockStart, blockEnd).split("\n");
    const changed = lines.map((l) => {
      if (!event.shiftKey) return INDENT + l;
      if (l.startsWith(INDENT)) return l.slice(INDENT.length);
      if (l.startsWith("\t")) return l.slice(1);
      return l.replace(/^ {1,3}/, "");
    });
    const replacement = changed.join("\n");
    replaceRange(textarea, blockStart, blockEnd, replacement, blockStart, blockStart + replacement.length);
  }

  function handleClosingBrace(event) {
    if (languageId() === "python") return;
    const text = textarea.value;
    const { selectionStart: start, selectionEnd: end } = textarea;
    if (start !== end) return;
    const lineStart = lineStartOf(text, start);
    const before = text.slice(lineStart, start);
    if (!/^[ \t]+$/.test(before)) return;
    event.preventDefault();
    const reduced = before.startsWith("\t") ? before.slice(1) : before.slice(0, Math.max(0, before.length - INDENT.length));
    replaceRange(textarea, lineStart, start, `${reduced}}`, lineStart + reduced.length + 1);
  }

  function onKeyDown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      onExplain();
      return;
    }
    if (event.key === "Escape") {
      escapeArmed = true;
      hint.textContent = "Tab now moves to the next control.";
      return;
    }
    if (event.key === "Tab") {
      if (escapeArmed) {
        escapeArmed = false;
        hint.textContent = "";
        return; // let focus move on
      }
      handleTab(event);
      return;
    }
    if (escapeArmed && !["Shift", "Control", "Alt", "Meta"].includes(event.key)) {
      escapeArmed = false;
      hint.textContent = "";
    }
    if (event.key === "Enter" && !event.shiftKey && !event.altKey && !event.isComposing) {
      handleEnter(event);
      return;
    }
    if (event.key === "}" && !event.ctrlKey && !event.metaKey) handleClosingBrace(event);
  }

  // --- Events --------------------------------------------------------------

  function reportCaret() {
    store.setCaret(textarea.selectionStart, textarea.selectionEnd);
    onCaret?.();
  }

  textarea.addEventListener("beforeinput", (event) => {
    lastInputType = event.inputType || "";
  });
  textarea.addEventListener("input", (event) => {
    const type = event.inputType || lastInputType;
    paintQuick(textarea.value);
    syncScroll();
    store.setSource(textarea.value, {
      origin: type === "insertFromPaste" || type === "insertFromDrop" ? "paste" : "typing",
      caret: { start: textarea.selectionStart, end: textarea.selectionEnd },
    });
  });
  textarea.addEventListener("keydown", onKeyDown);
  textarea.addEventListener("scroll", syncScroll);
  textarea.addEventListener("keyup", reportCaret);
  textarea.addEventListener("pointerup", reportCaret);
  textarea.addEventListener("focus", reportCaret);
  textarea.addEventListener("blur", () => {
    escapeArmed = false;
    hint.textContent = "";
  });
  document.addEventListener("selectionchange", () => {
    if (document.activeElement === textarea) reportCaret();
  });
  if (typeof ResizeObserver === "function") new ResizeObserver(() => syncScroll()).observe(textarea);

  return {
    textarea,
    render,
    setLinked,
    // Programmatic replacement. The store has already been updated by the
    // caller; this only mirrors it into the textarea.
    setValue(source, caret = { start: 0, end: 0 }) {
      textarea.value = source;
      const max = source.length;
      textarea.setSelectionRange(Math.min(caret.start, max), Math.min(caret.end, max));
      textarea.scrollTop = 0;
      paintQuick(source);
      syncScroll();
    },
    repaintQuick() {
      paintQuick(textarea.value);
      syncScroll();
    },
    getView() {
      return { caret: { start: textarea.selectionStart, end: textarea.selectionEnd }, scrollTop: textarea.scrollTop, scrollLeft: textarea.scrollLeft };
    },
    restoreView(view, { focus = true } = {}) {
      if (!view) return;
      if (focus) textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(view.caret.start, view.caret.end);
      textarea.scrollTop = view.scrollTop;
      textarea.scrollLeft = view.scrollLeft;
      syncScroll();
    },
    setFontSize(px) {
      root.style.setProperty("--code-font-size", `${px}px`);
      syncScroll();
    },
    moveCaretTo(offset) {
      textarea.focus();
      textarea.setSelectionRange(offset, offset);
      reportCaret();
    },
    get analysis() {
      return currentAnalysis;
    },
  };
}
