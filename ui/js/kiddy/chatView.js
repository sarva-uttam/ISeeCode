// Kiddy Mode: what the Chat tab shows above the line explanations. With no
// lesson, a short invitation (no characters). During a lesson, Mr. Bwoo and
// Ms. Bloo waist-up on either side of the current exchange, the step's
// instruction while it waits for the learner, the lesson's controls and the
// earlier dialogue. The characters exist only while a lesson is active: the
// whole lesson section is built on start and removed on end, which stops
// and releases any playing clip.
//
// The figures are the owner's prepared stills and clips (assets/kid/,
// kid-mode/characters/cast.json), shown through a frame cut at the waist; the
// files are never altered. A missing pose shows the idle still; missing
// media leaves the name, and the lesson works without any picture.

import { CONTENT } from "./content.js";
import { h, clear } from "../views/render.js";

// Caption text: `code` in backticks becomes code; {output} parts are the
// program's real output.
function captionNodes(parts) {
  const nodes = [];
  for (const part of parts) {
    if (part.output !== undefined) {
      nodes.push(h("code", { class: "kbubble-output", text: part.output }));
      continue;
    }
    part.text.split(/(`[^`]*`)/).forEach((piece) => {
      if (!piece) return;
      nodes.push(piece.startsWith("`") ? h("code", { class: "kbubble-code", text: piece.slice(1, -1) }) : document.createTextNode(piece));
    });
  }
  return nodes;
}

