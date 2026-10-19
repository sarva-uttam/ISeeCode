# Desktop release plan (Stage 8A)

18 October 2026, `feature/beginner-companion-v1` at `7211fa8`; C# rows updated for Stage 8B. Owner
direction: a dependable **desktop** version first (desktop Chromium and
Firefox), responsive behaviour kept, real-phone testing no longer a blocker
for desktop execution decisions; the final frontend redesign after
functionality and before Kid Mode. This plan reconciles the
[specification](PRODUCT-SPECIFICATION.md), [acceptance criteria](ACCEPTANCE-CRITERIA.md),
[implementation status](IMPLEMENTATION-STATUS.md) and the execution
assessments. Passing tests is not the same as meeting every requirement:
each area below says what is verified, by what, and what isn't.

## 1. Where each area stands

### 1.1 Four-language explanation coverage

| | |
|---|---|
| **Verified** (Chromium, feature branch) | EXP-01 to EXP-06: live meaning, detailed Explain, the same contract in all four languages, line focus, staleness and language change (D17), distinct empty/incomplete/unsupported states. Language-specific scope, argument and parameter models (Stages 5A–5D) with coverage tables per language |
| **Partial** | EXP-07 (multi-line constructs outside the covered set get only "Not covered yet"); EXP-08 (the catalogue text hasn't been reviewed line by line for claims of execution) |
| **Built and tested, not yet ticked** | LANG-01 to LANG-07 and TERM-05 (Stages 1–5 tests cover selection, isolation, mismatch, source-state flow and stale results). The boxes need an evidence pass against the tests, not new code |
| **Remaining functionality** | Catalogue coverage is starter-level by design; the open gaps are listed in [CATALOGUE-GAPS.md](CATALOGUE-GAPS.md) (statements such as `switch`/`try`, expressions such as ternaries and lambdas, classes, Python comprehensions, a whole-program overview). Which gaps a desktop release must close is an owner scope decision |

### 1.2 Four-language execution availability

| Language | State | Evidence | What remains |
|---|---|---|---|
| JavaScript | **Runs** (QuickJS 0.32.0, sandboxed frame and worker) | Chromium and Firefox (Stage 7B.1) | No input by design (no standard JavaScript stdin) |
| Python | **Runs** (Pyodide 314.0.7, CPython 3.14.2, fresh interpreter per run) | Chromium and Firefox (Stages 7D, 7D.1) | Pre-supplied input ([RUN-INPUT.md](RUN-INPUT.md)); `input()` currently stops with a clear message |
| C++ | Explain-only. Feasible on desktop; **held for distribution decisions** | Stages 7E, 7F, 8A ([CPP-EXECUTION-FEASIBILITY.md](CPP-EXECUTION-FEASIBILITY.md#0a-stage-8a-desktop-reassessment)) | Owner licence/provenance/hosting decisions, then implementation |
| C# | **Runs** since Stage 8B (Roslyn 5.9.0, C# 14, on the .NET 10.0.13 browser runtime; compiler worker and a fresh program runtime per run) | Chromium and Firefox (Stage 8B, [EXECUTION.md](EXECUTION.md#running-c-stage-8b)) | Pre-supplied input; WebKit and a real deployment unverified |

Acceptance: RUN-01 to RUN-04 ticked. RUN-06 to RUN-08 partial (Chromium and
Firefox only; no independent security review). **RUN-05 and RUN-09 refer to
the retired teaching interpreter** (not loaded by the app): the owner should
decide whether they still apply or are replaced by per-runtime criteria.
RUN-10 (a verified deployment) is open.

### 1.3 Beginner lesson coverage

Eight lessons in each language, **all reworked and verified** as annotated
lessons since LESSON-PROGRAM-LAYOUT (checked lesson by lesson; none is
starter content). Browser tests run in Chromium; the three newest families'
(parts of code, assignment, program layout) also run in Firefox in the
tracked configuration, the older five's don't yet. The Stage 6A–6E lessons
predate the newer stated-goal and common-mistakes format. There is no
Input/Output lesson in the sequence; adding lessons would be a curriculum
decision. TERM-01 to TERM-04 ticked;
TERM-06 to TERM-08 partial. Try it code: C++, Python and JavaScript are
checked by their own tools in the unit suite; since Stage 8B the C# programs
are compiled by the SDK's `csc` and run natively there (skipped without an
SDK), and run with the shipped runtime in the browser tests, matching the
recorded output.

### 1.4 Browser and accessibility verification

| Check | State |
|---|---|
| Chromium (desktop) | Full browser suite |
| Firefox (desktop) | **Whole tracked browser suite** since DESKTOP-FIREFOX-PARITY: the same 305 tests as Chromium (210 application, 95 runtime), all passing in Firefox 157 on Linux. Coverage map below |
| WebKit / Safari | Not tested (out of the desktop-first scope; Playwright WebKit needs system libraries) |
| Keyboard and focus | **Verified** in both engines (DESKTOP-ACCESSIBILITY): a full tab walk with visible focus on every stop, menus, the editor's Escape-then-Tab with a visible hint, detailed view, Stop; UX-04 ticked ([ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md)) |
| Automated WCAG 2.2 A/AA checks | **Verified** for representative states in both engines and themes (axe-core 4.13.0, no violations; 8 findings fixed) |
| Contrast for all palettes (TERM-09) | **Verified** by measurement, text and non-text, both themes and four palettes; TERM-09 ticked |
| Screen reader | **Unverified**: none available here; accessibility tree inspected; owner-run checklist in the audit (TERM-08) |
| Real browser zoom | **Unverified**: not operable here; 200%-equivalent layout and 320 px reflow pass in both engines; owner-run steps in the audit (TERM-07) |
| Responsive layout | Phone-width and large-text layouts tested in Chromium emulation; kept, but real phones are not part of this release's gate |

#### Browser coverage map (DESKTOP-FIREFOX-PARITY, 19 October 2026)

Every spec runs in both engines; the Playwright projects are `chromium` and
`firefox` (application specs, in parallel) and `chromium-run` and
`firefox-run` (runtime specs, one file at a time each).

| Area | Specs | Chromium | Firefox |
|---|---|---|---|
| Editor, syntax overlay and gutter alignment, wrapping, display settings | `interface`, `responsive`, `settings`, `stage1` | yes | yes |
| Live and detailed explanations, four languages; caret links and freshness | `explain`, `explain-detail`, `cpp`, `python`, `javascript`, `csharp`, `stage1` | yes | yes |
| Language switching and stale state | `interface`, `data`, `explain-detail`, `program-input` | yes | yes |
| All eight lesson families, figures, fallbacks, Try it | `lessons`, `lesson-families` | yes | yes |
| Settings, theme persistence, system theme, reduced motion | `settings`, `responsive` | yes | yes |
| Drafts, saved work, storage failures, migration, Download, paste and upload | `data`, `sources` | yes | yes |
| Program input: clearing, snapshot, end of input | `program-input` | yes | yes |
| Navigation, routes, Back/Forward, pages, no outside requests | `pages`, `interface` | yes | yes |
| Keyboard access and focus | `interface`, `lessons`, `lesson-families`, `pages`, `settings` | yes | yes |
| Execution and isolation (JavaScript, Python, C#; C++ unavailable) | `run`, `run-limits`, `python-run*`, `csharp-run*`, `cpp` | yes | yes |

Engine-specific parts, marked in the specs: clipboard permissions are
granted only in Chromium (Firefox needs none, and Playwright's Firefox
rejects them); one check of the overlay's scroll position allows Firefox's
sub-pixel snapping (under 1 px) where Chromium is exact. WebKit stays opt-in
(`PW_BROWSERS`) and is not Safari.

### 1.5 Policy and distribution readiness

| Item | State |
|---|---|
| Privacy and Terms | Drafts; no legal review; operator, contact, jurisdiction and hosting details missing ([POLICY-REVIEW.md](../policy/POLICY-REVIEW.md)) |
| ISeeCode's own licence | No `LICENSE` file in the repository |
| Third-party notices | QuickJS, Pyodide and .NET/Roslyn (Stage 8B, linked from About) notices vendored with their runtimes; C++ notice bundle assemblable and verified (Stage 8A, not vendored) |
| Deployment | Not verified: the Pages site returned 404 when checked; the Jekyll workflow deploys `main` only. Stage 8B checked the Jekyll build locally (github-pages 232): it drops `_framework`, so the C# runtime ships in `ui/vendor/dotnet/framework/`, which comes through intact |
| Hosting limits | GitHub Pages: 1 GB site, 10-minute deployments, soft 100 GB/month bandwidth (*upstream*); C++ alone ≈ 27 MB per first load |
| Security review | None independent for the sandboxes; whether one is required before public release is an owner decision |

## 2. Desktop release blockers

1. ~~**C# Run**~~ — done in Stage 8B (desktop Chromium and Firefox).
2. **C++ Run** — owner answers on the YoWASP licence reading, accepted
   provenance gaps and hosting (CPP section 0A.4), then implementation (8D).
3. ~~**Input**~~ — done in Stage 8C: pre-supplied standard input for Python
   and C# ([RUN-INPUT.md](RUN-INPUT.md)); interactive input stays deferred.
4. ~~**Firefox parity**~~ — done in DESKTOP-FIREFOX-PARITY: the whole
   tracked browser suite runs and passes in desktop Firefox as well as
   Chromium (coverage map in section 1.4). Real browser zoom and screen
   readers stay under blocker 5.
5. **Accessibility** — *partly done in DESKTOP-ACCESSIBILITY:* contrast for
   every palette, focus management, keyboard operation and automated WCAG
   2.2 A/AA checks are verified in both engines. **Still open:** one real
   desktop screen-reader pass (NVDA, VoiceOver or Orca) and real browser
   zoom at 200%, both owner-run ([ACCESSIBILITY-AUDIT.md](ACCESSIBILITY-AUDIT.md)).
6. **Acceptance evidence** — every unticked criterion either ticked with
   evidence or recorded as out of scope by the owner (8E).
7. **Policy and distribution** — operator and contact details, ISeeCode's
   licence, the owner's position on legal review, third-party notices linked
   from About for every shipped runtime (8F).
8. **A verified deployment** — a test deployment of the release candidate
   under `/ISeeCode-VI/`, checked for every runtime's download, compression
   and integrity (RUN-10, 8F).

9. ~~**Owner decisions from Stage 8B.1**~~ — decided by the owner
   (recorded in DESKTOP-FIREFOX-PARITY, 19 October 2026): inactive runtimes
   **stay loaded** after a language change, for a faster return (C# about
   190 MiB, Python about 40–140 MiB, as measured in Stage 8B.1), and the
   runtimes **stay committed** in the repository for now (about 16 MB of Git
   history per .NET/Roslyn update), not fetched at build time. Neither the
   runtime lifecycle nor the packaging was changed, and history was not
   rewritten.

Status after Stage 8B.1: C# Run is verified in desktop Chromium and Firefox
with the full suite passing under the documented test configuration;
blockers 2–8 are unchanged.

Status after Stage 8C: blocker 3 (input) is done for Python and C#; blockers
2 and 4–9 are unchanged.

Status after Stage 8D.1 (a lesson checkpoint named by the owner; it is not
checkpoint 8D, C++ Run, in section 3): one starter lesson family is complete
in all four languages; two remain (section 1.3). Starter lessons are not a
listed blocker; whether a desktop release needs the remaining two is owner
decision 4. Blockers 2 and 4–9 are unchanged.

Status after LESSON-ASSIGNMENT (the assignment lesson; named so it isn't
confused with checkpoint 8D): the assignment family is complete in all four
languages, and the Stage 8D.1 wording about `=` is corrected. One starter
lesson remains (program layout). Blockers 2 and 4–9 are unchanged; the newer
lesson tests now count towards Firefox parity (blocker 4), the older ones
don't yet.

Status after LESSON-PROGRAM-LAYOUT: no starter lessons remain; all eight
lesson families are reworked in all four languages. The remaining desktop
release work is unchanged and explicit:

- **C++ distribution** (blocker 2): owner answers on the YoWASP licence
  reading, provenance gaps and hosting, then implementation (8D). C++ Run
  stays unavailable until then.
- **Firefox parity** (blocker 4): the newer lesson tests and all Run tests
  pass in Firefox; Explain, the older lessons, Profile, Settings, pages and
  layout are not yet run there.
- **Accessibility** (blocker 5): contrast, focus, a real screen-reader pass
  and real browser zoom.
- **Acceptance evidence** (blocker 6), **policy and distribution**
  (blocker 7) and **a verified deployment** (blocker 8). (Blocker 9, the
  Stage 8B.1 runtime decisions, was later decided: see section 2.)
- **Final frontend review**, after functionality (section 3, "Then"), and
  the owner's release decisions (section 5).

Status after DESKTOP-ACCESSIBILITY: blocker 5 is partly done (contrast,
keyboard, focus and automated checks verified in both engines; 8 defects
fixed); the real screen-reader pass and real browser zoom remain, as
owner-run checks. Remaining for a desktop release: C++ distribution (2), the
rest of accessibility (5), acceptance evidence (6), policy and distribution
(7), a verified deployment (8), then the final frontend review and the
owner's release decisions.

Status after DESKTOP-FIREFOX-PARITY: blocker 4 (Firefox parity) is done and
blocker 9 (the Stage 8B.1 runtime decisions) is decided. Remaining for a
desktop release: **C++ distribution** (blocker 2, owner answers, then 8D),
**accessibility** (blocker 5: contrast, focus, a real screen-reader pass and
real browser zoom, none performed yet), **acceptance evidence** (6),
**policy and distribution** (7), **a verified deployment** (8), then the
**final frontend review** and the owner's **release decisions** (section 5).

Not blockers for desktop (deferred, section 4): real phones and tablets,
WebKit/Safari, persistent caching, interactive input.

## 3. Proposed bounded checkpoints

Each is small enough to verify on its own; none changes completed
catalogues or lessons except where named.

| Checkpoint | Scope | Needs first |
|---|---|---|
| **8B C# Run (desktop)** — **done** (Stage 8B; vendored with pinned hashes and a reproducible build, as the owner directed, rather than acquired at build time) | Build-time acquisition of the .NET runtime and Roslyn with the committed lock file and pinned hashes; compiler and fresh-program workers in the existing sandbox; states and wording; notices; Chromium and Firefox tests including all C# lesson programs; C# Try it compile check added to the unit suite where an SDK exists | Owner adoption decision (CSHARP section 9) |
| **8C Pre-supplied input** — **done** (Stage 8C, Python and C#) | The Input box; Python first (`sys.stdin`, real `input()`); then C# and C++ through the same interface as they arrive; tests per language | Owner approval of RUN-INPUT.md |
| **8D C++ Run (desktop)** | CPP section 11 with the desktop conditions of 0A.1: explicit load with "about 27 MB" stated first, no startup download, HTTP cache only | Owner decisions in CPP 0A.4 |
| **8E Desktop verification** | Full suite in Firefox and fixes; contrast, focus, zoom, one screen-reader pass; acceptance evidence pass | None (can run before or alongside 8B) |
| **8F Release readiness** | Policy details, licence, notices in About, test deployment, size and integrity checks on Pages | Owner policy inputs |
| Then | Final frontend redesign, then Kid Mode | Functionality complete |

**Stages 8B and 8C are done**, and the lesson checkpoints 8D.1,
LESSON-ASSIGNMENT and LESSON-PROGRAM-LAYOUT (no starter lessons remain).
Next: 8E, which needs no decision, or 8D once the owner has decided on C++.

## 4. Explicitly deferred mobile work

- Real-device review for C++ (CPP section 15) and for Python and JavaScript
  Run; phone memory and tab stability.
- Safari, iOS and WebKit verification; real touch input (TERM-06).
- Mobile download policy (cellular data, size warnings) and any
  mobile-specific execution gates or reduced runtimes.
- Persistent runtime caching (Cache API/IndexedDB) and its Privacy update.
- Interactive input during execution.

## 5. Owner decisions required

1. ~~Adopt C# Run on desktop~~ — adopted and implemented in Stage 8B
   (vendored with pinned hashes, no implicit usings).
2. C++: accept the Apache-2.0 reading of the YoWASP package or authorise
   contacting the maintainer; accept the recorded provenance gaps; hosting
   and registry dependency (CPP 0A.4).
3. ~~Approve the pre-supplied input proposal~~ — implemented in Stage 8C
   with the in-memory-only default; saving input with saved work remains a
   possible later decision.
4. Which catalogue gaps and starter lessons a desktop release must cover
   (since LESSON-PROGRAM-LAYOUT, no starter lessons remain; whether to add
   lessons, such as input and output, or to bring the Stage 6 lessons into
   the newer format, is open).
5. Whether RUN-05 and RUN-09 still apply now that the teaching interpreter
   is retired.
6. Policy: operator and contact details, ISeeCode's licence, legal review,
   and whether an independent security review is required before release.
