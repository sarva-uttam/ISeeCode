# Navigation, language selection and Kiddy idle screen

Checkpoint of 3 November 2026, branch `feature/beginner-companion-v1`.
Built for owner review; not approved, merged or deployed. The Kiddy
curriculum is a separate instruction and is not started.

## 1. Header (Normal and Kid)

- **Main navigation:** Workspace, Lessons, Languages, Help.
- **Utility group, left to right:** Tutorial (Normal workspace only),
  Modes, Settings, Profile. Modes is the same single disclosure as before
  (Normal · Kid · Pro, same behaviour; `headerMenus.js`), moved in the
  document, not positioned over it, so Tab reaches it after Tutorial and
  before Settings. Its list is aligned to the button's right edge and is
  shifted back inside the window if it would cross either edge; on a phone
  it stays under its button.
- **Settings:** the gear itself is 26 px (was 20 px) inside the same 42 px
  button; name, tooltip, hover and focus ring unchanged.
- **Tutorial:** a filled right-pointing triangle before the word
  (`aria-hidden`); the accessible name is still "Tutorial". Kid mode still
  has no Tutorial button (lesson guidance stays with the Chat team).

## 2. Changing language in Lessons

Lessons now keeps its own catalogue language (`lessonsView.js`), taken from
the active document when Lessons is entered.

- Choosing a **different** language from the header while reading opens
  that language's **first lesson** as its catalogue lists it (not a fixed
  index), at the top of the page, with the sidebar at its top and focus on
  the lesson's title.
- The language **already shown** changes nothing (the lesson isn't even
  rebuilt).
- **History:** the choice adds one history entry with the same URL
  (`#/lessons`, query kept); the entry before it records where the reader
  was. Back returns to that language and lesson, Forward to the new one, and
  later lesson choices update the current entry. Restoring never changes a
  document. Other history state is kept.
- The URL text itself does not name the lesson: an earlier owner decision
  has Back/Forward and reload into Lessons from another page start at the
  first lesson (with Resume offered), and that is unchanged.
- **The workspace is unchanged:** choosing a language still lets an empty
  document take it, or keeps a document with code and opens a new one.
  **Resume** now restores only the catalogue's language; it no longer
  relabels the active document.

Kid mode's catalogue follows the same rule (first available Kid lesson);
see [kid-mode/IDLE-SCENE.md](../../kid-mode/IDLE-SCENE.md).

## 3. Language accents (Normal)

`ui/css/accents.css`, from `body[data-accent]` (set by `updateAccent` in
`app.js`): the active document's language in the workspace, Help, Profile
and Settings; the catalogue's language in Lessons; none on Home.

| Language | Light accent | Dark accent | Detail |
|---|---|---|---|
| Python | muted blue `#3f6e9e` | `#7fa6d1` | warm yellow `#d9a521` / `#e3bc4f` |
| JavaScript | soft gold `#c99a17` | `#e0bf55` | — (text stays dark) |
| C# | muted purple `#7a5fa6` | `#b19be0` | — |
| C++ | steel blue `#4b6684` | `#8ea3bd` | — |

Used only on: the selected document tab's top edge, the selected
explanation tab's underline (Python's ends in yellow), a 2 px line at the
top of the workspace panel headings, the current lesson's bar and tint, and
a short bar under the Lessons course title. The page, editor, explanation,
Output, code colours, errors, warnings, Stop, success, primary actions and
focus are unchanged. The selected tab and lesson remain bold and marked
for assistive technology, so colour is never the only cue. Kid mode, high
contrast and forced colours don't use these accents. The Lessons page
also carries `data-language` for its catalogue language, so its existing
language edges (`--lang`, Try it) match the lesson rather than the
document.

## 4. Kid mode

Same header grouping; no Tutorial button. Kiddy's palette is unchanged
and takes no Normal accents (its existing per-document language chips
remain). Idle Chat, the Kid catalogue and the media contract:
[kid-mode/IDLE-SCENE.md](../../kid-mode/IDLE-SCENE.md).

## 5. Verification

See the 3 November 2026 entry in
[IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md). New specs:
`Tests/e2e/navigation-language.spec.mjs`, `Tests/e2e/kiddy-idle.spec.mjs`;
new unit file `Tests/unit/kiddy-idle.test.mjs`; header tests in
`interface.spec.mjs`. Screenshots:
[review/header-language](review/header-language/README.md).

## 6. Limitations

- The animation is pending (no artwork supplied).
- The header's Lessons in Kid mode still opens Normal's Lessons page.
- Lesson position isn't in the URL text (history state only).
- On a phone (about 390 px and narrower) the logo and the utility group no
  longer fit on one row with Modes added, so the header now has three rows
  (logo; Tutorial, Modes, Settings, Profile; the main navigation) instead
  of two. Nothing overlaps or scrolls sideways (tested at 320 and 360 px,
  16 px and 26 px text).
- Python and C++ are both blues; they differ in hue and depth, and
  Python's yellow detail tells them apart.
- Not checked: real screen readers, real devices, browser zoom, Safari.
