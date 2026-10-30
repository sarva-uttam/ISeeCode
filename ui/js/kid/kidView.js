// KM1 "Step by step": the Kid Mode development preview (#/kid-preview).
// Not linked from Home or the header; Kid Mode is not presented as ready.
//
// The activity's state decides everything that happens: which square the
// walker is on, the order of the cards and the outcome come from the
// interpreter (interpreter.js) and this controller. The character renderer
// (renderer.js) only shows each state, and narration goes through one
// adapter (narrator.js) keyed by message IDs. The stages and their scripts
// are in km1.js; the plan is kid-mode/lessons/KM1-FIRST-ACTIVITY.md.
//
// Four kinds of outcome are kept apart (plan, section 5): the goal reached;
// a valid plan that misses the goal (friendly recovery); an editor limit
// (a full or empty plan); and a system failure (Restart). Nothing is
// stored: progress and the parent summary live in this page's memory.

import { h, clear } from "../views/render.js";
import { STAGES, CONTROLS } from "./km1.js";
import { runPlan, fixSteps, MAX_CARDS, SQUARES } from "./interpreter.js";
import { createClock, Cancelled, isCancelled } from "./clock.js";
import { createNarrator } from "./narrator.js";
import { createCharacterRenderer } from "./renderer.js";
import { TIMING } from "./timing.js";

const MESSAGES_URL = "kid-mode/locales/en/km1.json";
const MANIFEST_URL = "assets/kid/km1-manifest.json";

// Pace (plan, section 3): ui/js/kid/timing.js.
const { MOVE_MS, SLOW_MOVE_MS, WAVE_MS, SLOW_WAVE_MS, CELEBRATE_MS, RETURN_MS, TAP_MS, HINT_AFTER_MS } = TIMING;

// Used only when the messages themselves fail to load.
const FALLBACK = {
  failure: "Something went wrong. Let's restart.",
  restart: "Restart",
  note: "The activity's files didn't load. This wasn't caused by your child.",
};

// Test hooks (Tests/e2e/kid.spec.mjs): a time scale, an event log and a
// simulated failure. Absent in normal use.
const hooks = () => window.__km1TestHooks || {};

const ICONS = {
  step: "M4 12h13M12 6l6 6-6 6",
  wave: "M7 13V7.5a1.5 1.5 0 0 1 3 0V12M10 11V5.5a1.5 1.5 0 0 1 3 0V11M13 11V6.5a1.5 1.5 0 0 1 3 0V13M16 12.5V9.5a1.5 1.5 0 0 1 3 0v4.5a7 7 0 0 1-7 7h-.5A6.5 6.5 0 0 1 6 16l-1.6-2.8a1.5 1.5 0 0 1 2.6-1.5L7 13",
  play: "M8 5v14l11-7z",
  stop: "M7 7h10v10H7z",
  remove: "M4 17v3h16v-3M12 15V4M7.5 8.5 12 4l4.5 4.5",
  watch: "M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  help: "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5 21 21",
  tryagain: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5",
  playagain: "M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5",
  speaker: "M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11",
  grownups: "M8 7.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3.5 21v-5.5A4.5 4.5 0 0 1 12.5 15.5V21M17 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM14 21v-3.5a3 3 0 0 1 6 0V21",
};

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.classList.add("kid-icon");
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", ICONS[name]);
  const filled = name === "play" || name === "stop";
  path.setAttribute("fill", filled ? "currentColor" : "none");
  path.setAttribute("stroke", "currentColor");
  path.setAttribute("stroke-width", "2");
  path.setAttribute("stroke-linecap", "round");
  path.setAttribute("stroke-linejoin", "round");
  svg.append(path);
  return svg;
}

const anySignal = (...signals) => {
  if (AbortSignal.any) return AbortSignal.any(signals);
  const controller = new AbortController();
  for (const s of signals) {
    if (s.aborted) controller.abort();
    else s.addEventListener("abort", () => controller.abort(), { once: true });
  }
  return controller.signal;
};

