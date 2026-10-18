# Vendored C# runtime: .NET 10.0.13 and Roslyn 5.9.0 (Stage 8B)

These files let **Run** compile and execute C# on the learner's device.
They are served from this site, nothing is loaded from a CDN, and they are
downloaded only when a C# program is first run. The application refuses any
file whose size or SHA-256 doesn't match `manifest.json`, and refuses a
`manifest.json` whose SHA-256 doesn't match `ui/js/run/runtimeManifest.js`.

| Path | What it is |
|---|---|
| `framework/` | The published output of `tools/csharp-runner` (179 files, 33,868,456 bytes), **copied unchanged**: the .NET 10.0.13 browser runtime (`dotnet.js`, `dotnet.native.*.js`, `dotnet.runtime.*.js`, `dotnet.native.*.wasm`), every .NET framework assembly (untrimmed, in .NET's WebAssembly-wrapped "webcil" format), Roslyn (`Microsoft.CodeAnalysis*.wasm`) and the ISeeCode runner assembly (`ISeeCode.CSharpRunner.*.wasm`, from `tools/csharp-runner/Runner.cs`) |
| `references.bin` | The 167 .NET 10 reference assemblies from `Microsoft.NETCore.App.Ref` 10.0.13 (what a .NET 10 console project compiles against), concatenated unchanged; the offsets are in `manifest.json` (6,045,888 bytes) |
| `manifest.json` | Every file's path, size and SHA-256, the reference index and the package hashes |
| `licenses/` | Licence and notice files, copied unchanged (see below) |

Total download: 39,975,991 bytes including the manifest (about 40 MB). If a
server compressed everything with gzip it would be about 14.7 MB (computed
with gzip level 6 on these files, not measured from a server); GitHub Pages
was measured in Stage 7F compressing `.wasm` files with gzip, but how it
serves `references.bin` (`application/octet-stream`) and a site of this size
has not been measured. Learners are told "about 40 MB, or less if the site
compresses it" before anything is downloaded.

The folder is named `framework/`, not .NET's usual `_framework/`: the
repository's Pages workflow builds with Jekyll, which drops folders whose
names start with an underscore. Checked locally on 18 October 2026 with the
`github-pages` gem 232 (Jekyll 3.10.0, the version `actions/jekyll-build-pages@v1`
uses): every file under `ui/vendor/dotnet/` came through byte-for-byte, and a
test folder named `_framework` was dropped.

Stage 8C (19 October 2026) rebuilt only the ISeeCode runner assembly (the
program now reads the program input as standard input): its file
(`ISeeCode.CSharpRunner.*.wasm`, now 22,293 bytes), the file list inside
`dotnet.js` and `manifest.json` changed; every .NET and Roslyn file is
byte-for-byte the same as in Stage 8B.

## Versions and support status (checked 18 October 2026)

| Component | Version | Licence | Status |
|---|---|---|---|
| .NET runtime (Mono, `browser-wasm`) | 10.0.13 (`Microsoft.NETCore.App.Runtime.Mono.browser-wasm`) | MIT | .NET 10 is a long-term-support release, supported until 14 November 2028; 10.0.13 (13 October 2026) is the latest patch |
| WebAssembly SDK pack | 10.0.13 (`Microsoft.NET.Sdk.WebAssembly.Pack`) | MIT | Build-time; its loader `dotnet.js` ships |
| Roslyn | 5.9.0 (`Microsoft.CodeAnalysis.CSharp`, `.Common`), C# 14 | MIT | Latest stable on NuGet |
| Reference assemblies | 10.0.13 (`Microsoft.NETCore.App.Ref`) | MIT | |
| .NET SDK used to build | 10.0.402 (pinned in `tools/csharp-runner/global.json`) | MIT | Build tool only |

Microsoft documents the `[JSImport]`/`[JSExport]` interop used here as
supported; its `wasmbrowser` project templates are labelled experimental
(not used). Running Roslyn inside the browser is not a scenario Microsoft
documents.

## Provenance and reproduction

Built by `scripts/vendor-dotnet.mjs` (see its header) with the .NET SDK
10.0.402. Packages are restored from nuget.org into an empty folder in locked
mode (`tools/csharp-runner/packages.lock.json` pins Roslyn's content hashes),
each `.nupkg` is checked against the sha512 pinned in the script, and
`dotnet nuget verify --all` must show a Microsoft Corporation author
signature and a nuget.org repository signature for every package.

| Package | sha512 of the `.nupkg` |
|---|---|
| `microsoft.codeanalysis.csharp/5.9.0` | `pjIhVe62OXX1os6tkUW0lJ3eTmveLnq0YojCJoztOjEpE3ho6UFAm8gaHpM/tTLPutoWh6OQyDg52zAUalN2IQ==` |
| `microsoft.codeanalysis.common/5.9.0` | `zJKrcLzk55lrfCwd/VNpMitaxQqPuip674vavVni5EfVnrsiqupS7xBqltKi37VF9zPd4gZ6LcgUuoBwQp6fRw==` |
| `microsoft.codeanalysis.analyzers/5.9.0-1.26328.17` (build-time analyzer, not shipped) | `i6S7Z6J2u5NSiyrjyeCyFB6QiJykwMMbtf8wupHIsVkybOW48Rc7XZO7jDXl8FhyKcW0PkD9k4CCXW6Q2WUW8w==` |
| `microsoft.net.sdk.webassembly.pack/10.0.13` | `S79YNcN2WdZjFKs0pxUdwMu4EgiWX9SIjXmKPDaGvAoGqQRd/35sY6NN0oeb4+3AI2Q6SFrU/WTbTP9ag0pztg==` |
| `microsoft.netcore.app.runtime.mono.browser-wasm/10.0.13` | `pKDVCO6lxhLbrejlnXAGRRjUx3RU4QVdoOCDY0ekZsGAILd09HagKk49Nsj4uS2H3GE0KPCovD7H7PpUa1a/FQ==` |
| `microsoft.netcore.app.ref/10.0.13` | `VE8mNXuWljFOtfjF58uHz+56F2sC7ahlco8H9/Xu6We0+kRsQkVBJi7H9RlmMxx4cASyJfydSeNku7Q97MaV0A==` |

The packages name their source commits: dotnet/roslyn `35d9211b`, dotnet/dotnet
`4099f839`. Roslyn's licence text isn't inside its packages, so
`licenses/roslyn-License.txt` is taken from dotnet/roslyn at `35d9211b`
(SHA-256 pinned in the script).

```bash
DOTNET=/path/to/dotnet-10.0.402/dotnet node scripts/vendor-dotnet.mjs          # vendor
DOTNET=/path/to/dotnet-10.0.402/dotnet node scripts/vendor-dotnet.mjs --check  # rebuild and compare
```

`--check` rebuilt everything from an empty package folder on 18 October 2026
and every file, `references.bin`, `manifest.json` and every licence file was
**byte-for-byte identical**. The NuGet packages themselves were not rebuilt
from source.

## What happens to the files at run time (in memory only)

- The sandbox frame checks that `dotnet.native.*.wasm` declares 512–32768
  pages of memory, then writes a lower maximum into each worker's own copy
  (8192 pages = 512 MiB for the compiler, 2048 pages = 128 MiB for a
  program) and reads it back.
- The worker replaces `import.meta.url` in the three loader scripts with a
  placeholder base URL, because a blob module in an opaque-origin frame has
  none; every file is then supplied from memory, so nothing is fetched.

## Licences and notices (`licenses/`)

| File | From |
|---|---|
| `dotnet-runtime-LICENSE.TXT` | MIT licence of the runtime pack |
| `dotnet-runtime-THIRD-PARTY-NOTICES.TXT` | Third-party notices of the runtime pack (Mono, zlib-ng, Brotli, musl, LLVM, Unicode data and others) |
| `dotnet-webassembly-pack-THIRD-PARTY-NOTICES.TXT` | The WebAssembly SDK pack's notices |
| `dotnet-reference-pack-LICENSE.TXT`, `dotnet-reference-pack-THIRD-PARTY-NOTICES.TXT` | The reference pack's licence and notices |
| `roslyn-License.txt` | Roslyn's MIT licence (dotnet/roslyn at `35d9211b`) |
| `roslyn-csharp-ThirdPartyNotices.rtf`, `roslyn-common-ThirdPartyNotices.rtf` | Roslyn's third-party notices, as shipped in its packages (RTF) |

About links to the main ones. Nothing here is legal advice.
