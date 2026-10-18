# C++ execution feasibility (Stages 7E and 7F)

Stage 7E assessment of 18 October 2026 on `feature/beginner-companion-v1` at
`23fc0ca`; Stage 7F adoption-blocker review the same day at `b17979f`
(section 0); Stage 8A desktop reassessment at `7211fa8` (section 0A).
**Status: hold for the owner's distribution decisions (section 0A.4). C++
Run remains unavailable**; nothing here is production code, no toolchain is
vendored or added to the deployment, and the JavaScript and Python runners
are unchanged. Nothing here is legal advice or legal approval.

## 0A. Stage 8A: desktop reassessment

The owner removed the real-device gate for a desktop release (desktop
Chromium and Firefox first) and accepted the desktop download and resource
cost for continued investigation, on conditions. This section reassesses the
Stage 7F hold on that basis. Section 15 (devices) is no longer a blocker for
a desktop decision; it stays in place for later mobile work.

### 0A.1 The owner's desktop conditions against the probed design

| Condition | Probed design (sections 3, 5, 7, 8) | Met? |
|---|---|---|
| Loading is explicit and on demand | The toolchain is fetched only when C++ Run is first used; nothing loads at startup | Yes, by design; an implementation must keep it so (and test that no toolchain request happens on page load) |
| Approximate download disclosed before first load | ≈ 27 MB in transit with gzip (GitHub Pages serves `.wasm` gzip, measured for small files), ≈ 105.5 MB once decompressed | To implement: a confirmation stating "about 27 MB" before the first download |
| No toolchain download at ordinary startup | As above | Yes |
| No persistent cache yet | HTTP cache only (section 8); no Cache API or IndexedDB copy | Yes |
| Time, memory, output, cancellation, isolation unchanged | Compiler: 20 s, 512 MiB (256 MiB measured), 16 KiB diagnostics; program: 2 s, 64 MiB, 1 MiB stack, 64 KiB output; Stop in every phase; opaque sandbox, no network or storage (sections 3–5) | Yes, measured in desktop Chromium and Firefox |

Desktop costs stay as measured in Stage 7E: 1.0–2.4 s compile per run and
browser process-tree peaks of 1.0–1.5 GiB (Chromium) and 1.4–2.4 GiB
(Firefox), upper bounds. **Technically, nothing found blocks a desktop C++
Run.** What remains is distribution (0A.2–0A.4).

### 0A.2 Distribution requirements, resolved from primary sources

| Requirement | Stage 8A result | State |
|---|---|---|
| **YoWASP licence (open question 1)** | The pinned npm tarball itself contains `README.md` (SHA-256 `7af9b70e…f7480`, identical to `npmjs/README.md` at release commit `409b7dfd`) saying: "This package is covered by the Apache 2 license (LICENSE.txt), which is the same as the (base) LLVM license." The repository's `LICENSE.txt` at that commit is the Apache-2.0 text (no copyright line, no NOTICE file). Only the `package.json` `license` field (from `npmjs/package-in.json`) says ISC; no ISC text ships with the package. The YoWASP runtime package, a different package by the same author, ships a real ISC licence with "Copyright (C) Catherine <whitequark@whitequark.org>" | **Narrowed, not closed** (0A.3) |
| **Third-party code in `llvm.core.wasm` (open question 3)** | Source audit of `llvmorg-22.1.0` (`4434dabb`, the YoWASP patch's parent) over the directories built (`llvm/lib`, `clang/lib`, `lld`, `third-party`), following LLVM's rule that third-party code has its own licence file or per-file terms (`llvm/LICENSE.TXT`). Found and added to the notice bundle: Henry Spencer regex (`COPYRIGHT.regex`), Todd C. Miller `strlcpy`, xxHash (BSD-2-Clause), BLAKE3 (CC0-1.0 or Apache-2.0), ConvertUTF and Unicode name data (Unicode licence), MD5 (public domain with permissive fallback). SHA-1 and SHA-256 say public domain (no notice required; listed). SipHash is relicensed under the LLVM licence. **Measured in the binary:** zlib and zstd are not linked ("LLVM was not built with LLVM_ENABLE_ZLIB…", same for zstd); BLAKE3 is (its source path appears). Not compiled for WASI: rpmalloc (off unless enabled), the MSVC setup API header (`#ifdef _WIN32`). Resource headers in `llvm-resources.tar` with their own MIT-style notices (for example `keylockerintrin.h`) carry the notice inside the shipped file | **Resolved at source-directory level**; a per-object link map would need a rebuild |
| **wasi-sdk 29 sysroot linked into the compiler** | wasi-sdk 29 uses LLVM `222fc11f` (21.1.4) and wasi-libc `ac020b86`; their `LICENSE.TXT`/licence files are byte-identical to the pinned 22.1.0 and `2fc32bc8` files (SHA-256 compared), so the same notices cover them | **Resolved** |
| **WASI adapter (open question 4)** | jco 1.15.1's `lib/wasi_snapshot_preview1.command.wasm` (npm tarball, integrity checked) is git blob `b3cef88f`, last changed in jco commit `63cb4d11c2` "deps: latest toolchain for Wasmtime@30"; jco's wasmtime submodule is `4b6e9615` (workspace version 30.0.1, licence Apache-2.0 WITH LLVM-exception). The file is committed as a binary; jco records no build step, and it is **not** byte-identical to the `wasi_snapshot_preview1.command.wasm` assets of Wasmtime 30.0.0, 30.0.1 or 30.0.2. `llvm.core2.wasm` (37,626 B) is derived from it by `jco new` (57,236 B) | **Licence resolved; exact build source unverified** |
| **Artifact/source correspondence** | Unchanged from 7F: tarball → release commit → pinned LLVM, wasi-libc and patch (2.1). Additionally, the binary contains build paths under `/workspace/YoWASP/clang/llvm-src/…`, consistent with that tree. No byte-for-byte rebuild: the build downloads wasi-sdk 29 without a checksum and uses a CI cache | **Not proven by rebuild**; the permissive licences found don't require ISeeCode to offer source |
| **Pinned acquisition and integrity** | `toolchain.mjs`: exact version, sha512 tarball integrity, verified registry signature (7F). New `notices.mjs`: fetches the 28 licence and notice sources at pinned revisions (LLVM, wasi-libc, YoWASP, jco, wasmtime, `@yowasp/runtime` 11.0.67, nanotar 0.2.1), checks each SHA-256 (npm tarballs also by sha512) and writes `THIRD-PARTY-NOTICES.txt` to a temporary folder; any mismatch fails. Run on 18 October 2026: all 28 verified (≈ 222 KB) | **Resolved** (assembled in a temporary folder, not vendored) |

Shipping several licence texts is not treated here as resolving which
licence governs; 0A.3 explains what remains.

### 0A.3 The remaining licence ambiguity, precisely

The package states two licences for YoWASP's own code (the `lib/api.js`
driver bundled in `bundle.js`; LLVM and the libraries have their own,
unambiguous licences). They don't impose conflicting obligations: both
permit redistribution, and the Apache-2.0 conditions (give the licence
text, keep notices, mark changes; no NOTICE file exists) include more than
ISC's single condition (keep the copyright and permission notice). The
ambiguity is which grant the author made for this artifact. The package's
own README and repository say Apache-2.0; only the metadata field says ISC.

