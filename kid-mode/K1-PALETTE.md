# K1 — palette on the existing workspace

Date: 1 November 2026 (Mauritius).
Status: **the first visual design was rejected by the owner** as too pale
and too close to Normal Mode. **A revised palette is implemented for review**
(2 November 2026; section "Revised palette" below) and is **not approved**.
No chibis, recordings or replacement lessons are part of K1.

K3 (1 November 2026, [K3-DEV-PREVIEW.md](K3-DEV-PREVIEW.md)) builds the guided
lesson on this palette, unchanged. Since K3 the label reads "Kiddy ·
Development preview" and the Modes list's note "Development preview"; the
K1 text and screenshots below show the earlier "Palette preview" wording.

## Access and scope

Choose header **Modes → Kid → Palette preview**, or append
`?palette=kiddy#/workspace` to the app's base path. Choose **Modes → Normal**
to remove the palette and stay in the existing workspace. Pro still opens its
existing Home description. Modified-clicking Kid opens the preview URL normally.

The preview adds `data-palette="kiddy"` to the document root, carried by the
query parameter. It preserves other query parameters, current hash and history
state. Reload restores it; Back/Forward reconciles it from the URL. It does not
write a mode preference or change the saved Light/Dark/System choice.

`ui/css/kiddy-palette.css` contains scoped overrides, loaded before the existing
high-contrast stylesheet. The app's layout, typography, editor, documents,
runtime, explanation semantics and storage schemas remain the existing ones.
Code syntax and language identity colours retain their established roles.
Home is excluded. A visible label says **Kiddy · Palette preview** elsewhere.
Home's full Kid Mode availability wording is unchanged: a palette is not a
completed learning mode. The old `#/kid-preview` activity does not return.

## Revised palette (2 November 2026)

**Why.** The owner rejected the first version. Its faint cream, blue and
green washes looked almost like Normal Mode, and only the small label read
as colourful. The revision puts clear colour on whole, meaningful regions
and keeps every place where code, explanations and output are read on a
plain milky surface. Layout and geometry are unchanged: every region has
exactly Normal's position and size (checked in the browser). Colour is a
CoComelon-like energy only: no CoComelon characters, logos or imagery.

### Light

| Colour | Hex | Where |
| --- | --- | --- |
| Sunshine yellow | `#FFDC46` | The header band (edge `#E0AC00`), the tutorial offer, the "Line n" badge |
| Sky blue | `#38B6FF` | The editor panel's "Your code" toolbar band (edge and panel outline `#1B8AD3`) |
| Pale sky | `#C4EAFF` / `#EEF8FF` | The active document tab (blue bar `#0B5CAD`); light secondary fills |
| Leaf green | `#80D941` | The "Understand your code" heading band (edge and panel outline `#57A91F`); Explain; Start tutorial and other primary buttons |
| Pale leaf | `#D6F5BD` / `#E2F7CF` | The selected Live meaning / Walkthrough tab (bar `#2A6B12`); the selected part |
| Lavender | `#E4D4FF` (edge `#9B6BFF`) | The Output heading |
| Coral | `#FF7A66` / `#FFE1DB` | The "Kiddy · Palette preview" label; the construct badge (text `#9A2E1C`) |
| Deep blue | `#0A4F96` | Run, with white text (darker than sky blue so it stands out on the sky toolbar) |
| Warm cream | `#FFF5DC` | The page around the panels (solid; no gradient) |
| Milky white | `#FFFEFA` | Code, explanations, Output text, menus |
| Current line | `#FFF0A6` | The editor's current-line highlight |
| Deep navy | `#172B4D` | Text and labels on every bright fill; focus ring; nav indicator |

### Dark

Deep navy surroundings (`#101C33`, panels `#1A2A45`, code `#152440`).
Accents use deeper fills, never large neon fields:

| Region | Colour |
| --- | --- |
| Header | Navy `#1D2E50` with a sunshine `#FFDC46` edge and nav indicator |
| Editor toolbar band | Deep sky `#174E7A`, panel outline `#38B6FF` |
| Explanation heading | Deep leaf `#255716`, panel outline `#80D941` |
| Output heading | Deep lavender `#352A63`, edge `#C4A0FF` |
| Tutorial offer | Dark sunshine `#3A3214` with a `#FFDC46` edge |
| Active document tab | `#193F63` with a `#38B6FF` bar |
| Selected view tab | `#26501A` with a `#80D941` bar |
| Run / Explain | Sky `#38B6FF` / leaf `#80D941`, both with navy labels |
| Label, badges | Coral `#FF7A66` label, yellow line badge, coral construct badge |
| Focus ring | Sunshine `#FFDC46` |

**Unchanged:**

