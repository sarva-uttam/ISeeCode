# C++ (Clang/LLD in WebAssembly) feasibility probes — Stages 7E, 7F and 8A

Reproduction harnesses for [docs/product/CPP-EXECUTION-FEASIBILITY.md](../../docs/product/CPP-EXECUTION-FEASIBILITY.md).
**Not production code and not part of the app.** They contain no toolchain:
YoWASP Clang is downloaded at run time into a temporary folder, checked
against the pinned registry integrity, and prepared there.

| File | Purpose |
|---|---|
| `toolchain.mjs` | The pinned package, fixed compiler flags and limits, download and preparation (shared) |
| `run.mjs` | Desktop probe: drives Chromium and Firefox with Playwright (Stage 7E) |
| `device-review.mjs` | Real-device review server: a phone or tablet opens the page in its own browser (Stage 7F) |
| `page/host.js`, `page/sandbox.js` | Application side and sandbox frame/worker code (both harnesses) |
| `page/device.js`, `page/device.css` | The device review page |
| `node-reference.mjs` | Node.js compile timings for comparison |
| `notices.mjs` | Licence and notice bundle from pinned upstream revisions, each file checked against a pinned SHA-256 (Stage 8A) |

Prerequisites: Node.js (24 used) and `npm install` in the repository, `npm`
and `tar` on the path, and optionally `g++` (the GCC reference output;
without it comparisons report "no reference"). The desktop probe also needs
Playwright's Chromium headless shell and Firefox, and samples process memory
with `ps` (Linux only). Temporary disk: about 230 MB, plus about 100 MB for
each additional compiler memory cap (the device review prepares two, with
gzip copies: about 460 MB).

## Notice bundle (`notices.mjs`, Stage 8A)

```bash
node scripts/cpp-feasibility/notices.mjs --out /tmp/cpp-notices
```

Downloads the 28 licence and notice sources listed in the script (LLVM
`llvmorg-22.1.0`, wasi-libc `2fc32bc8`, YoWASP Clang `409b7dfd`, jco 1.15.1,
the wasmtime revision jco pins, and the `@yowasp/runtime` and `nanotar` npm
tarballs), checks each against its pinned SHA-256 (tarballs also by
sha512), and writes `THIRD-PARTY-NOTICES.txt` plus one file per source. For
source files whose terms are written in the file, only the comments at the
top are copied. Any download failure or mismatch exits with status 1. Needs
network access and `npm`; nothing is written to the repository. Which
components each notice covers, and what the bundle does not settle, is in
section 0A of the assessment.

## Desktop probe (`run.mjs`)

```bash
# from the repository root
export CHROMIUM_PATH=~/.cache/ms-playwright/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell
node scripts/cpp-feasibility/run.mjs --out /tmp/cpp-report.json
# options: --browsers chromium,firefox   --compiler-cap-pages 8192 (64 KiB pages)
#          --base /ISeeCode-VI/          --only lessons,input,capabilities,errors,stress,
#            compile-stress,template-depth,load-cancel,independence,isolation,fresh-compiler
```

A full run takes 10–15 minutes for both browsers (preparing the files
includes a Brotli size measurement of the 75 MB core, which alone takes
minutes). It downloads and checks the package, lowers the compiler's
WebAssembly memory maximum, rewrites the bundle as a classic worker script,
serves everything on `127.0.0.1`, and runs the probes listed in the
assessment. Every stress case is bounded (compile and run deadlines, memory
maxima, output and diagnostic caps). The JSON report contains local process
measurements; keep it out of the repository.

**Desktop viewport emulation is not a mobile test.** A desktop browser with
a phone-sized window has a desktop's memory, CPU and process model; only a
real device answers the memory and tab-stability questions.

## Real-device review (`device-review.mjs`) — owner-run steps

The review page runs a fixed sequence in the device's own browser: cold
load (download, checks, compiler start), compile and run three programs
(compared with GCC), a warm compile, a compile error with its line and
column, Stop 300 ms into compiling and into running, the 2 s run limit, the
64 MiB program limit, Stop while loading, each followed by a recovery run.
A separate **Compiler memory test** button fills the compiler's memory on
purpose; run it last. Every step is recorded in the page's storage before it
starts, so if the browser kills the tab the next visit names the step and
can send the partial report. Reports are posted back to the computer and
can also be downloaded on the device.

