// Stage 7E probe: the application side. Fetches the prepared toolchain files
// from this origin, checks their SHA-256, and hands them to an opaque-origin
// <iframe sandbox="allow-scripts"> with the JavaScript/Python runners' content
// security policy (no network, no eval). Not production code.
// Relative, so the probe also works under a path prefix (--base).
import { sandboxPolicy } from "../app/ui/js/run/sandboxFrame.js";
import { readWasmMemoryLimits } from "../app/ui/js/run/wasmMemory.js";
import { frameMain, compilerPrologue, compilerMain, programMain } from "./sandbox.js";

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(16)));

// The browser checks each file against its SHA-256 (fetch integrity), which
// also works on a plain-http page such as a phone on the local network, where
// crypto.subtle doesn't exist; where it does, the digest is checked again.
// onFile(name, bytes) is called as each file arrives.
async function fetchToolchain(manifest, onFile = () => {}) {
  const started = performance.now();
  const out = { wasm: {}, sizes: {}, subtleChecked: Boolean(globalThis.crypto && crypto.subtle) };
  await Promise.all(Object.entries(manifest.files).map(async ([name, { path, sha256, integrity }]) => {
    const response = await fetch(path, integrity ? { integrity } : {});
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    const buffer = await response.arrayBuffer();
    if (out.subtleChecked && hex(await crypto.subtle.digest("SHA-256", buffer)) !== sha256) throw new Error(`${path}: checksum mismatch`);
    if (!out.subtleChecked && !integrity) throw new Error(`${path}: no way to check this file`);
    onFile(name, buffer.byteLength);
    out.sizes[name] = buffer.byteLength;
    if (name === "loader") out.loader = new TextDecoder().decode(buffer);
    else if (name === "llvm-resources.tar") out.tar = buffer;
    else out.wasm[name] = buffer;
  }));
  out.fetchMs = Math.round(performance.now() - started);
  return out;
}

function startSandbox(files, config, { allowEval = false } = {}) {
  const token = random();
  const nonce = random();
  const frameConfig = {
    token,
    compilerMaxPages: config.compilerMaxPages,
    programMaxPages: config.programMaxPages,
    compileArgs: config.compileArgs,
    allowedImports: config.allowedImports,
    // "reuse": one compiler worker for every compilation; "fresh": replaced
    // after each compilation, the replacement started at once; "sequential":
    // replaced after each compilation and started only when the next one
    // begins, so at most one worker (compiler or program) is ever alive.
    compilerLifecycle: config.compilerLifecycle || "reuse",
    support: config.support,
    startTimeoutMs: 60000,
    compilerPrologue: `;(${compilerPrologue.toString()})();`,
    compilerMain: `;(${compilerMain.toString()})();`,
    programMain: `;(${programMain.toString()})();`,
  };
  const policy = allowEval ? sandboxPolicy(nonce).replace("'wasm-unsafe-eval'", "'wasm-unsafe-eval' 'unsafe-eval'") : sandboxPolicy(nonce);
  const json = JSON.stringify(frameConfig).replace(/</g, "\\u003c");
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><script nonce="${nonce}">(${frameMain.toString()})(${json}, ${readWasmMemoryLimits.toString()});</script>`;
  const channel = new MessageChannel();
  const box = { frame, port: channel.port1, listeners: new Set() };
  box.port.onmessage = (e) => {
    for (const l of [...box.listeners]) l(e.data);
  };
  const wait = (type, timeoutMs = 120000) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      box.listeners.delete(l);
      reject(new Error(`timed out waiting for ${type}`));
    }, timeoutMs);
    const l = (d) => {
      if (d && (d.type === type || d.type === "load-failed")) {
        clearTimeout(timer);
        box.listeners.delete(l);
        d.type === "load-failed" ? reject(new Error(d.message)) : resolve(d);
      }
    };
    box.listeners.add(l);
  });
  const ready = wait("frame-ready");
  frame.addEventListener("load", () => frame.contentWindow.postMessage({ type: "init", token }, "*", [channel.port2]), { once: true });
  document.body.append(frame);
  const loaded = (async () => {
    await ready;
    const started = performance.now();
    const wasm = Object.fromEntries(Object.entries(files.wasm).map(([k, v]) => [k, v.slice(0)]));
    const tar = files.tar.slice(0);
    const done = wait("loaded");
    box.port.postMessage({ type: "load", loader: files.loader, wasm, tar }, [...Object.values(wasm), tar]);
    const d = await done;
    return { ...d, loadMs: Math.round(performance.now() - started) };
  })();
  return { box, loaded };
}

// Compile and run one program. Options: stdin (string), cancelAfterMs with
// cancelPhase ("compile" | "run"), and limits.
function buildAndRun(box, source, limits, { stdin = "", cancelAfterMs = null, cancelPhase = "run" } = {}) {
  const id = random();
  const output = { stdout: "", stderr: "" };
  const states = [];
  const started = performance.now();
  return new Promise((resolve) => {
    let cancelTimer = 0;
    const l = (d) => {
      if (!d || d.id !== id) return;
      if (d.type === "state") {
        states.push(d.state);
        if (cancelAfterMs != null && d.state === (cancelPhase === "compile" ? "compiling" : "running")) {
          cancelTimer = setTimeout(() => box.port.postMessage({ type: "cancel", id }), cancelAfterMs);
        }
      } else if (d.type === "output") {
        output[d.stream] += d.text;
      } else if (d.type === "result") {
        clearTimeout(cancelTimer);
        box.listeners.delete(l);
        resolve({ ...d, ...output, states, wallMs: Math.round(performance.now() - started) });
      }
    };
    box.listeners.add(l);
    box.port.postMessage({ type: "build-and-run", id, source, stdin: new TextEncoder().encode(stdin), limits });
  });
}

function stats(box) {
  return new Promise((resolve) => {
    const l = (d) => {
      if (d && d.type === "stats") {
        box.listeners.delete(l);
        resolve(d);
      }
    };
    box.listeners.add(l);
    box.port.postMessage({ type: "stats" });
  });
}

window.probe = { fetchToolchain, startSandbox, buildAndRun, stats };
