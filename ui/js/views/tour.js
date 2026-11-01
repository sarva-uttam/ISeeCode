// Tutorial of the workspace (R5.4 "Quick tour", renamed). A short,
// replayable walk through the real controls: one note at a time beside its
// control, with Back, Next, Close, a step count, keyboard operation and
// Escape. A spotlight dims the rest of the page and leaves the control
// clear; while the tutorial is open, the rest of the page is inert (no step
// asks for anything to be used), so only the note's buttons respond.
//
// The tour only points: it never changes code, inserts an example, runs a
// program, downloads a runtime, clears input, changes the language or
// discards a result. Steps follow the current interface: C++ gets a note
// that execution isn't available (no Run or Program input steps), and a
// control that isn't shown is skipped.
//
// First visit to the workspace: a small offer (Start tutorial / Not now) that never takes focus and never starts by itself.
// Answering it is the only thing stored (storage.saveTourOffer); if storage
// is blocked the offer is simply answered for this page only.

import { getLanguage, runAvailability } from "../catalogues/index.js";
import { interactiveInputSupported } from "../run/runtimeManifest.js";
import { h } from "./render.js";

const visible = (el) => Boolean(el && !el.closest("[hidden]") && el.getClientRects().length);

// The steps for the active document's language, in order.
function stepsFor(languageId) {
  const run = runAvailability(languageId);
  const label = getLanguage(languageId).label;
  const input = run.available && run.runtime.stdin;
  const interactive = Boolean(input && run.runtime.id === "pyodide" && interactiveInputSupported());
  return [
    { target: "#navLanguagesBtn", title: "Languages", text: `This document is explained as ${label}, as its tab shows. Choose another language here to open a document in it; your code stays where it is.` },
    { target: ".doc-strip", title: "Documents", text: "Each tab is a separate document with its own code and language. The tabs are not linked to each other." },
    { target: "#editorRoot", title: "Editor", text: "Write your code here. For an example to start from, choose a lesson and press Try it." },
    { target: "#liveTab", title: "Live meaning", text: "Explains the line your cursor is on, as you type." },
    { target: "#explainBtn", title: "Explain", text: "Writes a walkthrough of all your code. It reads the code but doesn't run it." },
    run.available
      ? { target: "#runBtn", title: "Run and Output", text: "Runs the program and shows what it prints in Output, below the editor." }
      : { target: "#runUnavailable", title: "Running code", text: `${label} can't be run yet. Explain and Live meaning work as usual.` },
    // INTERACTIVE-INPUT: Python asks in Output while it runs (with JSPI);
    // C# reads input typed before Run.
    input && interactive
      ? { target: [".drawer-head", "#outputDrawer"], title: "Answering questions", text: "When a Python program asks a question, type your answer in Output and press Enter. To give all the input at once instead, use Provide input before running." }
      : input
        ? { target: ["#programInputToggle", "#programInput"], title: "Program input", text: `${label} programs read input you type here before pressing Run.` }
        : null,
    { target: "#saveBtn", title: "Save and Download", text: "Save keeps a named copy in this browser, listed in Profile. File, then Download code, saves the code as a file on your device." },
    { target: ".primary-nav", title: "Lessons and Help", text: "Lessons teach one idea at a time. Help answers common questions. The Tutorial button starts this tour again." },
  ].filter(Boolean);
}

