# Local data: documents, saved work, download and migration

Implementation reference for `ui/js/core/storage.js`, `ui/js/core/documents.js`,
`ui/js/core/download.js` and the document handling in `ui/js/app.js`.
Updated 22 October 2026 (R5.4: the tutorial's answered offer, then called the quick tour; the refinement checkpoint: pinned documents).

## Storage entries (this browser's localStorage only)

| Key | Contents | Written when | Removed when |
|---|---|---|---|
| `iseecode.documents.v1` | `{ activeId, documents: [{ id, name, languageId, source, caret }], savedAt }` | 400 ms after typing stops; immediately for other changes (switching, opening, renaming, closing); when the page is hidden or closed with a save pending | The workspace is one empty "Untitled 1" again (an empty workspace stores nothing) |
| `iseecode.saved.v2` | Array of `{ id, name, source, languageId, catalogueVersion, createdAt, updatedAt }` (migrated items also carry `legacy`, `migratedFrom`) | Save, rename, delete; first migration | Never as a whole; items by Delete |
| `iseecode.prefs.v1` | Selected language and settings (theme, code text size, line spacing, indentation, wrap, line numbers, current line, motion and, since R7, contrast) | Settings change, language change | Reset settings removes the settings (the language stays) |
| `iseecode.tour.v1` | `{ offer: "taken" }` or `{ offer: "dismissed" }`: whether the workspace's tutorial offer (R5.4's "quick tour") was answered | Start tutorial or Not now on the offer, or starting the tutorial from the top bar or Help | Clearing site data (if it can't be read or stored, the offer simply shows again on the next visit) |
| `iseecode.draft.v2` | The single draft from before R4: `{ source, languageId, caret, savedAt }` | Versions before R4 only | Once stored documents hold its code (see "Documents" below) |
| `iseecode-current-draft` | Legacy plain-text draft | Older versions only | With `iseecode.draft.v2`, once documents hold it |
| `iseecode-history` | Legacy History list | Older versions only | After verified migration (see below) |
| `iseecode.documents.v1.unreadable`, `iseecode.draft.v2.unreadable`, `iseecode.saved.v2.unreadable` | An unchanged copy of stored documents, a draft or a saved-work list this version couldn't (wholly) read | Only before such data would otherwise be overwritten | Only by clearing site data |

No other keys are read, written or removed.

**Kiddy Mode reset (1 November 2026):** the card-and-walking preview and
its session summaries have been removed. The replacement uses the real workspace
and is not built. Normal workspace document/storage behaviour remains unchanged;
any future tutorial storage changes must be specified explicitly.

**Program input** (Stage 8C, [RUN-INPUT.md](RUN-INPUT.md)) is not stored
anywhere: it exists only in the page while it is open (each document keeps
its own, R4), is not part of the stored documents, saved work or Download,
and is emptied when a document's language changes, its code is replaced or
cleared, and at every start.

**Inline lesson practice** (R6, [R6-INLINE-PRACTICE.md](R6-INLINE-PRACTICE.md))
is not stored either: each lesson example's edited code and last result
exist only in memory while the page is open (at most one per runnable
lesson), and a reload starts every example from its lesson's program.
None of it is written to localStorage, the documents, saved work or
Download; Open in workspace is the only way it becomes a document, and
only when the learner presses it.

## Source changes

Typing, paste, upload, lesson "Try it", opening saved work,
document restore and switching, and Clear all go through the source store
(`ui/js/core/store.js`), which always holds the active document. One
subscriber updates the editor, overlay, gutter, live explanation,
detailed-view freshness, language suggestion, tabs and storage. Analysis
results are applied latest-wins (`ui/js/core/scheduler.js`). A save always
reads the store's current state when it runs, so it can't write an older
snapshot.

## Documents (R4)

- **What a document is.** Independent code with a stable id, a name
  ("Untitled n" by default, at most 80 characters), its own language, code
  and caret. Nothing links documents to each other. At most 10 are open; one
  is active; there is always at least one.
- **Stored** (above): every document's name, language, code and caret, and
  which is active; since the tab menu, also `pinned: true` on a pinned
  document (absent when unpinned, so documents stored before pinning, and
  by older versions, read the same). Pinned documents come first. Reload restores them. The editor's scroll, the
  walkthrough, run output and program input are kept only while the page is
  open, per document; they are not restored after a reload.
- **Open and Save.** Upload and Profile's Open put the code in a new
  document after the active one (named after the file or the saved item),
  or in the active document when it is empty and untitled; nothing is
  replaced, so nothing is confirmed. Lesson "Try it" and Clear act on the
  active document and still ask before replacing its code (the workspace
  has no example menu since the refinement checkpoint). Save
  copies the active document into saved work and gives the document the
  saved name; later edits change the document, not the copy.
- **Rename, pin and close** from the tab menu (right-click, Shift+F10, the
  context-menu key or the active tab's ⋯ button). Rename is in place in the
  tab: Enter keeps the name, Escape keeps the old one, a blank name is
  refused. Pinning changes only the order; a pinned tab is closed from its
  menu with the same question as any other.
- **Close.** Removes the document from this browser. A document whose exact
  code (in its language) is in saved work closes at once; any other document
  with code asks first. Closing the last document leaves an empty
  "Untitled 1".
- **Runs.** One run at a time. Switching away from a document whose program
  is running cancels the run through the runner's cancellation (the same as
  Stop); the run's late result is dropped because it is no longer the run on
  screen, and that document then says its run was stopped by the switch.
  A finished run's output stays with its document and is marked when that
  document's code or input changed since.
- **Migration from the single draft.** At start, `iseecode.draft.v2` (or the
  plain-text legacy draft) becomes the first document when there are no
  stored documents. If documents are stored too (an older version wrote a
  draft later), it is added as "Recovered draft" unless a document already
  holds the same code in the same language. The draft is removed only after
  the documents are written and read back holding its code.
- **Unreadable documents.** If the stored value can't be read, or some
  documents in it can't, the whole value is copied aside once before
  anything is written; the readable documents are used.
- If storage refuses a save, the editor shows a warning (and suggests
  Download). The code stays on the page; it is not stored.
- **Limitation:** two browser tabs share one documents entry, and the last
  save wins (before R4 this applied to the single draft).

## Saved work

- Items keep their id through rename. Open restores the exact source and
  language.
- Rename, delete and save report failure (storage full or blocked, item
  missing, empty name) and never claim success for a change that wasn't
  stored.
- Entries this version can't read are passed through unchanged when the list
  is rewritten, and Profile mentions them. An unreadable list is copied aside
  before a new one is written.

## Download

**Download** creates a file in the browser from the exact editor text. There
is no added newline, byte-order mark or line-ending conversion. The name is
`iseecode-YYYY-MM-DD` plus the selected language's extension (`.cpp`, `.py`,
`.js`, `.cs`). Nothing is uploaded. It is **not** a backup of saved work or
settings, and there is no import or full-library backup yet.

