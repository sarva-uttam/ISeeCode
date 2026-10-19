// Menu buttons (File, Examples, Languages): a button with aria-haspopup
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
