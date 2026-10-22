// Stage 7D: the vendored Python runtime, its memory limit, licences, limits,
// the sandbox document and result handling. Behaviour with the real runtime
// is tested in the browser (Tests/e2e/python-run*.spec.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PYODIDE_RUNTIME, PYTHON_RUN_LIMITS, PYTHON_RUN_STATUSES } from "../../ui/js/run/runtimeManifest.js";
import { readWasmMemoryLimits, setWasmMemoryMaximum } from "../../ui/js/run/wasmMemory.js";
import { buildPythonSandboxDocument } from "../../ui/js/run/pythonSandboxFrame.js";
import { PYTHON_DRIVER, pythonWorkerMain } from "../../ui/js/run/pythonSandboxWorker.js";
import { sanitizePythonResult } from "../../ui/js/run/pythonRunner.js";
import { describeResult, resultHints } from "../../ui/js/views/outputView.js";
import { getLanguage } from "../../ui/js/catalogues/index.js";

const root = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root));
const sha256 = (data) => createHash("sha256").update(data).digest("hex");
// The official pyodide.asm.wasm from pyodide@314.0.7 (npm, integrity-checked).
const OFFICIAL_WASM_SHA256 = "cc36e3cab04fdfc9a63ff13eb52eae2b911bf46c025cc7b281f394bd3de1d5e6";

test("vendored Python runtime files match their recorded SHA-256 and sizes, and the README records both hashes", () => {
  const readme = read("ui/vendor/pyodide/README.md").toString("utf8");
  for (const file of Object.values(PYODIDE_RUNTIME.files)) {
    const body = read(file.path);
    assert.equal(sha256(body), file.sha256, file.path);
    assert.equal(body.length, file.bytes, file.path);
    assert.ok(readme.includes(file.sha256), `README records ${file.path}`);
  }
  assert.ok(readme.includes(OFFICIAL_WASM_SHA256), "README records the official binary's hash");
  assert.equal(PYODIDE_RUNTIME.downloadBytes, Object.values(PYODIDE_RUNTIME.files).reduce((sum, f) => sum + f.bytes, 0));
});

test("the vendored binary differs from the official one only in its memory maximum: 64 MiB instead of 4 GiB", () => {
  const vendored = read(PYODIDE_RUNTIME.files.wasm.path);
  const limits = readWasmMemoryLimits(vendored);
  assert.deepEqual({ min: limits.min, max: limits.max, exported: limits.exported }, { min: 480, max: 1024, exported: true });
  assert.equal(limits.max, PYODIDE_RUNTIME.memory.maxPages);
  assert.equal(limits.max, PYTHON_RUN_LIMITS.memoryMaxPages);
  assert.equal(limits.min, PYODIDE_RUNTIME.memory.minPages);
  // Putting the original maximum back reproduces the official file exactly.
  const restored = setWasmMemoryMaximum(vendored, 65536);
  assert.equal(sha256(restored.bytes), OFFICIAL_WASM_SHA256);
  let differing = 0;
  for (let i = 0; i < vendored.length; i++) if (vendored[i] !== restored.bytes[i]) differing += 1;
  assert.equal(differing, 2);
  assert.ok(new WebAssembly.Module(vendored), "still a valid module");
  assert.ok(!WebAssembly.Module.imports(new WebAssembly.Module(vendored)).some((e) => e.kind === "memory"));
});

test("the memory check refuses anything unexpected", () => {
  const header = [0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00];
  const module = (...sections) => new Uint8Array([...header, ...sections.flat()]);
  const memory = (...entries) => [0x05, 1 + entries.flat().length, entries.length, ...entries.flat()];
  assert.deepEqual(readWasmMemoryLimits(module(memory([0x01, 0x01, 0x02]))), { min: 1, max: 2, maxOffset: 13, maxWidth: 1, exported: false });
  assert.throws(() => readWasmMemoryLimits(module(memory([0x00, 0x01]))), /plain 32-bit memory with a maximum/);
  assert.throws(() => readWasmMemoryLimits(module(memory([0x03, 0x01, 0x02]))), /plain 32-bit memory with a maximum/); // shared
  assert.throws(() => readWasmMemoryLimits(module(memory([0x01, 0x01, 0x02], [0x01, 0x01, 0x02]))), /exactly one memory/);
  assert.throws(() => readWasmMemoryLimits(module()), /exactly one memory/);
  assert.throws(() => readWasmMemoryLimits(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9])), /not a WebAssembly binary/);
  assert.throws(() => readWasmMemoryLimits(read(PYODIDE_RUNTIME.files.wasm.path).subarray(0, 20000)), /end of the file|past the end/);
  // QuickJS imports its memory, so this check would refuse it.
  assert.throws(() => readWasmMemoryLimits(read("ui/vendor/quickjs/quickjs.wasm")), /imports a memory/);
  assert.throws(() => setWasmMemoryMaximum(read(PYODIDE_RUNTIME.files.wasm.path), 100), /below the declared minimum/);
});

