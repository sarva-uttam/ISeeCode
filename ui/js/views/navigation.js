// Primary navigation (R1): the logo and Workspace · Lessons · Help, and at
// the right the language menu, Settings and Profile, all using the same view
// switching and URLs. The language control is a menu (it selects; it is not
// a page). The others show a view in place of the workspace; the workspace
// stays in the DOM so the editor keeps its text, caret and scroll. The logo
// goes Home (R5), which is the site's root URL; About, Privacy and Terms are
// linked from Home only (R5.3).

import { LANGUAGES } from "../catalogues/index.js";
import { clear, h } from "./render.js";
import { createMenuButton } from "./menu.js";

export function createNavigation({ onLanguage, onView, onLeave = () => {}, getLanguageId }) {
  const button = document.getElementById("languagesBtn");
  const menu = document.getElementById("languagesMenu");
  const navButtons = [...document.querySelectorAll("[data-nav-view]")];
  const views = [...document.querySelectorAll("[data-view]")];
  const skipLink = document.querySelector(".skip-link");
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

  // Routing: Home is the site's root URL (R5); every other view has its own
  // (#/workspace, #/help, #/privacy, …) so pages can be linked, reloaded and
  // reached with Back/Forward. Hash URLs need no server configuration, so
  // the same works at / and under /ISeeCode-VI/. "#/", which opened the
  // editor before R5, is kept as another name for #/workspace. Other hashes
  // (such as #codeInput) are not routes and are ignored.
  const ROUTES = new Set(views.map((el) => el.dataset.view).filter((v) => v !== "home"));
  const TITLES = { home: "ISeeCode", workspace: "Workspace", lessons: "Lessons", help: "Help", profile: "Profile", settings: "Settings", about: "About", privacy: "Privacy", terms: "Terms of use" };
  const routeLinks = [...document.querySelectorAll("[data-route-link]")];

  function routeFromHash(hash = location.hash) {
    const match = /^#\/([a-z]+)$/.exec(hash);
    if (match && ROUTES.has(match[1])) return match[1];
    if (hash === "#/") return "workspace";
    return hash === "" || hash === "#" ? "home" : null;
  }

  function urlFor(view) {
    return view === "home" ? location.pathname + location.search : `#/${view}`;
  }

  const atUrlOf = (view) => (view === "home" ? location.hash === "" || location.hash === "#" : location.hash === `#/${view}`);

  // The skip link leads to the editor in the workspace and to the page's
  // heading elsewhere. It moves focus without changing the URL, so the
  // route stays in the address bar.
  function updateSkipLink(view) {
    if (!skipLink) return;
    skipLink.textContent = view === "workspace" ? "Skip to the code editor" : "Skip to main content";
    skipLink.setAttribute("href", view === "workspace" ? "#codeInput" : "#main");
  }
  skipLink?.addEventListener("click", (event) => {
    event.preventDefault();
    const target = current === "workspace" ? document.getElementById("codeInput") : document.querySelector(`[data-view="${current}"] h1`);
    target?.focus();
  });

  function markCurrent(view) {
    for (const nav of [...navButtons, ...routeLinks]) {
      const target = nav.dataset.navView || nav.dataset.routeLink;
      // A link to a part of Home (Modes) isn't the page itself.
      if (target === view && !nav.dataset.navAnchor) nav.setAttribute("aria-current", "page");
      else nav.removeAttribute("aria-current");
    }
  }

  // history: "push" (a user action), "replace" or "none" (already there).
  // initial: opening the page at this view (Home's heading isn't focused
  // then, so Tab starts at the skip link and header).
  function show(view, { history: mode = "push", initial = false } = {}) {
    // Before anything is hidden: a hidden textarea reports scrollTop 0.
    onLeave(current, view);
    // Views shown after the first fade in briefly (base.css), unless motion
    // is reduced.
    if (!initial) document.body.dataset.navigated = "";
    current = view;
    document.body.dataset.currentView = view;
    // boot.js shows Home before this module runs (no flash of the editor).
    delete document.documentElement.dataset.startView;
    document.title = view === "home" ? TITLES.home : `${TITLES[view] || view} · ISeeCode`;
    for (const el of views) el.hidden = el.dataset.view !== view;
    markCurrent(view);
    updateSkipLink(view);
    if (mode !== "none" && !atUrlOf(view)) {
      if (mode === "replace") history.replaceState(null, "", urlFor(view));
      else history.pushState(null, "", urlFor(view));
    }
    onView(view, { initial, history: mode });
    // Pages without their own focus handling start reading at the heading.
    // Back or Forward to Home returns to its place (homeView restores it).
    if (["about", "privacy", "terms"].includes(view) || (view === "home" && !initial)) {
      const returning = view === "home" && mode === "none";
      if (!returning) window.scrollTo(0, 0);
      document.querySelector(`[data-view="${view}"] h1`)?.focus({ preventScroll: returning });
    }
  }

  // Each control shows its own view (the logo and Home's links are real
  // links, handled here so the page isn't reloaded and the documents and
  // editor state stay as they are; a modified click opens a new tab).
  for (const nav of navButtons) {
    nav.addEventListener("click", (event) => {
      if (nav.matches("a") && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0)) return;
      event.preventDefault();
      if (nav.dataset.navView !== current) show(nav.dataset.navView);
    });
  }

  // Links (#/privacy), Back/Forward and edited URLs all arrive here.
  function followUrl() {
    const view = routeFromHash();
    if (view && view !== current) show(view, { history: location.hash === "#/" ? "replace" : "none" });
    // A route-like URL that names no view goes Home.
    else if (!view && location.hash.startsWith("#/")) show("home", { history: "replace" });
  }
  window.addEventListener("popstate", followUrl);
  window.addEventListener("hashchange", followUrl);

  // Called once the app is ready: open the view named in the URL.
  // An unknown route or a plain anchor opens Home at the root URL; "#/"
  // becomes #/workspace.
  function start() {
    show(routeFromHash() || "home", { history: "replace", initial: true });
  }

  return { show, close: () => languages.close(), start, get current() { return current; } };
}