**Why it can block distribution:** if the owner (or a reviewer) requires a
single, unambiguous licence grant for every redistributed file, this file
doesn't have one, and only the author can supply it. If the owner accepts
the README and repository statement as the grant, with the metadata field
recorded as an inconsistency, nothing else in the licence review blocks
distribution.

**Owner question (short form):**

> The YoWASP Clang package we'd ship says "covered by the Apache 2 license"
> in its README and repository, but its package.json says ISC. Both are
> permissive and we'd comply with Apache-2.0 (and credit the author as ISC
> would require). Do you accept the README/repository statement as the
> licence, or do you want me to ask the maintainer to confirm (which needs
> your authorisation to contact them)?

### 0A.4 Decision: hold for distribution decisions; technically ready to proceed

**Recommendation: proceed to a desktop C++ Run implementation only after
the owner answers 1–3 below.** No toolchain is vendored and C++ Run stays
unavailable until then.

1. **Licence reading** (0A.3): accept the Apache-2.0 statement, or authorise
   contacting the maintainer.
2. **Provenance gaps accepted as recorded risks:** the adapter's exact build
   source and the absence of a byte-for-byte rebuild (0A.2); neither is a
   licence obligation found here.
3. **Hosting:** build-time acquisition during the Pages build with the
   pinned checks of `toolchain.mjs` and `notices.mjs` (recommended, 7.3), and
   whether the build may depend on the npm registry and the upstream source
   hosts or should use mirrored copies.

Still open from Stage 7F and unchanged: the supported-subset wording (4.1),
the supplier risk, and the About/notices placement of binary notices (7F
open question 2). If approved, section 11 is the implementation checkpoint,
with the device review (step "after the device review") replaced by the
desktop conditions in 0A.1.

