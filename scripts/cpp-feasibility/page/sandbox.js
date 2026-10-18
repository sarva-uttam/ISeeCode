// Stage 7E probe: code that runs inside the sandbox frame and its workers.
// Not production code. Each function is stringified into the frame, so none
// may use this module's scope.
//
// Two separately bounded phases, each in its own worker:
//   - the COMPILER worker runs YoWASP Clang/LLD (LLVM compiled to WebAssembly)
//     on the learner's source. It holds no learner code, only learner text,
//     but compiling is itself unbounded work, so it has its own deadline, its
//     own memory maximum (rewritten into the compiler binary) and its own
//     diagnostics cap. It is reused across compilations unless the frame is
//     told to replace it each time.
//   - the PROGRAM worker instantiates the compiled program with a minimal
//     WASI preview 1 implementation written here (standard streams only; no
//     files, no environment, no network) and is created fresh for every run.

export function frameMain(config, readWasmMemoryLimits) {
  "use strict";
  const ALLOWED_IMPORTS = new Set(config.allowedImports);
  let port = null;
  let files = null; // { loader, modules: { name: WebAssembly.Module }, tar }
  let compiler = null; // { worker, port, ready, url }
  let program = null; // { worker, port }
  let job = null;
  const counters = { compilersCreated: 0, compilersAlive: 0, programsCreated: 0, programsAlive: 0, maxWorkersAlive: 0, urlsOutstanding: 0, violations: 0 };
  const alive = () => {
    counters.maxWorkersAlive = Math.max(counters.maxWorkersAlive, counters.compilersAlive + counters.programsAlive);
  };
  const reply = (m, transfer = []) => port && port.postMessage(m, transfer);
  const text = (e) => String(e && e.message ? e.message : e).slice(0, 500);

  window.addEventListener("message", (event) => {
    if (port || event.source !== window.parent) return;
    const d = event.data;
    if (!d || d.type !== "init" || d.token !== config.token || !event.ports || event.ports.length !== 1) return;
    port = event.ports[0];
    port.onmessage = onCommand;
    reply({ type: "frame-ready" });
  });

  function onCommand(event) {
    const d = event.data;
    if (!d || typeof d !== "object") return;
    if (d.type === "load") return load(d);
    if (d.type === "build-and-run") return buildAndRun(d);
    if (d.type === "cancel") return cancel(d.id);
    if (d.type === "stats") return reply({ type: "stats", ...counters, compilerReady: Boolean(compiler && compiler.ready.settled) });
  }

  async function load({ loader, wasm, tar }) {
    try {
      const started = performance.now();
      // The compiler's own memory maximum was rewritten by the harness; check
      // it on the exact bytes compiled here and refuse anything else.
      const lim = readWasmMemoryLimits(wasm["llvm.core.wasm"]);
      if (!lim.exported || lim.max !== config.compilerMaxPages) throw new Error(`compiler memory maximum is ${lim.max} pages, expected ${config.compilerMaxPages}`);
      const modules = {};
      const compileMs = {};
      for (const [name, bytes] of Object.entries(wasm)) {
        const t = performance.now();
        modules[name] = await WebAssembly.compile(bytes);
        compileMs[name] = Math.round(performance.now() - t);
      }
      // Only the main core defines a memory; the others import it.
      for (const [name, m] of Object.entries(modules)) {
        const memoryImports = WebAssembly.Module.imports(m).filter((e) => e.kind === "memory");
        if (name !== "llvm.core.wasm" && memoryImports.some((e) => e.module !== "env")) throw new Error(`${name} imports an unexpected memory`);
      }
      if (WebAssembly.Module.imports(modules["llvm.core.wasm"]).some((e) => e.kind === "memory")) throw new Error("the compiler imports its memory");
      files = { loader, modules, tar };
      const t = performance.now();
      await startCompiler();
      reply({ type: "loaded", compileMs, compilerStartMs: Math.round(performance.now() - t), totalMs: Math.round(performance.now() - started) });
    } catch (error) {
      reply({ type: "load-failed", message: text(error) });
    }
  }

  function startCompiler() {
    if (compiler) return compiler.ready;
    const url = URL.createObjectURL(new Blob([config.compilerPrologue, "\n", files.loader, "\n", config.compilerMain], { type: "text/javascript" }));
    counters.urlsOutstanding += 1;
    const worker = new Worker(url);
    counters.compilersCreated += 1;
    counters.compilersAlive += 1;
    alive();
    const channel = new MessageChannel();
    const box = { worker, port: channel.port1, url };
    worker.onmessage = () => violation("compiler", "message outside the private channel");
    worker.onerror = (e) => {
      e.preventDefault();
      if (job && job.phase === "compile" && compiler === box) finishCompile({ status: "compiler-crashed", message: "the compiler worker stopped" }, true);
    };
    box.ready = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("the compiler took too long to start")), config.startTimeoutMs);
      box.port.onmessage = (e) => {
        if (e.data && e.data.type === "ready") {
          clearTimeout(timer);
          box.ready.settled = true;
          URL.revokeObjectURL(url);
          counters.urlsOutstanding -= 1;
          box.port.onmessage = (ev) => fromCompiler(box, ev.data);
          resolve();
        }
      };
    });
    box.ready.catch(() => {});
    compiler = box;
    worker.postMessage({ type: "init", port: channel.port2, modules: files.modules, tar: files.tar.slice(0) }, [channel.port2]);
    return box.ready;
  }

  function stopCompiler() {
    if (!compiler) return;
    compiler.worker.terminate();
    compiler.port.close();
    if (!compiler.ready.settled) {
      URL.revokeObjectURL(compiler.url);
      counters.urlsOutstanding -= 1;
    }
    counters.compilersAlive -= 1;
    compiler = null;
  }

  function stopProgram() {
    if (!program) return;
    program.worker.terminate();
    program.port.close();
    counters.programsAlive -= 1;
    program = null;
  }

  function violation(who, detail) {
    counters.violations += 1;
    if (job) finishJob({ phase: job.phase, status: "sandbox-violation", message: `${who}: ${detail}` });
  }

  // One job at a time: compile, then (if that produced a program) run.
  async function buildAndRun({ id, source, stdin, limits }) {
    if (job || !files) return reply({ type: "result", id, phase: "host", status: "busy" });
    job = { id, phase: "compile", limits, stdin, outBytes: 0, startedAt: performance.now(), timings: {} };
    reply({ type: "state", id, state: "compiling" });
    try {
      const waitStart = performance.now();
      await startCompiler();
      job.timings.compilerWaitMs = Math.round(performance.now() - waitStart);
    } catch (error) {
      return finishJob({ phase: "compile", status: "compiler-unavailable", message: text(error) });
    }
    if (!job || job.id !== id) return;
    job.compileStarted = performance.now();
    job.timer = setTimeout(() => finishCompile({ status: "compile-timeout", message: `compilation took longer than ${limits.compileDeadlineMs} ms` }, true), limits.compileDeadlineMs);
    compiler.port.postMessage({ type: "compile", id, source, support: config.support, args: config.compileArgs, diagnosticsBytes: limits.diagnosticsBytes });
  }

  function fromCompiler(box, m) {
    if (box !== compiler) return;
    if (!m || !job || job.phase !== "compile" || m.id !== job.id || m.type !== "compiled") return violation("compiler", "unexpected message");
    const diagnostics = typeof m.diagnostics === "string" ? m.diagnostics.slice(0, job.limits.diagnosticsBytes) : "";
    // A compiler that crashed (not a normal exit) is never used again.
    const crashed = m.exitCode === -1;
    const status = crashed ? "compiler-crashed" : m.exitCode === 0 && m.wasm instanceof Uint8Array ? "compiled" : "compile-error";
    finishCompile({ status, exitCode: m.exitCode, diagnostics, wasm: m.wasm, compilerMs: m.compilerMs, message: crashed ? m.crash : undefined }, crashed || config.compilerLifecycle !== "reuse");
  }

  async function finishCompile(result, replaceCompiler) {
    if (!job || job.phase !== "compile") return;
    clearTimeout(job.timer);
    job.timings.compileMs = Math.round(performance.now() - job.compileStarted);
    if (replaceCompiler) {
      stopCompiler();
      // Prepared again from the modules the frame holds: at once, or (one
      // worker at a time) when the next compilation starts.
      if (config.compilerLifecycle !== "sequential") startCompiler().catch(() => {});
    }
    if (result.status !== "compiled") return finishJob({ phase: "compile", ...result, wasm: undefined });
    job.diagnostics = result.diagnostics;
    // The compiled program is checked like any untrusted binary.
    let module;
    try {
      const lim = readWasmMemoryLimits(result.wasm);
      if (lim.max > config.programMaxPages) throw new Error(`program memory maximum ${lim.max} pages exceeds ${config.programMaxPages}`);
      module = await WebAssembly.compile(result.wasm);
      const bad = WebAssembly.Module.imports(module).filter((e) => !(e.module === "wasi_snapshot_preview1" && ALLOWED_IMPORTS.has(e.name)) && !(e.module === "iseecode" && e.name === "out_of_memory"));
      if (bad.length) throw new Error(`program imports ${bad.map((e) => `${e.module}.${e.name}`).join(", ")}`);
      const exports = WebAssembly.Module.exports(module).map((e) => e.name);
      if (!exports.includes("main") && !exports.includes("__main_argc_argv")) {
        return finishJob({ phase: "link", status: "compile-error", message: "the program has no main function", diagnostics: result.diagnostics });
      }
      job.programBytes = result.wasm.length;
      job.programMemory = { min: lim.min, max: lim.max };
    } catch (error) {
      return finishJob({ phase: "check", status: "program-refused", message: text(error) });
    }
    runProgram(module);
  }

  function runProgram(module) {
    job.phase = "run";
    reply({ type: "state", id: job.id, state: "running" });
    const url = URL.createObjectURL(new Blob([config.programMain], { type: "text/javascript" }));
    const worker = new Worker(url);
    URL.revokeObjectURL(url);
    counters.programsCreated += 1;
    counters.programsAlive += 1;
    alive();
    const channel = new MessageChannel();
    program = { worker, port: channel.port1 };
    const decoders = { stdout: new TextDecoder(), stderr: new TextDecoder() };
    const own = program;
    worker.onmessage = () => violation("program", "message outside the private channel");
    worker.onerror = (e) => {
      e.preventDefault();
      if (program === own) finishJob({ phase: "run", status: "internal-error", message: "the program worker stopped unexpectedly" });
    };
    own.port.onmessage = (e) => {
      if (program !== own || !job) return;
      const m = e.data;
      if (m && m.type === "output" && (m.stream === "stdout" || m.stream === "stderr") && m.bytes instanceof Uint8Array && m.bytes.length <= job.limits.outputBytes) {
        // The frame counts bytes itself; the worker's count isn't trusted.
        const room = job.limits.outputBytes - job.outBytes;
        const bytes = m.bytes.length > room ? m.bytes.subarray(0, room) : m.bytes;
        job.outBytes += bytes.length;
        job.messages = (job.messages || 0) + 1;
        const t = decoders[m.stream].decode(bytes, { stream: true });
        if (t) reply({ type: "output", id: job.id, stream: m.stream, text: t });
        if (m.bytes.length > room) finishJob({ phase: "run", status: "output-limit", message: "output limit reached" });
        return;
      }
      if (m && m.type === "started") {
        job.runStarted = performance.now();
        clearTimeout(job.timer);
        job.timer = setTimeout(() => finishJob({ phase: "run", status: "timeout", message: `the program ran for more than ${job.limits.runDeadlineMs} ms` }), job.limits.runDeadlineMs);
        return;
      }
      if (m && m.type === "exited" && Number.isInteger(m.exitCode)) return finishJob({ phase: "run", status: m.exitCode === 0 ? "succeeded" : "exit-code", exitCode: m.exitCode, memoryBytes: m.memoryBytes });
      if (m && m.type === "trapped") return finishJob({ phase: "run", status: m.kind === "stack" ? "stack" : m.kind === "memory" ? "memory" : "trap", message: String(m.message || "").slice(0, 300), frames: Array.isArray(m.frames) ? m.frames.map((f) => String(f).slice(0, 120)).slice(0, 3) : [], memoryBytes: m.memoryBytes });
      if (m && m.type === "output-limit") return finishJob({ phase: "run", status: "output-limit", message: "output limit reached" });
      violation("program", "malformed message");
    };
    // Covers instantiation as well as the run itself.
    job.timer = setTimeout(() => finishJob({ phase: "run", status: "timeout", message: "the program did not start in time" }), job.limits.runDeadlineMs + 3000);
    worker.postMessage({ type: "init", port: channel.port2, module, stdin: job.stdin || new Uint8Array(0), outputBytes: job.limits.outputBytes }, [channel.port2]);
  }

  function cancel(id) {
    if (!job || job.id !== id) return;
    if (job.phase === "compile") return finishCompile({ status: "cancelled", message: "stopped during compilation" }, true);
    finishJob({ phase: job.phase, status: "cancelled", message: "stopped while running" });
  }

  function finishJob(result) {
    if (!job) return;
    clearTimeout(job.timer);
    const done = job;
    job = null;
    if (done.runStarted) done.timings.runMs = Math.round(performance.now() - done.runStarted);
    // The program worker never outlives its run.
    stopProgram();
    reply({ type: "result", id: done.id, diagnostics: done.diagnostics, programBytes: done.programBytes, programMemory: done.programMemory, outputMessages: done.messages || 0, timings: done.timings, totalMs: Math.round(performance.now() - done.startedAt), ...result });
  }
}

