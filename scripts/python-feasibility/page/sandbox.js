// Stage 7C feasibility probe: sandbox frame and worker for Pyodide.
// Not production code. Mirrors the JavaScript runner's design (opaque
// sandboxed frame, strict CSP, session token, transferred MessagePort) and
// adds what Python needs. frameMain and workerMain are stringified into the
// sandbox document, so they must not use this module's scope.

// allowEval exists only for the "assume Python reached the worker's global"
// probe: it measures what an escaped program could do. Not a proposal.
export function sandboxPolicy(nonce, { allowEval = false } = {}) {
  return [
    "default-src 'none'",
    `script-src 'nonce-${nonce}' blob: 'wasm-unsafe-eval'${allowEval ? " 'unsafe-eval'" : ""}`,
    "worker-src blob:",
    "connect-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

export function buildSandboxDocument({ token, nonce, allowEval = false }) {
  const config = { token, workerSource: `(${workerMain.toString()})();` };
  const json = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${sandboxPolicy(nonce, { allowEval })}"></head><body><script nonce="${nonce}">(${frameMain.toString()})(${json});</script></body></html>`;
}

// ---------------------------------------------------------------------------
// The frame: trusted side of the sandbox. Owns the worker, the watchdog and
// the output cap. Everything the worker sends is untrusted: Python can reach
// the worker's whole JavaScript realm.
export function frameMain(config) {
  "use strict";
  let port = null;
  let files = null; // { bundle, wasmModule, stdlib, lock }
  let worker = null;
  let workerPort = null;
  let ready = null;
  let current = null;
  let watchdog = 0;
  const counters = { workersCreated: 0, workersAlive: 0, urlsOutstanding: 0, forgedMessages: 0 };

  window.addEventListener("message", (event) => {
    const data = event.data;
    if (port || event.source !== window.parent) return;
    if (!data || data.type !== "init" || data.token !== config.token || !event.ports || event.ports.length !== 1) return;
    port = event.ports[0];
    port.onmessage = onCommand;
    port.postMessage({ type: "frame-ready" });
  });
  const reply = (m) => port && port.postMessage(m);

  // Rewrite the WebAssembly memory maximum (memory section, first memory)
  // in place, keeping the LEB128 byte length. Returns the original limits.
  function capMemory(bytes, maxPages) {
    let i = 8;
    const leb = () => { let r = 0, s = 0, b; do { b = bytes[i++]; r |= (b & 0x7f) << s; s += 7; } while (b & 0x80); return r >>> 0; };
    while (i < bytes.length) {
      const id = bytes[i++];
      const size = leb();
      const start = i;
      if (id === 5) {
        const count = leb();
        if (count < 1) throw new Error("no memory");
        const flags = leb();
        const min = leb();
        if (!(flags & 1)) throw new Error("memory has no maximum to rewrite");
        const maxAt = i;
        const oldMax = leb();
        const width = i - maxAt;
        if (maxPages < min) throw new Error(`cap ${maxPages} pages is below the minimum ${min}`);
        if (maxPages >= 2 ** (7 * width)) throw new Error("cap does not fit");
        for (let k = 0; k < width; k++) bytes[maxAt + k] = ((maxPages >>> (7 * k)) & 0x7f) | (k < width - 1 ? 0x80 : 0);
        return { min, oldMax, newMax: maxPages };
      }
      i = start + size;
    }
    throw new Error("no memory section");
  }

  async function onCommand(event) {
    const d = event.data;
    if (!d || typeof d !== "object") return;
    if (d.type === "load") {
      const t0 = performance.now();
      try {
        const wasm = new Uint8Array(d.wasm);
        const limits = d.maxPages ? capMemory(wasm, d.maxPages) : null;
        const t1 = performance.now();
        const wasmModule = await WebAssembly.compile(wasm);
        const t2 = performance.now();
        files = { bundle: d.bundle, wasmModule, stdlib: d.stdlib, lock: d.lock };
        const ms = await startWorker();
        reply({ type: "loaded", memory: limits, patchMs: Math.round(t1 - t0), compileMs: Math.round(t2 - t1), workerStartMs: ms });
      } catch (error) {
        reply({ type: "load-failed", message: String(error && error.message || error) });
      }
    } else if (d.type === "run") {
      run(d);
    } else if (d.type === "cancel") {
      if (current && current.runId === d.runId) finish({ status: "cancelled" }, true);
    } else if (d.type === "stats") {
      reply({ type: "stats", ...counters, running: Boolean(current) });
    }
  }

  function recycle() {
    if (worker) {
      worker.terminate();
      counters.workersAlive -= 1;
    }
    worker = null;
    workerPort = null;
    ready = null;
  }

  function startWorker() {
    if (ready) return ready;
    const t0 = performance.now();
    ready = new Promise((resolve, reject) => {
      // Classic worker: the bundled Pyodide loader followed by workerMain.
      // (Chromium refuses module workers in an opaque-origin frame.)
      const url = URL.createObjectURL(new Blob([files.bundle, "\n", config.workerSource], { type: "text/javascript" }));
      counters.urlsOutstanding += 1;
      const revoke = () => { if (revoke.done) return; revoke.done = true; URL.revokeObjectURL(url); counters.urlsOutstanding -= 1; };
      const own = new Worker(url);
      worker = own;
      counters.workersCreated += 1;
      counters.workersAlive += 1;
      const channel = new MessageChannel();
      workerPort = channel.port1;
      // The worker's default channel is never used after init: anything
      // arriving there was sent by learner code. Count it and stop the run.
      own.onmessage = () => {
        counters.forgedMessages += 1;
        if (current) finish({ status: "host-misuse", detail: "a message arrived outside the private channel" }, true);
      };
      own.onerror = (e) => {
        e.preventDefault();
        revoke();
        if (current) finish({ status: "crashed", detail: String(e.message || "worker error") }, true);
        else { recycle(); reject(new Error("worker failed: " + (e.message || `${e.filename}:${e.lineno}`))); }
      };
      workerPort.onmessage = (event) => {
        const m = event.data;
        if (!m || typeof m !== "object") return;
        if (m.type === "ready") { revoke(); return resolve(Math.round(performance.now() - t0)); }
        if (m.type === "load-failed") { revoke(); recycle(); return reject(new Error(m.message)); }
        fromWorker(m);
      };
      own.postMessage({ type: "init", port: channel.port2, wasmModule: files.wasmModule, stdlib: files.stdlib, lock: files.lock }, [channel.port2]);
    });
    return ready;
  }

  function run({ runId, source, limits }) {
    if (current || typeof source !== "string") return;
    current = { runId, limits, outputBytes: 0, started: 0 };
    const startedAt = performance.now();
    startWorker().then(
      (startMs) => {
        if (!current || current.runId !== runId) return;
        current.started = performance.now();
        current.waitMs = Math.round(current.started - startedAt);
        workerPort.postMessage({ type: "run", runId, source, outputBytes: limits.outputBytes, stack: limits.recursionLimit });
        watchdog = setTimeout(() => finish({ status: "timeout", detail: "stopped by the frame watchdog" }, true), limits.deadlineMs);
      },
      (error) => current && finish({ status: "load-failure", detail: String(error.message) }, false)
    );
  }

  function fromWorker(m) {
    if (!current || m.runId !== current.runId) return;
    if (m.type === "output") {
      if (typeof m.text !== "string" || (m.stream !== "stdout" && m.stream !== "stderr")) return;
      const bytes = new TextEncoder().encode(m.text).length;
      current.outputBytes += bytes;
      // The frame enforces the cap itself; the worker's own count is not trusted.
      if (current.outputBytes > current.limits.outputBytes + 16384) return finish({ status: "output-limit", detail: "frame cap" }, true);
      return reply({ type: "output", runId: m.runId, stream: m.stream, text: m.text.slice(0, 16384) });
    }
    if (m.type === "result") finish({ status: String(m.status), detail: String(m.detail || "").slice(0, 500), heapBytes: Number(m.heapBytes) || null }, Boolean(m.recycle));
  }

  function finish(result, terminate) {
    clearTimeout(watchdog);
    const done = current;
    current = null;
    if (terminate) recycle();
    reply({ type: "result", runId: done.runId, execMs: done.started ? Math.round(performance.now() - done.started) : null, waitMs: done.waitMs, ...result });
  }
}

// ---------------------------------------------------------------------------
// The worker: untrusted once Python runs. Before any learner code exists it
// captures the private port and the functions it needs, installs a fetch
// shim that serves only the verified runtime files, and loads Pyodide.
export function workerMain() {
  "use strict";
  const { loadPyodide, createPyodideModule } = self.ISeeCodePyodide;
  delete self.ISeeCodePyodide;
  self.onmessage = async (event) => {
    const init = event.data;
    if (!init || init.type !== "init") return;
    self.onmessage = null;
    const port = init.port;
    const send = MessagePort.prototype.postMessage;
    const apply = Reflect.apply;
    const post = (m) => apply(send, port, [m]);
    const encoder = new TextEncoder();
    try {
      // Serve the standard library from memory; refuse everything else.
      const stdlib = init.stdlib;
      // pyodide.asm.wasm is answered with an empty body: instantiation uses the
      // frame's compiled module instead (below) and ignores this response.
      self.fetch = (url) => String(url).endsWith("/python_stdlib.zip")
        ? Promise.resolve(new Response(stdlib.slice(0), { headers: { "Content-Type": "application/zip" } }))
        : String(url).endsWith("/pyodide.asm.wasm")
          ? Promise.resolve(new Response(new Uint8Array(0), { headers: { "Content-Type": "application/wasm" } }))
          : Promise.reject(new TypeError("blocked by the sandbox: " + String(url).slice(0, 120)));
      // Python doesn't need to create workers; remove the constructors so a
      // program that reaches this global can't start workers outside the
      // frame's memory cap. (A mitigation, not a boundary.)
      delete self.Worker;
      delete self.SharedWorker;
      // Use the frame's compiled (memory-capped) module for pyodide.asm.wasm.
      const wasmModule = init.wasmModule;
      WebAssembly.instantiateStreaming = async (_response, imports) => ({ instance: await WebAssembly.instantiate(wasmModule, imports), module: wasmModule });
      const pyodide = await loadPyodide({
        indexURL: "https://pyodide.invalid/",
        createPyodideModule,
        lockFileContents: init.lock,
        stdLibURL: "https://pyodide.invalid/python_stdlib.zip",
        jsglobals: Object.freeze(Object.create(null)),
        stdin: () => { throw new Error("input() is not supported here"); },
      });
      const memory = pyodide._module.wasmMemory || pyodide._module.HEAP8?.buffer;
      const heapBytes = () => (pyodide._module.HEAP8 ? pyodide._module.HEAP8.buffer.byteLength : null);
      post({ type: "ready" });

      port.onmessage = (event) => {
        const m = event.data;
        if (!m || m.type !== "run") return;
        const { runId, source } = m;
        let used = 0;
        let exceeded = false;
        const writer = (stream) => ({
          write(buffer) {
            if (exceeded) throw new Error("output limit reached");
            let chunk = buffer;
            if (used + chunk.length > m.outputBytes) {
              chunk = chunk.subarray(0, Math.max(0, m.outputBytes - used));
              exceeded = true;
            }
            used += chunk.length;
            if (chunk.length) post({ type: "output", runId, stream, text: new TextDecoder().decode(chunk) });
            if (exceeded) throw new Error("output limit reached");
            return buffer.length;
          },
        });
        pyodide.setStdout(writer("stdout"));
        pyodide.setStderr(writer("stderr"));
        let status = "succeeded";
        let detail = "";
        let recycle = false;
        try {
          if (m.stack) pyodide.runPython(`import sys; sys.setrecursionlimit(${Number(m.stack)})`);
          pyodide.runPython(source, { globals: pyodide.toPy({ __name__: "__main__" }), filename: "<learner>" });
        } catch (error) {
          const text = String(error && error.message || error);
          // A Python exception is the program's own error. Anything else
          // (RangeError, Firefox's InternalError "too much recursion", a
          // WebAssembly trap) means the engine failed: replace the worker.
          const isPythonError = Boolean(error && error.constructor && error.constructor.name === "PythonError");
          if (!isPythonError) recycle = true;
          if (exceeded) status = "output-limit";
          else if (/MemoryError|out of memory|Cannot enlarge memory|OOM/i.test(text)) { status = "memory"; recycle = true; }
          else if (/RecursionError/.test(text)) status = "recursion";
          else if (/SyntaxError|IndentationError/.test(text)) status = "syntax";
          else if (error instanceof RangeError || /call stack|stack overflow|too much recursion/i.test(text)) { status = "stack"; recycle = true; }
          else if (/Fatal|Aborted|RuntimeError: unreachable/.test(text)) { status = "crashed"; recycle = true; }
          else status = "runtime";
          detail = text.trim().split("\n").slice(-1)[0].slice(0, 400);
        }
        post({ type: "result", runId, status, detail, heapBytes: heapBytes(), recycle });
      };
    } catch (error) {
      post({ type: "load-failed", message: String(error && error.message || error).slice(0, 500) });
    }
  };
}
