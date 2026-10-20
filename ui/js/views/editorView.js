// Code editor: a native textarea (caret, selection, undo, IME, screen
// readers) layered over a highlight overlay that shows component roles.
// The textarea's text is transparent; the overlay mirrors it exactly.
//
// This module is the only keyboard handler for the editor.

import { tokenize, isTrivia } from "../analysis/tokenize.js";
import { getLanguage } from "../catalogues/index.js";
import { clear, h } from "./render.js";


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

  const editorEl = root.querySelector(".editor");

  let escapeArmed = false;
  let lastInputType = "";
  let currentAnalysis = null;
  let focusRange = null;
  let linked = new Set();
  let INDENT = "    ";
  let wrapping = false;
  let gutterState = { source: "", focus: null, problemLines: new Set() };
  // Top of each source line (content coordinates, independent of scroll)
  // and the height of the last line. Without wrapping every line is one row;
  // with wrapping the rows are measured from the overlay.
  let geometry = { tops: [0], lastHeight: 0 };

  function languageId() {
    return store.getState().languageId;
  }

  function lineHeightPx() {
    const style = getComputedStyle(textarea);
    const lh = parseFloat(style.lineHeight);
    return Number.isFinite(lh) ? lh : (parseFloat(style.fontSize) || 16) * 1.6;
  }

  // --- Geometry ----------------------------------------------------------------

  function lineStarts(source) {
    const starts = [0];
    for (let i = 0; i < source.length; i += 1) if (source[i] === "\n") starts.push(i + 1);
    return starts;
  }

  // Map a character offset in the overlay text to a DOM position.
  function positionAt(offsets, nodes, offset) {
    let lo = 0;
    let hi = nodes.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (offsets[mid] <= offset) lo = mid;
      else hi = mid - 1;
    }
    return [nodes[lo], Math.min(offset - offsets[lo], nodes[lo].length)];
  }

  function measure() {
    const lh = lineHeightPx();
    const padTop = parseFloat(getComputedStyle(textarea).paddingTop) || 0;
    const starts = lineStarts(textarea.value.replace(/\r\n?/g, "\n"));
    if (!wrapping) {
      geometry = { tops: starts.map((_, i) => padTop + i * lh), lastHeight: lh };
      return;
    }
    const nodes = [];
    const offsets = [];
    const walker = document.createTreeWalker(overlayCode, NodeFilter.SHOW_TEXT);
    let total = 0;
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      nodes.push(node);
      offsets.push(total);
      total += node.length;
    }
    if (!nodes.length) {
      geometry = { tops: [padTop], lastHeight: lh };
      return;
    }
    const base = overlay.getBoundingClientRect().top - overlay.scrollTop;
    const range = document.createRange();
    const tops = starts.map((start, i) => {
      // The first character of the line (a newline when the line is empty).
      const [node, at] = positionAt(offsets, nodes, start);
      range.setStart(node, at);
      const [endNode, endAt] = positionAt(offsets, nodes, Math.min(start + 1, total));
      range.setEnd(endNode, endAt);
      const rect = range.getClientRects()[0] || range.getBoundingClientRect();
      return rect && rect.height ? rect.top - base : padTop + i * lh;
    });
    // Range rectangles cover the glyphs, which sit half-leading below the top
    // of their line box. Line 1 starts exactly at the padding edge, so shift
    // every measurement by the same amount.
    const shift = tops[0] - padTop;
    for (let i = 0; i < tops.length; i += 1) tops[i] -= shift;
    // Keep tops increasing even if a measurement is odd.
    for (let i = 1; i < tops.length; i += 1) if (tops[i] < tops[i - 1] + lh * 0.5) tops[i] = tops[i - 1] + lh;
    const last = starts[starts.length - 1];
    const [a, aAt] = positionAt(offsets, nodes, last);
    const [b, bAt] = positionAt(offsets, nodes, total);
    range.setStart(a, aAt);
    range.setEnd(b, bAt);
    const rects = range.getClientRects();
    const bottom = rects.length ? rects[rects.length - 1].bottom - base - shift : tops[tops.length - 1] + lh;
    geometry = { tops, lastHeight: Math.max(lh, bottom - tops[tops.length - 1]) };
  }

  function lineTop(n) {
    return geometry.tops[Math.min(n, geometry.tops.length) - 1] ?? 0;
  }

  function lineBottom(n) {
    return n < geometry.tops.length ? geometry.tops[n] : lineTop(n) + geometry.lastHeight;
  }

  // Re-measure and repaint everything that depends on row positions.
  function relayout() {
    measure();
    paintGutter(gutterState.source, gutterState.focus, gutterState.problemLines);
    syncScroll();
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
    measure();
    paintGutter(source);
  }

  // Source line numbers. With wrapping, each number's box is as tall as all
  // the rows its line occupies, so numbers stay beside their own lines.
  function paintGutter(source, focus = null, problemLines = new Set()) {
    gutterState = { source, focus, problemLines };
    const lines = source.split("\n").length;
    clear(gutter);
    const fragment = document.createDocumentFragment();
    for (let n = 1; n <= lines; n += 1) {
      const inFocus = focus && n >= focus.startLine && n <= focus.endLine;
      const problem = problemLines.has(n);
      const line = h("div", { class: `gutter-line${inFocus ? " is-focus" : ""}${problem ? " has-problem" : ""}`, text: problem ? `! ${n}` : String(n) });
      if (wrapping && geometry.tops.length === lines) line.style.height = `${lineBottom(n) - lineTop(n)}px`;
      fragment.append(line);
    }
    gutter.append(fragment);
  }

  function positionBand() {
    if (!focusRange) {
      band.hidden = true;
      return;
    }
    band.hidden = false;
    band.style.top = `${lineTop(focusRange.startLine) - textarea.scrollTop}px`;
    band.style.height = `${lineBottom(focusRange.endLine) - lineTop(focusRange.startLine)}px`;
  }

  // The overlay must wrap at exactly the textarea's text width, so it stops
  // where the textarea's vertical scrollbar begins.
  function fitOverlay() {
    const scrollbar = textarea.offsetWidth - textarea.clientWidth;
    overlay.style.right = wrapping ? `${scrollbar}px` : "";
  }

  function syncScroll() {
    overlay.scrollTop = textarea.scrollTop;
    overlay.scrollLeft = wrapping ? 0 : textarea.scrollLeft;
    gutter.style.transform = `translateY(${-textarea.scrollTop}px)`;
    positionBand();
  }

  // Full paint from an analysis: contextual roles, focus band and markers.
  function render(analysis, { focusItem = null, caretToken = -1, problemLines = new Set() } = {}) {
    currentAnalysis = analysis;
    if (analysis.source !== textarea.value.replace(/\r\n?/g, "\n")) return;
    paintTokens(analysis.source, analysis.tokens, analysis.tokenRoles, caretToken);
    focusRange = focusItem ? { startLine: focusItem.startLine, endLine: focusItem.endLine } : null;
    measure();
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
      return l.replace(new RegExp(`^ {1,${INDENT.length}}`), "");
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
  if (typeof ResizeObserver === "function") {
    new ResizeObserver(() => {
      fitOverlay();
      if (wrapping) relayout();
      else syncScroll();
    }).observe(textarea);
  }
  // The self-hosted fonts can arrive after the first layout (font-display:
  // swap); wrapped rows may then break differently, so measure again.
  document.fonts?.addEventListener?.("loadingdone", () => {
    fitOverlay();
    relayout();
  });

  // Puts the selection back and the view where it was. Firefox scrolls a
  // focused textarea to its caret after setSelectionRange, later, even when
  // the selection is unchanged, which undid the scroll position set here
  // (DESKTOP-FIREFOX-PARITY). So an unchanged selection is left alone.
  function placeView(selection, scrollTop, scrollLeft = textarea.scrollLeft) {
    const { start, end, direction } = selection;
    if (textarea.selectionStart !== start || textarea.selectionEnd !== end || (direction && textarea.selectionDirection !== direction)) textarea.setSelectionRange(start, end, direction);
    textarea.scrollTop = scrollTop;
    textarea.scrollLeft = scrollLeft;
    syncScroll();
  }

  // Apply a layout-changing setting without moving the reader: the line at
  // the top of the editor stays at the top, and the selection is untouched.
  function keepPlace(change) {
    const { selectionStart, selectionEnd, selectionDirection } = textarea;
    // Which source line is at the top of the view, and how far into it.
    const anchor = () => textarea.scrollTop + geometry.tops[0];
    const height = (i) => lineBottom(i + 1) - lineTop(i + 1);
    let line = 0;
    while (line + 1 < geometry.tops.length && geometry.tops[line + 1] <= anchor()) line += 1;
    const fraction = (anchor() - geometry.tops[line]) / Math.max(1, height(line));
    change();
    fitOverlay();
    measure();
    paintGutter(gutterState.source, gutterState.focus, gutterState.problemLines);
    const index = Math.min(line, geometry.tops.length - 1);
    placeView({ start: selectionStart, end: selectionEnd, direction: selectionDirection }, geometry.tops[index] + fraction * height(index) - geometry.tops[0], wrapping ? 0 : textarea.scrollLeft);
  }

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
      placeView(view.caret, view.scrollTop, view.scrollLeft);
    },
    // Display settings. Each keeps text, selection and reading position.
    setDisplay({ fontSize, lineHeight, wrap, lineNumbers, currentLine }) {
      keepPlace(() => {
        if (fontSize !== undefined) root.style.setProperty("--code-font-size", `${fontSize}px`);
        if (lineHeight !== undefined) root.style.setProperty("--code-line-height", String(lineHeight));
        if (wrap !== undefined) {
          wrapping = wrap;
          textarea.setAttribute("wrap", wrap ? "soft" : "off");
          editorEl.classList.toggle("is-wrapping", wrap);
        }
        if (lineNumbers !== undefined) editorEl.classList.toggle("no-line-numbers", !lineNumbers);
        if (currentLine !== undefined) editorEl.classList.toggle("no-current-line", !currentLine);
      });
    },
    // Affects future Tab, Enter and } actions only; existing code is not changed.
    setIndent(size) {
      INDENT = " ".repeat(size);
    },
    get indent() {
      return INDENT.length;
    },
    // Move the caret and scroll its line into view (focus() alone doesn't
    // scroll a textarea to a caret placed programmatically).
    moveCaretTo(offset) {
      textarea.focus({ preventScroll: true });
      textarea.setSelectionRange(offset, offset);
      const line = textarea.value.slice(0, offset).split("\n").length;
      const top = lineTop(line) - geometry.tops[0];
      const bottom = lineBottom(line) - geometry.tops[0];
      const view = textarea.clientHeight - 2 * geometry.tops[0];
      if (top < textarea.scrollTop || bottom > textarea.scrollTop + view) {
        textarea.scrollTop = Math.max(0, top - Math.round(view / 3));
      }
      if (!wrapping) textarea.scrollLeft = 0;
      syncScroll();
      reportCaret();
    },
    get analysis() {
      return currentAnalysis;
    },
  };
}
