# Desktop accessibility audit (DESKTOP-ACCESSIBILITY)

Branch `feature/beginner-companion-v1`, 19 October 2026. Target: WCAG 2.2
level AA on desktop Chromium and Firefox. This is an audit of the existing
interface with targeted fixes, **not a claim of WCAG conformance**. Automated
rules find only part of the possible problems, and two checks the release
needs were not possible here: a real screen reader and the browser's own
zoom (sections 5 and 6).

| Area | Status |
|---|---|
| Automated checks (axe-core, WCAG 2.2 A/AA rules), both engines and themes | **Verified** for the states in section 3 |
| Keyboard operation and visible focus | **Verified** (automated tab walk and targeted tests; section 4) |
| Text and non-text contrast, both themes, four language palettes | **Verified** by measurement (section 2) |
| Colour not the only cue | **Verified** for selection, linked code, stale and problem states (section 2) |
| Reflow at 320 CSS px and a 200%-equivalent layout | **Verified** as emulated layouts (section 6) |
| Real browser zoom at 200% | **Unverified**: not operable in this environment (section 6) |
| Screen reader (NVDA, Orca, VoiceOver) | **Unverified**: none available here (section 5) |
| Real touch devices | Unverified (out of the desktop scope) |

## 1. Findings and fixes

| # | Finding | How found | Fix | Regression |
|---|---|---|---|---|
| 1 | A stale detailed explanation was faded (opacity 0.55, greyscale): every text in it fell below 4.5:1, though it is still meant to be read | axe `color-contrast` on the stale state, both themes | No fading; a dashed edge beside the walkthrough, with the existing "Code changed" banner (a status message) | `accessibility.spec.mjs` stale state |
| 2 | The Output panel scrolls on wide screens but, with only text in it (a note or message), could not be reached by keyboard | axe `scrollable-region-focusable` | While it scrolls and holds nothing focusable it becomes a tab stop named "Output, scrollable"; otherwise no extra stop. Same for the Meaning and detailed views | `accessibility.spec.mjs` scroll panel test |
| 3 | Code previews in explanations (live and walkthrough code, examples) scroll sideways for long lines and could not be reached | axe on the Run states (a long `for` line) | Each overflowing preview gets a tab stop named "Code, scrollable" (one observer per panel) | `run.spec.mjs` accessibility test |
| 4 | While a program ran, its empty output element carried a name a `pre` can't have (`aria-prohibited-attr`) | axe on the running state | `role="group"` with the name "Program output"; still not a live region | `run.spec.mjs` accessibility test |
| 5 | The editor takes Tab for indenting; how to leave (Escape, then Tab) was only in screen-reader text and in Help, so sighted keyboard users weren't told at the point of use (WCAG 2.1.2) | Keyboard review | A visible hint while the editor has focus: "Tab indents · Esc then Tab leaves the editor · Ctrl+Enter explains" (hidden from screen readers, which get the same text as the editor's description); after Escape the live hint takes its place | `accessibility.spec.mjs` editor hint test |
| 6 | The editor's frame used `--border` (1.32:1 light, 1.56:1 dark), below 3:1 for the boundary of a text field | Measurement | `--border-strong` (3.20 to 3.78:1), as the other text fields already use | `core.test.mjs` |
| 7 | Code linked to the selected explanation was marked by a tint and a ring of 2.33:1 (light): colour only, and the ring under 3:1 | Measurement and review | Light ring `#957800` (4.12:1 on code, 3.68:1 on the tint) and an underline, as lesson figures already have | `core.test.mjs` |
| 8 | The program-input status (a live region) was rewritten on every keystroke even when unchanged | Review | Updated only when its text changes | (behaviour unchanged for sighted users) |

Not defects, recorded so they are not re-reported:

- **Menu contrast during the fade.** Scanning a menu during its 120 ms
  opening animation measures blended colours (2.3 to 3.9:1). Settled, and
  with reduced motion, every item passes. Scans run with reduced motion.
