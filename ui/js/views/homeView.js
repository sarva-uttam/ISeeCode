// Home (R5): the site's root URL. The static text is in index.html; this
// module adds the parts that must stay true to the app:
// - the example is one line explained by the same analyzer and catalogue the
//   workspace uses (not a hand-written imitation);
// - the language list comes from the language registry and the lessons;
// - "Continue coding" appears only when there is work to go back to: open
//   documents with code, or saved work.
// Opening the workspace from here changes nothing in it.

import { LANGUAGES } from "../catalogues/index.js";
import { analyzeSource } from "../analysis/analyze.js";
import { listLessons } from "../content/lessons/index.js";
import { clear, h, renderSegments } from "./render.js";

const EXAMPLE = { languageId: "python", source: "age = 45" };

function renderDemo(figure) {
  const language = LANGUAGES.find((l) => l.id === EXAMPLE.languageId);
  const result = analyzeSource(EXAMPLE).results[0];
  clear(figure);
  figure.append(
    h("figcaption", { id: "homeDemoCaption", class: "home-demo-caption", text: `One line of ${language.label}, as the workspace explains it` }),
    h("div", { class: "home-demo-code", dataset: { language: language.id } }, h("span", { class: "home-demo-lang", text: language.label }), h("pre", {}, h("code", { text: EXAMPLE.source }))),
    h("p", { class: "home-demo-meaning home-reveal", style: "--i: 0" }, renderSegments(result.quick)),
    h(
      "ul",
      { class: "home-demo-parts", "aria-label": "Parts of this line" },
      result.parts.map((part, i) =>
        h(
          "li",
          { class: "home-reveal", style: `--i: ${i + 1}` },
          h("code", { class: `ref role-${part.role}`, text: part.text }),
          h("span", { class: "home-demo-arrow", "aria-hidden": "true", text: "→" }),
          h("span", { class: "sr-only", text: ": " }),
          h("span", { class: "home-demo-term", text: part.label })
        )
      )
    ),
    h("p", { class: "home-demo-note", text: "Made in your browser by the same rules the workspace uses. Explaining reads the code; it doesn't run it." })
  );
}

function renderLanguages(list) {
  clear(list);
  for (const language of LANGUAGES) {
    const run = language.capabilities.run;
    list.append(
      h(
        "li",
        { class: "home-card home-language", dataset: { language: language.id } },
        h("h3", {}, h("span", { class: "language-swatch", "aria-hidden": "true" }), language.label),
        h(
          "dl",
          {},
          h("dt", { text: "Explain" }),
          h("dd", { text: "Live meaning and walkthrough" }),
          h("dt", { text: "Run" }),
          h("dd", { class: run ? null : "home-language-no", text: run ? "Yes, in your browser" : "Not available yet" }),
          h("dt", { text: "Lessons" }),
          h("dd", { text: String(listLessons(language.id).length) })
        )
      )
    );
  }
}

// A plain click is handled in the page; a modified one (new tab or window)
// is left to the browser.
const plainClick = (event) => !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0);

export function createHomeView({ root, getDocuments, getActiveId, isRunning, savedCount, languageLabel, onOpenDocument, onOpenProfile, onHelpTopic }) {
  const demo = root.querySelector("#homeDemo");
  const continueBox = root.querySelector("#homeContinue");
  let introduced = false;

  renderDemo(demo);
  renderLanguages(root.querySelector("#homeLanguages"));
  for (const button of root.querySelectorAll("[data-home-help]")) button.addEventListener("click", () => onHelpTopic(button.dataset.homeHelp));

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
        h("p", { class: "home-continue-lead", text: documents.length === 1 ? "Your open document is kept in this browser:" : `Your ${documents.length} open documents with code are kept in this browser:` }),
        h(
          "ul",
          { class: "home-continue-list" },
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
        h("p", { class: "home-continue-saved" }, `Saved work: ${saved} ${saved === 1 ? "item" : "items"} in `, h("a", {
            href: "#/profile",
            onclick: (event) => {
              if (!plainClick(event)) return;
              event.preventDefault();
              onOpenProfile();
            },
            text: "Profile",
          }), ".")
      );
    }
  }

  return {
    // Shown: the work list is redrawn (documents change in the workspace).
    // The example's short reveal plays on the first visit only.
    show() {
      renderContinue();
      if (!introduced) {
        introduced = true;
        demo.classList.add("is-intro");
        // Well after the reveal (under a second) has finished.
        setTimeout(() => demo.classList.remove("is-intro"), 1500);
      }
    },
  };
}
