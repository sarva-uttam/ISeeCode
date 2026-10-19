// Primary navigation: Lessons · Help · Profile, a "More" disclosure beside
// Help (About · Privacy · Terms), and at the right the Languages menu and
// Settings, all using the same view switching and URLs (FRONTEND-FINAL-A).
// Languages is a menu (it selects; it is not a page). The others show a view
// in place of the workspace; the workspace stays in the DOM so the editor
// keeps its text, caret and scroll.

import { LANGUAGES } from "../catalogues/index.js";
import { clear, h } from "./render.js";
import { createMenuButton } from "./menu.js";

export function createNavigation({ onLanguage, onView, onLeave = () => {}, getLanguageId }) {
  const button = document.getElementById("languagesBtn");
  const menu = document.getElementById("languagesMenu");
  const navButtons = [...document.querySelectorAll("[data-nav-view]")];
  const views = [...document.querySelectorAll("[data-view]")];
  let current = "workspace";

  function renderMenu() {
    clear(menu);
    const selected = getLanguageId();
    for (const language of LANGUAGES) {
      const item = h(
        "button",
        {
          type: "button",
          role: "menuitemradio",
          "aria-checked": String(language.id === selected),
          class: "language-option",
          dataset: { language: language.id },
          onclick: () => {
            languages.close();
            onLanguage(language.id);
            button.focus();
          },
        },
        h("span", { class: "language-swatch", "aria-hidden": "true" }),
        h("span", { text: language.label }),
        language.id === selected ? h("span", { class: "sr-only", text: "(selected)" }) : null
      );
      menu.append(item);
    }
  }

  const languages = createMenuButton({
    button,
    menu,
    itemSelector: ".language-option",
    onOpen: renderMenu,
    initialItem: (items) => items.find((el) => el.getAttribute("aria-checked") === "true"),
  });

  // "More" beside Help: a disclosure with three links (not a menu).
  const moreButton = document.getElementById("moreInfoBtn");
  const morePanel = document.getElementById("moreInfo");
  function setMore(open, { focusButton = false } = {}) {
    morePanel.hidden = !open;
    moreButton.setAttribute("aria-expanded", String(open));
    if (focusButton) moreButton.focus();
  }
  moreButton?.addEventListener("click", () => setMore(morePanel.hidden));
  morePanel?.addEventListener("keydown", (event) => {
    if (event.key === "Escape") setMore(false, { focusButton: true });
  });
  moreButton?.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !morePanel.hidden) setMore(false);
  });
  morePanel?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setMore(false);
  });
  document.addEventListener("pointerdown", (event) => {
    if (morePanel && !morePanel.hidden && !morePanel.contains(event.target) && !moreButton.contains(event.target)) setMore(false);
  });
  document.addEventListener("focusin", (event) => {
    if (morePanel && !morePanel.hidden && !morePanel.contains(event.target) && event.target !== moreButton) setMore(false);
  });

  // Routing: every view except the workspace has a URL (#/help, #/privacy,
  // …) so pages can be linked, reloaded and reached with Back/Forward. Hash
  // URLs need no server configuration. Other hashes (such as the skip link's
  // #codeInput) are not routes and are ignored.
  const ROUTES = new Set(views.map((el) => el.dataset.view).filter((v) => v !== "workspace"));
  const TITLES = { workspace: "ISeeCode", lessons: "Lessons", help: "Help", profile: "Profile", settings: "Settings", about: "About", privacy: "Privacy", terms: "Terms of use" };
  const routeLinks = [...document.querySelectorAll("[data-route-link]")];

  function routeFromHash(hash = location.hash) {
    const match = /^#\/([a-z]+)$/.exec(hash);
    if (match && ROUTES.has(match[1])) return match[1];
    return hash === "" || hash === "#" || hash === "#/" ? "workspace" : null;
  }

  function urlFor(view) {
    return view === "workspace" ? location.pathname + location.search : `#/${view}`;
  }

  // history: "push" (a user action), "replace" or "none" (already there).
  function show(view, { history: mode = "push" } = {}) {
    // Before anything is hidden: a hidden textarea reports scrollTop 0.
    onLeave(current, view);
    current = view;
    document.body.dataset.currentView = view;
    document.title = view === "workspace" ? TITLES.workspace : `${TITLES[view] || view} · ISeeCode`;
    for (const el of views) el.hidden = el.dataset.view !== view;
    for (const nav of [...navButtons, ...routeLinks]) {
      const target = nav.dataset.navView || nav.dataset.routeLink;
      if (target === view) nav.setAttribute("aria-current", "page");
      else nav.removeAttribute("aria-current");
    }
    if (mode !== "none" && routeFromHash() !== view) {
      if (mode === "replace") history.replaceState(null, "", urlFor(view));
      else history.pushState(null, "", urlFor(view));
    }
    onView(view);
    // Pages without their own focus handling start reading at the heading.
    if (["about", "privacy", "terms"].includes(view)) {
      window.scrollTo(0, 0);
      document.querySelector(`[data-view="${view}"] h1`)?.focus();
    }
  }

  for (const nav of navButtons) {
    nav.addEventListener("click", () => show(current === nav.dataset.navView ? "workspace" : nav.dataset.navView));
  }

  // Links (#/privacy), Back/Forward and edited URLs all arrive here.
  function followUrl() {
    const view = routeFromHash();
    if (view && view !== current) show(view, { history: "none" });
    // A route-like URL that names no view goes back to the editor.
    else if (!view && location.hash.startsWith("#/")) show("workspace", { history: "replace" });
  }
  window.addEventListener("popstate", followUrl);
  window.addEventListener("hashchange", followUrl);

  // Called once the app is ready: open the view named in the URL.
  function start() {
    const view = routeFromHash();
    if (view && view !== "workspace") show(view, { history: "none" });
    else if (location.hash.startsWith("#/")) history.replaceState(null, "", urlFor("workspace"));
  }

  return { show, close: () => languages.close(), start, get current() { return current; } };
}
