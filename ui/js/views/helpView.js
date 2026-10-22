// Help view (R3; rewritten for pupils): one page of task sections, with
// the topics beside it as links to each section, and a local search over
// the help text itself. The text lives in index.html; this module moves to
// sections, marks the one being read, searches, keeps one common question
// open at a time, and generates the per-language coverage lists from the
// catalogues so they can't drift from what is implemented. Searching reads
// only this page; nothing is sent anywhere.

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
        h("td", {}, entry.coverage.limitations.length ? h("ul", {}, entry.coverage.limitations.map((l) => h("li", { text: l }))) : h("span", { class: "muted", text: "None listed" }))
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
  const sections = [...root.querySelectorAll(".help-section[data-topic]")];
  const input = root.querySelector("#helpSearch");
  const clearButton = root.querySelector("#helpSearchClear");
  const status = root.querySelector("#helpSearchStatus");
  const results = root.querySelector("#helpResults");
  const coverage = root.querySelector("#coverage");
  const topicName = Object.fromEntries(topicLinks.map((b) => [b.dataset.helpTopic, b.textContent.trim()]));
  let index = null;
  let timer = 0;

  // In each group of questions, at most one answer is open: opening one
  // closes the one open before (closing it leaves all closed). Focus stays on
  // the question being used. Other disclosures, such as the coverage lists
  // and technical details, are independent.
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

  function markCurrent(id) {
    for (const link of topicLinks) {
      if (link.dataset.helpTopic === id) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    }
  }

  // Moves to a section: its heading takes focus (from a topic link or
  // another page), and it is marked current.
  function showTopic(id, { focus = false } = {}) {
    const section = sections.find((el) => el.dataset.topic === id);
    if (!section) return;
    markCurrent(id);
    const heading = section.querySelector("h2");
    if (focus) heading.focus({ preventScroll: true });
    section.scrollIntoView({ block: "start" });
  }

  // While reading, the topic of the section at the top of the window is
  // marked current.
  function followScroll() {
    if (root.hidden) return;
    let current = sections[0];
    for (const section of sections) if (section.getBoundingClientRect().top <= 120) current = section;
    // At the end of the page the last sections can't reach the top.
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) current = sections.at(-1);
    markCurrent(current.dataset.topic);
  }
  addEventListener("scroll", followScroll, { passive: true });

  // Each searchable item: a section, a question, a technical detail or a
  // coverage list. A section's text leaves out the items nested in it.
  function buildIndex() {
    return [...root.querySelectorAll(".help-main .help-item")].map((el) => {
      const titleEl = el.matches("details") ? el.querySelector(":scope > summary") : el.querySelector("h2");
      const title = (el.dataset.helpTitle || titleEl.textContent).replace(/\s+/g, " ").trim();
      const copy = el.cloneNode(true);
      copy.querySelectorAll(".help-item").forEach((n) => n.remove());
      // The title is matched on its own; a coverage list keeps its summary
      // (the language and construct count) in its text.
      if (!el.dataset.helpTitle) copy.querySelector(el.matches("details") ? ":scope > summary" : "h2").remove();
      const text = copy.textContent.replace(/\s+/g, " ").trim();
      const topic = el.closest("[data-topic]").dataset.topic;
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

  // Expands a question or detail, scrolls to it and puts focus on its
  // question or heading. The results stay, with this one marked.
  function openItem(el) {
    for (const button of results.querySelectorAll(".help-result")) {
      if (button.dataset.target === el.id) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    if (el.matches("details")) el.open = true;
    const target = el.matches("details") ? el.querySelector(":scope > summary") : el.querySelector("h2");
    el.classList.remove("is-found");
    void el.offsetWidth;
    el.classList.add("is-found");
    target.focus({ preventScroll: true });
    el.scrollIntoView({ block: "start" });
    markCurrent(el.closest("[data-topic]").dataset.topic);
  }

  function resetSearch() {
    input.value = "";
    renderResults();
  }

  for (const link of topicLinks) link.addEventListener("click", () => showTopic(link.dataset.helpTopic, { focus: true }));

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
  markCurrent(sections[0].dataset.topic);

  return {
    // Entering Help: the page heading takes focus; any search is kept from
    // the last visit.
    show() {
      root.querySelector("h1").focus();
      requestAnimationFrame(followScroll);
    },
    showTopic,
  };
}
