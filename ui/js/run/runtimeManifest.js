// The vendored JavaScript runtime and the limits every run uses.
// Provenance and the update procedure: ui/vendor/quickjs/README.md and
// scripts/vendor-quickjs.sh. A file whose SHA-256 doesn't match is refused.

export const QUICKJS_RUNTIME = {
  id: "quickjs",
  label: "QuickJS",
  version: "quickjs-emscripten 0.32.0",
  build: "release-sync",
  files: {
    loader: { path: "ui/vendor/quickjs/quickjs-runtime.js", sha256: "1f980a9e03adac5ea0a7bea4f0d21e9d3a39f3c7ee4e1cc6bfeaebee19bf9818", maxBytes: 200 * 1024 },
    wasm: { path: "ui/vendor/quickjs/quickjs.wasm", sha256: "105c3bed22d457e43e3d1c3c1c6959fda62a8fe06f0fc8a985303c3a2be72232", maxBytes: 1024 * 1024 },
  },
};

// What each limit controls (see docs/product/EXECUTION.md):
// - deadlineMs: the guest interrupt handler stops the program after this
//   much execution time (checked by QuickJS as the program runs).
// - watchdogGraceMs: the sandbox frame terminates the worker if no result
//   arrives within deadline + grace, even if the interrupt can't run.
// - parentGraceMs: the application removes the whole sandbox frame if the
//   frame itself doesn't answer within deadline + this grace.
// - memoryMaxPages: hard maximum of the engine's WebAssembly memory
//   (64 KiB pages; 512 = 32 MiB). It bounds the guest runtime's heap, stack
//   and engine data, not the browser's total memory for the page or worker.
// - allocatorBytes: QuickJS's own allocation limit, an earlier, softer
//   signal (its accounting undercounts and excludes typed-array storage).
// - stackBytes: QuickJS's guest stack limit (deep recursion). In Chromium,
//   256 KiB let the browser's own WebAssembly stack overflow first, and
//   160 KiB still did once the engine's code was optimised; 128 KiB failed
//   cleanly in every run (about 740 nested calls). If the browser's stack
//   still overflows first, the run is reported as a stack limit and the
//   worker is replaced.
// - outputBytes: combined stdout and stderr, in UTF-8 bytes.
export const RUN_LIMITS = {
  deadlineMs: 2000,
  watchdogGraceMs: 1000,
  parentGraceMs: 3000,
  loadTimeoutMs: 20000,
  memoryInitialPages: 256,
  memoryMaxPages: 512,
  allocatorBytes: 32 * 1024 * 1024,
  stackBytes: 128 * 1024,
  outputBytes: 64 * 1024,
  sourceChars: 100000,
  chunkChars: 16384,
};

export const RUN_STATUSES = ["succeeded", "syntax", "runtime", "timeout", "memory", "stack", "output-limit", "cancelled", "load-failure", "internal-error"];

// --- Python (Stage 7D) -------------------------------------------------------
// The vendored Python runtime: Pyodide 314.0.7 (CPython 3.14.2 compiled to
// WebAssembly). Provenance, licences and the update procedure:
// ui/vendor/pyodide/README.md and scripts/vendor-pyodide.mjs. The WebAssembly
// file is the official one with its memory maximum lowered to 64 MiB when it
// was vendored (2 bytes differ); both hashes are recorded in the README.
export const PYODIDE_RUNTIME = {
  id: "pyodide",
  label: "Pyodide",
  version: "Pyodide 314.0.7",
  python: "CPython 3.14.2",
  // Total download on the first Python run, in bytes (shown to learners).
  downloadBytes: 1615343 + 9598218 + 2545637,
  files: {
    loader: { path: "ui/vendor/pyodide/pyodide-runtime.js", sha256: "e0f8729c8ec649dcb436713144ca3b2aba1833f780214b184d40deb242bd2c79", bytes: 1615343 },
    wasm: { path: "ui/vendor/pyodide/pyodide-capped.asm.wasm", sha256: "32d1514e3fa8275b0f1cc94d0964ddac592480f5392e9e2fb0faa9be94924cfc", bytes: 9598218 },
    stdlib: { path: "ui/vendor/pyodide/python_stdlib.zip", sha256: "fa1957e5777068fc4f7437f96d860ae2fbe9c19732ba06c84e004ec16dd7dd7a", bytes: 2545637 },
  },
  // What the sandbox frame requires of the WebAssembly memory before it
  // compiles the binary (64 KiB pages). Anything else is refused.
  memory: { minPages: 480, maxPages: 1024 },
  // Pyodide needs a package lock; Run gives it one with no packages, so
  // nothing can be installed (the network is blocked as well).
  lockInfo: { abi_version: "2026_0", arch: "wasm32", platform: "emscripten_5_0_3", python: "3.14.2" },
};

// What each Python limit controls (see docs/product/EXECUTION.md):
// - deadlineMs: the sandbox frame terminates the Python worker this long
//   after sending the program (no cooperative interrupt: Pyodide's needs
//   SharedArrayBuffer, which this static hosting can't enable).
// - parentGraceMs: the application removes the whole frame if the frame
//   doesn't answer within deadline + this grace.
// - downloadTimeoutMs: fetching and checking the runtime files.
// - startTimeoutMs: starting the interpreter in a new worker (first load and
//   every restart), enforced by the frame and, with parentGraceMs, by the app.
// - memoryMaxPages: the WebAssembly memory maximum declared in the vendored
//   binary (64 KiB pages; 1024 = 64 MiB). It bounds the Python engine's
//   memory, not the browser's total memory for the page or the worker.
// - outputBytes: combined stdout and stderr, in UTF-8 bytes.
// - chunkChars: largest output message; flushMs: how often output is sent
//   while a program runs.
export const PYTHON_RUN_LIMITS = {
  deadlineMs: 2000,
  parentGraceMs: 3000,
  downloadTimeoutMs: 120000,
  startTimeoutMs: 30000,
  memoryMaxPages: 1024,
  outputBytes: 64 * 1024,
  sourceChars: 100000,
  chunkChars: 16384,
  flushMs: 50,
};

export const PYTHON_RUN_STATUSES = ["succeeded", "syntax", "runtime", "input-unsupported", "timeout", "memory", "stack", "output-limit", "cancelled", "sandbox-violation", "load-failure", "internal-error"];
