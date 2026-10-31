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
import * as KM1 from "./km1.js";
import * as KM2 from "./km2.js";
import * as KM3 from "./km3.js";
import { runPlan, fixSteps, isRepeat, repeatCard, cardKey, withinLimits, COUNTS as KM3_COUNTS, MAX_CARDS, SQUARES } from "./interpreter.js";
import { createClock, Cancelled, isCancelled } from "./clock.js";
import { createNarrator } from "./narrator.js";
import { createCharacterRenderer } from "./renderer.js";
import { TIMING } from "./timing.js";

// The three activities in the preview (each builds on the one before, its
// prerequisite). Each has its stages, the parent text of its introduction
// and Grown-ups panel, the names of its practice tasks in the parent
// summary, and the activities before and after it. The board, cards,
// characters and controls are shared.
const ACTIVITIES = {
  km1: {
    id: "km1",
    stages: KM1.STAGES,
    revealed: ["speaker"],
    intro: ["parent.km1.what", "parent.km1.how", "parent.km1.keys", "parent.km1.time", "parent.km1.sound", "parent.km1.privacy"],
    grownups: ["parent.km1.concept", "parent.km1.question", "parent.km1.hint", "parent.km1.signs", "parent.km1.misses", "parent.km1.caution", "parent.km1.offline"],
    tasks: { a2: "parent.km1.summary.a2", b: "parent.km1.summary.b", indep: "parent.km1.summary.indep" },
    next: "km2",
  },
  km2: {
    id: "km2",
    stages: KM2.STAGES,
    // KM1 taught these; KM2 starts with them on screen.
    revealed: KM2.FROM_KM1,
    intro: ["parent.km2.what", "parent.km2.simple", "parent.km2.prereq", "parent.km2.new", "parent.km1.how", "parent.km1.keys", "parent.km2.time", "parent.km1.sound", "parent.km1.privacy"],
    grownups: ["parent.km2.concept", "parent.km2.question", "parent.km2.hint", "parent.km2.signs", "parent.km1.misses", "parent.km1.caution", "parent.km2.offline"],
    tasks: { fix1: "parent.km2.summary.fix1", fix2: "parent.km2.summary.fix2", indep: "parent.km2.summary.indep" },
    prereq: "km1",
    next: "km3",
  },
  km3: {
    id: "km3",
    stages: KM3.STAGES,
    // KM1's controls and KM2's choosing start on screen.
    revealed: KM3.FROM_EARLIER,
    intro: ["parent.km3.what", "parent.km3.simple", "parent.km3.prereq", "parent.km3.new", "parent.km1.how", "parent.km1.keys", "parent.km3.time", "parent.km1.sound", "parent.km1.privacy"],
    grownups: ["parent.km3.concept", "parent.km3.question", "parent.km3.hint", "parent.km3.signs", "parent.km1.misses", "parent.km1.caution", "parent.km3.offline"],
    tasks: { g1: "parent.km3.summary.g1", g2: "parent.km3.summary.g2", indep: "parent.km3.summary.indep" },
    prereq: "km2",
  },
};

const MESSAGES_URLS = ["kid-mode/locales/en/km1.json", "kid-mode/locales/en/km2.json", "kid-mode/locales/en/km3.json"];
const MANIFEST_URL = "assets/kid/km1-manifest.json";