test("licence notices for every component in the runtime are shipped", () => {
  const notices = read("ui/vendor/pyodide/NOTICES.md").toString("utf8");
  const expected = {
    "pyodide-LICENSE.txt": /Mozilla Public License Version 2\.0/,
    "hiwire-LICENSE.txt": /Mozilla Public License Version 2\.0/,
    "cpython-LICENSE.txt": /PYTHON SOFTWARE FOUNDATION LICENSE VERSION 2/,
    "cpython-license.rst": /Licenses and Acknowledgements for Incorporated Software/,
    "emscripten-LICENSE.txt": /University of Illinois\/NCSA Open Source License/,
    "musl-COPYRIGHT.txt": /musl as a whole is licensed under the following standard MIT license/,
    "libcxx-LICENSE.txt": /Apache License/,
    "libcxxabi-LICENSE.txt": /Apache License/,
    "compiler-rt-LICENSE.txt": /Apache License/,
    "libffi-LICENSE.txt": /libffi - Copyright \(c\) 1996-2022/,
    "zstd-LICENSE.txt": /BSD License/,
    "xz-COPYING.txt": /liblzma is in the public domain/,
    "zlib-LICENSE.txt": /Jean-loup Gailly and Mark Adler/,
    "bzip2-LICENSE.txt": /Julian R Seward/,
  };
  for (const [file, pattern] of Object.entries(expected)) {
    const text = read(`ui/vendor/pyodide/licenses/${file}`).toString("utf8");
    assert.match(text, pattern, file);
    assert.ok(notices.includes(file), `NOTICES.md lists ${file}`);
    assert.ok(notices.includes(sha256(text)), `NOTICES.md records the hash of ${file}`);
  }
  for (const component of ["SQLite", "dlmalloc", "mimalloc", "HACL*", "libmpdec", "expat"]) assert.ok(notices.includes(component), component);
});

test("Python limits match the approved design", () => {
  assert.equal(PYTHON_RUN_LIMITS.deadlineMs, 2000);
  assert.equal(PYTHON_RUN_LIMITS.memoryMaxPages * 65536, 64 * 1024 * 1024);
  assert.equal(PYTHON_RUN_LIMITS.outputBytes, 64 * 1024);
  assert.ok(PYTHON_RUN_LIMITS.parentGraceMs > 0);
  assert.ok(PYTHON_RUN_LIMITS.startTimeoutMs > 0 && PYTHON_RUN_LIMITS.startTimeoutMs <= 60000);
  assert.ok(PYTHON_RUN_LIMITS.downloadTimeoutMs > 0 && PYTHON_RUN_LIMITS.downloadTimeoutMs <= 300000);
  assert.equal(getLanguage("python").capabilities.run, PYODIDE_RUNTIME);
  assert.equal(getLanguage("cpp").capabilities.run, null);
});

