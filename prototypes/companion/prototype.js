// HOME-COMPANION prototype: the Home companion on placeholder sections,
// with a one-line readout of its state. window.__companion exposes the
// stage for the prototype test (Tests/e2e/companion-prototype.spec.mjs).
import { createCompanionStage } from "../../ui/js/views/companion/stage.js";

const root = document.getElementById("proto");
const readout = document.getElementById("protoReadout");
const stage = createCompanionStage({ root, pauseKey: "iseecode.companion.prototype.paused", onState: () => show() });
window.__companion = stage;

function show() {
  const d = stage.debug();
  const caps = Object.entries(d.capabilities)
    .map(([k, v]) => `${k} ${v ? "yes" : "no"}`)
    .join(", ");
  readout.textContent = `state ${d.state} · mode ${d.mode} · at ${d.at} → ${d.goal}${d.route ? ` (${d.route.kind}${d.route.direction < 0 ? ", reversing" : ""})` : ""} · renderer ${d.renderer} (${caps}) · transitions ${d.log.length}`;
}

stage.mount();
show();
window.addEventListener("scroll", () => requestAnimationFrame(show), { passive: true });

document.getElementById("protoMotion").addEventListener("click", (event) => {
  const html = document.documentElement;
  const next = html.dataset.motion === "reduce" ? "allow" : "reduce";
  html.dataset.motion = next;
  event.currentTarget.textContent = next === "reduce" ? "Allow motion" : "Reduce motion";
  requestAnimationFrame(show);
});

document.getElementById("protoTheme").addEventListener("click", () => {
  const html = document.documentElement;
  html.dataset.theme = html.dataset.theme === "light" ? "dark" : "light";
});
