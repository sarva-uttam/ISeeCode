// Help view: the static guidance lives in index.html; this module adds the
// per-language coverage table, generated from the catalogues themselves so
// it can't drift from what is implemented.

import { LANGUAGES } from "../catalogues/index.js";
import { clear, h } from "./render.js";

export function renderCoverage(container) {
  clear(container);
  for (const language of LANGUAGES) {
    const rows = language.catalogue.entries.map((entry) =>
      h(
        "tr",
        {},
        h("th", { scope: "row", text: entry.title }),
        h("td", {}, h("ul", {}, entry.coverage.supported.map((form) => h("li", {}, h("code", { text: form }))))),
        h("td", {}, entry.coverage.limitations.length ? h("ul", {}, entry.coverage.limitations.map((l) => h("li", { text: l }))) : h("span", { class: "muted", text: "—" }))
      )
    );
    container.append(
      h(
        "details",
        { class: "coverage-language", dataset: { language: language.id } },
        h("summary", { text: `${language.label}: ${language.catalogue.entries.length} constructs (catalogue ${language.catalogue.version})` }),
        h(
          "div",
          { class: "table-scroll" },
          h(
            "table",
            { class: "coverage-table" },
            h("thead", {}, h("tr", {}, h("th", { scope: "col", text: "Construct" }), h("th", { scope: "col", text: "Explained forms" }), h("th", { scope: "col", text: "Known limits" }))),
            h("tbody", {}, rows)
          )
        )
      )
    );
  }
}
