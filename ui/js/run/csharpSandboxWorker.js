// Runs inside each C# sandbox worker (Stage 8B). Must not use this module's
// scope: the frame receives it as source text.
//
// One worker runs one .NET 10 browser runtime with the ISeeCode C# runner
// assembly (tools/csharp-runner), in one of two roles:
//   - "compiler": Roslyn compiles learner source text and returns the
//     compiled program (no learner code runs here);
//   - "program": loads one compiled program and runs it, once, with the
//     program input given before the run as its standard input.
// Every runtime file was fetched and checked by the application and handed
// over by the frame; the loader is answered from memory, so nothing is
// fetched. The worker is not trusted by the frame once a program runs in it.
export function csharpWorkerMain() {
  "use strict";
  self.onmessage = async (event) => {
    const d = event.data;
    if (!d || d.type !== "init" || !(d.port instanceof MessagePort)) return;
    self.onmessage = null;
    const port = d.port;
    const post = (message, transfer = []) => port.postMessage(message, transfer);
    const errorText = (error) => String(error && error.message ? error.message : error).slice(0, 500);

    // The runtime writes its own messages (such as a fatal error, which comes
    // first) to the console. The first few are kept so a failure can be
    // reported in the runtime's own words; nothing reaches the browser console.
    const runtimeLog = [];
    for (const name of ["log", "info", "warn", "error", "debug", "trace"]) {
      console[name] = (...args) => {
        if (runtimeLog.length < 10) runtimeLog.push(args.map((a) => String(a)).join(" ").slice(0, 300));
      };
    }

    // Output is batched: sent at a line break, or once 1024 characters are
    // waiting, and whatever is left when the program finishes or exits. A
    // program can't be interrupted to send more, so text written without a
    // line break just before a program hangs or crashes may not be shown.
    let currentSeq = null;
    let pending = { stream: null, text: "" };
    const flush = () => {
      if (currentSeq !== null && pending.text) post({ type: "output", seq: currentSeq, stream: pending.stream, text: pending.text });
      pending = { stream: null, text: "" };
    };
    self.iseecodeWrite = (stream, text) => {
      if (currentSeq === null) return;
      if (pending.stream !== stream) flush();
      pending.stream = stream;
      pending.text += text;
      if (pending.text.length >= 1024 || text.includes("\n")) flush();
    };
    self.iseecodeExiting = (code) => {
      flush();
      if (currentSeq !== null) post({ type: "exiting", seq: currentSeq, code });
    };

    try {
      // The loader resolves file names against its own URL; a blob module in
      // an opaque origin ("blob:null/…") can't be a base URL, so it gets a
      // placeholder base. Every resource is answered below from memory.
      const urls = {};
      for (const [name, source] of Object.entries(d.scripts)) {
        const text = source.split("import.meta.url").join(JSON.stringify(`https://runtime.invalid/framework/${name}`));
        urls[name] = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
      }
      const { dotnet } = await import(urls[d.loaderName]);
      const runtime = await dotnet
        .withResourceLoader((type, name) => {
          if (type === "dotnetjs") return urls[name];
          const bytes = d.assets[name];
          if (!bytes) return Promise.reject(new Error(`runtime file not supplied: ${name}`));
          return Promise.resolve(new Response(bytes, { headers: { "content-type": name === d.nativeName ? "application/wasm" : "application/octet-stream" } }));
        })
        .withConfig({ disableIntegrityCheck: true })
        .create();
      for (const url of Object.values(urls)) URL.revokeObjectURL(url);
      const exports = await runtime.getAssemblyExports(d.mainAssembly);
      const runner = exports && exports.ISeeCode && exports.ISeeCode.Runner;
      if (!runner) throw new Error("the C# runner didn't start");
      if (d.role === "compiler") {
        const all = new Uint8Array(d.references);
        for (const entry of d.referenceIndex) runner.AddReference(entry.name, all.subarray(entry.offset, entry.offset + entry.bytes));
      }
      d.assets = null;
      d.references = null;

      port.onmessage = async (e) => {
        const m = e.data;
        if (!m || typeof m !== "object") return;
        if (d.role === "compiler" && m.type === "compile") {
          try {
            const json = runner.Compile(m.source);
            const ok = JSON.parse(json).ok === true;
            const image = ok ? runner.CompiledImage().slice().buffer : null;
            post({ type: "compiled", seq: m.seq, json, image }, ok ? [image] : []);
          } catch (error) {
            post({ type: "compiled", seq: m.seq, error: errorText(error), log: runtimeLog.slice(0, 10) });
          }
        } else if (d.role === "program" && m.type === "run" && typeof m.input === "string" && currentSeq === null) {
          currentSeq = m.seq;
          try {
            // m.input is the program's standard input (Stage 8C).
            const json = await runner.Run(new Uint8Array(m.image), m.input);
            flush();
            post({ type: "finished", seq: m.seq, json });
          } catch (error) {
            flush();
            post({ type: "finished", seq: m.seq, error: errorText(error), log: runtimeLog.slice(0, 10) });
          }
        }
      };
      post({ type: "ready", versions: d.role === "compiler" ? runner.Versions() : null });
    } catch (error) {
      post({ type: "start-failed", message: errorText(error), log: runtimeLog.slice(0, 10) });
    }
  };
}
