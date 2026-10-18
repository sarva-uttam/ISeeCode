# C# (Roslyn on the .NET browser runtime) feasibility probe — Stage 8A

A reproduction harness for [docs/product/CSHARP-EXECUTION-FEASIBILITY.md](../../docs/product/CSHARP-EXECUTION-FEASIBILITY.md).
**Not production code and not part of the app.** It contains no runtime:
the small probe assembly in `probe/` is built with a locally installed .NET
SDK into a temporary folder, and its NuGet packages are restored there
against the committed lock file.

| File | Purpose |
|---|---|
| `probe/csprobe.csproj`, `probe/Program.cs` | The probe assembly: Roslyn 5.9.0 compiles learner text; a runner loads the result in a collectible `AssemblyLoadContext`, replaces the console streams and calls the entry point |
| `probe/packages.lock.json` | Content hashes of every NuGet package; restore runs in locked mode |
| `programs.mjs` | The probe programs: lesson Try it code (read from the app's lessons), features, input, compile errors, stress, isolation and fresh-state cases |
| `run.mjs` | Builds the probe, serves it on `127.0.0.1`, compares output with the native SDK and drives Chromium and Firefox with Playwright |
| `page/host.js`, `page/sandbox.js` | Application side; sandbox frame and worker code (compiler worker, fresh program worker per run) |

Prerequisites: Node.js (24 used) and `npm install` in the repository,
Playwright's Chromium headless shell and Firefox, `ps` (Linux; process
memory), and a .NET 10 SDK. No administrator rights are needed:

```bash
curl -fsSLO https://dot.net/v1/dotnet-install.sh
bash dotnet-install.sh --version 10.0.402 --install-dir /tmp/dotnet --no-path
export DOTNET=/tmp/dotnet/dotnet
```

Temporary disk: about 650 MB for the SDK and 250 MB for packages and the
build (`$TMPDIR/iseecode-csharp-probe/`).

```bash
# from the repository root
export CHROMIUM_PATH=~/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
node scripts/csharp-feasibility/run.mjs --out /tmp/cs-report.json
# options: --browsers chromium,firefox   --no-native (skip the native SDK comparison)
#          --compiler-pages 8192 --program-pages 2048 (64 KiB pages: 512 MiB, 128 MiB)
#          --only versions,lessons,features,input,errors,stress,bomb,isolation,fresh,lifecycle
```

A full run takes about 10 minutes (the native comparison builds each
compared program with the SDK). Every stress case is bounded by the
frame's deadlines (2 s run, 20 s compile), the output cap and the memory
maximums. The isolation cases try to reach the probe server at `/leak/…`;
the report's `requests.leak` lists any request that arrived (expected:
none). The JSON report contains local process measurements; keep it out of
the repository.

What the harness changes in the downloaded runtime, in memory only: the
memory maximum of `dotnet.native.wasm` (its three-byte LEB128 field, re-read before
use) and `import.meta.url` in the loader scripts (a placeholder base URL,
because a blob module in an opaque origin has none).
