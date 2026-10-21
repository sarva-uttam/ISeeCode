// Help view (R3): topics in a sidebar, one topic shown at a time, and a
// local search over the help text itself. The text lives in index.html; this
// module switches topics, copies the common questions into Getting started
// (so each answer is written once), searches, and generates the per-language
// coverage lists from the catalogues so they can't drift from what is
// implemented. Searching reads only this page; nothing is sent anywhere.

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
        { class: "coverage-language help-item", id: `help-coverage-${language.id}`, dataset: { language: language.id, helpTitle: `What ${language.label} covers` } },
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

const MIN_QUERY = 2;
const normalize = (text) => text.toLowerCase().replace(/\s+/g, " ").trim();
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Text with each search term wrapped in <mark> (longer terms first, so
// "input" wins over "in").
function highlighted(text, terms) {
  const sorted = [...terms].sort((x, y) => y.length - x.length);
  const pattern = new RegExp(`(${sorted.map(escapeRegExp).join("|")})`, "gi");
  return text.split(pattern).map((part, i) => (i % 2 ? h("mark", { text: part }) : part)).filter((part) => part !== "");
}

// About 150 characters of the text around the first match, cut at spaces.
function snippet(text, terms) {
  const lower = text.toLowerCase();
  const at = Math.min(...terms.map((t) => lower.indexOf(t)).filter((i) => i >= 0), Infinity);
  if (!Number.isFinite(at) || at < 70) return text.length > 160 ? `${text.slice(0, text.lastIndexOf(" ", 155))} …` : text;
  const start = text.indexOf(" ", at - 60) + 1;
  const endSpace = text.lastIndexOf(" ", start + 150);
  const end = endSpace > at ? endSpace : text.length;
  return `… ${text.slice(start, end)}${end < text.length ? " …" : ""}`;
}

export function createHelpView({ root }) {
  const topicLinks = [...root.querySelectorAll("[data-help-topic]")];
  const topics = [...root.querySelectorAll(".help-topic")];
  const input = root.querySelector("#helpSearch");
  const clearButton = root.querySelector("#helpSearchClear");
  const status = root.querySelector("#helpSearchStatus");
  const results = root.querySelector("#helpResults");
  const coverage = root.querySelector("#coverage");
  const topicName = Object.fromEntries(topicLinks.map((b) => [b.dataset.helpTopic, b.textContent.trim()]));
  let current = "start";
  let index = null;
  let timer = 0;

  // Getting started's common questions are copies of the topics' questions,
  // without ids or the search marker (search finds the originals).
  const common = root.querySelector("[data-help-common]");
  for (const id of common.dataset.helpCommon.split(" ")) {
    const copy = root.querySelector(`#${id}`).cloneNode(true);
    copy.removeAttribute("id");
    copy.classList.remove("help-item");
    copy.open = false;
    common.append(copy);
  }

  // In each group of questions, at most one answer is open: opening one
  // closes the one open before (closing it leaves all closed). Focus stays on
  // the question being used. Other disclosures, such as the coverage lists,
  // are independent.
  for (const group of root.querySelectorAll(".help-questions")) {
    group.addEventListener(
      "toggle",
      (event) => {
        const opened = event.target;
        if (!opened.matches?.("details") || !opened.open || opened.parentElement !== group) return;
        for (const other of group.querySelectorAll(":scope > details[open]")) if (other !== opened) other.open = false;
      },
      true
    );
  }

  function showTopic(id, { focus = false } = {}) {
    current = id;
    for (const topic of topics) topic.hidden = topic.dataset.topic !== id;
    for (const link of topicLinks) {
      if (link.dataset.helpTopic === id) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    }
    if (focus) {
      const heading = root.querySelector(`.help-topic[data-topic="${id}"] h2`);
      heading.focus({ preventScroll: true });
      root.scrollIntoView?.({ block: "start" });
      window.scrollTo(0, 0);
    }
  }

  // Each searchable item: a titled section, a question or a coverage list.
  // A section's text leaves out the items nested in it.
  function buildIndex() {
    return [...root.querySelectorAll(".help-topic .help-item")].map((el) => {
      const titleEl = el.matches("details") ? el.querySelector(":scope > summary") : el.querySelector("h3, h4");
      const title = (el.dataset.helpTitle || titleEl.textContent).replace(/\s+/g, " ").trim();
      const copy = el.cloneNode(true);
      copy.querySelectorAll(".help-item").forEach((n) => n.remove());
      // The title is matched on its own; a coverage list keeps its summary
      // (the language and construct count) in its text.
      if (!el.dataset.helpTitle) copy.querySelector(el.matches("details") ? ":scope > summary" : "h3, h4").remove();
      const text = copy.textContent.replace(/\s+/g, " ").trim();
      const topic = el.closest(".help-topic").dataset.topic;
      return { el, topic, title, text, haystack: normalize(`${title} ${text} ${topicName[topic]}`), titleKey: normalize(title) };
    });
  }

  function search(query) {
    const terms = [...new Set(normalize(query).split(" ").filter(Boolean))];
    index ||= buildIndex();
    return index
      .map((item, order) => {
        if (!terms.every((t) => item.haystack.includes(t))) return null;
        const score = terms.reduce((sum, t) => sum + (item.titleKey.includes(t) ? 3 : 0) + (item.text.toLowerCase().includes(t) ? 1 : 0), 0);
        return { item, score, order };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.order - b.order)
      .map(({ item }) => ({ ...item, terms }));
  }

  function renderResults() {
    const query = input.value;
    clearButton.hidden = query === "";
    clear(results);
    if (normalize(query).length < MIN_QUERY) {
      results.hidden = true;
      status.textContent = query.trim() ? "Type at least 2 letters to search." : "";
      return;
    }
    const found = search(query);
    const shown = query.trim();
    if (!found.length) {
      results.hidden = true;
      status.textContent = `No results for “${shown}”. Try another word, such as “input”, “save” or “Run”, or choose a topic.`;
      return;
    }
    status.textContent = `${found.length} ${found.length === 1 ? "result" : "results"} for “${shown}”`;
    for (const result of found) {
      results.append(
        h(
          "li",
          {},
          h(
            "button",
            { type: "button", class: "help-result", dataset: { target: result.el.id }, onclick: () => openItem(result.el) },
            h("span", { class: "help-result-topic", text: topicName[result.topic] }),
            h("span", { class: "help-result-title" }, ...highlighted(result.title, result.terms)),
            h("span", { class: "help-result-snippet" }, ...highlighted(snippet(result.text, result.terms), result.terms))
          )
        )
      );
    }
    results.hidden = false;
  }

  // Opens the topic, expands a question, scrolls to the answer and puts
  // focus on its question or heading. The results stay, with this one marked.
  function openItem(el) {
    showTopic(el.closest(".help-topic").dataset.topic);
    for (const button of results.querySelectorAll(".help-result")) {
      if (button.dataset.target === el.id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    if (el.matches("details")) el.open = true;
    const target = el.matches("details") ? el.querySelector(":scope > summary") : el.querySelector("h3, h4");
    el.classList.remove("is-found");
    void el.offsetWidth;
    el.classList.add("is-found");
    target.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start" });
  }

  function resetSearch() {
    input.value = "";
    renderResults();
  }

  for (const link of topicLinks) link.addEventListener("click", () => showTopic(link.dataset.helpTopic, { focus: true }));
  for (const button of root.querySelectorAll("[data-help-open]")) button.addEventListener("click", () => showTopic(button.dataset.helpOpen, { focus: true }));

  root.querySelector("#helpSearchForm").addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(timer);
    renderResults();
    results.querySelector(".help-result")?.click();
  });
  input.addEventListener("input", () => {
    clearTimeout(timer);
    // Results follow typing after a short pause, so the count isn't
    // announced on every key.
    timer = setTimeout(renderResults, 150);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && input.value) {
      event.preventDefault();
      event.stopPropagation();
      resetSearch();
    } else if (event.key === "ArrowDown") {
      clearTimeout(timer);
      renderResults();
      const first = results.querySelector(".help-result");
      if (first) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  clearButton.addEventListener("click", () => {
    resetSearch();
    input.focus();
  });
  results.addEventListener("keydown", (event) => {
    const buttons = [...results.querySelectorAll(".help-result")];
    const at = buttons.indexOf(document.activeElement);
    if (at < 0) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (event.key === "ArrowUp" && at === 0) return input.focus();
      buttons[Math.min(buttons.length - 1, at + (event.key === "ArrowDown" ? 1 : -1))].focus();
    } else if (event.key === "Escape") {
      event.preventDefault();
      resetSearch();
      input.focus();
    }
  });

  renderCoverage(coverage);
  showTopic(current);

  return {
    // Entering Help: the page heading takes focus; the topic and any search
    // are kept from the last visit.
    show() {
      root.querySelector("h1").focus();
    },
    showTopic,
  };
}