Evidence is from real runtime probes (`scripts/cpp-feasibility/`) in
Chromium 153.0.8010.12 (Chrome for Testing, headless shell) and Firefox 157.0
on Linux (WSL2), Playwright 1.64.1, served from a local static server.
WebKit, Safari, real phones and tablets, and real network downloads were
**not tested**. Each statement below is marked where it matters as
*measured* (by these probes), *upstream* (a claim in the supplier's or a
standard's documentation, not checked here) or *assumed* (neither).

## 0. Stage 7F: adoption blockers

Stage 7F asked whether the tested toolchain can be distributed and whether it
is usable on learner devices. Short answer: **distribution looks achievable
under permissive licences, and the notice set and a pinned, verifiable
acquisition can be assembled, but device usability is unproven because no
real phone or tablet was available here.** Recommendation: **hold** — don't
start a C++ Run implementation until the owner has run the device review
(section 15) on at least one Android phone and one iPhone or iPad and has
taken the decisions in section 9.

| Blocker (from Stage 7E) | Stage 7F result | State |
|---|---|---|
| Licence mismatch: npm says ISC, repository says Apache-2.0 | Explained, not resolved: the ISC field comes from YoWASP's npm template (`npmjs/package-in.json`); the repository's `LICENSE.txt` is the Apache-2.0 text without a copyright line. Both are permissive; neither covers LLVM or wasi-libc, which carry their own licences (2.2). Which one governs YoWASP's own glue code is a question for the maintainer or a lawyer | **Open** (shipping both texts is the conservative option; not a legal conclusion) |
| No licence notices in the package | Every component inside the four files identified, with its upstream licence file (2.2). A complete notice bundle can be assembled from primary sources; one gap: the exact third-party code compiled into `llvm.core.wasm` (stripped) needs a source-level audit | **Assemblable, not assembled** |
| Provenance of the tested files | Traced: npm tarball → YoWASP release commit `409b7dfd` → LLVM `llvmorg-22.1.0` (`4434dabb`) plus one YoWASP patch (`9560ae0f`) and wasi-libc `2fc32bc8` (2.1). Registry signature verified. Not cryptographically proven (no npm provenance attestation); not rebuilt from source | **Mostly resolved** |
| Supplier risk (GitHub repository archived) | Development moved to Codeberg (active in March 2026); same maintainer and CI. Still a small unofficial project; the repository has no security policy file and promises no support | **Accepted risk, owner decision** |
| Download size; GitHub Pages compression unknown | Measured on GitHub Pages: `.wasm` is served gzip (not Brotli), `cache-control: max-age=600`. Measured transfer of the toolchain with gzip: 27.1 MB (local server serving gzip like Pages). Large-file and `.tar` behaviour on Pages not measured (7) | **Partly resolved** |
| Hosting in the repository (75.5 MB file) | Recommended instead: fetch, verify and prepare during the Pages build, not committed (7.3) | **Plan written; owner decision** |
| Cache between visits | Options and costs written (8); nothing added | **Owner decision** |
| Device memory and tab stability | Review harness built and checked on desktop; **no real device tested** (15) | **Open — owner test needed** |
| Undefined-behaviour gaps, crash locations, exceptions, threads | Documented as limits of the supported subset, with what "succeeded" means (4.1). New in 7F (measured): `long` is 32-bit, so a `long` passing 2147483647 stops with an overflow trap where GCC prints the value; `long double` output stops the program unless an extra library is linked; `sleep_for` doesn't wait in the probe's WASI host | **Documented; exceptions and crash locations not fixable without changing the toolchain** |

## 1. Recommendation

*Stage 7E wording; Stage 7F (section 0) changes the next step to a hold
until real devices are tested.* **Feasible only with conditions (conditional
go), and the conditions are heavier than for Python.** A beginner slice of C++17 can be compiled and run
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
   (one file is 75.5 MB). That is about 7.6 times Python's. GitHub Pages
   serves `.wasm` with gzip (measured in Stage 7F; large files and `.tar`
   not measured), so expect about 27 MB in transit. The browsers' HTTP caches
   did not reliably keep the files between loads (measured: on a second load
   Chromium fetched 2 of the 6 files again, Firefox 1).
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
   state different licences (section 2.2).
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

### 2.1 Provenance chain (Stage 7F, primary sources)

| Link | Evidence | Strength |
|---|---|---|
| Tarball → registry | sha512 integrity pinned in `toolchain.mjs` and checked on every download; `npm audit signatures` on a clean install: "1 package has a verified registry signature". **No provenance attestation** is published for this version | Verified (registry signature), not a build attestation |
| Tarball → YoWASP release commit | The YoWASP CI (`.forgejo/workflows/package.yml`) publishes to npm only from the `release` branch; `npmjs/prepare.py` sets the version to `<llvm git describe>-<YoWASP commit count − 1>`. The `release` branch head `409b7dfdbd5e` ("[autorelease] Upgrade to LLVM 22.1.0", 12 March 2026) has 11 commits, giving `-10`; npm publish time 10:56 UTC the same day; the bundle's `version` constant matches | Strong but circumstantial |
| YoWASP commit → LLVM | Submodule `llvm-src` at `9560ae0f2cc440e4fc891fddbc119da6f56daa59` (codeberg.org/YoWASP/llvm-project), the exact revision `clang --version` reports. That commit is one patch, "Conditionalize use of POSIX features missing on WASI/WebAssembly" (23 files, +164/−30), on parent `4434dabb69916856b824f68a64b029c67175e532`, which is upstream `llvmorg-22.1.0` ("Bump version to 22.1.0") | Verified against upstream |
| YoWASP commit → wasi-libc | Submodule `wasi-libc-src` at `2fc32bc81b9f07f8d9525edea59bfbaf760c06d6` (github.com/WebAssembly/wasi-libc), the commit upstream tags `wasi-sdk-31` and `wasi-sdk-32` | Verified against upstream |
| Build environment | `build.sh` downloads the prebuilt **wasi-sdk 29** release (no checksum) to compile Clang itself, so wasi-sdk 29's sysroot (its wasi-libc, libc++, compiler-rt) is linked into `llvm.core.wasm`. The learner-program sysroot in `llvm-resources.tar` is built separately from the pinned LLVM and wasi-libc sources: libc++/libc++abi with `LIBCXX_ENABLE_EXCEPTIONS=OFF`, threads enabled against an external thread API, filesystem enabled, ABI v2. LLVM is built `MinSizeRel` with assertions, threads off, LTO, `--max-memory=4294967296`, 8 MiB stack | Read from the build script at `409b7dfd` |
| JavaScript and adapter | `bundle.js` (esbuild) contains YoWASP's `lib/api.js`, `@yowasp/runtime` 11.0.67, nanotar 0.2.1 (identified by comparing code) and jco 1.15.1's generated bindings; `llvm.core2.wasm` is the WASI preview 1 → 0.2.3 adapter that `jco new --wasi-command` adds (its imports are `wasi:*@0.2.3`) | Measured from the files |

**Reproducible acquisition: yes** (pinned version, sha512, verified registry
signature, pinned SHA-256 of every prepared file). **Reproducible build from
source: not established.** Rebuilding LLVM was not attempted; the build uses
an unpinned prebuilt wasi-sdk download and a CI cache, and upstream doesn't
claim byte-for-byte reproducibility. The source revisions are pinned and
public, which is what the permissive licences need; nothing obliges
ISeeCode to offer source.

### 2.2 Components, licences and notices to ship

Every licence below is as stated by the upstream file named; whether these
statements are sufficient is for the owner (and, if wanted, a lawyer).

| Component | Where it is | Exact source | Licence (upstream file) | Notice text to ship |
|---|---|---|---|---|
| YoWASP Clang packaging and `lib/api.js` | `bundle.js` | codeberg.org/YoWASP/clang `409b7dfd` | npm `package.json`: ISC; repository `LICENSE.txt`: Apache-2.0 (no copyright line, no NOTICE file) | Both texts, with the npm author attribution (open question 1) |
| `@yowasp/runtime` 11.0.67 (WASI host for the compiler) | `bundle.js` | npm, `LICENSE.txt` in its package | ISC | Its `LICENSE.txt` |
| nanotar 0.2.1 (tar reader) | `bundle.js` | npm, `LICENSE` in its package | MIT | Its `LICENSE` |
| jco 1.15.1 generated bindings and WASI adapter | `bundle.js`, `llvm.core2.wasm` (and the small `core3`/`core4` modules) | github.com/bytecodealliance/jco | Apache-2.0 WITH LLVM-exception (npm metadata; root `LICENSE`, no NOTICE) | jco's `LICENSE`. The adapter's own origin and version inside jco are not traced (open question 4) |
| LLVM, Clang, LLD 22.1.0 + YoWASP patch | `llvm.core.wasm` | `llvmorg-22.1.0` + `9560ae0f` | Apache-2.0 WITH LLVM-exception; legacy NCSA text in each `LICENSE.TXT`; no NOTICE file at the repository root | `llvm/LICENSE.TXT`, `clang/LICENSE.TXT`, `lld/LICENSE.TXT`, plus third-party code compiled in, for example `llvm/lib/Support/COPYRIGHT.regex` (Henry Spencer regex), `llvm/lib/Support/BLAKE3/LICENSE` (CC0-1.0 or Apache-2.0), `third-party/siphash`. **The complete list needs a source audit** (open question 3) |
| wasi-sdk 29 sysroot linked into the compiler | `llvm.core.wasm` | github.com/WebAssembly/wasi-sdk release 29 (wasi-libc tag `wasi-sdk-29` = `ac020b86`) | as the two rows below | as the two rows below |
| libc++, libc++abi, compiler-rt builtins 22.1.0, Clang resource headers | `llvm-resources.tar`; **linked into every compiled learner program** | `llvmorg-22.1.0` + `9560ae0f` | Apache-2.0 WITH LLVM-exception (the exception is written for runtime code embedded in compiled programs); legacy dual NCSA/MIT text in `libcxx`, `libcxxabi`, `compiler-rt` `LICENSE.TXT` | Those three `LICENSE.TXT` files |
| wasi-libc | `llvm-resources.tar`; **linked into every compiled learner program** | `2fc32bc8` | "multi-licensed under Apache-2.0 WITH LLVM-exception, Apache-2.0 and MIT"; third-party parts: dlmalloc (CC0), emmalloc (MIT), cloudlibc (BSD-2-Clause), musl (MIT), musl-fts (BSD-3-Clause) | `LICENSE`, `LICENSE-APACHE`, `LICENSE-APACHE-LLVM`, `LICENSE-MIT`, `libc-top-half/musl/COPYRIGHT`, `libc-bottom-half/cloudlibc/LICENSE`, `fts/musl-fts/COPYING`, dlmalloc and emmalloc notices from their source files |

**Redistribution readiness: assemblable, not assembled.** No component found
forbids redistributing these files on a public site, and the obligations
found are notice obligations. An implementation stage would collect the
files above at the pinned revisions (as Stage 7D did for Pyodide), ship
them with the toolchain and link them from About. Open questions, not
answered here and not to be assumed:

1. Which licence the YoWASP project intends for its own code (ISC in npm,
   Apache-2.0 in the repository). Shipping both texts is the conservative
   option; only the maintainer can say which is intended. Contacting the maintainer
   needs the owner's authorisation.
2. Whether ISeeCode's About/notice page is the right place for binary
   notices (Apache-2.0 and the BSD licences ask for notices "in the
   documentation and/or other materials provided with the distribution").
3. The exact third-party code linked into `llvm.core.wasm` and wasi-sdk
   29's sysroot (needs a build-configuration audit of LLVM's sources, or the
   maintainer's list).
4. The WASI adapter's upstream source and version inside jco 1.15.1.
5. Learner programs contain libc++ and wasi-libc object code. They are
   built and run only on the learner's device and not distributed by
   ISeeCode; the LLVM exception is designed for this case, but this is an
   interpretation, not legal approval.

### 2.3 Prepared files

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

### 4.1 Supported capabilities and what "succeeded" means (Stage 7F)

**Tested target:** Clang 22.1.0 and libc++ 22.1.0 compiling for
`wasm32-unknown-wasip1`: 32-bit WebAssembly, WASI preview 1, one thread,
`-std=c++17 -O1` with the fixed flags above, run by a minimal WASI host
written for the probe (standard output and error, input given before the
run, clocks, random; no files, environment, network or sleeping). **This is
not "C++17 support".** Selected C++17 programs produce GCC's output; the
language and library are restricted as follows, and anything not listed in
this section was not tested.

| Area | What happens | Evidence |
|---|---|---|
| Exceptions | `try`, `throw`, `catch` are compile errors ("cannot use 'throw' with exceptions disabled"). libc++ itself is built without exceptions upstream (`LIBCXX_ENABLE_EXCEPTIONS=OFF`), so library errors that would throw (for example `vector::at` out of range) print a message on standard error and stop the program; they can't be caught. A failed `new` is reported as the memory limit | measured; build script |
| Threads | `<thread>` compiles; creating a `std::thread` stops the program ("thread constructor failed"). No parallelism | measured |
| Waiting | `std::this_thread::sleep_for(100ms)` returned at once ("slept less than 100 ms"; GCC: 100+). The probe's WASI host answers `poll_oneoff` with "not supported" | measured (a host limitation, fixable in an implementation) |
| `long` and pointers | `long`, pointers and `size_t` are 32-bit (GCC on x86-64 Linux: 64-bit); `LONG_MAX` is 2147483647. `long big = 2147483647; big + 1` **stops with an overflow trap** where GCC prints 2147483648. `long long` is 64-bit as usual | measured |
| `long double` output | `cout << 1.5L` and `printf("%Lf")` stop the program: "Support for formatting long double values is currently disabled. To enable it, add -lc-printscan-long-double to the link". `long double` is 16 bytes | measured (adding that library was not tested) |
| Random numbers and time | `std::random_device`, `rand`/`srand`, `time` work (two `random_device` values differed; `time` > 0) | measured |
| Input | Input typed before Run; reading to end of input works (`getline` loop counted 3 lines, as GCC) | measured |
| Files, environment, network | Opening files fails, environment variables are absent, no network functions | measured |
| Newer C++ | C++20 code is rejected under `-std=c++17`, but with a less helpful first error than GCC's ("expected body of lambda expression" vs GCC's "'requires' only available with '-std=c++20'") | measured |
| Compile errors | Clang diagnostics with `main.cpp:line:column`, a caret and often a fix-it; capped at 20 errors and 16 KiB. Notes can point inside library headers (`/usr/include/c++/v1/…`) | measured |
| Link errors | `wasm-ld` messages without a source line, naming a temporary object file (for example "undefined symbol: helper()") | measured |
| Runtime failures | Reported as a kind (trap, stack, memory, timeout, output limit, exit code) with the program's output so far; **no source line or column**, only WebAssembly function names from the engine's stack (for example `__original_main`). Debug information was not added or mapped | measured |
| Undefined behaviour **caught** | Signed integer overflow, out-of-bounds indexing of arrays of known size, integer division by zero (all stop the program with a trap, no line) | measured |
| Undefined behaviour **not caught** | Writing through a null pointer (address 0 is ordinary memory in WebAssembly; the program carries on and exits 0), reading uninitialised variables. Not tested, so not claimed either way: use after free, double free, heap buffer overruns through pointers, dangling references, invalidated iterators, shifts and other `-fsanitize=undefined` checks | measured / not tested |

**What a "succeeded" run means here:** the program compiled with these fixed
flags, ran to the end of `main` (or called `exit(0)`) within 2 s, 64 MiB of
memory and 64 KiB of output, and no sanitizer check or WebAssembly trap
stopped it. It does **not** mean the program is correct or free of undefined
behaviour (a null pointer write can still "succeed"), nor that it behaves
the same with another compiler or on a 64-bit system (`long` is 32-bit
here). A non-zero exit code is reported as that exit code, not as a crash.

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

## 7. Loading and hosting (updated in Stage 7F)

### 7.1 What is loaded

| File | Raw bytes | gzip -9 (computed) | Transferred with gzip (measured, local server serving gzip as Pages does) | Brotli 11 (computed) |
|---|---|---|---|---|
| `llvm.core.wasm` (memory maximum lowered) | 75,532,134 | 22,804,749 | 22,804,749 (+300 B headers) | 15,100,695 |
| `llvm-resources.tar` | 29,665,280 | 4,264,980 | 4,264,980 | 2,710,347 |
| `clang-classic.js` (prepared loader) | 254,062 | 24,913 | 24,913 | 18,851 |
| `llvm.core2.wasm` (WASI adapter) | 37,626 | 13,932 | 13,932 | 11,656 |
| `llvm.core3.wasm` | 5,458 | 1,599 | 1,599 | 1,391 |
| `llvm.core4.wasm` | 787 | 478 | 478 | 384 |
| **Total** | **105,495,347** | **27,110,651** | **27,110,651** | **17,843,324** |

"Measured" is the browser's own Resource Timing (`encodedBodySize`,
`decodedBodySize`) in Chromium loading from the device-review server, which
sends the gzip copies when the browser accepts gzip. It shows the browser
decompressed and accepted the files; it is not a measurement of GitHub
Pages.

