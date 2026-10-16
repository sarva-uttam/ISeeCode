// "Download code": saves the code in the editor as a file on this device.
// The file is created in the browser; nothing is uploaded. It contains only
// the current code, not saved work or settings.

import { getLanguage } from "../catalogues/index.js";

// e.g. "iseecode-2026-10-17.py" (the language's usual extension, local date).
export function downloadFileName(languageId, date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `iseecode-${day}${getLanguage(languageId).fileExtensions[0]}`;
}

// The exact source, unchanged: no added newline, byte-order mark or
// line-ending conversion.
export function downloadSource(source, languageId, doc = document) {
  const blob = new Blob([source], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = doc.createElement("a");
  link.href = url;
  link.download = downloadFileName(languageId);
  link.hidden = true;
  doc.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
  return link.download;
}
