// KM1 (Kid Mode development preview): waiting that can be paused (the
// Grown-ups panel is open) and cancelled (Stop, Restart, leaving the view).
// Every wait is scaled by timeScale(), which tests set through
// window.__km1TestHooks so the whole activity runs in seconds.

export class Cancelled extends Error {
  constructor() {
    super("cancelled");
    this.name = "Cancelled";
  }
}

export const isCancelled = (error) => error instanceof Cancelled;

export function createClock({ timeScale = () => 1 } = {}) {
  let paused = false;
  const pending = new Set();

  function wait(ms, signal) {
    return new Promise((resolve, reject) => {
      if (signal?.aborted) return reject(new Cancelled());
      let remaining = Math.max(0, ms * timeScale());
      let started = 0;
      let timer = null;
      const entry = {
        pause() {
          clearTimeout(timer);
          remaining = Math.max(0, remaining - (performance.now() - started));
        },
        resume() {
          started = performance.now();
          timer = setTimeout(finish, remaining);
        },
      };
      function finish() {
        pending.delete(entry);
        signal?.removeEventListener("abort", abort);
        resolve();
      }
      function abort() {
        clearTimeout(timer);
        pending.delete(entry);
        reject(new Cancelled());
      }
      pending.add(entry);
      signal?.addEventListener("abort", abort, { once: true });
      if (!paused) entry.resume();
    });
  }

  return {
    wait,
    scale: (ms) => ms * timeScale(),
    pause() {
      if (paused) return;
      paused = true;
      for (const entry of pending) entry.pause();
    },
    resume() {
      if (!paused) return;
      paused = false;
      for (const entry of pending) entry.resume();
    },
    get paused() {
      return paused;
    },
  };
}
