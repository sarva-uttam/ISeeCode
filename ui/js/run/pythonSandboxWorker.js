// The Python worker: Pyodide in a classic dedicated worker created by the
// Python sandbox frame. Stringified into the frame's document, so it must not
// use this module's scope.
//
// Before any learner code exists it keeps its private MessagePort and the
// functions it needs, serves the verified standard library from memory
// (fetch is blocked for everything else, and the content security policy
// blocks the network anyway), uses the frame's compiled, memory-capped
// module, removes the Worker constructors and loads Pyodide with no browser
// globals for the `js` module and no package lock entries.
//
// Once Python runs, everything here is untrusted (Pyodide's bridge reaches
// this realm); the frame enforces the limits. The work done here is for
// correct behaviour: exact output, structured errors, a clear message for
// input(), output batching, and a reset between runs.

// The Python side of each run. It runs once, at load, in a private namespace.
export const PYTHON_DRIVER = String.raw`
import builtins, gc, io, json, linecache, os, shutil, sys, traceback

_baseline_modules = set(sys.modules)
_baseline_builtins = dict(builtins.__dict__)
_baseline_path = list(sys.path)
_baseline_limit = sys.getrecursionlimit()
_home = os.getcwd()
_FILE = "main.py"

class _InputNotSupported(BaseException):
    pass

def _input(prompt=""):
    if prompt != "":
        sys.stdout.write(str(prompt))
        sys.stdout.flush()
    raise _InputNotSupported()

class _NoInput(io.TextIOBase):
    # Run can't provide typed input yet: reading stops the program with a
    # clear message instead of returning an invented value.
    def readable(self):
        return True
    def read(self, size=-1):
        raise _InputNotSupported()
    def readline(self, size=-1):
        raise _InputNotSupported()
    def readlines(self, hint=-1):
        raise _InputNotSupported()

_streams = (sys.stdout, sys.stderr, _NoInput())

def _wipe(path):
    try:
        for entry in os.listdir(path):
            full = os.path.join(path, entry)
            if os.path.isdir(full) and not os.path.islink(full):
                shutil.rmtree(full, ignore_errors=True)
            else:
                try:
                    os.remove(full)
                except OSError:
                    pass
    except OSError:
        pass

def _reset():
    # Interpreter state left by an earlier run (imports, builtins, files,
    # settings) is undone; a run that failed gets a new interpreter anyway.
    for name in [n for n in sys.modules if n not in _baseline_modules]:
        del sys.modules[name]
    added = [k for k in builtins.__dict__ if k not in _baseline_builtins]
    for key in added:
        del builtins.__dict__[key]
    builtins.__dict__.update(_baseline_builtins)
    builtins.input = _input
    sys.path[:] = _baseline_path
    sys.setrecursionlimit(_baseline_limit)
    sys.stdout, sys.stderr, sys.stdin = _streams
    sys.argv[:] = [_FILE]
    try:
        os.chdir(_home)
    except OSError:
        pass
    if sys.platform == "emscripten":  # only ever the worker's in-memory files
        _wipe(_home)
        _wipe("/tmp")
    linecache.cache.pop(_FILE, None)
    gc.collect()

def _learner_line(tb):
    line = None
    for frame in traceback.extract_tb(tb):
        if frame.filename == _FILE:
            line = frame.lineno
    return line

def _only_learner_frames(te):
    seen = set()
    while te is not None and id(te) not in seen:
        seen.add(id(te))
        te.stack = traceback.StackSummary.from_list([f for f in te.stack if f.filename == _FILE])
        if te.__cause__ is not None:
            _only_learner_frames(te.__cause__)
        te = te.__context__

def _write_error(text):
    try:
        sys.stderr.write(text)
        sys.stderr.flush()
    except BaseException:
        pass

def _flush():
    for stream in _streams[:2]:
        try:
            stream.flush()
        except BaseException:
            pass

def _report(status, error=None, line=None, column=None):
    failure = None
    if error is None and line is not None:
        failure = {"name": None, "message": "", "line": line, "column": None}
    if error is not None:
        message = ""
        try:
            message = error.msg if isinstance(error, SyntaxError) and error.msg else str(error)
        except BaseException:
            pass
        failure = {"name": type(error).__name__, "message": message[:500], "line": line, "column": column}
    return json.dumps({"status": status, "failure": failure})

def _run(source):
    _reset()
    linecache.cache[_FILE] = (len(source), None, source.splitlines(True), _FILE)
    try:
        code = compile(source, _FILE, "exec", dont_inherit=True)
    except (SyntaxError, ValueError) as error:
        _write_error("".join(traceback.format_exception_only(type(error), error)))
        if isinstance(error, SyntaxError):
            return _report("syntax", error, error.lineno, error.offset)
        return _report("syntax", error)
    scope = {"__name__": "__main__", "__file__": _FILE, "__builtins__": builtins}
    try:
        exec(code, scope)
        return _report("succeeded")
    except _InputNotSupported as error:
        return _report("input-unsupported", None, _learner_line(error.__traceback__))
    except SystemExit as error:
        if error.code is None or error.code == 0:
            return _report("succeeded")
        if not isinstance(error.code, int):
            _write_error(str(error.code) + "\n")
        return _report("runtime", error, _learner_line(error.__traceback__))
    except MemoryError as error:
        return _report("memory", error, _learner_line(error.__traceback__))
    except BaseException as error:
        line = _learner_line(error.__traceback__)
        try:
            te = traceback.TracebackException(type(error), error, error.__traceback__, limit=50)
            _only_learner_frames(te)
            _write_error("".join(te.format()))
        except BaseException:
            _write_error(type(error).__name__ + "\n")
        return _report("stack" if isinstance(error, RecursionError) else "runtime", error, line)
    finally:
        _flush()
`;