// Pace (plan, section 3): ui/js/kid/timing.js.
const { MOVE_MS, SLOW_MOVE_MS, WAVE_MS, SLOW_WAVE_MS, CELEBRATE_MS, RETURN_MS, TAP_MS, HINT_AFTER_MS, REPEAT_GAP_MS } = TIMING;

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
  repeat: "M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4",
  goon: "M4 12h14M13 6l6 6-6 6",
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

  // The activity being shown (KM1 unless the visitor chose KM2).
  let act = ACTIVITIES.km1;
  // The parent summary, per activity, in page memory only: a reload, or
  // Start or Play again for that activity, clears it.
  const summaries = { km1: {}, km2: {}, km3: {} };

  // Activity state. Everything shown is derived from this.
  const S = {
    stage: -1,
    plan: [],
    // KM2: the card chosen in the plan (its index), or -1.
    selected: -1,
    // KM3: the child has tapped a count in this task; a working plan of
    // separate Steps has been offered the Repeat card (Go on is shown).
    countTapped: false,
    offer: false,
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
    summary: summaries.km1,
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
  const STAGES_OF = () => act.stages;
  const stage = () => STAGES_OF()[S.stage];
  const t = (id, values) => narrator.text(id, values);
  const log = (event) => hooks().events?.push(event);

  // --- Loading -------------------------------------------------------------

  async function load() {
    const get = async (url) => {
      const response = await fetch(url, { cache: "no-store" });
      if (!response.ok) throw new Error(`${url}: ${response.status}`);
      return response.json();
    };
    const [km1, km2, km3, manifest] = await Promise.all([...MESSAGES_URLS.map(get), get(MANIFEST_URL)]);
    // One catalogue: KM2's and KM3's IDs are their own (km2.*, km3.*,
    // parent.km2.*, parent.km3.*, kid.*); the names are set once, in
    // km1.json.
    const messages = { ...km1, messages: { ...km1.messages, ...km2.messages, ...km3.messages } };
    for (const id of ["km1.fb.system", "parent.km1.start", "parent.km2.title", "parent.km3.title"]) if (!messages.messages?.[id]) throw new Error(`messages: no ${id}`);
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
      h("h1", { class: "kid-title", tabindex: "-1", text: m("kid.title.km1") }),
      h("span", { class: "kid-bar-note", text: m("parent.km1.dev.readaloud") }),
      button("speaker", m("km1.ctl.hear")),
      button("grownups", m("km1.ctl.grownups")));

    const start = h("button", { type: "button", class: "kid-btn kid-start", text: m("parent.km1.start") });
    start.addEventListener("click", () => begin());
    // The activity's prerequisite: a way back to the one before.
    const prereq = h("button", { type: "button", class: "kid-btn kid-prereq" });
    prereq.addEventListener("click", () => chooseActivity(act.prereq));
    const introText = h("div", { class: "kid-intro-text" });
    const intro = h("section", { class: "kid-intro", "aria-labelledby": "kidIntroTitle" },
      chooser("intro"),
      h("h2", { id: "kidIntroTitle", tabindex: "-1" }),
      h("p", { class: "kid-dev-note", text: m("parent.km1.dev.note") }),
      introText,
      h("div", { class: "kid-intro-actions" }, start, prereq));

    const squares = [...Array(SQUARES)].map((_, i) => h("div", { class: "kid-square", dataset: { index: i } }, i === 0 ? h("span", { class: "kid-square-label", text: "Start" }) : null));
    const home = h("div", { class: "kid-home" }, h("span", { class: "kid-dev-tag", text: "Temporary development visual" }));
    // Home's label is drawn after the friend, so the friend never covers it.
    const homeLabel = h("span", { class: "kid-home-label", text: "Home" });
    const walker = actor("walker", walkerName);
    const friend = actor("friend", friendName);
    const scene = h("div", { class: "kid-scene", "aria-hidden": "true" },
      h("div", { class: "kid-lane kid-lane-home" }, home, friend, homeLabel),
      h("div", { class: "kid-lane kid-lane-path" }, ...squares, walker));

    const slots = [...Array(MAX_CARDS)].map(() => h("li", { class: "kid-slot" }));
    const plan = h("ol", { class: "kid-plan", "aria-label": "Plan" }, ...slots);
    const compare = buildCompare();

    const controls = {};
    for (const name of ["step", "wave"]) controls[name] = button(name, m(`km1.ctl.${name}`), { "aria-describedby": "kidPlanSummary" });
    controls.repeat = button("repeat", m("km3.ctl.repeat"), { "aria-describedby": "kidPlanSummary" });
    controls.repeat.querySelector("svg").after(icon("step"));
    for (const name of ["play", "remove", "tryagain", "watch", "help", "playagain"]) controls[name] = button(name, m(`km1.ctl.${name}`));
    // KM3: the Repeat card's count, 2 or 3 (aria-pressed: the count it has
    // now; a tick and a heavy outline, not colour alone).
    for (const n of KM3_COUNTS) {
      controls[`count${n}`] = h("button", { type: "button", class: "kid-btn kid-count-btn", dataset: { control: `count${n}` }, "aria-pressed": "false" },
        h("span", { class: "kid-count-num", "aria-hidden": "true", text: String(n) }),
        h("span", { class: "kid-pips", "aria-hidden": "true" }, ...[...Array(n)].map(() => h("span", { class: "kid-pip" }))),
        h("span", { class: "kid-btn-label", text: m(`km3.ctl.count${n}`) }));
      controls[`count${n}`].addEventListener("click", () => onControl(`count${n}`));
    }
    const count = h("div", { class: "kid-count", role: "group", "aria-labelledby": "kidCountLabel", hidden: true },
      h("span", { id: "kidCountLabel", class: "kid-count-label", text: m("km3.ctl.count") }),
      controls.count2, controls.count3);
    controls.goon = button("goon", m("km3.ctl.goon"));
    // After an activity: an optional way on to the next one (for the
    // grown-up; not narrated).
    controls.next = h("button", { type: "button", class: "kid-btn kid-next", dataset: { control: "next" } });
    controls.next.addEventListener("click", () => onControl("next"));
    controls.speaker = bar.querySelector('[data-control="speaker"]');
    controls.grownups = bar.querySelector('[data-control="grownups"]');
    const planSummary = h("p", { id: "kidPlanSummary", class: "sr-only" });

    const restart = h("button", { type: "button", class: "kid-btn kid-restart", text: m("km1.ctl.restart") });
    restart.addEventListener("click", () => restartStage());
    const failure = h("div", { class: "kid-failure", role: "alert", hidden: true },
      h("p", { class: "kid-failure-title", text: m("km1.fb.system") }),
      restart);

    const activity = h("section", { class: "kid-activity", "aria-label": m("kid.title.km1"), tabindex: "-1", hidden: true },
      caption,
      h("div", { class: "kid-board" }, scene, compare.el, h("div", { class: "kid-plan-row" }, plan, controls.remove), planSummary),
      h("div", { class: "kid-panel" },
        h("div", { class: "kid-cards", role: "group", "aria-label": "Cards" }, controls.step, controls.wave, controls.repeat),
        count,
        h("div", { class: "kid-actions", role: "group", "aria-label": "Actions" }, controls.play, controls.watch, controls.help, controls.tryagain, controls.goon, controls.playagain, controls.next)),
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
    ui = { bar, intro, introText, prereq, activity, caption, sr, scene, squares, home, walker, friend, plan, slots, planSummary, controls, count, compare, failure, restart, dialog, start };
    renderActivity();
  }

  // The development preview's activity chooser (in the introduction and
  // the Grown-ups panel): not part of either activity, never narrated.
  function chooser(where) {
    const m = (id) => narrator.text(id);
    const group = h("div", { class: "kid-chooser", role: "group", "aria-label": m("parent.kid.activities") },
      h("span", { class: "kid-chooser-label", "aria-hidden": "true", text: m("parent.kid.activities") }),
      ...Object.keys(ACTIVITIES).map((id, i) => {
        const b = h("button", { type: "button", class: "kid-btn kid-choose-activity", dataset: { activity: id }, text: `${i + 1}. ${m(`kid.title.${id}`)}` });
        b.addEventListener("click", () => {
          if (where === "grownups") ui.dialog.el.close();
          chooseActivity(id);
        });
        return b;
      }));
    return group;
  }

  // KM3's introduction: two plans side by side, Step, Step and Repeat Step
  // × 2, each with the two Steps it makes. Shown only while the
  // introduction talks about it; described for screen readers.
  function buildCompare() {
    const m = (id) => narrator.text(id);
    const steps = (which) => h("span", { class: "kid-compare-steps", dataset: { which } }, ...[1, 2].map((n) => h("span", { class: "kid-compare-step", dataset: { n } }, icon("step"))));
    const row = (which, label, cards) =>
      h("div", { class: "kid-compare-row", dataset: { which } },
        h("span", { class: "kid-compare-label", text: label }),
        h("span", { class: "kid-compare-cards" }, ...cards.map((c) => h("span", { class: "kid-compare-card" }, cardFace(c)))),
        h("span", { class: "kid-compare-makes", "aria-hidden": "true", text: "→" }),
        steps(which));
    const el = h("figure", { class: "kid-compare", hidden: true },
      h("figcaption", { class: "sr-only", text: m("km3.compare.sr") }),
      h("div", { "aria-hidden": "true" },
        row("plain", m("km3.compare.plan1"), ["step", "step"]),
        row("repeat", m("km3.compare.plan2"), [repeatCard(2)])));
    return { el };
  }

  // Shows the activity's title, introduction and Grown-ups text.
  function renderActivity() {
    const m = (id) => narrator.text(id);
    const title = m(`kid.title.${act.id}`);
    ui.bar.querySelector(".kid-title").textContent = title;
    ui.activity.setAttribute("aria-label", title);
    ui.activity.dataset.activity = act.id;
    ui.intro.querySelector("h2").textContent = m(`parent.${act.id}.title`);
    clear(ui.introText).append(...act.intro.map((id) => h("p", { text: m(id) })));
    ui.prereq.hidden = !act.prereq;
    if (act.prereq) ui.prereq.textContent = m(`parent.${act.id}.prereq.go`);
    if (act.next) ui.controls.next.textContent = m(`parent.kid.next.${act.next}`);
    clear(ui.dialog.about).append(...act.grownups.map((id) => h("p", { text: m(id) })));
    for (const b of root.querySelectorAll(".kid-choose-activity")) b.setAttribute("aria-pressed", String(b.dataset.activity === act.id));
  }

  // Switching activity: whatever was running stops (resetToIntro cancels
  // every wait, play, line and clip callback), and the chosen activity's
  // introduction is shown. Each activity's summary is kept separately.
  function chooseActivity(id) {
    if (!ACTIVITIES[id]) return;
    resetToIntro();
    act = ACTIVITIES[id];
    S.summary = summaries[act.id];
    log({ type: "activity", id });
    renderActivity();
    ui.intro.querySelector("h2").focus({ preventScroll: true });
  }

  function buildGrownups() {
    const m = (id) => narrator.text(id);
    const sound = h("input", { type: "checkbox", id: "kidSound", checked: true });
    sound.addEventListener("change", () => narrator.setSound(sound.checked));
    const summary = h("div", { class: "kid-summary" });
    const notes = h("div", { class: "kid-notes" });
    const close = h("button", { type: "button", class: "kid-btn kid-close", text: m("parent.km1.close") });
    const exit = h("button", { type: "button", class: "kid-btn kid-exit", text: m("parent.km1.exit") });
    const about = h("div", { class: "kid-grownups-about" });
    const el = h("dialog", { class: "kid-grownups", "aria-labelledby": "kidGrownupsTitle" },
      h("h2", { id: "kidGrownupsTitle", text: m("km1.ctl.grownups") }),
      h("p", { class: "kid-dev-note", text: m("parent.km1.dev.note") }),
      about,
      h("h3", { text: m("parent.km1.summary.title") }),
      summary,
      notes,
      h("p", { class: "kid-sound-row" }, sound, h("label", { for: "kidSound", text: m("parent.km1.sound.toggle") })),
      chooser("grownups"),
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
    return { el, about, summary, notes };
  }

  function renderSummary() {
    const m = (id) => narrator.text(id);
    const { summary, notes } = ui.dialog;
    // Each activity's tasks: how each went this visit (page memory only).
    const tables = Object.values(ACTIVITIES).map((a) => {
      const rows = a.stages.filter((s) => s.practice).map((s) => {
        const r = summaries[a.id][s.id];
        let how = !r || !r.done ? m("parent.km1.summary.notyet") : r.shown ? m("parent.km1.summary.shown") : r.maxRung > 0 ? m("parent.km1.summary.hints") : m("parent.km1.summary.own");
        // KM3: done with separate Steps, not Repeat.
        if (r?.done && r.plain) how += ` ${m("parent.km3.summary.plain")}`;
        return h("tr", {}, h("th", { scope: "row", text: m(a.tasks[s.id]) }), h("td", { text: how }));
      });
      return h("table", { dataset: { activity: a.id } }, h("caption", { text: m(`kid.title.${a.id}`) }), h("tbody", {}, ...rows));
    });
    clear(summary).append(...tables);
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
    // Next activity: only once an activity with a next one is finished.
    if (name === "next") return Boolean(act.next) && S.revealed.has("playagain");
    if (name === "count2" || name === "count3") return S.revealed.has("count");
    // Go on: only while a working plan of separate Steps is offered Repeat.
    if (name === "goon") return S.offer;
    return S.revealed.has(name);
  }

  function controlActive(name) {
    if (S.failed) return name === "grownups";
    if (name === "grownups") return true;
    // Stop is the child's only while their own play runs, once taught.
    if (S.playing) return name === "play" && S.playing === "child" && S.revealed.has("stop");
    if (name === "speaker") return S.mode !== "only" || S.allowed.has("speaker") || !S.busy;
    if (S.busy || !controlVisible(name)) return false;
    if (S.mode === "only") return S.allowed.has(name) || (name === "next" && S.allowed.has("playagain"));
    if (S.mode !== "free") return false;
    if (name === "watch") return Boolean(S.lastPlay);
    if (name === "playagain" || name === "next") return false;
    // A count needs a Repeat card to change.
    if (name === "count2" || name === "count3") return countTarget() >= 0;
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
    // The count controls show the count of the card they would change.
    ui.count.hidden = !S.revealed.has("count");
    const target = countTarget();
    for (const n of KM3_COUNTS) ui.controls[`count${n}`].setAttribute("aria-pressed", String(target >= 0 && S.plan[target].count === n));
    // The plan's cards can be chosen (KM2) when the controls can be used.
    const choosing = S.revealed.has("choose");
    for (const b of ui.plan.querySelectorAll(".kid-slot-btn")) {
      if (choosing && controlActive("choose")) b.removeAttribute("aria-disabled");
      else b.setAttribute("aria-disabled", "true");
    }
    ui.activity.dataset.mode = S.mode;
    ui.activity.toggleAttribute("data-failed", S.failed);
    // Focus is never left on a control that just disappeared.
    const focused = document.activeElement;
    if (focused && root.contains(focused) && focused.closest("[hidden]")) focusFirst();
  }

  // The Repeat card the count controls change: the chosen card if it is
  // one, otherwise the last Repeat card in the plan (as Remove takes the
  // chosen card, otherwise the last), or -1.
  function countTarget() {
    if (isRepeat(S.plan[S.selected])) return S.selected;
    return S.plan.map(isRepeat).lastIndexOf(true);
  }

  function focusFirst() {
    const order = [...Object.values(ui.controls)].filter((el) => !el.hidden && !el.hasAttribute("aria-disabled") && el.dataset.control !== "speaker" && el.dataset.control !== "grownups");
    (order[0] || ui.controls.play).focus({ preventScroll: true });
  }

  // The plan's slots. Once choosing is taught (KM2), each card is a button:
  // tap it to choose it (again to un-choose); the chosen card is marked with
  // a "Chosen" label and a heavy dashed outline, not by colour alone.
  // hinted: a card Help points to. iteration: while a Repeat card runs,
  // which of its Steps is running (its markers fill in turn).
  function renderPlan(current = -1, hinted = -1, iteration = 0) {
    const choosing = S.revealed.has("choose");
    ui.slots.forEach((slot, i) => {
      clear(slot);
      const card = S.plan[i];
      slot.classList.toggle("is-current", i === current);
      slot.classList.toggle("is-filled", Boolean(card));
      slot.classList.toggle("is-chosen", Boolean(card) && i === S.selected);
      slot.classList.toggle("is-hinted", Boolean(card) && i === hinted);
      if (!card) {
        delete slot.dataset.iteration;
        slot.append(h("span", { class: "sr-only", text: t("km1.sr.slot.empty") }));
        return;
      }
      const now = i === current && isRepeat(card) ? iteration : 0;
      if (now) slot.dataset.iteration = `${now}/${card.count}`;
      else delete slot.dataset.iteration;
      const face = cardFace(card, now);
      if (!choosing) {
        slot.append(face);
        return;
      }
      const b = h("button", { type: "button", class: "kid-slot-btn", dataset: { index: i }, "aria-pressed": String(i === S.selected), "aria-label": isRepeat(card) ? t("km3.sr.card.repeat", { n: i + 1, count: card.count }) : t("km2.sr.card", { n: i + 1, card: t(`km1.ctl.${card}`) }) }, face);
      if (i === S.selected) b.append(h("span", { class: "kid-chosen-tag", "aria-hidden": "true", text: t("km2.sr.chosen.label") }));
      b.addEventListener("click", () => onChoose(i));
      slot.append(b);
    });
    ui.plan.dataset.cards = S.plan.map(cardKey).join(",");
    ui.plan.dataset.selected = S.selected;
    ui.planSummary.textContent = planText();
    if (ui) refresh();
  }

  // A card's picture and words. Repeat Step: the repeat and Step symbols,
  // the count ("× 2") and one marker per repeated Step; while it runs, the
  // markers of the Steps done and running are filled (the running one also
  // ringed), so progress is seen without reading.
  function cardFace(card, iteration = 0) {
    if (!isRepeat(card)) return h("span", { class: `kid-card kid-card-${card}` }, icon(card), h("span", { class: "kid-card-label", text: t(`km1.ctl.${card}`) }));
    const pips = [...Array(card.count)].map((_, k) => h("span", { class: `kid-pip${k < iteration ? " is-done" : ""}${k + 1 === iteration ? " is-now" : ""}` }));
    return h("span", { class: "kid-card kid-card-repeat", dataset: { count: card.count } },
      h("span", { class: "kid-card-icons" }, icon("repeat"), icon("step")),
      h("span", { class: "kid-card-count", text: `× ${card.count}` }),
      h("span", { class: "kid-pips" }, ...pips));
  }

  const cardLabel = (c) => (isRepeat(c) ? t("km3.sr.repeat", { count: c.count }) : t(`km1.ctl.${c}`));
  const planText = () => (S.plan.length ? t("km1.sr.plan", { count: S.plan.length, list: S.plan.map(cardLabel).join(", ") + "." }) : t("km1.sr.plan.empty"));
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

  // An editor limit: the plan is unchanged (never cut short), and the
  // child hears why.
  function refuse(type, line, by) {
    log({ type });
    ui.plan.classList.remove("is-full-flash");
    void ui.plan.offsetWidth;
    ui.plan.classList.add("is-full-flash");
    if (by === "child") speakLine(line);
  }

  async function addCard(name, by, signal) {
    if (S.plan.length >= MAX_CARDS) {
      refuse("full", "km1.fb.full", by);
      return { full: true };
    }
    // A Repeat Step card starts at 2.
    const card = name === "repeat" ? repeatCard(2) : name;
    // KM3: no more Steps than the path has squares (interpreter.js).
    if (!withinLimits([...S.plan, card])) {
      refuse("toomany", "km3.fb.toomany", by);
      return { toomany: true };
    }
    await returnWalker(signal);
    // A new card always goes on the end; a chosen card stays where it is.
    S.selected = -1;
    S.plan.push(card);
    S.lastPlay = null;
    renderPlan();
    announce(planText());
    log({ type: "add", card: cardKey(card), by });
    return { added: card };
  }

  // KM3: sets the count of the Repeat card the count controls change. The
  // old result is out of date, as after any edit.
  async function setCount(count, by, signal) {
    const index = countTarget();
    if (index < 0) return { count: null };
    if (by === "child") S.countTapped = true;
    const changed = repeatCard(count);
    if (!withinLimits(S.plan.map((c, i) => (i === index ? changed : c)))) {
      refuse("toomany", "km3.fb.toomany", by);
      return { toomany: true };
    }
    await returnWalker(signal);
    S.plan[index] = changed;
    S.lastPlay = null;
    renderPlan();
    announce(t("km3.sr.count", { count }));
    log({ type: "count", index, count, by });
    return { count };
  }

  // Remove takes the chosen card away (KM2), or else the last card.
  async function removeCard(by, signal) {
    if (!S.plan.length) return { empty: true };
    await returnWalker(signal);
    const index = S.selected >= 0 && S.selected < S.plan.length ? S.selected : S.plan.length - 1;
    const [card] = S.plan.splice(index, 1);
    S.selected = -1;
    S.lastPlay = null;
    renderPlan();
    announce(planText());
    log({ type: "remove", by, index, card: cardKey(card) });
    return { removed: true, index, card };
  }

  // Choosing a card in the plan (KM2). Choosing changes nothing in the plan
  // and doesn't move the walker, so a missed result stays on the board to
  // compare with while the child looks for the card.
  function chooseCard(index, by) {
    if (index < 0 || index >= S.plan.length) return { chosen: -1 };
    S.selected = S.selected === index ? -1 : index;
    renderPlan();
    announce(S.selected >= 0 ? t("km2.sr.chosen", { n: index + 1, card: cardLabel(S.plan[index]) }) : t("km2.sr.unchosen"));
    log({ type: "choose", index: S.selected, by });
    return { chosen: S.selected };
  }

  function onChoose(index) {
    if (!controlActive("choose")) return;
    if (S.mode === "only") {
      if (!S.allowed.has("choose")) return;
      onControl("choose", index);
    } else {
      lineAbort?.abort();
      chooseCard(index, "child");
      guidedPrompt();
    }
    ui.plan.querySelector(`.kid-slot-btn[data-index="${index}"]`)?.focus({ preventScroll: true });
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
    if (S.selected >= 0) {
      S.selected = -1;
      renderPlan();
    }
    playAbort = new AbortController();
    const signal = anySignal(runAbort.signal, playAbort.signal);
    S.playing = by;
    refresh();
    log({ type: "play", by, slow, plan: S.plan.map(cardKey) });
    let steps = 0;
    try {
      if (S.at !== 0) await moveWalker(0, RETURN_MS, signal);
      for (const action of result.actions) {
        // A repeated Step: its card stays lit, and its markers show which
        // time this is (announced too).
        renderPlan(action.index, -1, action.iteration || 0);
        if (action.iteration) announce(t("km3.sr.iteration", { n: action.iteration, count: action.of }));
        if (action.card === "step") {
          pose("step");
          steps += 1;
          if (count) narrator.say(`km1.num.${steps}`, {}, signal).catch(() => {});
          await moveWalker(action.to, slow ? SLOW_MOVE_MS : MOVE_MS, signal);
          // Each repeated Step is its own movement: a short beat after it.
          if (action.iteration) await clock.wait(REPEAT_GAP_MS, signal);
        } else {
          pose("wave");
          if (action.seen) {
            friendPose("friendGreeting");
            announce(t("km1.sr.wave.back"));
          }
          await clock.wait(slow ? SLOW_WAVE_MS : WAVE_MS, signal);
          if (action.seen) friendPose("friendRest");
        }
        log({ type: "action", card: action.card, from: action.from, to: action.to, at: S.at, seen: action.seen, ...(action.iteration ? { index: action.index, iteration: action.iteration, of: action.of } : {}) });
        // Consecutive Steps keep walking; otherwise back to Idle.
        const next = result.actions[action.k + 1];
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
      for (const id of whyIds(result)) await say(id, {}, signal);
    }
    return result;
  }

  // Why a valid plan missed: KM1's reasons, or KM2's and KM3's more
  // specific ones.
  function whyIds(result) {
    if (act.id === "km2") return KM2.reasons(result, S.home);
    if (act.id === "km3") return KM3.reasons(result, S.plan, S.home);
    return [{ short: "km1.why.short", past: "km1.why.past", waveearly: "km1.why.wave", nowave: "km1.why.nowave" }[result.outcome]];
  }

  // The hint ladder (plan, section 6): one rung per tap on Help.
  async function helpRung(signal) {
    if (act.id === "km2") return repairHint(signal);
    if (act.id === "km3") return repeatHint(signal);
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
  function perform(name, { by, signal, onAction, index, count } = {}) {
    switch (name) {
      case "step":
      case "wave":
      case "repeat":
        return addCard(name, by, signal);
      case "count2":
      case "count3":
        return setCount(Number(name.slice(5)), by, signal);
      case "goon":
        return goOn();
      case "remove":
        return removeCard(by, signal);
      case "choose":
        return Promise.resolve(chooseCard(index, by));
      case "play":
        return playPlan({ by, onAction, count });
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
    const el = name === "choose" ? ui.plan.querySelector(`.kid-slot-btn[data-index="${opts.index}"]`) : ui.controls[name === "stop" ? "play" : name];
    el.classList.add("is-guide-tap");
    announce(t("km1.sr.demo", { control: name === "choose" ? el.getAttribute("aria-label") : el.querySelector(".kid-btn-label").textContent }));
    log({ type: "guide", control: name });
    try {
      await clock.wait(TAP_MS, signal);
    } finally {
      el.classList.remove("is-guide-tap");
    }
    return perform(name, { by: "guide", signal, ...opts });
  }

  // --- The child's controls ---------------------------------------------------

  function onControl(name, index) {
    if (name === "grownups") return openGrownups();
    if (name === "next") return controlActive("next") ? chooseActivity(act.next) : undefined;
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
      perform(name, { by: "child", signal: runAbort.signal, index })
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
    if (act.id !== "km1") spotlight(null);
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
      // KM3: a working plan of separate Steps is a success, never wrong;
      // the child is offered (not told) to make it with Repeat, or to go on.
      if (act.id === "km3" && !S.plan.some(isRepeat)) {
        S.record.plain = true;
        S.offer = true;
        refresh();
        spotlight("goon");
        speakLines(["km3.fb.plain", "km3.fb.offer"]);
        return;
      }
      if (act.id === "km3") {
        S.record.plain = false;
        S.offer = false;
      }
      // KM2 and KM3: why this result matches the goal.
      if (act.id !== "km1") await say("km2.fb.matches", {}, runAbort.signal);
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
    if (act.id !== "km1") {
      // What happened, then what to look for (the walker stays where the
      // plan left him, to compare with the goal).
      const next = stage().guided ? promptLine() : act.id === "km2" ? "km2.fb.find" : "km3.fb.change";
      S.promptKey = promptKey();
      speakLines([...whyIds(result), next]);
    } else speakLine("km1.fb.retry");
    if (S.missStreak === 2) ui.controls.help.classList.add("is-pulsing");
  }

  // Several lines in order, cut short together if the child acts.
  function speakLines(ids) {
    lineAbort?.abort();
    lineAbort = new AbortController();
    const signal = anySignal(lineAbort.signal, runAbort.signal);
    ids.reduce((p, id) => p.then(() => narrator.say(id, {}, signal)), Promise.resolve()).catch(() => {});
  }

  // --- KM2: finding the card to fix -------------------------------------------

  // How far the plan is from the answer, in the edits Show me would make.
  const cost = (plan) => KM2.repairSteps(plan, stage().answer).length;

  // The guided prompt for the plan as it is now (never the supplied plan):
  // which card to find, Remove once the right card is chosen, then what to
  // add, then Play. Any card whose removal brings the plan closer to the
  // goal counts as right (in "one Step too many", any of the three Steps).
  function promptLine() {
    if (act.id === "km3") return repeatPromptLine();
    const d = KM2.diagnose(S.plan, S.home);
    if (d.kind === "early" || d.kind === "extra" || d.kind === "full") {
      if (S.selected >= 0) {
        const without = S.plan.filter((_, i) => i !== S.selected);
        return cost(without) < cost(S.plan) ? "km2.tap.remove" : "km2.choose.other";
      }
      return { early: "km2.find.wave", extra: "km2.find.step", full: "km2.find.last" }[d.kind];
    }
    if (S.selected >= 0) return "km2.choose.other";
    return { short: "km2.add.step", wave: "km2.add.wave", works: "km2.test" }[d.kind];
  }

  const promptKey = () => `${S.plan.map(cardKey).join(",")}|${S.selected}|${S.countTapped}`;

  // In the guided tasks (not the independent one), after each change.
  function guidedPrompt() {
    if (act.id === "km1" || !stage()?.guided || S.mode !== "free" || S.playing) return;
    const key = promptKey();
    if (S.promptKey === key) return;
    S.promptKey = key;
    speakLine(promptLine());
  }

  // KM2's hint ladder: the goal; watch what happened; the card to change;
  // Show me. Rungs 2-3 use the plan as it is now.
  async function repairHint(signal) {
    const first = S.rung === 0;
    S.rung += 1;
    if (S.rung === 2 && !S.plan.length) S.rung = 3;
    if (S.record && S.rung < 4) S.record.maxRung = Math.max(S.record.maxRung, S.rung);
    log({ type: "help", rung: S.rung });
    ui.controls.help.classList.remove("is-pulsing");
    spotlight(null);
    const restPose = S.recovery ? "think" : "idle";
    if (first) await say("km1.fb.help", {}, signal);
    if (S.rung === 1) {
      lightHome(true);
      pose("point");
      await say("km1.hint.goal", {}, signal);
      lightHome(false);
      pose(restPose);
    } else if (S.rung === 2) {
      await say("km2.hint.watch", {}, signal);
      const result = await playPlan({ by: "guide", slow: true, count: true });
      if (result.stopped) return;
      if (result.outcome === "success") return say("km2.hint.works", {}, signal);
      pose("think");
      S.recovery = true;
      refresh();
      for (const id of whyIds(result)) await say(id, {}, signal);
    } else if (S.rung === 3) {
      const d = KM2.diagnose(S.plan, S.home);
      if (d.index >= 0 && d.index !== undefined) {
        renderPlan(-1, d.index);
        await say({ early: "km2.find.wave", extra: "km2.find.step", full: "km2.find.last" }[d.kind], {}, signal);
      } else {
        spotlight({ short: "step", wave: "wave", works: "play" }[d.kind]);
        await say({ short: "km2.add.step", wave: "km2.add.wave", works: "km2.hint.works" }[d.kind], {}, signal);
      }
      S.promptKey = promptKey();
    } else {
      await repairShowMe(signal);
    }
  }

  // Show me (rung 4): the guide fixes the plan as it is now, saying what
  // changes, plays it (the guide's play: no celebration), then puts back
  // the plan with the bug for the child to fix.
  async function repairShowMe(signal) {
    await say("km1.hint.show", {}, signal);
    if (S.record) S.record.shown = true;
    await returnWalker(signal);
    for (const edit of KM2.repairSteps(S.plan, stage().answer)) {
      if (edit.do === "remove") {
        await guideTap("choose", { index: edit.index }, signal);
        await say("km2.show.remove", {}, signal);
        await guideTap("remove", {}, signal);
      } else {
        await guideTap(edit.card, {}, signal);
        await say("km2.show.add", {}, signal);
      }
    }
    await guideTap("play", {}, signal);
    await say("km2.show.fixed", {}, signal);
    await setPlan(stage().supplied, signal);
    await say("km2.show.yourturn", {}, signal);
    S.rung = 0;
    S.missStreak = 0;
    S.recovery = false;
    S.lastPlay = null;
    S.promptKey = promptKey();
    refresh();
  }

  // Puts a supplied plan on the board, the walker on the start square.
  async function setPlan(cards, signal) {
    S.selected = -1;
    S.plan = [...cards];
    S.lastPlay = null;
    renderPlan();
    announce(planText());
    await returnWalker(signal);
    pose("idle");
  }

  // --- KM3: Repeat ------------------------------------------------------------

  // The guided prompt for the plan as it is now: the next of the shortest
  // edits to a working plan with Repeat (km3.js). A plan that works is
  // never called wrong, with Repeat or without: "test it".
  function repeatPromptLine() {
    const move = KM3.nextMove(S.plan, S.home);
    const target = countTarget();
    // Guided practice 1 asks for the count to be chosen, though a new card
    // already says 2.
    if (stage().confirmCount && !S.countTapped && target >= 0 && (move.kind === "add" || move.kind === "works")) return `km3.g.count${S.plan[target].count}`;
    if (move.kind === "works") return "km2.test";
    if (move.kind === "remove") {
      if (S.selected < 0) return findLine(move);
      const without = S.plan.filter((_, i) => i !== S.selected);
      return KM3.distance(without, S.home) < move.distance ? "km2.tap.remove" : "km2.choose.other";
    }
    if (move.kind === "count") return `km3.g.count${move.count}`;
    return { repeat: "km3.g.repeat", wave: "km2.add.wave", step: "km2.add.step" }[move.card];
  }

  // Which card to take away. A Step, when the plan has no Repeat card yet
  // and taking it away doesn't already make the plan work, is taken away
  // to use Repeat instead.
  const findLine = (move) => (move.card === "step" && !S.plan.some(isRepeat) && KM3.distance(KM3.applyEdit(S.plan, move), S.home) > 0 ? "km3.find.swap" : `km3.find.${move.card}`);

  // KM3's hint ladder: how far home is; count the Steps it needs; the
  // Repeat count (and the next change for the plan as it is now); Show me.
  async function repeatHint(signal) {
    const first = S.rung === 0;
    S.rung += 1;
    if (S.record && S.rung < 4) S.record.maxRung = Math.max(S.record.maxRung, S.rung);
    log({ type: "help", rung: S.rung });
    ui.controls.help.classList.remove("is-pulsing");
    spotlight(null);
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
      await say(`km3.hint.need${S.home}`, {}, signal);
    } else if (S.rung === 3) {
      const move = KM3.nextMove(S.plan, S.home);
      if (countTarget() >= 0) {
        spotlight("count");
        await say("km3.hint.number", {}, signal);
      }
      if (move.kind === "remove") {
        spotlight(null);
        renderPlan(-1, move.index);
        await say(findLine(move), {}, signal);
      } else {
        const name = move.kind === "works" ? "play" : move.kind === "count" ? `count${move.count}` : move.card;
        spotlight(name);
        await say(move.kind === "works" ? "km2.hint.works" : move.kind === "count" ? `km3.g.count${move.count}` : { repeat: "km3.g.repeat", wave: "km2.add.wave", step: "km2.add.step" }[move.card], {}, signal);
      }
      S.promptKey = promptKey();
    } else {
      await repeatShowMe(signal);
    }
  }

  // Show me (rung 4): the guide changes the plan as it is now into Repeat
  // Step × (squares to home), Wave, says why that count, plays it (the
  // guide's play: no celebration), then says the task starts again empty
  // and empties it, for the child to try.
  async function repeatShowMe(signal) {
    await say("km1.hint.show", {}, signal);
    if (S.record) S.record.shown = true;
    await returnWalker(signal);
    if (S.selected >= 0) {
      S.selected = -1;
      renderPlan();
    }
    for (const edit of KM3.showSteps(S.plan, S.home)) {
      if (edit.do === "remove") {
        await guideTap("choose", { index: edit.index }, signal);
        await say("km2.show.remove", {}, signal);
        await guideTap("remove", {}, signal);
      } else if (edit.do === "count") await guideTap(`count${edit.count}`, {}, signal);
      else await guideTap(edit.card, {}, signal);
    }
    await say(`km3.show.count${S.home}`, {}, signal);
    await guideTap("play", { count: true }, signal);
    await say("km2.show.fixed", {}, signal);
    await say("km3.show.reset", {}, signal);
    await setPlan([], signal);
    await say("km1.hint.yourturn", {}, signal);
    S.rung = 0;
    S.missStreak = 0;
    S.recovery = false;
    S.lastPlay = null;
    S.offer = false;
    S.promptKey = promptKey();
    refresh();
  }

  // Go on: after a working plan of separate Steps, the child chose not to
  // try it with Repeat. The task is done (the summary says how).
  function goOn() {
    if (!S.offer) return Promise.resolve({});
    S.offer = false;
    spotlight(null);
    const done = practiceDone;
    practiceDone = null;
    done?.();
    return Promise.resolve({ goon: true });
  }

  async function celebrate(signal) {
    pose("celebrate");
    await Promise.all([say("km1.fb.success", {}, signal), clock.wait(CELEBRATE_MS, signal)]);
    pose("idle");
  }

  // Guided prompts in practice (until the first Play): a prompt for each
  // plan length, and its hint once after 8 s without a new card.
  function prompt() {
    if (act.id !== "km1") return guidedPrompt();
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
    if (name) (name === "count" ? ui.count : ui.controls[name])?.classList.add("is-spotlit");
  }

  function makeCtx(signal) {
    const ctx = {
      say: (id, values) => say(id, values, signal),
      pose,
      lightHome,
      showFriend,
      reveal: (...names) => {
        for (const name of names) S.revealed.add(name);
        if (names.includes("tryagain")) S.demoTry = true;
        // Choosing makes the plan's cards buttons.
        if (names.includes("choose")) renderPlan();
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
      guideChoose: (index) => guideTap("choose", { index }, signal),
      // KM3's introduction: the comparison ("plain", "repeat", "both" or
      // null to hide it), and one row's two Steps counted one at a time.
      compare: (which) => {
        ui.compare.el.hidden = !which;
        if (which) ui.compare.el.dataset.show = which;
      },
      compareCount: async (which, id) => {
        const el = ui.compare.el;
        el.hidden = false;
        el.dataset.show = which;
        await say(id, {}, signal);
        const steps = el.querySelector(`.kid-compare-steps[data-which="${which}"]`);
        try {
          for (const n of [1, 2]) {
            steps.dataset.lit = n;
            await say(`km1.num.${n}`, {}, signal);
          }
        } finally {
          delete steps.dataset.lit;
        }
      },
      pause: (ms) => clock.wait(ms, signal),
      setPlan: (cards) => setPlan(cards, signal),
      // KM2: a repair task. The supplied plan and the goal; in the guided
      // tasks the child plays it first and hears what went wrong; then
      // free practice until a plan reaches the goal.
      repairTask: async (goalId) => {
        const st = stage();
        await setPlan(st.supplied, signal);
        if (st.guided) {
          spotlight("play");
          await say(goalId, {}, signal);
          const result = await ctx.only(["play"]);
          if (result && !result.stopped && !result.empty && result.outcome !== "success") {
            pose("think");
            S.recovery = true;
            refresh();
            for (const id of whyIds(result)) await say(id, {}, signal);
          }
        } else await say(goalId, {}, signal);
        await ctx.practice();
      },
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
    return ctx;
  }

  async function startStage(index, signal) {
    const st = STAGES_OF()[index];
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
    S.promptKey = null;
    S.selected = -1;
    S.countTapped = false;
    S.offer = false;
    ui.compare.el.hidden = true;
    S.home = st.home;
    S.part = st.part;
    ui.controls.help.classList.remove("is-pulsing");
    placeHome();
    // The friend waits at home wherever Wave is used (Parts B and C).
    showFriend(st.part !== "A" && !st.teaches.includes("friend"));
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
    // What the activity starts with, and what its earlier stages revealed
    // (for Restart).
    S.revealed = new Set(act.revealed);
    for (const st of STAGES_OF().slice(0, index)) for (const name of st.teaches) S.revealed.add(name);
    refresh();
    try {
      const stages = STAGES_OF();
      for (let i = index; i < stages.length; i++) {
        await startStage(i, signal);
        await stages[i].run.call(stages[i], makeCtx(signal));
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
    S.summary = summaries[act.id] = {};
    runFrom(0);
  }

  function begin() {
    ui.intro.hidden = true;
    ui.activity.hidden = false;
    S.summary = summaries[act.id] = {};
    ui.activity.focus({ preventScroll: true });
    // Tests may start at a later stage (window.__km1TestHooks.startAt).
    runFrom(Math.max(0, STAGES_OF().findIndex((st) => st.id === hooks().startAt)));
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
    S.selected = -1;
    S.offer = false;
    ui.compare.el.hidden = true;
    S.revealed = new Set(act.revealed);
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
    // Tests may open an activity directly (window.__km1TestHooks.activity).
    if (ACTIVITIES[hooks().activity] && hooks().activity !== act.id) {
      act = ACTIVITIES[hooks().activity];
      S.summary = summaries[act.id];
      renderActivity();
    }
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

  return { enter, leave, controls: [...new Set([...KM1.CONTROLS, ...KM2.CONTROLS, ...KM3.CONTROLS])] };
}
