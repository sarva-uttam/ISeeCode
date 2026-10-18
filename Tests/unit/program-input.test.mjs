// Stage 8C: program input checks, the runner contract and the wording.
import test from "node:test";
import assert from "node:assert/strict";
import { checkProgramInput, refusedInput, PROGRAM_INPUT_MAX_BYTES } from "../../ui/js/run/programInput.js";
import { CSHARP_RUN_LIMITS, CSHARP_RUN_STATUSES, DOTNET_RUNTIME, PYODIDE_RUNTIME, PYTHON_RUN_LIMITS, PYTHON_RUN_STATUSES, QUICKJS_RUNTIME } from "../../ui/js/run/runtimeManifest.js";
import { pythonFrameMain } from "../../ui/js/run/pythonSandboxFrame.js";
import { csharpFrameMain } from "../../ui/js/run/csharpSandboxFrame.js";
import { csharpWorkerMain } from "../../ui/js/run/csharpSandboxWorker.js";
import { sanitizeCSharpResult } from "../../ui/js/run/csharpRunner.js";
import { describeInput, describeResult, resultHints } from "../../ui/js/views/outputView.js";
import { getLanguage, runAvailability } from "../../ui/js/catalogues/index.js";
import { readFileSync } from "node:fs";

test("the limit is 64 KiB measured in UTF-8 bytes, not characters", () => {
  assert.equal(PROGRAM_INPUT_MAX_BYTES, 65536);
  assert.equal(PYTHON_RUN_LIMITS.inputBytes, 65536);
  assert.equal(CSHARP_RUN_LIMITS.inputBytes, 65536);
  assert.deepEqual(checkProgramInput(""), { ok: true, bytes: 0, reason: null });
  assert.deepEqual(checkProgramInput("a".repeat(65536)), { ok: true, bytes: 65536, reason: null });
  assert.equal(checkProgramInput("a".repeat(65537)).reason, "too-large");
  // é is 2 bytes, 😀 is 4 (two UTF-16 units): the byte count decides.
  assert.deepEqual(checkProgramInput("é".repeat(32768)), { ok: true, bytes: 65536, reason: null });
  assert.equal(checkProgramInput("é".repeat(32768) + "a").reason, "too-large");
  assert.equal(checkProgramInput("😀".repeat(16384)).ok, true);
  assert.equal(checkProgramInput("😀".repeat(16384) + "a").reason, "too-large");
  // A lone surrogate has no UTF-8 form: refused, not replaced.
  assert.equal(checkProgramInput("a\uD83D").reason, "not-text");
  assert.equal(checkProgramInput("\uDE00b").reason, "not-text");
  assert.equal(checkProgramInput(42).reason, "type");
  assert.equal(refusedInput(checkProgramInput("a".repeat(65537))).status, "input-refused");
  assert.match(refusedInput(checkProgramInput("a".repeat(65537))).failure.message, /larger than 64 KiB \(65536 bytes\)/);
});

test("only Python and C# take program input; JavaScript gets no invented stdin; C++ doesn't run", () => {
  assert.equal(PYODIDE_RUNTIME.stdin, true);
  assert.equal(DOTNET_RUNTIME.stdin, true);
  assert.equal(QUICKJS_RUNTIME.stdin, undefined);
  assert.equal(runAvailability("javascript").runtime.stdin, undefined);
  assert.equal(runAvailability("cpp").available, false);
  assert.equal(getLanguage("cpp").capabilities.run, null);
  for (const file of ["ui/js/run/javascriptRunner.js", "ui/js/run/sandboxFrame.js", "ui/js/run/sandboxWorker.js", "ui/js/run/guestConsole.js"]) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /stdin|\binput\b|prompt\s*[:=(]/i, file);
  }
});

test("both sandbox frames check the input themselves and pass it only on the private channel", () => {
  for (const frame of [pythonFrameMain.toString(), csharpFrameMain.toString()]) {
    assert.match(frame, /input\.length > LIMITS\.inputBytes \|\| encoder\.encode\(input\)\.length > LIMITS\.inputBytes/);
    assert.match(frame, /isWellFormed/);
    assert.match(frame, /status: "input-refused"/);
  }
  assert.match(pythonFrameMain.toString(), /workerPort\.postMessage\(\{ type: "run", runId, source, input \}\)/);
  assert.match(csharpFrameMain.toString(), /p\.port\.postMessage\(\{ type: "run", seq: mine\.seq, image: m\.image, input: mine\.input \}/);
  assert.match(csharpWorkerMain.toString(), /runner\.Run\(new Uint8Array\(m\.image\), m\.input\)/);
  assert.ok(PYTHON_RUN_STATUSES.includes("input-refused") && CSHARP_RUN_STATUSES.includes("input-refused"));
});

test("the C# runner reads the input through a StringReader, without changing the source", () => {
  const runner = readFileSync("tools/csharp-runner/Runner.cs", "utf8");
  assert.match(runner, /Run\(byte\[\] image, string input\)/);
  assert.match(runner, /Console\.SetIn\(stdin\)/);
  assert.match(runner, /new StringReader\(text\)/);
  assert.doesNotMatch(runner, /TextReader\.Null/);
  // endOfInput is a diagnostic from the untrusted worker: only true counts.
  assert.equal(sanitizeCSharpResult({ status: "exception", endOfInput: "yes" }).endOfInput, false);
  assert.equal(sanitizeCSharpResult({ status: "exception", endOfInput: true }).endOfInput, true);
});

test("Output wording: what input was given, end of input, and refusals", () => {
  assert.equal(describeInput(null), null);
  assert.match(describeInput(""), /^Program input: none\. A program that reads input finds end of input at once\.$/);
  assert.match(describeInput("Ana\n"), /^Program input: 1 line \(4 bytes\), given before the run\./);
  assert.match(describeInput("a\nb"), /^Program input: 2 lines \(3 bytes\), with no line break at the end,/);
  assert.match(describeInput("\n\n"), /^Program input: 2 lines \(2 bytes\), given/);
  assert.match(describeInput("é"), /\(2 bytes\)/);
  const cs = { runtime: DOTNET_RUNTIME, limits: CSHARP_RUN_LIMITS, output: [], diagnostics: [], warnings: [] };
  assert.equal(describeResult({ ...cs, status: "input-refused", failure: { message: "the program input is too large" } }), "Not run: the program input is too large.");
  assert.match(resultHints({ ...cs, status: "exception", endOfInput: true, failure: { name: "System.ArgumentNullException" } }, "Console.ReadLine()").join(" "), /read past the end of its input/);
  assert.doesNotMatch(resultHints({ ...cs, status: "exception", endOfInput: false, failure: { name: "System.FormatException" } }, "Console.ReadLine()").join(" "), /end of its input|typed input/);
  assert.match(resultHints({ ...cs, status: "exception", failure: { name: "System.PlatformNotSupportedException" } }, "Console.ReadKey();").join(" "), /input is given before the program runs/);
  assert.doesNotMatch(resultHints({ ...cs, status: "succeeded" }, "Console.ReadLine();").join(" "), /typed input/);
});