const plain = (parts) => parts.map((p) => (p.output !== undefined ? p.output : p.text.replace(/`/g, ""))).join("");

export function createChatView({ root, content = CONTENT, onAction, onStart }) {
  const lesson = content.lesson;
  let section = null;
  let parts = null;
  let lastKey = "";
  let still = true;

  // --- The invitation (no lesson) ---------------------------------------------

  const inviteStatus = h("p", { class: "kinvite-status", role: "status" });
  const startBtn = h("button", { type: "button", class: "primary-btn kinvite-start", id: "kiddyStartBtn", onclick: () => onStart() }, "Start the lesson");
  const invite = h(
    "section",
    { class: "kinvite", "aria-labelledby": "kiddyInviteTitle" },
    h("div", { class: "kinvite-icon", "aria-hidden": "true" }, h("span", { text: "Py" })),
    h(
      "div",
      { class: "kinvite-body" },
      h("h3", { class: "kinvite-title", id: "kiddyInviteTitle", text: lesson.title }),
      h("p", { class: "kinvite-sub", text: `${lesson.subtitle} Mr. Bwoo and Ms. Bloo show you how, with real Python.` }),
      h("div", { class: "kinvite-actions" }, startBtn),
      inviteStatus
    )
  );
  // The invitation is in the page only in Kid mode (setEnabled), so Normal's
  // explanation panel holds exactly what it did before.

  // --- A character ------------------------------------------------------------

  function figure(id, side) {
    const who = content.cast[id];
    const img = h("img", { class: "kchar-still", alt: "", width: who.width, height: content.crop.sourceHeight, decoding: "async" });
    const video = h("video", { class: "kchar-clip", muted: true, loop: true, playsinline: true, preload: "none", "aria-hidden": "true", hidden: true });
    video.muted = true;
    const frame = h("div", { class: "kchar-frame", style: `--kchar-w:${who.width}` }, img, video);
    const el = h("figure", { class: `kchar kchar--${side}`, dataset: { character: id }, "aria-hidden": "true" }, frame, h("figcaption", { class: "kchar-name", text: who.name }));
    img.addEventListener("error", () => {
      // The idle still is the fallback; without it, the name stands alone.
      if (img.dataset.pose !== "idle" && who.poses.idle?.still) return show("idle");
      el.classList.add("is-missing");
    });
    video.addEventListener("error", () => {
      video.dataset.failed = "true";
      video.hidden = true;
    });
    function show(pose) {
      const media = who.poses[pose] || who.poses.idle;
      const name = who.poses[pose] ? pose : "idle";
      el.dataset.pose = name;
      if (img.dataset.pose !== name) {
        img.dataset.pose = name;
        img.src = media.still;
      }
      // Only the idle clip moves (a slow breathing sway), only during
      // conversation, never with reduced motion.
      const clip = !still && name === "idle" && who.poses.idle.clip && video.dataset.failed !== "true";
      if (clip) {
        if (!video.getAttribute("src")) video.src = who.poses.idle.clip;
        video.hidden = false;
        video.play?.().catch(() => {
          video.hidden = true;
        });
      } else {
        video.pause?.();
        video.hidden = true;
      }
    }
    function release() {
      video.pause?.();
      video.removeAttribute("src");
      video.load?.();
    }
    return { el, show, release, video };
  }

  // --- The lesson section -----------------------------------------------------

  function button(id, label, cls = "secondary-btn") {
    return h("button", { type: "button", class: `${cls} klesson-btn`, id: `kiddy-${id}`, dataset: { action: id }, onclick: (event) => onAction(event.currentTarget.dataset.action) }, label);
  }

  function build() {
    const teacher = figure(lesson.cast.teacher, "left");
    const student = figure(lesson.cast.student, "right");
    const bubbles = h("div", { class: "kbubbles", id: "kiddyBubbles", "aria-live": "polite" });
    const paused = h("p", { class: "klesson-paused", role: "status", hidden: true });
    const task = h("p", { class: "klesson-task", id: "kiddyTask", tabindex: "-1", hidden: true }, h("strong", { text: "Your turn: " }), h("span", { class: "klesson-task-text" }));
    const historyList = h("ol", { class: "klesson-history-list" });
    const historyCount = h("span");
    const history = h("details", { class: "klesson-history", hidden: true }, h("summary", {}, "Earlier in this lesson (", historyCount, ")"), historyList);
    const controls = {
      primary: button("continue", "Continue", "primary-btn klesson-primary"),
      readAgain: button("read-again", "Read again"),
      pause: button("pause", "Pause"),
      help: button("help", "Help"),
      showWhere: button("show-where", "Show me where"),
      exit: button("exit", "Exit lesson"),
    };
    const el = h(
      "section",
      { class: "klesson", id: "kiddyLesson", "aria-labelledby": "kiddyLessonTitle" },
      h(
        "div",
        { class: "klesson-head" },
        h("h3", { class: "klesson-title", id: "kiddyLessonTitle", text: lesson.title }),
        h("p", { class: "klesson-sub", text: lesson.subtitle }),
        h("p", { class: "klesson-note", text: "Development preview · captions only, no recordings yet" })
      ),
      h("div", { class: "klesson-stage" }, teacher.el, bubbles, student.el),
      paused,
      task,
      h("div", { class: "klesson-controls", role: "group", "aria-label": "Lesson controls" }, controls.primary, controls.readAgain, controls.pause, controls.help, controls.showWhere, controls.exit),
      history
    );
    return { el, teacher, student, bubbles, paused, task, history, historyList, historyCount, controls };
  }

  function destroy() {
    if (!section) return;
    parts.teacher.release();
    parts.student.release();
    section.remove();
    section = null;
    parts = null;
    lastKey = "";
  }

  function bubble(line) {
    return h(
      "p",
      { class: `kbubble kbubble--${line.speaker}`, dataset: { speaker: line.speaker, line: line.id } },
      h("span", { class: "kbubble-name", text: `${line.name}:` }),
      " ",
      h("span", { class: "kbubble-text" }, captionNodes(line.parts))
    );
  }

  function render(model) {
    if (!model.active) {
      destroy();
      invite.hidden = false;
      return;
    }
    invite.hidden = true;
    inviteStatus.textContent = "";
    if (!section) {
      parts = build();
      section = parts.el;
      root.append(section);
    }
    const focused = document.activeElement;
    still = model.still;
    section.classList.toggle("is-still", still);
    section.classList.toggle("is-paused", Boolean(model.paused));
    parts.teacher.show(model.poses.teacher);
    parts.student.show(model.poses.student);

    // Only a new exchange (or Read again) replaces the bubbles, so the live
    // region announces each exchange once, never the history.
    const key = `${model.beat.id}|${model.beat.lines.map((l) => plain(l.parts)).join("|")}`;
    if (key !== lastKey || model.announce) {
      lastKey = key;
      clear(parts.bubbles);
      // The new nodes are added a frame later, so a repeated exchange is
      // announced again.
      const nodes = model.beat.lines.map(bubble);
      if (model.announce) requestAnimationFrame(() => parts && parts.bubbles.append(...nodes));
      else parts.bubbles.append(...nodes);
      parts.bubbles.dataset.beat = model.beat.id;
    }

    parts.paused.hidden = !model.paused;
    parts.paused.textContent = model.paused?.message || "";
    parts.task.hidden = !model.task;
    parts.task.querySelector(".klesson-task-text").textContent = (model.task || "").replace(/`/g, "");

    const c = parts.controls;
    c.primary.hidden = !model.primary || Boolean(model.paused);
    if (model.primary) {
      c.primary.textContent = model.primary.label;
      c.primary.dataset.action = model.primary.id;
    }
    c.pause.textContent = model.paused ? "Resume" : "Pause";
    c.pause.dataset.action = model.paused ? "resume" : "pause";
    c.pause.disabled = Boolean(model.paused) && !model.paused.canResume;
    c.readAgain.disabled = Boolean(model.paused);
    c.help.hidden = !model.help;
    c.help.disabled = Boolean(model.paused);
    c.showWhere.hidden = !model.showWhere;
    c.showWhere.disabled = Boolean(model.paused);

    parts.history.hidden = model.history.length === 0;
    parts.historyCount.textContent = String(model.history.length);
    if (parts.historyList.children.length !== model.history.length) {
      clear(parts.historyList);
      for (const line of model.history) parts.historyList.append(h("li", { class: `klesson-history-item is-${line.speaker}` }, h("strong", { text: `${line.name}: ` }), captionNodes(line.parts)));
    }

    // A pressed control that has just gone (Continue into a task) hands
    // focus to the instruction, so it is read next; otherwise focus stays.
    if (focused && section.contains(focused) && (focused.hidden || focused.disabled)) {
      (model.task ? parts.task : c.readAgain).focus({ preventScroll: true });
    }
  }

  return {
    render,
    setEnabled(on) {
      if (on && !invite.isConnected) root.prepend(invite);
      else if (!on) invite.remove();
    },
    // A problem starting the lesson (the document limit), shown on the
    // invitation.
    say(message) {
      inviteStatus.textContent = message;
    },
    get startButton() {
      return startBtn;
    },
  };
}
