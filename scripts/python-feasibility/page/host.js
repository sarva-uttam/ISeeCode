// Stage 7C feasibility probe, host side (the "application page"). Fetches the
// Pyodide files from this origin, creates the opaque sandbox, transfers the
// bytes over a private port and runs the probe cases. Results are returned to
// the Playwright driver (run.mjs); nothing is sent anywhere else.
import { buildSandboxDocument } from "./sandbox.js";

const token = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

async function sha256(buffer) {
  const d = await crypto.subtle.digest("SHA-256", buffer);
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

function createSandbox({ allowEval = false } = {}) {
  const t = token();
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-scripts");
  frame.srcdoc = buildSandboxDocument({ token: t, nonce: token(), allowEval });
  const channel = new MessageChannel();
  const listeners = new Set();
  channel.port1.onmessage = (e) => listeners.forEach((l) => l(e.data));
  const ready = new Promise((resolve) => {
    const l = (d) => { if (d && d.type === "frame-ready") { listeners.delete(l); resolve(); } };
    listeners.add(l);
    frame.addEventListener("load", () => frame.contentWindow.postMessage({ type: "init", token: t }, "*", [channel.port2]), { once: true });
  });
  document.body.append(frame);
  const once = (type, ms) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => { listeners.delete(l); reject(new Error(`${type}: timed out after ${ms} ms`)); }, ms);
    const l = (d) => {
      if (!d) return;
      if (d.type === type || (type === "loaded" && d.type === "load-failed")) { clearTimeout(timer); listeners.delete(l); resolve(d); }
    };
    listeners.add(l);
  });
  return { frame, port: channel.port1, listeners, ready, once };
}

export async function fetchRuntime(base, { delayWasmMs = 0 } = {}) {
  const t0 = performance.now();
  const get = async (name, kind) => {
    const r = await fetch(new URL(name + (name.endsWith(".wasm") && delayWasmMs ? `?delay=${delayWasmMs}` : ""), base));
    if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
    return kind === "text" ? r.text() : r.arrayBuffer();
  };
  const [bundle, wasm, stdlib, lock] = await Promise.all([get("pyodide-classic.js", "text"), get("pyodide.asm.wasm", "bin"), get("python_stdlib.zip", "bin"), get("pyodide-lock.json", "text")]);
  return { bundle, wasm, stdlib, lock, fetchMs: Math.round(performance.now() - t0), sizes: { bundle: bundle.length, wasm: wasm.byteLength, stdlib: stdlib.byteLength, lock: lock.length }, sha256: { wasm: await sha256(wasm), stdlib: await sha256(stdlib) } };
}

export async function startSandbox(files, { maxPages, loadTimeoutMs = 60000, allowEval = false } = {}) {
  const box = createSandbox({ allowEval });
  await box.ready;
  const loaded = box.once("loaded", loadTimeoutMs);
  const wasm = files.wasm.slice(0);
  const stdlib = files.stdlib.slice(0);
  box.port.postMessage({ type: "load", bundle: files.bundle, wasm, stdlib, lock: files.lock, maxPages }, [wasm, stdlib]);
  return { box, loaded: await loaded };
}

export function run(box, source, limits, { cancelAfterMs = null } = {}) {
  const runId = token();
  if (cancelAfterMs != null) setTimeout(() => box.port.postMessage({ type: "cancel", runId }), cancelAfterMs);
  const output = [];
  return new Promise((resolve) => {
    const started = performance.now();
    const l = (d) => {
      if (!d || d.runId !== runId) return;
      if (d.type === "output") output.push(d);
      if (d.type === "result") {
        box.listeners.delete(l);
        resolve({ ...d, totalMs: Math.round(performance.now() - started), stdout: output.filter((o) => o.stream === "stdout").map((o) => o.text).join(""), stderr: output.filter((o) => o.stream === "stderr").map((o) => o.text).join(""), outputMessages: output.length });
      }
    };
    box.listeners.add(l);
    box.port.postMessage({ type: "run", runId, source, limits });
  });
}

export function stats(box) {
  const p = box.once("stats", 2000);
  box.port.postMessage({ type: "stats" });
  return p;
}

export function cancel(box, runId) {
  box.port.postMessage({ type: "cancel", runId });
}

window.probe = { fetchRuntime, startSandbox, run, stats, cancel };
