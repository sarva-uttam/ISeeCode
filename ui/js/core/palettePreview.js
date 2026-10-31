// Kiddy stage K1 is a palette preview of the real workspace, not a new
// interpreter or a completed learning mode. The URL carries the preview;
// no document, preference or storage schema is changed.
export function isKiddyPalette(search = "") {
  return new URLSearchParams(search).get("palette") === "kiddy";
}

export function createPalettePreview({ win = window, root = document.documentElement, label = document.getElementById("kiddyPaletteLabel") } = {}) {
  function apply() {
    const enabled = isKiddyPalette(win.location.search);
    if (enabled) root.dataset.palette = "kiddy";
    else delete root.dataset.palette;
    if (label) label.hidden = !enabled;
    return enabled;
  }
  win.addEventListener("popstate", apply);
  apply();
  return {
    get enabled() { return isKiddyPalette(win.location.search); },
    set(enabled) {
      const url = new URL(win.location.href);
      if (enabled) url.searchParams.set("palette", "kiddy");
      else url.searchParams.delete("palette");
      // Preserve Home's journey history state, the hash, and unrelated
      // query parameters. Palette selection itself adds no history entry.
      win.history.replaceState(win.history.state, "", url);
      apply();
    },
  };
}