// Runs before the bundled loader. Pyodide probes for a classic worker with
// importScripts("data:…") as it is evaluated; the policy blocks that (and
// Firefox reports it as a policy error). Scripts are never loaded here, so
// the probe gets the same answer without the blocked request.
export function pythonWorkerPrologue() {
  "use strict";
  self.importScripts = () => {
    throw new TypeError("blocked by the sandbox");
  };
}

export function pythonWorkerMain(LIMITS, lockContents, PythonDriver) {
  "use strict";
  const { loadPyodide, createPyodideModule } = self.ISeeCodePyodide;
  delete self.ISeeCodePyodide;

  self.onmessage = async (event) => {
    const init = event.data;
    if (!init || init.type !== "init" || !init.port) return;
    self.onmessage = null;
    // Kept before any learner code exists.
    const port = init.port;
    const apply = Reflect.apply;
    const portPost = MessagePort.prototype.postMessage;
    const post = (message) => apply(portPost, port, [message]);
    const now = performance.now.bind(performance);
    const Decoder = TextDecoder;
    let pyodide = null;
    let inputRequested = false;
    let out = null; // output state of the run in progress

    try {
      const stdlib = init.stdlib;
      const blocked = (url) => Promise.reject(new TypeError(`blocked by the sandbox: ${String(url).slice(0, 120)}`));
      // Only the standard library is served (from memory). The WebAssembly
      // request gets an empty body: instantiation uses the frame's module.
      self.fetch = (url) => {
        const href = String(url && url.url ? url.url : url);
        if (href === "https://pyodide.invalid/python_stdlib.zip") return Promise.resolve(new Response(stdlib.slice(0), { headers: { "Content-Type": "application/zip" } }));
        if (href === "https://pyodide.invalid/pyodide.asm.wasm") return Promise.resolve(new Response(new Uint8Array(0), { headers: { "Content-Type": "application/wasm" } }));
        return blocked(href);
      };
      // Python has no use for workers; without the constructors a program
      // that reached this realm can't start one outside the frame's control.
      // (A mitigation: the frame's limits are the boundary.)
      delete self.Worker;
      delete self.SharedWorker;
      const module = init.module;
      WebAssembly.instantiateStreaming = async (_response, imports) => ({ instance: await WebAssembly.instantiate(module, imports), module });

      pyodide = await loadPyodide({
        indexURL: "https://pyodide.invalid/",
        createPyodideModule,
        lockFileContents: lockContents,
        stdLibURL: "https://pyodide.invalid/python_stdlib.zip",
        jsglobals: Object.freeze(Object.create(null)),
        stdin: () => {
          inputRequested = true;
          throw new Error("input is not supported");
        },
        stdout: () => {},
        stderr: () => {},
      });
      self.fetch = blocked;

      const write = (stream) => ({
        write(buffer) {
          if (!out) return buffer.length; // between runs: discarded
          if (out.exceeded) throw new Error("output limit reached");
          let chunk = buffer;
          if (out.used + chunk.length > LIMITS.outputBytes) {
            chunk = chunk.subarray(0, LIMITS.outputBytes - out.used);
            out.exceeded = true;
          }
          out.used += chunk.length;
          const text = out.decoders[stream].decode(chunk, { stream: true });
          if (text) queue(stream, text);
          if (out.exceeded) {
            flush();
            throw new Error("output limit reached");
          }
          if (out.pendingChars >= LIMITS.chunkChars || now() - out.lastFlush >= LIMITS.flushMs) flush();
          return buffer.length;
        },
      });
      pyodide.setStdout(write("stdout"));
      pyodide.setStderr(write("stderr"));

      // A periodic flush point. Python checks its "interrupt buffer" every so
      // many steps, on this thread; given an object instead of shared memory,
      // the check calls this getter. It sends output that is due and always
      // answers 0, so it never interrupts anything: time limits and Stop are
      // enforced only by the frame terminating this worker. Without it,
      // output printed just before a long loop would wait for the next write.
      pyodide.setInterruptBuffer({
        get 0() {
          if (out && out.pendingChars && now() - out.lastFlush >= LIMITS.flushMs) flush();
          return 0;
        },
        set 0(value) {},
      });

      const namespace = pyodide.toPy({});
      pyodide.runPython(PythonDriver, { globals: namespace });
      const runPython = namespace.get("_run");
      const memoryBytes = () => {
        try {
          return pyodide._module.HEAP8.buffer.byteLength;
        } catch (error) {
          return null;
        }
      };

      function queue(stream, text) {
        const last = out.pending[out.pending.length - 1];
        if (last && last.stream === stream) last.text += text;
        else out.pending.push({ stream, text });
        out.pendingChars += text.length;
      }

      function flush() {
        for (const { stream, text } of out.pending) {
          for (let i = 0; i < text.length; i += LIMITS.chunkChars) post({ type: "output", runId: out.runId, stream, text: text.slice(i, i + LIMITS.chunkChars) });
        }
        out.pending = [];
        out.pendingChars = 0;
        out.lastFlush = now();
      }

      port.onmessage = (event) => {
        const m = event.data;
        if (!m || m.type !== "run" || typeof m.runId !== "string" || typeof m.source !== "string" || out) return;
        out = { runId: m.runId, used: 0, exceeded: false, pending: [], pendingChars: 0, lastFlush: now(), decoders: { stdout: new Decoder(), stderr: new Decoder() } };
        inputRequested = false;
        let result;
        try {
          result = JSON.parse(runPython(m.source));
        } catch (error) {
          // Not a Python exception: the engine itself failed (the browser's
          // stack overflowed, memory ran out inside the runtime, or Pyodide
          // stopped). The frame replaces this worker.
          const text = String(error && error.message ? error.message : error);
          const bytes = memoryBytes();
          const nearlyFull = bytes != null && bytes >= (LIMITS.memoryMaxPages - 64) * 65536;
          const stack = error instanceof RangeError || /call stack|stack overflow|too much recursion/i.test(text);
          result = { status: stack ? "stack" : nearlyFull || /out of memory|Cannot enlarge memory|MemoryError/i.test(text) ? "memory" : "internal-error", failure: { message: stack ? "too many nested calls for the browser's stack" : text.slice(0, 300) }, recycle: true };
        }
        if (out.exceeded) result = { status: "output-limit", failure: { message: "output limit reached" }, recycle: true };
        else {
          for (const stream of ["stdout", "stderr"]) {
            const tail = out.decoders[stream].decode();
            if (tail) queue(stream, tail);
          }
          flush();
        }
        if (inputRequested && result.status === "runtime") result = { status: "input-unsupported", failure: result.failure ? { ...result.failure, name: undefined, message: "" } : null };
        if (result.status === "input-unsupported" && !result.failure) result.failure = { message: "" };
        if (result.status === "memory") result.recycle = true;
        const failure = result.failure ? { category: result.status, name: result.failure.name || undefined, message: String(result.failure.message || ""), line: result.failure.line || null, column: result.failure.column || null } : null;
        const runId = out.runId;
        out = null;
        post({ type: "result", runId, status: result.status, failure, recycle: result.recycle === true, engineMemoryBytes: memoryBytes() });
      };
      post({ type: "ready" });
    } catch (error) {
      post({ type: "load-failed", message: String(error && error.message ? error.message : error).slice(0, 500) });
    }
  };
}
