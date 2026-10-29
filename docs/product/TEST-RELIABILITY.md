# TEST-RELIABILITY — closing the R7 full-suite timing failures

Status: **investigated and closed as a bounded checkpoint on
`feature/beginner-companion-v1`, 29 October 2026; not merged or deployed.**
Requested by the owner after approving R1–R7, before Kid Mode: reproduce
the failures at the documented concurrency, compare with a lower
concurrency, and distinguish test scheduling delays from real application
unresponsiveness, without raising timeouts until the tests pass.

## 1. What was open

R7's three full runs each failed differently ([R7-FINAL-REVIEW.md](R7-FINAL-REVIEW.md#7-verification-and-what-still-needs-the-owner)):

- **C# program limits (Firefox), twice.**
  - Once, the string-doubling program `string s = "x"; while (true) s += s;`
    hit the 2 s run deadline instead of OutOfMemoryException: a stall of
    more than 1.7 s.
  - Once, the test's 1 s main-thread responsiveness check measured a
    1114 ms pause.
- **C# first run (Chromium):** the first run's deadline expired.
- **Interactive Python answer order (Firefox).**
- **Home's touchpad flick (Chromium):** a page pause over 180 ms split one
  flick into two gestures.

Each passed when run alone.

## 2. How it was measured

Every run below recorded the machine alongside the tests
(`scripts/test-monitor/`, section 6):

- **Per browser thread, every 200 ms:** CPU time and run-queue wait (time
  spent ready to run but not given a CPU) from Linux's
  `/proc/<pid>/task/<tid>/schedstat`, plus major page faults.
- **System:** available memory and swap traffic.
- **Sampler timer lateness:** how late the sampler's own timer fired. A
  pause of the whole WSL virtual machine shows up here even though no
  Linux thread waits on a run queue.
- **The C# limits test** now records every program's run time and the
  worst main-thread pause in each run, passing or not, so margins can be
  compared.
- **Windows host:** free memory and the WSL VM's working set every 30 s
  during the one-worker run.

Machine: WSL2 on Windows, 16 logical CPUs, 7.6 GiB for Linux, 2 GiB swap;
the host has 15.7 GB. Chromium headless shell 1243 and Firefox 1555 (as
before).

## 3. Results

| Run | Conditions | Result | Margins measured |
|---|---|---|---|
| Full suite, documented configuration (2 workers) | Nothing else heavy running | **1077 passed, 0 failed, 1 skipped**, 35.9 min | Lowest available memory 3022 MB; no swap; no run-queue waits of note |
| C# program limits, Firefox, 20 times | Alone | 20/20 | String doubling ends with OutOfMemoryException in 265–292 ms (deadline 2000 ms); worst main-thread pause 63–113 ms (limit 1000 ms) |
| C# program limits, Firefox, 40 times | While Chromium runs every runtime spec (the heaviest overlap the documented configuration allows) | 41/41 (with Chromium's own run) | String doubling 242–426 ms; worst pause 66–140 ms |
| C# program limits, Firefox, 15 times | 24 CPU-bound processes on 16 CPUs | 15/15 | String doubling up to 1340 ms; worst pause up to 262 ms; the browser waited longer for a CPU than it ran (≈47 s wait per 36 s run) |
| C# program limits, Firefox, 15 times | 3.5 GB held by another process; down to 796 MB available, swapping | 15/15 | Worst pause **553 ms** in the first repetition, while 3,338 pages were swapped out, with **no** run-queue wait and no sampler lateness |
| Home flick, both engines, 20 times each | 24 CPU-bound processes | 40/40 | — |
| Full suite, 1 worker | Nothing else heavy running | **1077 passed, 0 failed, 1 skipped**, 52.5 min | Lowest available memory 3680 MB; no swap; sampler never more than 15 ms late; Windows host free memory down to 476 MB |

## 4. Lower concurrency

The same suite with `PW_WORKERS=1` (one browser at a time) passed
equally, took 46% longer and gained little memory inside Linux:

| | 2 workers (documented) | 1 worker |
|---|---|---|
| Result | 1077 passed, 0 failed, 1 skipped | 1077 passed, 0 failed, 1 skipped |
| Duration | 35.9 min | 52.5 min |
| Lowest memory available to Linux | 3022 MB | 3680 MB |
| Swap | none | none |

**The Windows host is what runs short.** Logged every 30 s during the
one-worker run:

- **The VM's footprint:** the WSL VM held 3.8–5.3 GB of host memory,
  even while Linux reported 4–5 GB of its own memory as available. The
  VM doesn't promptly return memory Linux has freed.
- **The host's free memory:** with Opera, ChatGPT and VS Code open, it
  was 0.5–2.1 GB throughout, reaching **476 MB**.

Windows trims a VM's memory under exactly these conditions, and the
browser then stops on its next touch of a trimmed page without Linux
seeing any cause. A single browser at a time doesn't prevent it, because
the squeeze comes from the VM's retained memory and the host's own
applications. This run happened not to stall (the sampler was never more
than 15 ms late), which fits failures that are rare and depend on what
else the machine is doing.

## 5. Findings

1. **No application defect was found.** At the documented concurrency
   the application stays far inside its limits. The C# program that
   failed in R7 finishes 5–8 times faster than its deadline, and the page
   pauses at most a seventh of its 1 s limit. No runtime or application
   code changed in R6, R7 or here.
2. **The R7 failures were not reproduced** in 2 full runs (2 workers and
   1 worker) or 90 Firefox runs of the C# limits test (20 alone, 40
   overlapped with Chromium's runtime specs, 15 under CPU and 15 under
   memory pressure), nor in 40 flick runs under CPU pressure.
