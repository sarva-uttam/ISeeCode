// The sandbox frame: an <iframe sandbox="allow-scripts"> (no allow-same-origin,
// so it has an opaque origin and can't reach the application's DOM or
// storage) whose only job is to own the execution worker. Its document is
// generated here with a strict content security policy:
//   - scripts: only the nonce'd inline script and blob: workers it creates
//   - 'wasm-unsafe-eval': lets the worker compile the QuickJS WebAssembly
//   - connect-src 'none': no fetch, XMLHttpRequest or WebSocket (the worker
//     inherits this policy because it's created from a blob: URL)
//   - everything else 'none'
// Runtime files are not fetched by the frame: the application fetches and
// checksums them (same origin) and transfers the bytes over a MessagePort.

import { guestConsole } from "./guestConsole.js";
import { workerMain } from "./sandboxWorker.js";

export function buildSandboxDocument({ token, nonce, limits }) {
  const config = {
    token,
    limits,
    workerSource: `;(${workerMain.toString()})(${JSON.stringify(limits)}, ${JSON.stringify(guestConsole(limits.outputBytes + 1))});`,
  };
  // Keep "</script>" (or any "<") out of the inline script.
  const json = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${sandboxPolicy(nonce)}"></head><body><script nonce="${nonce}">(${frameMain.toString()})(${json});</script></body></html>`;
}

// The sandbox document's content security policy (also used by the
// boundary tests to check what a frame or worker under it can reach).
export function sandboxPolicy(nonce) {
  return [
    "default-src 'none'",
    `script-src 'nonce-${nonce}' blob: 'wasm-unsafe-eval'`,
    "worker-src blob:",
    "connect-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

// Runs inside the sandbox frame. Must not use this module's scope.
export function frameMain(config) {
  "use strict";
  const LIMITS = config.limits;
  let port = null;
  let loaderSource = null;
  let wasmBytes = null;
  let worker = null;
  let workerReady = null;
  let current = null;
  let watchdog = 0;
  // Lifecycle counters, reported on request (tests check nothing piles up).
  let workersAlive = 0;
  let urlsOutstanding = 0;

  // The only accepted way in: one init message from the parent window with
  // this document's session token and a single transferred MessagePort.
  window.addEventListener("message", (event) => {
    const data = event.data;
    if (port || event.source !== window.parent) return;
    if (!data || data.type !== "iseecode-sandbox-init" || data.token !== config.token) return;
    if (!event.ports || event.ports.length !== 1) return;
    port = event.ports[0];
    port.onmessage = onCommand;
    port.postMessage({ type: "frame-ready" });
  });

  function reply(message) {
    if (port) port.postMessage(message);
  }

  function onCommand(event) {
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "load") return load(data);
    if (data.type === "run") return run(data);
    if (data.type === "cancel") return cancel(data);
    if (data.type === "stats") return reply({ type: "stats", workersAlive, urlsOutstanding, running: Boolean(current) });
  }

  function load({ loader, wasm }) {
    if (loaderSource) return;
    if (typeof loader !== "string" || !(wasm instanceof ArrayBuffer)) return reply({ type: "load-failed", message: "the runtime files were not received" });
    loaderSource = loader;
    wasmBytes = wasm;
    startWorker().then(
      (ms) => reply({ type: "loaded", ms }),
      (error) => reply({ type: "load-failed", message: String(error && error.message ? error.message : error).slice(0, 500) })
    );
  }

  function startWorker() {
    if (workerReady) return workerReady;
    workerReady = new Promise((resolve, reject) => {
      let url;
      try {
        url = URL.createObjectURL(new Blob([loaderSource, "\n", config.workerSource], { type: "text/javascript" }));
        urlsOutstanding += 1;
        worker = new Worker(url);
        workersAlive += 1;
      } catch (error) {
        workerReady = null;
        reject(error);
        return;
      } finally {
        if (url) setTimeout(() => {
          URL.revokeObjectURL(url);
          urlsOutstanding -= 1;
        }, 0);
      }
      const own = worker;
      own.onmessage = (event) => {
        const data = event.data;
        if (!data || typeof data !== "object") return;
        if (data.type === "loaded") return resolve(data.ms);
        if (data.type === "load-failed") {
          recycle();
          return reject(new Error(data.message));
        }
        fromWorker(data);
      };
      own.onerror = (event) => {
        event.preventDefault();
        if (current) finish({ type: "result", runId: current.runId, status: "internal-error", failure: { category: "host", message: "the execution worker stopped unexpectedly" } }, true);
        else {
          recycle();
          reject(new Error("the execution worker could not start"));
        }
      };
      own.postMessage({ type: "load", wasm: wasmBytes.slice(0) });
    });
    return workerReady;
  }

  function recycle() {
    if (worker) {
      worker.terminate();
      workersAlive -= 1;
    }
    worker = null;
    workerReady = null;
  }

  function run({ runId, source }) {
    if (current || typeof runId !== "string" || typeof source !== "string" || source.length > LIMITS.sourceChars) return;
    current = { runId };
    startWorker().then(
      () => {
        if (!current || current.runId !== runId) return;
        worker.postMessage({ type: "run", runId, source });
        watchdog = setTimeout(() => {
          finish({ type: "result", runId, status: "timeout", failure: { category: "limit", message: "stopped by the watchdog" }, killed: true }, true);
        }, LIMITS.deadlineMs + LIMITS.watchdogGraceMs);
      },
      (error) => {
        if (current && current.runId === runId) finish({ type: "result", runId, status: "load-failure", failure: { category: "host", message: String(error && error.message ? error.message : error).slice(0, 500) } }, false);
      }
    );
  }

  function cancel({ runId }) {
    if (!current || current.runId !== runId) return;
    finish({ type: "result", runId, status: "cancelled", failure: { category: "cancelled", message: "stopped by the learner" } }, true);
  }

  function fromWorker(data) {
    if (!current || data.runId !== current.runId) return;
    if (data.type === "started" || data.type === "output") return reply(data);
    if (data.type === "result") finish(data, Boolean(data.recycle));
  }

  function finish(result, terminate) {
    clearTimeout(watchdog);
    if (terminate) recycle();
    current = null;
    reply(result);
  }
}