- **Toolbar buttons under an open menu** are reported as obscured targets
  (`target-size`) while the Languages menu covers them. The menu is the
  control in use then; menus are scanned on their own and the page again
  once they close.
- **Focus outline "on" the Explain button measures 1:1**: the outline is
  offset 2 px, so it is drawn on the panel (6.1:1), not on the button.
- **Selection tint and the current-line band** (1.1 to 1.9:1) are not the
  only cue: the caret and the bold current line number show the line, and
  selected text keeps its own colours (4.5:1 or more).

## 2. Contrast

**Method.** WCAG 2.x relative luminance and contrast ratio, computed from the
colour tokens in `ui/css/tokens.css` (the same formula as
`Tests/unit/core.test.mjs`, which enforces every row below), plus axe-core's
`color-contrast` rule on rendered pages, and computed styles read in the
browser for borders, outlines and figure strokes. Text needs 4.5:1 (1.4.3);
focus indicators, field and control boundaries, and state cues need 3:1
(1.4.11). Each value is the lowest over the backgrounds listed.

| Pair | Needs | Light | Dark |
|---|---|---|---|
| Body text (`--text`) on page, panels, code | 4.5:1 | 13.98:1 | 12.29:1 |
| Secondary text (`--text-soft`) | 4.5:1 | 7.40:1 | 9.29:1 |
| Muted text (`--muted`) | 4.5:1 | 5.42:1 | 7.12:1 |
| Code role colours (8 roles) on code, panels, linked tint | 4.5:1 | 4.70:1 | 4.82:1 |
| State badges (explained, still being written, check this, not covered) | 4.5:1 | 6.74:1 | 7.69:1 |
| Error text (`--danger`) on panels | 4.5:1 | 6.76:1 | 7.58:1 |
| Primary button text (normal, hover) | 4.5:1 | 6.14:1 | 8.31:1 |
| Selected item text (`--text` on `--primary-soft`) | 4.5:1 | 13.44:1 | 11.90:1 |
| Language-coloured text, four languages, on page, panels, chip | 4.5:1 | 6.33:1 | 6.39:1 |
| Focus indicator (`--focus`) on page, panels, code | 3:1 | 5.68:1 | 7.87:1 |
| Field and control borders (`--border-strong`, now also the editor frame) | 3:1 | 3.20:1 | 3.17:1 |
| Linked-code ring (`--linked-ring`) on code and linked tint | 3:1 | 3.68:1 | 4.37:1 |
| Language identity mark (`--lang`), four languages, on panels | 3:1 | 3.32:1 | 7.01:1 |
| Decorative divider (`--border`), not used for any control boundary | none | 1.19:1 | 1.40:1 |

**Not colour alone.** Lesson selection adds an underline, a 3 px ring and
thicker arrows or brackets; linked code is underlined (finding 7); stale
results have a banner and a dashed edge (finding 1); problems carry text
("Not run.", "Check this") and `aria-invalid`; the language is always named
in text beside its colour. Figure arrows and markers use the role colours
(4.5:1 or more on the figure background).

## 3. Automated checks

`@axe-core/playwright` 4.13.0 with `axe-core` 4.13.0 (released August 2026;
pinned exactly, development only), rules tagged `wcag2a`, `wcag2aa`,
`wcag21a`, `wcag21aa` and `wcag22aa`. No rule is disabled. Every state below
runs in **Chromium and Firefox**, in **light and dark**, as part of the
tracked suite, and must report no violations.

