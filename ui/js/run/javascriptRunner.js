// Runs JavaScript programs with QuickJS in a sandbox: an opaque-origin
// <iframe sandbox="allow-scripts"> that owns a dedicated Web Worker. Learner
// source is only ever evaluated inside QuickJS, in that worker. Nothing is
// sent to a server; the runtime files come from this site and are checked
// against their SHA-256 before use.
//
// One run at a time. Every run has three stops: QuickJS's own interrupt at
// the deadline, the frame's watchdog (terminates the worker), and this
// controller's watchdog (removes the whole frame).

import { QUICKJS_RUNTIME, RUN_LIMITS, RUN_STATUSES } from "./runtimeManifest.js";
import { buildSandboxDocument } from "./sandboxFrame.js";

const STREAMS = new Set(["stdout", "stderr"]);
const STATUSES = new Set(RUN_STATUSES);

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
export function sanitizeResult(data) {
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
    pendingJobs: data.pendingJobs === true,
    durationMs: Number.isFinite(data.durationMs) ? Math.max(0, Math.round(data.durationMs)) : null,
    // Size of the engine's WebAssembly memory after the run (diagnostic).
    engineMemoryBytes: Number.isFinite(data.engineMemoryBytes) ? data.engineMemoryBytes : null,
  };
}

