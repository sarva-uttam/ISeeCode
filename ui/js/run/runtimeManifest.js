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
