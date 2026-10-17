// Stage 7B: the vendored runtime, its limits, the sandbox document and the
// result handling. Behaviour with the real runtime is tested in the browser
// (Tests/e2e/run.spec.mjs, Tests/e2e/run-limits.spec.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { QUICKJS_RUNTIME, RUN_LIMITS, RUN_STATUSES } from "../../ui/js/run/runtimeManifest.js";
import { buildSandboxDocument, sandboxPolicy } from "../../ui/js/run/sandboxFrame.js";
import { guestConsole } from "../../ui/js/run/guestConsole.js";
const GUEST_CONSOLE = guestConsole(RUN_LIMITS.outputBytes + 1);
import { sanitizeResult } from "../../ui/js/run/javascriptRunner.js";
import { describeResult, resultHints } from "../../ui/js/views/outputView.js";

const root = new URL("../../", import.meta.url);
const sha256 = (path) => createHash("sha256").update(readFileSync(new URL(path, root))).digest("hex");

test("vendored runtime files match their recorded SHA-256 and size limits", () => {
  for (const file of Object.values(QUICKJS_RUNTIME.files)) {
    assert.equal(sha256(file.path), file.sha256, file.path);
    assert.ok(readFileSync(new URL(file.path, root)).length <= file.maxBytes, file.path);
  }
  const readme = readFileSync(new URL("ui/vendor/quickjs/README.md", root), "utf8");
  for (const file of Object.values(QUICKJS_RUNTIME.files)) assert.ok(readme.includes(file.sha256), `README records ${file.path}`);
  assert.ok(readme.includes(sha256("ui/vendor/quickjs/LICENSE")), "README records the licence checksum");
});

test("the licence notices for quickjs-emscripten and QuickJS are shipped", () => {
  const licence = readFileSync(new URL("ui/vendor/quickjs/LICENSE", root), "utf8");
  assert.match(licence, /quickjs-emscripten copyright \(c\) 2019-2024 Jake Teton-Landis/);
  assert.match(licence, /Copyright \(c\) 2017-2021 Fabrice Bellard/);
  assert.match(licence, /Copyright \(c\) 2017-2021 Charlie Gordon/);
  assert.match(licence, /MIT License/);
});

test("limits match the owner's targets (stack lowered to a demonstrated stable value)", () => {
  assert.equal(RUN_LIMITS.deadlineMs, 2000);
  assert.equal(RUN_LIMITS.memoryMaxPages * 65536, 32 * 1024 * 1024);
  assert.equal(RUN_LIMITS.allocatorBytes, 32 * 1024 * 1024);
  assert.ok(RUN_LIMITS.stackBytes <= 256 * 1024 && RUN_LIMITS.stackBytes >= 64 * 1024);
  assert.equal(RUN_LIMITS.outputBytes, 64 * 1024);
  assert.ok(RUN_LIMITS.watchdogGraceMs > 0 && RUN_LIMITS.parentGraceMs > RUN_LIMITS.watchdogGraceMs);
  assert.ok(RUN_LIMITS.loadTimeoutMs > 0 && RUN_LIMITS.loadTimeoutMs <= 30000);
});

test("the sandbox document: strict policy, nonce'd script, no network, no same-origin", () => {
  const policy = sandboxPolicy("abc");
  for (const directive of ["default-src 'none'", "script-src 'nonce-abc' blob: 'wasm-unsafe-eval'", "worker-src blob:", "connect-src 'none'", "base-uri 'none'", "form-action 'none'"]) {
    assert.ok(policy.includes(directive), directive);
  }
  assert.doesNotMatch(policy, /unsafe-inline|'unsafe-eval'|\*/);
  const html = buildSandboxDocument({ token: "t0k3n", nonce: "abc", limits: RUN_LIMITS });
  assert.equal((html.match(/<\/script>/g) || []).length, 1, "only the closing tag of the single inline script");
  assert.match(html, /<script nonce="abc">/);
  assert.match(html, /http-equiv="Content-Security-Policy"/);
  assert.doesNotMatch(html, /allow-same-origin/);
  assert.ok(html.includes('"token":"t0k3n"'));
});

test("the guest console is valid JavaScript that removes its host bridge", () => {
  assert.doesNotThrow(() => new Function(GUEST_CONSOLE));
  assert.match(GUEST_CONSOLE, /delete globalThis\.__iseecode_emit;\s*$/);
  assert.doesNotMatch(GUEST_CONSOLE, /\.toJSON\(|JSON\.stringify|\.toString\(\)/, "never calls learner hooks");
});

test("results from the sandbox are shape-checked; anything unexpected is dropped", () => {
  assert.equal(sanitizeResult(null), null);
  assert.equal(sanitizeResult({ status: "pwned" }), null);
  assert.deepEqual(sanitizeResult({ status: "runtime", failure: { category: "runtime", name: "ReferenceError", message: "x".repeat(2000), location: { line: 2, column: 9 } }, durationMs: 12.4, extra: "<script>" }), {
    status: "runtime",
    failure: { category: "runtime", name: "ReferenceError", message: "x".repeat(500), location: { line: 2, column: 9 } },
    pendingJobs: false,
    durationMs: 12,
    engineMemoryBytes: null,
  });
  assert.equal(sanitizeResult({ status: "syntax", failure: { message: "m", location: { line: -1 } } }).failure.location, null);
  assert.equal(sanitizeResult({ status: "succeeded", durationMs: "soon" }).durationMs, null);
  for (const status of RUN_STATUSES) assert.ok(sanitizeResult({ status }), status);
});

test("each status has its own plain wording; hints explain unsupported features", () => {
  const base = { output: [], limits: RUN_LIMITS, runtime: QUICKJS_RUNTIME, failure: null };
  const texts = RUN_STATUSES.map((status) => describeResult({ ...base, status, failure: { message: "m", name: "E" } }));
  assert.equal(new Set(texts).size, RUN_STATUSES.length);
  assert.equal(describeResult({ ...base, status: "memory" }), "Stopped: the program used more memory than Run allows (32 MB for the JavaScript engine).");
  assert.equal(describeResult({ ...base, status: "timeout" }), "Stopped: the program ran for more than 2 seconds. Check for a loop that never ends.");
  assert.match(resultHints({ ...base, status: "runtime", failure: { name: "ReferenceError", message: "'document' is not defined" } })[0], /^document isn't available here/);
  assert.deepEqual(resultHints({ ...base, status: "runtime", failure: { name: "ReferenceError", message: "'total' is not defined" } }), []);
  assert.match(resultHints({ ...base, status: "syntax", failure: { message: "unexpected token" } }, 'import x from "y";')[0], /Modules/);
  assert.match(resultHints({ ...base, status: "succeeded", pendingJobs: true })[0], /Promise callbacks/);
});
