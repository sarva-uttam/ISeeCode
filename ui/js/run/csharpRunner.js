// Compiles and runs C# programs (Stage 8B) with Roslyn on the .NET 10 browser
// runtime, in a sandbox: an opaque-origin <iframe sandbox="allow-scripts">
// that owns a compiler worker and, for each run, a fresh program worker
// (csharpSandboxFrame.js). Learner source is compiled exactly as written and
// run only inside the program worker. Nothing is sent to a server: the
// runtime files come from this site, are downloaded only when C# is first
// run, and each is checked against its SHA-256 before use.
//
// Every phase has two stops: the frame's deadline, which terminates the
// worker, and this controller's watchdog, which removes the whole frame if
// the frame itself stops answering.

import { CSHARP_RUN_LIMITS, CSHARP_RUN_STATUSES, DOTNET_RUNTIME } from "./runtimeManifest.js";
import { buildCSharpSandboxDocument } from "./csharpSandboxFrame.js";
import { checkProgramInput, refusedInput } from "./programInput.js";

const STREAMS = new Set(["stdout", "stderr"]);
const STATUSES = new Set(CSHARP_RUN_STATUSES);
const STATES = new Set(["starting", "compiling", "preparing", "running"]);
const CONCURRENT_DOWNLOADS = 6;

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
const positive = (v) => (Number.isInteger(v) && v > 0 ? v : null);

function cleanDiagnostics(list, max) {
  if (!Array.isArray(list)) return [];
  return list.slice(0, max).filter((d) => d && typeof d === "object" && typeof d.id === "string" && /^[A-Z]{2,4}\d{1,5}$/.test(d.id)).map((d) => ({
    id: d.id,
    severity: d.severity === "warning" ? "warning" : "error",
    line: positive(d.line),
    column: positive(d.line) ? positive(d.column) : null,
    message: text(d.message),
  }));
}

// Shape check for a result coming back over the port. Anything unexpected
// is dropped, not trusted.
export function sanitizeCSharpResult(data, limits = CSHARP_RUN_LIMITS) {
  if (!data || typeof data !== "object" || !STATUSES.has(data.status)) return null;
  const f = data.failure && typeof data.failure === "object" ? data.failure : null;
  const timings = data.timings && typeof data.timings === "object" ? data.timings : {};
  const ms = (v) => (Number.isFinite(v) && v >= 0 ? Math.round(v) : null);
  return {
    status: data.status,
    phase: data.phase === "compile" || data.phase === "run" ? data.phase : null,
    exitCode: Number.isInteger(data.exitCode) ? data.exitCode : null,
    diagnostics: cleanDiagnostics(data.diagnostics, limits.diagnostics),
    warnings: cleanDiagnostics(data.warnings, limits.diagnostics),
    counts: data.counts && typeof data.counts === "object"
      ? { errors: Number.isInteger(data.counts.errors) ? data.counts.errors : null, warnings: Number.isInteger(data.counts.warnings) ? data.counts.warnings : null }
      : null,
    failure: f
      ? {
          category: text(f.category, 40),
          phase: f.phase === "compile" || f.phase === "run" ? f.phase : null,
          name: f.name ? text(f.name, 200) : undefined,
          message: text(f.message),
          frames: Array.isArray(f.frames) ? f.frames.slice(0, 20).map((x) => text(x, 300)) : [],
          exitCode: Number.isInteger(f.exitCode) ? f.exitCode : null,
          log: Array.isArray(f.log) ? f.log.slice(0, 10).map((x) => text(x, 300)) : [],
        }
      : null,
    // A read found end of input (diagnostic, from the program's worker).
    endOfInput: data.endOfInput === true,
    compileMs: ms(timings.compileMs),
    durationMs: ms(timings.runMs),
    prepareMs: ms(timings.prepareMs),
  };
}

