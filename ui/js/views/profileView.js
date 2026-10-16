// Profile view: saved work (kept in this browser only) and display
// preferences. There is no account, cloud backup or cross-device sync.

import { getLanguage, isLanguageId } from "../catalogues/index.js";
import { clear, h } from "./render.js";

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

export function createProfileView({ root, storage, getCurrent, onOpen, onFontSize, getFontSize, announce }) {
  const listEl = root.querySelector("#savedList");
  const form = root.querySelector("#saveForm");
  const nameInput = root.querySelector("#saveName");
  const status = root.querySelector("#profileStatus");
  const fontInput = root.querySelector("#prefFontSize");

  function say(message) {
    status.textContent = message;
    announce?.(message);
  }

  function render() {
    clear(listEl);
    const items = storage.listSaved();
    fontInput.value = String(getFontSize());
    if (!items.length) {
      listEl.append(h("li", { class: "muted", text: "Nothing saved yet. Save your current code above to keep it in this browser." }));
      return;
    }
    for (const item of items) {
      const languageLabel = item.languageId && isLanguageId(item.languageId) ? getLanguage(item.languageId).label : "Language not recorded";
      const preview = item.source.split("\n").find((l) => l.trim()) || "";
      const row = h(
        "li",
        { class: "saved-item", dataset: { id: item.id } },
        h(
          "div",
          { class: "saved-main" },
          h("span", { class: "saved-name", text: item.name }),
          h("span", { class: "saved-meta" }, h("span", { class: "lang-chip", dataset: { language: item.languageId || "none" }, text: languageLabel }), ` · ${formatDate(item.updatedAt || item.createdAt)}`),
          h("code", { class: "saved-preview", text: preview.slice(0, 80) })
        ),
        h(
          "div",
          { class: "saved-actions" },
          h("button", { type: "button", class: "secondary-btn", onclick: () => onOpen(item), text: "Open", "aria-label": `Open ${item.name}` }),
          h("button", {
            type: "button",
            class: "secondary-btn",
            "aria-label": `Rename ${item.name}`,
            text: "Rename",
            onclick: () => {
              const next = window.prompt("New name", item.name);
              if (next === null) return;
              const result = storage.renameWork(item.id, next);
              say(result.ok ? "Renamed." : "Couldn't rename: storage in this browser is blocked or full.");
              render();
            },
          }),
          h("button", {
            type: "button",
            class: "danger-btn",
            "aria-label": `Delete ${item.name}`,
            text: "Delete",
            onclick: () => {
              if (!window.confirm(`Delete “${item.name}” from this browser? This can't be undone.`)) return;
              const result = storage.deleteWork(item.id);
              say(result.ok ? "Deleted." : "Couldn't delete: storage in this browser is blocked.");
              render();
            },
          })
        )
      );
      listEl.append(row);
    }
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const current = getCurrent();
    if (!current.source.trim()) {
      say("There is no code to save yet.");
      return;
    }
    const result = storage.saveWork({ name: nameInput.value, source: current.source, languageId: current.languageId, catalogueVersion: current.catalogueVersion });
    if (result.ok) {
      nameInput.value = "";
      say(`Saved “${result.item.name}” in this browser.`);
    } else {
      say(result.error === "quota" ? "Couldn't save: this browser's storage is full. Your code is still in the editor." : "Couldn't save: storage is blocked in this browser. Your code is still in the editor.");
    }
    render();
  });

  fontInput.addEventListener("change", () => {
    const value = Number(fontInput.value);
    if (Number.isFinite(value)) onFontSize(value);
    fontInput.value = String(getFontSize());
  });

  return { render };
}
