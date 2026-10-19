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

export const failure = (result) => FAILURE[result.error] || "storage in this browser didn't accept the change";

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
  } catch {
    return iso;
  }
}

// A stored date that is real: History migrated from an older version without
// a date was given the epoch as a placeholder, which isn't shown.
function realDate(iso) {
  if (typeof iso !== "string") return null;
  const time = Date.parse(iso);
  return Number.isFinite(time) && time > 0 ? iso : null;
}

// What the card says about when the work was saved, from stored fields only.
function dateLine(item) {
  const created = realDate(item.createdAt);
  const updated = realDate(item.updatedAt);
  if (created && updated && Date.parse(updated) - Date.parse(created) > 1000) return `Saved ${formatDate(created)} · renamed ${formatDate(updated)}`;
  if (created) return `Saved ${formatDate(created)}`;
  if (updated) return `Changed ${formatDate(updated)}`;
  return null;
}

// Profile (FRONTEND-FINAL-A): manages saved work. New saved work is created
// with Save in the editor toolbar.
export function createProfileView({ root, storage, onOpen, onNew, onGoToEditor, announce }) {
  const listEl = root.querySelector("#savedList");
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
      listEl.append(
        h(
          "li",
          { class: "saved-empty" },
          h("p", { text: "Nothing saved yet. To keep a named copy of your code in this browser, press Save in the editor toolbar." }),
          h("button", { type: "button", class: "secondary-btn", text: "Go to the editor", onclick: () => onGoToEditor?.() })
        )
      );
      return;
    }
    for (const item of items) {
      const languageLabel = item.languageId && isLanguageId(item.languageId) ? getLanguage(item.languageId).label : "Language not recorded";
      const preview = item.source.split("\n").find((l) => l.trim()) || "";
      const when = dateLine(item);
      const titleId = `saved-${item.id}`;
      const card = h(
        "li",
        { class: "saved-card", dataset: { id: item.id }, "aria-labelledby": titleId },
        h("h3", { class: "saved-name", id: titleId, text: item.name }),
        h(
          "p",
          { class: "saved-meta" },
          h("span", { class: "lang-chip", dataset: { language: item.languageId || "none" }, text: languageLabel }),
          when ? h("span", { class: "saved-date", text: when }) : null
        ),
        h("code", { class: "saved-preview", text: preview.slice(0, 80) }),
        h(
          "div",
          { class: "saved-actions" },
          h("button", { type: "button", class: "primary-btn", onclick: () => onOpen(item), text: "Open", "aria-label": `Open ${item.name}` }),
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
      listEl.append(card);
    }
  }

  root.querySelector("#newSnippetBtn")?.addEventListener("click", () => onNew?.());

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

  return { render, say };
}
