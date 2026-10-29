// One learner program at a time (R6): the workspace and every inline lesson
// practice example run through here, on the application's single
// JavaScript, Python and C# runners (no runner is created per editor).
//
// A run has an owner ({ id: "workspace" or "practice:<language>:<lesson>:
// try", label }), a run number, the snapshot it was started with (the
// caller's), and a cancellation path (the runner's own cancel(), which
// stops the sandbox through its real lifecycle). While a run is active no
// other may start: the caller asks first, then stopOthers() cancels the
// current run and waits for it to settle. Callbacks of a run that is no
// longer the active one (cancelled or replaced) are dropped here, on top
// of the runners' own run-token checks, so a late message can't reach
// another owner's output. reason (why a run was cancelled: "user",
// "superseded", "left", "reset", "handoff") lets its owner say so.

export function createRunCoordinator({ runners }) {
  let active = null; // { owner, runId, runner, promise, reason }
  let counter = 0;
  const listeners = new Set();
  const notify = () => {
    for (const listener of listeners) listener(active ? active.owner : null);
  };

  // Starts a run. options: the runner's own (input, onState, onOutput,
  // onInputRequest). Returns { runId, promise, reason } (reason is read
  // after the promise settles).
  function start(owner, runtimeId, source, options = {}) {
    if (active) return { runId: 0, promise: Promise.reject(new Error(`${active.owner.label} is already running`)), get reason() { return null; } };
    const runner = runners[runtimeId];
    const runId = ++counter;
    const run = { owner, runId, runner, promise: null, reason: null };
    const current = () => active === run;
    const wrapped = { ...options };
    for (const key of ["onState", "onOutput", "onInputRequest"]) {
      const callback = options[key];
      if (callback) wrapped[key] = (...args) => (current() ? callback(...args) : undefined);
    }
    // Active before the runner starts, so its first (synchronous) state
    // report is this run's; started at once, so a Stop right after Run
    // reaches it.
    active = run;
    let started;
    try {
      started = runner.run(source, wrapped);
    } catch (error) {
      started = Promise.reject(error);
    }
    run.promise = Promise.resolve(started)
      .finally(() => {
        if (active === run) {
          active = null;
          notify();
        }
      });
    notify();
    return {
      runId,
      promise: run.promise,
      get reason() {
        return run.reason;
      },
    };
  }

  // Cancels the active run if it belongs to ownerId (any owner when
  // omitted). Resolves once it has settled.
  function cancel(ownerId = null, reason = "user") {
    if (!active || (ownerId && active.owner.id !== ownerId)) return Promise.resolve();
    const run = active;
    run.reason = run.reason || reason;
    run.runner.cancel();
    return run.promise.then(() => {}, () => {});
  }

  // Before ownerId starts: stop whatever else is running and wait for it.
  function stopOthers(ownerId) {
    if (!active || active.owner.id === ownerId) return Promise.resolve();
    return cancel(active.owner.id, "superseded");
  }

  return {
    start,
    cancel,
    stopOthers,
    // The owner of the run in progress, or null.
    get owner() {
      return active ? active.owner : null;
    },
    isRunning(ownerId) {
      return Boolean(active && active.owner.id === ownerId);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