- **Fixed roles:** Stop's danger colour, success, warning and error
  colours, code-token colours and the four language identity colours.
- **Overrides:** high contrast and forced colours set the palette aside
  (only the label remains). Home, and Normal Mode outside the preview,
  look exactly as before.

### The rejected first version (for comparison)

| Role | Colour |
| --- | --- |
| Warm cream page | `#FFF8E9` |
| Sky-blue panel tint | `#E5F3FF` |
| Pale-green selected tint | `#E1F3E5` |
| Green primary action | `#237446` |
| Blue Run action | `#1B61AE` |
| Sunshine highlight | `#FFF2B8` |

Its screenshots remain in [review/k1-palette/](review/k1-palette/) and in
[review/k1-palette-revision/before/](review/k1-palette-revision/before/).

## Verification (1 November 2026, partial environment)

Historical: these results are from the environment that wrote K1.


Selected unit tests cover palette activation/deactivation, lossless URL/history
handling, Back/Forward reconciliation, and boot/app agreement including encoded
and duplicate query parameters. Numerical contrast checks cover both palettes:
body text, muted text, links, syntax roles, language labels, buttons and focus.
One Dark C++ selected-tab contrast problem found during these checks was fixed
by darkening the green tab surface. Final selected unit run: **365 tests,
364 passed, 0 failed, 1 skipped**. JavaScript syntax checks passed for the
app, boot script, palette module and affected browser specs.

Browser specs were added for both themes, real-workspace preservation across
switching/reload, Home/high-contrast isolation and narrow-screen focus/layout.
The existing header-navigation spec now expects Kid's palette preview.
They have not been run here: the available Playwright package has no browser
binary and Chromium download returned invalid archives. No screenshot, real
device, zoom, screen-reader, forced-colour or full browser regression pass is
claimed. Full native/runtime regression is also not claimed in this partial
source checkout. Run the documented full suite in the complete development
environment before accepting this checkpoint.

## Verification in the complete environment (2 November 2026, first version)

Run on the full checkout: WSL2, Chromium headless shell 1243 and Firefox
1555, at the documented two workers. The earlier totals above are not
reused.

**One defect found and fixed.** With enlarged text (a 32 px root font at
1280 × 800), the header's wrapped second row slid under the workspace.
That row holds the Kiddy label, Tutorial, Settings and Profile. Normal
Mode had the same defect, so the palette didn't cause it, but it hid
the preview label. The cause: on wide screens the workspace page is a
full-height flex column, and the header's `min-height` replaced flex's
automatic minimum, so the header shrank to 112 px. The fix is in
`ui/css/layout.css`: the workspace header no longer shrinks. Layouts
with room to spare are unchanged. The new test fails without the fix
(the row ends at 194 px, below the 112 px header) and passes with it.

Nothing else needed changing. The palette CSS, the preview module and
the header entry are as committed in `aa0eace`.

**What the browser checks now cover** (`Tests/e2e/kiddy-palette.spec.mjs`,
15 tests, and `Tests/e2e/kiddy-palette-run.spec.mjs`, 1 test; each runs
in Chromium and Firefox):

- **Turning the preview on and off.** Modes → Kid and the direct URL
  turn it on, and Normal turns it off. The source, the caret and
  selection, the documents, Live meaning, the Walkthrough and every
  localStorage value are unchanged by switching. No mode or palette key
  is written, and switching makes no network request at all, so it
  loads no runtime or character media.
- **URL and history.** Other query parameters, the hash and
  `history.state` are kept, and selecting the palette adds no history
  entry. Back and Forward restore each entry's palette, and a reload
  keeps it.
- **A program already running** continues through Kid and Normal with
  real Python, and its Output and Run button are unchanged afterwards.
