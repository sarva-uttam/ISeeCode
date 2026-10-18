// Stage 7F: the real-device review page. Runs a fixed, bounded sequence on
// the device's own browser and reports what happened. Not production code.
//
// Every step is written to localStorage before it starts, so if the tab is
// killed (out of memory, browser crash) the next visit says which step it was
// on, and the partial report survives to be sent.
import "./host.js";

const P = window.probe;
const STEP_KEY = "iseecode-cpp-review-step";
const PARTIAL_KEY = "iseecode-cpp-review-partial";
const app = document.getElementById("app");
const store = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(k));
    } catch {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
  remove(k) {
    try {
      localStorage.removeItem(k);
    } catch {}
  },
};

const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};
const ms = (n) => (n == null ? "—" : n >= 1000 ? `${(n / 1000).toFixed(1)} s` : `${n} ms`);

const manifest = await (await fetch("manifest.json", { cache: "no-store" })).json();
const interrupted = store.get(STEP_KEY);
const previous = store.get(PARTIAL_KEY);

const rows = el("tbody");
const status = el("p", { className: "status", role: "status" });
const capSelect = el("select", { id: "cap" }, ...Object.entries(manifest.caps).map(([pages, c]) => el("option", { value: pages, textContent: `${c.mib} MiB` })));
const startButton = el("button", { textContent: "Start review" });
const stressButton = el("button", { textContent: "Compiler memory test", className: "secondary" });
const sendLink = el("p");
const totalMB = (Object.values(manifest.sizes).reduce((a, s) => a + (manifest.gzip ? s.gzip9 : s.bytes), 0) / 1e6).toFixed(1);

app.append(
  el("h1", { textContent: "C++ device review" }),
  el("p", { textContent: `${manifest.package}. Downloads about ${totalMB} MB from this computer the first time${manifest.gzip ? " (gzip)" : ""}. Keep this tab in front and the screen on until it says "Finished".` }),
  ...(interrupted ? [el("p", { className: "warning", textContent: `The previous attempt stopped during "${interrupted.step}" (started ${interrupted.at}). The tab was probably closed or reloaded by the browser. This is recorded in the next report.` })] : []),
  el("p", {}, el("label", { htmlFor: "cap", textContent: "Compiler memory maximum " }), capSelect),
  el("p", { className: "buttons" }, startButton, stressButton),
  el("p", { className: "note", textContent: "The compiler memory test fills the compiler's memory on purpose. Run it last; it may close the tab, which is itself a result." }),
  status,
  el("table", {}, el("thead", {}, el("tr", {}, el("th", { textContent: "Step" }), el("th", { textContent: "Result" }), el("th", { textContent: "Time" }))), rows),
  sendLink,
);
if (previous && previous.steps && previous.steps.length) {
  const resend = el("button", { textContent: "Send the previous partial report", className: "secondary" });
  resend.onclick = () => send({ ...previous, interruptedAt: interrupted || null, partial: true });
  app.insertBefore(el("p", {}, resend), status);
}

const report = {
  kind: "cpp-device-review",
  package: manifest.package,
  startedAt: new Date().toISOString(),
  previousAttemptInterrupted: interrupted || null,
  environment: {
    userAgent: navigator.userAgent,
    platform: navigator.userAgentData ? navigator.userAgentData.platform : navigator.platform,
    mobile: navigator.userAgentData ? navigator.userAgentData.mobile : null,
    deviceMemoryGiB: navigator.deviceMemory ?? null, // Chromium only, rounded
    cores: navigator.hardwareConcurrency ?? null,
    screen: `${screen.width}x${screen.height} @${devicePixelRatio}`,
    secureContext: isSecureContext,
    subtleCrypto: Boolean(globalThis.crypto && crypto.subtle),
    connection: navigator.connection ? navigator.connection.effectiveType : null,
  },
  limits: manifest.limits,
  gzip: manifest.gzip,
  steps: [],
  hiddenDuringRun: 0,
};
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") report.hiddenDuringRun += 1;
});

const heap = () => (performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null); // JS heap only, Chromium only

