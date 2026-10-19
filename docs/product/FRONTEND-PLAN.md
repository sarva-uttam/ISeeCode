# Frontend plan (final refinement)

The owner authorised the final frontend refinement in three checkpoints.
Each stops for owner review of the real interface before the next one
starts. Nothing here is owner-approved yet.

## FRONTEND-FINAL-A: workspace, header and saved work (implemented, awaiting review)

**Header.** The logo (at most 130px wide), then Lessons, Help and Profile as
flat links, with a small **More** disclosure beside Help for About, Privacy
and Terms. At the right: the Languages menu, whose button shows the
selected language ("Languages · Python"), then Settings. The About · Privacy ·
Terms footer is gone from every page; the links are under More and at the
end of Help, and their routes (`#/about`, `#/privacy`, `#/terms`) are
unchanged.

**Workspace.** On desktop widths (1024px and up) the editor column takes
about 65% and the Meaning or detailed-explanation column about 35%, in live
and detailed modes. Below 1024px the columns stack, as before.

**Editor toolbar.** One row above the code: **File** (Upload file…,
Download code, Clear code), **Save**, **Examples**; then **Explain** and
**Run**. For JavaScript, Python and C#, Run is the solid primary action and
Explain the secondary one; while a program runs, Run is a solid Stop. For
C++ there is no Run button: a short note says "C++ execution is not
available yet" and Explain is primary. Code text size is in Settings only
(the editor's A−/A+ controls were removed). Shortcuts are unchanged:
Ctrl+Enter (⌘+Enter) explains; Tab, Shift+Tab and Esc-then-Tab work as
before; Run has no shortcut.

**Save.** Save opens a dialog that names a copy of the editor's code for
saved work in this browser (suggested name "My Python code"). It explains
that this is separate from the automatic draft and is not a backup. An empty
name is refused with a message on the field; an existing name is allowed
(both are kept, as before) with a note; a storage failure is shown in the
dialog and nothing claims success. The editor's code, language, caret and
scroll don't change, Program input is never saved, and focus returns to
Save.

**Output drawer.** Output is the bottom part of the editor column, in the
same frame. It starts collapsed on every visit and is not shown for C++.
Pressing Run opens it (also for loading, compiling and "not run" messages).
Collapsing it never stops a run or discards a result, and streamed output
doesn't reopen it; the next Run does. Collapsed, its header shows the run's
status in one line, "Input provided" when Program input holds text, and for
Python and C# a **Program input** button that opens the drawer at the input
box. Open, it takes about 30% of the column (at least 11rem); the output
and the input scroll inside it.

**Empty states.** An empty editor shows "Start typing Python" and **Load an
example** inside the code area (not part of the code; clicks reach the
editor). An empty Meaning panel says it follows the current line and offers
**Load starter example**. Both load the "parts of code" lesson program,
which prints its result, through the usual example path and its replacement
confirmation; for C++ it is described as something to explore with Explain.
Nothing is inserted on a language switch, nothing runs by itself, and no
runtime is downloaded before Run.

**Profile.** Saved-work management only: a grid of cards with the name, the
language and the saved (and renamed) date where one is stored. History
migrated from old versions without a date shows none. Each card has Open,
Rename and Delete. **New snippet** empties the editor through the usual
replacement confirmation. The "Name your current code" form moved to Save.

**Logo asset.** The supplied logo is a raster PNG drawn for a light
background, so on the dark theme it keeps a small light backdrop; a
dark-theme version of the asset is needed to remove it. `assets/logo.svg`
(the favicon) is an empty file and needs a real icon.

## FRONTEND-FINAL-B (not started)

- Lessons: a 250px lesson navigation column on desktop where space permits;
  code-first lesson hierarchy; expandable detailed theory that keeps a
  linear reading order.
- A static (not animated) Live badge, and accurate token-selection
  interaction in the Meaning panel.
- Searchable Help in four parts: Quick Start, Editor, Troubleshooting,
  Language Support. Architecture and runtime details move off the
  beginner's critical path.
- An explicitly bounded lesson mini-editor: complete runnable programs,
  output independent of the main editor, and source freshness.

Facts the Help rewrite must keep:

- C# compiles and runs in the browser, not on a server.
- JavaScript runs in a restricted runtime (QuickJS), not with full browser
  or Node.js support.
- C++ Run remains unavailable.
- An advisory marker does not necessarily prove a syntax error.
- Explain describes; Run executes.
- Save keeps a copy in this browser's local storage; it is not an
  independent backup.

## FRONTEND-FINAL-C (not started)

- Final typography and colour system.
- Settings grouping, and an evaluation of font families.
- A genuine high-contrast option with measured contrast.
- Final brand assets (including the dark-theme logo and favicon) and visual
  consistency.
- An accessibility and layout regression review.
