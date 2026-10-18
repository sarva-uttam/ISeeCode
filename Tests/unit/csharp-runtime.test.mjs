// Stage 8B: the C# runner's static parts (vendored files, manifest anchor,
// sandbox document, result checks). Running C# is tested in the browser with
// the real runtime (Tests/e2e/csharp-run*.spec.mjs).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { CSHARP_RUN_LIMITS, CSHARP_RUN_STATUSES, DOTNET_RUNTIME } from "../../ui/js/run/runtimeManifest.js";
import { buildCSharpSandboxDocument } from "../../ui/js/run/csharpSandboxFrame.js";
import { sanitizeCSharpResult } from "../../ui/js/run/csharpRunner.js";
import { readWasmMemoryLimits } from "../../ui/js/run/wasmMemory.js";
import { getLanguage } from "../../ui/js/catalogues/index.js";

const ROOT = new URL("../../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT));
const sha256 = (b) => createHash("sha256").update(b).digest("hex");

test("the C# manifest matches the hash and size recorded in the application", () => {
  const bytes = read(DOTNET_RUNTIME.manifest.path);
  assert.equal(bytes.length, DOTNET_RUNTIME.manifest.bytes);
  assert.equal(sha256(bytes), DOTNET_RUNTIME.manifest.sha256);
});

test("every vendored C# runtime file matches the manifest, and nothing else is shipped", () => {
  const manifest = JSON.parse(read(DOTNET_RUNTIME.manifest.path));
  let total = 0;
  for (const file of manifest.framework) {
    const bytes = read(file.path);
    assert.equal(bytes.length, file.bytes, file.path);
    assert.equal(sha256(bytes), file.sha256, file.path);
    total += bytes.length;
  }
  const refs = read(manifest.references.path);
  assert.equal(refs.length, manifest.references.bytes);
  assert.equal(sha256(refs), manifest.references.sha256);
  total += refs.length;
  assert.equal(total, manifest.totalBytes);
  assert.equal(DOTNET_RUNTIME.downloadBytes, manifest.totalBytes + DOTNET_RUNTIME.manifest.bytes);
  const listed = new Set(manifest.framework.map((f) => f.name));
  assert.deepEqual(readdirSync(new URL("ui/vendor/dotnet/framework/", ROOT)).sort(), [...listed].sort());
  // No leading underscore anywhere: Jekyll (GitHub Pages) drops such folders.
  for (const file of manifest.framework) assert.doesNotMatch(file.path, /\/_/);
  // The reference index covers the file exactly, in order, with no gaps.
  let offset = 0;
  for (const entry of manifest.references.entries) {
    assert.equal(entry.offset, offset);
    offset += entry.bytes;
  }
  assert.equal(offset, refs.length);
  assert.ok(manifest.references.entries.some((e) => e.name === "System.Console.dll"));
  assert.ok(manifest.references.entries.some((e) => e.name === "System.Runtime.dll"));
});

test("the vendored runtime binary declares the limits the frame checks before writing its own", () => {
  const manifest = JSON.parse(read(DOTNET_RUNTIME.manifest.path));
  const limits = readWasmMemoryLimits(read(`ui/vendor/dotnet/framework/${manifest.nativeName}`));
  assert.equal(limits.min, DOTNET_RUNTIME.native.minPages);
  assert.equal(limits.max, DOTNET_RUNTIME.native.maxPages);
  assert.equal(limits.exported, true);
  assert.ok(CSHARP_RUN_LIMITS.compilerMaxPages > limits.min && CSHARP_RUN_LIMITS.programMaxPages > limits.min);
});

test("the C# licence and notice files are shipped with the runtime", () => {
  for (const name of ["dotnet-runtime-LICENSE.TXT", "dotnet-runtime-THIRD-PARTY-NOTICES.TXT", "dotnet-webassembly-pack-THIRD-PARTY-NOTICES.TXT", "dotnet-reference-pack-LICENSE.TXT", "dotnet-reference-pack-THIRD-PARTY-NOTICES.TXT", "roslyn-License.txt", "roslyn-csharp-ThirdPartyNotices.rtf", "roslyn-common-ThirdPartyNotices.rtf"]) {
    assert.ok(statSync(new URL(`ui/vendor/dotnet/licenses/${name}`, ROOT)).size > 500, name);
  }
  assert.match(read("ui/vendor/dotnet/licenses/dotnet-runtime-LICENSE.TXT").toString(), /The MIT License/);
  assert.match(read("ui/vendor/dotnet/licenses/roslyn-License.txt").toString(), /MIT License/);
});

test("C# limits match the demonstrated design", () => {
  assert.equal(CSHARP_RUN_LIMITS.compileDeadlineMs, 20000);
  assert.equal(CSHARP_RUN_LIMITS.runDeadlineMs, 2000);
  assert.equal(CSHARP_RUN_LIMITS.compilerMaxPages * 65536, 512 * 1024 * 1024);
  assert.equal(CSHARP_RUN_LIMITS.programMaxPages * 65536, 128 * 1024 * 1024);
  assert.equal(CSHARP_RUN_LIMITS.outputBytes, 64 * 1024);
  assert.equal(getLanguage("csharp").capabilities.run, DOTNET_RUNTIME);
  assert.equal(getLanguage("cpp").capabilities.run, null);
});

test("the C# sandbox document: the same strict policy, no eval, one script", () => {
  const html = buildCSharpSandboxDocument({ token: "t0k3n", nonce: "abc", limits: CSHARP_RUN_LIMITS, runtime: DOTNET_RUNTIME });
  assert.ok(html.includes("default-src 'none'; script-src 'nonce-abc' blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'"));
  assert.doesNotMatch(html, /'unsafe-eval'|unsafe-inline|allow-same-origin/);
  assert.equal((html.match(/<\/script>/g) || []).length, 1);
  assert.ok(html.includes('"token":"t0k3n"'));
});

test("C# results from the port are shape-checked", () => {
  assert.equal(sanitizeCSharpResult({ status: "made-up" }), null);
  assert.equal(sanitizeCSharpResult(null), null);
  for (const status of CSHARP_RUN_STATUSES) assert.equal(sanitizeCSharpResult({ status }).status, status);
  const r = sanitizeCSharpResult({
    status: "compile-error",
    diagnostics: [
      { id: "CS1002", severity: "error", line: 2, column: 13, message: "; expected" },
      { id: "<img>", severity: "error", line: 1, message: "bad id" },
      { id: "CS5001", severity: "error", line: -1, column: 4, message: "no Main" },
      "junk",
    ],
    timings: { compileMs: 12.6, runMs: "x" },
  });
  assert.deepEqual(r.diagnostics, [
    { id: "CS1002", severity: "error", line: 2, column: 13, message: "; expected" },
    { id: "CS5001", severity: "error", line: null, column: null, message: "no Main" },
  ]);
  assert.equal(r.compileMs, 13);
  assert.equal(r.durationMs, null);
  const e = sanitizeCSharpResult({ status: "exception", failure: { category: "runtime", name: "System.Exception", message: "m".repeat(2000), frames: ["at A", 3] } });
  assert.equal(e.failure.message.length, 500);
  assert.deepEqual(e.failure.frames, ["at A", "3"]);
});
