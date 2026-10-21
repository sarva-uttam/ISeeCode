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

## 0. Remaining work after the acceptance review (DESKTOP-ACCEPTANCE-REVIEW)

19 October 2026, at `ef73424`. The acceptance record
([ACCEPTANCE-CRITERIA.md](ACCEPTANCE-CRITERIA.md#review-summary-desktop-acceptance-review-19-october-2026))
now has every criterion classified: **30 verified, 8 partially verified, 0
not implemented, 3 awaiting an owner decision** (41 in all); after
CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW ticked EXP-08, **31 verified and
7 partially verified**. "Verified" means
by the project's own automated tests and documented checks on desktop
Chromium 153 and Firefox 157 on Linux; nothing has had an independent review
or been deployed. This section is the finite list of what is left; the
numbered blockers in section 2 are kept as the history the other documents
refer to.

**A. Engineering (no open reproducible defect is known)**

1. ~~EXP-08: review the catalogue text line by line for any explanation that
   describes output as if it had been observed.~~ Done in
   CATALOGUE-ENGINEERING-AND-EDITORIAL-REVIEW ([CATALOGUE-REVIEW.md](CATALOGUE-REVIEW.md));
   EXP-08 ticked. Its remaining follow-ups are in that record, section 7.
2. RUN-06: the C# page-responsiveness check failed once (2.98 s, limit 1 s)
   under full-suite load and has not been reproduced; the cause is unknown,
   and the probes so far don't rule out an application defect ([EXECUTION.md](EXECUTION.md#responsiveness-measurement-desktop-acceptance-review)).
   Re-examine if the now-attributed failure recurs, or if the owner-run
   check (B3) finds a pause.
3. Whatever the owner checks in B find.

**B. Owner-run checks** ([DESKTOP-REVIEW-CHECKLIST.md](DESKTOP-REVIEW-CHECKLIST.md); none done yet)

1. Real browser zoom at 200% and 400% in Chrome and Firefox (TERM-07).
2. One real screen-reader pass: NVDA, VoiceOver or Orca (TERM-08).
3. Responsiveness during the C# limit programs on a real desktop (RUN-06).
4. The representative journeys on **Windows** and **macOS**: only Linux
   (WSL2) has been tested. Safari: not tested, outside the desktop-first
   scope unless decided otherwise (C6).

**C. Owner product and distribution decisions** (questions in section 5)

1. C++ Run: it **remains unavailable**; it needs the licence, provenance and
   hosting answers before any implementation (8D).
2. Catalogue scope (EXP-07) and lessons: which gaps must close; whether to
   add lessons (for example input and output) or bring the Stage 6 lessons
   into the newer format.
3. RUN-05 and RUN-09: accept, change or drop the proposed revisions.
4. Saving program input with saved work (currently in memory only).
5. Whether an **independent security review** of the sandboxes is required
   before release (none has been done).
6. Whether Safari, macOS and Windows results are required for the desktop
   release or only advisable.

**D. Policy and legal details**

1. Operator name, contact address, jurisdiction and hosting details for the
   Privacy and Terms pages (both still drafts).
2. ISeeCode's own licence (the repository has no `LICENSE` file).
3. The owner's position on legal review of the policy pages.

**E. Final frontend review**

The final frontend redesign and its approval have **not** happened; by the
owner's order it follows functionality and comes before Kid Mode.

*Update:* the owner authorised the final frontend refinement in three
checkpoints, then (20 October 2026, after reviewing FRONTEND-FINAL-A)
replaced the remaining B and C checkpoints with R1–R7
([FRONTEND-PLAN.md](FRONTEND-PLAN.md), the canonical roadmap). R1 (visual
foundation and global shell) was accepted by the owner; after R2 (lesson
shell and teaching figures) the owner authorised R3; after R3 (Help centre) the owner authorised R4;
after R4 (workspace document tabs) the owner authorised R5; R5 (homepage
and entry; the root URL is now Home and the workspace `#/workspace`) is
implemented, then refined at the owner's request as R5.1 (a calmer, more
concise homepage) and redesigned as R5.2 ("The Minimalist Notebook", which
supersedes the R5.1 brief), which is **awaiting owner review**; R6–R7 have
not started.

**F. Deployment verification (only after authorisation)**

RUN-10 and the deployed half of RUN-08 can only be checked after the owner
authorises a deployment. The Pages workflow deploys `main` only, and nothing
is merged or deployed without that authorisation, so this is **not
achievable from the feature branch**. Once authorised, check under
`/ISeeCode-VI/`: every page and route; each runtime's first download,
compression and integrity checks (QuickJS, Pyodide, .NET; the C# runtime
from `ui/vendor/dotnet/framework/`); the policy pages; no requests to other
origins; then repeat B4's journeys on the deployed site.

## 1. Where each area stands

### 1.1 Four-language explanation coverage

| | |
|---|---|
| **Verified** (Chromium, and Firefox since DESKTOP-FIREFOX-PARITY, feature branch) | EXP-01 to EXP-06: live meaning, detailed Explain, the same contract in all four languages, line focus, staleness and language change (D17), distinct empty/incomplete/unsupported states. Language-specific scope, argument and parameter models (Stages 5A–5D) with coverage tables per language. LANG-01 to LANG-07 and TERM-05, ticked after an evidence pass in DESKTOP-ACCEPTANCE-REVIEW |
| **Partial** | EXP-07 (multi-line constructs outside the covered set get only "Not covered yet"); EXP-08 (the catalogue text hasn't been reviewed line by line for claims of execution) |
| **Remaining functionality** | Catalogue coverage is starter-level by design; the open gaps are listed in [CATALOGUE-GAPS.md](CATALOGUE-GAPS.md) (statements such as `switch`/`try`, expressions such as ternaries and lambdas, classes, Python comprehensions, a whole-program overview). Which gaps a desktop release must close is an owner scope decision |

### 1.2 Four-language execution availability

| Language | State | Evidence | What remains |
|---|---|---|---|
| JavaScript | **Runs** (QuickJS 0.32.0, sandboxed frame and worker) | Chromium and Firefox (Stage 7B.1) | No input by design (no standard JavaScript stdin) |
| Python | **Runs** (Pyodide 314.0.7, CPython 3.14.2, fresh interpreter per run) | Chromium and Firefox (Stages 7D, 7D.1) | Pre-supplied input done in Stage 8C ([RUN-INPUT.md](RUN-INPUT.md)); interactive input deferred |
| C++ | Explain-only. Feasible on desktop; **held for distribution decisions** | Stages 7E, 7F, 8A ([CPP-EXECUTION-FEASIBILITY.md](CPP-EXECUTION-FEASIBILITY.md#0a-stage-8a-desktop-reassessment)) | Owner licence/provenance/hosting decisions, then implementation |
| C# | **Runs** since Stage 8B (Roslyn 5.9.0, C# 14, on the .NET 10.0.13 browser runtime; compiler worker and a fresh program runtime per run) | Chromium and Firefox (Stage 8B, [EXECUTION.md](EXECUTION.md#running-c-stage-8b)) | Pre-supplied input done in Stage 8C; WebKit and a real deployment unverified |

Acceptance: RUN-01 to RUN-04 ticked. RUN-06 to RUN-08 partial (Chromium and
Firefox only; no independent security review). **RUN-05 and RUN-09 refer to
the retired teaching interpreter** (not loaded by the app); since
DESKTOP-ACCEPTANCE-REVIEW each has a proposed replacement wording and its
evidence in the acceptance record, awaiting the owner (section 5, question 5).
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

Since DESKTOP-ACCEPTANCE-REVIEW the remaining work is listed by kind in
section 0; this list keeps the original numbering used elsewhere.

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

Settled: ~~1. Adopt C# Run on desktop~~ (Stage 8B); ~~3. Approve the
pre-supplied input proposal~~ (Stage 8C); keep inactive runtimes loaded and
keep the runtimes committed (recorded in DESKTOP-FIREFOX-PARITY). Open, as
direct questions (DESKTOP-ACCEPTANCE-REVIEW):

2. **C++ Run.** Do you accept the Apache-2.0 reading of the YoWASP package,
   or may we contact its maintainer? Do you accept the recorded provenance
   gaps? Is depending on its registry and hosting about 27 MB (gzip) on
   GitHub Pages acceptable? (CPP 0A.4.) Until then C++ stays Explain-only.
4. **Scope.** Is the current starter-level catalogue coverage enough for
   the desktop release, and if not, which gaps in CATALOGUE-GAPS.md must
   close? Should lessons be added (for example input and output), or the
   five Stage 6 lessons brought into the newer goal-and-mistakes format?
5. **RUN-05 and RUN-09.** Do you accept the proposed revised wordings in the
   acceptance record, prefer other criteria, or drop them?
6. **Policy.** Who is the operator, and what contact address, jurisdiction
   and hosting details should the Privacy and Terms pages give? Which
   licence should ISeeCode use? Will the policy pages have a legal review?
7. **Saved input.** Should program input be saved with saved work, which
   would need a Privacy update, or stay in memory only?
8. **Security review.** Is an independent review of the execution
   sandboxes required before release?
9. **Other platforms.** Are results on Windows and macOS required for the
   desktop release, or advisable? Is Safari in or out of scope?
10. **Deployment.** When should a test deployment under `/ISeeCode-VI/` be
    authorised, and by which route (the Pages workflow deploys `main`)?
11. **Frontend.** When should the final frontend review start, and who
    approves it?
