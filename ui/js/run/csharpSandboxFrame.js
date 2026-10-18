// The C# sandbox frame (Stage 8B): an <iframe sandbox="allow-scripts"> with
// the JavaScript and Python runners' content security policy (sandboxPolicy:
// opaque origin, no network, no eval) that owns two kinds of worker, each
// with its own .NET 10 browser runtime:
//   - one COMPILER worker (Roslyn), reused from one compilation to the next.
//     It receives learner source as text and never runs it. It is replaced
//     after it times out, is stopped, fails or misbehaves.
//   - one PROGRAM worker per run: a fresh runtime that loads one compiled
//     program, runs it once and is terminated, whatever the outcome. The next
//     one is prepared straight away from the same verified bytes.
// At most one of each exists at a time.
//
// The frame is the trusted side. Learner C# can reach its worker's
// JavaScript (through .NET's JavaScript interop, which reflection makes
// reachable whatever the program references), so the frame
//   - writes each worker's WebAssembly memory maximum into the runtime binary
//     itself and re-reads it before handing the bytes over,
//   - enforces both deadlines by terminating the worker,
//   - counts and caps output itself and checks every message's shape and
//     sequence number,
//   - accepts messages only on private MessagePorts; anything on a worker's
//     default channel, or any malformed or unexpected message, ends the run
//     as a sandbox violation and replaces the worker.
// Runtime files are not fetched here: the application fetches and checksums
// them and transfers the bytes over the application's private port.

import { sandboxPolicy } from "./sandboxFrame.js";
import { readWasmMemoryLimits, setWasmMemoryMaximum } from "./wasmMemory.js";
import { csharpWorkerMain } from "./csharpSandboxWorker.js";

export function buildCSharpSandboxDocument({ token, nonce, limits, runtime }) {
  const config = {
    token,
    limits,
    native: runtime.native,
    workerSource: `;(${csharpWorkerMain.toString()})();`,
  };
  const json = JSON.stringify(config).replace(/</g, "\\u003c");
  return `<!doctype html><html><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${sandboxPolicy(nonce)}"></head><body><script nonce="${nonce}">${readWasmMemoryLimits.toString()}\n${setWasmMemoryMaximum.toString()}\n(${csharpFrameMain.toString()})(${json}, readWasmMemoryLimits, setWasmMemoryMaximum);</script></body></html>`;
}

