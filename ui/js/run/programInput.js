// Program input (Stage 8C): text given to a program as its standard input
// before it runs. There is no interactive input; when this text ends, the
// program reaches end of input. The text is passed exactly as given (the
// editor's input box produces "\n" line breaks; nothing is added, removed or
// converted here) and is only ever held in memory.

export const PROGRAM_INPUT_MAX_BYTES = 64 * 1024;

const encoder = new TextEncoder();

// A lone UTF-16 surrogate has no UTF-8 form: encoding would silently replace
// it, so such text is refused instead.
const wellFormed = (text) => (typeof text.isWellFormed === "function" ? text.isWellFormed() : !/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(text));

// { ok, bytes, reason: null | "type" | "not-text" | "too-large" }. bytes is
// the UTF-8 size, the size the limit is measured in.
export function checkProgramInput(text, maxBytes = PROGRAM_INPUT_MAX_BYTES) {
  if (typeof text !== "string") return { ok: false, bytes: 0, reason: "type" };
  if (!wellFormed(text)) return { ok: false, bytes: null, reason: "not-text" };
  // Every UTF-16 unit is at least one UTF-8 byte, so very long text is
  // refused without encoding it.
  if (text.length > maxBytes) return { ok: false, bytes: null, reason: "too-large" };
  const bytes = encoder.encode(text).length;
  return bytes > maxBytes ? { ok: false, bytes, reason: "too-large" } : { ok: true, bytes, reason: null };
}

// The refusal a runner returns instead of running (the application checks
// first, so learners normally see the input box's own message).
export function refusedInput(check, maxBytes = PROGRAM_INPUT_MAX_BYTES) {
  const message = check.reason === "too-large"
    ? `the program input is larger than ${maxBytes / 1024} KiB (${maxBytes} bytes)`
    : check.reason === "not-text"
      ? "the program input contains a broken character that can't be given to a program as text"
      : "the program input is not text";
  return { status: "input-refused", failure: { category: "input", message } };
}