export function createKidView({ root, onExit = () => {} }) {
  const clock = createClock({ timeScale: () => hooks().timeScale ?? 1 });
  let assets = null;
  let ui = null;
  let narrator = null;
  let renderer = null;
  // The view is showing (between enter and leave).
  let active = false;
  let loading = null;

  // Activity state. Everything shown is derived from this.
  const S = {
    stage: -1,
    plan: [],
    home: 2,
    part: "A",
    at: 0,
    revealed: new Set(),
    demoTry: false,
    mode: "locked", // "locked" (narration, demonstrations), "only" (errorless), "free" (practice)
    allowed: new Set(),
    busy: false,
    playing: null, // "child" or "guide" while a plan plays
    lastPlay: null,
    recovery: false,
    missStreak: 0,
    rung: 0,
    played: false,
    promptSaid: -1,
    hintSaid: -1,
    record: null,
    summary: {},
    notes: new Set(),
    failed: false,
  };
  let runAbort = null;
  let playAbort = null;
  let lineAbort = null;
  let idleAbort = null;
  let waiter = null;
  let practiceDone = null;

  const isReduced = () => document.documentElement.dataset.motion === "reduce";
  const stage = () => STAGES[S.stage];
  const t = (id, values) => narrator.text(id, values);
  const log = (event) => hooks().events?.push(event);

  // --- Loading -------------------------------------------------------------

  async function load() {
    const get = async (url) => {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      return response.json();
    };
    const [messages, manifest] = await Promise.all([get(MESSAGES_URL), get(MANIFEST_URL)]);
    for (const id of ["km1.fb.system", "parent.km1.start"]) if (!messages.messages?.[id]) throw new Error(`messages: no ${id}`);
    return { messages, manifest };
  }

  function showLoadFailure(error) {
    console.error("KM1:", error);
    clear(root);
    const retry = h("button", { type: "button", class: "kid-btn kid-restart", text: FALLBACK.restart });
    retry.addEventListener("click", () => {
      loading = null;
      enter();
    });
    root.append(
      h("div", { class: "kid-failure kid-load-failure", role: "alert" },
        h("h1", { class: "kid-failure-title", text: FALLBACK.failure }),
        h("p", { text: FALLBACK.note }),
        retry),
    );
    retry.focus();
  }

  // --- Building the page ----------------------------------------------------

  function button(name, label, extra = {}) {
    const b = h("button", { type: "button", class: `kid-btn kid-${name}`, dataset: { control: name }, ...extra },
      icon(name), h("span", { class: "kid-btn-label", text: label }));
    b.addEventListener("click", () => onControl(b.dataset.control));
    return b;
  }

  function actor(name, label) {
    return h("div", { class: `kid-actor kid-${name}`, dataset: { actor: name, visual: "dev" } },
      h("div", { class: "kid-stage-media" }),
      h("div", { class: "kid-dev" },
        h("span", { class: "kid-dev-name", text: label }),
        h("span", { class: "kid-dev-state", text: "Idle" }),
        h("span", { class: "kid-dev-tag", text: "Temporary development visual" })));
  }

  function build() {
    const { messages, manifest } = assets;
    const names = messages.names || {};
    const walkerName = names.walker || "Walker";
    const friendName = names.friend || "Friend";
    clear(root);

    const caption = h("p", { class: "kid-caption", role: "status", "aria-live": "polite" });
    const sr = h("p", { class: "sr-only kid-sr", "aria-live": "polite" });
    narrator = createNarrator({
      messages: messages.messages,
      names,
      clips: manifest.narration || {},
      clock,
      onLine: (line) => {
        caption.textContent = line.text;
        caption.dataset.id = line.id;
        log({ type: "line", id: line.id });
      },
      onProblem: () => {
        S.notes.add("sound");
      },
    });
    const m = (id) => narrator.text(id);

    const bar = h("div", { class: "kid-bar" },
      h("span", { class: "kid-badge", text: m("parent.km1.dev.title") }),
      h("h1", { class: "kid-title", tabindex: "-1", text: "Step by step" }),
      h("span", { class: "kid-bar-note", text: m("parent.km1.dev.readaloud") }),
      button("speaker", m("km1.ctl.hear")),
      button("grownups", m("km1.ctl.grownups")));

    const start = h("button", { type: "button", class: "kid-btn kid-start", text: m("parent.km1.start") });
    start.addEventListener("click", () => begin());
    const intro = h("section", { class: "kid-intro", "aria-labelledby": "kidIntroTitle" },
      h("h2", { id: "kidIntroTitle", text: m("parent.km1.title") }),
      h("p", { class: "kid-dev-note", text: m("parent.km1.dev.note") }),
      h("p", { text: m("parent.km1.what") }),
      h("p", { text: m("parent.km1.how") }),
      h("p", { text: m("parent.km1.keys") }),
      h("p", { text: m("parent.km1.time") }),
      h("p", { text: m("parent.km1.sound") }),
      h("p", { text: m("parent.km1.privacy") }),
      start);

    const squares = [...Array(SQUARES)].map((_, i) => h("div", { class: "kid-square", dataset: { index: i } }, i === 0 ? h("span", { class: "kid-square-label", text: "Start" }) : null));
    const home = h("div", { class: "kid-home" }, h("span", { class: "kid-home-label", text: "Home" }), h("span", { class: "kid-dev-tag", text: "Temporary development visual" }));
    const walker = actor("walker", walkerName);
    const friend = actor("friend", friendName);
    const scene = h("div", { class: "kid-scene", "aria-hidden": "true" },
      h("div", { class: "kid-lane kid-lane-home" }, home, friend),
      h("div", { class: "kid-lane kid-lane-path" }, ...squares, walker));

    const slots = [...Array(MAX_CARDS)].map(() => h("li", { class: "kid-slot" }));
    const plan = h("ol", { class: "kid-plan", "aria-label": "Plan" }, ...slots);

    const controls = {};
    for (const name of ["step", "wave"]) controls[name] = button(name, m(`km1.ctl.${name}`), { "aria-describedby": "kidPlanSummary" });
    for (const name of ["play", "remove", "tryagain", "watch", "help", "playagain"]) controls[name] = button(name, m(`km1.ctl.${name}`));
    controls.speaker = bar.querySelector('[data-control="speaker"]');
    controls.grownups = bar.querySelector('[data-control="grownups"]');
    const planSummary = h("p", { id: "kidPlanSummary", class: "sr-only" });

    const restart = h("button", { type: "button", class: "kid-btn kid-restart", text: m("km1.ctl.restart") });
    restart.addEventListener("click", () => restartStage());
    const failure = h("div", { class: "kid-failure", role: "alert", hidden: true },
      h("p", { class: "kid-failure-title", text: m("km1.fb.system") }),
      restart);

    const activity = h("section", { class: "kid-activity", "aria-label": "Step by step activity", tabindex: "-1", hidden: true },
      caption,
      h("div", { class: "kid-board" }, scene, h("div", { class: "kid-plan-row" }, plan, controls.remove), planSummary),
      h("div", { class: "kid-panel" },
        h("div", { class: "kid-cards", role: "group", "aria-label": "Cards" }, controls.step, controls.wave),
        h("div", { class: "kid-actions", role: "group", "aria-label": "Actions" }, controls.play, controls.watch, controls.help, controls.tryagain, controls.playagain)),
      failure,
      sr);

    const dialog = buildGrownups();
    root.append(bar, intro, activity, dialog.el);
    renderer = createCharacterRenderer({
      manifest,
      actors: { walker, friend },
      isReduced,
      onMissing: (state, kind) => {
        S.notes.add(`media:${state}`);
        log({ type: "missing", state, kind });
      },
    });
    ui = { bar, intro, activity, caption, sr, scene, squares, home, walker, friend, plan, slots, planSummary, controls, failure, restart, dialog, start };
  }

  function buildGrownups() {
    const m = (id) => narrator.text(id);
    const sound = h("input", { type: "checkbox", id: "kidSound", checked: true });
    sound.addEventListener("change", () => narrator.setSound(sound.checked));
    const summary = h("div", { class: "kid-summary" });
    const notes = h("div", { class: "kid-notes" });
    const close = h("button", { type: "button", class: "kid-btn kid-close", text: m("parent.km1.close") });
    const exit = h("button", { type: "button", class: "kid-btn kid-exit", text: m("parent.km1.exit") });
    const el = h("dialog", { class: "kid-grownups", "aria-labelledby": "kidGrownupsTitle" },
      h("h2", { id: "kidGrownupsTitle", text: m("km1.ctl.grownups") }),
      h("p", { class: "kid-dev-note", text: m("parent.km1.dev.note") }),
      h("p", { text: m("parent.km1.concept") }),
      h("p", { text: m("parent.km1.question") }),
      h("p", { text: m("parent.km1.hint") }),
      h("p", { text: m("parent.km1.signs") }),
      h("p", { text: m("parent.km1.misses") }),
      h("p", { text: m("parent.km1.caution") }),
      h("p", { text: m("parent.km1.offline") }),
      h("h3", { text: m("parent.km1.summary.title") }),
      summary,
      notes,
      h("p", { class: "kid-sound-row" }, sound, h("label", { for: "kidSound", text: m("parent.km1.sound.toggle") })),
      h("div", { class: "kid-dialog-actions" }, close, exit));
    close.addEventListener("click", () => el.close());
    exit.addEventListener("click", () => {
      el.close();
      onExit();
    });
    el.addEventListener("close", () => {
      clock.resume();
      narrator.resume();
      if (!active) return;
      if (!document.hidden) renderer?.resume();
      ui?.controls.grownups.focus();
    });
    return { el, summary, notes };
  }

  function renderSummary() {
    const m = (id) => narrator.text(id);
    const { summary, notes } = ui.dialog;
    const rows = STAGES.filter((s) => s.practice).map((s) => {
      const r = S.summary[s.id];
      const how = !r || !r.done ? m("parent.km1.summary.notyet") : r.shown ? m("parent.km1.summary.shown") : r.maxRung > 0 ? m("parent.km1.summary.hints") : m("parent.km1.summary.own");
      const name = { a2: "Guided practice: Steps", b: "Guided practice: Steps and Wave", indep: "On their own: home and wave" }[s.id];
      return h("tr", {}, h("th", { scope: "row", text: name }), h("td", { text: how }));
    });
    clear(summary).append(h("table", {}, h("tbody", {}, ...rows)));
    clear(notes);
    if (S.notes.has("sound")) notes.append(h("p", { text: m("parent.km1.sound.note") }));
    if (S.failed || S.notes.has("failure")) notes.append(h("p", { text: m("parent.km1.failure") }));
    // Development diagnostics (English only, like the rest of the preview's
    // development labels).
    const states = assets.manifest.states;
    // Each state is named with its character's name ("<walker>'s Point").
    const names = assets.messages.names || {};
    const label = (s) => (states[s] ? `${names[states[s].actor] || states[s].actor}'s ${states[s].label}` : s);
    const notSupplied = renderer.notSupplied().map((s) => {
      const stand = states[s].fallback && states[states[s].fallback]?.media;
      return `${label(s)} (${stand ? `${states[states[s].fallback].label} is shown instead` : "temporary development visual"})`;
    });
    if (notSupplied.length) notes.append(h("p", { class: "kid-not-supplied", text: `Character clips not supplied yet: ${notSupplied.join(", ")}.` }));
    const failures = renderer.failures();
    const stills = failures.video.filter((s) => states[s]?.media?.still && !failures.still.includes(s));
    const devs = [...new Set([...failures.video, ...failures.still])].filter((s) => !stills.includes(s));
    if (stills.length) notes.append(h("p", { class: "kid-media-failed", text: `Character clips that couldn't load (their still pictures are shown): ${stills.map(label).join(", ")}.` }));
    if (devs.length) notes.append(h("p", { class: "kid-media-failed", text: `Character media that couldn't load (shown as temporary development visuals): ${devs.map(label).join(", ")}.` }));
  }

  function openGrownups() {
    renderSummary();
    clock.pause();
    narrator.pause();
    renderer.pause();
    ui.dialog.el.showModal();
  }

  // --- Showing the state ----------------------------------------------------

  function controlVisible(name) {
    if (name === "speaker" || name === "grownups") return true;
    if (name === "tryagain") return S.revealed.has("tryagain") && (S.recovery || S.demoTry);
    if (name === "playagain") return S.revealed.has("playagain");
    return S.revealed.has(name);
  }

  function controlActive(name) {
    if (S.failed) return name === "grownups";
    if (name === "grownups") return true;
    // Stop is the child's only while their own play runs, once taught.
    if (S.playing) return name === "play" && S.playing === "child" && S.revealed.has("stop");
    if (name === "speaker") return S.mode !== "only" || S.allowed.has("speaker") || !S.busy;
    if (S.busy || !controlVisible(name)) return false;
    if (S.mode === "only") return S.allowed.has(name);
    if (S.mode !== "free") return false;
    if (name === "watch") return Boolean(S.lastPlay);
    if (name === "playagain") return false;
    return true;
  }

  function refresh() {
    if (!ui) return;
    for (const [name, el] of Object.entries(ui.controls)) {
      el.hidden = !controlVisible(name);
      const active = controlActive(name);
      if (active) el.removeAttribute("aria-disabled");
      else el.setAttribute("aria-disabled", "true");
    }
    // Play turns into Stop while a plan plays.
    const play = ui.controls.play;
    const stopping = Boolean(S.playing);
    play.dataset.control = stopping ? "stop" : "play";
    play.querySelector(".kid-btn-label").textContent = t(stopping ? "km1.ctl.stop" : "km1.ctl.play");
    play.replaceChild(icon(stopping ? "stop" : "play"), play.querySelector("svg"));
    ui.plan.hidden = !S.revealed.has("plan");
    ui.activity.dataset.mode = S.mode;
    ui.activity.toggleAttribute("data-failed", S.failed);
    // Focus is never left on a control that just disappeared.
    const focused = document.activeElement;
    if (focused && root.contains(focused) && focused.closest("[hidden]")) focusFirst();
  }

  function focusFirst() {
    const order = [...Object.values(ui.controls)].filter((el) => !el.hidden && !el.hasAttribute("aria-disabled") && el.dataset.control !== "speaker" && el.dataset.control !== "grownups");
    (order[0] || ui.controls.play).focus({ preventScroll: true });
  }

  function renderPlan(current = -1) {
    ui.slots.forEach((slot, i) => {
      clear(slot);
      const card = S.plan[i];
      slot.classList.toggle("is-current", i === current);
      slot.classList.toggle("is-filled", Boolean(card));
      if (card) slot.append(h("span", { class: `kid-card kid-card-${card}` }, icon(card), h("span", { class: "kid-card-label", text: t(`km1.ctl.${card}`) })));
      else slot.append(h("span", { class: "sr-only", text: t("km1.sr.slot.empty") }));
    });
    ui.plan.dataset.cards = S.plan.join(",");
    ui.planSummary.textContent = planText();
  }

  const planText = () => (S.plan.length ? t("km1.sr.plan", { count: S.plan.length, list: S.plan.map((c) => t(`km1.ctl.${c}`)).join(", ") + "." }) : t("km1.sr.plan.empty"));
  const announce = (text) => {
    ui.sr.textContent = text;
  };
  const announcePosition = () => announce(t("km1.sr.position", { n: S.at + 1, home: S.home + 1 }));

  function placeHome() {
    ui.scene.style.setProperty("--kid-home", S.home);
    ui.home.dataset.square = S.home;
    ui.friend.dataset.square = S.home;
  }

  // The friend waits at home in Part B; otherwise off the scene, with her
  // clips stopped.
  function showFriend(on) {
    ui.friend.hidden = !on;
    if (on) friendPose("friendRest");
    else renderer.clear("friend");
  }

  function lightHome(on) {
    ui.home.classList.toggle("is-lit", on);
  }

  // Moves the walker; its position is the activity's state, set first.
  async function moveWalker(square, ms, signal) {
    S.at = square;
    const duration = isReduced() ? 0 : clock.scale(ms);
    ui.walker.style.setProperty("--kid-move-ms", `${duration}ms`);
    ui.walker.style.setProperty("--kid-at", square);
    ui.walker.dataset.square = square;
    if (ms) await clock.wait(ms, signal);
  }

  function pose(state) {
    renderer.setState("walker", state);
    log({ type: "pose", state, at: S.at });
  }

  function friendPose(state) {
    renderer.setState("friend", state);
    log({ type: "friend", state, at: S.at });
  }

  // --- Narration -------------------------------------------------------------

  const say = (id, values, signal) => narrator.say(id, values, signal);

  // A line the child may cut short by acting (prompts, editor limits,
  // feedback in practice).
  function speakLine(id, values) {
    lineAbort?.abort();
    lineAbort = new AbortController();
    narrator.say(id, values, anySignal(lineAbort.signal, runAbort.signal)).catch(() => {});
  }

  // --- Actions (by the child or the guide) ---------------------------------

  async function returnWalker(signal) {
    if (S.at === 0 && S.recovery === false) return;
    S.recovery = false;
    pose("idle");
    if (S.at !== 0) await moveWalker(0, RETURN_MS, signal);
    refresh();
  }

  async function addCard(card, by, signal) {
    if (S.plan.length >= MAX_CARDS) {
      log({ type: "full" });
      ui.plan.classList.remove("is-full-flash");
      void ui.plan.offsetWidth;
      ui.plan.classList.add("is-full-flash");
      if (by === "child") speakLine("km1.fb.full");
      return { full: true };
    }
    await returnWalker(signal);
    S.plan.push(card);
    S.lastPlay = null;
    renderPlan();
    announce(planText());
    log({ type: "add", card, by });
    return { added: card };
  }

  async function removeCard(by, signal) {
    if (!S.plan.length) return { empty: true };
    await returnWalker(signal);
    S.plan.pop();
    S.lastPlay = null;
    renderPlan();
    announce(planText());
    log({ type: "remove", by });
    return { removed: true };
  }

  // Carries out the plan, one card at a time. The interpreter has already
  // decided every square and the outcome; the walker's pose follows each
  // action. Stop ends it early and sends the walker back to the start.
  async function playPlan({ by, slow = false, count = false, onAction } = {}) {
    if (!S.plan.length) {
      if (by === "child") speakLine("km1.fb.empty");
      log({ type: "empty" });
      return { empty: true };
    }
    const result = runPlan(S.plan, { home: S.home, part: S.part });
    playAbort = new AbortController();
    const signal = anySignal(runAbort.signal, playAbort.signal);
    S.playing = by;
    refresh();
    log({ type: "play", by, slow, plan: [...S.plan] });
    let steps = 0;
    try {
      if (S.at !== 0) await moveWalker(0, RETURN_MS, signal);
      for (const action of result.actions) {
        renderPlan(action.index);
        if (action.card === "step") {
          pose("step");
          steps += 1;
          if (count) narrator.say(`km1.num.${steps}`, {}, signal).catch(() => {});
          await moveWalker(action.to, slow ? SLOW_MOVE_MS : MOVE_MS, signal);
        } else {
          pose("wave");
          if (action.seen) {
            friendPose("friendGreeting");
            announce(t("km1.sr.wave.back"));
          }
          await clock.wait(slow ? SLOW_WAVE_MS : WAVE_MS, signal);
          if (action.seen) friendPose("friendRest");
        }
        log({ type: "action", card: action.card, from: action.from, to: action.to, at: S.at, seen: action.seen });
        // Consecutive Steps keep walking; otherwise back to Idle.
        const next = result.actions[action.index + 1];
        if (!(next && next.card === "step" && action.card === "step") || onAction) pose("idle");
        if (onAction) await onAction(action);
      }
    } catch (error) {
      if (!(isCancelled(error) && playAbort?.signal.aborted && !runAbort.signal.aborted)) throw error;
      // Stopped: not a result, so not a miss.
      renderPlan();
      pose("idle");
      if (!ui.friend.hidden) friendPose("friendRest");
      S.playing = null;
      await moveWalker(0, RETURN_MS, runAbort.signal);
      log({ type: "stopped", by });
      return { stopped: true };
    } finally {
      S.playing = null;
      playAbort = null;
      renderPlan();
      refresh();
    }
    announcePosition();
    S.lastPlay = { result, by };
    log({ type: "outcome", outcome: result.outcome, end: result.end, by, replay: slow });
    return result;
  }

  function stopPlay(by) {
    if (!playAbort) return;
    playAbort.abort();
    if (by === "child") speakLine("km1.fb.stopped");
  }

  async function watchAgain(signal) {
    if (!S.lastPlay) return {};
    const outcome = S.lastPlay.result.outcome;
    await say("km1.fb.replay", {}, signal);
    const result = await playPlan({ by: "child", slow: true, count: true });
    if (result.stopped) return result;
    if (outcome !== "success") {
      pose("think");
      await say({ short: "km1.why.short", past: "km1.why.past", waveearly: "km1.why.wave", nowave: "km1.why.nowave" }[outcome], {}, signal);
    }
    return result;
  }

  // The hint ladder (plan, section 6): one rung per tap on Help.
  async function helpRung(signal) {
    const first = S.rung === 0;
    S.rung += 1;
    if (S.rung === 3 && !S.plan.includes("step")) S.rung = 4;
    if (S.record && S.rung < 4) S.record.maxRung = Math.max(S.record.maxRung, S.rung);
    log({ type: "help", rung: S.rung });
    ui.controls.help.classList.remove("is-pulsing");
    const restPose = S.recovery ? "think" : "idle";
    if (first) await say("km1.fb.help", {}, signal);
    if (S.rung === 1) {
      lightHome(true);
      pose("point");
      await say("km1.hint.goal", {}, signal);
      lightHome(false);
      pose(restPose);
    } else if (S.rung === 2) {
      await say("km1.hint.count", {}, signal);
      for (let k = 1; k <= S.home; k++) {
        ui.squares[k].classList.add("is-lit");
        await say(`km1.num.${k}`, {}, signal);
      }
      for (const sq of ui.squares) sq.classList.remove("is-lit");
      if (S.part === "B") await say("km1.hint.wavelast", {}, signal);
    } else if (S.rung === 3) {
      await say("km1.hint.steps", {}, signal);
      let k = 0;
      for (const [i, card] of S.plan.entries()) {
        if (card !== "step") continue;
        k += 1;
        renderPlan(i);
        await say(`km1.num.${k}`, {}, signal);
      }
      renderPlan();
    } else {
      await showMe(signal);
    }
  }

  // Show me (rung 4): the guide fixes the plan in front of the child, plays
  // it (not the child's success: no celebration), then clears it.
  async function showMe(signal) {
    await say("km1.hint.show", {}, signal);
    if (S.record) S.record.shown = true;
    await returnWalker(signal);
    for (const edit of fixSteps(S.plan, stage().answer)) await guideTap(edit.do === "remove" ? "remove" : edit.card, {}, signal);
    await guideTap("play", {}, signal);
    while (S.plan.length) await guideTap("remove", {}, signal);
    await say("km1.hint.yourturn", {}, signal);
    S.rung = 0;
    S.missStreak = 0;
    S.lastPlay = null;
  }

  // What a control does, whoever taps it.
  function perform(name, { by, signal, onAction } = {}) {
    switch (name) {
      case "step":
      case "wave":
        return addCard(name, by, signal);
      case "remove":
        return removeCard(by, signal);
      case "play":
        return playPlan({ by, onAction });
      case "stop":
        stopPlay(by);
        return Promise.resolve({ stopped: true });
      case "tryagain":
        return returnWalker(signal).then(() => ({ tryagain: true }));
      case "watch":
        return watchAgain(signal);
      case "help":
        return helpRung(signal);
      case "speaker":
        return narrator.repeat(signal);
      default:
        return Promise.resolve({});
    }
  }

  // The guide's tap: the control is shown being tapped, then acts.
  async function guideTap(name, opts = {}, signal = runAbort.signal) {
    const el = ui.controls[name === "stop" ? "play" : name];
    el.classList.add("is-guide-tap");
    announce(t("km1.sr.demo", { control: el.querySelector(".kid-btn-label").textContent }));
    log({ type: "guide", control: name });
    try {
      await clock.wait(TAP_MS, signal);
    } finally {
      el.classList.remove("is-guide-tap");
    }
    return perform(name, { by: "guide", signal, ...opts });
  }

  // --- The child's controls ---------------------------------------------------

  function onControl(name) {
    if (name === "grownups") return openGrownups();
    if (name === "stop") return controlActive("play") ? stopPlay("child") : undefined;
    if (!controlActive(name)) return;
    if (name === "playagain") return replay();
    if (name === "speaker" && !(S.mode === "only" && S.allowed.has("speaker"))) {
      narrator.repeat(runAbort?.signal).catch(() => {});
      return;
    }
    if (S.mode === "only") {
      const w = waiter;
      waiter = null;
      S.mode = "locked";
      S.busy = true;
      root.querySelectorAll(".is-spotlit").forEach((el) => el.classList.remove("is-spotlit"));
      refresh();
      perform(name, { by: "child", signal: runAbort.signal })
        .then((result) => {
          S.busy = false;
          refresh();
          w?.resolve(result);
        })
        .catch((error) => {
          S.busy = false;
          w?.reject(error);
        });
      return;
    }
    if (S.mode === "free") freeAction(name);
  }

  async function freeAction(name) {
    lineAbort?.abort();
    idleAbort?.abort();
    S.busy = true;
    refresh();
    try {
      const result = await perform(name, { by: "child", signal: runAbort.signal });
      if (name === "play" && result && !result.stopped && !result.empty) await afterChildPlay(result);
    } catch (error) {
      if (!isCancelled(error)) fail(error);
      return;
    } finally {
      S.busy = false;
      refresh();
    }
    // Try again: back to building the plan.
    if (name === "tryagain") focusFirst();
    prompt();
  }

  async function afterChildPlay(result) {
    S.played = true;
    S.rung = 0;
    if (result.outcome === "success") {
      S.missStreak = 0;
      S.record.done = true;
      await celebrate(runAbort.signal);
      const done = practiceDone;
      practiceDone = null;
      done?.();
      return;
    }
    // A valid plan that missed the goal: a result, never an error.
    S.missStreak += 1;
    S.recovery = true;
    pose("think");
    refresh();
    speakLine("km1.fb.retry");
    if (S.missStreak === 2) ui.controls.help.classList.add("is-pulsing");
  }

  async function celebrate(signal) {
    pose("celebrate");
    await Promise.all([say("km1.fb.success", {}, signal), clock.wait(CELEBRATE_MS, signal)]);
    pose("idle");
  }

  // Guided prompts in practice (until the first Play): a prompt for each
  // plan length, and its hint once after 8 s without a new card.
  function prompt() {
    const prompts = stage()?.prompts;
    if (!prompts || S.played || S.mode !== "free") return;
    const k = S.plan.length;
    const p = prompts[k];
    if (!p) return;
    if (S.promptSaid !== k) {
      S.promptSaid = k;
      speakLine(p.say);
    }
    if (p.hint && S.hintSaid !== k) {
      idleAbort?.abort();
      idleAbort = new AbortController();
      clock
        .wait(HINT_AFTER_MS, anySignal(idleAbort.signal, runAbort.signal))
        .then(() => {
          if (S.plan.length !== k || S.played || S.busy) return;
          S.hintSaid = k;
          speakLine(p.hint);
        })
        .catch(() => {});
    }
  }

  // --- Stages ---------------------------------------------------------------

  function spotlight(name) {
    root.querySelectorAll(".is-spotlit").forEach((el) => el.classList.remove("is-spotlit"));
    if (name) ui.controls[name]?.classList.add("is-spotlit");
  }

  function makeCtx(signal) {
    return {
      say: (id, values) => say(id, values, signal),
      pose,
      lightHome,
      showFriend,
      reveal: (...names) => {
        for (const name of names) S.revealed.add(name);
        if (names.includes("tryagain")) S.demoTry = true;
        refresh();
      },
      spotlight,
      teach: async (name, id) => {
        spotlight(name);
        await say(id, {}, signal);
      },
      only: (names) =>
        new Promise((resolve, reject) => {
          S.mode = "only";
          S.allowed = new Set(names);
          refresh();
          ui.controls[names[0]].focus({ preventScroll: true });
          waiter = { resolve, reject };
          signal.addEventListener("abort", () => reject(new Cancelled()), { once: true });
        }).finally(() => {
          S.allowed = new Set();
          spotlight(null);
          refresh();
        }),
      guideTap: (name, opts) => guideTap(name, opts, signal),
      guideStop: async () => {
        // Stopped during the second Step, so the stop is seen.
        const playing = guideTap("play", {}, signal);
        await clock.wait(TAP_MS + MOVE_MS / 4, signal);
        await guideTap("stop", {}, signal);
        await playing;
      },
      resetPlan: async () => {
        S.plan = [];
        S.lastPlay = null;
        renderPlan();
        await returnWalker(signal);
      },
      succeed: async () => {
        if (S.lastPlay?.result.outcome !== "success") throw new Error("KM1: a guided play didn't reach the goal");
        await celebrate(signal);
      },
      practice: () =>
        new Promise((resolve, reject) => {
          S.mode = "free";
          refresh();
          focusFirst();
          practiceDone = resolve;
          signal.addEventListener("abort", () => reject(new Cancelled()), { once: true });
          prompt();
        }).finally(() => {
          S.mode = "locked";
          idleAbort?.abort();
          refresh();
        }),
    };
  }

  async function startStage(index, signal) {
    const st = STAGES[index];
    S.stage = index;
    ui.activity.dataset.stage = st.id;
    log({ type: "stage", id: st.id });
    if (hooks().failAt === st.id) {
      delete hooks().failAt;
      throw new Error(`KM1: simulated failure at ${st.id}`);
    }
    S.mode = "locked";
    S.allowed = new Set();
    S.busy = false;
    S.recovery = false;
    S.demoTry = false;
    S.missStreak = 0;
    S.rung = 0;
    S.played = false;
    S.promptSaid = -1;
    S.hintSaid = -1;
    S.home = st.home;
    S.part = st.part;
    ui.controls.help.classList.remove("is-pulsing");
    placeHome();
    showFriend(st.part === "B" && !st.teaches.includes("friend"));
    if (!st.keepPlan) {
      S.plan = [];
      S.lastPlay = null;
      renderPlan();
      pose("idle");
      await moveWalker(0, 0, signal);
    }
    S.record = st.practice ? (S.summary[st.id] = { maxRung: 0, shown: false, done: false }) : null;
    spotlight(null);
    refresh();
  }

  async function runFrom(index) {
    runAbort?.abort();
    playAbort?.abort();
    renderer.setState("walker", "idle");
    runAbort = new AbortController();
    const signal = runAbort.signal;
    S.failed = false;
    ui.failure.hidden = true;
    // What the earlier stages revealed (for Restart).
    S.revealed = new Set(["speaker"]);
    for (const st of STAGES.slice(0, index)) for (const name of st.teaches) S.revealed.add(name);
    refresh();
    try {
      for (let i = index; i < STAGES.length; i++) {
        await startStage(i, signal);
        await STAGES[i].run(makeCtx(signal));
      }
    } catch (error) {
      if (isCancelled(error) && signal.aborted) return;
      fail(error);
    }
  }

  // A system failure: never the child's doing, so it never looks like a
  // missed goal (no walker pose, no retry wording).
  function fail(error) {
    console.error("KM1:", error);
    log({ type: "failure", message: String(error?.message || error) });
    runAbort?.abort();
    playAbort?.abort();
    lineAbort?.abort();
    idleAbort?.abort();
    narrator.stop();
    S.failed = true;
    S.notes.add("failure");
    S.playing = null;
    S.busy = false;
    ui.caption.textContent = t("km1.fb.system");
    ui.caption.dataset.id = "km1.fb.system";
    ui.failure.hidden = false;
    refresh();
    ui.restart.focus();
  }

  function restartStage() {
    runFrom(Math.max(0, S.stage));
    focusFirst();
  }

  function replay() {
    S.summary = {};
    runFrom(0);
  }

  function begin() {
    ui.intro.hidden = true;
    ui.activity.hidden = false;
    S.summary = {};
    ui.activity.focus({ preventScroll: true });
    // Tests may start at a later stage (window.__km1TestHooks.startAt).
    runFrom(Math.max(0, STAGES.findIndex((st) => st.id === hooks().startAt)));
  }

  function resetToIntro() {
    runAbort?.abort();
    playAbort?.abort();
    lineAbort?.abort();
    idleAbort?.abort();
    narrator?.stop();
    if (ui?.dialog.el.open) ui.dialog.el.close();
    clock.resume();
    if (!ui) return;
    S.stage = -1;
    S.plan = [];
    S.revealed = new Set(["speaker"]);
    S.mode = "locked";
    S.playing = null;
    S.failed = false;
    ui.failure.hidden = true;
    ui.caption.textContent = "";
    ui.intro.hidden = false;
    ui.activity.hidden = true;
    renderPlan();
    showFriend(false);
    renderer.setState("walker", "idle");
    moveWalker(0, 0);
    refresh();
  }

  // --- The view ---------------------------------------------------------------

  async function enter() {
    if (!loading) {
      loading = load().then(
        (loaded) => {
          assets = loaded;
          build();
          renderPlan();
          placeHome();
          showFriend(false);
          renderer.setState("walker", "idle");
          renderer.preload();
          refresh();
        },
        (error) => {
          loading = null;
          showLoadFailure(error);
          throw error;
        },
      );
    }
    try {
      await loading;
    } catch {
      return;
    }
    active = true;
    resetToIntro();
    if (!document.hidden) renderer.resume();
    ui.bar.querySelector(".kid-title").focus({ preventScroll: true });
  }

  // Leaving Kid Mode stops every clip; nothing plays until it is entered
  // again.
  function leave() {
    active = false;
    resetToIntro();
    renderer?.pause();
  }

  // A hidden page plays no clips (the activity itself carries on as before).
  document.addEventListener("visibilitychange", () => {
    if (!renderer || !active) return;
    if (document.hidden) renderer.pause();
    else if (!ui.dialog.el.open) renderer.resume();
  });

  return { enter, leave, controls: CONTROLS };
}
