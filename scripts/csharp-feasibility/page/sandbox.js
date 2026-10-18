// Stage 8A probe: code that runs inside the sandbox frame and its workers.
// Not production code. Each function is stringified into the frame, so none
// may use this module's scope.
//
// Two separately bounded phases, each in its own worker, both running the
// .NET 10 browser runtime (Mono, WebAssembly) with the probe assembly:
//   - the COMPILER worker runs Roslyn on the learner's source text and returns
//     the compiled assembly's bytes. It never runs learner code. It has its
//     own deadline and memory maximum and is reused across compilations
//     unless it fails, times out or is stopped.
//   - the PROGRAM worker is new for every run: a fresh runtime loads the
//     compiled assembly and calls its entry point. Its own deadline, memory
//     maximum and output cap. Terminated after every run.
// Learner C# can reach the worker's JavaScript (JSFunctionBinding is public
// API and reflection ignores the reference list), so the program worker is
// treated as compromised: the frame validates every message and the frame's
// policy (no network, opaque origin) is the boundary.

export function frameMain(config, readWasmMemoryLimits, setWasmMemoryMaximum) {
  "use strict";
  let port = null;
  let files = null; // { js: { name: text }, assets: { name: ArrayBuffer }, refs: { name: ArrayBuffer }, natives: { compiler, program } }
  let compiler = null;
  let program = null;
  let job = null;
  const counters = { compilersCreated: 0, programsCreated: 0, workersAlive: 0, maxWorkersAlive: 0, violations: 0 };
  const reply = (m, transfer = []) => port && port.postMessage(m, transfer);
  const text = (e) => String(e && e.message ? e.message : e).slice(0, 800);

  window.addEventListener("message", (event) => {
    if (port || event.source !== window.parent) return;
    const d = event.data;
    if (!d || d.type !== "init" || d.token !== config.token || !event.ports || event.ports.length !== 1) return;
    port = event.ports[0];
    port.onmessage = onCommand;
    reply({ type: "frame-ready", probes: probeFrame() });
  });

  // What the frame itself can reach (it is the boundary, so it must reach nothing).
  function probeFrame() {
    const out = {};
    try { out.parentDocument = Boolean(window.parent.document); } catch (e) { out.parentDocument = e.name; }
    try { out.localStorage = typeof localStorage.length; } catch (e) { out.localStorage = e.name; }
    try { indexedDB.open("x"); out.indexedDB = "opened"; } catch (e) { out.indexedDB = e.name; }
    out.origin = self.origin;
    return out;
  }

  function onCommand(event) {
    const d = event.data;
    if (!d || typeof d !== "object") return;
    if (d.type === "load") return load(d);
    if (d.type === "build-and-run") return buildAndRun(d);
    if (d.type === "cancel") return cancel(d.id);
    if (d.type === "stats") return reply({ type: "stats", ...counters });
  }

  async function load({ js, assets, refs, nativeName }) {
    try {
      const started = performance.now();
      const native = assets[nativeName];
      const before = readWasmMemoryLimits(native);
      const capped = (pages) => setWasmMemoryMaximum(native, pages).bytes;
      const t = performance.now();
      // The runtime's own loader must instantiate the binary (an
      // instantiateWasm hook leaves the assembly exports unbound), so the
      // frame passes the capped bytes, after compiling them once here to
      // check they are a valid module that defines (doesn't import) its memory.
      const natives = { compiler: capped(config.compilerMaxPages), program: capped(config.programMaxPages) };
      for (const [k, pages] of [["compiler", config.compilerMaxPages], ["program", config.programMaxPages]]) {
        const m = await WebAssembly.compile(natives[k]);
        if (WebAssembly.Module.imports(m).some((e) => e.kind === "memory")) throw new Error(`${k} runtime imports its memory`);
        if (readWasmMemoryLimits(natives[k]).max !== pages) throw new Error(`${k} memory maximum check failed`);
      }
      delete assets[nativeName];
      files = { js, assets, refs, natives, nativeName };
      const compileWasmMs = Math.round(performance.now() - t);
      const s = performance.now();
      await startCompiler();
      reply({ type: "loaded", versions: compiler && compiler.versions, originalMaxPages: before.max, compileWasmMs, compilerStartMs: Math.round(performance.now() - s), totalMs: Math.round(performance.now() - started) });
    } catch (error) {
      reply({ type: "load-failed", message: text(error) });
    }
  }

  function track(delta) {
    counters.workersAlive += delta;
    counters.maxWorkersAlive = Math.max(counters.maxWorkersAlive, counters.workersAlive);
  }

  // Starts a worker running the runtime. role: "compiler" | "program".
  function startWorker(role) {
    const url = URL.createObjectURL(new Blob([`;(${config.workerMain})();`], { type: "text/javascript" }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    track(1);
    counters[role === "compiler" ? "compilersCreated" : "programsCreated"] += 1;
    const channel = new MessageChannel();
    const box = { role, worker, port: channel.port1, startedAt: performance.now(), listeners: new Set() };
    worker.onmessage = (e) => violation(role, `message outside the private channel: ${JSON.stringify(e.data).slice(0, 200)}`);
    worker.onerror = (e) => {
      e.preventDefault();
      crashed(box, `worker error: ${e.message}`);
    };
    box.port.onmessage = (e) => {
      for (const l of [...box.listeners]) l(e.data);
    };
    box.ready = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`${role} runtime took too long to start`)), config.startTimeoutMs);
      const l = (d) => {
        if (!d || typeof d !== "object") return;
        if (d.type === "ready") {
          clearTimeout(timer);
          box.listeners.delete(l);
          box.readyMs = Math.round(performance.now() - box.startedAt);
          box.versions = d.versions;
          resolve(box);
        } else if (d.type === "start-failed") {
          clearTimeout(timer);
          box.listeners.delete(l);
          reject(new Error(String(d.message).slice(0, 800)));
        }
      };
      box.listeners.add(l);
    });
    box.ready.catch(() => {});
    const assets = Object.fromEntries(Object.entries(files.assets).map(([k, v]) => [k, v.slice(0)]));
    assets[files.nativeName] = files.natives[role].slice().buffer;
    const refs = role === "compiler" ? Object.fromEntries(Object.entries(files.refs).map(([k, v]) => [k, v.slice(0)])) : {};
    worker.postMessage({ type: "init", role, port: channel.port2, js: files.js, assets, refs, nativeName: files.nativeName },
      [channel.port2, ...Object.values(assets), ...Object.values(refs)]);
    return box;
  }

  function stop(box) {
    if (!box || box.stopped) return;
    box.stopped = true;
    box.worker.terminate();
    box.port.close();
    track(-1);
    if (compiler === box) compiler = null;
    if (program === box) program = null;
  }

  function startCompiler() {
    if (!compiler) compiler = startWorker("compiler");
    return compiler.ready;
  }

  function crashed(box, message) {
    if (job && ((job.phase === "compile" && box === compiler) || (job.phase === "run" && box === program))) {
      finish({ status: job.phase === "compile" ? "compiler-crashed" : "runtime-crashed", message });
    }
    stop(box);
  }

  function violation(who, detail) {
    counters.violations += 1;
    if (job) finish({ status: "sandbox-violation", message: `${who}: ${detail}` });
  }

  function request(box, message, transfer = []) {
    return new Promise((resolve) => {
      const l = (d) => {
        // Messages already queued when a worker was stopped are dropped.
        if (box.stopped) return;
        if (!d || typeof d !== "object") return violation(box.role, "malformed message");
        if (d.type === "output") return onOutput(box, d);
        if (d.type === "phase") return onPhase(box, d);
        if (d.type === "done" && d.seq === message.seq) {
          box.listeners.delete(l);
          resolve(d);
        } else if (d.type !== "done") violation(box.role, `unexpected message type ${String(d.type).slice(0, 40)}`);
      };
      box.listeners.add(l);
      box.port.postMessage(message, transfer);
    });
  }

  function onOutput(box, d) {
    if (!job || box !== program || job.phase !== "run") return violation(box.role, "output outside a run");
    if ((d.stream !== "stdout" && d.stream !== "stderr") || typeof d.text !== "string") return violation(box.role, "malformed output");
    const room = config.outputLimit - job.outChars;
    job.outChars += d.text.length;
    reply({ type: "output", id: job.id, stream: d.stream, text: d.text.slice(0, Math.max(0, room)) });
    if (job.outChars > config.outputLimit) finish({ status: "output-limit" });
  }

  // The program worker reports when the learner's entry point starts, so the
  // run deadline covers the learner's code, not the runtime's start.
  function onPhase(box, d) {
    if (!job || box !== program || d.phase !== "running" || job.runTimer) return;
    job.timings.runtimeStartMs = Math.round(performance.now() - job.programStartedAt);
    job.runStartedAt = performance.now();
    reply({ type: "state", id: job.id, state: "running" });
    job.runTimer = setTimeout(() => finish({ status: "timeout", phase: "run" }), job.limits.runMs);
  }

  function finish(result) {
    if (!job) return;
    const j = job;
    job = null;
    clearTimeout(j.compileTimer);
    clearTimeout(j.runTimer);
    if (j.phase === "compile" && result.status !== "compile-error" && result.status !== "compiled") {
      // A compiler that timed out, crashed, was stopped or misbehaved is replaced.
      stop(compiler);
      if (config.restartCompiler) startCompiler();
    }
    if (j.phase === "run") {
      if (j.runStartedAt) j.timings.runMs = Math.round(performance.now() - j.runStartedAt);
      stop(program);
    }
    j.timings.totalMs = Math.round(performance.now() - j.startedAt);
    reply({ type: "result", id: j.id, phase: result.phase || j.phase, timings: j.timings, ...result });
  }

  async function buildAndRun({ id, source, stdin, limits }) {
    if (job || !files) return reply({ type: "result", id, phase: "host", status: "busy" });
    if (typeof source !== "string" || source.length > config.sourceLimit) return reply({ type: "result", id, phase: "host", status: "source-too-large" });
    if (stdin != null && (typeof stdin !== "string" || stdin.length > config.stdinLimit)) return reply({ type: "result", id, phase: "host", status: "input-too-large" });
    job = { id, phase: "compile", limits, outChars: 0, startedAt: performance.now(), timings: {} };
    const mine = job;
    reply({ type: "state", id, state: "compiling" });
    try {
      const box = compiler || startWorker("compiler");
      compiler = box;
      const ws = performance.now();
      await box.ready;
      if (job !== mine) return;
      mine.timings.compilerWaitMs = Math.round(performance.now() - ws);
      mine.compileTimer = setTimeout(() => finish({ status: "timeout", phase: "compile" }), limits.compileMs);
      const cs = performance.now();
      const res = await request(box, { type: "compile", seq: id, source, langVersion: limits.langVersion || "Latest" });
      if (job !== mine) return;
      clearTimeout(mine.compileTimer);
      mine.timings.compileMs = Math.round(performance.now() - cs);
      if (res.error) return finish({ status: "compiler-crashed", message: res.error });
      const compile = JSON.parse(res.json);
      if (!compile.ok) return finish({ status: "compile-error", diagnostics: compile.diagnostics });
      mine.warnings = compile.diagnostics;
      if (limits.compileOnly) return finish({ status: "compiled", diagnostics: compile.diagnostics });
      // Run phase: a fresh runtime for every run.
      mine.phase = "run";
      reply({ type: "state", id, state: "starting-runtime" });
      mine.programStartedAt = performance.now();
      const p = startWorker("program");
      program = p;
      await p.ready;
      if (job !== mine) return;
      const image = res.image;
      const out = await request(p, { type: "run", seq: id, image, stdin: stdin == null ? null : stdin }, [image]);
      if (job !== mine) return;
      // The runtime ends on Environment.Exit and on fatal errors (stack
      // overflow, some out-of-memory cases) with "Program terminated with exit(n)".
      if (out.error) {
        const exit = /terminated with exit\((\d+)\)/.exec(out.error);
        return finish({ status: exit ? "runtime-exit" : "runtime-crashed", exitCode: exit ? Number(exit[1]) : undefined, message: out.error, warnings: mine.warnings });
      }
      const r = JSON.parse(out.json);
      finish({ status: r.status === "ok" ? "succeeded" : r.status, exitCode: r.exitCode, detail: r.detail, warnings: mine.warnings, programMs: r.ms });
    } catch (error) {
      if (job === mine) finish({ status: "load-failed", message: text(error) });
    }
  }

  function cancel(id) {
    if (job && job.id === id) finish({ status: "stopped" });
  }
}

