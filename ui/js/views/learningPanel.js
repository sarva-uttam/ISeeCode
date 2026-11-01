// The learning panel has two levels:
//   live     — a short meaning of the construct at the caret, while typing
//   detailed — a fuller walkthrough of the whole source, built on Explain
// A detailed walkthrough belongs to one (revision, language) snapshot. Edits
// mark it stale; a language change discards it.

import { effectiveState } from "../analysis/analyze.js";
import { say } from "../catalogues/shared/text.js";
import { clear, h, paragraph, renderCode, renderSegments, STATE_LABELS } from "./render.js";
import { lessonTitle } from "../content/lessons/index.js";
import { kiddyPartWording, kiddyWording, sharedText } from "../kiddy/explanations.js";

// Kid mode (K3): the Kiddy wording first, always with its label ("Draft
// wording", or a fallback's own label such as "Not in Kiddy words yet"),
// then the standard explanation, still there under its own heading.
function kiddyBlock(wording, { id = null } = {}) {
  if (!wording) return null;
  return h(
    "div",
    { class: `kiddy-meaning${wording.fallback ? " is-fallback" : ""}`, dataset: { kiddy: wording.id } },
    h("span", { class: "kiddy-label", text: wording.label }),
    h("p", { class: "kiddy-text", id }, wording.parts.map((p) => (typeof p === "string" ? p : h("code", { class: "ref", text: p.code }))))
  );
}

function linesLabel(item) {
  return item.startLine === item.endLine ? `Line ${item.startLine}` : `Lines ${item.startLine}–${item.endLine}`;
}

function stateBadge(state) {
  return h("span", { class: `state-badge state-${state}`, text: STATE_LABELS[state] || state });
}

function partFor(result, tokenIndex) {
  return result.parts.findIndex((p) => p.tokens.includes(tokenIndex));
}

function componentList(result, { selected = -1, spot = -1, onSelect, compact = false }) {
  const list = h("ul", { class: `components${compact ? " is-compact" : ""}`, role: "list" });
  result.parts.forEach((p, index) => {
    const button = h(
      "button",
      {
        type: "button",
        // A long part (a long name or string) puts its name below it instead
        // of being broken up in the token column.
        class: `component role-${p.role}${p.text.length > 22 ? " is-long" : ""}${index === selected ? " is-selected" : ""}${index === spot ? " is-lesson-spot" : ""}`,
        "aria-pressed": index === selected ? "true" : "false",
        dataset: { tokens: p.tokens.join(","), part: String(index) },
        onclick: () => onSelect?.(index),
      },
      h("code", { class: `role-${p.role}`, text: p.text }),
      h("span", { class: "component-label", text: p.label }),
      index === spot ? h("span", { class: "sr-only", text: " (the lesson points here)" }) : null
    );
    list.append(h("li", {}, button));
  });
  return list;
}

function partDetail(p) {
  if (!p) return null;
  return h(
    "p",
    { class: "component-detail" },
    h("code", { class: `ref role-${p.role}`, text: p.text }),
    " ",
    h("strong", { text: p.label }),
    `: ${p.term}`
  );
}

function stateGuidance(state, result) {
  if (state === "incomplete" && result.pending) return result.pending;
  return result.quick;
}