**What GitHub Pages does (measured 18 October 2026 with `curl`, sending
`Accept-Encoding: gzip, deflate, br`):** `application/wasm` files on two
Pages sites (628,731 B and 338,756 B) were sent with `content-encoding:
gzip`, never Brotli, with `cache-control: max-age=600` and a weak ETag.
Not measured: a file anywhere near 75 MB, `application/x-tar`, or this
project's site (it currently returns 404). **So plan for about 27 MB in
transit, and verify on a test deployment before release.**

### 7.2 Constraints

- **Static hosting works (measured).** Plain files; no server code, no
  COOP/COEP headers, no `SharedArrayBuffer`.
- **The `/ISeeCode-VI/` subpath works (measured)** with the desktop probe
  and with the device review, both served under the prefix with everything
  outside it refused.
- **GitHub limits (upstream):** Git warns above 50 MiB and blocks files above
  100 MiB; a published Pages site may be at most 1 GB; deployments time out
  after 10 minutes; soft bandwidth limit 100 GB per month — roughly 3,700
  first loads a month at 27 MB, before the rest of the site.
- **File checks work without a secure context (measured in desktop
  Chromium at a non-local address):** the device review on a plain-http address (`isSecureContext` false, no
  `crypto.subtle`) loaded every file through `fetch` integrity (SHA-256).
  The real site is HTTPS, so it can check both ways.

