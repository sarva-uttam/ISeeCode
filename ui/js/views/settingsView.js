// Settings view: display preferences kept in this browser. Only settings
// that actually work are offered here.

export function createSettingsView({ root, onFontSize, getFontSize }) {
  const fontInput = root.querySelector("#prefFontSize");

  function render() {
    fontInput.value = String(getFontSize());
  }

  fontInput.addEventListener("change", () => {
    const value = Number(fontInput.value);
    if (Number.isFinite(value)) onFontSize(value);
    fontInput.value = String(getFontSize());
  });

  return { render };
}
