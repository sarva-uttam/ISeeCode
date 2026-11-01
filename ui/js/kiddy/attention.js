// Kiddy Mode: the lesson's attention layer. One translucent layer dims the
// page except Chat and the step's target(s), which stay at full brightness
// and are outlined; in the feature state a small tip is anchored to the
// target and points at it. The layer never takes a click (pointer-events:
// none) and nothing is made inert, so every control keeps working and focus
// is never trapped: dimming only suggests where to look. Nothing here
// changes opacity on any part of the page itself, so Chat is never dimmed
// with its surroundings.
//
// The lesson drives it (lessonEngine.js). clear() removes everything; it is
// called on pause, exit, finish, navigation and mode change. With forced
// colours the dimming is not drawn and the targets get a system-coloured
// outline instead.

import { TARGETS } from "./targets.js";
import { h } from "../views/render.js";

const SVG = "http://www.w3.org/2000/svg";
const PAD = 6;
const RADIUS = 12;

const visible = (el) => Boolean(el && !el.closest("[hidden]") && el.getClientRects().length);

function roundRect(x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  return `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
}

export function createAttention({ chat = "#learningPanel", onBackToChat = () => {} } = {}) {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "kattn-svg");
  svg.setAttribute("focusable", "false");
  const shade = document.createElementNS(SVG, "path");
  shade.setAttribute("class", "kattn-shade");
  shade.setAttribute("fill-rule", "evenodd");
  svg.append(shade);
  const layer = h("div", { class: "kattn", "aria-hidden": "true", hidden: true });
  layer.append(svg);

  const tipTitle = h("strong", { class: "ktip-title", id: "kiddyTipTitle" });
  const tipText = h("span", { class: "ktip-text", id: "kiddyTipText" });
  const tip = h(
    "div",
    { class: "ktip", id: "kiddyTip", role: "note", "aria-labelledby": "kiddyTipTitle", hidden: true },
    h("span", { class: "ktip-arrow", "aria-hidden": "true" }),
    h("p", { class: "ktip-body" }, tipTitle, " ", tipText),
    h(
      "div",
      { class: "ktip-actions" },
      h("button", { type: "button", class: "link-btn ktip-chat", text: "Back to Chat", onclick: () => onBackToChat() }),
      h("button", { type: "button", class: "link-btn ktip-close", text: "Hide tip", onclick: () => hideTip() })
    )
  );
  document.body.append(layer, tip);

  let current = null; // { state, targets: [ids], tutorial }
  let tipHidden = false;
  let marked = [];
  let frame = 0;
  let last = "";

  const elementsOf = (ids) => ids.map((id) => document.querySelector(TARGETS[id]?.selector)).filter(visible);

  function unmark() {
    for (const { el, describedBy } of marked) {
      el.classList.remove("kiddy-target", "kiddy-target--strong");
      if (describedBy === null) el.removeAttribute("aria-describedby");
      else el.setAttribute("aria-describedby", describedBy);
    }
    marked = [];
  }

  function mark() {
    unmark();
    if (!current || current.state === "conversation") return;
    const els = elementsOf(current.targets);
    els.forEach((el, i) => {
      const entry = { el, describedBy: el.getAttribute("aria-describedby") };
      marked.push(entry);
      el.classList.add("kiddy-target");
      if (current.state !== "action") el.classList.add("kiddy-target--strong");
      // The tip describes its first target for assistive technology.
      if (i === 0 && current.tutorial && !tipHidden) el.setAttribute("aria-describedby", [entry.describedBy, "kiddyTip"].filter(Boolean).join(" "));
    });
  }

  // Beside the target: below it if there is room, otherwise above, then to
  // a side; always inside the window. The arrow points at the target.
  function placeTip(target) {
    const r = target.getBoundingClientRect();
    const t = tip.getBoundingClientRect();
    const m = 12;
    let side = "below";
    let top = r.bottom + m;
    let left = Math.min(Math.max(m, r.left + r.width / 2 - t.width / 2), innerWidth - t.width - m);
    if (top + t.height > innerHeight - m) {
      if (r.top - m - t.height >= m) {
        side = "above";
        top = r.top - m - t.height;
      } else if (r.right + m + t.width <= innerWidth - m) {
        side = "right";
        left = r.right + m;
        top = Math.min(Math.max(m, r.top + m), innerHeight - t.height - m);
      } else {
        // A tall target with no room beside it: over its lower part.
        side = "inside";
        top = Math.min(Math.max(m, r.bottom - t.height - m), innerHeight - t.height - m);
      }
    }
    tip.dataset.side = side;
    tip.style.top = `${Math.round(top)}px`;
    tip.style.left = `${Math.round(left)}px`;
    const arrow = side === "right" ? Math.min(Math.max(14, r.top + r.height / 2 - top), t.height - 14) : Math.min(Math.max(14, r.left + r.width / 2 - left), t.width - 14);
    tip.style.setProperty("--ktip-arrow", `${Math.round(arrow)}px`);
  }

  function draw() {
    if (!current) return;
    const chatEl = document.querySelector(chat);
    const holes = [];
    if (visible(chatEl)) holes.push(chatEl.getBoundingClientRect());
    const els = current.state === "conversation" ? [] : elementsOf(current.targets);
    for (const el of els) {
      const r = el.getBoundingClientRect();
      // A target inside Chat is already bright.
      const inChat = chatEl && chatEl.contains(el);
      if (!inChat) holes.push(r);
    }
    const w = innerWidth;
    const hgt = innerHeight;
    const key = [w, hgt, ...holes.map((r) => [r.x, r.y, r.width, r.height].map(Math.round).join(","))].join("|") + `|${tip.hidden}`;
    if (key !== last) {
      last = key;
      svg.setAttribute("viewBox", `0 0 ${w} ${hgt}`);
      svg.setAttribute("width", w);
      svg.setAttribute("height", hgt);
      shade.setAttribute("d", `M0 0H${w}V${hgt}H0Z ` + holes.map((r) => roundRect(r.x - PAD, r.y - PAD, r.width + PAD * 2, r.height + PAD * 2, RADIUS)).join(" "));
      // The bright areas, for inspection (the browser tests read them).
      layer.dataset.holes = JSON.stringify(holes.map((r) => [r.left - PAD, r.top - PAD, r.right + PAD, r.bottom + PAD].map(Math.round)));
      for (const ring of svg.querySelectorAll(".kattn-ring")) ring.remove();
      els.forEach((el) => {
        const r = el.getBoundingClientRect();
        const ring = document.createElementNS(SVG, "path");
        ring.setAttribute("class", `kattn-ring${current.state === "action" ? " is-soft" : ""}`);
        ring.setAttribute("d", roundRect(r.x - PAD, r.y - PAD, r.width + PAD * 2, r.height + PAD * 2, RADIUS));
        svg.append(ring);
      });
    }
    if (!tip.hidden && els[0]) placeTip(els[0]);
  }

  // Positions follow the page (scrolling, resizing, the Output drawer
  // opening) for as long as the layer is shown.
  function tick() {
    frame = 0;
    if (!current) return;
    draw();
    frame = requestAnimationFrame(tick);
  }

  function showTipFor(tutorial) {
    const els = current && tutorial ? elementsOf(current.targets) : [];
    if (!els.length || tipHidden) {
      tip.hidden = true;
      return;
    }
    tipTitle.textContent = `${tutorial.title}:`;
    tipText.textContent = tutorial.text;
    tip.hidden = false;
  }

  function hideTip() {
    if (tip.hidden) return;
    tipHidden = true;
    tip.hidden = true;
    mark();
    last = "";
  }

  function scrollToTarget() {
    const [el] = current ? elementsOf(current.targets) : [];
    el?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }

  // Escape hides the tip; the lesson carries on. A menu or dialog that is
  // open handles its own Escape first.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || tip.hidden || event.defaultPrevented) return;
    if (document.querySelector("dialog[open], .menu:not([hidden]), .nav-dropdown:not([hidden])")) return;
    hideTip();
  });

  return {
    // state: conversation | feature | action | review; targets: TARGETS ids;
    // tutorial: { title, text } (feature only) or null.
    set({ state, targets = [], tutorial = null }) {
      current = { state, targets: state === "conversation" ? [] : targets, tutorial: state === "feature" ? tutorial : null };
      tipHidden = false;
      layer.hidden = false;
      last = "";
      showTipFor(current.tutorial);
      mark();
      if (state !== "conversation") scrollToTarget();
      draw();
      if (!frame) frame = requestAnimationFrame(tick);
    },
    clear() {
      current = null;
      layer.hidden = true;
      tip.hidden = true;
      unmark();
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      last = "";
    },
    // Read again: the tip comes back if this beat has one.
    showTip() {
      if (!current?.tutorial) return;
      tipHidden = false;
      showTipFor(current.tutorial);
      mark();
      last = "";
    },
    // Show me where: the target, scrolled into view, with its tip.
    reveal(tutorial) {
      if (!current) return;
      if (tutorial) current.tutorial = tutorial;
      tipHidden = false;
      showTipFor(current.tutorial);
      mark();
      scrollToTarget();
      last = "";
      draw();
    },
    hideTip,
    get shown() {
      return Boolean(current);
    },
  };
}
