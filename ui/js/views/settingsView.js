// Settings view. Every control here changes the application immediately
// through the preferences model; nothing is decorative.

const SAVE_FAILED = "Couldn't save in this browser (storage is blocked or full). The setting applies until you close this page.";

export function createSettingsView({ root, preferences, confirmReset = (m) => window.confirm(m), announce }) {
  const form = root.querySelector("#settingsForm");
  const fontInput = root.querySelector("#prefFontSize");
  const status = root.querySelector("#settingsStatus");

  function say(message) {
    status.textContent = message;
    if (message) announce?.(message);
  }

  function render() {
    const s = preferences.get();
    for (const name of ["theme", "lineHeight", "indent", "motion", "contrast"]) {
      for (const input of form.querySelectorAll(`input[name="${name}"]`)) input.checked = String(s[name]) === input.value;
    }
    fontInput.value = String(s.fontSize);
    form.querySelector('[name="wrap"]').checked = s.wrap;
    form.querySelector('[name="lineNumbers"]').checked = s.lineNumbers;
    form.querySelector('[name="currentLine"]').checked = s.currentLine;
  }

  function apply(partial) {
    const result = preferences.set(partial);
    say(result.ok ? "" : SAVE_FAILED);
    render();
  }

  form.addEventListener("change", (event) => {
    const input = event.target;
    if (input.type === "radio") apply({ [input.name]: ["theme", "motion", "contrast"].includes(input.name) ? input.value : Number(input.value) });
    else if (input.type === "checkbox") apply({ [input.name]: input.checked });
    else if (input === fontInput) apply({ fontSize: fontInput.value });
  });
  // Enter in the number field applies it rather than submitting a form.
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    apply({ fontSize: fontInput.value });
  });

  root.querySelector("#resetSettingsBtn").addEventListener("click", () => {
    if (!confirmReset("Reset all settings to their defaults? Your documents and saved work will not change.")) return;
    const result = preferences.reset();
    render();
    say(result.ok ? "Settings reset to their defaults." : SAVE_FAILED);
  });

  preferences.subscribe(() => {
    if (!root.hidden) render();
  });

  return { render };
}
