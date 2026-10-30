// KM1 (Kid Mode development preview): the replaceable character renderer.
// The activity tells it which state each actor is in (from the asset
// manifest: idle, step, wave, point, celebrate, think, friendGreeting) and
// moves the walker itself; media never decides position, order or outcome.
//
// A state whose manifest entry names media (the owner's character videos,
// or images) shows that media, cut or looped to the activity's timing. A
// state without media, or whose media fails to load, shows the labelled
// temporary development visual instead and is reported once, so the
// activity always continues. Reduced motion shows the entry's still, or
// the development visual without movement.

export const STATES = ["idle", "step", "wave", "point", "celebrate", "think", "friendGreeting"];

export function createCharacterRenderer({ manifest, actors, base = "", isReduced = () => false, onMissing = () => {} }) {
  const failed = new Set();
  const media = new Map();

  function devVisual(actor, entry, state) {
    const box = actor.querySelector(".kid-dev");
    box.hidden = false;
    box.querySelector(".kid-dev-state").textContent = entry ? entry.label : "Resting";
    actor.dataset.visual = "dev";
    actor.dataset.devState = state;
  }

  function hideMedia(actor) {
    for (const el of actor.querySelectorAll(".kid-media")) {
      el.hidden = true;
      if (el.pause) el.pause();
    }
  }

  function fail(state) {
    if (failed.has(state)) return;
    failed.add(state);
    onMissing(state);
  }

  function elementFor(state, entry, still) {
    const key = `${state}${still ? ".still" : ""}`;
    if (media.has(key)) return media.get(key);
    const spec = entry.media;
    const isVideo = !still && spec.type === "video";
    const el = document.createElement(isVideo ? "video" : "img");
    el.className = "kid-media";
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
    if (isVideo) {
      el.muted = true;
      el.playsInline = true;
      el.preload = "auto";
      el.loop = Boolean(entry.loop);
    } else el.alt = "";
    el.addEventListener("error", () => {
      fail(state);
      const actor = actors[entry.actor];
      if (actor.dataset.state === state) devVisual(actor, entry, state);
    });
    el.src = base + (still ? spec.still : spec.src);
    actors[entry.actor].querySelector(".kid-stage-media").append(el);
    media.set(key, el);
    return el;
  }

  // Shows an actor in a state ("rest" for the friend between greetings).
  function setState(actorName, state) {
    const actor = actors[actorName];
    const entry = manifest.states[state];
    actor.dataset.state = state;
    hideMedia(actor);
    const spec = entry?.media;
    const reduced = isReduced();
    if (!spec || failed.has(state) || (reduced && !spec.still)) {
      devVisual(actor, entry, state);
      return;
    }
    const el = elementFor(state, entry, reduced);
    actor.querySelector(".kid-dev").hidden = true;
    actor.dataset.visual = "media";
    el.hidden = false;
    if (el.play) {
      el.currentTime = 0;
      el.play().catch(() => {});
    }
  }

  return {
    setState,
    status: () => ({ missing: [...failed], withMedia: STATES.filter((s) => manifest.states[s]?.media && !failed.has(s)) }),
    pause() {
      for (const el of media.values()) if (el.pause && !el.hidden) el.pause();
    },
    resume() {
      for (const el of media.values()) if (el.play && !el.hidden) el.play().catch(() => {});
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
