# K1 — palette on the existing workspace

Date: 1 November 2026 (Mauritius).
Status: implemented for review; browser-verified in the complete environment
on 2 November 2026 (below); owner visual approval pending. No chibis,
recordings or replacement lessons are implemented by this checkpoint.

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

## Light palette

| Role | Colour |
| --- | --- |
| Warm cream page | `#FFF8E9` |
| Milky work surface | `#FFFEFA` |
| Sky-blue panel tint | `#E5F3FF` |
| Pale-green selected tint | `#E1F3E5` |
| Green primary action | `#237446` |
| Blue Run action | `#1B61AE` |
| Sunshine highlight | `#FFF2B8` |
| Coral construct text / tint | `#A83D36` / `#FFEDE8` |
| Navy text | `#182B4D` |

Cheerful nursery-colour inspiration, original ISeeCode identity. Bright tints
surround readable work surfaces rather than filling the editor with decoration.
Dark uses navy surfaces and softer light accents, not a forced Light theme.
Stop retains its danger styling. High contrast and OS forced colours override
decorative colours; focus and selected controls retain their existing state cues.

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

## Verification in the complete environment (2 November 2026)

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

Next stages: [DEVELOPMENT-STAGES.md](DEVELOPMENT-STAGES.md). These are preparation,
not automatic authorisation to build the rest or mark owner approval.