- `Tests/e2e/accessibility.spec.mjs`: empty editor; live explanation in C++,
  Python, JavaScript and C#; detailed explanation; stale explanation; the
  Languages and Examples menus (checked on their own, see section 1); C++
  with Run unavailable; Program input over the limit; all eight lesson
  families with a component selected (C#); Settings; Profile with saved
  work; Help; About, Privacy and Terms.
- `Tests/e2e/run.spec.mjs`: JavaScript Run succeeded, runtime error, a
  2,000-line output, running (Stop) and cancelled.
- `Tests/e2e/program-input.spec.mjs`: Python `EOFError` with its hint, a
  stale input, a C# compile error and C# output with input.

The scans add CPU load while the runtime specs run alongside them. In one
full run the unchanged C# test of page responsiveness during run limits
measured a 2.98 s main-thread pause in Firefox (limit 1 s); it passed alone
and in the following full run. Its threshold was not changed.

## 4. Keyboard and focus

Checked by tests in both engines:

- A fresh page tabs from the skip link through the navigation, the toolbar,
  Explain and Run, the editor (left with Escape, then Tab), the text-size
  buttons, the explanation's parts and the footer. Every stop shows a focus
  ring of at least 2 px (the editor's on its frame) and is scrolled into
  view (`accessibility.spec.mjs`).
- The editor hint, Escape and Tab (finding 5); the Examples menu by Enter,
  arrows, Escape (focus back to its button) and choosing an example (focus
  to the editor); the Languages menu (`interface.spec.mjs`); lesson labels
  by Tab and Space with a linear list (`lessons.spec.mjs`,
  `lesson-families.spec.mjs`); Settings radios and checkboxes
  (`settings.spec.mjs`); pages focus their heading and Back keeps the
  editor's caret and scroll (`pages.spec.mjs`); Escape leaves the detailed
  view with focus back in the editor (`accessibility.spec.mjs`); Stop by Enter (`run.spec.mjs`).
- Replacement confirmations (Try it, examples, saved work, Clear) are the
  browser's own `confirm()` dialogs, which take and return focus themselves.
- Unavailable actions say why: Run for C++ is described by "Running C++ code
  is not available yet…"; Download with nothing to download says so.
- No keyboard trap was found other than the editor's documented Tab use.
  (In headless Firefox, Tab past the last link stays there because there is
  no browser toolbar to move to; this is the test environment.)

## 5. Screen readers (unverified)

No screen reader is installed here, and installing one needs system packages
(not authorised). The accessibility tree was inspected instead, which is not
a substitute: it shows what is exposed, not how it is spoken.

What the tree shows: a banner with the "Main" navigation; a main area with
three named regions (Your code, Meaning, Output); one level-1 heading per
view; the editor as a textbox named "Code editor" described by its keys;
status messages as `role="status"` (run status, editor status, stale banner,
saved-work and settings status) and one polite announcer. Typing does not
announce each keystroke: the meaning of the line at the caret is announced
once, 0.7 s after the caret settles on a different construct. A run is
announced once, as its status line; the output is not a live region, so a
long output is not read aloud (checked with a 2,000-line output). Lesson
figures hide the arrows and give an ordered list of labelled buttons
(number, code, label) with the theory in the same order.

**Owner-run check:** [DESKTOP-REVIEW-CHECKLIST.md](DESKTOP-REVIEW-CHECKLIST.md), section 3
(screen reader, about 20 minutes, with the expected behaviour for each step).

## 6. Zoom and reflow

**Real browser zoom: unverified.** The browsers here run headless, without
the browser window whose zoom control would be used, and Playwright has no
zoom API; device-pixel scaling or a smaller viewport is not the same
feature. Checked instead, as emulated layouts:

- **200%-equivalent layout:** a 640×400 CSS px viewport at device scale 2,
  the layout a 1280×800 window has at 200% zoom.
- **Reflow (WCAG 1.4.10):** 320×256 CSS px, the 1280 px width at 400%.

In both engines, at both sizes: no horizontal page scrolling, and the
navigation, Languages, Examples, Explain, Run, the editor, Program input,
Output, lesson labels, Try it, the Settings fields and Profile's buttons
were each reached, inside the width and focusable. Existing tests already
cover phone widths, 26 px text and enlarged text (`responsive.spec.mjs`,
`settings.spec.mjs`).

**Owner-run check:** [DESKTOP-REVIEW-CHECKLIST.md](DESKTOP-REVIEW-CHECKLIST.md), section 2
(real zoom at 200% and 400% in Chrome and Firefox).

## 7. Changes in FRONTEND-FINAL-A (not a new audit)

The workspace redesign added or moved these controls. Each keeps the
patterns above; the automated scans (section 3) now also cover the open Save
dialog, the open "More" disclosure and Profile's saved-work cards.

- **More** (beside Help): a disclosure button (`aria-expanded`,
  `aria-controls`) named "More information", with three links. Escape closes
  it and returns focus; moving focus elsewhere closes it. It replaces the
  About · Privacy · Terms footer.
- **Languages** keeps the name "Languages"; the selected language is its
  accessible description and is shown in the button.
- **File** and **Examples**: menu buttons with the existing keyboard model
  (arrow keys, Home, End, Escape returns focus, Tab closes), now shared code
  (`ui/js/views/menu.js`). ArrowDown on the button also opens the menu.
- **Save**: a native modal `<dialog>` named by its heading and described by
  its explanation. Focus starts in the name field; validation and storage
  messages are the field's description and a polite live region; Escape or
  Cancel closes it and focus returns to Save.
- **Output drawer**: a heading containing a toggle button with
  `aria-expanded` and `aria-controls`. Collapsed, the run's status is in the
  header as visible text (hidden from screen readers, which hear the result
  through the existing announcement); "Program input" is a real button that
  opens the drawer and focuses the box. Opening with the toggle doesn't move
  focus. The output region keeps its scrollable tab stop.
- **C++**: no Run button, so nothing looks runnable; a visible note says
  execution isn't available.
- **Empty editor prompt**: plain text and a button inside the code area; it
  takes no pointer events except on its button and is not part of the code.
- **Profile cards**: list items labelled by their heading; Open, Rename and
  Delete are separate buttons with item-specific names. The card itself is
  not a control.

Still unverified, as before: a real screen reader and real browser zoom.

## 8. Changes in R1 (not a new audit)

R1 (see [FRONTEND-PLAN.md](FRONTEND-PLAN.md)) changed these controls. The
automated scans (section 3) cover the new header, both explanation tabs and
the Settings links to the information pages; the "More" disclosure no
longer exists.

- **Header order and names.** The logo is a link named "ISeeCode, go to the
  workspace" (its two theme images are decorative, `alt=""`). Workspace,
  Lessons and Help are buttons with `aria-current="page"` on the current
  view, shown by a teal bar and a bolder label as well as colour. Settings
  and Profile are icon buttons with accessible names and `title` tooltips
  (the tooltip only supplements the name), 40px targets on desktop and 44px
  below 720px.
- **Language control.** One button; its name is "Language" plus the
  selected language ("Language C++", built with `aria-labelledby`, so the
  visible text "C++" is part of the name, WCAG 2.5.3). The menu and its
  keyboard model are unchanged.
- **Explanation tabs.** `role="tablist"` with two `role="tab"` buttons
  controlling the Live meaning and Walkthrough `tabpanel`s; roving
  `tabindex`; Left/Right, Home and End move and activate (activation only
  changes the view). Focus stays on the tab when switching; Escape inside
  the walkthrough still returns focus to the editor.
- **Parts of the line.** The same toggle buttons (`aria-pressed`) as
  before, laid out as aligned rows; selection is a tint, border and bar.
- **Editor focus.** The ring is the editor frame turning teal and 2px wide,
  plus a transparent 2px outline that forced-colours mode draws instead.
- **Out-of-date walkthrough.** The sticky banner is compact, and the
  walkthrough uses `scroll-padding-top` so items scrolled or focused into
  view are not hidden under it (WCAG 2.4.11).
- **Contrast.** New dark and light tokens; every text, badge, role, focus
  and control-border pair is checked by `Tests/unit/core.test.mjs`.
- **Fonts.** Self-hosted Inter and JetBrains Mono with system fallbacks;
  text still resizes with the browser and the editor's own size setting.

## 9. Changes in R2 (not a new audit)

The lesson shell and figures (see [FRONTEND-PLAN.md](FRONTEND-PLAN.md)).
The automated scans of every lesson family, with a part selected, pass in
both themes.

- **Structure.** The lesson title is the page's `h1`; figure and section
  headings are `h2`, a figure's own sections `h3`. A breadcrumb `nav`
  ("Breadcrumb", current item `aria-current="page"`), and a "Previous and
  next lesson" `nav`. The sidebar `nav` is named by its heading ("C++
  lessons").
- **Lesson list.** Each button shows a number and a short name; its
  accessible name starts with that short name and gives the full title
  (WCAG 2.5.3); the current one has `aria-current="page"` and is marked by a
  filled number, bar, tint and bold text, not colour alone.
- **Aligned figures.** The code line is unchanged text (copying gives the
  exact source). Each term is a button after the code in DOM order, in
  source order, named by its code and term ("int Type"); `aria-pressed`
  and `aria-controls` as before. A selected term gets a tint, a 2px ring
  and an underline; brackets thicken. Brackets are decorative
  (`aria-hidden`). Terms use their token's role colour, already checked at
  4.5:1 on every surface.
- **Theory.** "What each part is" is a native `details`/`summary`, closed at
  first; selecting a part opens it.
- **Try it code.** Shown in full; if a long line scrolls sideways the block
  is a focusable named region ("C++ program", WCAG 2.1.1; axe
  `scrollable-region-focusable` found this before the fix).
- **Structured figures.** Leader lines pass behind code text; the row
  arrangement is used only when its curves can't cross.

## 10. Changes in R3 (not a new audit)

The Help centre (see [FRONTEND-PLAN.md](FRONTEND-PLAN.md)). The automated
scans now cover every Help topic with all its questions open, search
results and the no-results state, in both themes; all pass.

- **Structure.** The page heading ("How can we help?") is the `h1` and
  takes focus on entry; each topic heading is an `h2` and takes focus when
  its topic is chosen; sections and "Questions" are `h3`. The sidebar is a
  `nav` named "Help topics"; the current topic has `aria-current="page"`
  and is marked by a bar, tint and bold text, not colour alone. Sidebar
  icons are decorative (`aria-hidden`).
- **Questions.** Native `details`/`summary`; the chevron is decorative.
- **Search.** A `form` with `role="search"`; the box is labelled "Search
  help" and described by a hint (Down arrow to the results, Escape to
  clear). The result count or "No results" is a polite `role="status"`,
  updated after a 150 ms pause so it isn't announced on every key. Results
  are an ordered list named "Search results" of buttons; the opened one has
  `aria-current="true"`. Opening a result moves focus to the question's
  `summary` or the section heading. Matched words are `mark` elements (also
  bold). The Clear button's name is "Clear search". The results list can
  scroll; it holds only buttons, so it is reachable by keyboard.
- **Motion.** The brief ring around an opened answer is a static ring with
  reduced motion.

## 11. Changes in R4 (not a new audit)

Workspace document tabs (see [FRONTEND-PLAN.md](FRONTEND-PLAN.md)). The
automated scans now include the workspace with three documents in different
languages, one with a long, truncated name, and with a tab focused, in both
themes; all pass.

- **Pattern.** A list named "Open documents" of buttons, not ARIA tabs: the
  tab panel (the editor) is shared, and each tab has a close button, which
  can't sit inside a `role="tab"`. The active document's button has
  `aria-current="true"` and is marked by a raised surface, a bar and bold
  text, not colour alone. Each button's name is its document's name and
  language ("Untitled 1 C++"); a truncated name is in full in its tooltip
  and accessible name.
- **Keyboard.** One tab stop for the strip (roving `tabindex`): Left and
  Right (wrapping), Home and End move focus without switching; Enter or
  Space switches; Delete closes (asking first when the code isn't in saved
  work). The × buttons are not tab stops (`tabindex="-1"`, named "Close
  <name>"); from the keyboard, Delete or File → Close document does the
  same. New document is a named tab stop after the strip, and New, Rename
  and Close are also in the File menu. After switching by keyboard, focus
  stays on the tab; after closing, it moves to the now-active tab.
- **Announcements.** Switching announces the document's name and language;
  creating, renaming and closing are announced; the 10-document limit is
  written in the editor status and announced.
- **Focus order.** The fresh-page Tab order test now includes New document
  between Explain and the editor.
- **Known, not changed in R4:** at phone width (390px) the header wraps
  differently for a long language label ("Python") than a short one ("C#"),
  so switching between documents in those languages moves the page content
  by one header row. This is the R1 header's behaviour on any language
  change; desktop widths are unaffected.

## 12. Changes in R5 (not a new audit)

The homepage at the root URL (see [FRONTEND-PLAN.md](FRONTEND-PLAN.md)). The
automated scans now include Home with Continue coding showing, in both
themes; all pass.

- **Structure.** One `h1`, then `h2` sections; the steps, languages and
  modes are lists; the example is a `figure` with a caption, its parts a
  named list ("age: Name", with the arrow hidden from assistive technology
  and a hidden colon in its place). Help and the policy links are a named
  navigation region.
- **Focus.** Opening the site doesn't move focus, so Tab starts at the skip
  link and the header. Reaching Home from inside the app focuses its heading,
  like the other pages. The skip link reads "Skip to main content" outside
  the workspace and moves focus to the page's heading without changing the
  URL. The logo is named "ISeeCode home" and is marked current on Home.
- **Links, not buttons, for places:** Start coding, Explore lessons (Open
  workspace and Browse lessons before R5.1), the
  Continue coding documents and the policy links are real links to their
  URLs, so they can be opened in a new tab; a plain click is handled in the
  page without a reload.
- **Motion.** The example's reveal (opacity and a 4px rise, under 0.9 s,
  first visit only) runs only when Reduce motion resolves to "allow"; the
  text is present and readable from the start.
- **Colour.** Language cards and Continue coding use the existing language
  and text tokens; status labels ("Available now", "Planned", "Proposed")
  are words, not colour alone.
- **Not checked:** real zoom, devices and a screen reader, as before.

## 13. Changes in R5.1 (not a new audit)

Homepage refinement. The scans of Home (with Continue coding) pass in both
themes, in Chromium and Firefox.

- **Structure.** The steps are a list with `h3` headings; the languages are
  a table with column and row headers; the example's parts are a
  description list (code, then name and role); future directions are a
  native `details` disclosure, closed by default; the footer holds two named
  navigation groups (Learn, Information).
- **Icons** are decorative (`aria-hidden`), always beside text.
- **Text and contrast.** Status is in words ("Unavailable", "In your
  browser"); secondary text uses the shared `--text-soft` and `--muted`
  tokens, not opacity. The softer home surfaces are mixes of the shared
  tokens, and the axe contrast checks pass on them.
- **Keyboard.** From Home's heading, Tab reaches Start coding, Explore
  lessons, then the privacy note's link (tested). Focus styles unchanged.
- **Narrow windows.** The language table wraps its cells at phone width so
  all four columns stay visible without sideways scrolling.

## 14. Changes in R5.2 (not a new audit)

"The Minimalist Notebook" homepage, which replaces R5.1's Home. The scans
of Home (with Continue coding) pass with the saved theme Dark and Light, in
Chromium and Firefox; Home looks the same in both.

- **Contrast.** Home's own palette: text `#2D2D2D` (13:1 on the page),
  secondary `#4A4E55` (7.9:1) and `#5F646C` (5.6:1), links and icons
  `#3B5C42` (7.1:1), Start coding white on `#3F6146` (7:1), control and
  icon-circle borders `#8A8D93` (3.1:1). The dark example's text and syntax
  colours are 6.7:1 to 10:1 on `#282C34`. The brief's `#6B7280` would have
  been 4.55:1, so it isn't used for text.
- **Structure.** The steps are an ordered list with `h3` headings; the
  connector between them is CSS decoration with no text. The languages are
  a plain list (not buttons or links). The example's source is one
  selectable `pre`; its parts are a description list (code, then name).
- **Keyboard.** From Home's heading, Tab reaches Start coding, Browse
  lessons, then the privacy note's link (tested). Focus rings use Home's
  sage; inside the dark example, a yellow ring.
- **Header.** The language control is hidden on Home only, so it is not in
  Home's Tab order; Settings and Profile keep their names.
- **Fonts.** Text stays readable and in place while the serif loads
  (resized local fallbacks; tested).
- **Enlarged text.** No sideways scrolling at 1280px and 640px with text at
  200%, at 1366px with 150%, or at 320px (checked with screenshots; the
  overflow test covers 1280, 1920, 390 and 320px).

## 15. Changes in R5.3 and R5.4 (not a new audit)

The axe scans (WCAG 2.2 A/AA tags) pass in both themes in Chromium and
Firefox for Home, the workspace, every lesson with a part selected, Help,
Settings, Profile, the policy pages, and (new) the tour offer and an open
tour step.

- **Contrast (Sage & Forest).** Every text, state, role and control token
  is checked in both themes by `Tests/unit/core.test.mjs` (4.5:1 text, 3:1
  controls and focus). Home now uses the shared tokens, so it is covered by
  the same checks.
- **Lesson figures.** No arrows; marks are decorative (`aria-hidden`), and
  each term is a button in reading order (named by its code and term).
  Tokens with a name are one Tab stop with arrow-key movement, have
  `role="button"`, and get their tip through `aria-describedby` only while
  hovered or focused (no live region, so nothing is announced twice). The
  tip has `pointer-events: none`, never takes focus, stays inside the
  window and moves no layout. A selected part's explanation is in a panel
  right after the figure; Escape closes the tip, then the panel. The list
  arrangement keeps the code exactly as written at narrow widths and with
  enlarged text.
- **Help questions.** Native `details`; one open per group. Focus stays on
  the question used; a search result still opens and focuses its answer.
- **Lesson topics.** A disclosure button with `aria-expanded` and
  `aria-controls`; topics are buttons in a named list; the chosen one has
  `aria-current`; its heading receives focus and isn't hidden under
  anything.
- **Mode dialogs and the tour.** Kid and Pro Mode use a native modal
  `dialog` with its title and status as name and description; focus returns
  to the button. The tour's note is a non-modal `dialog` labelled by its
  step title, operated by keyboard, closed by Escape, returning focus.
- **Motion.** The 150 ms view fade is off whenever Motion resolves to
  Reduce; the tour has no animation.
- **Contact links.** Each symbol is decorative beside its written name;
  external links say "(opens in a new tab)" to screen readers.
- **Not checked:** real zoom, devices and a screen reader, as before.


## R7: high contrast and final review (not a new screen-reader audit)

- **High contrast** (Settings > Accessibility > Contrast: Follow system,
  Standard, High; `ui/css/contrast.css`). Measured in both themes by
  Tests/unit/core.test.mjs: text, secondary and muted text, links, primary
  text, error text and every code role at least 7:1 on the page, panels,
  raised surfaces and code; state badges, button text, selected, menu and
  header surfaces and language chips at least 7:1; borders, control and
  menu borders and focus outlines at least 4.5:1. Focus outlines are 3 px
  and text links are underlined. Follow system uses High under
  `prefers-contrast: more`; the choice applies before the first paint.
- axe (Tests/e2e/final-review.spec.mjs): no violations on the workspace,
  Lessons, Help, Profile, Settings and Home in Light and Dark high
  contrast, Chromium and Firefox.
- Still unverified: a real screen reader, real zoom and touch devices,
  Safari, and Windows forced colours with a real system theme (see
  R7-FINAL-REVIEW.md, section 7).