### 7.3 Recommendation: acquire during the Pages build, don't commit

Committing the toolchain would put a 75.5 MB file and about 105 MB per
toolchain version into the repository's history permanently. Instead, a
later implementation stage would add one build step (not added now) that,
before the Pages artifact is uploaded:

1. runs `npm pack @yowasp/clang@22.0.0-git20542-10` and checks the
   tarball's sha512 against the value pinned in the repository (and
   `npm audit signatures` on a lockfile install);
2. prepares the files exactly as `scripts/cpp-feasibility/toolchain.mjs`
   does (memory maximum, classic loader) and checks each prepared file's
   SHA-256 against values pinned in the repository;
3. copies them and the notice bundle into the site output under a
   versioned path (for example `vendor/clang-22.1.0-yowasp10/`), so a
   toolchain change is a new URL and old caches never mix versions.

**Failure behaviour:** any mismatch, a registry outage or a missing file
fails the build, and the previous deployment stays online (fail closed).
In the browser, a missing, truncated or altered file fails its integrity
check and C++ Run reports a load failure; nothing partial is used (standard
`fetch` integrity behaviour; the C++ harnesses didn't test a tampered
file, the Python runner's tests did for its own files). The
workflow change, a 10-minute deployment budget check and a test deployment
are owner decisions for that stage. An unchanged `npm` registry is an
external dependency of every build; mirroring the tarball (for example as
a release asset of this repository) would remove it but is again a
repository-size decision.

## 8. Privacy and caching (updated in Stage 7F)

- Source never leaves the device: the sandbox has `connect-src 'none'`, the
  compiler's fetch only answers from memory, and the compiled program has
  no network import. Every run logged only the expected toolchain, page and
  app-module requests.
- No access to the application's storage: the frame has an opaque origin
  (reading the parent document gives `SecurityError`), the program has no
  files or environment, and the compiler's file system is in memory and
  rebuilt for every compilation.

**Caching without persistent storage (today's model):** the browser's HTTP
cache only. Pages sends `max-age=600` and an ETag, so within 10 minutes a
cached file is reused, and later it can be revalidated cheaply (a 304) —
if the browser kept it. Measured: on a second load Chromium fetched 2 of the
6 files again and Firefox 1, so large files may simply be dropped from the
HTTP cache. Expect the 27 MB download again on some visits.

**Optional persistent cache (not added; owner decision).** The application
(not the sandbox, which has no storage) could keep the verified files in the
Cache API or IndexedDB on the site's origin:

| Aspect | What it means here |
|---|---|
| Storage cost | About 105.5 MB on the device (the files are stored decompressed). |
| Quota (upstream, MDN) | Chromium: up to 60% of disk per origin; Firefox: the smaller of 10% of disk or 10 GiB per site in best-effort mode; Safari browser: about 60% of disk (earlier versions: 1 GiB initially). Exceeding it fails with `QuotaExceededError`, which must fall back to downloading. |
| Eviction (upstream, MDN) | Best-effort data is evicted least-recently-used under storage pressure. Safari, with tracking prevention on, deletes script-created data of an origin with no user interaction in the last seven days of browser use. `navigator.storage.persist()` exempts it from automatic eviction; Firefox asks the user, Chromium and Safari decide silently. |
| Integrity | Re-check SHA-256 when reading from the cache (as from the network), keyed by the versioned path, and delete older versions. |
| Privacy | Persistent storage of program files (not learner data) on the learner's device. Privacy must say so, give the size and offer a way to remove it (Profile or Help); the existing local-data documentation must be updated. A `persist()` prompt in Firefox would be a new permission request. |
| Not affected | Learner source and drafts; the sandbox still has no storage. |

Recommended default if C++ Run is adopted: HTTP cache only, with the
download size stated before the first C++ Run, and the persistent cache as
a separate, explicit later decision.

## 9. Owner decisions required

1. **Run the device review (section 15)** on at least one Android phone and
   one iPhone or iPad, ideally including a low-memory one, and decide
   whether the results meet the proceed criteria. Until then: hold.
2. **Accept the download** (about 27 MB in transit with gzip, 105.5 MB
   decompressed), downloaded only on the first C++ Run with the size stated
   before it starts — or keep C++ explain-only.
3. **Hosting:** build-time acquisition with pinned checks (recommended, 7.3)
   or committing the files; whether the build may depend on the npm registry
   or should use a mirrored copy.
4. **Caching:** HTTP cache only (recommended first) or a persistent cache
   with a Privacy update (8).
5. **The supported subset** and its wording (4.1): C++17, no exceptions, no
   threads, no files, input before the run, 32-bit `long`, undefined
   behaviour only partly detected, no crash locations.
6. **Licences and supplier:** accept shipping both YoWASP licence texts
   pending the maintainer's answer, the notice bundle of 2.2, and the
   supplier risk; and whether to authorise contacting the maintainer about
   the licence question and the third-party list.

## 10. If not approved: alternatives without remote execution

- Keep C++ explain-only (today's state).
- Wait for a smaller browser build of Clang, or a C++ interpreter compiled
  to WebAssembly (for example Cling/clang-repl-based projects), and evaluate
  it separately; neither was probed, and an interpreter isn't the same as
  compiling C++.
- Server-side compilation is excluded by the handoff without a product and
  privacy decision.

## 11. Proposed bounded implementation checkpoint (only if approved)

**A later stage (not 7F), C++ Run for the beginner slice**, only after the
device review (section 15) passes and the section 9 decisions are taken,
following sections 3–5 and 7.3:

1. Acquire `@yowasp/clang@22.0.0-git20542-10` during the Pages build
   (7.3) with registry integrity, signature check, pinned prepared SHA-256,
   the complete notice bundle (2.2) and a reproduction script; lower the
   compiler memory maximum (256 MiB if the device review allows it) when
   preparing and re-check it in the frame.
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

- **Measured here:** everything in sections 4–6; the subpath and request
  logs; the reported versions and checksums; the template-depth crash; the
  provenance chain of 2.1 (against Codeberg, GitHub and the npm registry);
  the registry signature; GitHub Pages' gzip and `max-age=600` for small
  `.wasm` files; gzip transfer and integrity checks on a non-secure origin
  (desktop Chromium, device-review server).
- **Upstream claims relied on:** the licence statements in 2.2; GitHub's
  file, site, deployment and bandwidth limits; browser storage quotas and
  eviction (MDN); the YoWASP driver's note that it deviates from the real
  Clang driver; workers ending with their document; `fetch` integrity
  rejecting altered files.
- **Not verified:** any phone or tablet; WebKit/Safari; GitHub Pages with a
  75 MB file or a `.tar`; real network download times; a byte-for-byte
  rebuild from source; the third-party code compiled into the compiler;
  interactive input; exceptions with `-fexceptions`; headers beyond those
  listed; an independent security review; any legal review.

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
- Stage 7F primary sources: YoWASP Clang at `409b7dfd`: `build.sh`,
  `package-npmjs.sh`, `npmjs/prepare.py`, `npmjs/package-in.json`,
  `.forgejo/workflows/package.yml`, `.gitmodules`, `LICENSE.txt`
  (<https://codeberg.org/YoWASP/clang/src/commit/409b7dfdbd5e>); LLVM
  `9560ae0f` on codeberg.org/YoWASP/llvm-project and `llvmorg-22.1.0` on
  github.com/llvm/llvm-project (`llvm`, `clang`, `lld`, `libcxx`,
  `libcxxabi`, `compiler-rt` `LICENSE.TXT`; `llvm/lib/Support/COPYRIGHT.regex`,
  `llvm/lib/Support/BLAKE3/LICENSE`); wasi-libc `2fc32bc8` (`LICENSE` and
  the files it names) and its `wasi-sdk-*` tags; npm packages
  `@yowasp/runtime@11.0.67` (`LICENSE.txt`), `nanotar@0.2.1` (`LICENSE`),
  `@bytecodealliance/jco@1.15.1` (licence metadata); `npm audit signatures`.
- MDN, [Storage quotas and eviction criteria](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria).
- Response headers from `webassembly.github.io/wabt/demo/libwabt.wasm` and
  `sql.js.org/dist/sql-wasm.wasm` (both GitHub Pages), and
  `sarva-uttam.github.io/ISeeCode-VI/` (404).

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

Stage 7F runs (same day): `--only capabilities` in both browsers (4.1), a
Chromium regression check of the refactored harness (`--only isolation
--base /ISeeCode-VI/`, results identical), and one functional check of the
device review in desktop Chromium at a non-secure address (section 15).

The first full run used `-ftemplate-depth=256`; that setting crashed the
compiler in Chromium, so the harness now uses 128 and the compiler-stress,
template-depth, lesson and load-cancel sections were run again with it (the
sections in the tables above that mention depth come from those runs). The
other sections don't involve deep templates and weren't repeated. Reports
are JSON written to the given path; they include local process
measurements and are not committed.

## 15. Real-device review (Stage 7F)

**No real phone or tablet was available for this stage, so there is no
device evidence yet.** Desktop measurements (section 6) are not a substitute,
and a desktop browser with a phone-sized window is not a mobile test.

The review harness is `scripts/cpp-feasibility/device-review.mjs` with
`page/device.js`; the owner-run steps (starting the server, reaching it
from Android over USB with `adb reverse` or from an iPhone/iPad over Wi-Fi,
the WSL2 port forwarding, the order of runs, and what to send back) are in
its [README](../../scripts/cpp-feasibility/README.md#real-device-review-device-reviewmjs--owner-run-steps).
It is bounded like the desktop probe (20 s compile, 2 s run, 64 MiB program
memory, compiler memory 256 or 512 MiB, 64 KiB output) and records each step
before starting it, so a tab the browser kills is detected on the next visit
and its partial report can still be sent.

What it measures per device: cold download and preparation (with transfer
sizes from Resource Timing), compile and run of three programs against GCC,
a warm compile, a compile error's line and column, Stop while compiling,
while running and while loading, the run time and program memory limits,
recovery after each, and (separately, last) the compiler memory limit. It
can't measure process or WebAssembly memory on a phone; Chromium reports
only its JavaScript heap. Optional remote DevTools steps are in the README.

**Functional check only (desktop Chromium 153, WSL2 address, plain http,
`isSecureContext` false, 256 MiB compiler):** all 17 steps as expected —
download 0.7 s and preparation 0.2 s locally, compile 0.8 s (no
`<iostream>`) to 1.8 s, Stop while compiling at 300 ms, Stop while running at
294 ms, 2.0 s timeout, program memory failure, compiler out of memory after
3.7 s, every recovery run succeeded; the report reached the server. This
shows the harness works; it says nothing about phones.

**Proposed proceed criteria (for the owner to accept or change):**

1. On every device tested, the standard review finishes with every step as
   expected at 256 MiB, without the tab being reloaded or killed, cold and
   warm.
2. Compiling a lesson program with `<iostream>` takes at most about 10 s
   on a mid-range phone (a figure for the owner to set).
3. The compiler memory test stops the compiler without killing the tab on
   at least the mid-range devices; on a low-memory device a killed tab is
   acceptable only if the review's recovery (reopening the page) works and
   the owner accepts telling learners that C++ Run may not work there.
4. Tested at least: one Android phone with Chrome and one iPhone or iPad
   with Safari, with the device model, RAM and browser versions recorded.

If these fail, the honest outcome is to keep C++ explain-only (section 10)
or to support C++ Run on desktop browsers only, stated as such.
