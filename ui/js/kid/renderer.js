// KM1 (Kid Mode development preview): the replaceable character renderer.
// The activity tells it which state each actor is in (from the asset
// manifest: the walker in idle, step, wave, point, celebrate or think; the
// friend in friendRest or friendGreeting) and moves the walker itself;
// media never decides position, order or outcome.
// Nothing here listens for a clip ending: the activity's clock ends every
// action.
//
// A state whose manifest entry names media (the owner's character videos,
// or images) shows that media, cut or looped to the activity's timing. A
// state without media of its own may name a "fallback" state whose media
// stands in, with a development label saying the clip isn't supplied (the
// walker rests in Idle rather than turning into a box). Otherwise, or when
// nothing loads, it shows the labelled temporary development visual.
//
// Failures never block the activity: a video that fails is replaced by its
// still, a still that fails by the development visual, each reported once.
// Reduced motion shows the still.
//
// Media playback (the manifest's "playback"): "loop" repeats, "once" plays
// and stays on its last frame. The previous picture stays until the next
// one can be shown, so a change of state never flashes an empty frame.
// There is one element per clip, reused, so repeated plays never stack.

export const STATES = ["idle", "step", "wave", "point", "celebrate", "think", "friendRest", "friendGreeting"];

export function createCharacterRenderer({ manifest, actors, base = "", isReduced = () => false, onMissing = () => {} }) {
  const failed = { video: new Set(), still: new Set() };
  const media = new Map();
  // Paused (Grown-ups open, the page hidden or the view left): nothing plays.
  // An actor the activity has hidden (the friend before Part B) plays
  // nothing either.
  let suspended = false;

  function devVisual(actor, entry, state) {
    const box = actor.querySelector(".kid-dev");
    box.hidden = false;
    box.querySelector(".kid-dev-state").textContent = entry ? entry.label : "Resting";
    actor.dataset.visual = "dev";
    actor.dataset.devState = state;
    actor.dataset.media = "";
    fallbackTag(actor, null);
  }

  // The development label over a stand-in ("Point clip not supplied").
  function fallbackTag(actor, entry) {
    let tag = actor.querySelector(".kid-fallback-tag");
    if (!entry) {
      if (tag) tag.hidden = true;
      return;
    }
    if (!tag) {
      tag = document.createElement("span");
      tag.className = "kid-dev-tag kid-fallback-tag";
      actor.append(tag);
    }
    tag.textContent = `${entry.label} clip not supplied`;
    tag.hidden = false;
  }

  function hideMedia(actor) {
    for (const el of actor.querySelectorAll(".kid-media")) {
      el.hidden = true;
      if (el.pause) el.pause();
    }
  }

  // The media a state shows: its own, or its fallback state's; the clip,
  // or the still under reduced motion or when the clip failed.
  function choose(state) {
    const entry = manifest.states[state];
    const from = entry?.media ? state : entry?.fallback;
    const spec = from ? manifest.states[from]?.media : null;
    if (!spec) return null;
    const moving = spec.type === "video" && !isReduced() && !failed.video.has(from);
    if (moving) return { from, spec, still: false, key: from };
    const still = spec.type === "video" ? spec.still : spec.src;
    if (!still || failed.still.has(from)) return null;
    return { from, spec, still: true, key: `${from}.still` };
  }

  function elementFor(pick) {
    if (media.has(pick.key)) return media.get(pick.key);
    const { from, spec, still } = pick;
    const isVideo = !still;
    const el = document.createElement(isVideo ? "video" : "img");
    el.className = "kid-media";
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
    el.dataset.key = pick.key;
    if (isVideo) {
      el.muted = true;
      el.playsInline = true;
      el.preload = "auto";
      el.loop = spec.playback === "loop";
    } else el.alt = "";
    el.addEventListener("error", () => {
      const kind = isVideo ? "video" : "still";
      if (failed[kind].has(from)) return;
      failed[kind].add(from);
      onMissing(from, kind);
      // Whoever was waiting for this element is shown the next choice.
      for (const [name, actor] of Object.entries(actors)) {
        if (actor.dataset.wants === pick.key) show(name, actor.dataset.state, true);
      }
    });
    el.src = base + (still ? (spec.type === "video" ? spec.still : spec.src) : spec.src);
    actors[manifest.states[from].actor].querySelector(".kid-stage-media").append(el);
    media.set(pick.key, el);
    return el;
  }

  const ready = (el) => (el.tagName === "VIDEO" ? el.readyState >= 2 : el.complete && el.naturalWidth > 0);

  function show(actorName, state, force = false) {
    const actor = actors[actorName];
    const entry = manifest.states[state];
    const pick = choose(state);
    // A looping clip that is already showing carries on (consecutive Steps
    // walk on rather than restarting the stride).
    if (!force && pick && !pick.still && pick.spec.playback === "loop" && actor.dataset.state === state && actor.dataset.media === pick.key) return;
    actor.dataset.state = state;
    if (!pick) {
      actor.dataset.wants = "";
      hideMedia(actor);
      devVisual(actor, entry, state);
      return;
    }
    const el = elementFor(pick);
    actor.dataset.wants = pick.key;
    const reveal = () => {
      if (actor.dataset.state !== state || actor.dataset.wants !== pick.key) return;
      for (const other of actor.querySelectorAll(".kid-media")) {
        if (other === el) continue;
        other.hidden = true;
        if (other.pause) other.pause();
      }
      actor.querySelector(".kid-dev").hidden = true;
      actor.dataset.visual = "media";
      actor.dataset.devState = "";
      actor.dataset.media = pick.key;
      fallbackTag(actor, pick.from === state ? null : entry);
      el.hidden = false;
      if (el.play) {
        el.currentTime = 0;
        if (!suspended && !actor.hidden) el.play().catch(() => {});
      }
    };
    if (ready(el)) reveal();
    else el.addEventListener(el.tagName === "VIDEO" ? "loadeddata" : "load", reveal, { once: true });
  }

  // Starts loading every state's media, so the first change to each state
  // needn't wait.
  function preload() {
    for (const state of Object.keys(manifest.states)) {
      const pick = choose(state);
      if (pick) elementFor(pick);
    }
  }

  return {
    setState: (actorName, state) => show(actorName, state),
    // The actor is off the scene: its clips stop, and the next setState
    // starts afresh.
    clear(actorName) {
      const actor = actors[actorName];
      hideMedia(actor);
      actor.dataset.state = "";
      actor.dataset.wants = "";
      actor.dataset.media = "";
    },
    preload,
    // States the manifest has no media of their own for yet.
    notSupplied: () => STATES.filter((s) => !manifest.states[s]?.media),
    // States whose clip or still failed to load, and what failed.
    failures: () => ({ video: [...failed.video], still: [...failed.still] }),
    pause() {
      suspended = true;
      for (const el of media.values()) if (el.pause && !el.paused) el.pause();
    },
    // Plays the clip on show again, unless a one-shot clip already ended
    // (it stays on its last frame).
    resume() {
      suspended = false;
      for (const el of media.values()) if (el.play && !el.hidden && !el.ended && !el.closest(".kid-actor").hidden) el.play().catch(() => {});
    },
    destroy() {
      for (const el of media.values()) {
        if (el.pause) el.pause();
        el.removeAttribute("src");
        el.remove();
      }
      media.clear();
    },
  };
}