test("the Python sandbox document: the same strict policy, no eval, one script, no packages", () => {
  const html = buildPythonSandboxDocument({ token: "t0k3n", nonce: "abc", limits: PYTHON_RUN_LIMITS, memory: PYODIDE_RUNTIME.memory, lockInfo: PYODIDE_RUNTIME.lockInfo });
  assert.ok(html.includes("default-src 'none'; script-src 'nonce-abc' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'"));
  assert.doesNotMatch(html, /'unsafe-eval'|unsafe-inline|allow-same-origin/);
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
  assert.match(html, /packages\\+":\{\}/, "the package lock has no packages");
  assert.ok(html.includes('"token":"t0k3n"'));
});

test("the Python driver handles input, exit and errors without inventing values", () => {
  // Stage 8C: Python's own input() and sys.stdin, reading file descriptor 0,
  // which the worker serves from the program input; nothing replaces them.
  assert.doesNotMatch(PYTHON_DRIVER, /_InputNotSupported|builtins\.input\s*=|_NoInput/);
  assert.match(PYTHON_DRIVER, /_streams = \(sys\.stdout, sys\.stderr, sys\.stdin\)/);
  assert.doesNotMatch(PYTHON_DRIVER, /return ""|return None\s*$/m);
  const worker = pythonWorkerMain.toString();
  assert.match(worker, /setStdin\(\{\s*isatty: false,/);
  assert.match(worker, /typeof m\.input !== "string"/);
  assert.doesNotMatch(worker, /stdin: \(\) =>/);
  // INTERACTIVE-INPUT: an answered read suspends through run_sync (JSPI) on
  // an answer for this run and request only; no input() replacement, no
  // replay, and end of input is None (EOF), not a made-up line.
  assert.match(PYTHON_DRIVER, /self\._run_sync\(self\._ask\(\)\)/);
  assert.match(PYTHON_DRIVER, /if can_run_sync\(\):/);
  assert.match(worker, /runPython\.callPromising\(source, ask\)/);
  assert.match(worker, /m\.runId !== out\.runId \|\| m\.requestId !== waiting\.requestId/);
  assert.match(worker, /waiting\.resolve\(m\.end === true \? undefined : `\$\{m\.text\}\\n`\)/);
});

test("Stage 7D.1: independence comes from a fresh interpreter per run, not from undoing changes", () => {
  // No list of things to reset: the interpreter that ran a program is never used again.
  assert.doesNotMatch(PYTHON_DRIVER, /_reset|_baseline|_wipe|rmtree|os\.chdir/);
  // The worker accepts one program only; the frame replaces it after every result.
  const worker = pythonWorkerMain.toString();
  assert.match(worker, /\|\| used\) return;\s*used = true;/);
  assert.doesNotMatch(worker, /recycle/);
  // The result is reported with json.dumps kept from before learner code.
  assert.match(PYTHON_DRIVER, /_dumps = json\.dumps/);
  assert.match(PYTHON_DRIVER, /return _dumps\(/);
});

test("Python results are shape-checked; each status has its own wording", () => {
  assert.equal(sanitizePythonResult({ status: "pwned" }), null);
  assert.deepEqual(sanitizePythonResult({ status: "runtime", failure: { category: "runtime", name: "NameError", message: "x".repeat(900), location: { line: 3 } }, durationMs: 4.6, preparing: "yes" }), {
    status: "runtime",
    failure: { category: "runtime", name: "NameError", message: "x".repeat(500), location: { line: 3, column: null } },
    durationMs: 5,
    engineMemoryBytes: null,
    preparing: false,
  });
  for (const status of PYTHON_RUN_STATUSES) assert.ok(sanitizePythonResult({ status }), status);
  const base = { output: [], limits: PYTHON_RUN_LIMITS, runtime: PYODIDE_RUNTIME, failure: null };
  const texts = PYTHON_RUN_STATUSES.map((status) => describeResult({ ...base, status, failure: { message: "m", name: "E" } }));
  assert.equal(new Set(texts).size, PYTHON_RUN_STATUSES.length);
  assert.equal(describeResult({ ...base, status: "memory" }), "Stopped: the program used more memory than Run allows (64 MB for the Python engine).");
  assert.equal(describeResult({ ...base, status: "runtime", failure: { name: "NameError", message: "name 'x' is not defined", location: { line: 2 } } }), "NameError on line 2: name 'x' is not defined");
  assert.ok(!PYTHON_RUN_STATUSES.includes("input-unsupported"));
  assert.equal(describeResult({ ...base, status: "input-refused", failure: { message: "the program input is larger than 64 KiB (65536 bytes)" } }), "Not run: the program input is larger than 64 KiB (65536 bytes).");
  assert.match(resultHints({ ...base, status: "runtime", failure: { name: "EOFError", message: "EOF when reading a line" } })[0], /more input than the Program input box holds/);
  assert.match(resultHints({ ...base, status: "runtime", failure: { name: "ModuleNotFoundError", message: "No module named 'numpy'" } })[0], /standard library only/);
});
