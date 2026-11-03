// The header's Modes and Languages (HOME-JOURNEY). Languages is in the main
// navigation; Modes, since the header checkpoint of 3 November 2026, is in
// the utility group just before Settings (the same one list, its behaviour
// unchanged). Each is a navigation disclosure, a button that shows or hides a short list below it (not an
// application menu: Tab moves through the list as through any links).
// - Modes: Kid opens the real workspace's palette preview. Normal exits
//   that preview (otherwise opens Home's Normal details); Pro opens Home's
//   Pro details. onMode in app.js owns this behaviour.
// - Languages: the four languages, each its logo and name (what each
//   supports is in the workspace and Help, not repeated here), the active
//   document's marked as current; each opens the workspace with that
//   language through the same safe path as Home's language bubbles
//   (onLanguage, app.js): code is never replaced. It is the one place to
//   choose a language. Opening the list loads nothing.
// One list is open at a time. A click or tap on the button, or Enter or
// Space, opens and closes it; Down Arrow opens it at its first item; in it,
// the arrow keys, Home and End move between items; Escape closes it and
// returns focus to its button. A click or tap elsewhere, focus leaving it,
// a scroll outside it and choosing an item all close it. While one is open
// <html data-nav-open> tells Home's journey to leave gestures alone, and
// the lists carry data-gesture-ignore for the same reason.

import { LANGUAGES } from "../catalogues/index.js";
import { LANGUAGE_LOGOS } from "./languageLogos.js";
import { h } from "./render.js";

// The order the header lists them in.
const ORDER = ["python", "javascript", "csharp", "cpp"];

// A plain click is handled in the page; a modified one (new tab or window)
// is left to the browser.
const plainClick = (event) => !(event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0);

export function createHeaderMenus({ onMode, onLanguage, getLanguageId = () => null }) {
  const list = document.getElementById("navLanguagesList");
  for (const id of ORDER) {
    const language = LANGUAGES.find((l) => l.id === id);
    if (!language) continue;
    const logo = h("span", { class: "nav-dropdown-logo", "aria-hidden": "true" });
    // A fixed, trusted SVG string (languageLogos.js), never data.
    logo.innerHTML = LANGUAGE_LOGOS[language.id] || "";
    list.append(
      h(
        "li",
        {},
        h(
          "button",
          { type: "button", class: "nav-dropdown-item", dataset: { navLanguage: language.id } },
          logo,
          h("span", { class: "nav-dropdown-name", text: language.label }),
          h("span", { class: "sr-only nav-current-note", text: " (current document)" })
        )
      )
    );
  }

  const menus = [...document.querySelectorAll(".nav-menu")].map((wrap) => {
    const button = wrap.querySelector(".nav-menu-btn");
    const panel = document.getElementById(button.getAttribute("aria-controls"));
    return { wrap, button, panel, items: () => [...panel.querySelectorAll(".nav-dropdown-item")] };
  });
  let openMenu = null;

  // Kept inside the window: shifted left if it would run past the right
  // edge, or right if it would run past the left one (Modes, aligned to
  // its button's right edge in the utility group, on a narrow window).
  function fit(menu) {
    menu.panel.style.removeProperty("--shift");
    const r = menu.panel.getBoundingClientRect();
    const over = r.right - (document.documentElement.clientWidth - 8);
    if (over > 0) menu.panel.style.setProperty("--shift", `${-Math.ceil(Math.min(over, r.left - 8))}px`);
    else if (r.left < 8) menu.panel.style.setProperty("--shift", `${Math.ceil(8 - r.left)}px`);
  }

  // The active document's language, marked in the Languages list.
  function markCurrent() {
    const id = getLanguageId();
    for (const item of list.querySelectorAll("[data-nav-language]")) {
      const on = item.dataset.navLanguage === id;
      if (on) item.setAttribute("aria-current", "true");
      else item.removeAttribute("aria-current");
      item.querySelector(".nav-current-note").hidden = !on;
    }
  }

  function open(menu, { focusFirst = false } = {}) {
    if (openMenu && openMenu !== menu) close(openMenu);
    markCurrent();
    openMenu = menu;
    menu.panel.hidden = false;
    menu.button.setAttribute("aria-expanded", "true");
    document.documentElement.dataset.navOpen = "true";
    fit(menu);
    if (focusFirst) menu.items()[0]?.focus();
  }

  function close(menu = openMenu, { focusButton = false } = {}) {
    if (!menu || menu.panel.hidden) return;
    menu.panel.hidden = true;
    menu.button.setAttribute("aria-expanded", "false");
    if (openMenu === menu) {
      openMenu = null;
      delete document.documentElement.dataset.navOpen;
    }
    if (focusButton) menu.button.focus();
  }

  for (const menu of menus) {
    menu.button.addEventListener("click", () => (menu.panel.hidden ? open(menu) : close(menu)));
    menu.button.addEventListener("keydown", (event) => {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        open(menu, { focusFirst: true });
      } else if (event.key === "Escape" && !menu.panel.hidden) {
        event.preventDefault();
        close(menu);
      }
    });
    menu.panel.addEventListener("keydown", (event) => {
      const items = menu.items();
      const index = items.indexOf(document.activeElement);
      const move = (next) => {
        event.preventDefault();
        items[(next + items.length) % items.length]?.focus();
      };
      if (event.key === "ArrowDown") move(index + 1);
      else if (event.key === "ArrowUp") move(index - 1);
      else if (event.key === "Home") move(0);
      else if (event.key === "End") move(items.length - 1);
      else if (event.key === "Escape") {
        event.preventDefault();
        close(menu, { focusButton: true });
      }
    });
    // Tab (or anything else) taking focus out of the button and its list.
    menu.wrap.addEventListener("focusout", (event) => {
      if (event.relatedTarget && !menu.wrap.contains(event.relatedTarget)) close(menu);
    });
  }

  document.addEventListener("pointerdown", (event) => {
    if (openMenu && !openMenu.wrap.contains(event.target)) close();
  });
  // A scroll outside the open list closes it once the scroll has been
  // dispatched (Home's journey, seeing the list open, spends it).
  addEventListener(
    "wheel",
    (event) => {
      if (openMenu && !openMenu.wrap.contains(event.target)) setTimeout(() => close(), 0);
    },
    { passive: true }
  );
  addEventListener("resize", () => openMenu && fit(openMenu));

  for (const item of document.querySelectorAll("[data-nav-mode]")) {
    item.addEventListener("click", (event) => {
      if (!plainClick(event)) return;
      event.preventDefault();
      close();
      onMode(item.dataset.navMode);
    });
  }
  for (const item of list.querySelectorAll("[data-nav-language]")) {
    item.addEventListener("click", () => {
      close();
      onLanguage(item.dataset.navLanguage);
    });
  }

  return {
    close: () => close(),
    get isOpen() {
      return !!openMenu;
    },
  };
}