// Runs inside the sandbox frame. Must not use this module's scope.
export function csharpFrameMain(config, readWasmMemoryLimits, setWasmMemoryMaximum) {
  "use strict";
  const LIMITS = config.limits;
  const RUN_ID = /^[0-9a-f]{32}$/;
  const STREAMS = new Set(["stdout", "stderr"]);
  const encoder = new TextEncoder();
  let port = null;
  let files = null; // verified runtime: { scripts, assets, references, referenceIndex, natives, nativeName, loaderName, mainAssembly }
  let compiler = null; // { worker, port, ready }
  let program = null;
  let current = null; // the run in progress
  let seq = 0;
  // Lifecycle counters, reported on request (tests check nothing piles up).
  const counters = { compilersCreated: 0, programsCreated: 0, workersAlive: 0, workersAliveMax: 0, portsOpen: 0, urlsOutstanding: 0, violations: 0 };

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
  const isText = (v, max) => typeof v === "string" && v.length <= max;

  function onCommand(event) {
    const data = event.data;
    if (!data || typeof data !== "object") return;
    if (data.type === "load") return load(data);
    if (data.type === "run") return run(data);
    if (data.type === "cancel") return cancel(data);
    if (data.type === "stats") {
      return reply({ type: "stats", ...counters, running: Boolean(current), compilerReady: Boolean(compiler && compiler.ready.settled && compiler.ready.ok), programReady: Boolean(program && program.ready.settled && program.ready.ok) });
    }
  }

  async function load(data) {
    if (files) return;
    try {
      const { scripts, assets, references, referenceIndex, nativeName, loaderName, mainAssembly } = data;
      if (!scripts || typeof scripts !== "object" || !assets || typeof assets !== "object" || !(references instanceof ArrayBuffer) || !Array.isArray(referenceIndex)) throw new Error("the runtime files were not received");
      if (typeof scripts[loaderName] !== "string" || !(assets[nativeName] instanceof ArrayBuffer) || typeof mainAssembly !== "string") throw new Error("the runtime files are incomplete");
      for (const v of Object.values(assets)) if (!(v instanceof ArrayBuffer)) throw new Error("a runtime file is not binary");
      for (const e of referenceIndex) {
        if (!e || typeof e.name !== "string" || !Number.isInteger(e.offset) || !Number.isInteger(e.bytes) || e.offset < 0 || e.bytes <= 0 || e.offset + e.bytes > references.byteLength) throw new Error("the reference assemblies are malformed");
      }
      // The vendored binary is the official one. Its declared limits are
      // checked, then each worker's memory maximum is written into its own
      // copy and read back; the copy that will run is also compiled here
      // once, to check it defines (doesn't import) its memory.
      const declared = readWasmMemoryLimits(assets[nativeName]);
      if (declared.min !== config.native.minPages || declared.max !== config.native.maxPages || !declared.exported) {
        throw new Error(`the .NET runtime's memory limits are not the expected ones (${declared.min}–${declared.max} pages)`);
      }
      const natives = {};
      for (const [role, pages] of [["compiler", LIMITS.compilerMaxPages], ["program", LIMITS.programMaxPages]]) {
        const bytes = setWasmMemoryMaximum(assets[nativeName], pages).bytes;
        const limits = readWasmMemoryLimits(bytes);
        if (limits.max !== pages || limits.min !== declared.min) throw new Error("the memory limit could not be set");
        const module = await WebAssembly.compile(bytes);
        if (WebAssembly.Module.imports(module).some((entry) => entry.kind === "memory")) throw new Error("the .NET runtime imports a memory");
        natives[role] = bytes.buffer;
      }
      delete assets[nativeName];
      files = { scripts, assets, references, referenceIndex, natives, nativeName, loaderName, mainAssembly };
    } catch (error) {
      return reply({ type: "load-failed", message: errorText(error) });
    }
    const started = performance.now();
    startCompiler().then(
      (box) => {
        reply({ type: "loaded", startMs: Math.round(performance.now() - started), versions: box.versions });
        startProgram();
      },
      (error) => reply({ type: "load-failed", message: errorText(error) })
    );
  }

  // Starts a worker with its own runtime. Resolves with the worker's box once
  // the runtime has started (role "compiler" also has its references).
  function startWorker(role) {
    let url = null;
    let worker = null;
    let channel = null;
    const box = { role, worker: null, port: null, stopped: false, handler: null };
    let settle;
    box.ready = new Promise((resolve, reject) => {
      settle = { resolve, reject };
    });
    box.ready.settled = false;
    box.ready.catch(() => {});
    const done = (ok, value) => {
      if (box.ready.settled) return;
      box.ready.settled = true;
      box.ready.ok = ok;
      clearTimeout(box.startTimer);
      if (ok) settle.resolve(box);
      else settle.reject(value);
    };
    try {
      url = URL.createObjectURL(new Blob([config.workerSource], { type: "text/javascript" }));
      counters.urlsOutstanding += 1;
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      counters.urlsOutstanding -= 1;
      url = null;
      channel = new MessageChannel();
      counters.portsOpen += 1;
    } catch (error) {
      if (url) {
        URL.revokeObjectURL(url);
        counters.urlsOutstanding -= 1;
      }
      if (worker) worker.terminate();
      done(false, error);
      return box;
    }
    box.worker = worker;
    box.port = channel.port1;
    counters[role === "compiler" ? "compilersCreated" : "programsCreated"] += 1;
    counters.workersAlive += 1;
    counters.workersAliveMax = Math.max(counters.workersAliveMax, counters.workersAlive);
    box.startTimer = setTimeout(() => {
      stop(box);
      done(false, new Error(role === "compiler" ? "the C# compiler took too long to start" : "the .NET runtime took too long to start"));
    }, LIMITS.startTimeoutMs);
    // The worker's default channel is used only to send it the init message.
    // Anything arriving on it came from code in the worker: a violation.
    worker.onmessage = () => violation(box, "a message arrived outside the private channel");
    worker.onmessageerror = () => violation(box, "an unreadable message arrived");
    worker.onerror = (event) => {
      event.preventDefault();
      if (box.stopped) return;
      if (!box.ready.settled) {
        stop(box);
        return done(false, new Error("the C# worker could not start"));
      }
      if (box.handler) box.handler({ type: "crashed" });
      else stop(box);
    };
    box.port.onmessageerror = () => violation(box, "an unreadable message arrived");
    box.port.onmessage = (event) => {
      if (box.stopped) return;
      const m = event.data;
      if (!box.ready.settled) {
        if (m && m.type === "ready") {
          box.versions = typeof m.versions === "string" && m.versions.length < 2000 ? m.versions : null;
          return done(true);
        }
        if (m && m.type === "start-failed" && typeof m.message === "string") {
          stop(box);
          return done(false, new Error(m.message.slice(0, 500)));
        }
        return violation(box, "an unexpected message arrived while the runtime was starting");
      }
      if (!box.handler) return violation(box, "a message arrived for no current request");
      box.handler(m);
    };
    const assets = Object.fromEntries(Object.entries(files.assets).map(([name, bytes]) => [name, bytes.slice(0)]));
    assets[files.nativeName] = files.natives[role].slice(0);
    const references = role === "compiler" ? files.references.slice(0) : null;
    const transfer = [channel.port2, ...Object.values(assets)];
    if (references) transfer.push(references);
    worker.postMessage({
      type: "init",
      role,
      port: channel.port2,
      scripts: files.scripts,
      assets,
      references,
      referenceIndex: role === "compiler" ? files.referenceIndex : [],
      nativeName: files.nativeName,
      loaderName: files.loaderName,
      mainAssembly: files.mainAssembly,
    }, transfer);
    return box;
  }

  function stop(box) {
    if (!box || box.stopped) return;
    box.stopped = true;
    box.handler = null;
    clearTimeout(box.startTimer);
    if (box.worker) {
      box.worker.onmessage = null;
      box.worker.onerror = null;
      box.worker.terminate();
      counters.workersAlive -= 1;
    }
    if (box.port) {
      box.port.onmessage = null;
      box.port.close();
      counters.portsOpen -= 1;
    }
    if (compiler === box) compiler = null;
    if (program === box) program = null;
  }

  function startCompiler() {
    if (!compiler) compiler = startWorker("compiler");
    return compiler.ready;
  }

  function startProgram() {
    if (!program) program = startWorker("program");
    return program.ready;
  }

  function violation(box, detail) {
    if (box.stopped) return;
    counters.violations += 1;
    const involved = current && ((current.phase === "compile" && box === compiler) || (current.phase === "run" && box === program));
    if (involved) finish({ status: "sandbox-violation", failure: { category: "sandbox", message: detail } });
    else {
      // A worker misbehaving while idle is replaced.
      stop(box);
      if (box.role === "program") startProgram();
    }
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
    const refused = inputProblem(input);
    if (refused) return reply({ type: "result", runId, phase: null, timings: {}, warnings: [], counts: null, status: "input-refused", failure: { category: "input", message: refused } });
    seq += 1;
    current = { runId, seq, input, phase: "compile", outputBytes: 0, startedAt: performance.now(), timer: 0, timings: {}, warnings: [], exiting: null };
    const mine = current;
    const own = () => current === mine;
    const waiting = !(compiler && compiler.ready.settled && compiler.ready.ok);
    if (waiting) reply({ type: "state", runId, state: "starting" });
    startCompiler().then(
      (box) => {
        if (!own()) return;
        reply({ type: "state", runId, state: "compiling" });
        const compileStarted = performance.now();
        mine.timer = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", phase: "compile", message: "compiling took too long" } }), LIMITS.compileDeadlineMs);
        box.handler = (m) => fromCompiler(box, m, compileStarted);
        box.port.postMessage({ type: "compile", seq: mine.seq, source });
      },
      (error) => {
        if (own()) finish({ status: "load-failure", failure: { category: "host", message: errorText(error) } });
      }
    );
  }

  function fromCompiler(box, m, compileStarted) {
    const mine = current;
    if (!mine || mine.phase !== "compile") return violation(box, "a compiler message arrived for no current compilation");
    if (m && m.type === "crashed") return finish({ status: "compiler-failure", failure: { category: "compiler", message: "the C# compiler stopped unexpectedly" } });
    if (!m || typeof m !== "object" || m.type !== "compiled" || m.seq !== mine.seq) return violation(box, "an unexpected message arrived from the compiler");
    clearTimeout(mine.timer);
    box.handler = null;
    mine.timings.compileMs = Math.round(performance.now() - compileStarted);
    if (typeof m.error === "string") {
      return finish({ status: "compiler-failure", failure: { category: "compiler", message: m.error.slice(0, 500), log: runtimeLog(m.log) } });
    }
    let parsed;
    try {
      if (!isText(m.json, LIMITS.resultChars)) throw new Error("too large");
      parsed = JSON.parse(m.json);
    } catch {
      return violation(box, "the compiler's reply was malformed");
    }
    const diagnostics = Array.isArray(parsed.diagnostics) ? parsed.diagnostics.slice(0, LIMITS.diagnostics).map(cleanDiagnostic).filter(Boolean) : [];
    const counts = { errors: Number.isInteger(parsed.errorCount) ? parsed.errorCount : null, warnings: Number.isInteger(parsed.warningCount) ? parsed.warningCount : null };
    if (parsed.ok !== true) return finish({ status: "compile-error", diagnostics, counts });
    if (!(m.image instanceof ArrayBuffer) || m.image.byteLength === 0) return violation(box, "the compiled program was malformed");
    // A program can legitimately compile to something huge (for example a
    // very large string constant); it isn't run.
    if (m.image.byteLength > LIMITS.imageBytes) return finish({ status: "too-large", failure: { category: "limit", message: `the compiled program is ${m.image.byteLength} bytes` } });
    mine.warnings = diagnostics.filter((d) => d.severity === "warning");
    mine.counts = counts;
    mine.phase = "run";
    const ready = program && program.ready.settled && program.ready.ok;
    if (!ready) reply({ type: "state", runId: mine.runId, state: "preparing" });
    const waitStarted = performance.now();
    startProgram().then(
      (p) => {
        if (current !== mine) return;
        if (!ready) mine.timings.prepareMs = Math.round(performance.now() - waitStarted);
        reply({ type: "state", runId: mine.runId, state: "running" });
        mine.runStartedAt = performance.now();
        // The deadline covers loading the compiled program and running it.
        mine.timer = setTimeout(() => finish({ status: "timeout", failure: { category: "limit", phase: "run", message: "the program ran too long" } }), LIMITS.runDeadlineMs);
        p.handler = (msg) => fromProgram(p, msg);
        mine.sentToProgram = true;
        p.port.postMessage({ type: "run", seq: mine.seq, image: m.image, input: mine.input }, [m.image]);
      },
      (error) => {
        if (current === mine) finish({ status: "load-failure", failure: { category: "host", message: errorText(error) } });
      }
    );
  }

  function cleanDiagnostic(d) {
    if (!d || typeof d !== "object" || !/^[A-Z]{2,4}\d{1,5}$/.test(d.id) || (d.severity !== "error" && d.severity !== "warning") || typeof d.message !== "string") return null;
    const pos = (v) => (Number.isInteger(v) && v > 0 ? v : null);
    const line = pos(d.line);
    return { id: d.id, severity: d.severity, line, column: line ? pos(d.column) : null, endLine: line ? pos(d.endLine) : null, endColumn: line ? pos(d.endColumn) : null, message: d.message.slice(0, 500) };
  }

  const runtimeLog = (log) => (Array.isArray(log) ? log.filter((l) => typeof l === "string").slice(0, 10).map((l) => l.slice(0, 300)) : []);

  function fromProgram(box, m) {
    const mine = current;
    if (!mine || mine.phase !== "run") return violation(box, "a program message arrived for no current run");
    if (m && m.type === "crashed") return finish({ status: "ended", failure: { category: "ended", message: "the program's worker stopped unexpectedly" } });
    if (!m || typeof m !== "object" || m.seq !== mine.seq) return violation(box, "a message arrived for another run");
    if (m.type === "output") {
      if (!STREAMS.has(m.stream) || typeof m.text !== "string" || m.text.length === 0 || m.text.length > LIMITS.chunkChars) return violation(box, "a malformed output message arrived");
      // The frame counts output itself; nothing the worker says is trusted.
      const bytes = encoder.encode(m.text);
      const room = LIMITS.outputBytes - mine.outputBytes;
      if (bytes.length > room) {
        const fits = new TextDecoder().decode(bytes.subarray(0, Math.max(0, room))).replace(/�$/, "");
        mine.outputBytes = LIMITS.outputBytes;
        if (fits) relay(mine, m.stream, fits);
        return finish({ status: "output-limit", failure: { category: "limit", message: "output limit reached" } });
      }
      mine.outputBytes += bytes.length;
      return relay(mine, m.stream, m.text);
    }
    if (m.type === "exiting") {
      if (!Number.isInteger(m.code)) return violation(box, "a malformed exit message arrived");
      mine.exiting = m.code;
      return;
    }
    if (m.type !== "finished") return violation(box, "an unknown message arrived");
    if (typeof m.error === "string") {
      // The runtime itself ended ("Program terminated with exit(n)"). If the
      // runtime raised its ProcessExit event first (the worker reports it as
      // "exiting"), the program called Environment.Exit; a fatal error (stack
      // overflow, the runtime running out of memory, Environment.FailFast)
      // ends it without that event. Measured in Chromium and Firefox.
      const exit = /terminated with exit\((-?\d+)\)/.exec(m.error);
      const requested = mine.exiting !== null;
      return finish({
        status: requested ? "exited" : "ended",
        exitCode: requested && exit ? Number(exit[1]) : null,
        failure: {
          category: "ended",
          message: m.error.slice(0, 300),
          exitCode: exit ? Number(exit[1]) : null,
          log: requested ? [] : runtimeLog(m.log),
        },
      });
    }
    let r;
    try {
      if (!isText(m.json, LIMITS.resultChars)) throw new Error("too large");
      r = JSON.parse(m.json);
    } catch {
      return violation(box, "the program's result was malformed");
    }
    // endOfInput: a read found end of input (reported by the worker, so a
    // diagnostic for the explanation only).
    const endOfInput = r.endOfInput === true;
    if (r.status === "returned" && Number.isInteger(r.exitCode)) return finish({ status: r.exitCode === 0 ? "succeeded" : "exit-code", exitCode: r.exitCode, endOfInput });
    if (r.status === "exception" && r.exception && typeof r.exception === "object") {
      const e = r.exception;
      return finish({
        status: "exception",
        failure: {
          category: "runtime",
          name: isText(e.type, 200) ? e.type : "Exception",
          message: typeof e.message === "string" ? e.message.slice(0, 500) : "",
          frames: Array.isArray(e.frames) ? e.frames.filter((f) => typeof f === "string").slice(0, 20).map((f) => f.slice(0, 300)) : [],
        },
        endOfInput,
      });
    }
    return violation(box, "the program's result was malformed");
  }

  // Output goes to the application in batches (every 25 ms, or at 16 KB),
  // so a program printing many small pieces can't flood the page.
  function relay(run, stream, text) {
    const q = run.queue || (run.queue = []);
    const last = q[q.length - 1];
    if (last && last.stream === stream) last.text += text;
    else q.push({ stream, text });
    run.queued = (run.queued || 0) + text.length;
    if (run.queued >= 16384) sendQueued(run);
    else if (!run.relayTimer) run.relayTimer = setTimeout(() => sendQueued(run), 25);
  }

  function sendQueued(run) {
    clearTimeout(run.relayTimer);
    run.relayTimer = 0;
    for (const { stream, text } of run.queue || []) {
      for (let i = 0; i < text.length;) {
        let end = Math.min(text.length, i + LIMITS.chunkChars);
        // Don't split a character made of two UTF-16 units.
        if (end < text.length && /[\uD800-\uDBFF]/.test(text[end - 1])) end -= 1;
        reply({ type: "output", runId: run.runId, stream, text: text.slice(i, end) });
        i = end;
      }
    }
    run.queue = [];
    run.queued = 0;
  }

  function cancel({ runId }) {
    if (!current || current.runId !== runId) return;
    finish({ status: "cancelled", failure: { category: "cancelled", message: "stopped by the learner" } });
  }

  function finish(result) {
    const done = current;
    if (!done) return;
    current = null;
    clearTimeout(done.timer);
    sendQueued(done);
    // A compilation that didn't finish normally (timeout, Stop, failure,
    // violation) replaces the compiler; a finished one keeps it, including
    // after compile errors or a compiled program too large to run.
    // Stopped while the compiler was still starting: it was given nothing,
    // so it is kept.
    const compilerFinished = result.status === "compile-error" || result.status === "too-large";
    if (done.phase === "compile" && !compilerFinished && compiler && (compiler.handler || result.status !== "cancelled")) {
      stop(compiler);
      startCompiler();
    }
    // A program worker that was given the program is always replaced; one
    // still being prepared when the run was stopped is kept.
    if (done.phase === "run" && program && (done.sentToProgram || result.status !== "cancelled")) {
      stop(program);
      startProgram();
    }
    if (done.runStartedAt) done.timings.runMs = Math.round(performance.now() - done.runStartedAt);
    done.timings.totalMs = Math.round(performance.now() - done.startedAt);
    reply({ type: "result", runId: done.runId, phase: done.phase, timings: done.timings, warnings: done.warnings, counts: done.counts || null, ...result });
  }
}