async function step(name, expect, fn) {
  store.set(STEP_KEY, { step: name, at: new Date().toISOString() });
  const row = el("tr", {}, el("td", { textContent: name }), el("td", { textContent: "running…" }), el("td"));
  rows.append(row);
  status.textContent = `${name}…`;
  const t = performance.now();
  let result;
  try {
    result = await fn();
  } catch (error) {
    result = { status: "error", message: String(error && error.message ? error.message : error) };
  }
  const wallMs = Math.round(performance.now() - t);
  const ok = expect(result);
  report.steps.push({ name, ok, wallMs, jsHeapMiB: heap(), ...result });
  store.set(PARTIAL_KEY, report);
  row.children[1].textContent = `${ok ? "as expected" : "UNEXPECTED"}: ${result.status}${result.detail ? ` — ${result.detail}` : ""}`;
  row.children[1].className = ok ? "ok" : "bad";
  row.children[2].textContent = ms(result.timeMs ?? wallMs);
  return result;
}

const brief = (r) => ({ status: r.status, phase: r.phase, exitCode: r.exitCode, message: r.message, stdout: (r.stdout || "").slice(0, 200), diagnostics: (r.diagnostics || "").split("\n")[0].slice(0, 200), timings: r.timings, totalMs: r.totalMs });
const OK_PROGRAM = '#include <iostream>\nint main() { std::cout << "ok" << std::endl; }\n';

let files = null;
let box = null;
let config = null;

async function load() {
  const cap = capSelect.value;
  config = { ...manifest.config, compilerMaxPages: Number(cap) };
  if (box) box.frame.remove(); // a repeated review starts from a new sandbox
  box = null;
  const arrived = [];
  const t = performance.now();
  files = await P.fetchToolchain(manifest.caps[cap].manifest, (name, bytes) => {
    arrived.push(name);
    status.textContent = `Downloading: ${arrived.length} of 6 files…`;
  });
  const fetchMs = Math.round(performance.now() - t);
  const started = P.startSandbox(files, config);
  const l = await started.loaded;
  box = started.box;
  const resources = performance.getEntriesByType("resource").filter((e) => e.name.includes(`/clang-${cap}/`) && e.startTime >= t - 1).map((e) => ({ name: e.name.split("/").pop(), transferSize: e.transferSize, encodedBodySize: e.encodedBodySize, decodedBodySize: e.decodedBodySize, durationMs: Math.round(e.duration) }));
  return { status: "loaded", capMiB: manifest.caps[cap].mib, fetchMs, prepareMs: l.loadMs, wasmCompileMs: l.compileMs, compilerStartMs: l.compilerStartMs, timeMs: fetchMs + l.loadMs, resources, subtleChecked: files.subtleChecked, detail: `download ${ms(fetchMs)}, prepare ${ms(l.loadMs)}` };
}

const run = async (source, extra) => brief(await P.buildAndRun(box, source, manifest.limits, extra));
const withTime = (r) => ({ ...r, timeMs: r.totalMs, detail: r.timings ? `compile ${ms(r.timings.compileMs)}${r.timings.runMs != null ? `, run ${ms(r.timings.runMs)}` : ""}` : r.message });
const recovered = async () => {
  const r = await run(OK_PROGRAM);
  return r.status === "succeeded" && r.stdout === "ok\n";
};

