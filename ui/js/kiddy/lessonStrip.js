// Kiddy K3: the lesson strip above the workspace. It shows what the lesson
// controller gives it (lessonController.js) and reports presses back; it
// decides nothing. It never takes focus: a press keeps focus on the strip,
// and if the button pressed has gone, on the strip's first control.
//
// Captions are in a polite live region, replaced only when the caption
// group changes or Read again is pressed, so typing never replays them.

import { append, clear, h } from "../views/render.js";

const ROLES = { teacher: "Teacher", student: "Student" };

export function createLessonStrip({ root, onAction }) {
  let lastKey = null;
  const live = h("div", { class: "guide-captions", id: "lessonCaptions", "aria-live": "polite" });

  function line(item) {
    if (item.role === "cue") return h("p", { class: "guide-line guide-cue-line" }, h("strong", { text: item.text }));
    return h("p", { class: `guide-line role-${item.role}` }, h("span", { class: "guide-role", text: `${ROLES[item.role] || item.role}: ` }), item.text);
  }

  function textParts(parts) {
    return parts.map((p) => (typeof p === "string" ? p : h("code", { text: p.code })));
  }

  function button(action, extra = {}) {
    return h("button", { type: "button", class: `${action.primary ? "primary-btn" : "secondary-btn"} guide-btn${action.primary ? " is-main" : ""}`, dataset: { lessonAction: action.id }, "aria-describedby": action.description ? `lessonDesc-${action.id}` : null, ...extra, text: action.label });
  }

  root.addEventListener("click", (event) => {
    const target = event.target.closest("[data-lesson-action]");
    if (!target || target.disabled) return;
    const keep = target.dataset.lessonAction;
    Promise.resolve(onAction(keep)).finally(() => {
      // A press keeps focus in the strip (a demonstration's edit goes
      // through the editor, and the button pressed may have been redrawn).
      if (root.hidden || root.contains(document.activeElement)) return;
      (root.querySelector(`[data-lesson-action="${keep}"]`) || root.querySelector(".guide-main [data-lesson-action], .guide-controls [data-lesson-action]"))?.focus({ preventScroll: true });
    });
  });

  // A fixed skeleton, so the live region stays the same node throughout.
  const head = h("div", { class: "guide-head" });
  const extras = h("div", { class: "guide-extras" });
  const main = h("div", { class: "guide-main" });
  const controls = h("div", { class: "guide-controls", role: "group", "aria-label": "Lesson controls" });
  root.append(head, h("div", { class: "guide-row" }, h("div", { class: "guide-body" }, live, extras), main), controls);

  function render(vm) {
    root.hidden = !vm.visible;
    if (!vm.visible) return;
    const hadFocus = root.contains(document.activeElement) ? document.activeElement.dataset.lessonAction : null;
    root.dataset.step = vm.stepId;
    root.dataset.group = String(vm.group);
    root.classList.toggle("is-paused", Boolean(vm.paused));

    clear(head).append(
      h("h2", { class: "guide-title", id: "lessonStripTitle", text: vm.title }),
      h("p", { class: "guide-preview-note", text: "Development preview: captions only, no recordings yet." }),
      h("p", { class: "guide-goal" }, h("strong", { text: "Goal: " }), vm.goal)
    );

    // The captions change only with the group (or Read again).
    const key = `${vm.captionKey}|${vm.recovery ? vm.recovery.id + vm.recovery.lines.length : ""}|${vm.paused ? "p" : ""}`;
    if (key !== lastKey || vm.replay) {
      if (vm.replay) {
        // Read again: the same words again, announced again.
        clear(live);
        requestAnimationFrame(() => fill(vm));
      } else fill(vm);
      lastKey = key;
    }

    clear(extras);
    if (vm.cue && !vm.paused) extras.append(h("p", { class: "guide-cue", text: vm.cue }));
    if (vm.explanation && !vm.paused) extras.append(h("p", { class: "guide-explanation" }, h("span", { class: "guide-explanation-label", text: "What it means (draft wording): " }), ...textParts(vm.explanation.parts)));
    if (vm.note && !vm.paused) extras.append(h("p", { class: "guide-note", role: "status", text: vm.note }));

    clear(main);
    if (vm.paused) {
      main.append(h("p", { class: "guide-paused", role: "status", text: vm.paused.text }));
      if (vm.paused.goToLesson) main.append(button({ id: "go-to-lesson", label: "Go to the lesson's tab", primary: true }));
      main.append(button({ id: "resume", label: "Resume", primary: !vm.paused.goToLesson }, vm.paused.canResume ? {} : { disabled: true }));
    }
    for (const action of vm.actions) {
      main.append(button(action));
      if (action.description) main.append(h("p", { class: "guide-action-note", id: `lessonDesc-${action.id}`, text: action.description }));
    }

    append(clear(controls), [
      button({ id: "read-again", label: "Read again" }),
      vm.paused ? null : button({ id: "pause", label: "Pause" }),
      button({ id: "help", label: "Help" }, vm.helpAvailable ? {} : { disabled: true }),
      button({ id: "leave", label: "Leave lesson" }),
    ]);
    if (hadFocus) root.querySelector(`[data-lesson-action="${hadFocus}"]`)?.focus({ preventScroll: true });
  }

  function fill(vm) {
    clear(live);
    if (vm.paused) live.append(h("p", { class: "sr-only", text: vm.paused.text }));
    for (const item of vm.captions) live.append(line(item));
    if (vm.recovery) {
      live.append(h("div", { class: `guide-recovery is-${vm.recovery.kind}`, dataset: { recovery: vm.recovery.id } }, vm.recovery.lines.map(line)));
    }
  }

  return {
    render,
    hide() {
      root.hidden = true;
      clear(live);
      lastKey = null;
    },
  };
}