// Runs in each worker. Boots the .NET runtime from bytes the frame passed in,
// with every resource answered from memory: nothing is fetched.
export function workerMain() {
  "use strict";
  self.onmessage = async (event) => {
    const d = event.data;
    if (!d || d.type !== "init") return;
    self.onmessage = null;
    const port = d.port;
    const post = (m, t = []) => port.postMessage(m, t);
    try {
      const urls = {};
      // The loader resolves file names against its own URL, which for a blob:
      // module in an opaque origin ("blob:null/…") can't be a base URL. Give
      // it a placeholder base; every resource is answered below anyway.
      for (const [name, source] of Object.entries(d.js)) {
        const text = source.replace(/import\.meta\.url/g, JSON.stringify(`https://runtime.invalid/_framework/${name}`));
        urls[name] = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
      }
      // Output goes to the frame through the private port, in chunks.
      self.iscOut = (stream, text) => post({ type: "output", stream, text });
      const { dotnet } = await import(urls["dotnet.js"]);
      const runtime = await dotnet
        .withResourceLoader((type, name) => {
          if (type === "dotnetjs") return urls[name];
          const bytes = d.assets[name];
          if (!bytes) return Promise.reject(new Error(`resource not supplied: ${name}`));
          return Promise.resolve(new Response(bytes, { headers: { "content-type": name === d.nativeName ? "application/wasm" : "application/octet-stream" } }));
        })
        .withConfig({ disableIntegrityCheck: true })
        .create();
      const exports = await runtime.getAssemblyExports(runtime.getConfig().mainAssemblyName);
      const P = exports.Probe;
      if (!P) throw new Error("probe exports missing");
      if (d.role === "compiler") for (const [name, bytes] of Object.entries(d.refs)) P.AddReference(name, new Uint8Array(bytes));
      // Remove what learner code could use to reach the frame or the network
      // directly. (The frame's policy blocks the network anyway.)
      for (const k of ["importScripts"]) try { self[k] = undefined; } catch {}
      port.onmessage = async (e) => {
        const m = e.data;
        try {
          if (m.type === "compile") {
            const json = P.Compile(m.source, m.langVersion);
            const ok = JSON.parse(json).ok;
            const image = ok ? P.GetImage().slice().buffer : null;
            post({ type: "done", seq: m.seq, json, image }, image ? [image] : []);
          } else if (m.type === "run") {
            P.SetImage(new Uint8Array(m.image));
            post({ type: "phase", phase: "running" });
            const json = await P.Run(m.stdin);
            post({ type: "done", seq: m.seq, json });
          }
        } catch (error) {
          post({ type: "done", seq: m.seq, error: String(error && error.message ? error.message : error).slice(0, 800) });
        }
      };
      post({ type: "ready", versions: d.role === "compiler" ? P.Versions() : null });
    } catch (error) {
      post({ type: "start-failed", message: String(error && error.stack ? error.stack : error) });
    }
  };
}
