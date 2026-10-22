// Runs Python programs with Pyodide (CPython compiled to WebAssembly) in a
// sandbox: an opaque-origin <iframe sandbox="allow-scripts"> that owns one
// dedicated Web Worker. Learner source is only ever run inside that worker.
// Nothing is sent to a server; the runtime files come from this site, are
// downloaded only when Python is first run, and are checked against their
// SHA-256 before use.
//
// One run at a time, and every run gets a fresh interpreter: after each run,
// whatever its outcome, the frame terminates the worker and prepares a new
// one from the same verified bytes (nothing is downloaded again). That takes
// a few seconds; the runner reports it as "preparing" so the interface never
// implies Python is ready before it is. Every run has two stops: the frame's
// watchdog, which terminates the worker at the deadline (Python has no
// cooperative interrupt here), and this controller's watchdog, which removes
// the whole frame if the frame itself stops answering.

import { PYODIDE_RUNTIME, PYTHON_RUN_LIMITS, PYTHON_RUN_STATUSES } from "./runtimeManifest.js";
import { buildPythonSandboxDocument } from "./pythonSandboxFrame.js";
import { checkProgramInput, refusedInput } from "./programInput.js";

const STREAMS = new Set(["stdout", "stderr"]);
const STATUSES = new Set(PYTHON_RUN_STATUSES);

