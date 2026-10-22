// Menu buttons (File, Languages): a button with aria-haspopup
// that opens a list of menu items. Arrow keys, Home and End move between
// items; Escape closes and returns focus to the button; Tab closes and moves
// on; a click outside closes.

export function createMenuButton({ button, menu, itemSelector = '[role^="menuitem"]', onOpen = () => {}, initialItem = null }) {
  const items = () => [...menu.querySelectorAll(itemSelector)].filter((el) => !el.hidden);

  function open() {
    onOpen();
    menu.hidden = false;
    button.setAttribute("aria-expanded", "true");
    const list = items();
    ((initialItem && initialItem(list)) || list[0])?.focus();
  }

  function close({ focusButton = false } = {}) {
    if (menu.hidden) return;
    menu.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (focusButton) button.focus();
  }

  button.addEventListener("click", () => (menu.hidden ? open() : close()));
  button.addEventListener("keydown", (event) => {
    if (event.key === "ArrowDown" && menu.hidden) {
      event.preventDefault();
      open();
    }
  });
  menu.addEventListener("keydown", (event) => {
    const list = items();
    const index = list.indexOf(document.activeElement);
    const move = (next) => {
      event.preventDefault();
      list[(next + list.length) % list.length]?.focus();
    };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(list.length - 1);
    else if (event.key === "Escape") {
      event.preventDefault();
      close({ focusButton: true });
    } else if (event.key === "Tab") close();
  });
  document.addEventListener("pointerdown", (event) => {
    if (!menu.hidden && !menu.contains(event.target) && !button.contains(event.target)) close();
  });

  return { open, close, get isOpen() { return !menu.hidden; } };
}

// A context menu (the document tabs' Rename, Pin and Close): opened at the
// pointer, or under a control from the keyboard (Shift+F10, the context-menu
// key or an actions button). The same keys as a menu button's menu; Escape
// returns focus to the control it was opened for, a click outside closes it
// and leaves focus where the click put it, and scrolling or resizing the
// page closes it (it would no longer be beside its control).
export function createContextMenu({ label, id }) {
  const menu = document.createElement("div");
  menu.className = "menu context-menu";
  menu.id = id;
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", label);
  menu.hidden = true;
  document.body.append(menu);
  let returnTo = null;
  let opener = null;

  const items = () => [...menu.querySelectorAll('[role="menuitem"]')];

  function close({ restoreFocus = false } = {}) {
    if (menu.hidden) return;
    menu.hidden = true;
    opener?.setAttribute("aria-expanded", "false");
    opener = null;
    if (restoreFocus && returnTo?.isConnected) returnTo.focus();
    returnTo = null;
  }

  // entries: [{ label, onSelect }]; at: { x, y } in the window, or an element
  // to open under. focusTo: what Escape returns focus to.
  function open({ entries, at, focusTo, button = null }) {
    close();
    menu.replaceChildren(
      ...entries.map((entry) => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "menu-item";
        item.setAttribute("role", "menuitem");
        item.tabIndex = -1;
        item.textContent = entry.label;
        if (entry.id) item.dataset.action = entry.id;
        item.addEventListener("click", () => {
          close();
          entry.onSelect();
        });
        return item;
      })
    );
    returnTo = focusTo;
    opener = button;
    opener?.setAttribute("aria-expanded", "true");
    menu.hidden = false;
    let x;
    let y;
    if (at instanceof Element) {
      const r = at.getBoundingClientRect();
      x = r.left;
      y = r.bottom + 4;
    } else {
      ({ x, y } = at);
    }
    const m = menu.getBoundingClientRect();
    menu.style.left = `${Math.round(Math.max(8, Math.min(x, innerWidth - m.width - 8)))}px`;
    menu.style.top = `${Math.round(Math.max(8, y + m.height > innerHeight - 8 ? y - m.height - (at instanceof Element ? at.getBoundingClientRect().height + 8 : 0) : y))}px`;
    items()[0]?.focus();
  }

  menu.addEventListener("keydown", (event) => {
    const list = items();
    const index = list.indexOf(document.activeElement);
    const move = (next) => {
      event.preventDefault();
      list[(next + list.length) % list.length]?.focus();
    };
    if (event.key === "ArrowDown") move(index + 1);
    else if (event.key === "ArrowUp") move(index - 1);
    else if (event.key === "Home") move(0);
    else if (event.key === "End") move(list.length - 1);
    else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close({ restoreFocus: true });
    } else if (event.key === "Tab") {
      event.preventDefault();
      close({ restoreFocus: true });
    }
  });
  menu.addEventListener("contextmenu", (event) => event.preventDefault());
  document.addEventListener("pointerdown", (event) => {
    if (!menu.hidden && !menu.contains(event.target) && !opener?.contains(event.target)) close();
  });
  addEventListener("resize", () => close());
  addEventListener("scroll", (event) => {
    if (!menu.contains(event.target)) close();
  }, { passive: true, capture: true });
  addEventListener("blur", () => close());

  return { open, close, element: menu, get isOpen() { return !menu.hidden; } };
}