async function review() {
  startButton.disabled = stressButton.disabled = true;
  await step("Load the compiler (cold)", (r) => r.status === "loaded", load);
  for (const [name, { source, expected }] of Object.entries(manifest.programs)) {
    await step(`Compile and run: ${name}`, (r) => r.status === "succeeded" && (expected == null || r.stdout === expected), async () => {
      const r = withTime(await run(source));
      return { ...r, matchesGcc: expected == null ? "no reference" : r.stdout === expected };
    });
  }
  await step("Compile again (warm, 2 runs)", (r) => r.status === "succeeded", async () => {
    const a = await run(manifest.programs["functions (lesson, <iostream>)"].source);
    const b = await run(manifest.programs["functions (lesson, <iostream>)"].source);
    return { status: a.status === "succeeded" && b.status === "succeeded" ? "succeeded" : `${a.status}/${b.status}`, compileMs: [a.timings?.compileMs, b.timings?.compileMs], timeMs: b.totalMs, detail: `compile ${ms(a.timings?.compileMs)} and ${ms(b.timings?.compileMs)}` };
  });
  await step("Compile error has a line and column", (r) => r.status === "compile-error" && /main\.cpp:3:17/.test(r.diagnostics), async () => withTime(await run("#include <iostream>\nint main() {\n    int age = 45\n    std::cout << age;\n    return 0;\n}\n")));
  const recover = (label) => step(`Recovery after ${label}`, (r) => r.status === "succeeded", async () => ({ status: (await recovered()) ? "succeeded" : "failed" }));
  await step("Stop 300 ms into compiling", (r) => r.status === "cancelled", async () => withTime(await run(manifest.programs["functions (lesson, <iostream>)"].source, { cancelAfterMs: 300, cancelPhase: "compile" })));
  await recover("Stop while compiling");
  await step("Stop 300 ms into running", (r) => r.status === "cancelled", async () => withTime(await run('#include <iostream>\nint main() {\n    std::cout << "started" << std::endl;\n    volatile int x = 0;\n    while (true) { x++; }\n}\n', { cancelAfterMs: 300, cancelPhase: "run" })));
  await recover("Stop while running");
  await step("Endless loop stops at the 2 s limit", (r) => r.status === "timeout", async () => withTime(await run("int main() {\n    volatile int x = 0;\n    while (true) { x++; }\n}\n")));
  await recover("the time limit");
  await step("Program memory stops at 64 MiB", (r) => r.status === "memory", async () => withTime(await run("#include <cstring>\n#include <iostream>\nchar* keep[100000];\nint main() {\n    for (int i = 0;; i++) {\n        keep[i] = new char[1 << 20];\n        std::memset(keep[i], i, 1 << 20);\n    }\n}\n")));
  await recover("the memory limit");
  await step("Stop while loading (200 ms), then load again", (r) => r.status === "succeeded", async () => {
    const first = P.startSandbox(files, config);
    first.loaded.catch(() => {});
    await new Promise((resolve) => setTimeout(resolve, 200));
    first.box.frame.remove();
    const t = performance.now();
    box.frame.remove();
    const next = P.startSandbox(files, config);
    await next.loaded;
    box = next.box;
    const readyMs = Math.round(performance.now() - t);
    const ok = await recovered();
    return { status: ok ? "succeeded" : "failed", readyMs, timeMs: readyMs, detail: `new sandbox ready in ${ms(readyMs)}` };
  });
  await finish();
}

async function compilerMemory() {
  startButton.disabled = stressButton.disabled = true;
  if (!box) await step("Load the compiler (cold)", (r) => r.status === "loaded", load);
  const bomb = "#define A0 (x+x)\n" + Array.from({ length: 30 }, (_, i) => `#define A${i + 1} (A${i}+A${i})`).join("\n") + "\nint main() { int x = 1; return A30; }\n";
  await step("Compiler memory fills up (expected: stopped, not a closed tab)", (r) => r.status === "compiler-crashed" || r.status === "compile-timeout", async () => withTime(await run(bomb)));
  await step("Recovery after the compiler memory test", (r) => r.status === "succeeded", async () => ({ status: (await recovered()) ? "succeeded" : "failed" }));
  await finish();
}

async function send(body) {
  try {
    const response = await fetch("report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const { saved } = await response.json();
    sendLink.textContent = `Report sent to the computer (${saved}).`;
    return true;
  } catch (error) {
    sendLink.textContent = `Couldn't send the report (${error.message}). Use "Download report" instead.`;
    return false;
  }
}

async function finish() {
  report.finishedAt = new Date().toISOString();
  report.lifecycle = box ? await P.stats(box) : null;
  store.remove(STEP_KEY);
  status.textContent = `Finished: ${report.steps.filter((s) => s.ok).length} of ${report.steps.length} steps as expected.`;
  const sent = await send(report);
  if (sent) store.remove(PARTIAL_KEY);
  const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
  sendLink.append(" ", el("a", { href: URL.createObjectURL(blob), download: "cpp-device-report.json", textContent: "Download report" }));
  startButton.disabled = stressButton.disabled = false;
}

startButton.onclick = () => review();
stressButton.onclick = () => compilerMemory();
window.deviceReview = { report, review, compilerMemory }; // for the desktop smoke check
