# R7 — Final desktop integration review

Status: **implemented as a bounded checkpoint on
`feature/beginner-companion-v1` and approved by the owner on 29 October
2026, together with R1–R6 and the reviewed visual changes; not merged or
deployed, and neither is authorised.** Authorised by the owner on
29 October 2026, after R6. Approval record:
[IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md#owner-approval-of-r1r7-29-october-2026).

R7's scope (FRONTEND-PLAN.md): visual consistency across all views,
accessibility including a genuine high-contrast option with measured
contrast, Settings grouping, final brand assets (vector logo and icon),
owner testing in real browsers, and complete regression checks.

## 1. Roadmap reconciliation (R1–R7)

| Checkpoint | Built | Commit(s) | Owner status (updated 29 Oct 2026) |
|---|---|---|---|
| R1 Visual foundation and global shell | Yes | `090acc2` | Accepted by the owner |
| R2 Lesson shell and teaching figures | Yes | `eeb5327` (+ later lesson work) | Reviewed; R3 authorised |
| R3 Help centre | Yes | `8de9cbc` | Reviewed; R4 authorised |
| R4 Workspace document tabs | Yes | `039871e` | Reviewed; R5 authorised |
| R5 Homepage and entry, with refinements R5.1–R5.6, the Home journey revisions and the workspace palette | Yes | `f839e11` … `4713dee` (IMPLEMENTATION-STATUS.md rows) | Approved by the owner, 29 Oct 2026 (R5.1 and R5.2 superseded) |
| R6 Inline lesson practice | Yes | `3fb7dc3` | Approved by the owner, 29 Oct 2026 |
| R7 Final desktop integration review | Yes (this record) | `9bccfb0` | Approved by the owner, 29 Oct 2026 |

The earlier FRONTEND-FINAL-B and C items (FRONTEND-PLAN.md, "Where the
earlier B and C items went") are all accounted for: lesson navigation and
theory (R2), Live meaning and token selection (R1), searchable Help (R3),
the bounded lesson mini-editor (R6), typography and colour (R1, reviewed
here), Settings grouping and the high-contrast option (here), and vector
brand assets (here). Nothing on the roadmap is left unbuilt.

Not part of R1–R7, and not started: the settings, learning-control and
localisation inventory (SET-01–SET-30, CLAUDE-FUTURE-SETTINGS-AND-
LOCALISATION.md), C++ execution, Kid and Pro modes, real execution
tracing.

## 2. Visual consistency

Reviewed with screenshots of Home, Workspace, Lessons, Help, Profile and
Settings in Light, Dark and both high-contrast variants (review package).

- **Fixed: one palette for the app.** The WORKSPACE checkpoint's warm
  off-white page, warm header, faint green wash and milky surfaces applied
  only to the workspace, so moving to Lessons, Help, Profile or Settings
  changed the page colour. They now apply to every view but Home (which
  keeps its own footage palette), in Light; Dark was already shared. Home's
  first frame is excluded so it never flashes the wash.
- Kept as they are (owner-reviewed designs, noted for the owner): Help's
  headings use the sans-serif interface font (R3, from the owner's Help
  reference) while Settings, Profile and Lessons use the serif for page and
  section titles (R5.4).

## 3. High contrast (measured)

Settings > Accessibility > **Contrast**: Follow system (the default; High
when the device asks for more contrast, `prefers-contrast: more`),
Standard, High. Stored with the other settings (`iseecode.prefs.v1`),
applied before the first paint by boot.js (no flash), followed live when
the system setting changes (Chromium; Firefox's emulation doesn't fire the
change event, so automated checks there confirm it on the next load), and
cleared by Reset settings.

`ui/css/contrast.css`, loaded last: in both themes, every surface, text,
code-role, lesson-figure, state, language, menu and selection token,
outranking the workspace's and Home's own palettes (Home's light stage
over the footage uses the Light values in either theme). Also 3 px focus
outlines, underlined text links and no page wash or soft shadows.

Measured by Tests/unit/core.test.mjs (WCAG 2.x relative luminance), for
Light high contrast and Dark high contrast:

| Pair | Minimum |
|---|---|
| Text, secondary text, muted text, links, primary text, error text on page, panels, raised surfaces and code | 7:1 |
| Every code role on page, panels, raised surfaces and code | 7:1 |
| State badges (text on their own background) | 7:1 |
| Primary button text on its button and hover | 7:1 |
| Text on selected, menu, hover and header surfaces; language chips | 7:1 |
| Borders, control borders, menu borders and focus outlines on page, panels and code | 4.5:1 |
| Focus outline on raised, selected and hover surfaces | 4.5:1 |

All the standard checks (TERM-09 and the lesson-figure checks) also pass
for both high-contrast palettes. In the browser, axe reports no violations
on the workspace, Lessons, Help, Profile, Settings and Home in high
contrast, Light and Dark (Tests/e2e/final-review.spec.mjs). Windows' own
forced-colours mode keeps its existing handling.

## 4. Settings organisation

The planned order (CLAUDE-FUTURE-SETTINGS-AND-LOCALISATION.md: font size
first, then Appearance, Editor, Reading & Learning, Accessibility, with
groups added only as real capabilities ship and no wall of disabled future
controls) was already followed: Text size (code text size, line spacing),
Appearance (theme), Editor (indentation, wrap, line numbers, current
line), Accessibility (motion), Reset. R7 adds Contrast under
Accessibility. There is no Reading & Learning group because no reading or
learning setting exists yet.

## 5. Brand assets

`scripts/trace-logo.mjs` traces the supplied logo PNG into
`assets/iseecode-logo-light.svg`, `assets/iseecode-logo-dark.svg` and
`assets/iseecode-icon.svg`: the artwork's own two colours, each traced
along its 50% alpha edge at sub-pixel accuracy and simplified within
0.25 px, in the same frame as the header PNGs. Compared with the PNGs at
640 × 109, the mean difference on inked pixels is 7.6 (Light) and 10.3
(Dark) of 255, along anti-aliased edges only; the shapes and proportions
are the artwork's. The header and Home footer now use the SVGs, and the
tab icon is the SVG with the PNG as a fallback. These are automatic
traces, not the designer's vector master; if original vector files exist
they should replace them (assets/README.md).

## 6. Keyboard, focus, layout, motion and themes; R6 integration

Covered by the existing accessibility, responsive, settings, interface,
lessons, Home and runtime specs in Chromium and Firefox (focus order and
visibility, Escape-then-Tab out of editors, header lists, 320–390 px
phones, 200% and larger text, reduced motion, Light/Dark/System), plus
the R7 spec above. R6's practice runs share the workspace's runners
through the run coordinator; the lesson-practice spec covers competing
runs, cancellation on navigation, Open in workspace and the document
limit.

## 7. Verification and what still needs the owner

Automated (this checkpoint): unit and native tests, and the full end-to-end
suite in Chromium and Firefox.

Full suite, three complete runs (29 Oct 2026; unit and native identical each time: unit 703, 681 passed, 0 failed, 22 skipped, no .NET 10 SDK; native passed). **No run was fully clean.** Run 1: end-to-end 1075 passed, 2 failed (the Settings line-spacing test in both engines: its "Standard" radio became ambiguous with the new Contrast group; test scoped to its group, then 36/36). Run 2 (after that fix): 1073 passed, 4 failed: the Home symbols test in both engines (a test that re-resolved "the first topic" across a bubble cycle, fixed by pinning it; and no free place for a symbol within 8 s in Firefox, the test now accepts one or two within 15 s; 48/48 on repeat), C# limits (Firefox: the string-doubling program timed out instead of running out of memory) and interactive Python's answer order (Firefox; 3/3 alone). Run 3 (after those fixes): 1074 passed, 3 failed: Home's touchpad flick (Chromium; the wheel events of one flick were split into two gestures by a page pause over 180 ms; 8/8 alone, and 8/8 at the R6 commit), C# first-run download (Chromium; the first run's deadline, which includes starting the runtime, expired; 3/3 alone) and C# limits again (Firefox; this time its 1 s responsiveness check measured a 1114 ms pause; 3/3 alone). 1 skipped each run (touch swipe, Firefox). Each failure is timing-sensitive, differs from run to run, and touches no R7 code; the runs took 36.8, 39.2 and 45.0 min.

**C# intermittent stall (investigated, cause not found).** In Firefox, `string s = "x"; while (true) s += s;` normally ends with OutOfMemoryException in 260–330 ms (8 single runs; 36 runs replaying the test's exact sequence, after a failed 1.6 GB allocation, all 262–325 ms). The limits test failed 1 time in 8 when run alone and once in R7's second full run, each time with a timeout at the 2 s run deadline: a stall of more than 1.7 s inside the run phase. Not reproduced outside the test, so its cause is not established; it is consistent with the scheduling stalls diagnosed in Stage 8B.1 (a starved browser exceeding a wall-clock deadline) but also occurred alone once. No runtime code changed in R6 or R7. In R7's third run the same test failed instead on its responsiveness check (1114 ms against 1000 ms), and the C# first-run test's deadline (which includes runtime start) expired in Chromium; both passed 3/3 alone. R6 added a runtime spec (lesson practice, with Python and C# runs) to the runtime projects, which increases runtime-heavy work overlapping across the two engines; the full suite grew from 36.8 to 39–45 minutes.

The R7-specific checks (Tests/e2e/final-review.spec.mjs, 14 tests; the
high-contrast unit measurements) passed in every run.

**Not verified, and needed from the owner before release:**

- Real browsers on your own desktop: Chrome/Edge and Firefox at your zoom
  levels, with a real mouse, touchpad and keyboard (the tests use headless
  engines and synthesised input).
- Safari/WebKit (not installed here).
- A screen reader pass (NVDA or JAWS on Windows, VoiceOver on macOS): no
  screen reader was used; announcements are checked only as ARIA
  structure.
- Touch devices (phones and tablets): only emulated.
- Windows High Contrast / forced colours with a real system theme.
- Real slow networks for the Python and C# downloads.
- Visual approval of every awaiting-review checkpoint above, the traced
  logo, the dark-theme logo blue and the high-contrast palettes.
