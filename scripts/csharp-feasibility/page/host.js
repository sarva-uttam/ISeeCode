// Stage 8A probe: the application side. Fetches the probe's .NET files and
// the reference assemblies from this origin, checks their SHA-256, and hands
// them to an opaque-origin <iframe sandbox="allow-scripts"> with the
// JavaScript/Python runners' content security policy (no network, no eval).
// Not production code.
import { sandboxPolicy } from "../app/ui/js/run/sandboxFrame.js";
import { readWasmMemoryLimits, setWasmMemoryMaximum } from "../app/ui/js/run/wasmMemory.js";
import { frameMain, workerMain } from "./sandbox.js";

const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(16)));

async function fetchRuntime(manifest) {
  const started = performance.now();
  const out = { js: {}, assets: {}, refs: {}, bytes: 0, nativeName: manifest.nativeName };
  await Promise.all(manifest.files.map(async ({ group, name, path, sha256 }) => {
    const response = await fetch(path);
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    const buffer = await response.arrayBuffer();
    if (hex(await crypto.subtle.digest("SHA-256", buffer)) !== sha256) throw new Error(`${path}: checksum mismatch`);
    out.bytes += buffer.byteLength;
    if (group === "js") out.js[name] = new TextDecoder().decode(buffer);
    else out[group][name] = buffer;
  }));
  out.fetchMs = Math.round(performance.now() - started);
  return out;
}

function startSandbox(files, config) {
  const token = random();
  const nonce = random();
  const frameConfig = { token, startTimeoutMs: 60000, restartCompiler: true, outputLimit: 65536, sourceLimit: 65536, stdinLimit: 65536, ...config, workerMain: workerMain.toString() };
  const json = JSON.stringify(frameConfig).replace(/</g, "\\u003c");
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${sandboxPolicy(nonce)}"><script nonce="${nonce}">${readWasmMemoryLimits.toString()}\n${setWasmMemoryMaximum.toString()}\n(${frameMain.toString()})(${json}, readWasmMemoryLimits, setWasmMemoryMaximum);</script>`;
  const channel = new MessageChannel();
  const box = { frame, port: channel.port1, listeners: new Set() };
  box.port.onmessage = (e) => {
    for (const l of [...box.listeners]) l(e.data);
  };
  const wait = (type, timeoutMs = 180000) => new Promise((resolve, reject) => {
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
    const frameReady = await ready;
    const started = performance.now();
    const assets = Object.fromEntries(Object.entries(files.assets).map(([k, v]) => [k, v.slice(0)]));
    const refs = Object.fromEntries(Object.entries(files.refs).map(([k, v]) => [k, v.slice(0)]));
    const done = wait("loaded");
    box.port.postMessage({ type: "load", js: files.js, assets, refs, nativeName: files.nativeName }, [...Object.values(assets), ...Object.values(refs)]);
    const d = await done;
    return { ...d, frameProbes: frameReady.probes, loadMs: Math.round(performance.now() - started) };
  })();
  return { box, loaded };
}

// Compile and run one program. Options: stdin (string or null), cancelAfterMs
// with cancelState ("compiling" | "running").
function buildAndRun(box, source, limits, { stdin = null, cancelAfterMs = null, cancelState = "running" } = {}) {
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
        if (cancelAfterMs != null && d.state === cancelState) cancelTimer = setTimeout(() => box.port.postMessage({ type: "cancel", id }), cancelAfterMs);
      } else if (d.type === "output") {
        output[d.stream] += d.text;
      } else if (d.type === "result") {
        clearTimeout(cancelTimer);
        box.listeners.delete(l);
        resolve({ ...d, ...output, states, wallMs: Math.round(performance.now() - started) });
      }
    };
    box.listeners.add(l);
    box.port.postMessage({ type: "build-and-run", id, source, stdin, limits });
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

// Is the application page still responsive while the frame works?
function responsiveness(ms) {
  return new Promise((resolve) => {
    let worst = 0;
    let last = performance.now();
    const t = setInterval(() => {
      const now = performance.now();
      worst = Math.max(worst, now - last - 50);
      last = now;
    }, 50);
    setTimeout(() => {
      clearInterval(t);
      resolve(Math.round(worst));
    }, ms);
  });
}

window.probe = { fetchRuntime, startSandbox, buildAndRun, stats, responsiveness };