function randomToken() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256(buffer) {
  const digest = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

const text = (value, max = 500) => String(value == null ? "" : value).slice(0, max);

// Shape check for a result coming back over the port. Anything unexpected
// is dropped, not trusted.
export function sanitizePythonResult(data) {
  if (!data || typeof data !== "object" || !STATUSES.has(data.status)) return null;
  const failure = data.failure && typeof data.failure === "object"
    ? {
        category: text(data.failure.category, 40),
        name: data.failure.name ? text(data.failure.name, 80) : undefined,
        message: text(data.failure.message),
        location: data.failure.location && Number.isInteger(data.failure.location.line) && data.failure.location.line > 0
          ? { line: data.failure.location.line, column: Number.isInteger(data.failure.location.column) ? data.failure.location.column : null }
          : null,
      }
    : null;
  return {
    status: data.status,
    failure,
    durationMs: Number.isFinite(data.durationMs) ? Math.max(0, Math.round(data.durationMs)) : null,
    // Size of the engine's WebAssembly memory as reported by the worker
    // (diagnostic only: the worker is untrusted; the cap is enforced by the
    // binary's declared maximum, which the frame checks before compiling).
    engineMemoryBytes: Number.isFinite(data.engineMemoryBytes) ? data.engineMemoryBytes : null,
    // A fresh interpreter is being prepared for the next run.
    preparing: data.preparing === true,
  };
}

export function createPythonRunner({
  baseURI = document.baseURI,
  container = document.body,
  limits = PYTHON_RUN_LIMITS,
  runtime = PYODIDE_RUNTIME,
  fetchImpl = (...args) => fetch(...args),
  // Builds the sandbox document; tests may wrap it (for example to measure
  // what a deliberately weakened sandbox would expose). The app never does.
  buildDocument = buildPythonSandboxDocument,
} = {}) {
  let files = null; // { loader: string, wasm: ArrayBuffer, stdlib: ArrayBuffer }, checked
  let sandbox = null; // { frame, port, listeners, ready, loaded }
  let loading = null; // { promise, controller, background, box }: the load in progress
  let active = null; // the current run
  let loadMs = null;
  let prepareMs = null; // how long the last fresh interpreter took to prepare
  // "unloaded" | "downloading" | "starting" | "ready" | "preparing" | "running" | "failed"
  let lifecycle = "unloaded";
  const lifecycleListeners = new Set();

  function setLifecycle(next, detail = {}) {
    lifecycle = next;
    for (const listener of lifecycleListeners) listener(next, detail);
  }

  async function fetchFiles(signal, onProgress) {
    const entries = Object.entries(runtime.files);
    const total = entries.reduce((sum, [, file]) => sum + file.bytes, 0);
    const received = Object.fromEntries(entries.map(([key]) => [key, 0]));
    const report = () => onProgress(Object.values(received).reduce((a, b) => a + b, 0), total);
    const get = async ([key, { path, sha256: expected, bytes }]) => {
      const response = await fetchImpl(new URL(path, baseURI), { signal, cache: "no-cache" });
      if (!response.ok) throw new Error(`${path} could not be downloaded (HTTP ${response.status})`);
      const buffer = new Uint8Array(bytes);
      let size = 0;
      if (response.body && response.body.getReader) {
        const reader = response.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (size + value.length > bytes) {
            reader.cancel().catch(() => {});
            throw new Error(`${path} is larger than expected`);
          }
          buffer.set(value, size);
          size += value.length;
          received[key] = size;
          report();
        }
      } else {
        const whole = new Uint8Array(await response.arrayBuffer());
        if (whole.length > bytes) throw new Error(`${path} is larger than expected`);
        buffer.set(whole);
        size = whole.length;
      }
      if (size !== bytes) throw new Error(`${path} is not the expected size`);
      if (!crypto.subtle) throw new Error("this page can't check the runtime files (it needs a secure connection)");
      if ((await sha256(buffer)) !== expected) throw new Error(`${path} doesn't match its recorded checksum`);
      return buffer.buffer;
    };
    const [loader, wasm, stdlib] = await Promise.all(entries.map(get));
    return { loader: new TextDecoder().decode(loader), wasm, stdlib };
  }

  function destroySandbox() {
    if (!sandbox) return;
    try {
      sandbox.port.close();
    } catch (error) {
      /* already closed */
    }
    sandbox.frame.remove();
    sandbox = null;
  }

  function createSandbox() {
    const token = randomToken();
    const nonce = randomToken();
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.setAttribute("aria-hidden", "true");
    frame.setAttribute("tabindex", "-1");
    frame.title = "Python runner";
    frame.className = "run-sandbox";
    frame.dataset.runtime = "python";
    frame.srcdoc = buildDocument({ token, nonce, limits, memory: runtime.memory, lockInfo: runtime.lockInfo });
    const channel = new MessageChannel();
    const box = { frame, port: channel.port1, loaded: false, listeners: new Set() };
    box.port.onmessage = (event) => {
      const data = event.data;
      if (data && data.type === "python-state" && box === sandbox) {
        if (data.state === "preparing") setLifecycle(active ? "running" : "preparing");
        else if (data.state === "ready") {
          if (Number.isFinite(data.prepareMs)) prepareMs = Math.max(0, Math.round(data.prepareMs));
          setLifecycle(active ? "running" : "ready");
        } else if (data.state === "prepare-failed") setLifecycle("failed", { message: text(data.message) });
      }
      for (const listener of box.listeners) listener(data);
    };
    box.ready = new Promise((resolve, reject) => {
      const onReady = (data) => {
        if (data && data.type === "frame-ready") {
          box.listeners.delete(onReady);
          resolve();
        }
      };
      box.listeners.add(onReady);
      frame.addEventListener("load", () => {
        // Opaque origin: "*" is the only possible target. The token and the
        // transferred port make the channel private to this frame.
        frame.contentWindow.postMessage({ type: "iseecode-sandbox-init", token }, "*", [channel.port2]);
      }, { once: true });
      frame.addEventListener("error", () => reject(new Error("the sandbox could not be created")), { once: true });
    });
    container.append(frame);
    return box;
  }

  function waitFor(box, type, signal) {
    return new Promise((resolve, reject) => {
      const listener = (data) => {
        if (!data || typeof data !== "object") return;
        if (data.type === type) {
          box.listeners.delete(listener);
          resolve(data);
        } else if (data.type === "load-failed") {
          box.listeners.delete(listener);
          reject(new Error(text(data.message)));
        }
      };
      box.listeners.add(listener);
      signal.addEventListener("abort", () => {
        box.listeners.delete(listener);
        reject(signal.reason);
      }, { once: true });
    });
  }

  const abortable = (promise, signal) => Promise.race([promise, new Promise((_, reject) => {
    if (signal.aborted) reject(signal.reason);
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  })]);

  // Download (once), create the sandbox and start Python. Shared by a run
  // and by a background restart after the frame was removed.
  function ensureLoaded({ background = false, onProgress = () => {} } = {}) {
    if (sandbox && sandbox.loaded) return Promise.resolve();
    if (loading) return loading.promise;
    const entry = { controller: new AbortController(), background, box: null };
    const { controller } = entry;
    const current = () => loading === entry;
    const started = performance.now();
    entry.promise = (async () => {
      if (!files) {
        setLifecycle("downloading", { loaded: 0, total: runtime.downloadBytes });
        const timer = setTimeout(() => controller.abort(new Error("downloading the Python runtime took too long")), limits.downloadTimeoutMs);
        try {
          const fetched = await fetchFiles(controller.signal, (loaded, total) => {
            if (!current()) return;
            setLifecycle("downloading", { loaded, total });
            onProgress(loaded, total);
          });
          if (!controller.signal.aborted) files = fetched;
        } finally {
          clearTimeout(timer);
        }
      }
      if (controller.signal.aborted) throw controller.signal.reason;
      setLifecycle(background ? "preparing" : "starting");
      const timer = setTimeout(() => controller.abort(new Error("Python took too long to start")), limits.startTimeoutMs + limits.parentGraceMs);
      try {
        if (controller.signal.aborted) throw controller.signal.reason;
        if (!sandbox) sandbox = createSandbox();
        const box = sandbox;
        entry.box = box;
        await abortable(box.ready, controller.signal);
        const loaded = waitFor(box, "loaded", controller.signal);
        // Copies, so a later restart can transfer the bytes again.
        const wasm = files.wasm.slice(0);
        const stdlib = files.stdlib.slice(0);
        box.port.postMessage({ type: "load", loader: files.loader, wasm, stdlib }, [wasm, stdlib]);
        await loaded;
        box.loaded = true;
      } finally {
        clearTimeout(timer);
      }
      loadMs = Math.round(performance.now() - started);
      setLifecycle("ready");
    })();
    loading = entry;
    entry.promise.then(
      () => {
        if (current()) loading = null;
      },
      (error) => {
        controller.abort(error); // stops any download still in progress
        // A half-loaded sandbox is discarded; checked files are kept.
        if (entry.box && sandbox === entry.box && !entry.box.loaded) destroySandbox();
        // A load that was cancelled has already been replaced or reported.
        if (!current()) return;
        loading = null;
        setLifecycle("failed", { message: text(error && error.message ? error.message : error) });
      }
    );
    return entry.promise;
  }

  // Stop the load in progress (Stop during the first download or start).
  // Its sandbox goes now, and the next run starts a new load.
  function cancelLoading() {
    const entry = loading;
    if (!entry) return;
    loading = null;
    entry.controller.abort(new Error("cancelled"));
    if (sandbox && !sandbox.loaded) destroySandbox();
    setLifecycle("unloaded");
  }

  // The frame was removed (it stopped answering, or Stop wasn't confirmed):
  // start a new one in the background so the next run doesn't wait longer.
  function restartSandbox() {
    destroySandbox();
    if (files) ensureLoaded({ background: true }).catch(() => {});
    else setLifecycle("unloaded");
  }

  // input: the program's standard input, given before it runs (Stage 8C), or
  // null for interactive input (INTERACTIVE-INPUT): the program asks while it
  // runs. onInputRequest({ requestId, remainingBytes, answer(text), end() })
  // is called for each question; answer() and end() return a promise of
  // { ok, reason } and work only for that question of that run.
  function run(source, { input = "", onState = () => {}, onOutput = () => {}, onInputRequest = () => {} } = {}) {
    if (active) return Promise.reject(new Error("a program is already running"));
    if (typeof source !== "string" || source.length > limits.sourceChars) {
      return Promise.resolve({ status: "load-failure", failure: { category: "host", message: "the program is too long to run here" }, output: [], runtime, limits });
    }
    const interactive = input === null;
    const inputCheck = interactive ? { ok: true } : checkProgramInput(input, limits.inputBytes);
    if (!inputCheck.ok) return Promise.resolve({ ...refusedInput(inputCheck, limits.inputBytes), output: [], runtime, limits });
    const runId = randomToken();
    const output = [];
    let outputBytes = 0;
    let firstLoadMs = null;
    const encoder = new TextEncoder();

    return new Promise((resolve) => {
      let settled = false;
      let watchdog = 0;
      let cancelFallback = 0;
      let listener = null;
      let sent = false;
      // Answers on their way to the frame: { listener, resolve }.
      const answering = new Set();
      const finish = (raw, { killSandbox = false } = {}) => {
        if (settled) return;
        settled = true;
        clearTimeout(watchdog);
        clearTimeout(cancelFallback);
        if (sandbox && listener) sandbox.listeners.delete(listener);
        for (const pending of answering) {
          if (sandbox) sandbox.listeners.delete(pending.listener);
          pending.resolve({ ok: false, reason: "stale" });
        }
        answering.clear();
        active = null;
        if (killSandbox) restartSandbox();
        else if (sandbox && sandbox.loaded && lifecycle === "running") setLifecycle(raw && raw.preparing ? "preparing" : "ready");
        const result = sanitizePythonResult(raw) || { status: "internal-error", failure: { category: "host", message: "the runner sent an unexpected reply" } };
        if (killSandbox) result.preparing = Boolean(files);
        resolve({ ...result, runId, output, loadMs: firstLoadMs, runtime, limits, interactive });
      };
      const runSignal = new AbortController();
      active = {
        runId,
        cancel: () => {
          if (settled) return;
          runSignal.abort(new Error("cancelled"));
          // Stop during the first download/start stops that too, and removes
          // the half-started sandbox now.
          if (loading && !loading.background) cancelLoading();
          if (sent && sandbox) {
            sandbox.port.postMessage({ type: "cancel", runId });
            // If the frame doesn't confirm promptly, remove it.
            clearTimeout(cancelFallback);
            cancelFallback = setTimeout(() => finish({ status: "cancelled", failure: { category: "cancelled", message: "stopped by the learner" } }, { killSandbox: true }), 500);
          }
        },
      };

      const needsLoad = !(sandbox && sandbox.loaded);
      const initial = needsLoad && !(loading && loading.background);
      if (needsLoad) onState(lifecycle === "preparing" || (loading && loading.background) ? "preparing" : files ? "starting" : "loading", {});
      const progress = (loaded, total) => onState("loading", { loaded, total });
      const unsubscribe = needsLoad ? subscribe((state) => {
        if (state === "starting" || state === "preparing") onState(state, {});
      }) : () => {};
      abortable(ensureLoaded({ onProgress: progress }), runSignal.signal).then(
        () => {
          unsubscribe();
          if (settled) return;
          if (runSignal.signal.aborted) {
            finish({ status: "cancelled", failure: { category: "cancelled", message: "stopped before it started" } });
            return;
          }
          if (initial) firstLoadMs = loadMs;
          const box = sandbox;
          setLifecycle("running");
          listener = (data) => {
            if (!data || typeof data !== "object" || data.runId !== runId) return;
            if (data.type === "waiting") {
              onState("preparing", {});
            } else if (data.type === "started") {
              sent = true;
              onState("running", {});
              clearTimeout(watchdog);
              watchdog = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", message: "the sandbox stopped responding" } }, { killSandbox: true }), limits.deadlineMs + limits.parentGraceMs);
            } else if (data.type === "output") {
              if (!STREAMS.has(data.stream) || typeof data.text !== "string" || data.text.length > limits.chunkChars) return;
              const bytes = encoder.encode(data.text).length;
              if (outputBytes + bytes > limits.outputBytes) return;
              outputBytes += bytes;
              const last = output[output.length - 1];
              if (last && last.stream === data.stream) last.text += data.text;
              else output.push({ stream: data.stream, text: data.text });
              onOutput(data.stream, data.text);
            } else if (data.type === "input-request" && interactive && Number.isInteger(data.requestId) && data.requestId > 0) {
              // The frame stopped the clock; this controller's own stop
              // follows the inactivity limit while the question is open.
              clearTimeout(watchdog);
              watchdog = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", message: "the sandbox stopped responding" } }, { killSandbox: true }), limits.inputIdleMs + limits.parentGraceMs);
              const requestId = data.requestId;
              const send = (message) => {
                if (settled || !sandbox || sandbox !== box) return Promise.resolve({ ok: false, reason: "stale" });
                return new Promise((resolveAnswer) => {
                  const pending = { resolve: resolveAnswer };
                  const reply = (m) => {
                    if (!m || m.runId !== runId || m.requestId !== requestId || (m.type !== "answer-accepted" && m.type !== "answer-refused")) return;
                    box.listeners.delete(reply);
                    answering.delete(pending);
                    if (m.type === "answer-refused") return resolveAnswer({ ok: false, reason: text(m.reason, 40) });
                    if (!settled) {
                      clearTimeout(watchdog);
                      watchdog = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", message: "the sandbox stopped responding" } }, { killSandbox: true }), limits.deadlineMs + limits.parentGraceMs);
                    }
                    resolveAnswer({ ok: true, usedBytes: Number(m.usedBytes) || 0 });
                  };
                  pending.listener = reply;
                  answering.add(pending);
                  box.listeners.add(reply);
                  box.port.postMessage({ ...message, runId, requestId });
                });
              };
              onInputRequest({
                requestId,
                remainingBytes: Number.isFinite(data.remainingBytes) ? data.remainingBytes : 0,
                answer: (line) => send({ type: "answer", text: String(line) }),
                end: () => send({ type: "answer", end: true }),
              });
            } else if (data.type === "result") {
              finish(data);
            }
          };
          box.listeners.add(listener);
          // Covers waiting for a fresh worker being prepared before "started".
          watchdog = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", message: "the sandbox stopped responding" } }, { killSandbox: true }), limits.startTimeoutMs + limits.parentGraceMs);
          box.port.postMessage({ type: "run", runId, source, input });
          sent = true;
        },
        (error) => {
          unsubscribe();
          const cancelled = runSignal.signal.aborted;
          finish(cancelled
            ? { status: "cancelled", failure: { category: "cancelled", message: "stopped while loading" } }
            : { status: "load-failure", failure: { category: "host", message: text(error && error.message ? error.message : error) } });
        }
      );
    });
  }

  function subscribe(listener) {
    lifecycleListeners.add(listener);
    return () => lifecycleListeners.delete(listener);
  }

  // Lifecycle diagnostics for tests: what this runner holds right now.
  async function stats() {
    const own = { sandbox: Boolean(sandbox), loaded: Boolean(sandbox && sandbox.loaded), listeners: sandbox ? sandbox.listeners.size : 0, active: Boolean(active), lifecycle, filesCached: Boolean(files), loadMs, prepareMs };
    if (!sandbox || !sandbox.loaded) return { ...own, frame: null };
    const box = sandbox;
    const frame = await new Promise((resolve) => {
      const timer = setTimeout(() => {
        box.listeners.delete(listener);
        resolve(null);
      }, 1000);
      const listener = (data) => {
        if (!data || data.type !== "stats") return;
        clearTimeout(timer);
        box.listeners.delete(listener);
        resolve({
          workersCreated: Number(data.workersCreated),
          workersAlive: Number(data.workersAlive),
          workersAliveMax: Number(data.workersAliveMax),
          portsOpen: Number(data.portsOpen),
          urlsOutstanding: Number(data.urlsOutstanding),
          violations: Number(data.violations),
          running: data.running === true,
          ready: data.ready === true,
        });
      };
      box.listeners.add(listener);
      box.port.postMessage({ type: "stats" });
    });
    return { ...own, frame };
  }

  return {
    run,
    stats,
    subscribe,
    cancel() {
      if (active) active.cancel();
    },
    get busy() {
      return Boolean(active);
    },
    get loaded() {
      return Boolean(sandbox && sandbox.loaded);
    },
    get lifecycle() {
      return lifecycle;
    },
    dispose() {
      if (active) active.cancel();
      cancelLoading();
      destroySandbox();
      setLifecycle("unloaded");
    },
  };
}
