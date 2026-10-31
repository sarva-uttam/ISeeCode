// Runs before the stylesheet paints so a saved Light theme (or reduced
// motion, or high contrast) applies on the first frame instead of flashing
// the dark default. Mirrors THEMES/MOTION/CONTRAST in core/preferences.js,
// which takes over once the app module loads.
(function () {
  var root = document.documentElement;
  var prefs = {};
  try {
    prefs = JSON.parse(localStorage.getItem("iseecode.prefs.v1") || "{}") || {};
  } catch (e) {
    prefs = {};
  }
  function matches(query) {
    try {
      return !!(window.matchMedia && window.matchMedia(query).matches);
    } catch (e) {
      return false;
    }
  }
  var theme = ["dark", "light", "system"].indexOf(prefs.theme) >= 0 ? prefs.theme : "dark";
  if (theme === "system") theme = matches("(prefers-color-scheme: light)") ? "light" : "dark";
  var motion = ["system", "reduce", "allow"].indexOf(prefs.motion) >= 0 ? prefs.motion : "system";
  if (motion === "system") motion = matches("(prefers-reduced-motion: reduce)") ? "reduce" : "allow";
  var contrast = ["system", "standard", "high"].indexOf(prefs.contrast) >= 0 ? prefs.contrast : "system";
  if (contrast === "system") contrast = matches("(prefers-contrast: more)") ? "high" : "standard";
  root.setAttribute("data-theme", theme);
  root.setAttribute("data-motion", motion);
  root.setAttribute("data-contrast", contrast);
  // HOME-SCROLL-JOURNEY: Home's layout, chosen now so the first frame
  // doesn't switch between the journey and the still page. Mirrors
  // wantedMode() in ui/js/views/journey/journey.js, which takes over (and
  // also falls back to the still page if the footage fails to load).
  var rem = parseFloat(window.getComputedStyle ? getComputedStyle(root).fontSize : "") || 16;
  var roomy = window.innerWidth >= 64 * rem && window.innerHeight >= 40 * rem;
  root.setAttribute("data-home-mode", motion === "allow" && roomy ? "journey" : "still");
  // R5: the root URL opens Home. Marked now so the first frame shows Home
  // rather than the editor; ui/js/views/navigation.js removes the mark once
  // it shows a view.
  var where = window.location;
  // Palette-only preview; no storage or theme preference is changed.
  if (where && typeof URLSearchParams !== "undefined" && new URLSearchParams(where.search || "").get("palette") === "kiddy") root.setAttribute("data-palette", "kiddy");
  if (where && (where.hash === "" || where.hash === "#")) root.setAttribute("data-start-view", "home");
})();

