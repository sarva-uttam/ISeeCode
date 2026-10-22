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
// correct behaviour: exact output, structured errors, the program input as
// standard input and output batching. Each worker runs one program only: the frame
// replaces it after every run, so no run sees another's interpreter.
//
// Interactive input (INTERACTIVE-INPUT): when the run has no input given
// beforehand, sys.stdin asks for each line while the program runs. The read
// suspends the interpreter with Pyodide's run_sync (WebAssembly JavaScript
// Promise Integration, JSPI: no shared memory, no replay, no change to the
// learner's source) until the answer arrives over the private port; the same
// execution then continues with it.

// The Python side of the run. It runs once, at load, in a private namespace.
export const PYTHON_DRIVER = String.raw`
import builtins, io, json, linecache, sys, traceback

_FILE = "main.py"

# Python's own standard streams. sys.stdin reads file descriptor 0, which the
# worker serves from the program input given before the run (end of input
# once it is used up), so input(), sys.stdin and os.read(0, …) behave as
# with input redirected from a file.
_streams = (sys.stdout, sys.stderr, sys.stdin)
# Kept before learner code exists, so a program that replaces json.dumps
# still gets its own result reported.
_dumps = json.dumps

class _Answers(io.RawIOBase):
    # Interactive standard input: each read that finds nothing buffered asks
    # for one line (_ask, from the worker) and suspends until it arrives; an
    # answer is a line of UTF-8 ending in "\n", and None is end of input.
    def __init__(self, ask, run_sync):
        self._ask = ask
        self._run_sync = run_sync
        self._pending = b""
        self._ended = False

    def readable(self):
        return True

    def readinto(self, buffer):
        if not self._pending and not self._ended:
            line = self._run_sync(self._ask())
            if line is None:
                self._ended = True
            else:
                self._pending = str(line).encode("utf-8")
        n = min(len(buffer), len(self._pending))
        buffer[:n] = self._pending[:n]
        self._pending = self._pending[n:]
        return n

def _prepare(ask=None):
    # Each interpreter runs exactly one program (the frame then replaces the
    # worker), so nothing is undone here: there is no earlier run to undo.
    sys.stdout, sys.stderr, sys.stdin = _streams
    if ask is not None:
        from pyodide.ffi import can_run_sync, run_sync
        # Interactive only where the read can suspend (entered through JSPI);
        # otherwise standard input stays the (empty) given input. As CPython
        # opens sys.stdin on Linux: UTF-8, strict, "\n" line endings (no
        # newline translation), not a terminal.
        if can_run_sync():
            sys.stdin = io.TextIOWrapper(io.BufferedReader(_Answers(ask, run_sync)), encoding="utf-8", errors="strict", newline="\n")
    sys.argv[:] = [_FILE]

def _learner_line(tb):
    # The program may have replaced built-ins that traceback relies on.
    line = None
    try:
        for frame in traceback.extract_tb(tb):
            if frame.filename == _FILE:
                line = frame.lineno
    except BaseException:
        pass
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
    return _dumps({"status": status, "failure": failure})

def _run(source, ask=None):
    _prepare(ask)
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
    // The program input (UTF-8) and how much of it has been read. Before the
    // program arrives there is none: a read is at end of input.
    let stdin = new Uint8Array(0);
    let stdinRead = 0;
    let out = null; // output state of the run in progress
    let used = false; // this interpreter has been given its one program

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
      // Standard input is not a terminal: input() writes its prompt to
      // standard output and reads a line from sys.stdin, as when input is
      // redirected from a file. Reads copy from the program input; 0 bytes
      // is end of input.
      pyodide.setStdin({
        isatty: false,
        read(buffer) {
          const n = Math.min(buffer.length, stdin.length - stdinRead);
          buffer.set(stdin.subarray(stdinRead, stdinRead + n));
          stdinRead += n;
          return n;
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
        if (m && m.type === "answer") return answer(m);
        if (!m || m.type !== "run" || typeof m.runId !== "string" || typeof m.source !== "string" || (typeof m.input !== "string" && m.input !== null) || out || used) return;
        used = true;
        // input null: interactive (asked for while the program runs); a
        // string: given before the run, read as from a file.
        // (Without JSPI there is no way to wait: a read is at end of input.)
        const interactive = m.input === null && typeof WebAssembly.Suspending === "function";
        stdin = new TextEncoder().encode(interactive ? "" : m.input);
        stdinRead = 0;
        out = { runId: m.runId, used: 0, exceeded: false, pending: [], pendingChars: 0, lastFlush: now(), decoders: { stdout: new Decoder(), stderr: new Decoder() }, requests: 0, waiting: null };
        execute(m.source, interactive);
      };

      // Asks for one line of interactive input: the output so far goes first
      // (so a prompt is on screen before the program waits), then a request
      // bound to this run and a new request number. The answer resolves it;
      // nothing else does.
      function ask() {
        if (!out || out.waiting) return Promise.resolve(undefined);
        flush();
        const requestId = ++out.requests;
        return new Promise((resolve) => {
          out.waiting = { requestId, resolve };
          post({ type: "input-request", runId: out.runId, requestId });
        });
      }

      function answer(m) {
        const waiting = out && out.waiting;
        if (!waiting || m.runId !== out.runId || m.requestId !== waiting.requestId) return;
        if (m.end !== true && (typeof m.text !== "string" || /[\r\n]/.test(m.text))) return;
        out.waiting = null;
        waiting.resolve(m.end === true ? undefined : `${m.text}\n`);
      }

      async function execute(source, interactive) {
        let result;
        try {
          // Interactive runs are entered through JSPI (callPromising), so a
          // read can suspend the interpreter until its answer arrives.
          result = JSON.parse(interactive ? await runPython.callPromising(source, ask) : runPython(source));
        } catch (error) {
          // Not a Python exception: the engine itself failed (the browser's
          // stack overflowed, memory ran out inside the runtime, or Pyodide
          // stopped). The frame replaces this worker, as after every run.
          const text = String(error && error.message ? error.message : error);
          const bytes = memoryBytes();
          const nearlyFull = bytes != null && bytes >= (LIMITS.memoryMaxPages - 64) * 65536;
          const stack = error instanceof RangeError || /call stack|stack overflow|too much recursion/i.test(text);
          result = { status: stack ? "stack" : nearlyFull || /out of memory|Cannot enlarge memory|MemoryError/i.test(text) ? "memory" : "internal-error", failure: { message: stack ? "too many nested calls for the browser's stack" : text.slice(0, 300) } };
        }
        if (out.exceeded) result = { status: "output-limit", failure: { message: "output limit reached" } };
        else {
          for (const stream of ["stdout", "stderr"]) {
            const tail = out.decoders[stream].decode();
            if (tail) queue(stream, tail);
          }
          flush();
        }
        const failure = result.failure ? { category: result.status, name: result.failure.name || undefined, message: String(result.failure.message || ""), line: result.failure.line || null, column: result.failure.column || null } : null;
        const runId = out.runId;
        out = null;
        post({ type: "result", runId, status: result.status, failure, engineMemoryBytes: memoryBytes() });
      }
      post({ type: "ready" });
    } catch (error) {
      post({ type: "load-failed", message: String(error && error.message ? error.message : error).slice(0, 500) });
    }
  };
}
