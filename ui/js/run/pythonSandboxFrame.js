// The Python sandbox frame: an <iframe sandbox="allow-scripts"> with the same
// content security policy as the JavaScript runner (sandboxPolicy: no network,
// no eval, opaque origin) whose job is to own one Python worker.
//
// The frame is the trusted side. Once learner code runs, the worker is not:
// Pyodide's bridge lets Python reach the worker's JavaScript realm, so code in
// the worker could be bypassed or altered. The frame therefore
//   - checks the WebAssembly memory limits of the bytes it compiles itself,
//   - enforces the deadline by terminating the worker (no cooperative interrupt),
//   - counts and caps output itself, and checks every message's shape and run id,
//   - accepts results only on a private MessagePort; anything on the worker's
//     default channel, or any malformed message, stops the run as a sandbox
//     violation and replaces the worker,
//   - gives every run a new worker: after each run (finished, failed, timed
//     out or stopped) the worker is terminated and a fresh interpreter is
//     prepared from the same verified bytes. One worker exists at a time,
//   - owns interactive input (INTERACTIVE-INPUT): it accepts one request at a
//     time from the worker, numbered in order, passes it to the application,
//     and passes on only an answer for that run and that request, within the
//     run's input budget. Waiting for an answer doesn't count towards the
//     execution deadline (the time already used does, across every read); a
//     separate inactivity limit ends a run whose question goes unanswered.
//     While a request is open the worker can't be checked to be idle: Stop
//     and the inactivity limit still end it by terminating the worker.
// Runtime files are not fetched by the frame: the application fetches and
// checksums them and transfers the bytes over the application's private port.

import { sandboxPolicy } from "./sandboxFrame.js";
import { readWasmMemoryLimits } from "./wasmMemory.js";
import { PYTHON_DRIVER, pythonWorkerMain, pythonWorkerPrologue } from "./pythonSandboxWorker.js";

export function buildPythonSandboxDocument({ token, nonce, limits, memory, lockInfo }) {
  const lock = JSON.stringify({ info: lockInfo, packages: {} });
  const config = {
    token,
    limits,
    memory,
    workerPrologue: `;(${pythonWorkerPrologue.toString()})();`,
    workerSource: `;(${pythonWorkerMain.toString()})(${JSON.stringify(limits)}, ${JSON.stringify(lock)}, ${JSON.stringify(PYTHON_DRIVER)});`,
  };
  const json = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${sandboxPolicy(nonce)}"></head><body><script nonce="${nonce}">(${pythonFrameMain.toString()})(${json}, ${readWasmMemoryLimits.toString()});</script></body></html>`;
}

