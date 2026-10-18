# Local data: drafts, saved work, download and migration

Implementation reference for `ui/js/core/storage.js`, `ui/js/core/download.js`
and the draft handling in `ui/js/app.js`. Updated 17 October 2026 (Stage 3).

## Storage entries (this browser's localStorage only)

| Key | Contents | Written when | Removed when |
|---|---|---|---|
| `iseecode.draft.v2` | `{ source, languageId, caret, savedAt }` | 400 ms after typing stops; immediately for other changes; when the page is hidden or closed with a save pending | The editor is cleared or emptied |
| `iseecode.saved.v2` | Array of `{ id, name, source, languageId, catalogueVersion, createdAt, updatedAt }` (migrated items also carry `legacy`, `migratedFrom`) | Save, rename, delete; first migration | Never as a whole; items by Delete |
| `iseecode.prefs.v1` | Selected language and settings | Settings change, language change | Reset settings removes the settings (the language stays) |
| `iseecode-current-draft` | Legacy plain-text draft | Older versions only | Once a newer draft is stored |
| `iseecode-history` | Legacy History list | Older versions only | After verified migration (see below) |
| `iseecode.draft.v2.unreadable`, `iseecode.saved.v2.unreadable` | An unchanged copy of a draft or saved-work list this version couldn't read | Only before such data would otherwise be overwritten | Only by clearing site data |

No other keys are read, written or removed.

**Program input** (Stage 8C, [RUN-INPUT.md](RUN-INPUT.md)) is not stored
anywhere: it exists only as the Program input box's value while the page is
open, is not part of the draft, saved work or Download, and is emptied when
the language changes, the code is replaced or cleared, and at every start.

## Source changes

Typing, paste, upload, examples, lesson "Try it", opening saved work, draft
restore and Clear all go through the source store (`ui/js/core/store.js`).
One subscriber updates the editor, overlay, gutter, live explanation,
detailed-view freshness, language suggestion and draft. Analysis results are
applied latest-wins (`ui/js/core/scheduler.js`). The draft save always reads
the store's current state when it runs, so it can't write an older snapshot.

## Drafts

- Reload restores the last stored source, language and caret.
- Clear cancels a pending save and removes the stored draft.
- If storage refuses a save, the editor shows a warning (and suggests
  Download). The code stays on the page; it is not stored.
- A stored draft that can't be read is copied aside once, so a new draft
  doesn't destroy it.
- **Limitation:** two tabs share one draft entry, and the last save wins.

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
