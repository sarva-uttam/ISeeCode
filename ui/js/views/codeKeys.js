// The code editors' keyboard (the workspace editor, editorView.js, and the
// lessons' inline practice, lessonPractice.js; R6): a native textarea keeps
// the caret, selection, undo, IME and screen readers, and these keys are
// added on top of it.
// - Tab indents (the selected lines, or at the caret); Shift+Tab outdents.
// - Enter keeps the line's indentation, one level more after a block opener
//   (":" in Python, "{" elsewhere); between "{" and "}" it opens the block.
// - "}" on a line of only spaces moves back one level.
// - Escape, then Tab: Tab moves to the next control instead (the way out
//   of the editor without a mouse).
// Every change is inserted so the browser's undo history keeps it.

export function lineStartOf(text, index) {
  return text.lastIndexOf("\n", index - 1) + 1;
}

export function lineEndOf(text, index) {
  const end = text.indexOf("\n", index);
  return end === -1 ? text.length : end;
}

// Insert text at the selection so the browser's undo history keeps it.
export function insertText(textarea, text) {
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

export function replaceRange(textarea, start, end, text, caretStart, caretEnd = caretStart) {
  textarea.focus();
  textarea.setSelectionRange(start, end);
  insertText(textarea, text);
  textarea.setSelectionRange(caretStart, caretEnd);
}

// textarea; indent(): the indentation unit (spaces); languageId(): the
// code's language; onHint(text): the "Tab now moves on" hint ("" clears it).
// Returns { onKeyDown, disarm } (disarm: forget a pending Escape, on blur).
export function createCodeKeys({ textarea, indent, languageId, onHint = () => {} }) {
  let escapeArmed = false;

  function blockOpenerBefore(text, caret) {
    const before = text.slice(lineStartOf(text, caret), caret).trimEnd();
    if (languageId() === "python") return before.endsWith(":");
    return before.endsWith("{");
  }

  function handleEnter(event) {
    const INDENT = indent();
    const text = textarea.value;
    const { selectionStart: start, selectionEnd: end } = textarea;
    const line = text.slice(lineStartOf(text, start), start);
    const lead = (line.match(/^[ \t]*/) || [""])[0];
    const opens = blockOpenerBefore(text, start);
    const nextChar = text[end];
    event.preventDefault();
    if (opens && nextChar === "}" && languageId() !== "python") {
      const inner = `\n${lead}${INDENT}`;
      replaceRange(textarea, start, end, `${inner}\n${lead}`, start + inner.length);
      return;
    }
    insertText(textarea, `\n${lead}${opens ? INDENT : ""}`);
  }

  function handleTab(event) {
    const INDENT = indent();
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
    const INDENT = indent();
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
    if (event.key === "Escape") {
      escapeArmed = true;
      onHint("Tab now moves to the next control.");
      return;
    }
    if (event.key === "Tab") {
      if (escapeArmed) {
        escapeArmed = false;
        onHint("");
        return; // let focus move on
      }
      handleTab(event);
      return;
    }
    if (escapeArmed && !["Shift", "Control", "Alt", "Meta"].includes(event.key)) {
      escapeArmed = false;
      onHint("");
    }
    if (event.key === "Enter" && !event.shiftKey && !event.altKey && !event.isComposing) {
      handleEnter(event);
      return;
    }
    if (event.key === "}" && !event.ctrlKey && !event.metaKey) handleClosingBrace(event);
  }

  return {
    onKeyDown,
    disarm() {
      escapeArmed = false;
      onHint("");
    },
  };
}