export function createJavaScriptRunner({ baseURI = document.baseURI, container = document.body, limits = RUN_LIMITS, fetchImpl = (...args) => fetch(...args) } = {}) {
  let files = null; // { loader: string, wasm: ArrayBuffer }, checked
  let sandbox = null; // { frame, port, ready: Promise, loaded: boolean }
  let active = null; // the current run
  let loadMs = null;

  async function fetchFiles(signal) {
    const get = async ({ path, sha256: expected, maxBytes }) => {
      const response = await fetchImpl(new URL(path, baseURI), { signal, cache: "no-cache" });
      if (!response.ok) throw new Error(`${path} could not be downloaded (HTTP ${response.status})`);
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > maxBytes) throw new Error(`${path} is larger than expected`);
      if (!crypto.subtle) throw new Error("this page can't check the runtime files (it needs a secure connection)");
      if ((await sha256(buffer)) !== expected) throw new Error(`${path} doesn't match its recorded checksum`);
      return buffer;
    };
    const [loader, wasm] = await Promise.all([get(QUICKJS_RUNTIME.files.loader), get(QUICKJS_RUNTIME.files.wasm)]);
    return { loader: new TextDecoder().decode(loader), wasm };
  }

  function destroySandbox() {
    if (!sandbox) return;
    try { sandbox.port.close(); } catch (error) { /* already closed */ }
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
    frame.title = "JavaScript runner";
    frame.className = "run-sandbox";
    frame.srcdoc = buildSandboxDocument({ token, nonce, limits });
    const channel = new MessageChannel();
    const box = { frame, port: channel.port1, loaded: false, listeners: new Set() };
    box.port.onmessage = (event) => {
      for (const listener of box.listeners) listener(event.data);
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

  // Load the runtime into a sandbox (once; again only after a failure).
  async function ensureLoaded(signal) {
    if (sandbox && sandbox.loaded) return;
    const started = performance.now();
    if (!files) files = await fetchFiles(signal);
    if (!sandbox) sandbox = createSandbox();
    const box = sandbox;
    await Promise.race([box.ready, new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason), { once: true }))]);
    const loaded = waitFor(box, "loaded", signal);
    // Copy the bytes so a later restart can transfer them again.
    const wasm = files.wasm.slice(0);
    box.port.postMessage({ type: "load", loader: files.loader, wasm }, [wasm]);
    await loaded;
    box.loaded = true;
    loadMs = Math.round(performance.now() - started);
  }

  function run(source, { onState = () => {}, onOutput = () => {} } = {}) {
    if (active) return Promise.reject(new Error("a program is already running"));
    if (typeof source !== "string" || source.length > limits.sourceChars) {
      return Promise.resolve({ status: "load-failure", failure: { category: "host", message: "the program is too long to run here" }, output: [], runtime: QUICKJS_RUNTIME });
    }
    const runId = randomToken();
    const controller = new AbortController();
    const output = [];
    let outputChars = 0;
    let firstLoadMs = null;

    return new Promise((resolve) => {
      let settled = false;
      let watchdog = 0;
      let cancelFallback = 0;
      let listener = null;
      const finish = (raw, { killSandbox = false } = {}) => {
        if (settled) return;
        settled = true;
        clearTimeout(watchdog);
        clearTimeout(cancelFallback);
        if (sandbox && listener) sandbox.listeners.delete(listener);
        if (killSandbox) destroySandbox();
        active = null;
        const result = sanitizeResult(raw) || { status: "internal-error", failure: { category: "host", message: "the runner sent an unexpected reply" } };
        resolve({ ...result, runId, output, loadMs: firstLoadMs, runtime: QUICKJS_RUNTIME, limits });
      };
      active = {
        runId,
        cancel: () => {
          controller.abort(new Error("cancelled"));
          if (sandbox && sandbox.loaded) sandbox.port.postMessage({ type: "cancel", runId });
          // If the frame doesn't confirm promptly, remove it.
          clearTimeout(cancelFallback);
          cancelFallback = setTimeout(() => finish({ status: "cancelled", failure: { category: "cancelled", message: "stopped by the learner" } }, { killSandbox: true }), 500);
        },
      };

      const loadTimer = setTimeout(() => controller.abort(new Error("loading took too long")), limits.loadTimeoutMs);
      const needsLoad = !(sandbox && sandbox.loaded);
      if (needsLoad) onState("loading");
      ensureLoaded(controller.signal).then(
        () => {
          clearTimeout(loadTimer);
          if (settled) return;
          // Cancelled before the run was sent (for example Stop straight
          // after Run): don't send it, and keep the loaded sandbox.
          if (controller.signal.aborted) {
            finish({ status: "cancelled", failure: { category: "cancelled", message: "stopped before it started" } });
            return;
          }
          if (needsLoad) firstLoadMs = loadMs;
          const box = sandbox;
          listener = (data) => {
            if (!data || typeof data !== "object" || data.runId !== runId) return;
            if (data.type === "started") {
              onState("running");
              clearTimeout(watchdog);
              watchdog = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", message: "the sandbox stopped responding" } }, { killSandbox: true }), limits.deadlineMs + limits.parentGraceMs);
            } else if (data.type === "output") {
              if (!STREAMS.has(data.stream) || typeof data.text !== "string" || data.text.length > limits.chunkChars) return;
              if (outputChars + data.text.length > limits.outputBytes + limits.chunkChars) return;
              outputChars += data.text.length;
              const last = output[output.length - 1];
              if (last && last.stream === data.stream) last.text += data.text;
              else output.push({ stream: data.stream, text: data.text });
              onOutput(data.stream, data.text);
            } else if (data.type === "result") {
              finish(data);
            }
          };
          box.listeners.add(listener);
          // Covers the time before "started" (worker restart, engine setup).
          watchdog = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", message: "the sandbox stopped responding" } }, { killSandbox: true }), limits.loadTimeoutMs);
          box.port.postMessage({ type: "run", runId, source });
        },
        (error) => {
          clearTimeout(loadTimer);
          const cancelled = controller.signal.aborted && controller.signal.reason && controller.signal.reason.message === "cancelled";
          // A half-loaded sandbox is discarded; the checked files are kept.
          if (sandbox && !sandbox.loaded) destroySandbox();
          finish(cancelled
            ? { status: "cancelled", failure: { category: "cancelled", message: "stopped while loading" } }
            : { status: "load-failure", failure: { category: "host", message: text(error && error.message ? error.message : error) } });
        }
      );
    });
  }

  // Lifecycle diagnostics for tests: what this runner holds right now.
  async function stats() {
    const own = { sandbox: Boolean(sandbox), loaded: Boolean(sandbox && sandbox.loaded), listeners: sandbox ? sandbox.listeners.size : 0, active: Boolean(active) };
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
        resolve({ workersAlive: Number(data.workersAlive), urlsOutstanding: Number(data.urlsOutstanding), running: data.running === true });
      };
      box.listeners.add(listener);
      box.port.postMessage({ type: "stats" });
    });
    return { ...own, frame };
  }

  return {
    run,
    stats,
    cancel() {
      if (active) active.cancel();
    },
    get busy() {
      return Boolean(active);
    },
    get loaded() {
      return Boolean(sandbox && sandbox.loaded);
    },
    dispose() {
      if (active) active.cancel();
      destroySandbox();
    },
  };
}
