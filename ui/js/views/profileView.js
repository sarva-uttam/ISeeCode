// Profile view: saved work, kept in this browser only. There is no
// account, cloud backup or cross-device sync.

import { getLanguage, isLanguageId } from "../catalogues/index.js";
import { clear, h } from "./render.js";

const FAILURE = {
  quota: "this browser's storage is full",
  blocked: "storage is blocked in this browser",
  unavailable: "storage is blocked in this browser",
  unreadable: "the saved work stored in this browser couldn't be read",
  missing: "that item is no longer in saved work (it may have been changed in another tab)",
};

const failure = (result) => FAILURE[result.error] || "storage in this browser didn't accept the change";

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

export function createProfileView({ root, storage, getCurrent, onOpen, announce }) {
  const listEl = root.querySelector("#savedList");
  const form = root.querySelector("#saveForm");
  const nameInput = root.querySelector("#saveName");
  const status = root.querySelector("#profileStatus");

  function say(message) {
    status.textContent = message;
    announce?.(message);
  }

  function render() {
    clear(listEl);
    renderNotes();
    const items = storage.listSaved();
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
              if (result.ok) say(`Renamed to “${next.trim().slice(0, 80)}”.`);
              else if (result.error === "empty") say("Not renamed: a name can't be empty.");
              else say(`Couldn't rename: ${failure(result)}.`);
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
              say(result.ok ? `Deleted “${item.name}”.` : `Couldn't delete: ${failure(result)}.`);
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
      say(`Couldn't save: ${failure(result)}. Your code is still in the editor.`);
    }
    render();
  });

  // Data this version couldn't read is kept, not deleted; say so plainly.
  function renderNotes() {
    const notes = root.querySelector("#savedNotes");
    if (!notes) return;
    clear(notes);
    const status = storage.savedStatus();
    const lines = [];
    if (status.unreadableList) lines.push("Some saved work stored in this browser couldn't be read. ISeeCode has kept a copy of it unchanged, but can't open it.");
    if (status.unreadableItems) lines.push(`${status.unreadableItems} saved ${status.unreadableItems === 1 ? "item" : "items"} couldn't be read and ${status.unreadableItems === 1 ? "was" : "were"} left unchanged.`);
    if (status.legacyUnreadable) lines.push("History saved by an older version of ISeeCode couldn't be read. It has been left unchanged in this browser.");
    for (const line of lines) notes.append(h("p", { text: line }));
    notes.hidden = !lines.length;
  }

  return { render };
}