// Runs inside the sandbox frame. Must not use this module's scope.
export function pythonFrameMain(config, readWasmMemoryLimits) {
  "use strict";
  const LIMITS = config.limits;
  const RUN_ID = /^[0-9a-f]{32}$/;
  const WORKER_STATUSES = new Set(["succeeded", "syntax", "runtime", "memory", "stack", "output-limit", "internal-error"]);
  const STREAMS = new Set(["stdout", "stderr"]);
  const encoder = new TextEncoder();
  let port = null;
  let files = null; // { loader: string, module: WebAssembly.Module, stdlib: ArrayBuffer }
  let worker = null;
  let workerPort = null;
  let workerReady = null; // Promise of the current worker's readiness
  let current = null; // the run in progress
  let watchdog = 0;
  // Lifecycle counters, reported on request (tests check nothing piles up).
  // workersAliveMax: the most workers ever alive at once (always 1).
  const counters = { workersCreated: 0, workersAlive: 0, workersAliveMax: 0, portsOpen: 0, urlsOutstanding: 0, violations: 0 };

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (port || event.source !== window.parent) return;
    if (!data || data.type !== "iseecode-sandbox-init" || data.token !== config.token) return;
    if (!event.ports || event.ports.length !== 1) return;
    port = event.ports[0];
    port.onmessage = onCommand;
    port.postMessage({ type: "frame-ready" });
  });

  const reply = (message) => port && port.postMessage(message);
  const errorText = (error) => String(error && error.message ? error.message : error).slice(0, 500);

  function onCommand(event) {
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "load") return load(data);
    if (data.type === "run") return run(data);
    if (data.type === "cancel") return cancel(data);
    if (data.type === "answer") return answer(data);
    if (data.type === "stats") return reply({ type: "stats", ...counters, running: Boolean(current), ready: Boolean(worker && workerReady && workerReady.settled) });
  }

  async function load({ loader, wasm, stdlib }) {
    if (files) return;
    try {
      if (typeof loader !== "string" || !(wasm instanceof ArrayBuffer) || !(stdlib instanceof ArrayBuffer)) throw new Error("the runtime files were not received");
      // The memory maximum was set when the runtime was vendored; check it
      // here, on the exact bytes compiled, and refuse anything else.
      const limits = readWasmMemoryLimits(wasm);
      if (limits.min !== config.memory.minPages || limits.max !== config.memory.maxPages || !limits.exported) {
        throw new Error(`the Python runtime's memory limits are not the expected ones (${limits.min}–${limits.max} pages)`);
      }
      const started = performance.now();
      const module = await WebAssembly.compile(wasm);
      // A memory supplied from outside would bypass the declared maximum.
      if (WebAssembly.Module.imports(module).some((entry) => entry.kind === "memory")) throw new Error("the Python runtime imports a memory");
      if (!WebAssembly.Module.exports(module).some((entry) => entry.kind === "memory")) throw new Error("the Python runtime has no memory");
      files = { loader, module, stdlib, compileMs: Math.round(performance.now() - started) };
    } catch (error) {
      return reply({ type: "load-failed", message: errorText(error) });
    }
    startWorker().then(
      (startMs) => reply({ type: "loaded", compileMs: files.compileMs, startMs, memoryMaxPages: config.memory.maxPages }),
      (error) => reply({ type: "load-failed", message: errorText(error) })
    );
  }

  function startWorker() {
    if (workerReady) return workerReady;
    const started = performance.now();
    let settle;
    const ready = new Promise((resolve, reject) => {
      settle = { resolve, reject };
    });
    ready.settled = false;
    workerReady = ready;
    let url = null;
    let own;
    let channel;
    try {
      // A classic worker: a short prologue, the bundled loader, the worker code.
      url = URL.createObjectURL(new Blob([config.workerPrologue, "\n", files.loader, "\n", config.workerSource], { type: "text/javascript" }));
      counters.urlsOutstanding += 1;
      own = new Worker(url);
      counters.workersCreated += 1;
      counters.workersAlive += 1;
      counters.workersAliveMax = Math.max(counters.workersAliveMax, counters.workersAlive);
      channel = new MessageChannel();
      counters.portsOpen += 1;
    } catch (error) {
      if (url) {
        URL.revokeObjectURL(url);
        counters.urlsOutstanding -= 1;
      }
      if (own) {
        own.terminate();
        counters.workersAlive -= 1;
      }
      workerReady = null;
      settle.reject(error);
      return ready;
    }
    const revoke = () => {
      if (!url) return;
      URL.revokeObjectURL(url);
      counters.urlsOutstanding -= 1;
      url = null;
    };
    worker = own;
    workerPort = channel.port1;
    const done = (ok, value) => {
      if (ready.settled) return;
      ready.settled = true;
      clearTimeout(startTimer);
      revoke();
      if (ok) settle.resolve(value);
      else settle.reject(value);
    };
    const startTimer = setTimeout(() => {
      if (worker === own) recycle();
      done(false, new Error("Python took too long to start"));
    }, LIMITS.startTimeoutMs);
    // The worker's default channel is used only to send it the init message.
    // Anything arriving here came from code in the worker: a violation.
    own.onmessage = () => violation(own, "a message arrived outside the private channel");
    own.onmessageerror = () => violation(own, "an unreadable message arrived");
    own.onerror = (event) => {
      event.preventDefault();
      if (worker !== own) return;
      if (current && current.sent) finish({ status: "internal-error", failure: { category: "host", message: "the Python worker stopped unexpectedly" } }, true);
      else {
        recycle();
        done(false, new Error("the Python worker could not start"));
      }
    };
    workerPort.onmessage = (event) => {
      if (worker !== own) return;
      const m = event.data;
      if (!ready.settled) {
        if (m && m.type === "ready") return done(true, Math.round(performance.now() - started));
        if (m && m.type === "load-failed" && typeof m.message === "string") {
          recycle();
          return done(false, new Error(m.message.slice(0, 500)));
        }
        return violation(own, "an unexpected message arrived while Python was starting");
      }
      fromWorker(own, m);
    };
    workerPort.onmessageerror = () => violation(own, "an unreadable message arrived");
    own.postMessage({ type: "init", port: channel.port2, module: files.module, stdlib: files.stdlib.slice(0) }, [channel.port2]);
    return ready;
  }

  function recycle() {
    if (worker) {
      worker.onmessage = null;
      worker.onerror = null;
      worker.terminate();
      counters.workersAlive -= 1;
    }
    if (workerPort) {
      workerPort.onmessage = null;
      workerPort.close();
      counters.portsOpen -= 1;
    }
    worker = null;
    workerPort = null;
    workerReady = null;
  }

  // The used worker goes first, then a fresh one is prepared at once, so the
  // next run waits as little as possible (never two workers at a time).
  function replaceWorker() {
    recycle();
    reply({ type: "python-state", state: "preparing" });
    startWorker().then(
      (startMs) => reply({ type: "python-state", state: "ready", prepareMs: startMs }),
      (error) => reply({ type: "python-state", state: "prepare-failed", message: errorText(error) })
    );
  }

  function violation(source, detail) {
    if (source !== worker) return;
    counters.violations += 1;
    if (current && current.sent) finish({ status: "sandbox-violation", failure: { category: "sandbox", message: detail } }, true);
    else if (!current) replaceWorker();
  }

  // The program's standard input (Stage 8C) is checked here too, whatever
  // the application checked: text, well formed, at most inputBytes of UTF-8.
  const inputProblem = (input) => {
    if (typeof input !== "string") return "the program input is not text";
    if (typeof input.isWellFormed === "function" && !input.isWellFormed()) return "the program input contains a broken character";
    if (input.length > LIMITS.inputBytes || encoder.encode(input).length > LIMITS.inputBytes) return "the program input is too large";
    return null;
  };

  function run({ runId, source, input }) {
    if (!files || current || typeof runId !== "string" || !RUN_ID.test(runId) || typeof source !== "string" || source.length > LIMITS.sourceChars) return;
    // input null: interactive; a string: given before the run.
    const refused = input === null ? null : inputProblem(input);
    if (refused) return reply({ type: "result", runId, status: "input-refused", failure: { category: "input", message: refused }, durationMs: null, preparing: false });
    // activeMs: execution time used before the last wait; resumedAt: when
    // execution last (re)started; waiting: the open input request.
    current = { runId, sent: false, outputBytes: 0, startedAt: 0, interactive: input === null, activeMs: 0, resumedAt: 0, requests: 0, waiting: null, inputBytes: 0, idle: 0 };
    const preparing = !(workerReady && workerReady.settled);
    if (preparing) reply({ type: "waiting", runId });
    startWorker().then(
      () => {
        if (!current || current.runId !== runId) return;
        current.sent = true;
        current.startedAt = current.resumedAt = performance.now();
        workerPort.postMessage({ type: "run", runId, source, input });
        reply({ type: "started", runId });
        armDeadline();
      },
      (error) => {
        if (current && current.runId === runId) finish({ status: "load-failure", failure: { category: "host", message: errorText(error) } }, false);
      }
    );
  }

  // The execution deadline: what is left of deadlineMs after the time
  // already used, so repeated reads can't reset it.
  function armDeadline() {
    clearTimeout(watchdog);
    const left = Math.max(0, LIMITS.deadlineMs - current.activeMs);
    watchdog = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", message: "stopped by the watchdog" } }, true), left);
  }

  // The worker asks for a line. Only in an interactive run, one at a time,
  // numbered 1, 2, 3… The clock stops; the inactivity limit starts.
  function inputRequest(source, m) {
    if (!current.interactive || current.waiting || m.requestId !== current.requests + 1) return violation(source, "an unexpected input request arrived");
    clearTimeout(watchdog);
    current.activeMs += performance.now() - current.resumedAt;
    current.requests = m.requestId;
    current.waiting = m.requestId;
    current.idle = setTimeout(() => finish({ status: "input-timeout", failure: { category: "limit", message: "no answer was given in time" } }, true), LIMITS.inputIdleMs);
    reply({ type: "input-request", runId: current.runId, requestId: m.requestId, remainingBytes: LIMITS.inputBytes - current.inputBytes });
  }

  // An answer from the application: for this run's open request only, one
  // line of well-formed text (or end of input) within the run's budget.
  function answer({ runId, requestId, text, end }) {
    const refuse = (reason) => reply({ type: "answer-refused", runId, requestId, reason });
    if (!current || current.runId !== runId || !current.waiting || current.waiting !== requestId) return refuse("stale");
    if (end !== true) {
      if (typeof text !== "string" || /[\r\n]/.test(text)) return refuse("not-a-line");
      if (typeof text.isWellFormed === "function" && !text.isWellFormed()) return refuse("not-text");
      const bytes = text.length > LIMITS.inputBytes ? Infinity : encoder.encode(text).length + 1;
      if (current.inputBytes + bytes > LIMITS.inputBytes) return refuse("too-large");
      current.inputBytes += bytes;
    }
    clearTimeout(current.idle);
    current.waiting = null;
    current.resumedAt = performance.now();
    workerPort.postMessage(end === true ? { type: "answer", runId, requestId, end: true } : { type: "answer", runId, requestId, text });
    reply({ type: "answer-accepted", runId, requestId, usedBytes: current.inputBytes });
    armDeadline();
  }

  function cancel({ runId }) {
    if (!current || current.runId !== runId) return;
    // Stopping Python means terminating its worker (there is no interrupt).
    // Before the program was sent (Python still being prepared), the worker
    // has run nothing and is kept for the next run.
    finish({ status: "cancelled", failure: { category: "cancelled", message: "stopped by the learner" } }, current.sent);
  }

  function fromWorker(source, m) {
    if (!m || typeof m !== "object" || typeof m.type !== "string") return violation(source, "a malformed message arrived");
    if (!current || !current.sent || m.runId !== current.runId) return violation(source, "a message arrived for no current run");
    if (m.type === "output") {
      if (!STREAMS.has(m.stream) || typeof m.text !== "string" || m.text.length === 0 || m.text.length > LIMITS.chunkChars) return violation(source, "a malformed output message arrived");
      // The frame counts output itself; the worker's own count isn't trusted.
      const bytes = encoder.encode(m.text);
      const room = LIMITS.outputBytes - current.outputBytes;
      if (bytes.length > room) {
        const fits = new TextDecoder().decode(bytes.subarray(0, Math.max(0, room))).replace(/�$/, "");
        current.outputBytes = LIMITS.outputBytes;
        if (fits) reply({ type: "output", runId: m.runId, stream: m.stream, text: fits });
        return finish({ status: "output-limit", failure: { category: "limit", message: "output limit reached" } }, true);
      }
      current.outputBytes += bytes.length;
      return reply({ type: "output", runId: m.runId, stream: m.stream, text: m.text });
    }
    if (m.type === "input-request") return inputRequest(source, m);
    if (m.type === "result") {
      if (!WORKER_STATUSES.has(m.status)) return violation(source, "a result with an unknown status arrived");
      const f = m.failure && typeof m.failure === "object" ? m.failure : null;
      const line = f && Number.isInteger(f.line) && f.line > 0 ? f.line : null;
      return finish({
        status: m.status,
        failure: f ? { category: String(f.category || "").slice(0, 40), name: f.name ? String(f.name).slice(0, 80) : undefined, message: String(f.message || "").slice(0, 500), location: line ? { line, column: Number.isInteger(f.column) && f.column > 0 ? f.column : null } : null } : null,
        engineMemoryBytes: Number.isFinite(m.engineMemoryBytes) ? m.engineMemoryBytes : null,
      }, true);
    }
    return violation(source, "an unknown message arrived");
  }

  function finish(result, replace) {
    clearTimeout(watchdog);
    const done = current;
    clearTimeout(done.idle);
    current = null;
    // Execution time only: waiting for answers is left out.
    const active = done.startedAt ? done.activeMs + (done.waiting ? 0 : performance.now() - done.resumedAt) : null;
    reply({ type: "result", runId: done.runId, durationMs: active == null ? null : Math.round(active), preparing: Boolean(replace), ...result });
    if (replace) replaceWorker();
  }
}
