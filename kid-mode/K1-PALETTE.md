# K1 — palette on the existing workspace

Date: 1 November 2026 (Mauritius).
Status: implemented for review; visual/browser verification pending. No chibis,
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

## Verification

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

Next stages: [DEVELOPMENT-STAGES.md](DEVELOPMENT-STAGES.md). These are preparation,
not automatic authorisation to build the rest or mark owner approval.