3. **Ordinary CPU contention can't explain them.** Even at 1.5 times as
   many busy processes as CPUs, Linux shares CPU fairly enough that the
   longest C# program stays under 1.4 s and the longest pause under
   0.3 s. Everything slows; nothing stalls.
4. **Sudden stalls come from memory.** Memory pressure produced a stall
   of the R7 kind: a 553 ms main-thread pause with no CPU use and no
   run-queue wait (the thread was waiting on memory reclaim). Swapping
   inside Linux is one source. The other is Windows paging out the WSL
   VM's memory when the host is short of memory, which Linux can't see
   at all. The host had 4.0 GB free with Opera, ChatGPT and VS Code open,
   against a VM that grows to about 5 GB during a full run. The R7 runs
   also took longer (36.8–45.0 min against 35.9 min here), which fits a
   busier machine. This is the best-supported explanation, but it is
   **not proven** for the R7 runs, whose machine conditions weren't
   recorded.
5. **The flick failure was a test artefact.** The test makes its own
   wheel events on a page timer, and each event is time-stamped when it
   is created. A paused page therefore spaces them out. A real touchpad's
   events are time-stamped by the system as they happen, so the journey
   reads them as one gesture even if the page pauses.

## 6. Changes

- **`Tests/e2e/stalls.mjs` (new): telling the app's pauses from the
  machine's.**
  - Two clocks tick in the page: one on the main thread, and a reference
    in a worker the application never uses.
  - A main-thread pause during which the reference was also stopped is
    the process or machine being stopped; only the remainder could have
    been caused by the page's own work.
  - Validated in both engines by a throwaway check, not committed:
    - a 1.5 s busy loop on the main thread counted 1510 ms (Chromium) and
      1525 ms (Firefox) against the app;
    - stopping every browser process for 1.5 s (SIGSTOP, as a VM or
      host pause would) counted 0 ms and 7 ms against the app, and
      1508/1518 ms as machine.
- **C# program limits (`csharp-run-limits.spec.mjs`).**
  - The responsiveness check holds the application to the **unchanged
    1 s limit** for the part of its worst main-thread pause it could have
    caused.
  - The failure message says how much of the pause was machine and how
    much was the page.
  - Every run records its per-program timings.
  - The program-outcome checks (OutOfMemoryException, timeout, the
    working run after each) are **unchanged**. The program runs in the
    sandbox frame's worker, possibly in another process, which the
    page's reference clock can't vouch for, so a machine stall there
    still fails the test, now with timings attached.
- **Home flick (`home-journey.spec.mjs`).**
  - The helper reports the largest gap between its own events' time
    stamps.
  - An attempt whose gap exceeded the journey's 180 ms gesture gap wasn't
    a flick, so it isn't judged; the test retries from a settled hero, up
    to three attempts.
  - A wrong result from a real flick still fails at once. The journey's
    gesture rule is unchanged.
- **No timeout, deadline, limit or worker count was raised.**
- **`scripts/test-monitor/` (new).**
  - `run.sh` runs Playwright with the sampler.
  - `report.mjs` lists failed (or all runtime) tests with the machine
    conditions over each test's time window.

## 7. Test configuration

**Unchanged: the documented configuration** (2 workers; the runtime specs
one file at a time per engine; [EXECUTION.md](EXECUTION.md), "Test
configuration").

- Lowering concurrency isn't justified by the evidence. It passed no more
  tests, cost 46% more time, and doesn't relieve the host memory pressure
  that is the best-supported cause.
- Raising concurrency isn't justified either: Stage 8B.1's measurements
  still stand.

The tests themselves changed (section 6), so that a machine stall is
reported as one instead of as an application failure, while every limit
on the application stays.

Not changed here, because it is the owner's machine configuration:

- WSL's memory settings (`.wslconfig`, for example a memory cap or
  `autoMemoryReclaim`);
- which Windows applications are open during full runs.

## 8. Final full run

With the documented configuration and the changes in section 6
(30 October 2026), monitored with `scripts/test-monitor/run.sh`:

- **Unit:** 703 tests, 681 passed, 0 failed, 22 skipped (the native C#
  checks; no .NET 10 SDK here).
- **Native:** passed.
- **End-to-end:** **1077 passed, 0 failed, 1 skipped** (touch swipe,
  Firefox) in 36.5 min.
- **Machine during the run:**
  - Linux never had less than 3339 MB available and didn't swap;
  - the sampler was never more than 2 ms late;
  - the Windows host's free memory again fell to 416 MB, with the VM
    holding up to 5.2 GB.
- **C# limits test:** in both engines, no main-thread pause over 120 ms
  (the stall watch's recording threshold).

**No unresolved failures in the final run.** Across this checkpoint's
three full runs (35.9, 52.5 and 36.5 min), there were no failures. The
risk in section 9 remains.

## 9. What remains

- The C# and Python program-outcome checks still measure wall-clock
  deadlines, as the product does, so a machine that stops the browser for
  seconds can still fail them. When that happens, the report from
  `scripts/test-monitor/` shows whether the machine was swapping or
  stalled.
- **Advice for full runs on this machine:** close memory-heavy Windows
  applications first. The VM grows to about 5.3 GB on a 15.7 GB host, so
  aim for at least 6 GB free on Windows before starting.
- The interactive Python answer-order failure was seen once in R7 and not
  since. Its cause is unknown; it is not specifically addressed beyond the
  monitoring above.
