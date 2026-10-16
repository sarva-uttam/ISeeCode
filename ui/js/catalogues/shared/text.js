// Structured teaching text. Explanations are arrays of segments, never HTML:
//   "plain words"                        → escaped text
//   { code, role, token }                 → a code reference with role styling
//   { term }                              → an emphasised technical term
// Renderers turn segments into DOM nodes with textContent.

export const ROLES = ["type", "keyword", "identifier", "operator", "literal", "delimiter", "comment"];

export function code(text, role = null, token = null) {
  return { code: String(text), role, token };
}

export function term(text) {
  return { term: String(text) };
}

function flatten(value, out) {
  if (value === null || value === undefined || value === false) return;
  if (Array.isArray(value)) {
    for (const item of value) flatten(item, out);
    return;
  }
  if (typeof value === "object") {
    out.push(value);
    return;
  }
  out.push(String(value));
}

// Tagged template: say`Creates ${code("age", "identifier")} here.`
export function say(strings, ...values) {
  const out = [];
  strings.forEach((text, index) => {
    if (text) out.push(text);
    if (index < values.length) flatten(values[index], out);
  });
  return mergeText(out);
}

export function mergeText(segments) {
  const merged = [];
  for (const segment of segments) {
    if (typeof segment === "string" && typeof merged[merged.length - 1] === "string") {
      merged[merged.length - 1] += segment;
    } else {
      merged.push(segment);
    }
  }
  return merged;
}

export function toPlainText(segments) {
  return (segments || [])
    .map((segment) => {
      if (typeof segment === "string") return segment;
      if (segment.code !== undefined) return segment.code;
      if (segment.term !== undefined) return segment.term;
      return "";
    })
    .join("");
}

// "a", "a and b", "a, b and c" as segments.
export function list(items, conjunction = "and") {
  const out = [];
  items.forEach((item, index) => {
    if (index > 0) out.push(index === items.length - 1 ? ` ${conjunction} ` : ", ");
    flatten(item, out);
  });
  return out;
}

export function plural(count, singular, pluralForm = `${singular}s`) {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}