- **Themes and contrast.** Light, Dark and System (following the
  device's Light and Dark). High contrast keeps its own colours. Forced
  colours (emulated in both engines) take priority over the palette.
- **Home** keeps its own colours, including the first frame of a
  `?palette=kiddy` URL with no route.
- **Layouts.** 390 px fits with no sideways scrolling. Enlarged text
  works in Kiddy and Normal, and keyboard focus is visible.
- **axe-core** (WCAG 2.2 A and AA, including contrast) on Light and Dark,
  with real code in all four languages, Live meaning, the Walkthrough and
  the open Modes list: no violations.

**The full monitored regression suite** (`scripts/test-monitor/run.sh`,
including all of the above): **1109 passed, 0 failed, 1 skipped, 0 flaky**
in 39.9 min. The skip is the existing Firefox Home touch-swipe test,
which skips by design in that engine. Unit tests: **719, 697 passed,
0 failed, 22 skipped** (existing skips). Native: all passed.

**Screenshots** of the real app (real Python source, real explanations,
real Pyodide output; nothing mocked), in
[review/k1-palette/](review/k1-palette/) and copied to
`C:\Users\uttam\Downloads\ISeeCode-Kiddy-K1-palette-review\`. Regenerate
them with `scripts/kiddy-palette-screens.mjs`.

| File | Shows |
|---|---|
| `01`–`04` | Desktop Light and Dark, with the Walkthrough and with Live meaning |
| `05`, `06` | High contrast, Light and Dark: the palette is set aside, and only the preview label remains |
| `07` | System theme, with the device set to Light |
| `08` | Forced colours (emulated) |
| `09`, `10` | 390 px, Light and Dark: (a) code and Output, (b) the Walkthrough |
| `11` | Enlarged text, after the fix |
| `12` | The Modes list, with Kid · Palette preview focused |
| `13` | Normal after leaving the preview: the same code and Output |
| `14` | Visible keyboard focus on Explain |
| `15` | Home opened from a preview URL, in its own colours |

A full-page capture repeats the page's fixed background wash at every
viewport height, which a scrolling browser never shows (checked with
desktop and mobile emulation). The narrow screenshots are therefore
viewport captures.

**Not verified:**

- **Owner visual approval.** These screenshots are evidence for it, not
  approval.
- **Operating-system forced colours** (only emulation was checked) and
  real browser zoom (enlarged text was simulated by root font size).
- **Safari, real phones and tablets, and screen readers.**

## Verification of the revision (2 November 2026)

- **Contrast** (`Tests/unit/kiddy-palette.test.mjs`, measured from the
  CSS; thresholds unchanged), in Light and Dark:
  - **4.5:1 for text:** every text colour on every page, panel, code,
    header and tab surface; the code-role and language-identity colours;
    and text on each new coloured region (the header, editor toolbar,
    explanation heading, Output heading, tutorial offer, selected tabs,
    label, Run, Explain, Stop, primary buttons and the yellow and coral
    badges).
  - **3:1 for boundaries:** button edges, the focus ring, and the nav,
    document and view-tab bars against what surrounds them.
  - **Colours adjusted where measurement required it:** Run `#0B5CAD` →
    `#0A4F96` (2.95:1 against the sky toolbar); the Explain edge →
    `#1F5410`; Dark's editor band, explanation band and active document
    tab deepened (the C++ label was 4.06:1).
- **Browser** (`Tests/e2e/kiddy-palette.spec.mjs`, 17 tests, plus the
  running-program spec; Chromium and Firefox):
  - **Colour and layout:** each region shows its new colour in Light and
    Dark, and every region keeps exactly Normal's position and size. The
    code surface has no background image, and Home keeps its own header.
  - **Earlier checks still pass:** switching keeps code, selection,
    documents, explanations and storage, with no new key and no download.
    URL and history, a running program, System theme, high contrast,
    forced colours, Home, 390 px with no sideways scrolling, enlarged text
    with no header overlap, and visible focus.
  - **axe** (WCAG 2.2 A and AA, including contrast) on Light and Dark,
    with real code in all four languages and the Modes list: no
    violations.
- **Focused run** (palette, accessibility, responsive and Home specs, both
  engines): 243 passed, 1 skipped (by design).
- **Full monitored suite:** **1116 passed, 1 failed, 1 skipped, 0 flaky**
  in 42.2 min.
  - **The failure** is
    `home-journey.spec.mjs:709` in Firefox (a lesson bubble at Home), a
    click timeout. Machine conditions were normal: no CPU queueing to
    speak of, 3.5 GB of memory available and no swap.
  - **It is not caused by this revision.** The test doesn't use the
    palette, and the palette doesn't apply to Home. Repeated 12 times
    alone, it failed 2 times with the revision and 1 time without it.
    The same intermittent failure was recorded before Kiddy work began
    (about 1 run in 4 on unchanged code during KM3).
  - **Diagnosing it is outside this checkpoint and still open.**
- **Unit:** 719 (697 passed, 0 failed, 22 skipped, as before).
  **Native:** passed.

**Screenshots** are in [review/k1-palette-revision/](review/k1-palette-revision/README.md)
(`before/` and `after/`, plus three side-by-side comparisons). They are
copied to `C:\Users\uttam\Downloads\ISeeCode-Kiddy-K1-palette-revision-review\`.
The first version's screenshots remain in [review/k1-palette/](review/k1-palette/).

**Not verified:** the owner's visual approval of the revision; operating
system forced colours (only emulated); real browser zoom; Safari; real
devices; screen readers.

Next stages: [DEVELOPMENT-STAGES.md](DEVELOPMENT-STAGES.md). These are preparation,
not automatic authorisation to build the rest or mark owner approval.