Before starting: charge the device or plug it in, close other tabs and apps,
keep the screen on and the tab in front (the report counts how often the
page was hidden). Note the device model, its RAM, the OS version and the
browser version. Expect a first download of about 27 MB (gzip, as GitHub
Pages serves `.wasm`) over the local network.

### 1. Start the server

```bash
# from the repository root
node scripts/cpp-feasibility/device-review.mjs --host 0.0.0.0 --out ~/cpp-device-reports
```

The first start downloads and prepares the toolchain (a few minutes). It
prints the address(es) to open and logs every file it sends. `--host
0.0.0.0` exposes the review page and toolchain files to the local network
while the server runs (no learner data or app storage is served); stop it
with Ctrl+C afterwards. The page is served under `/ISeeCode-VI/`, as on
GitHub Pages.

### 2. Reach it from the device

**Android (Chrome), USB — recommended.** Enable USB debugging on the device,
connect it, then on the computer that has `adb` (on Windows with WSL2, the
Windows side):

```bash
adb reverse tcp:8787 tcp:8787
```

Open `http://localhost:8787/ISeeCode-VI/` on the device. (`localhost` makes
the page a secure context, like the real HTTPS site. With WSL2, Windows
forwards its `localhost` to the WSL server.) Afterwards: `adb reverse
--remove tcp:8787`.

**iPhone or iPad (Safari), or Android without USB — same Wi-Fi network.**
Open the printed `http://<computer address>:8787/ISeeCode-VI/`. A plain-http
local address isn't a secure context; the page still checks every file
(the browser verifies each against its SHA-256 through `fetch` integrity)
and the report records `secureContext: false`.

On **Windows with WSL2** the WSL address isn't reachable from the network.
Either turn on WSL mirrored networking (`networkingMode=mirrored` under
`[wsl2]` in `%UserProfile%\.wslconfig`, then `wsl --shutdown`) and open the
Windows computer's address, or forward the port temporarily from an
administrator PowerShell:

```powershell
$wsl = (wsl hostname -I).Split(" ")[0]
netsh interface portproxy add v4tov4 listenaddress=0.0.0.0 listenport=8787 connectaddress=$wsl connectport=8787
New-NetFirewallRule -DisplayName "ISeeCode device review" -Direction Inbound -Protocol TCP -LocalPort 8787 -Action Allow -Profile Private
# afterwards:
netsh interface portproxy delete v4tov4 listenaddress=0.0.0.0 listenport=8787
Remove-NetFirewallRule -DisplayName "ISeeCode device review"
```

These change Windows settings; undo them when finished.

### 3. Run the review on each device

1. **Cold:** clear the site's data for the review address first (or use a
   private tab), open the page, keep **256 MiB** selected, press **Start
   review** and wait for "Finished".
2. **Warm:** reload the page and press **Start review** again. The load step
   shows whether the files came from the browser's cache (transfer size 0)
   or were downloaded again.
3. **512 MiB:** select 512 MiB and press **Start review** once more.
4. **Compiler memory test:** with 256 MiB selected, press **Compiler memory
   test**. Expected: the compiler is stopped with an out-of-memory error and
   the recovery run succeeds. If the tab closes or reloads instead, reopen
   the address, note the banner and press **Send the previous partial
   report**.
5. If any step says UNEXPECTED, or the browser shows its own crash page
   ("Aw, Snap!", "A problem repeatedly occurred", "This webpage was reloaded
   because it was using significant memory"), note it with the device.

Each finished review is saved on the computer in the `--out` folder (the
server prints the file name) and can be downloaded on the device. The
report contains the browser's user-agent string, screen size, core count and
(Chromium) rounded device memory; it stays on the computer.

Optional, for memory figures: Chrome on Android can be inspected from a
desktop Chrome at `chrome://inspect` (Memory panel), and Safari on iOS from
Safari on a Mac (Develop menu). The page itself can only report the
JavaScript heap (Chromium), not WebAssembly or process memory.

### What to send back

The report JSON files, the device list (model, RAM, OS, browser versions),
and notes on anything the browser did (crash pages, reloads, heat, very slow
steps). The assessment's proceed criteria are in its device section.
