# C++ execution feasibility (Stage 7E)

Assessment of 18 October 2026 on `feature/beginner-companion-v1` at
`23fc0ca`. **Status: for the owner's decision. C++ Run remains unavailable**;
nothing here is production code, no toolchain is vendored, and the
JavaScript and Python runners are unchanged.

Evidence is from real runtime probes (`scripts/cpp-feasibility/`) in
Chromium 153.0.8010.12 (Chrome for Testing, headless shell) and Firefox 157.0
on Linux (WSL2), Playwright 1.64.1, served from a local static server.
WebKit, Safari, real phones and tablets, and real network downloads were
**not tested**. Each statement below is marked where it matters as
*measured* (by these probes), *upstream* (a claim in the supplier's or a
standard's documentation, not checked here) or *assumed* (neither).

## 1. Recommendation

**Feasible only with conditions (conditional go), and the conditions are
heavier than for Python.** A beginner slice of C++17 can be compiled and run
on the learner's device, on static hosting under `/ISeeCode-VI/`, without
sending source anywhere and without access to the application's data, using
**Clang/LLD 22.1.0 compiled to WebAssembly** (the YoWASP package) in the same
kind of opaque sandboxed frame as JavaScript and Python. Measured in both
browsers:

- every complete C++ lesson program, and five further beginner programs,
  produce exactly GCC 15.2's output;
- compile errors arrive as Clang diagnostics with line and column; link
  errors and runtime failures are reported as separate phases;
- the **compiler** and the **compiled program** each have their own
  deadline, memory maximum, output/diagnostic cap and worker, and Stop works
  during loading, compilation and execution; every failure was followed by a
  working run.

The conditions (section 9 has the owner decisions):

1. **Download: about 105.5 MB raw, 27.1 MB with gzip, 17.8 MB with Brotli**
   (one file is 75.5 MB). That is about 7.6 times Python's. Whether GitHub
   Pages compresses `.wasm` and `.tar` is not verified, and the browsers'
   HTTP caches did not reliably keep the files between loads (measured: on a
   second load Chromium fetched 2 of the 6 files again, Firefox 1).
2. **Memory on the device is large and only partly bounded.** The compiler's
   WebAssembly memory is capped (512 MiB probed; lesson programs also
   compile at 256 MiB), but the browser process tree peaked at 1.0–1.5 GiB in
   Chromium and 1.4–2.4 GiB in Firefox (an upper bound; see 6). **Phones and
   tablets are unverified and are the main risk.**
3. **Each Run compiles first: about 1.0–1.8 s (Chromium) or 1.5–2.4 s
   (Firefox) for a program that includes `<iostream>`**, before the program's
   own few milliseconds.
4. **The language is a restricted C++17**: no exceptions (`try`/`throw` is a
   compile error, and library errors such as `vector::at` stop the program
   with a message), no threads, no files, input supplied before the run.
   Some undefined behaviour is caught (signed overflow, array bounds,
   division by zero), but **a null pointer write is not** and an
   uninitialised read is not.
5. **The supplier is a small, unofficial packaging project.** Its GitHub
   repository was archived on 11 March 2026; development continues on
   Codeberg (last commit 13 March 2026 when checked). The npm package ships
   no licence notices, and the package (ISC) and repository (Apache-2.0)
   state different licences.
6. Fixed compiler flags chosen from measurements, in particular
   `-ftemplate-depth=128` (with Clang's default, or 192 or 256, deep
   templates crash the compiler in Chromium instead of giving an error).

If the owner doesn't accept the download size or the device-memory risk,
the honest alternative is to keep C++ explain-only (section 10).

## 2. Toolchain, version, provenance and licences

| Item | Value |
|---|---|
| Package | `@yowasp/clang@22.0.0-git20542-10` from the npm registry (`latest` tag; published 2026-03-12). Integrity `sha512-V31/z9GrJECKeACTDUyvg2llbEUiFi3bxtL5HSg7H/6sydSxdI/AoVAD9F5ozrfLjotWl0B9rghR87m+DUM/zg==`, checked by the harness on every download |
| Reported version (measured, `clang++ --version`) | `clang version 22.1.0 (https://codeberg.org/YoWASP/llvm-project 9560ae0f2cc440e4fc891fddbc119da6f56daa59)`, target `wasm32-unknown-wasip1`, build config `+assertions` |
| Standard library (measured, predefined macros) | libc++ 22.1.0 (`_LIBCPP_VERSION 220100`) and wasi-libc for `wasm32-wasip1`, in `llvm-resources.tar`; `__cplusplus 201703L` with `-std=c++17` |
| What runs | Clang and wasm-ld as WebAssembly (`llvm.core.wasm` plus three small helper cores), driven by the package's JavaScript `runClang`, which replaces the Clang driver by parsing `clang++ -###` (upstream: "still deviates from how a standard Clang compiler driver would behave") |
| Upstream source | <https://codeberg.org/YoWASP/clang> (active home); <https://github.com/YoWASP/clang> archived 2026-03-11, read-only; project page <https://yowasp.org/> |
| Licences | npm `package.json`: **ISC**. Codeberg repository `LICENSE.txt`: **Apache-2.0**. LLVM, Clang, LLD and libc++: Apache-2.0 WITH LLVM-exception (upstream). wasi-libc: Apache-2.0 WITH LLVM-exception, Apache-2.0 and MIT files, including musl code (upstream). **The npm package contains no licence or notice files**, so an implementation must collect them from the source repositories before vendoring, and the ISC/Apache difference should be resolved with the maintainer or by following the stricter terms. |

SHA-256 of the files probed (original package, `gen/`):

| File | Bytes | SHA-256 |
|---|---|---|
| `llvm.core.wasm` | 75,532,134 | `24fbed474c7b5b4968fd73fc4827440b93fb351c1b6264516130300eff3e7bf5` |
| `llvm-resources.tar` | 29,665,280 | `79eef0c336fe55cf03ff8f5b42b784c8168f929a3603138b2c6301f4601e4c86` |
| `llvm.core2.wasm` | 37,626 | `960c326eb9b5db7aedbc169540421587a2d3f3ff987e93d6ad5b4da43430ffd4` |
| `llvm.core3.wasm` | 5,458 | `63680c043192abac4700bbda6a78e4c19b139fa086b1e872d1c6915d37a428a8` |
| `llvm.core4.wasm` | 787 | `f544dc9cc46f88a0f22d1b839a4fb0853dce2d6e231d880bd19754c59a5a234d` |
| `bundle.js` | 253,926 | `c7ce70fb627eedc9bd6159928743da85eac7b4729aa2e776ae3771ae76c91dd6` |

The harness prepares two derived files: `llvm.core.wasm` with its memory
maximum lowered from 65,536 pages (4 GiB) to 8,192 (512 MiB), 2 bytes
different (`e468df35…a1dd6`; 4,096 pages: `138defc3…dc3c67`), and
`clang-classic.js`, the bundle with its `export` block and its two
`import.meta.url` references rewritten so it runs as a classic worker script
(`524d7be2…fedd28`).

## 3. Architecture probed

```text
Application page — fetches the toolchain from its own origin (under the
  │  /ISeeCode-VI/ prefix when given), checks every file's SHA-256
  │  MessageChannel + session token (as for JavaScript and Python)
  ▼
<iframe sandbox="allow-scripts">  opaque origin; the app's own policy from
  │  ui/js/run/sandboxFrame.js: default-src 'none'; script-src 'nonce-…'
  │  blob: 'wasm-unsafe-eval'; worker-src blob:; connect-src 'none'
  │  (no 'unsafe-eval'). Trusted: checks the compiler's memory maximum,
  │  compiles the cores once, owns both deadlines, counts output and
  │  diagnostics, checks every compiled program before running it
  │
  ├── COMPILER worker (classic, blob:) — Clang + wasm-ld
  │     fetch / compileStreaming answered from memory (cores the frame
  │     compiled, the resource tar); any other request refused; Worker
  │     removed. Input: learner TEXT only. Bounded by: compile deadline
  │     (20 s), WebAssembly memory maximum (512 MiB), 16 KiB diagnostics,
  │     -ferror-limit=20, -ftemplate-depth=128, -fbracket-depth=256.
  │     Replaced after any crash, timeout or Stop.
  │
  └── PROGRAM worker (classic, blob:) — the compiled main.wasm, new for
        every run. Before it starts, the frame refuses a program whose
        memory maximum exceeds 64 MiB, whose imports are anything but WASI
        preview 1 (plus one ISeeCode out-of-memory hook), or that has no
        main. A minimal WASI written in the probe: stdout/stderr to the
        frame, stdin from a buffer given before the run, no preopened
        directories (no files), no environment, clocks and random only;
        every other WASI call answers ENOSYS. Bounded by: run deadline
        (2 s), 64 MiB memory (linker --max-memory, checked), 1 MiB stack,
        64 KiB output (counted in the worker and again in the frame).
        Terminated after every run.
```

The two phases are independent: a compiler stopped or crashed doesn't
affect the program boundary, and a program that fails never touches the
compiler worker. A sandbox around the compiler is not what limits the
program, and vice versa; each phase has its own timer, memory maximum and
worker, verified separately in section 5.

Differences from the Python runner:

- **Compiled C++ has no JavaScript bridge.** A WebAssembly program can only
  call its imports, and the frame checks the import list before running
  (measured: a program importing `env.fetch` was refused before it started).
  So the program worker, unlike Pyodide's, isn't assumed to be compromised
  by the program; the frame still validates every message from it.
- **The compiler is not given learner code to execute**, only text, but
  compiling is itself unbounded work (templates, `constexpr`, macros), so it
  has its own boundary.
- No `SharedArrayBuffer` or cross-origin isolation is needed (time is
  bounded by terminating workers), so GitHub Pages' lack of COOP/COEP
  headers doesn't matter here.

## 4. Language and library coverage demonstrated

Compile flags (fixed by the host; learners control only the source):
`-std=c++17 -O1 -fno-exceptions -fno-color-diagnostics -ferror-limit=20
-ftemplate-depth=128 -fbracket-depth=256 -fsanitize=undefined
-fsanitize-trap=undefined`, linked with a 64 MiB memory maximum, a 1 MiB
stack first in memory, and `main` exported. A small support file is compiled
with every program so a failed `new` reports "an allocation of N bytes
failed" instead of an anonymous trap.

### Programs compared with GCC (`g++ 15.2.0 -std=c++17 -O1`)

| Program | Chromium | Firefox |
|---|---|---|
| Lesson Try it: `code-structure`, `variables`, `assignment`, `conditions`, `loops`, `functions`, `program-structure` (7 complete programs) | identical output and exit code | identical |
| Lesson `parts-of-code` (a fragment, no `main`) | rejected: "the program has no main function" | same; GCC also fails to link |
| Output and arithmetic (`/`, `%`, `7.0 / 2`, `double`, `boolalpha`) | identical | identical |
| Loops and functions | identical | identical |
| `if` / `else if` / `else` | identical | identical |
| `string`, `vector`, `sort`, range-`for` | identical | identical |
| `map`, structured bindings, `ostringstream`, `fixed`, `setprecision`, `sqrt` | identical | identical |

So the following were actually exercised: `<iostream>`, `<string>`,
`<vector>`, `<algorithm>`, `<map>`, `<sstream>`, `<iomanip>`, `<cmath>`,
`<climits>`, `<cstdio>`, `<cstdlib>`, `<cstring>`, `<fstream>` (opening
fails), `<thread>` (fails at run time), and C++17 structured bindings.
**Clang's C++17 support does not imply every library facility works here**:
anything needing exceptions, threads, files, locales beyond the default, or
the network is unavailable or fails at run time, and headers not listed were
not tested.

### Input (standard input given before the run)

| Case | Chromium | Firefox |
|---|---|---|
| `cin >> name >> age` with `"Ana 12\n"`, then one more `cin >>` | identical to GCC; the extra read fails (`cin.fail()` 1) and leaves the variable unchanged | same |
| No input at all (EOF at once) | streams fail as in GCC; the empty `string` matches. The uninitialised `int age` printed a different garbage value (1064734 vs GCC's arbitrary value) — the program's undefined behaviour, not a runtime difference | same |

Input is a buffer supplied before the run. **Interactive input (typing while
the program waits) was not attempted**; it would need the program to block,
which a worker can only do with `SharedArrayBuffer` and `Atomics.wait`,
which need cross-origin isolation.

### Compile and link errors (source locations)

| Source | Result (both browsers) | GCC's first error |
|---|---|---|
| Missing `;` after `int age = 45` | 3:17 "expected ';' at end of declaration", with a caret and fix-it | 4:5 (the next line) |
| Misspelt name `totl` | 4:18 "use of undeclared identifier 'totl'; did you mean 'total'?" | 4:18 |
| `int n = std::string("x")` | 3:9 "no viable conversion…", then notes inside libc++ headers (`/usr/include/c++/v1/string:1212`) | 3:18 |
| `#include <nosuchheader>` | 1:10 "'nosuchheader' file not found" | 1:10 |
| Function declared, never defined | **link phase**: "wasm-ld: error: /tmp/main-62bf3f.o: undefined symbol: helper()" — no source line, and a temporary object name a learner shouldn't see | link error |
| `try` / `throw` | 4:9 "cannot use 'throw' with exceptions disabled" (and `try`) | compiles |

Errors are capped at 20 per compilation and 16 KiB of text. An
implementation should hide library-header notes by default and rewrite the
link error into "`helper` is declared but never defined".

### Runtime failures

| Program | Both browsers | GCC native |
|---|---|---|
| `return 3;` | exit code 3 | 3 |
| Integer division by zero | stopped (WebAssembly trap "unreachable"); output before it kept | SIGFPE |
| `abort()` | trap; earlier output kept | SIGABRT |
| `vector::at(10)` on size 3 | trap, stderr `out_of_range was thrown in -fno-exceptions mode with message "vector"` | `std::out_of_range` (exception) |
| Array index 5 of 3 | trap (sanitizer) | runs; prints garbage |
| Signed overflow `INT_MAX + 1` | trap (sanitizer) | runs; prints −2147483648 |
| **Null pointer write** | **runs and exits 0 — not detected** | SIGSEGV |
| Uninitialised `int` read | runs; not detected | runs |
| `std::thread` | trap, stderr `system_error … "thread constructor failed"` | runs |

Traps carry no source line, only WebAssembly function names from the
engine's stack (for example `__original_main`); a learner message would have
to say what kind of failure it was ("the program stopped: dividing by zero,
an array index outside the array or an integer overflow are likely causes"),
not where. Adding debug information and mapping addresses to lines was not
attempted.

## 5. Resource limits demonstrated, by phase

### Program phase (64 MiB, 2 s, 64 KiB)

| Probe | Chromium 153 | Firefox 157 | Bounded by |
|---|---|---|---|
| `while (true)` | stopped at 2.0 s; next run OK | stopped at 2.0–2.1 s; next run OK | frame deadline: worker terminated |
| Same, after printing | output kept, stopped at 2.0 s | same | same |
| Stop after 300 ms of running | cancelled at 296 ms; next run OK | at 294 ms; next run OK | worker terminated |
| Unbounded recursion | stack limit ("Maximum call stack size exceeded") in 1 ms | "too much recursion" in 3 ms | browser stack |
| `new char[1 MiB]` in a loop | "an allocation of 1048576 bytes failed" at 63.4 MiB | same | 64 MiB memory maximum |
| `vector` growth | failed allocating 32 MiB at 33.1 MiB | same | same |
| `malloc` until `NULL` | `malloc` returned `NULL` after 62 MiB; program exited normally | same | same |
| One 200 MiB `vector` | allocation failure at once | same | same |
| Output flood with `endl` | cut at exactly 65,536 characters (6,665 messages) | same | worker writer, then frame |
| Output flood without flush | cut at 65,536 (65 messages) | same | same |
| One 10 MB `fwrite` | cut at 65,536; only that part left the worker | same | worker writer |
| Write a file, open `/etc/passwd`, read `HOME` | write fails, open fails, `HOME` absent | same | no preopened directories, no environment |
| Program importing `env.fetch` | refused before running ("program imports env.fetch") | same | frame import check |
| WASI `sock_accept` | answered ENOSYS (exit code 52) | same | WASI implementation |

### Compiler phase (512 MiB, 20 s, 16 KiB)

| Probe | Chromium 153 | Firefox 157 | Bounded by |
|---|---|---|---|
| Template recursion, depth 128 | normal Clang error in 28–32 ms | 42–43 ms | `-ftemplate-depth` |
| Template recursion, depth 192 or 256 | **compiler crashed** (`RangeError: Maximum call stack size exceeded`); replaced; next run OK | normal Clang error | worker stack (Chromium is smaller) |
| `constexpr` loop of 10⁸ steps | Clang's step limit, error after 5.8–6.0 s | 6.6–7.0 s | Clang's `constexpr` step limit |
| 5,000 or 20,000 nested parentheses | "bracket nesting level exceeded maximum of 256" in ~30 ms | ~40 ms | `-fbracket-depth` |
| Macro expansion to 2¹⁶ terms | compiles in 3.1–3.4 s, runs | 3.7–3.9 s | — (completes) |
| Macro expansion to 2³⁰ terms, 512 MiB cap | "LLVM ERROR: out of memory" after 7.8–8.1 s; compiler replaced; next run OK | after 8.9–9.1 s | compiler memory maximum |
| Same, 256 MiB cap | after 4.0 s | after 5.0 s | same |
| Compile deadline (1 s test value, the 2¹⁶ case) | "compilation took longer than 1000 ms" at 1.00 s; replaced; next run OK | at 1.02 s | frame timer: worker terminated |
| Stop 300 ms into compiling | cancelled at 301 ms; next run OK | 301 ms | worker terminated |
| `#include "/etc/passwd"` | "file not found" | same | compiler's in-memory file system |
| `#if __has_include("main.wasm")` of an earlier compilation | not visible | same | fresh in-memory tree per call |

### Loading

| Probe | Chromium | Firefox |
|---|---|---|
| Stop while loading (frame removed 50 ms after start) | a new sandbox loaded in 1.5 s and ran | 3.1 s, ran |
| Stop at 300 ms (Chromium had finished loading, Firefox hadn't) | new sandbox ready in 1.5 s, ran | 2.9 s, ran |

Workers end with their frame's document (upstream: HTML specification);
the old frame's workers can't be counted after removal, so this is inferred
from the next sandbox working and the frame count returning to 1.

### Independence and lifecycle

- A `static` counter printed `runs=1` on two consecutive runs; a macro and a
  global defined by one program weren't visible to the next; a file written
  by one program couldn't be read by the next (writes fail anyway).
- In the probe's default mode one compiler worker is reused between
  compilations; no leakage was seen, but Clang's in-process state isn't
  designed to be shared. Measured costs of a **fresh compiler per
  compilation**: started at once after each compilation, 6–17 ms of waiting
  back to back; started only when the next compilation begins (so at most
  one worker of either kind is ever alive), 39–63 ms. Recommended: the
  second ("sequential"), for a clean compiler every time.
- After 80+ runs including every failure above: 1 compiler alive, 0 programs
  alive, at most 2 workers alive at once, 0 object URLs outstanding, 0
  sandbox violations, 1 frame.

**What is bounded:** compile time (frame timer), compiler WebAssembly
memory (rewritten maximum), diagnostics (cap), program time (frame timer),
program memory (linker maximum, checked by the frame), program output (two
caps), loading (frame removal). **What is not bounded:** the browser's
memory for compiled code and JavaScript heaps outside the WebAssembly
memories (section 6), and the browser's own behaviour. Clang's limits
(`-ftemplate-depth`, `-fbracket-depth`, `constexpr` steps) are helpful but
are not boundaries; the compiler's worker and timer are.

## 6. Download, startup, compile and run costs

| File | Bytes | gzip -9 | Brotli 11 |
|---|---|---|---|
| `llvm.core.wasm` | 75,532,134 | 22,804,749 | 15,100,695 |
| `llvm-resources.tar` (headers, libc++, wasi-libc) | 29,665,280 | 4,264,980 | 2,710,347 |
| classic loader | 254,062 | 24,913 | 18,851 |
| three small cores | 43,871 | 16,009 | 13,431 |
| **Total** | **105,495,347 (≈ 105.5 MB)** | **≈ 27.1 MB** | **≈ 17.8 MB** |

Python, for comparison, is about 13.9 MB raw. Timings are on a local server,
so they exclude download time (at 10 Mbit/s, 27 MB is about 22 s and
105 MB about 85 s).

| | Chromium 153 | Firefox 157 |
|---|---|---|
| Cold: fetch to compiler ready (local) | 0.5–0.6 s (WebAssembly compile of the main core ~0.1 s) | 1.2–1.4 s (~0.5 s) |
| Second sandbox, files possibly cached | 0.57 s, but 2 of 6 files requested again | 2.1 s, 1 of 6 again |
| Compile, program with `<iostream>` (warm compiler) | 1.03–1.75 s | 1.54–2.39 s |
| Compile, program without `<iostream>` | 0.14–0.77 s | 0.17–0.32 s |
| Run | 0–3 ms | 0–1 ms |
| Compiled program size | ≈ 586–609 KB with `<iostream>`; ≈ 1 KB without | same |
| Restart after a compiler crash, timeout or Stop | next compile + run 1.1–1.6 s (mostly the compile itself) | 1.7–2.0 s |
| Node.js 24 reference (same toolchain, not a browser) | 1.2–1.9 s per compile; 564 MiB peak RSS | |

Memory (resident size of the browser's whole process tree, sampled every
100 ms; an upper bound because shared pages count once per process, and it
includes the browser's own baseline of 414 MiB in Chromium and 647 MiB in
Firefox):

| | Chromium | Firefox |
|---|---|---|
| After loading | 946–948 MiB | 1,907–2,214 MiB (includes a second sandbox started and removed during measurement) |
| Peak while compiling the lesson programs | 1,315–1,461 MiB | 2,154–2,389 MiB |
| Peak, compiler out of memory | 1,320–1,546 MiB | 1,780–1,844 MiB |

These are desktop figures. A phone browser may refuse or kill a tab long
before this; **no device was tested**.

## 7. Hosting

- **Static hosting works (measured).** Everything is served as plain files;
  no server code, no COOP/COEP headers, no `SharedArrayBuffer`.
- **The `/ISeeCode-VI/` subpath works (measured):** with `--base
  /ISeeCode-VI/` the server refuses everything outside the prefix; both
  browsers loaded, compiled the lesson programs (all identical to GCC) and
  ran the stress cases, with no request outside it except Firefox's own
  `/favicon.ico` for the page.
- **GitHub limits (upstream):** files over 50 MiB give a warning on push and
  files over 100 MiB are blocked; a published Pages site may be at most
  1 GB; soft bandwidth limit 100 GB per month. `llvm.core.wasm` (75.5 MB) is
  under the block but over the warning, and each toolchain version adds
  about 105 MB to the repository history if committed.
- The site deploys from `main` with the Jekyll Pages workflow, which copies
  the repository. Committing the toolchain, or downloading it with integrity
  checks in the workflow instead, is an owner decision.
- At the 100 GB monthly soft limit, 105 MB per uncached learner (or 27 MB if
  compressed in transit) is roughly 950 (or 3,700) first loads a month.
- Whether GitHub Pages compresses `.wasm` and `.tar` **was not verified**.

## 8. Privacy

- Source never leaves the device: the sandbox has `connect-src 'none'`, the
  compiler's fetch only answers from memory, and the compiled program has
  no network import. Both runs logged only the expected toolchain, page and
  app-module requests.
- No access to the application's storage: the frame has an opaque origin
  (reading the parent document gives `SecurityError`), the program has no
  files or environment, and the compiler's file system is in memory and
  rebuilt for every compilation.
- Keeping the 105 MB toolchain between visits would need the application to
  store it (Cache Storage or IndexedDB on the app's origin), because the
  HTTP cache didn't reliably keep it. That is persistent storage on the
  learner's device and would need to be stated in Privacy; it isn't proposed
  without the owner's decision.

## 9. Owner decisions required

1. **Accept the download** (≈ 105.5 MB, 17.8–27.1 MB if compressed),
   downloaded only on the first C++ Run, with the size stated before it
   starts — or keep C++ explain-only.
2. **Accept the device-memory risk**, or require a phone/tablet test before
   any release (recommended either way).
3. **How the toolchain is hosted:** committed to the repository (a 75.5 MB
   file and ~105 MB per version) or fetched and checked during the Pages
   build.
4. **Whether to store the toolchain on the device between visits** (Cache
   Storage), with a Privacy note, or accept downloading it again.
5. **The supported subset**: C++17, no exceptions, no threads, no files,
   input before the run, undefined behaviour only partly detected (null
   writes and uninitialised reads not).
6. **The supplier risk and licences**: an unofficial, recently moved
   packaging project; notices must be collected and the ISC/Apache-2.0
   difference settled before vendoring.

## 10. If not approved: alternatives without remote execution

- Keep C++ explain-only (today's state).
- Wait for a smaller browser build of Clang, or a C++ interpreter compiled
  to WebAssembly (for example Cling/clang-repl-based projects), and evaluate
  it separately; neither was probed, and an interpreter isn't the same as
  compiling C++.
- Server-side compilation is excluded by the handoff without a product and
  privacy decision.

## 11. Proposed bounded implementation checkpoint (only if approved)

**Stage 7F, C++ Run for the beginner slice**, following sections 3–5:

1. Vendor (or build-fetch, per decision 3) `@yowasp/clang@22.0.0-git20542-10`
   with registry integrity, original and prepared SHA-256, complete licence
   notices and a reproduction script; lower the compiler memory maximum to
   512 MiB (or 256 MiB) when preparing and re-check it in the frame.
2. Reuse the existing sandbox policy and messaging. Two workers with
   separate limits: compiler (20 s, capped memory, 16 KiB diagnostics,
   fixed flags including `-ftemplate-depth=128`, a fresh compiler for every
   compilation, at most one worker alive), program (2 s, 64 MiB,
   import check, 64 KiB output, fresh for every run).
3. States: downloading (with size), preparing, compiling, running, then
   compile error, link error, runtime failure, timeout (compile or run),
   memory limit (compiler or program), stack limit, output limit, stopped,
   load failure. Line and column for compile errors; learner wording for
   link errors and traps; library-header notes hidden by default.
4. Input entered before Run, and stated as such; no interactive input.
5. Browser tests with the real toolchain in Chromium and Firefox covering
   every probe in sections 4 and 5, all C++ lesson programs against GCC,
   `/ISeeCode-VI/` subpath, language switching and stale results.
6. Privacy, Help, About and Terms (drafts) updated with the download size
   and the subset; WebKit and real devices recorded as untested unless
   tested. JavaScript and Python runners unchanged.

## 12. Measured, upstream and unverified, in one place

- **Measured here:** everything in sections 4–6, the subpath and request
  logs, the reported versions and checksums, the template-depth crash.
- **Upstream claims relied on:** licences of LLVM, libc++ and wasi-libc;
  GitHub's file, site and bandwidth limits; the YoWASP driver's note that it
  deviates from the real Clang driver; workers ending with their document.
- **Not verified:** WebKit/Safari, any phone or tablet, real network
  download times, GitHub Pages compression, interactive input, exceptions
  with `-fexceptions` (not attempted), headers beyond those listed, an
  independent security review.

## 13. Sources (accessed 18 October 2026)

- npm registry metadata for `@yowasp/clang` (version, `latest` tag, publish
  time, integrity, `license: ISC`).
- YoWASP Clang: <https://codeberg.org/YoWASP/clang> (commits of 11–13 March
  2026 including "Upgrade to LLVM 22.1.0"; `LICENSE.txt` Apache-2.0),
  <https://github.com/YoWASP/clang> (archived 11 March 2026), package README
  (`runClang` driver behaviour).
- LLVM, [Developer Policy: copyright, licence and patents](https://llvm.org/docs/DeveloperPolicy.html#copyright-license-and-patents)
  (Apache-2.0 with LLVM exception).
- wasi-libc, <https://github.com/WebAssembly/wasi-libc> (licence files
  `LICENSE-APACHE`, `LICENSE-APACHE-LLVM`, `LICENSE-MIT`).
- GitHub Docs, [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)
  and [About large files on GitHub](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github).

## 14. Probes and how to reproduce

`scripts/cpp-feasibility/` (no vendored toolchain; see its
[README](../../scripts/cpp-feasibility/README.md)). Runs of 18 October 2026:

```bash
export CHROMIUM_PATH=~/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
node scripts/cpp-feasibility/run.mjs --out cpp-report.json            # every section
node scripts/cpp-feasibility/run.mjs --base /ISeeCode-VI/ \
  --only lessons,compile-stress,template-depth,load-cancel             # subpath, depth 128, Stop while loading
node scripts/cpp-feasibility/run.mjs --compiler-cap-pages 4096 \
  --only lessons,compile-stress                                        # 256 MiB compiler
node scripts/cpp-feasibility/run.mjs --only compile-stress             # with the compile-deadline probe
```

The first full run used `-ftemplate-depth=256`; that setting crashed the
compiler in Chromium, so the harness now uses 128 and the compiler-stress,
template-depth, lesson and load-cancel sections were run again with it (the
sections in the tables above that mention depth come from those runs). The
other sections don't involve deep templates and weren't repeated. Reports
are JSON written to the given path; they include local process
measurements and are not committed.