export function createCSharpRunner({
  baseURI = document.baseURI,
  container = document.body,
  limits = CSHARP_RUN_LIMITS,
  runtime = DOTNET_RUNTIME,
  fetchImpl = (...args) => fetch(...args),
  buildDocument = buildCSharpSandboxDocument,
} = {}) {
  let files = null; // checked runtime files, kept for restarts
  let sandbox = null; // { frame, port, listeners, ready, loaded }
  let loading = null; // the load in progress
  let active = null; // the current run
  let loadMs = null;
  let versions = null;
  // "unloaded" | "downloading" | "starting" | "ready" | "running" | "failed"
  let lifecycle = "unloaded";
  const lifecycleListeners = new Set();

  function setLifecycle(next, detail = {}) {
    lifecycle = next;
    for (const listener of lifecycleListeners) listener(next, detail);
  }

  // Fetches one file, checking its size as it arrives and its SHA-256 at the end.
  async function getFile(path, expectedBytes, expectedSha, signal, onBytes) {
    const response = await fetchImpl(new URL(path, baseURI), { signal, cache: "no-cache" });
    if (!response.ok) throw new Error(`${path} could not be downloaded (HTTP ${response.status})`);
    const buffer = new Uint8Array(expectedBytes);
    let size = 0;
    if (response.body && response.body.getReader) {
      const reader = response.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (size + value.length > expectedBytes) {
          reader.cancel().catch(() => {});
          throw new Error(`${path} is larger than expected`);
        }
        buffer.set(value, size);
        size += value.length;
        onBytes(value.length);
      }
    } else {
      const whole = new Uint8Array(await response.arrayBuffer());
      if (whole.length > expectedBytes) throw new Error(`${path} is larger than expected`);
      buffer.set(whole);
      size = whole.length;
      onBytes(size);
    }
    if (size !== expectedBytes) throw new Error(`${path} is not the expected size`);
    if (!crypto.subtle) throw new Error("this page can't check the runtime files (it needs a secure connection)");
    if ((await sha256(buffer)) !== expectedSha) throw new Error(`${path} doesn't match its recorded checksum`);
    return buffer.buffer;
  }

  async function fetchFiles(signal, onProgress) {
    let loaded = 0;
    const total = runtime.downloadBytes;
    const count = (n) => {
      loaded += n;
      onProgress(loaded, total);
    };
    const manifestBytes = await getFile(runtime.manifest.path, runtime.manifest.bytes, runtime.manifest.sha256, signal, count);
    const manifest = JSON.parse(new TextDecoder().decode(manifestBytes));
    const queue = manifest.framework.slice();
    const out = { scripts: {}, assets: {} };
    const scriptNames = new Set(Object.values(manifest.scripts));
    const worker = async () => {
      for (;;) {
        const file = queue.shift();
        if (!file) return;
        if (!/^ui\/vendor\/dotnet\/framework\/[A-Za-z0-9._-]+$/.test(file.path)) throw new Error("the runtime file list is malformed");
        const bytes = await getFile(file.path, file.bytes, file.sha256, signal, count);
        if (scriptNames.has(file.name)) out.scripts[file.name] = new TextDecoder().decode(bytes);
        else out.assets[file.name] = bytes;
      }
    };
    const references = getFile(manifest.references.path, manifest.references.bytes, manifest.references.sha256, signal, count);
    await Promise.all([...Array.from({ length: CONCURRENT_DOWNLOADS }, worker), references]);
    return {
      ...out,
      references: await references,
      referenceIndex: manifest.references.entries,
      nativeName: manifest.nativeName,
      loaderName: manifest.scripts.loader,
      mainAssembly: manifest.mainAssembly,
    };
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
    frame.title = "C# runner";
    frame.className = "run-sandbox";
    frame.dataset.runtime = "dotnet";
    frame.srcdoc = buildDocument({ token, nonce, limits, runtime });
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

  const abortable = (promise, signal) => Promise.race([promise, new Promise((_, reject) => {
    if (signal.aborted) reject(signal.reason);
    signal.addEventListener("abort", () => reject(signal.reason), { once: true });
  })]);

  // Download (once), create the sandbox and start the compiler.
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
        const timer = setTimeout(() => controller.abort(new Error("downloading the C# runtime took too long")), limits.downloadTimeoutMs);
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
      setLifecycle("starting");
      const timer = setTimeout(() => controller.abort(new Error("C# took too long to start")), limits.startTimeoutMs + limits.parentGraceMs);
      try {
        if (!sandbox) sandbox = createSandbox();
        const box = sandbox;
        entry.box = box;
        await abortable(box.ready, controller.signal);
        const loaded = waitFor(box, "loaded", controller.signal);
        // Copies, so a later restart can transfer the bytes again.
        const assets = Object.fromEntries(Object.entries(files.assets).map(([k, v]) => [k, v.slice(0)]));
        const references = files.references.slice(0);
        box.port.postMessage({ type: "load", scripts: files.scripts, assets, references, referenceIndex: files.referenceIndex, nativeName: files.nativeName, loaderName: files.loaderName, mainAssembly: files.mainAssembly }, [...Object.values(assets), references]);
        const done = await loaded;
        try {
          versions = typeof done.versions === "string" ? JSON.parse(done.versions) : null;
        } catch {
          versions = null;
        }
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
        controller.abort(error);
        if (entry.box && sandbox === entry.box && !entry.box.loaded) destroySandbox();
        if (!current()) return;
        loading = null;
        setLifecycle("failed", { message: text(error && error.message ? error.message : error) });
      }
    );
    return entry.promise;
  }

  function cancelLoading() {
    const entry = loading;
    if (!entry) return;
    loading = null;
    entry.controller.abort(new Error("cancelled"));
    if (sandbox && !sandbox.loaded) destroySandbox();
    setLifecycle("unloaded");
  }

  // The frame stopped answering: remove it and start a new one in the
  // background from the checked files (nothing is downloaded again).
  function restartSandbox() {
    destroySandbox();
    if (files) ensureLoaded({ background: true }).catch(() => {});
    else setLifecycle("unloaded");
  }

  // input: the program's standard input, given before it runs (Stage 8C).
  function run(source, { input = "", onState = () => {}, onOutput = () => {} } = {}) {
    if (active) return Promise.reject(new Error("a program is already running"));
    if (typeof source !== "string" || source.length > limits.sourceChars) {
      return Promise.resolve({ status: "load-failure", failure: { category: "host", message: "the program is too long to run here" }, diagnostics: [], warnings: [], output: [], runtime, limits });
    }
    const inputCheck = checkProgramInput(input, limits.inputBytes);
    if (!inputCheck.ok) return Promise.resolve({ ...refusedInput(inputCheck, limits.inputBytes), diagnostics: [], warnings: [], output: [], runtime, limits });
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
      const finish = (raw, { killSandbox = false } = {}) => {
        if (settled) return;
        settled = true;
        clearTimeout(watchdog);
        clearTimeout(cancelFallback);
        if (sandbox && listener) sandbox.listeners.delete(listener);
        active = null;
        if (killSandbox) restartSandbox();
        else if (sandbox && sandbox.loaded && lifecycle === "running") setLifecycle("ready");
        const result = sanitizeCSharpResult(raw, limits) || { status: "internal-error", failure: { category: "host", message: "the runner sent an unexpected reply" }, diagnostics: [], warnings: [] };
        resolve({ ...result, runId, output, loadMs: firstLoadMs, runtime, versions, limits });
      };
      // The frame has its own deadline for each phase; this one only catches
      // a frame that stopped answering.
      const arm = (ms) => {
        clearTimeout(watchdog);
        watchdog = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", message: "the sandbox stopped responding" } }, { killSandbox: true }), ms + limits.parentGraceMs);
      };
      const runSignal = new AbortController();
      active = {
        runId,
        cancel: () => {
          if (settled) return;
          runSignal.abort(new Error("cancelled"));
          if (loading && !loading.background) cancelLoading();
          if (sent && sandbox) {
            sandbox.port.postMessage({ type: "cancel", runId });
            clearTimeout(cancelFallback);
            cancelFallback = setTimeout(() => finish({ status: "cancelled", failure: { category: "cancelled", message: "stopped by the learner" } }, { killSandbox: true }), 500);
          }
        },
      };

      const needsLoad = !(sandbox && sandbox.loaded);
      const initial = needsLoad && !(loading && loading.background);
      if (needsLoad) onState(files ? "starting" : "loading", {});
      const progress = (loaded, total) => onState("loading", { loaded, total });
      const unsubscribe = needsLoad ? subscribe((state) => {
        if (state === "starting") onState("starting", {});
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
            if (data.type === "state" && STATES.has(data.state)) {
              onState(data.state, {});
              arm(data.state === "compiling" ? limits.compileDeadlineMs : data.state === "running" ? limits.runDeadlineMs : limits.startTimeoutMs);
            } else if (data.type === "output") {
              if (!STREAMS.has(data.stream) || typeof data.text !== "string" || data.text.length > limits.chunkChars) return;
              const bytes = encoder.encode(data.text).length;
              if (outputBytes + bytes > limits.outputBytes) return;
              outputBytes += bytes;
              const last = output[output.length - 1];
              if (last && last.stream === data.stream) last.text += data.text;
              else output.push({ stream: data.stream, text: data.text });
              onOutput(data.stream, data.text);
            } else if (data.type === "result") {
              finish(data);
            }
          };
          box.listeners.add(listener);
          arm(limits.startTimeoutMs);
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
    const own = { sandbox: Boolean(sandbox), loaded: Boolean(sandbox && sandbox.loaded), listeners: sandbox ? sandbox.listeners.size : 0, active: Boolean(active), lifecycle, filesCached: Boolean(files), loadMs };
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
        const n = (v) => Number(v);
        resolve({
          compilersCreated: n(data.compilersCreated),
          programsCreated: n(data.programsCreated),
          workersAlive: n(data.workersAlive),
          workersAliveMax: n(data.workersAliveMax),
          portsOpen: n(data.portsOpen),
          urlsOutstanding: n(data.urlsOutstanding),
          violations: n(data.violations),
          running: data.running === true,
          compilerReady: data.compilerReady === true,
          programReady: data.programReady === true,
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