// kiddy(): null in Normal; in Kid mode, the lesson context for the wording
// ({} outside a lesson).
export function createLearningPanel({ root, onExplain, onBackToLive, onOpenLesson, onShowConstruct, onLinkTokens, kiddy = () => null }) {
  const live = root.querySelector("#liveView");
  const detail = root.querySelector("#detailView");
  const detailBody = root.querySelector("#detailBody");
  const staleBanner = root.querySelector("#staleBanner");
  const detailMeta = root.querySelector("#detailMeta");
  let selectedPart = -1;
  // The stale notice's standard wording, as written in the page.
  const standardNotice = [...staleBanner.querySelector("span").childNodes].map((n) => n.cloneNode(true));
  let lastLive = null;
  let snapshot = null;
  let stale = false;

  // Hover/focus on any element carrying data-token(s) highlights the
  // matching tokens in the editor. A stale walkthrough's token numbers refer
  // to the earlier code, so it links nothing until Explain is pressed again.
  function linkHandler(event) {
    const el = event.target.closest("[data-token], [data-tokens]");
    if (!el || !root.contains(el) || (stale && detail.contains(el))) return onLinkTokens([]);
    const tokens = el.dataset.tokens ? el.dataset.tokens.split(",").map(Number) : [Number(el.dataset.token)];
    onLinkTokens(tokens);
  }
  root.addEventListener("pointerover", linkHandler);
  root.addEventListener("focusin", linkHandler);
  root.addEventListener("pointerleave", () => onLinkTokens([]));

  // Kid mode's wording for the stale notice; Explain again is unchanged.
  function wordNotice() {
    const notice = staleBanner.querySelector("span");
    if (kiddy()) notice.replaceChildren(sharedText("shared.stale"));
    else notice.replaceChildren(...standardNotice.map((n) => n.cloneNode(true)));
  }

  // --- Live ------------------------------------------------------------------

  function renderLive({ analysis, focusIndex, caretToken, spotTokens = null }) {
    const sameFocus = lastLive && lastLive.focusIndex === focusIndex && lastLive.revision === analysis;
    if (!sameFocus) selectedPart = -1;
    lastLive = { focusIndex, revision: analysis };
    clear(live);
    const kid = kiddy();

    if (analysis.isEmpty) {
      if (kid) live.append(kiddyBlock(kiddyWording(analysis, -1, kid)));
      live.append(h("p", { class: "live-empty", text: "Meaning follows the line your cursor is on: as you type, it explains that line." }));
      return;
    }

    if (focusIndex === -1) {
      live.append(
        h("h3", { class: "live-title", text: "Blank line" }),
        h("p", { text: "A blank line separates parts of the code to make it easier to read. Move the cursor to a line with code to see its meaning." })
      );
      return;
    }

    const result = analysis.results[focusIndex];
    const state = effectiveState(analysis, focusIndex, focusIndex);
    const caretPart = partFor(result, caretToken);
    // A lesson step pointing at a part (K3): that part, unless the learner
    // chose or is on another.
    const spotPart = spotTokens ? result.parts.findIndex((p) => p.tokens.some((i) => spotTokens.includes(i))) : -1;
    const shown = selectedPart >= 0 ? selectedPart : caretPart >= 0 ? caretPart : spotPart;
    const meaning = paragraph(stateGuidance(state, result), { class: "live-meaning", id: "liveMeaning" });

    live.append(
      h(
        "div",
        { class: "live-head" },
        h("span", { class: "live-lines", text: linesLabel(result.item) }),
        result.entry ? h("span", { class: "live-construct", text: result.entry.title }) : null,
        stateBadge(state)
      ),
      h("pre", { class: "live-code" }, h("code", {}, renderCode(analysis, result.item.start, result.item.end, { highlightTokens: new Set(caretToken >= 0 ? [caretToken] : []) }))),
      kid ? kiddyBlock(kiddyWording(analysis, focusIndex, { focusIndex, ...kid })) : null,
      kid ? h("div", { class: "kiddy-standard" }, h("p", { class: "kiddy-standard-label", text: "Standard explanation" }), meaning) : meaning
    );
    if (result.parts.length) {
      live.append(
        h("h3", { class: "live-subhead", text: result.item.startLine === result.item.endLine ? "Parts of this line" : "Parts of these lines" }),
        componentList(result, {
          selected: shown,
          compact: true,
          spot: spotPart,
          onSelect: (index) => {
            selectedPart = selectedPart === index ? -1 : index;
            renderLive({ analysis, focusIndex, caretToken, spotTokens });
            live.querySelector(`[data-part="${index}"]`)?.focus();
          },
        })
      );
      const detailNode = partDetail(result.parts[shown]);
      if (kid && shown >= 0) live.append(kiddyBlock(kiddyPartWording(analysis, focusIndex, shown, kid)));
      if (detailNode) live.append(detailNode);
    }
    if (state === "unsupported") {
      live.append(h("p", { class: "muted small", text: "Help lists what ISeeCode explains in each language." }));
    }
    if (result.coverageNote) live.append(h("p", { class: "muted small", text: "This form is only briefly covered so far." }));
    live.append(h("p", { class: "live-hint muted small", text: "For a walkthrough of all your code, press Explain (Ctrl+Enter)." }));
  }

  // --- Detailed --------------------------------------------------------------

  function overview(analysis) {
    const counts = { recognized: 0, incomplete: 0, malformed: 0, unsupported: 0 };
    const titles = new Map();
    analysis.results.forEach((r, i) => {
      counts[effectiveState(analysis, i, -2)] += 1;
      if (r.entry && r.item.kind !== "close" && r.entry.id.split(".").pop() !== "comment") {
        titles.set(r.entry.title, (titles.get(r.entry.title) || 0) + 1);
      }
    });
    const total = analysis.results.length;
    const items = [...titles.entries()].map(([title, n]) => (n > 1 ? `${title} ×${n}` : title));
    const section = h("section", { class: "detail-section", "aria-labelledby": "ovTitle" }, h("h3", { id: "ovTitle", text: "Overview" }));
    section.append(
      h("p", { text: `This ${analysis.languageLabel} code has ${total} construct${total === 1 ? "" : "s"} (statements, block parts and comments) across ${analysis.lineStarts.length} line${analysis.lineStarts.length === 1 ? "" : "s"}.` })
    );
    if (items.length) section.append(h("p", {}, "It contains: ", items.join(", "), "."));
    const notes = [];
    if (counts.incomplete) notes.push(`${counts.incomplete} still being written`);
    if (counts.malformed) notes.push(`${counts.malformed} to check`);
    if (counts.unsupported) notes.push(`${counts.unsupported} not covered yet`);
    if (notes.length) section.append(h("p", { class: "muted", text: `Needs attention: ${notes.join(", ")}. They are listed at the end.` }));
    if (kiddy()) section.append(h("p", { class: "kiddy-not-run", text: sharedText("shared.explain-does-not-run") }));
    section.append(h("p", { class: "muted small", text: "Nothing has been run: Explain reads the code without running it, so this walkthrough shows no printed output and no values from a run." }));
    return section;
  }

  function disclosure(summary, ...content) {
    const filtered = content.flat().filter(Boolean);
    if (!filtered.length) return null;
    return h("details", { class: "disclosure" }, h("summary", { text: summary }), ...filtered);
  }

  function componentsTable(result) {
    if (!result.parts.length) return null;
    const rows = result.parts.map((p) =>
      h(
        "tr",
        { dataset: { tokens: p.tokens.join(",") }, tabindex: "0" },
        // Short parts stay on one line; long ones (strings, comments) may wrap.
        h("td", { class: p.text.length > 16 ? "part-long" : null }, h("code", { class: `ref role-${p.role}`, text: p.text })),
        h("td", { text: p.label }),
        h("td", { text: p.term })
      )
    );
    return h(
      "table",
      { class: "components-table" },
      h("caption", { class: "sr-only", text: "Components of this construct" }),
      h("thead", {}, h("tr", {}, h("th", { scope: "col", text: "Part" }), h("th", { scope: "col", text: "Name" }), h("th", { scope: "col", text: "Role here" }))),
      h("tbody", {}, rows)
    );
  }

  function blockEndNote(analysis, index) {
    // Python has no closing delimiter: say where an indented block ends.
    if (analysis.languageId !== "python") return null;
    const result = analysis.results[index];
    const next = analysis.results[index + 1];
    const notes = [];
    const nextDepth = next ? next.item.depth : 0;
    let parentId = result.item.parent;
    let depth = result.item.depth;
    while (depth > nextDepth && parentId !== null && parentId !== undefined) {
      const header = analysis.items[parentId];
      const headerResult = analysis.results[parentId];
      const what = headerResult?.entry ? headerResult.entry.title : "block";
      notes.push(h("p", { class: "block-end muted small" }, renderSegments(say`End of the indented block of the ${what} on line ${header.startLine}.`)));
      parentId = header.parent;
      depth -= 1;
    }
    return notes;
  }

  function blankLinesBetween(analysis, prevEndLine, nextStartLine) {
    const blank = [];
    for (let line = prevEndLine + 1; line < nextStartLine; line += 1) {
      const start = analysis.lineStarts[line - 1];
      const end = line < analysis.lineStarts.length ? analysis.lineStarts[line] - 1 : analysis.source.length;
      if (!analysis.source.slice(start, end).trim()) blank.push(line);
    }
    if (!blank.length) return null;
    const label = blank.length === 1 ? `Blank line ${blank[0]}` : `Blank lines ${blank[0]}–${blank[blank.length - 1]}`;
    return h("li", { class: "walk-blank", text: `${label}: space that separates parts of the code for readability.` });
  }

  function constructCard(analysis, index, focusIndex) {
    const result = analysis.results[index];
    const state = effectiveState(analysis, index, focusIndex);
    const isFocus = index === focusIndex;
    const entry = result.entry;
    const lessonLinks = (entry?.lessonRefs || []).map((id) =>
      h("button", { type: "button", class: "link-btn", onclick: () => onOpenLesson(id), text: `Lesson: ${lessonTitle(id, analysis.languageId)}` })
    );

    const kid = kiddy();
    const quick = paragraph(state === "incomplete" && result.pending ? result.pending : result.quick, { class: "walk-quick" });
    const body = [
      kid ? kiddyBlock(kiddyWording(analysis, index, { focusIndex, ...kid })) : null,
      kid ? h("div", { class: "kiddy-standard" }, h("p", { class: "kiddy-standard-label", text: "Standard explanation" }), quick) : quick,
      disclosure("What each part is called", componentsTable(result)),
      disclosure(
        "How it fits together",
        result.whole?.length ? paragraph(result.whole) : null,
        (result.details || []).map((d) => paragraph(d))
      ),
      entry ? disclosure("Theory and example", entry.theory.map((t) => paragraph(t)), h("pre", { class: "example-code" }, h("code", { text: entry.example.code })), entry.example.note ? h("p", { class: "muted small", text: entry.example.note }) : null) : null,
      entry && entry.commonMistakes.length
        ? disclosure("Common mistakes", h("ul", {}, entry.commonMistakes.map((m) => h("li", {}, renderSegments(m.mistake), " ", h("span", { class: "muted" }, renderSegments(m.hint))))))
        : null,
      lessonLinks.length ? h("div", { class: "lesson-links" }, lessonLinks) : null,
    ].filter(Boolean);

    const card = h(
      "li",
      { class: `walk-item state-${state}${isFocus ? " is-focus" : ""}`, id: `walk-${index}`, "aria-current": isFocus ? "true" : null },
      h(
        "div",
        { class: "walk-head" },
        h("button", {
          type: "button",
          class: "link-btn walk-lines",
          text: linesLabel(result.item),
          title: "Show in the editor",
          onclick: () => {
            // After an edit these lines may hold different code.
            if (stale) {
              staleBanner.querySelector("button")?.focus();
              return;
            }
            onShowConstruct(result.item);
          },
        }),
        h("span", { class: "walk-title", text: entry ? entry.title : "Not covered yet" }),
        stateBadge(state),
        isFocus ? h("span", { class: "here-badge", text: "You are here" }) : null
      ),
      h("pre", { class: "walk-code" }, h("code", {}, renderCode(analysis, result.item.start, result.item.end))),
      ...body
    );
    if (isFocus) card.querySelectorAll("details").forEach((d, i) => { if (i < 2) d.open = true; });
    return card;
  }

  function attentionSection(analysis, focusIndex) {
    const flagged = analysis.results
      .map((r, i) => ({ r, i, state: effectiveState(analysis, i, focusIndex) }))
      .filter(({ state }) => state !== "recognized");
    if (!flagged.length) return null;
    return h(
      "section",
      { class: "detail-section", "aria-labelledby": "attTitle" },
      h("h3", { id: "attTitle", text: "Needs attention or not covered yet" }),
      h(
        "ul",
        {},
        flagged.map(({ r, i, state }) =>
          h("li", {}, h("a", { href: `#walk-${i}`, text: linesLabel(r.item) }), ": ", stateBadge(state), " ", renderSegments(state === "incomplete" && r.pending ? r.pending : r.quick))
        )
      ),
      h("p", { class: "muted small", text: "“Not covered yet” means ISeeCode can't explain that form in detail; it is not a verdict that the code is wrong." })
    );
  }

  function buildDetailed({ analysis, focusIndex, key }) {
    snapshot = key;
    stale = false;
    clear(detailBody);
    detailMeta.textContent = `${analysis.languageLabel} · explained from the code as it was when you pressed Explain`;
    staleBanner.hidden = true;
    wordNotice();
    detail.removeAttribute("data-stale");

    if (analysis.isEmpty) {
      if (kiddy()) detailBody.append(kiddyBlock(kiddyWording(analysis, -1, kiddy())));
      detailBody.append(h("p", { text: "There is no code to explain yet. Write some code, then press Explain." }));
      return;
    }
    detailBody.append(overview(analysis));
    const walk = h("ol", { class: "walkthrough", "aria-label": "Walkthrough in source order" });
    let prevEnd = 0;
    analysis.results.forEach((result, index) => {
      const blank = blankLinesBetween(analysis, prevEnd, result.item.startLine);
      if (blank) walk.append(blank);
      walk.append(constructCard(analysis, index, focusIndex));
      const ends = blockEndNote(analysis, index);
      if (ends && ends.length) walk.append(h("li", { class: "walk-blank" }, ends));
      prevEnd = result.item.endLine;
    });
    detailBody.append(h("section", { class: "detail-section", "aria-labelledby": "walkTitle" }, h("h3", { id: "walkTitle", text: "Walkthrough" }), walk));
    const attention = attentionSection(analysis, focusIndex);
    if (attention) detailBody.append(attention);
    detailBody.querySelector(".walk-item.is-focus")?.scrollIntoView({ block: "nearest" });
  }

  function markStale(isStale) {
    if (!snapshot) return;
    stale = isStale;
    if (isStale) onLinkTokens([]);
    for (const button of detailBody.querySelectorAll(".walk-lines")) button.setAttribute("aria-disabled", String(isStale));
    staleBanner.hidden = !isStale;
    wordNotice();
    if (isStale) detail.setAttribute("data-stale", "true");
    else detail.removeAttribute("data-stale");
  }

  // A walkthrough from another language must not stay on screen: it would
  // teach the current code with the wrong language's rules.
  function discard() {
    snapshot = null;
    stale = false;
    clear(detailBody);
    detailMeta.textContent = "";
    staleBanner.hidden = true;
    detail.removeAttribute("data-stale");
  }

  // The Walkthrough tab before the first Explain: what it will hold and the
  // button that builds it. Nothing is built until the learner presses it.
  function showPlaceholder() {
    if (snapshot) return;
    clear(detailBody);
    detailMeta.textContent = "";
    detailBody.append(
      h(
        "div",
        { class: "panel-empty" },
        h("p", { class: "panel-empty-title", text: "No walkthrough yet" }),
        h("p", { text: "Explain reads all of your code and writes a step-by-step walkthrough: what each part is called, how it fits together, theory and common mistakes. It doesn't run the code." }),
        h("button", { type: "button", class: "primary-btn", id: "walkExplainBtn", onclick: () => onExplain(), text: "Explain code" })
      )
    );
  }

  root.querySelector("#explainAgainBtn")?.addEventListener("click", onExplain);
  root.querySelector("#backToLiveBtn")?.addEventListener("click", onBackToLive);

  return {
    renderLive,
    buildDetailed,
    showPlaceholder,
    markStale,
    discard,
    get snapshot() {
      return snapshot;
    },
  };
}
