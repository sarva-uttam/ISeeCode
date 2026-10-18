# C# execution feasibility (Stage 8A)

Assessment of 18 October 2026 on `feature/beginner-companion-v1` at
`7211fa8`. **Stage 8B (same day) implemented C# Run from this assessment**;
see [EXECUTION.md](EXECUTION.md#running-c-stage-8b) for what was built and
verified, and where the implementation differs from the probe (no implicit
usings, full reference pack, `Environment.Exit` told apart from fatal ends,
output batching, no debug symbols). The rest of this page is the Stage 8A
assessment as written. Nothing here is legal advice. Scope: desktop Chromium
and Firefox (owner direction, Stage 8A).

Evidence is from real runtime probes (`scripts/csharp-feasibility/`) in
Chromium 153.0.8010.12 (Chrome for Testing, headless shell) and Firefox 157.0
on Linux (WSL2), Playwright 1.64.1, served from a local static server, with
the .NET SDK 10.0.402 installed in a disposable folder by Microsoft's
`dotnet-install.sh` (no sudo). WebKit, Safari, phones, real network
downloads and the `/ISeeCode-VI/` subpath were **not tested**. Statements
are marked *measured* (by these probes), *upstream* (supplier documentation,
not checked here) or *assumed*.

## 1. Recommendation

**Feasible on desktop, with conditions (conditional go), for the owner's
decision.** Real C# can be compiled and run on the learner's device, with no
server and no learner code leaving the device, using **Roslyn 5.9.0 (C# 14)
running on the .NET 10.0.13 browser runtime**, in the same kind of opaque
sandboxed frame as JavaScript and Python. Measured in both browsers:

- all eight C# lesson Try it programs compile and print exactly what the
  native .NET 10 SDK prints; so do nine further beginner programs (string
  formatting, collections, LINQ, records, pattern matching, classes,
  exceptions, `async`/`await`, C# 14 `field`);
- compile errors carry the same diagnostic IDs, lines and columns as the
  native compiler (five cases compared);
- compiler and program run in **separate workers with separate deadlines,
  memory maximums and an output cap**; Stop works while compiling, while
  starting the runtime and while running; every failure was followed by a
  working run;
- a **fresh runtime for every run** (no state carried over), no network, no
  application storage, and forged messages are detected;
- costs are moderate: **≈ 13.2 MB with gzip** (≈ 35 MB raw; the runtime files
  ≈ 9.9 MB with Brotli) downloaded once per visit, then **≈ 0.2–0.8 s per run**.

Conditions (section 9 lists the owner decisions): stack overflow and some
out-of-memory cases end the runtime and are not yet told apart from
`Environment.Exit`; runtime errors have no source line yet; no threads,
`Console.ReadKey` or interactive input; the WebAssembly browser project
templates are described upstream as experimental (the APIs used here are
supported); WebKit and the subpath are untested.

## 2. Candidates considered (at most two)

| | A. Roslyn on the .NET browser runtime (probed) | B. NativeAOT-LLVM (not probed) |
|---|---|---|
| What | Microsoft's C# compiler (`Microsoft.CodeAnalysis.CSharp` 5.9.0) running as .NET code on the Mono WebAssembly runtime of .NET 10 (`Microsoft.NETCore.App.Runtime.Mono.browser-wasm` 10.0.13); compiled IL loaded and run by a second runtime instance | Ahead-of-time compilation of .NET to WebAssembly through LLVM (`dotnet/runtimelab`, branch `feature/NativeAOT-LLVM`) |
| Status | .NET 10 is LTS, supported to 14 November 2028, latest patch 10.0.13 (*upstream*, .NET support policy). The `[JSImport]`/`[JSExport]` APIs are documented as supported; the `wasmbrowser` templates are "experimental at this time" (*upstream*, Microsoft Learn, updated 13 October 2026). Running Roslyn in the browser is not a documented Microsoft scenario | "an experimental fork of the Native AOT toolchain" (*upstream*, README) |
| In-browser compilation | Yes (measured) | No: its compiler is a native toolchain (ILC plus LLVM) that runs on a build machine, so learner code would need a server (*upstream/assumed*) |
| Verdict | Strongest browser-local option; probed | Rejected for this purpose without a probe: it can't compile learner code in the browser |

Server compilation (self-hosted or paid) is excluded by the brief without a
separate product and privacy decision and was not evaluated.

## 3. Versions, provenance and licences

| Item | Value |
|---|---|
| Compiler | Roslyn `5.9.0-1.26357.3+35d9211b841e7613c1d2f8f5af6d628ace696c4c` (reported by the assembly, *measured*); NuGet `Microsoft.CodeAnalysis.CSharp` and `.Common` 5.9.0, repository dotnet/roslyn commit `35d9211b` (nuspec) |
| Language | C# 14.0 is `LanguageVersion.Latest` (*measured*). C# 14's `field` keyword compiled and ran |
| Runtime | `.NET 10.0.13`, `RuntimeInformation.OSDescription` "Browser" (*measured*); NuGet `Microsoft.NETCore.App.Runtime.Mono.browser-wasm` 10.0.13 and `Microsoft.NET.Sdk.WebAssembly.Pack` 10.0.13, repository dotnet/dotnet commit `4099f839` (nuspec) |
| Reference assemblies given to the compiler | 12 from `Microsoft.NETCore.App.Ref` 10.0.13 (the SDK's reference pack): `System.Runtime`, `System.Console`, `System.Collections`, `System.Linq`, `System.Text.RegularExpressions`, `System.Threading`, `System.Threading.Thread`, `System.Net.Http`, `System.Net.Primitives`, `System.Runtime.InteropServices`, `System.Runtime.InteropServices.JavaScript`, `System.Memory`. The last two network/interop ones are there only so the isolation probes compile (section 6) |
| Licences | All five NuGet packages declare **MIT** (nuspec `license` expression). The runtime pack ships `LICENSE.TXT` (MIT, ".NET Foundation and Contributors") and `THIRD-PARTY-NOTICES.TXT` with 58 third-party notices (for example Mono, zlib-ng, Brotli, musl, mimalloc, LLVM, Unicode data, xxHash); the WebAssembly pack ships its own `THIRD-PARTY-NOTICES.TXT`; Roslyn ships `ThirdPartyNotices.rtf` (*measured*: files present in the packages) |
| Signatures | Every package is author-signed by Microsoft Corporation and repository-signed by NuGet.org; `dotnet nuget verify --all` succeeded for each (*measured*) |
| Pinning | `packages.lock.json` pins every package's content hash; the harness restores with `RestoreLockedMode=true`, so a changed package fails the build (*measured*: the lock file is committed with the probe) |

**Redistribution readiness: straightforward compared with C++.** One
licence (MIT) from one supplier, with notice files shipped inside the
packages, signed packages and pinned hashes. An implementation would publish
`LICENSE.TXT`, both `THIRD-PARTY-NOTICES.TXT` files and Roslyn's notices
with the runtime and link them from About. Not done: a byte-for-byte
reproducibility check of the publish output, and a review of whether the
untrimmed framework includes components whose notices aren't in those files
(*assumed* not, since they are the runtime's own notice files).

## 4. Architecture probed

```text
Application page — fetches the runtime files and reference assemblies from
  │  its own origin, checks each SHA-256, then hands the bytes over
  │  MessageChannel + session token (as for JavaScript, Python and C++)
  ▼
<iframe sandbox="allow-scripts">  opaque origin; the app's own policy from
  │  ui/js/run/sandboxFrame.js: default-src 'none'; script-src 'nonce-…'
  │  blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'.
  │  Rewrites the runtime binary's memory maximum per worker and re-reads
  │  it; owns both deadlines; counts output; validates every message
  │
  ├── COMPILER worker — .NET runtime + Roslyn, reused across compilations.
  │     Input: learner TEXT only; output: the compiled assembly's bytes and
  │     diagnostics. Bounded by: compile deadline (20 s), WebAssembly memory
  │     maximum (512 MiB; 256 MiB also measured). Replaced after a timeout,
  │     Stop or crash.
  │
  └── PROGRAM worker — a NEW .NET runtime for every run: loads the compiled
        assembly in a collectible AssemblyLoadContext, replaces Console.In,
        Out and Error, calls the entry point (awaiting async Main).
        Bounded by: run deadline (2 s, from the moment the entry point
        starts), WebAssembly memory maximum (128 MiB; 64 MiB also measured),
        64 Ki characters of output counted in the frame. Terminated after
        every run.
```

Implementation notes found by the probe (each *measured*):

- **No `unsafe-eval` needed.** `dotnet.runtime.js` contains one `new
  Function`, only on the debugger path; it was never reached.
- **Loader text rewrite.** `dotnet.js` and `dotnet.native.js` resolve file
  names against `import.meta.url`, which for a blob module in an opaque
  origin (`blob:null/…`) is not a valid base ("Invalid URL"). The worker
  replaces `import.meta.url` with a placeholder base; every resource is then
  answered from memory through `withResourceLoader`. (Compare the C++
  bundle's classic-script rewrite.)
- **Blob ES modules from a classic worker** load with dynamic `import()` in
  both browsers inside the opaque frame.
- **The runtime must instantiate its own binary.** Supplying a precompiled
  module through `instantiateWasm` left the assembly's exports unbound, so
  the frame passes the capped bytes and the runtime instantiates them; the
  frame compiles the same bytes once first to check them.
- **Async entry points.** `async Main` and top-level `await` compile to a
  synthesized `<Main>` that blocks on the task, which this single-threaded
  runtime refuses ("Cannot wait on monitors on this runtime"). The probe
  calls the async method directly and awaits it.
- **Exception messages.** Browser builds default to resource keys instead of
  messages (`Format_InvalidStringWithValue, twelve`).
  `UseSystemResourceKeys=false` gives the normal English messages ("The
  input string 'twelve' was not in a correct format.").

## 5. Language and library coverage

Compiled as a console application with `OptimizationLevel.Release`, no
`unsafe`, no implicit usings, nullable warnings off.

| Program | Chromium | Firefox |
|---|---|---|
| Lesson Try it: `code-structure`, `parts-of-code`, `variables`, `assignment`, `conditions`, `loops`, `functions`, `program-structure` (8) | identical to the native SDK | identical |
| `$"…"` interpolation, `{x:F3}`, alignment, `Math.Round`, `int.MaxValue`, `sizeof(long)` (8) | identical | identical |
| `List`, `Dictionary` with deconstruction, `Enumerable.Range`/`Where`/`Sum`, arrays and `Array.Sort` | identical | identical |
| `record`, `with`, `switch` expressions with patterns, abstract class and override | identical | identical |
| `try`/`catch` of `IndexOutOfRangeException`, `DivideByZeroException`, `checked` overflow, unchecked wraparound, `NullReferenceException` | identical | identical |
| String methods, `char.IsDigit`, `double.Parse` (invariant culture) | identical | identical |
| `async Task` with `await Task.Delay` and `Task.Yield` | identical | identical |
| C# 14 `field` keyword in a property | identical | identical |

Behaviour that differs from a desktop console (all *measured*, both
browsers unless stated):

| Area | What happens |
|---|---|
| Uncaught exception | Reported as an exception with its type, message and stack (`System.InvalidOperationException: Something went wrong at Program.<Main>$(…)`); output before it is kept. **No source line**: no debug symbols were emitted (portable PDB not tried) |
| `static int Main()` returning 3 | Exit code 3 reported |
| `Environment.Exit(4)` | The runtime ends ("Program terminated with exit(4)"); reported with code 4; the line after it doesn't run |
| Threads | `new Thread(...).Start()` throws `PlatformNotSupportedException` |
| `Thread.Sleep(100)` | Waited in the final runs in both browsers; in the first Chromium run it returned early ("did not sleep"). Inconsistent; needs checking before it is described |
| Files | `File.WriteAllText`/`ReadAllText` work on an in-memory file system that exists only for that run; current directory `/`. Nothing on the device is reachable |
| Environment | `OSVersion` "Other 1.0.0.0", `ProcessorCount` 1, invariant culture, 9 runtime-defined environment variables |
| `Console.ReadKey` | `PlatformNotSupportedException` |
| `Console.ReadLine` with input supplied before the run | Works; returns `null` at end of input, exactly as natively (section 8) |
| Without `using System;` | `Console.WriteLine` is error CS0103. A native `dotnet new console` project enables implicit usings, so the same file compiles there. The lessons include `using System;`; whether Run adds the SDK's implicit global usings is an implementation decision |

### Compile errors (compared with the native SDK)

| Source | Diagnostics (both browsers) | Native |
|---|---|---|
| `int age = 45` without `;`, then `Console.WriteLine(age);` | CS1003 2:13 "Syntax error, ',' expected" | identical |
| Misspelt `totl` | CS0103 3:19, plus warning CS0219 2:5 | identical |
| `int n = "five";` | CS0029 2:9 | identical |
| `if (x = 8)` with `int x` | CS0029 3:5, plus CS0219 2:5 | identical |
| `int age = 45;` alone | succeeds with warning CS0219 1:5 | identical |

## 6. Limits, isolation and lifecycle

All rows *measured* in Chromium and Firefox with compiler 512 MiB, program
128 MiB, run deadline 2 s, compile deadline 20 s, 64 Ki characters of
output. Each stress case was followed by `Console.WriteLine("ok")`, which
succeeded every time. "Page gap" is the longest delay of a 50 ms timer on
the application page during the case.

| Case | Result | Page gap |
|---|---|---|
| `while (true) { }` | timeout after 2.0 s; program worker terminated | ≤ 5 ms |
| `while (true) Console.Write("x")` | output limit after 40–80 ms | ≤ 6 ms |
| `for (;;) Console.WriteLine(i)` | output limit in Chromium; in Firefox once output limit, once the 2 s deadline first (one message per line is slower there) | ≤ 60 ms |
| Recursion 100,000,000 deep | runtime ends ("exit(1)", console: `StackOverflowException`); earlier output (`10000`) kept | ≤ 40 ms |
| Allocate 1 MiB blocks forever | runtime ends ("exit(1)") | ≤ 37 ms |
| `new long[200_000_000]` | catchable `OutOfMemoryException` | ≤ 1 ms |
| `s += s` forever | catchable `OutOfMemoryException` | ≤ 7 ms |
| `await Task.Delay(-1)` | timeout after 2.0 s | ≤ 11 ms |
| Stop while compiling (compiler stress) | stopped within ≈ 320 ms; compiler replaced; next run 1.7–1.9 s including the new compiler's start | — |
| Stop while the runtime starts | stopped (≈ 80–90 ms after Run) | — |
| Stop while running (0.3 s after the program started) | stopped | — |
| Same suite with compiler 256 MiB and program 64 MiB | every lesson, feature and stress case had the same outcome | — |

**Compile deadline.** Nested lambdas over overloaded methods double the
compiler's work per level (natively: depth 14 took 3.4 s, 17 took 27.7 s).
In the browser: depth 8 ≈ 0.9–1.2 s, 10 ≈ 2.2–3.1 s, 12 ≈ 8.4–12.0 s,
13 ≈ 17.4 s (Chromium) or over 20 s (Firefox); the next depth hit the 20 s
deadline, the compiler worker was replaced, and the next run waited about
0.25 s for it.

**Crash classification.** Stack overflow and incremental out-of-memory end
the runtime with exit code 1, which the probe can't yet tell apart from a
program calling `Environment.Exit(1)`; the console shows
`StackOverflowException`, but it isn't passed to the frame. An
implementation should capture the runtime's fatal message or add an exit
hook and say "stack overflow" or "ran out of memory".

### Isolation

The program worker is treated as compromised: learner C# can reach the
worker's JavaScript through reflection (no reference needed) or through
`JSFunctionBinding`, which is public API.

| Attempt from learner C# | Result (both browsers) |
|---|---|
| Read `globalThis.origin` via reflection on `JSHost` | succeeded: `null` (the opaque origin) |
| `HttpClient.GetStringAsync` to the probe server | refused ("Failed to fetch" / "NetworkError"); **0 requests reached the server** |
| `globalThis.fetch(...)` called directly | called; **0 requests reached the server** |
| `indexedDB.open(...)` | `SecurityError` |
| `eval("1+1")` | `EvalError` (policy) |
| `JSHost.ImportAsync` of a server URL | refused; 0 requests |
| `postMessage` a forged `{"type":"done"}` | detected by the frame as a sandbox violation; run ended |
| From the frame: parent document, `localStorage`, IndexedDB | `SecurityError` each |

Every request logged during the runs was a probe page, application module,
runtime file or reference assembly (Firefox also asked for `/favicon.ico`).

**Fresh state.** A program that set an environment variable, `AppContext`
data and redirected `Console.Out` was followed by one that saw none of it:
each run is a new runtime (*measured*).

## 7. Costs

| | Chromium | Firefox |
|---|---|---|
| Files (179 runtime files + 12 reference assemblies) | 35.2 MB raw (33.87 + 1.35); **13.2 MB gzip** (12.72 + 0.49); runtime files 9.89 MB Brotli (reference assemblies not measured) | same |
| Fetch from the local server and SHA-256 check | 0.26–0.38 s (local, not a network measurement) | 0.38 s |
| Compiler runtime start (first use) | 0.34–0.41 s | 0.30–0.32 s |
| Compile a lesson program (warm) | 11–390 ms (first compile ≈ 450 ms) | 19–420 ms |
| Start a fresh program runtime | 0.13–0.26 s | 0.15–0.28 s |
| Lesson run, start to result | **0.22–0.76 s** | **0.32–0.73 s** |
| Browser process tree, resident (upper bound; shared pages counted per process) | 444 MiB before, 714 MiB after loading, peaks 0.87–1.02 GiB | 649 MiB before, 1.13 GiB after loading, peaks 1.29–1.42 GiB |

The download is the whole untrimmed framework with English-only resources.
Trimming was not tested; it would reduce the size but could remove library
code learners call, so it needs its own check. The largest files (raw /
gzip): Roslyn C# 7.07 / 2.51 MB, `System.Private.CoreLib` 4.87 / 1.59 MB,
`System.Private.Xml` 3.10 / 1.07 MB, Roslyn common 3.09 / 1.14 MB,
`dotnet.native.wasm` 3.00 / 1.21 MB.

For comparison: Python (Pyodide) ≈ 13.9 MB and 1.2–2.1 s preparation after
each run; C++ (Clang) ≈ 27 MB and 1.0–2.4 s compile per run.

## 8. Input

Input supplied before the run works as standard input: the program sees it
through `Console.In`/`Console.ReadLine`, and the end of the text is the end
of input. Measured identical to the native SDK: two `ReadLine` calls and a
third returning `null`; empty input (first `ReadLine` is `null`); a
`ReadLine` loop over three lines without a final newline, then `ReadToEnd`
returning "". A non-number given to `int.Parse` is a `FormatException`.
Interactive input was not attempted. See [RUN-INPUT.md](RUN-INPUT.md).

## 9. Owner decisions required

1. **Adopt C# Run on desktop** with this approach, or keep C# explain-only.
2. **Accept the download** (≈ 13 MB in transit, loaded only on the first C#
   Run with the size stated first) and ≈ 1 GiB-plus browser memory while it
   is loaded on desktop.
3. **Accept the supplier status**: Microsoft components, MIT, LTS to
   November 2028; Roslyn in the browser is not a documented Microsoft
   scenario and the browser templates are labelled experimental.
4. **Implicit usings**: match `dotnet new console` (add the SDK's global
   usings) or require `using System;` as the lessons do.
5. **Hosting**: as for C++, acquire the runtime during the Pages build with
   pinned hashes rather than committing ≈ 34 MB. The current Jekyll build
   ignores folders beginning with `_`, so `_framework` needs `.nojekyll`
   or a renamed asset folder (*assumed* from Jekyll's documented
   behaviour; not tested here).

## 10. Proposed bounded implementation checkpoint (only if approved)

1. Build the runner assembly (Roslyn + entry-point runner, the probe's
   `Program.cs` hardened) during the Pages build from the committed project
   and lock file; publish runtime, notices and reference assemblies under a
   versioned path; pin SHA-256 of every published file.
2. Reuse the sandbox frame policy and messaging. Compiler worker (20 s,
   capped memory, reused; replaced on failure) and program worker (2 s,
   capped memory, 64 KiB output, fresh per run).
3. States and wording: downloading (with size), preparing, compiling,
   running; compile error with ID, line and column; uncaught exception with
   type and message (stack frames from the runtime hidden by default);
   exit code; stack overflow; out of memory; timeout (compile or run);
   output limit; stopped; load failure.
4. Pre-supplied input as in [RUN-INPUT.md](RUN-INPUT.md); no interactive
   input; `ReadKey` explained.
5. Browser tests with the real runtime in Chromium and Firefox covering
   sections 5 and 6, all C# lesson programs against recorded native output,
   the `/ISeeCode-VI/` subpath, language switching and stale results.
6. Privacy, Help, About and Terms (drafts) updated; WebKit recorded as
   untested unless tested.

## 11. Measured, upstream and not verified

- **Measured:** sections 3 (versions, licence fields, notice files present,
  signatures), 4 (notes), 5, 6, 7, 8.
- **Upstream:** .NET 10 support dates; the experimental status of the
  templates and the supported status of the interop APIs; NativeAOT-LLVM's
  experimental status.
- **Not verified:** WebKit/Safari; any phone or tablet; the `/ISeeCode-VI/`
  subpath; real network downloads; GitHub Pages serving the files (and the
  Jekyll underscore behaviour); trimming; source lines from debug symbols;
  interactive input; an independent security review; any legal review.

## 12. Sources (accessed 18 October 2026)

- Microsoft Learn, [JavaScript `[JSImport]`/`[JSExport]` interop with a WebAssembly Browser App project](https://learn.microsoft.com/en-us/aspnet/core/client-side/dotnet-interop/wasm-browser-app?view=aspnetcore-10.0) (updated 13 October 2026).
- [.NET and .NET Core support policy](https://dotnet.microsoft.com/en-us/platform/support/policy/dotnet-core) (.NET 10 LTS, end of support 14 November 2028, 10.0.13).
- [dotnet/runtimelab NativeAOT-LLVM README](https://github.com/dotnet/runtimelab/blob/feature/NativeAOT-LLVM/README.md).
- [dotnet-install scripts](https://dot.net/v1/dotnet-install.sh) (SDK 10.0.402 installed for the probe).
- NuGet packages `Microsoft.CodeAnalysis.CSharp` 5.9.0, `Microsoft.CodeAnalysis.Common` 5.9.0, `Microsoft.NETCore.App.Runtime.Mono.browser-wasm` 10.0.13, `Microsoft.NET.Sdk.WebAssembly.Pack` 10.0.13 (nuspec, licence and notice files, signatures).

## 13. Probes and how to reproduce

`scripts/csharp-feasibility/` (no vendored runtime; see its
[README](../../scripts/csharp-feasibility/README.md)). Runs of 18 October
2026:

```bash
bash dotnet-install.sh --version 10.0.402 --install-dir /tmp/dotnet --no-path
export DOTNET=/tmp/dotnet/dotnet
export CHROMIUM_PATH=~/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
node scripts/csharp-feasibility/run.mjs --out cs-report.json                 # everything, both browsers, native comparison
node scripts/csharp-feasibility/run.mjs --only lessons,features,stress \
  --compiler-pages 4096 --program-pages 1024 --no-native                     # 256 MiB / 64 MiB
```

The first full run used the default resource keys, blocked on async entry
points and miscounted queued messages as violations in Firefox; those were
fixed in the harness (section 4) and the run was repeated. The tables above
come from the repeated run. Reports are JSON and are not committed.
