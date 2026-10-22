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
  // Takes program input (standard input) given before the run (Stage 8C).
  stdin: true,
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
// - inputBytes: largest program input (standard input given before the run),
//   in UTF-8 bytes; checked by the application and again by the frame. In an
//   interactive run (INTERACTIVE-INPUT) it is the budget for all the answers
//   together (each answer's UTF-8 bytes plus its line break).
// - inputIdleMs: in an interactive run, how long a question may wait for an
//   answer before the run is stopped (status "input-timeout"). Waiting
//   doesn't count towards deadlineMs; the execution time used before and
//   between questions does, in total.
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
  inputBytes: 64 * 1024,
  inputIdleMs: 10 * 60 * 1000,
};

export const PYTHON_RUN_STATUSES = ["succeeded", "syntax", "runtime", "timeout", "memory", "stack", "output-limit", "cancelled", "sandbox-violation", "input-refused", "input-timeout", "load-failure", "internal-error"];

// Whether this browser can pause a running Python program for an answer:
// WebAssembly JavaScript Promise Integration (JSPI). Without it, Python reads
// only input given before the run (INTERACTIVE-INPUT).
export const interactiveInputSupported = () => typeof WebAssembly === "object" && typeof WebAssembly.Suspending === "function" && typeof WebAssembly.promising === "function";

// --- C# (Stage 8B) -------------------------------------------------------------
// The vendored C# runtime: the .NET 10.0.13 browser runtime (Mono compiled to
// WebAssembly), the whole .NET framework, Roslyn 5.9.0 (the C# compiler) and
// the .NET 10 reference assemblies, built by scripts/vendor-dotnet.mjs from
// signed NuGet packages with pinned hashes. Provenance and licences:
// ui/vendor/dotnet/README.md. The file list and each file's SHA-256 are in
// manifest.json, whose own SHA-256 is recorded here, so every file is checked
// against a value anchored in the application's code.
export const DOTNET_RUNTIME = {
  id: "dotnet",
  label: ".NET",
  version: ".NET 10.0.13",
  compiler: "Roslyn 5.9.0",
  language: "C# 14",
  // Takes program input (standard input) given before the run (Stage 8C).
  stdin: true,
  manifest: { path: "ui/vendor/dotnet/manifest.json", sha256: "5f8e686a2984ac423fcbe647afd69c3914da7f42c1ceb6c4089b8a6850c1df6a", bytes: 61647 },
  // Total download on the first C# run, in bytes, before any compression
  // the server applies (shown to learners before it starts).
  downloadBytes: 39914344 + 61647,
  // The memory limits declared by the vendored (unmodified) runtime binary,
  // checked by the sandbox frame before it writes each worker's own maximum.
  native: { minPages: 512, maxPages: 32768 },
};

// What each C# limit controls (see docs/product/EXECUTION.md):
// - compileDeadlineMs: the frame terminates the compiler worker if compiling
//   one program takes longer (the compiler is then replaced).
// - runDeadlineMs: the frame terminates the program worker this long after
//   handing it the compiled program (loading it counts).
// - parentGraceMs: the application removes the whole frame if the frame
//   doesn't answer within a phase's deadline + this grace.
// - downloadTimeoutMs, startTimeoutMs: fetching and checking the files;
//   starting a runtime in a new worker.
// - compilerMaxPages, programMaxPages: the WebAssembly memory maximum the
//   frame writes into each worker's copy of the runtime binary (64 KiB
//   pages: 8192 = 512 MiB for Roslyn, 2048 = 128 MiB for a program). They
//   bound the runtime's heap, not the browser's total memory for a worker.
// - outputBytes: combined stdout and stderr, in UTF-8 bytes, counted by the frame.
// - chunkChars: largest output message; resultChars: largest compile or run
//   reply; diagnostics: most compiler messages kept; imageBytes: largest
//   compiled program accepted.
// - inputBytes: largest program input (standard input given before the run),
//   in UTF-8 bytes; checked by the application and again by the frame.
export const CSHARP_RUN_LIMITS = {
  compileDeadlineMs: 20000,
  runDeadlineMs: 2000,
  parentGraceMs: 3000,
  downloadTimeoutMs: 300000,
  startTimeoutMs: 30000,
  compilerMaxPages: 8192,
  programMaxPages: 2048,
  outputBytes: 64 * 1024,
  sourceChars: 100000,
  chunkChars: 16384,
  resultChars: 256 * 1024,
  diagnostics: 50,
  imageBytes: 8 * 1024 * 1024,
  inputBytes: 64 * 1024,
};

export const CSHARP_RUN_STATUSES = ["succeeded", "exit-code", "compile-error", "exception", "exited", "ended", "timeout", "compiler-failure", "too-large", "output-limit", "cancelled", "sandbox-violation", "input-refused", "load-failure", "internal-error"];