## Legacy History migration

Runs at every start, before anything reads saved work (`migrateLegacy()`):

1. No `iseecode-history`: nothing to do.
2. `iseecode-history` isn't a list (or holds only entries without code): left
   untouched, and Profile says it couldn't be read.
3. Saved work can't be read: nothing is decided, and the old list stays.
4. No saved work yet: readable entries are written to saved work with stable
   ids (`legacy-<old id>`, or `legacy-<fingerprint>` for entries without one),
   then read back and compared. Only if every entry matches does the next
   step happen.
5. Saved work exists: the previous version copied History into saved work
   whenever it first created that list, and every later write was derived
   from it. So the old list is redundant. Not copying again means items the
   learner deleted stay deleted.
6. The old list is then removed. If some of its entries couldn't be read, it
   is rewritten to contain only those, untouched.

Any failed write, check or removal leaves the old list in place, and the
migration is tried again at the next start. Stable ids mean a repeated or
interrupted migration never duplicates entries. While unmigrated, Profile
shows the old History with the same ids, so actions on it still work.

**Recovery limitations**

- Data set aside as `.unreadable` can't be opened in ISeeCode. Recovering it
  needs browser developer tools.
- Step 5 assumes the old list was not changed after saved work was created.
  That holds for every version of ISeeCode that wrote `iseecode-history`
  (they predate saved work), but an old version running in another tab at
  the same moment could break it.
- Clearing site data removes everything, including set-aside copies.

## Home (R5)

Home stores nothing. To show **Continue coding** it reads, in the page, the
open documents already loaded from `iseecode.documents.v1` and the number of
saved-work items; it shows the names and languages of documents that have
code. Opening the workspace from Home changes nothing in the documents: it
inserts no example and clears nothing.
