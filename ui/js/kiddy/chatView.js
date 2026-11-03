// Kiddy Mode: what the Chat tab shows. With no lesson, a scene filling Chat
// with one button, Let's learn!, which opens Kiddy's own lesson catalogue
// (no characters, no dialogue, no line explanation; idleScene.js owns the
// background's media). During a lesson, a header
// with Replay, Pause/Resume and Exit icons, and a conversation filling the
// panel: the thread of messages, revealed one per tap, between Mr. Bwoo
// (left) and Ms. Bloo (right), with a footer that says what happens next. The characters exist only while a lesson is active: the
// whole lesson section is built on start and removed on end, which stops
// and releases any playing clip.
//
// The figures are the owner's prepared stills and clips (assets/kid/,
// kid-mode/characters/cast.json), shown through a frame cut at the waist; the
// files are never altered. A missing pose shows the idle still; missing
// media leaves the name, and the lesson works without any picture.

import { CONTENT } from "./content.js";
import { KIDDY_LANGUAGES, catalogueLanguageFor, firstKiddyLesson, kiddyLessons } from "./catalogue.js";
import { createIdleScene } from "./idleScene.js";
import { h } from "../views/render.js";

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

export function createChatView({ root, content = CONTENT, onAction, onStart, getLanguageId = () => "python", motionReduced = () => true, sceneOptions = {} }) {
  const lesson = content.lesson;
  let section = null;
  let parts = null;
  let still = true;
  // What Chat shows (Kiddy idle-screen checkpoint, 3 November 2026), one
  // at a time, never stacked: "idle" (the scene and Let's learn!),
  // "catalogue" (Kiddy's own lessons) or "lesson" (the active lesson).
  let state = "idle";
  let enabled = false;
  let catalogueLanguage = null;

  // A problem starting a lesson or a lesson's end, said once to assistive
  // technology; visible only in the catalogue (the idle scene has no text
  // but its button).
  const status = h("p", { class: "kchat-status", role: "status" });

  // --- Idle: a scene filling Chat, with one button in its centre ---------------

  const sceneLayer = h("div", { class: "kscene-media", "aria-hidden": "true", dataset: { media: "pending" } });
  const learnBtn = h("button", { type: "button", class: "kscene-learn", id: "kiddyLearnBtn", onclick: () => showCatalogue({ focus: true }) }, "Let\u2019s learn!");
  // Pausing the background's motion: outside the centre, shown only when
  // there is motion to pause (Settings > Motion also stops it).
  const pauseBtn = h("button", { type: "button", class: "kscene-pause", id: "kiddyScenePause", hidden: true, "aria-pressed": "false" }, h("span", { class: "kscene-pause-mark", "aria-hidden": "true" }));
  const scene = h("section", { class: "kscene", id: "kiddyScene", "aria-label": "Kid lessons" }, sceneLayer, h("div", { class: "kscene-centre" }, learnBtn), pauseBtn);
  const media = createIdleScene({ layer: sceneLayer, pauseBtn, motionReduced, ...sceneOptions });

  // --- The catalogue: Kiddy's own lessons, by language -----------------------

  const catList = h("ul", { class: "kcat-list", id: "kiddyCatalogueList" });
  const catLanguages = h("div", { class: "kcat-languages", role: "group", "aria-label": "Language" });
  const langButtons = new Map();
  for (const language of KIDDY_LANGUAGES) {
    const btn = h("button", { type: "button", class: "kcat-language", "aria-pressed": "false", dataset: { kiddyLanguage: language.id }, onclick: () => chooseLanguage(language.id, { focus: true }) }, language.label);
    langButtons.set(language.id, btn);
    catLanguages.append(btn);
  }
  const catTitle = h("h3", { class: "kcat-title", id: "kiddyCatalogueTitle", tabindex: "-1", text: "Kid lessons" });
  const catBack = h("button", { type: "button", class: "secondary-btn kcat-back", id: "kiddyCatalogueBack", onclick: () => showIdle({ focus: true }) }, "Back");
  const catalogue = h(
    "section",
    { class: "kcat", id: "kiddyCatalogue", "aria-labelledby": "kiddyCatalogueTitle" },
    h("div", { class: "kcat-head" }, catTitle, catBack),
    catLanguages,
    catList
  );
  let startBtn = null;

  function renderCatalogue() {
    for (const [id, btn] of langButtons) btn.setAttribute("aria-pressed", String(id === catalogueLanguage));
    catList.replaceChildren();
    startBtn = null;
    const label = KIDDY_LANGUAGES.find((l) => l.id === catalogueLanguage)?.label || catalogueLanguage;
    const items = kiddyLessons(catalogueLanguage);
    catList.dataset.language = catalogueLanguage;
    if (!items.length) {
      catList.append(h("li", { class: "kcat-empty", text: `No Kid lessons for ${label} yet.` }));
      return;
    }
    items.forEach((item, i) => {
      const button = item.available
        ? h("button", { type: "button", class: "primary-btn kcat-start", id: i === 0 ? "kiddyStartBtn" : null, "aria-describedby": `kiddyLesson-${item.id}`, dataset: { lesson: item.id }, onclick: () => onStart(item.id) }, "Start")
        : h("span", { class: "kcat-unavailable", text: "Not available yet" });
      if (item.available && !startBtn) startBtn = button;
      catList.append(
        h(
          "li",
          { class: `kcat-item${item.available ? "" : " is-unavailable"}` },
          h("span", { class: "kcat-number", "aria-hidden": "true", text: String(i + 1) }),
          h("span", { class: "kcat-text", id: `kiddyLesson-${item.id}` }, h("span", { class: "kcat-name", text: item.title }), h("span", { class: "kcat-sub", text: `${item.subtitle} ${item.status}.` })),
          button
        )
      );
    });
  }

  // A language chosen in the catalogue: its first available Kid lesson.
  function chooseLanguage(id, { focus = false } = {}) {
    if (id === catalogueLanguage) return;
    catalogueLanguage = id;
    renderCatalogue();
    if (focus) langButtons.get(id)?.focus();
  }

  // --- Switching between the states --------------------------------------------

  function place(next) {
    state = next;
    if (!enabled) return;
    if (next !== "idle") media.unmount();
    for (const [name, el] of [["idle", scene], ["catalogue", catalogue]]) {
      if (name === next && !el.isConnected) root.prepend(el);
      else if (name !== next) el.remove();
    }
    if (!status.isConnected) root.append(status);
    status.classList.toggle("sr-only", next !== "catalogue");
    root.dataset.chat = next;
    root.parentElement?.classList.toggle("is-kiddy-idle", next === "idle");
    root.parentElement?.classList.toggle("is-kiddy-catalogue", next === "catalogue");
    if (next === "idle") media.mount();
  }

  function showIdle({ focus = false } = {}) {
    place("idle");
    if (focus) learnBtn.focus({ preventScroll: true });
  }

  function showCatalogue({ focus = false } = {}) {
    catalogueLanguage = catalogueLanguageFor(getLanguageId());
    status.textContent = "";
    renderCatalogue();
    place("catalogue");
    if (focus) catTitle.focus({ preventScroll: true });
  }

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
  // A header (lesson identifier, title, subtitle, status, and the Replay,
  // Pause/Resume and Exit icons), then the conversation filling the rest of
  // the panel: the thread of messages scrolling between the two characters,
  // and a footer that says what happens next (tap for the next message, or
  // the learner's task).

  const ICONS = {
    replay: "M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4",
    pause: "M8.5 5.5v13M15.5 5.5v13",
    resume: "M8 5.5v13l10-6.5z",
    exit: "M14 4.5h4.5v15H14M10 8l-4 4 4 4M6 12h9",
  };

  function icon(name) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    svg.setAttribute("class", "kicon-svg");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", ICONS[name]);
    svg.append(path);
    return svg;
  }

  // A compact icon button with its name as a tooltip on hover and focus.
  function iconButton(id, label, name) {
    const tipEl = h("span", { class: "kicon-tip", "aria-hidden": "true", text: label });
    const el = h("button", { type: "button", class: "kicon", id: `kiddy-${id}`, "aria-label": label, dataset: { action: id }, onclick: (event) => onAction(event.currentTarget.dataset.action) }, icon(name), tipEl);
    return {
      el,
      set(action, text, iconName) {
        el.dataset.action = action;
        el.setAttribute("aria-label", text);
        tipEl.textContent = text;
        el.querySelector("path").setAttribute("d", ICONS[iconName]);
      },
    };
  }

  function smallButton(id, label, cls = "secondary-btn") {
    return h("button", { type: "button", class: `${cls} klesson-btn`, id: `kiddy-${id}`, dataset: { action: id }, onclick: (event) => onAction(event.currentTarget.dataset.action) }, label);
  }

  function build() {
    const teacher = figure(lesson.cast.teacher, "left");
    const student = figure(lesson.cast.student, "right");
    // The thread is not a live region (it would repeat the history); each
    // new message is announced once through the region below.
    const thread = h("ol", { class: "kthread-list", "aria-label": "Conversation so far" });
    const scroller = h("div", { class: "kthread", id: "kiddyThread" }, thread);
    const latestBtn = h("button", { type: "button", class: "klatest", hidden: true, text: "Latest message ↓", onclick: () => toLatest() });
    const announcer = h("p", { class: "sr-only", id: "kiddySay", "aria-live": "polite" });
    const cueText = h("span", { class: "kcue-text", id: "kiddyCueText" });
    const exampleBtn = smallButton("example", "Write it for me", "primary-btn kcue-example");
    const helpBtn = smallButton("help", "Help");
    const whereBtn = smallButton("show-where", "Show me where");
    const cue = h("div", { class: "kcue", id: "kiddyCue", role: "status" }, h("span", { class: "kcue-mark", "aria-hidden": "true" }), cueText, h("span", { class: "kcue-actions" }, exampleBtn, helpBtn, whereBtn));
    // The surface a tap (or Enter/Space when it has focus) reveals the next
    // message on. It holds no controls of its own except the footer's,
    // which are excluded below.
    const surface = h(
      "div",
      { class: "kconv", id: "kiddyConversation", tabindex: "0", role: "group", "aria-label": "Lesson conversation", "aria-describedby": "kiddyCueText" },
      teacher.el,
      h("div", { class: "kconv-main" }, scroller, latestBtn, cue),
      student.el
    );
    const controls = {
      replay: iconButton("replay", "Replay this part", "replay"),
      pause: iconButton("pause", "Pause lesson", "pause"),
      exit: iconButton("exit", "Exit lesson", "exit"),
    };
    const el = h(
      "section",
      { class: "klesson", id: "kiddyLesson", "aria-labelledby": "kiddyLessonTitle" },
      h(
        "header",
        { class: "klesson-head" },
        h(
          "div",
          { class: "klesson-heading" },
          h("p", { class: "klesson-eyebrow", text: lesson.eyebrow || "" }),
          h("h3", { class: "klesson-title", id: "kiddyLessonTitle", text: lesson.title }),
          h("p", { class: "klesson-sub", text: lesson.subtitle }),
          h("p", { class: "klesson-note", text: "Development preview · captions only, no recordings yet" })
        ),
        h("div", { class: "klesson-icons", role: "group", "aria-label": "Lesson controls" }, controls.replay.el, controls.pause.el, controls.exit.el)
      ),
      surface,
      announcer
    );
    surface.addEventListener("click", onSurfaceClick);
    surface.addEventListener("keydown", onSurfaceKey);
    // pinned: the learner is reading the newest messages, so new ones (and
    // a footer that grows) keep them in view; scrolled up, nothing moves.
    scroller.addEventListener("scroll", () => {
      pinned = scroller.scrollHeight - scroller.scrollTop - scroller.clientHeight < 48;
      if (pinned) latestBtn.hidden = true;
    }, { passive: true });
    new ResizeObserver(() => pinned && parts && toLatest()).observe(scroller);
    return { el, teacher, student, thread, scroller, latestBtn, announcer, cue, cueText, exampleBtn, helpBtn, whereBtn, surface, controls };
  }

  // --- Tapping the conversation -----------------------------------------------

  // One activation per deliberate tap: a touch produces one click (no
  // touch handler is added), and a second activation within this time is
  // the same gesture, not a new request.
  const SAME_GESTURE_MS = 300;
  let lastActivation = 0;
  let canTap = false;

  function activate() {
    const now = performance.now();
    if (!canTap || now - lastActivation < SAME_GESTURE_MS) return;
    lastActivation = now;
    onAction("advance");
  }

  function onSurfaceClick(event) {
    // Controls, links, tabs and code keep their own meaning.
    if (event.target.closest("button, a, input, textarea, select, summary, code, pre, [role='button'], [tabindex]:not(#kiddyConversation)")) return;
    // Selecting text is reading, not asking for more.
    if (String(window.getSelection?.() || "").trim()) return;
    // A click on the thread's scrollbar.
    const r = parts.scroller.getBoundingClientRect();
    if (parts.scroller.contains(event.target) && (event.clientX > r.left + parts.scroller.clientWidth || event.clientY > r.top + parts.scroller.clientHeight)) return;
    activate();
  }

  function onSurfaceKey(event) {
    // Only when the conversation itself has focus, never while typing
    // elsewhere or using one of its controls.
    if (event.target !== parts.surface || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!event.repeat) activate();
    }
  }

  // --- Scrolling ----------------------------------------------------------------

  let pinned = true;

  function toLatest() {
    parts.scroller.scrollTop = parts.scroller.scrollHeight;
    parts.latestBtn.hidden = true;
    pinned = true;
  }

  function destroy() {
    if (!section) return;
    parts.teacher.release();
    parts.student.release();
    section.remove();
    root.parentElement?.classList.remove("has-lesson");
    section = null;
    parts = null;
    canTap = false;
    pinned = true;
  }

  function bubble(line) {
    return h(
      "li",
      { class: `kbubble kbubble--${line.speaker}`, dataset: { speaker: line.speaker, line: line.id, key: line.key } },
      h("span", { class: "kbubble-name", text: line.name }),
      h("span", { class: "kbubble-text" }, captionNodes(line.parts))
    );
  }

  function render(model) {
    if (!model.active) {
      // After a lesson (exit, finish, leaving): back to the idle scene.
      const had = Boolean(section);
      destroy();
      if (had || state === "lesson") showIdle();
      return;
    }
    if (state !== "lesson") {
      status.textContent = "";
      place("lesson");
    }
    if (!section) {
      parts = build();
      section = parts.el;
      root.append(section);
      root.parentElement?.classList.add("has-lesson");
    }
    still = model.still;
    section.classList.toggle("is-still", still);
    section.classList.toggle("is-paused", Boolean(model.paused));
    parts.teacher.show(model.poses.teacher);
    parts.student.show(model.poses.student);

    // The thread: remove messages no longer in it (a replayed beat), add
    // new ones at the end. Existing messages are never rebuilt.
    const wanted = new Set(model.thread.map((m) => m.key));
    for (const li of [...parts.thread.children]) if (!wanted.has(li.dataset.key)) li.remove();
    const have = new Set([...parts.thread.children].map((li) => li.dataset.key));
    const stick = pinned;
    const added = [];
    for (const message of model.thread) {
      if (have.has(message.key)) continue;
      const li = bubble(message);
      parts.thread.append(li);
      added.push(message);
    }
    parts.thread.dataset.beat = model.beat.id;
    parts.thread.dataset.shown = String(model.beat.shown);
    parts.thread.dataset.total = String(model.beat.total);
    if (added.length) {
      if (!stick) parts.latestBtn.hidden = false;
      // Each new message is announced once, with its speaker.
      const last = added.at(-1);
      parts.announcer.textContent = "";
      requestAnimationFrame(() => parts && (parts.announcer.textContent = `${last.name}: ${plain(last.parts)}`));
    }

    // The footer: the next tap, the learner's task, or the pause message.
    const cue = model.cue;
    canTap = cue.kind === "tap";
    parts.surface.classList.toggle("is-tappable", canTap);
    parts.cue.dataset.kind = cue.kind;
    parts.cueText.textContent = cue.kind === "task" ? `Your turn: ${(cue.text || "").replace(/`/g, "")}` : cue.text;
    parts.exampleBtn.hidden = !(cue.kind === "task" && cue.example);
    if (cue.example) parts.exampleBtn.textContent = cue.example;
    parts.helpBtn.hidden = !(cue.kind === "task" && model.help);
    parts.whereBtn.hidden = !model.showWhere || cue.kind === "paused";
    parts.cue.querySelector(".kcue-actions").classList.toggle("is-empty", parts.exampleBtn.hidden && parts.helpBtn.hidden && parts.whereBtn.hidden);

    if (stick) toLatest();

    const c = parts.controls;
    if (model.paused) c.pause.set("resume", "Resume lesson", "resume");
    else c.pause.set("pause", "Pause lesson", "pause");
    c.pause.el.disabled = Boolean(model.paused) && !model.paused.canResume;
    c.replay.el.disabled = Boolean(model.paused);

    // A footer button that has just gone (Write it for me, once used) hands
    // focus to the conversation, so keyboard users carry on from there.
    const focused = document.activeElement;
    if (focused && parts.cue.contains(focused) && focused.hidden) parts.surface.focus({ preventScroll: true });
  }

  return {
    render,
    // Kid mode on or off. Off, nothing of Chat's own is in the page (and no
    // media is loaded), so Normal's explanation panel is as it was.
    setEnabled(on) {
      enabled = on;
      if (on) {
        place(state);
        return;
      }
      media.unmount();
      scene.remove();
      catalogue.remove();
      status.remove();
      delete root.dataset.chat;
      root.parentElement?.classList.remove("is-kiddy-idle", "is-kiddy-catalogue");
    },
    // Whether the scene can be seen changed (the Summary tab, another
    // view, the page hidden, Settings > Motion): play or pause its media.
    refreshScene() {
      if (enabled && state === "idle") media.update();
    },
    // The active document's language changed (the header's Languages)
    // while the catalogue is open: that language's catalogue, at its first
    // available Kid lesson; never Normal's lessons.
    languageChanged(id) {
      if (enabled && state === "catalogue" && KIDDY_LANGUAGES.some((l) => l.id === id)) chooseLanguage(id);
    },
    showIdle,
    showCatalogue,
    // A problem starting the lesson (the document limit), or how a lesson
    // ended.
    say(message) {
      status.textContent = message;
    },
    // Where focus goes when a lesson ends: Let's learn!
    get startButton() {
      return state === "catalogue" && startBtn ? startBtn : learnBtn;
    },
    get state() {
      return state;
    },
    get media() {
      return media;
    },
    firstLesson: firstKiddyLesson,
  };
}
