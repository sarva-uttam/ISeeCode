// Home (R5; R5.2 "Minimalist Notebook"): the site's root URL. The static
// text is in index.html; this module adds the parts that must stay true to
// the app:
// - the language row and the sentence under it come from the language
//   registry;
// - Kid and Pro Mode open a short note on their status (they aren't
//   available);
// - "Continue coding" appears only when there is work to go back to: open
//   documents with code, or saved work.
// Opening the workspace from here changes nothing in it. The code character
// (homeCharacter.js) is set up while Home is shown and released when it is
// left.

import { LANGUAGES } from "../catalogues/index.js";
import { createHomeCharacter } from "./homeCharacter.js";
import { clear, h } from "./render.js";

const listOf = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

// Languages that run first, then the rest, each as a plain label; the
// sentence says which run and which are explained only.
function renderLanguages(list, note) {
  const runs = LANGUAGES.filter((l) => l.capabilities.run);
  const explainedOnly = LANGUAGES.filter((l) => !l.capabilities.run);
  clear(list);
  for (const language of [...runs, ...explainedOnly]) list.append(h("li", { dataset: { language: language.id }, text: language.label }));
  const sentences = [];
  if (runs.length) sentences.push(`${listOf(runs.map((l) => l.label))} run locally.`);
  if (explainedOnly.length) sentences.push(`${listOf(explainedOnly.map((l) => l.label))} explanations are available; execution is unavailable.`);
  note.textContent = sentences.join(" ");
}

// Kid and Pro Mode: their status and what they are, from the owner's plans
// (kid-mode/README.md; Pro Mode has no specification yet). No dates,
// prices or features that haven't been decided.
const MODES = {
  kid: {
    title: "Kid Mode",
    status: "In development. Not available yet.",
    text: "A guided mode for young children learning with a parent: short, picture-led steps, with tools introduced one at a time.",
  },
  pro: {
    title: "Pro Mode",
    status: "Concept in development. Not available yet.",
    text: "A mode for more experienced learners. Its features are still being defined.",
  },
};

function setUpModes(root) {
  const dialog = document.getElementById("modeDialog");
  if (!dialog) return;
  let opener = null;
  for (const button of root.querySelectorAll("[data-mode-info]")) {
    button.addEventListener("click", () => {
      const mode = MODES[button.dataset.modeInfo];
      opener = button;
      dialog.querySelector("#modeDialogTitle").textContent = mode.title;
      dialog.querySelector("#modeDialogStatus").textContent = mode.status;
      dialog.querySelector("#modeDialogText").textContent = mode.text;
      dialog.showModal();
      dialog.querySelector("#modeDialogClose").focus();
    });
  }
  dialog.querySelector("#modeDialogClose").addEventListener("click", () => dialog.close());
  // Escape closes the dialog too; either way focus goes back to the button.
  dialog.addEventListener("close", () => {
    opener?.focus();
    opener = null;
  });
}

// A plain click is handled in the page; a modified one (new tab or window)
// is left to the browser.
const plainClick = (event) => !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0);

export function createHomeView({ root, getDocuments, getActiveId, isRunning, savedCount, languageLabel, onOpenDocument, onOpenProfile, onHelpTopic }) {
  const continueBox = root.querySelector("#homeContinue");

  const character = createHomeCharacter(root.querySelector("#homeCharacter"));
  renderLanguages(root.querySelector("#homeLanguages"), root.querySelector("#homeLanguageNote"));
  for (const button of root.querySelectorAll("[data-home-help]")) button.addEventListener("click", () => onHelpTopic(button.dataset.homeHelp));
  setUpModes(root);

  // Open documents with code, and how much saved work there is. Nothing is
  // shown when there is nothing to return to.
  function renderContinue() {
    const documents = getDocuments().filter((doc) => doc.source.trim() !== "");
    const saved = savedCount();
    clear(continueBox);
    continueBox.hidden = !documents.length && !saved;
    if (continueBox.hidden) return;
    continueBox.append(h("h2", { id: "homeContinueTitle", text: "Continue coding" }));
    if (documents.length) {
      continueBox.append(
        h(
          "ul",
          { class: "home-continue-list", "aria-label": documents.length === 1 ? "Your open document" : `Your ${documents.length} open documents with code` },
          documents.map((doc) => {
            const running = doc.id === getActiveId() && isRunning();
            return h(
              "li",
              {},
              h(
                "a",
                {
                  href: "#/workspace",
                  dataset: { doc: doc.id, language: doc.languageId },
                  onclick: (event) => {
                    if (!plainClick(event)) return;
                    event.preventDefault();
                    onOpenDocument(doc.id);
                  },
                },
                h("span", { class: "home-continue-name", text: doc.name }),
                h("span", { class: "home-continue-lang", text: languageLabel(doc.languageId) }),
                running ? h("span", { class: "home-continue-running", text: "Program running" }) : null
              )
            );
          })
        )
      );
    }
    if (saved) {
      continueBox.append(
        h(
          "p",
          { class: "home-continue-saved" },
          `Saved work: ${saved} ${saved === 1 ? "item" : "items"} in `,
          h("a", {
            href: "#/profile",
            onclick: (event) => {
              if (!plainClick(event)) return;
              event.preventDefault();
              onOpenProfile();
            },
            text: "Profile",
          }),
          "."
        )
      );
    }
  }

  return {
    // Shown: the work list is redrawn (documents change in the workspace),
    // and the character starts (one at a time: showing Home again doesn't
    // add another).
    show() {
      renderContinue();
      character.mount();
    },
    // Left: the character's renderer, listeners and frame are released.
    hide() {
      character.unmount();
    },
  };
}
