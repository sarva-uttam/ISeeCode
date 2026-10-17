// Source of the execution worker. workerMain is turned into text and appended
// to the vendored QuickJS loader inside the sandbox frame, so it must not use
// anything from this module's scope. Learner source only ever runs inside
// QuickJS: this worker's own JavaScript never evaluates it.

export function workerMain(LIMITS, GUEST_CONSOLE) {
  "use strict";
  const Q = self.ISeeCodeQuickJS;
  delete self.ISeeCodeQuickJS;
  let quickjs = null;
  let memory = null;
  // The engine's own diagnostics (for example an assertion while freeing a
  // runtime after a failed run) are kept here, not printed to the console.
  let engineMessage = "";

  const send = (message) => self.postMessage(message);
  const text = (value, max = 500) => String(value == null ? "" : value).slice(0, max);

  self.onmessage = async (event) => {
    const message = event.data;
    if (!message || typeof message !== "object") return;
    if (message.type === "load" && !quickjs) return load(message);
    if (message.type === "run" && quickjs && typeof message.runId === "string" && typeof message.source === "string") return run(message);
  };

  async function load({ wasm }) {
    const started = performance.now();
    try {
      const wasmModule = await WebAssembly.compile(wasm);
      memory = new WebAssembly.Memory({ initial: LIMITS.memoryInitialPages, maximum: LIMITS.memoryMaxPages });
      const emscriptenModule = { print: () => {}, printErr: (message) => { engineMessage = text(message, 300); } };
      const engine = await Q.newQuickJSWASMModuleFromVariant(Q.newVariant(Q.variant, { wasmModule, wasmMemory: memory, emscriptenModule }));
      // Fail closed: the engine must be using the memory with the fixed
      // maximum, or there is no memory boundary at all.
      if (typeof engine.getWasmMemory !== "function" || engine.getWasmMemory() !== memory) {
        throw new Error("the engine's memory limit could not be applied");
      }
      quickjs = engine;
      send({ type: "loaded", ms: Math.round(performance.now() - started) });
    } catch (error) {
      send({ type: "load-failed", message: text(error && error.message ? error.message : error) });
    }
  }

  function run({ runId, source }) {
    const encoder = new TextEncoder();
    const deadline = Date.now() + LIMITS.deadlineMs;
    let usedBytes = 0;
    let outputExceeded = false;
    let pending = { stream: "stdout", text: "" };
    let lastFlush = 0;

    const flush = () => {
      if (pending.text) send({ type: "output", runId, stream: pending.stream, text: pending.text });
      pending = { stream: pending.stream, text: "" };
      lastFlush = Date.now();
    };
    // Output is sent at least every 50 ms while the program runs (the
    // interrupt handler is called regularly), so a long-running program's
    // output appears, and survives a Stop or a timeout.
    const flushIfDue = () => {
      if (pending.text && Date.now() - lastFlush >= 50) flush();
    };
    const write = (stream, chunk) => {
      if (outputExceeded) return;
      const bytes = encoder.encode(chunk).length;
      if (usedBytes + bytes > LIMITS.outputBytes) {
        // Keep what fits, then stop the program.
        let fitted = "";
        for (const ch of chunk) {
          const size = encoder.encode(ch).length;
          if (usedBytes + size > LIMITS.outputBytes) break;
          usedBytes += size;
          fitted += ch;
        }
        chunk = fitted;
        outputExceeded = true;
      } else {
        usedBytes += bytes;
      }
      if (pending.stream !== stream) flush();
      pending.stream = stream;
      // Stream in pieces no longer than chunkChars (the receivers' size check).
      while (chunk.length) {
        const room = LIMITS.chunkChars - pending.text.length;
        pending.text += chunk.slice(0, room);
        chunk = chunk.slice(room);
        if (pending.text.length >= LIMITS.chunkChars / 2) flush();
      }
      flushIfDue();
    };

    const started = performance.now();
    let runtime, vm;
    let result;
    try {
      runtime = quickjs.newRuntime();
      runtime.setMemoryLimit(LIMITS.allocatorBytes);
      runtime.setMaxStackSize(LIMITS.stackBytes);
      runtime.setInterruptHandler(() => {
        flushIfDue();
        return outputExceeded || Date.now() > deadline;
      });
      vm = runtime.newContext();
      const emit = vm.newFunction("emit", (streamHandle, textHandle) => {
        const stream = vm.getNumber(streamHandle) === 2 ? "stderr" : "stdout";
        // The guest console already cut the line to the budget plus one
        // character; the length check guards against anything else.
        const full = vm.getString(textHandle);
        write(stream, full.length > LIMITS.outputBytes + 1 ? full.slice(0, LIMITS.outputBytes + 1) : full);
      });
      vm.setProp(vm.global, "__iseecode_emit", emit);
      emit.dispose();
      const prelude = vm.evalCode(GUEST_CONSOLE, "iseecode-console.js");
      if (prelude.error) {
        prelude.error.dispose();
        throw new Error("console setup failed");
      }
      prelude.value.dispose();
      send({ type: "started", runId });

      // Compile first, so a syntax error is reported as one.
      const compiled = vm.evalCode(source, "learner.js", { compileOnly: true });
      if (compiled.error) {
        result = classify(compiled.error, "syntax");
      } else {
        compiled.value.dispose();
        const evaluated = vm.evalCode(source, "learner.js");
        if (evaluated.error) result = classify(evaluated.error, "runtime");
        else {
          evaluated.value.dispose();
          // The program may have finished right after going over the budget.
          result = outputExceeded ? { status: "output-limit", failure: { category: "limit", message: "output limit reached" } } : { status: "succeeded" };
        }
      }
      result.pendingJobs = Boolean(runtime.hasPendingJob());
    } catch (error) {
      if (error instanceof RangeError && /call stack/i.test(error.message)) {
        // The browser's own stack ran out before QuickJS's limit: still a
        // stack limit, but the engine must be replaced.
        result = { status: "stack", failure: { category: "limit", message: "stack overflow" }, recycle: true };
      } else if (memoryNearlyFull()) {
        result = { status: "memory", failure: { category: "limit", message: "out of memory" } };
      } else {
        result = { status: "internal-error", failure: { category: "host", message: text(error && error.message) } };
      }
    }
    if (result.recycle || result.status === "memory" || result.status === "internal-error") {
      // The engine may be in a bad state: don't free it here; the frame
      // replaces this whole worker instead.
      result.recycle = true;
    } else {
      try {
        vm && vm.dispose();
        runtime && runtime.dispose();
      } catch (error) {
        result.recycle = true;
      }
    }
    flush();
    send({ type: "result", runId, ...result, durationMs: Math.round(performance.now() - started), outputBytes: usedBytes, engineMemoryBytes: memory.buffer.byteLength });

    // The heap stops growing once the next growth step wouldn't fit, so
    // "full" means within 4 MiB (64 pages) of the maximum.
    function memoryNearlyFull() {
      return memory.buffer.byteLength >= (LIMITS.memoryMaxPages - 64) * 65536;
    }

    // Turn a guest exception into a status. Reading the error can run guest
    // code (getters), so it gets a short deadline of its own.
    function classify(handle, fallback) {
      const readDeadline = Date.now() + 200;
      runtime.setInterruptHandler(() => Date.now() > readDeadline);
      let info = null;
      try {
        const dumped = vm.dump(handle);
        info = dumped && typeof dumped === "object"
          ? { name: text(dumped.name, 80), message: text(dumped.message), stack: text(dumped.stack, 2000) }
          : { name: "Uncaught", message: text(dumped), notAnError: true };
      } catch (error) {
        info = null;
      }
      handle.dispose();
      const location = info && /learner\.js:(\d+)(?::(\d+))?/.exec(info.stack || "");
      const where = location ? { line: Number(location[1]), column: location[2] ? Number(location[2]) : null } : null;
      if (outputExceeded) return { status: "output-limit", failure: { category: "limit", message: "output limit reached" } };
      if (Date.now() > deadline || (info && info.message === "interrupted")) return { status: "timeout", failure: { category: "limit", message: "time limit reached" } };
      // Out of memory: said so, or the exception couldn't even be built as an
      // Error (unreadable or a bare value) while the heap was at its cap.
      if ((info && /out of memory/.test(info.message)) || ((!info || info.notAnError) && memoryNearlyFull())) return { status: "memory", failure: { category: "limit", message: "out of memory" } };
      if (info && info.message === "stack overflow") return { status: "stack", failure: { category: "limit", message: "stack overflow" } };
      if (!info) return { status: "internal-error", failure: { category: "host", message: "the error could not be read" } };
      return { status: fallback, failure: { category: fallback, name: info.name, message: info.message, location: where } };
    }
  }
}
