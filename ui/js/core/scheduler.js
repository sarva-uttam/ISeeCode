// Latest-wins scheduling. A job is tagged with the revision and language it
// was requested for; when it finishes, its result is applied only if the
// store still has that same revision and language. Older work can never
// overwrite a newer view.

export function createLatestWins({ getKey, delay = 0, setTimer = setTimeout, clearTimer = clearTimeout }) {
  let timer = null;
  let pendingKey = null;

  function keyMatches(key) {
    const current = getKey();
    return current.revision === key.revision && current.languageId === key.languageId;
  }

  return {
    // compute(key) may return a value or a promise; apply(result, key) runs
    // only when the key is still current.
    schedule(compute, apply) {
      if (timer !== null) clearTimer(timer);
      const key = { ...getKey() };
      pendingKey = key;
      timer = setTimer(async () => {
        timer = null;
        if (!keyMatches(key)) return;
        const result = await compute(key);
        if (pendingKey !== key || !keyMatches(key)) return;
        apply(result, key);
      }, delay);
    },

    cancel() {
      if (timer !== null) clearTimer(timer);
      timer = null;
      pendingKey = null;
    },

    isCurrent: keyMatches,
  };
}
