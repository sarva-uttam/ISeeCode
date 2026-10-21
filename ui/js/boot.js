// Runs before the stylesheet paints so a saved Light theme (or reduced
// motion) applies on the first frame instead of flashing the dark default.
// Mirrors THEMES/MOTION in core/preferences.js, which takes over once the
// app module loads.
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
  root.setAttribute("data-theme", theme);
  root.setAttribute("data-motion", motion);
  // R5: the root URL opens Home. Marked now so the first frame shows Home
  // rather than the editor; ui/js/views/navigation.js removes the mark once
  // it shows a view.
  var where = window.location;
  if (where && (where.hash === "" || where.hash === "#")) root.setAttribute("data-start-view", "home");
})();
