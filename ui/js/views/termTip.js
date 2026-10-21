// Terminology tips (R5.4): one small tooltip shared by every lesson figure.
// A token that has a name in the lesson or the catalogue shows it on hover
// and on keyboard focus ("Type — whole numbers"); the figure decides what a
// click selects. The tip never takes focus or pointer events, sits over the
// page (no layout moves), stays inside the window, and is linked to the
// focused token with aria-describedby so it is read once, as a description.
// Escape hides it. The tip only repeats what the figure already shows in
// words, so nothing depends on hovering.

const TIP_ID = "termTip";
let tip = null;
let owner = null;

function element() {
  if (tip) return tip;
  tip = document.createElement("div");
  tip.id = TIP_ID;
  tip.className = "term-tip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  document.body.append(tip);
  return tip;
}

// Shows the tip for this element, under it (or above it when there is no
// room below), clamped to the window.
export function showTip(target, text) {
  const el = element();
  if (owner && owner !== target) owner.removeAttribute("aria-describedby");
  owner = target;
  el.textContent = text;
  el.hidden = false;
  target.setAttribute("aria-describedby", TIP_ID);
  const r = target.getBoundingClientRect();
  const t = el.getBoundingClientRect();
  const margin = 8;
  const left = Math.min(Math.max(margin, r.left + r.width / 2 - t.width / 2), innerWidth - t.width - margin);
  const below = r.bottom + 6;
  const top = below + t.height > innerHeight - margin ? Math.max(margin, r.top - t.height - 6) : below;
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

export function hideTip(target = null) {
  if (!tip || (target && target !== owner)) return false;
  const shown = !tip.hidden;
  tip.hidden = true;
  owner?.removeAttribute("aria-describedby");
  owner = null;
  return shown;
}

// Wires the tips for one container. tokens: the elements with a term;
// describe(el) gives the tip's text. Pointer hover and keyboard focus show
// it; leaving, blur and Escape hide it. Arrow keys, Home and End move focus
// between the tokens (one Tab stop for all of them).
export function attachTermTips(container, { tokens, describe }) {
  tokens.forEach((el, i) => {
    el.tabIndex = i === 0 ? 0 : -1;
    el.addEventListener("pointerenter", () => showTip(el, describe(el)));
    el.addEventListener("pointerleave", () => {
      if (document.activeElement !== el) hideTip(el);
    });
    el.addEventListener("focus", () => showTip(el, describe(el)));
    el.addEventListener("blur", () => hideTip(el));
  });
  container.addEventListener("keydown", (event) => {
    const at = tokens.indexOf(document.activeElement);
    if (at < 0) return;
    const next = { ArrowRight: at + 1, ArrowLeft: at - 1, Home: 0, End: tokens.length - 1 }[event.key];
    if (next === undefined || next < 0 || next >= tokens.length) return;
    event.preventDefault();
    tokens[at].tabIndex = -1;
    tokens[next].tabIndex = 0;
    tokens[next].focus();
  });
}

// Scrolling or resizing moves tokens away from a tip that was placed for
// them; hide it rather than leave it floating elsewhere.
addEventListener("scroll", () => hideTip(), { passive: true, capture: true });
addEventListener("resize", () => hideTip());