// onStart, onClose: told when the tutorial opens and closes (Kid mode's
// lesson pauses for it).
export function createTour({ root, storage, getLanguageId, isWorkspace, onStart = () => {}, onClose = () => {} }) {
  const button = document.getElementById("tourBtn");
  const offer = document.getElementById("tourOffer");
  let answered = storage.loadTourOffer();
  // Kid mode's lesson offer or lesson is showing: the offer waits, unanswered.
  let suppressed = false;
  let steps = [];
  let at = -1;
  let target = null;
  let returnTo = null;

  const pop = h(
    "div",
    { class: "tour-pop", role: "dialog", "aria-modal": "true", "aria-labelledby": "tourTitle", "aria-describedby": "tourText", hidden: true },
    h("p", { class: "tour-count", id: "tourCount" }),
    h("h2", { class: "tour-title", id: "tourTitle", tabindex: "-1" }),
    h("p", { class: "tour-text", id: "tourText" }),
    h(
      "div",
      { class: "tour-actions" },
      h("button", { type: "button", class: "secondary-btn", id: "tourBack", onclick: () => go(-1), text: "Back" }),
      h("button", { type: "button", class: "primary-btn", id: "tourNext", onclick: () => go(1), text: "Next" }),
      h("button", { type: "button", class: "link-btn tour-close", id: "tourClose", onclick: () => close(), text: "Close tutorial" })
    )
  );
  // The spotlight: a clear frame round the control, the rest dimmed by its
  // shadow. A transparent layer under the note takes stray clicks, so
  // nothing under the dimming is used by accident.
  const shade = h("div", { class: "tour-shade", "aria-hidden": "true", hidden: true }, h("div", { class: "tour-spot" }));
  const spot = shade.firstChild;
  root.append(shade, pop);
  // Everything else on the page, made inert while the tutorial is open.
  let inerted = [];

  function setPageInert(on) {
    if (on) {
      inerted = [...root.children].filter((el) => el !== pop && el !== shade && !el.inert && el.tagName !== "SCRIPT");
      for (const el of inerted) el.inert = true;
    } else {
      for (const el of inerted) el.inert = false;
      inerted = [];
    }
  }

  function answer(value) {
    answered = value;
    storage.saveTourOffer(value);
    offer.hidden = true;
  }

  // The element for a step, if it is shown now.
  function elementOf(step) {
    for (const selector of [].concat(step.target)) {
      const el = document.querySelector(selector);
      if (visible(el)) return el;
    }
    return null;
  }

  // Beside the target: below it if there is room, otherwise above it, then
  // to its side; always inside the window and never over the target.
  function place() {
    if (!target) return;
    const r = target.getBoundingClientRect();
    const pad = 6;
    spot.style.left = `${Math.round(r.left - pad)}px`;
    spot.style.top = `${Math.round(r.top - pad)}px`;
    spot.style.width = `${Math.round(r.width + pad * 2)}px`;
    spot.style.height = `${Math.round(r.height + pad * 2)}px`;
    const p = pop.getBoundingClientRect();
    const margin = 12;
    const fitsBelow = r.bottom + margin + p.height <= innerHeight - margin;
    const fitsAbove = r.top - margin - p.height >= margin;
    let top;
    let left = Math.min(Math.max(margin, r.left), innerWidth - p.width - margin);
    if (fitsBelow) top = r.bottom + margin;
    else if (fitsAbove) top = r.top - margin - p.height;
    else {
      // A tall target (the editor): beside it; with no room beside it (a
      // narrow window), over its lower edge, where it covers the least.
      top = Math.min(Math.max(margin, r.top + margin), innerHeight - p.height - margin);
      const right = r.right + margin + p.width <= innerWidth - margin;
      const leftSide = r.left - margin - p.width >= margin;
      if (right) left = r.right + margin;
      else if (leftSide) left = r.left - margin - p.width;
      else top = innerHeight - p.height - margin;
    }
    pop.style.top = `${Math.round(top)}px`;
    pop.style.left = `${Math.round(left)}px`;
  }

  // focusTitle: when the tour starts; afterwards focus stays on the button
  // being used (moving to Next if Back becomes unavailable).
  function show(index, direction = 1, { focusTitle = false } = {}) {
    // Skip a control that isn't shown (missing, hidden or another layout).
    let i = index;
    while (i >= 0 && i < steps.length && !elementOf(steps[i])) i += direction;
    if (i < 0 || i >= steps.length) return direction > 0 ? close() : show(index + 1, 1);
    target?.classList.remove("tour-target");
    at = i;
    target = elementOf(steps[i]);
    target.classList.add("tour-target");
    target.scrollIntoView?.({ block: "nearest" });
    pop.querySelector("#tourCount").textContent = `Step ${i + 1} of ${steps.length}`;
    pop.querySelector("#tourTitle").textContent = steps[i].title;
    pop.querySelector("#tourText").textContent = steps[i].text;
    pop.querySelector("#tourBack").disabled = i === 0;
    pop.querySelector("#tourNext").textContent = i === steps.length - 1 ? "Done" : "Next";
    pop.hidden = false;
    if (shade.hidden) {
      shade.hidden = false;
      setPageInert(true);
    }
    place();
    if (focusTitle) pop.querySelector("#tourTitle").focus({ preventScroll: true });
    else if (document.activeElement?.disabled || !pop.contains(document.activeElement)) pop.querySelector("#tourNext").focus({ preventScroll: true });
  }

  function go(delta) {
    if (at + delta >= steps.length) return close();
    show(at + delta, delta);
  }

  function start() {
    if (!isWorkspace()) return;
    if (answered !== "taken") answer("taken");
    offer.hidden = true;
    returnTo = document.activeElement && document.activeElement !== document.body && !offer.contains(document.activeElement) ? document.activeElement : button;
    steps = stepsFor(getLanguageId());
    onStart();
    show(0, 1, { focusTitle: true });
  }

  // Closing returns focus to what started the tutorial (the Tutorial button
  // when the offer started it, since the offer has gone). quiet: leaving the
  // workspace, where focus belongs to the next view.
  function close({ quiet = false } = {}) {
    if (pop.hidden) return;
    pop.hidden = true;
    shade.hidden = true;
    setPageInert(false);
    target?.classList.remove("tour-target");
    target = null;
    at = -1;
    if (!quiet) (visible(returnTo) ? returnTo : button).focus();
    onClose();
  }

  button.addEventListener("click", () => (pop.hidden ? start() : close()));
  offer.querySelector("#tourStartBtn").addEventListener("click", start);
  offer.querySelector("#tourLaterBtn").addEventListener("click", () => {
    answer("dismissed");
    button.focus();
  });
  pop.addEventListener("keydown", (event) => {
    // Tab and Shift+Tab go round the note's buttons (the page is inert).
    if (event.key === "Tab") {
      const stops = [...pop.querySelectorAll("button:not([disabled])")];
      const at = stops.indexOf(document.activeElement);
      if (event.shiftKey ? at <= 0 : at === stops.length - 1) {
        event.preventDefault();
        stops.at(event.shiftKey ? -1 : 0).focus();
      }
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowRight" && !event.target.matches("button")) go(1);
    else if (event.key === "ArrowLeft" && !event.target.matches("button") && at > 0) go(-1);
  });
  // Escape anywhere while the tour is open closes it, unless something else
  // (a menu, a dialog) handles Escape first.
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !pop.hidden && !event.defaultPrevented && !document.querySelector("dialog[open], .menu:not([hidden])")) close();
  });
  addEventListener("resize", () => place());
  addEventListener("scroll", () => place(), { passive: true, capture: true });

  return {
    start,
    close,
    get open() {
      return !pop.hidden;
    },
    // Entering the workspace: the offer, until it has been answered. It
    // takes no focus, so typing carries on undisturbed.
    showOffer() {
      offer.hidden = Boolean(answered) || suppressed;
    },
    // Hides the offer without answering it, or shows it again.
    setSuppressed(on) {
      suppressed = on;
      if (on) offer.hidden = true;
      else if (isWorkspace()) offer.hidden = Boolean(answered);
    },
    // Leaving the workspace closes the tour and hides the offer.
    leave() {
      close({ quiet: true });
      offer.hidden = true;
    },
    // The language changed: the steps follow it.
    refresh() {
      if (pop.hidden) return;
      const title = steps[at]?.title;
      steps = stepsFor(getLanguageId());
      const same = steps.findIndex((s) => s.title === title);
      show(same >= 0 ? same : Math.min(at, steps.length - 1));
    },
  };
}