// Runs in the compiler worker before the YoWASP bundle is evaluated. The
// bundle fetches its WebAssembly cores and resource tar relative to a base
// URL; here those requests are answered from memory (cores already compiled
// by the frame), and every other request is refused.
export function compilerPrologue() {
  "use strict";
  let provide;
  const provided = new Promise((resolve) => (provide = resolve));
  self.__provideClang = provide;
  self.importScripts = () => {
    throw new TypeError("blocked by the sandbox");
  };
  const nameOf = (url) => String(url && url.url ? url.url : url).replace(/^https:\/\/clang\.invalid\/gen\//, "");
  self.fetch = async (url) => {
    const files = await provided;
    const name = nameOf(url);
    if (name === "llvm-resources.tar") return new Response(files.tar.slice(0));
    if (files.modules[name]) return new Response(new Uint8Array(0), { headers: { "x-module": name, "content-type": "application/wasm" } });
    throw new TypeError(`blocked by the sandbox: ${String(url).slice(0, 100)}`);
  };
  WebAssembly.compileStreaming = async (response) => {
    const files = await provided;
    const r = await response;
    const name = r.headers.get("x-module");
    if (name && files.modules[name]) return files.modules[name];
    throw new TypeError("blocked by the sandbox");
  };
}

export function compilerMain() {
  "use strict";
  const { runClang, Exit } = self.ISeeCodeClang;
  delete self.ISeeCodeClang;
  self.onmessage = (event) => {
    const init = event.data;
    if (!init || init.type !== "init") return;
    self.onmessage = null;
    const port = init.port;
    self.__provideClang({ modules: init.modules, tar: init.tar });
    delete self.__provideClang;
    delete self.Worker;
    port.onmessage = async (e) => {
      const m = e.data;
      if (!m || m.type !== "compile") return;
      let diagnostics = "";
      const decoder = new TextDecoder();
      const collect = (bytes) => {
        if (bytes && diagnostics.length < m.diagnosticsBytes) diagnostics += decoder.decode(bytes, { stream: true });
      };
      const started = performance.now();
      let exitCode = 0;
      let crash = null;
      let tree = null;
      try {
        tree = await runClang([...m.args, "main.cpp", "iseecode-support.cpp", "-o", "main.wasm"], { "main.cpp": m.source, "iseecode-support.cpp": m.support }, { stdout: collect, stderr: collect, decodeASCII: false });
      } catch (error) {
        if (error instanceof Exit) {
          exitCode = error.code;
          tree = error.files;
        } else {
          exitCode = -1;
          crash = `${error && error.name}: ${String(error && error.message ? error.message : error).slice(0, 300)}`;
        }
      }
      const wasm = tree && tree["main.wasm"] instanceof Uint8Array ? tree["main.wasm"].slice() : null;
      port.postMessage({ type: "compiled", id: m.id, exitCode, crash, diagnostics: diagnostics.slice(0, m.diagnosticsBytes), wasm, compilerMs: Math.round(performance.now() - started), outputNames: tree ? Object.keys(tree) : [] }, wasm ? [wasm.buffer] : []);
    };
    port.postMessage({ type: "ready" });
  };
}

// The program worker: a minimal WASI preview 1 for one run. Standard output
// and error go to the frame as bytes; standard input is a fixed buffer given
// before the run; there are no preopened directories (so no files), no
// environment variables and no sockets. Any other WASI function answers
// ENOSYS. The program can call nothing else: its only imports are these.
export function programMain() {
  "use strict";
  self.onmessage = async (event) => {
    const init = event.data;
    if (!init || init.type !== "init") return;
    self.onmessage = null;
    const port = init.port;
    const post = (m, t) => port.postMessage(m, t || []);
    const ESUCCESS = 0, EBADF = 8, EINVAL = 28, ENOSYS = 52, ESPIPE = 70;
    let memory = null;
    let written = 0;
    let stdinPos = 0;
    const stdin = init.stdin;
    class Exit {
      constructor(code) {
        this.code = code;
      }
    }
    class OutputLimit {}
    class OutOfMemory {
      constructor(bytes) {
        this.bytes = bytes;
      }
    }
    const view = () => new DataView(memory.buffer);
    const u8 = () => new Uint8Array(memory.buffer);
    const impl = {
      fd_write(fd, iovs, iovsLen, nwrittenPtr) {
        if (fd !== 1 && fd !== 2) return EBADF;
        const dv = view();
        let total = 0;
        const parts = [];
        for (let i = 0; i < iovsLen; i++) {
          const ptr = dv.getUint32(iovs + i * 8, true);
          const len = dv.getUint32(iovs + i * 8 + 4, true);
          if (len) parts.push(u8().slice(ptr, ptr + len));
          total += len;
        }
        const room = init.outputBytes - written;
        let bytes = new Uint8Array(Math.min(total, Math.max(room, 0)));
        let off = 0;
        for (const p of parts) {
          if (off >= bytes.length) break;
          const take = p.subarray(0, bytes.length - off);
          bytes.set(take, off);
          off += take.length;
        }
        written += bytes.length;
        if (bytes.length) post({ type: "output", stream: fd === 1 ? "stdout" : "stderr", bytes }, [bytes.buffer]);
        if (total > room) throw new OutputLimit();
        view().setUint32(nwrittenPtr, total, true);
        return ESUCCESS;
      },
      fd_read(fd, iovs, iovsLen, nreadPtr) {
        if (fd !== 0) return EBADF;
        const dv = view();
        let n = 0;
        for (let i = 0; i < iovsLen && stdinPos < stdin.length; i++) {
          const ptr = dv.getUint32(iovs + i * 8, true);
          const len = dv.getUint32(iovs + i * 8 + 4, true);
          const chunk = stdin.subarray(stdinPos, stdinPos + len);
          u8().set(chunk, ptr);
          stdinPos += chunk.length;
          n += chunk.length;
        }
        view().setUint32(nreadPtr, n, true);
        return ESUCCESS;
      },
      fd_fdstat_get(fd, ptr) {
        if (fd > 2) return EBADF;
        const dv = view();
        dv.setUint8(ptr, 2); // character device
        dv.setUint16(ptr + 2, 0, true);
        dv.setBigUint64(ptr + 8, 0xffffffffffffffffn, true);
        dv.setBigUint64(ptr + 16, 0xffffffffffffffffn, true);
        return ESUCCESS;
      },
      fd_prestat_get: () => EBADF, // no preopened directories: no file system
      fd_prestat_dir_name: () => EBADF,
      fd_seek: (fd) => (fd <= 2 ? ESPIPE : EBADF),
      fd_close: (fd) => (fd <= 2 ? ESUCCESS : EBADF),
      environ_sizes_get(countPtr, sizePtr) {
        view().setUint32(countPtr, 0, true);
        view().setUint32(sizePtr, 0, true);
        return ESUCCESS;
      },
      environ_get: () => ESUCCESS,
      args_sizes_get(countPtr, sizePtr) {
        view().setUint32(countPtr, 1, true);
        view().setUint32(sizePtr, 5, true);
        return ESUCCESS;
      },
      args_get(argvPtr, bufPtr) {
        view().setUint32(argvPtr, bufPtr, true);
        u8().set([109, 97, 105, 110, 0], bufPtr); // "main"
        return ESUCCESS;
      },
      clock_time_get(id, precision, timePtr) {
        if (id > 1) return EINVAL;
        const ns = BigInt(Math.round((id === 0 ? Date.now() : performance.now()) * 1e6));
        view().setBigUint64(timePtr, ns, true);
        return ESUCCESS;
      },
      clock_res_get(id, resPtr) {
        view().setBigUint64(resPtr, 1000000n, true);
        return ESUCCESS;
      },
      random_get(ptr, len) {
        for (let off = 0; off < len; off += 65536) crypto.getRandomValues(u8().subarray(ptr + off, ptr + Math.min(len, off + 65536)));
        return ESUCCESS;
      },
      sched_yield: () => ESUCCESS,
      proc_exit(code) {
        throw new Exit(code);
      },
    };
    const wasi = {};
    for (const entry of WebAssembly.Module.imports(init.module)) {
      if (entry.module === "wasi_snapshot_preview1" && entry.kind === "function") wasi[entry.name] = impl[entry.name] || (() => ENOSYS);
    }
    const memoryBytes = () => (memory ? memory.buffer.byteLength : null);
    const host = { out_of_memory: (n) => {
      throw new OutOfMemory(n >>> 0);
    } };
    try {
      const instance = await WebAssembly.instantiate(init.module, { wasi_snapshot_preview1: wasi, iseecode: host });
      memory = instance.exports.memory;
      post({ type: "started" });
      instance.exports._start();
      post({ type: "exited", exitCode: 0, memoryBytes: memoryBytes() });
    } catch (error) {
      if (error instanceof Exit) post({ type: "exited", exitCode: error.code, memoryBytes: memoryBytes() });
      else if (error instanceof OutputLimit) post({ type: "output-limit" });
      else if (error instanceof OutOfMemory) post({ type: "trapped", kind: "memory", message: `an allocation of ${error.bytes} bytes failed`, memoryBytes: memoryBytes() });
      else {
        const message = String(error && error.message ? error.message : error);
        const kind = error instanceof RangeError || /call stack|too much recursion/i.test(message) ? "stack" : "trap";
        // The engine's own stack trace names wasm functions (from the name section).
        const frames = String(error && error.stack || "").split("\n").filter((l) => /wasm/.test(l)).slice(0, 3).map((l) => l.trim().slice(0, 120));
        post({ type: "trapped", kind, name: error && error.name, message: message.slice(0, 300), frames, memoryBytes: memoryBytes() });
      }
    }
  };
}
