// Primary navigation: Languages · Lessons · Help · Profile, plus a Settings
// utility button in the top bar that uses the same view switching.
// Languages is a menu (it selects; it is not a page). The other three show a
// view in place of the workspace; the workspace stays in the DOM so the
// editor keeps its text, caret and scroll.

import { LANGUAGES } from "../catalogues/index.js";
import { clear, h } from "./render.js";

export function createNavigation({ onLanguage, onView, getLanguageId }) {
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
            close();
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

  function open() {
    renderMenu();
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    (menu.querySelector('[aria-checked="true"]') || menu.firstElementChild)?.focus();
  }

  function close() {
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
  }

  button.addEventListener("click", () => (menu.hidden ? open() : close()));
  menu.addEventListener("keydown", (event) => {
    const items = [...menu.querySelectorAll(".language-option")];
    const index = items.indexOf(document.activeElement);
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(index + 1) % items.length].focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(index - 1 + items.length) % items.length].focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0].focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1].focus();
    } else if (event.key === "Escape" || event.key === "Tab") {
      close();
      if (event.key === "Escape") button.focus();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (!menu.hidden && !menu.contains(event.target) && event.target !== button) close();
  });

  function show(view) {
    current = view;
    document.body.dataset.currentView = view;
    for (const el of views) el.hidden = el.dataset.view !== view;
    for (const nav of navButtons) {
      if (nav.dataset.navView === view) nav.setAttribute("aria-current", "page");
      else nav.removeAttribute("aria-current");
    }
    onView(view);
  }

  for (const nav of navButtons) {
    nav.addEventListener("click", () => show(current === nav.dataset.navView ? "workspace" : nav.dataset.navView));
  }

  return { show, close, get current() { return current; } };
}
