# K3 handoff: the first guided lesson in the real workspace

Status: **built on 1 November 2026 as a caption-only development preview
for owner review; see [K3-DEV-PREVIEW.md](K3-DEV-PREVIEW.md) for what exists.**
This handoff is the API audit it was built from. Where a detail below and the
build differ, the build and K3-DEV-PREVIEW.md are current; the lines that
conflicted with the implementation brief have been corrected. K3 builds the pilot [lessons/say-hello](lessons/say-hello/README.md)
end to end in the existing workspace, with captions standing in for
recordings (labelled as incomplete audio). Recordings (K4) and
characters (K5) are not part of K3. Normal Mode's behaviour and wording
must not change.

## 0. Current implementation direction

Read [K3-IMPLEMENTATION-BRIEF.md](K3-IMPLEMENTATION-BRIEF.md) first. It applies
[the attention/design review](RESEARCH-AND-VALIDATION.md) and controls conflicts:
learner-paced caption groups (no reading timer), Read again without side effects,
atomic undoable demo edits by default, immediate cancellation of pending actions,
safe explicit lesson entry and real production API/event integration. The K2
script remains a working draft, not final recording or visual acceptance.

## 1. Reuse, don't rebuild

| Need | Existing piece | Notes |
|---|---|---|
| Code, revisions, caret | `ui/js/core/store.js` `createSourceStore` | `revision` increases on every source or language change. Subscribe to `{ type, origin }` changes. |
| Documents | `ui/js/core/documents.js` (`MAX_DOCUMENTS` = 10) and `openDocument()` in `ui/js/app.js` | `openDocument` reuses an empty untitled active document; otherwise it adds one after the active document. It returns `false` at the limit. |
| Editing with undo | `ui/js/views/codeKeys.js` `insertText` / `replaceRange` | These insert through `execCommand("insertText")`, so the browser's undo keeps the change. `store.load` and a programmatic `setSource` assign `textarea.value` instead (app.js store subscriber), which **clears undo**. |
| Explanations | `ui/js/analysis/analyze.js` and `learningPanel.js` | Use the analysis the app already computes through production APIs/events, not test-only window.__iseecode hooks. The Kiddy wording layer is described in [K2-EXPLANATIONS.md](K2-EXPLANATIONS.md#5-integration-points-for-k3-and-later-not-built-now). |
| Explain and Run | The workspace's `#explainBtn` and `#runBtn` | The lesson **clicks the real buttons** for demonstrations (or calls the same handlers). It never draws output itself. |
| One program at a time | `ui/js/run/runCoordinator.js` | The workspace run owner is `{ id: "workspace" }`. Lessons' inline practice uses `practice:…` owners. |
| Run results | `outputView.finish(result)`; `#runStatus[data-state]` | Statuses are listed in K2-EXPLANATIONS §1. Python's lifecycle comes from `pythonRunner.subscribe`. |
| Preferences | `ui/js/core/preferences.js`: `data-motion`, `data-contrast`, `data-theme` | Motion, contrast and text size are honoured exactly as elsewhere. |
| The Kiddy palette | K1: `?palette=kiddy`, `ui/js/core/palettePreview.js` | The lesson strip uses the same tokens. Kiddy presentation (wording, lesson strip) is a separate flag from the palette, decided in K3. |

**Small additions K3 may make (and nothing larger):**

1. **An origin-preserving insert.** Add an editor method (for example
   `editor.insertAs(origin, start, end, text)`) that uses `replaceRange`
   but makes the resulting store change carry `origin: "lesson-demo"`.
   Add `"lesson-demo"` to the origins the store subscriber treats as
   user-like (no `editor.setValue`), so undo survives. Without this, a
   demonstration edit arrives as `"typing"` and can't be told apart from
   the learner's.
2. **The lesson controller** (`ui/js/kiddy/lessonController.js`) and the
   **lesson strip** view (`ui/js/kiddy/lessonStrip.js`), both pure apart
   from their DOM, and driven by `lesson.en.json` converted to an ES
   module at build time or fetched once.
3. **The Kiddy wording module** (`ui/js/kiddy/explanations.js`) and a
   `kiddy` flag passed into `learningPanel` render calls.

No new editor, runner, parser, catalogue, storage key or route.

## 2. The lesson document

- **Creating it.** Start calls `openDocument({ name: "Say hello",
  source: "", languageId: "python", origin: "lesson" })`. An empty untitled
  active document is reused, exactly as Lessons' Open in workspace does.
  Otherwise a new tab opens after the active one. The learner's other
  documents, their code, caret, walkthroughs, output and saved work are
  never touched.
- **At the document limit (10 open).** `openDocument` returns `false` and
  nothing changes. The lesson doesn't start, and the offer (and the
  editor's status line) says: "10 documents are open, the most ISeeCode
  allows. Close one, then start the lesson again." No document is closed or
  replaced automatically.
- **The name.** "Say hello". If that name is already open, the existing
  document is **not** reused: a new one is opened as "Say hello 2"
  (adjust `cleanName` uniqueness in the controller, not in
  `documents.js`).
- **Persistence.** The lesson document is an ordinary document. Its code
  is saved with the others in `iseecode.documents.v1`, through the
  existing debounced save. No lesson progress, answers or timings are
  stored. After a reload the code is still there, but the lesson does
  not resume (K3 keeps lesson state in memory only). Saved work is
  changed only if the learner presses Save.
- **Leaving.** Leave, Keep coding and finishing all keep the document
  open as ordinary code. Closing the tab uses the existing close
  confirmation. A closed lesson document ends the lesson.

## 3. Demonstration edits and learner edits

- Every demonstration edit (`demo:type`, `predict.message`'s change, Show
  me, Bring back my code) uses the origin-preserving insert, inside a
  lesson-owned document, as **one undoable step**. Prefer an atomic insertion in K3. Multiple browser insertions must not
  be assumed to form one undo item or revision.
- The controller records each demonstration revision. Any later revision
  whose origin is `typing`, `paste` or `keyboard` is a **learner edit**.
  A learner edit during a demonstration stops the demonstration at once,
  and the controller moves to the step's recovery or to the waiting step.
  It never retypes over the learner.
- Undo (Ctrl+Z, or the browser's own undo on touch where available)
  works on both kinds of edit. Because Bring back my code is itself an
  undoable insert, it doesn't depend on `execCommand("undo")`.

## 4. Lesson state, freshness and runs

- **State:** `{ stepId, phase, lineIndex, paused, demoRevisions, lastRun:
  { revision, result } }`, in memory, per lesson document.
- **Guidance tied to code** (highlights, explanation focus, prompts that
  name a part) records the `revision` it was computed for. Any change in
  revision cancels the guidance and recomputes it from the new analysis
  when the editor has been still for 2 seconds. A **language change** in
  the lesson document ends the lesson's code guidance ("This lesson is
  for Python. Switch back, or leave the lesson"), and nothing is
  explained as the wrong language.
- **Runs.** The controller starts no run of its own. A demonstration run
  is a click on Run, so the workspace owner, the snapshot and the
  coordinator rules apply unchanged. A step waiting for `run:result`
  accepts only a result whose snapshot revision equals the revision the
  step is about. A result for an older revision is shown, stale-marked,
  as Normal does, and doesn't advance the lesson.
- **Another program already running.** If a Lessons example is running
  when the lesson needs Run, the workspace's existing confirmation is
  used and the lesson plays `system.busy` meanwhile. It never stops
  another program silently. A workspace run started before the lesson
  belongs to another document: switching to the lesson document
  interrupts it, as switching documents already does.
- **Loading, failure, retry.** `loading`, `starting` and `preparing` for
  more than 1.5 s play `system.loading` once per run. `load-failure`,
  `internal-error`, `sandbox-violation` and "the sandbox stopped
  responding" play the matching `system.*` step and keep the lesson on
  its step. Retry is pressing Run again. Python errors (`syntax`,
  `runtime`) are the code's result and use the `fix.*` steps.

## 5. Pause, replay, restart and exit

| Control | Cancels | Keeps |
|---|---|---|
| Pause | All pending tutorial edits, runs, progression and highlights. Already-issued synchronous edits are retained; Pause issues no further edit. | Code, Output, Walkthrough, and the run in progress (Stop still works) |
| Resume | — | Shows the current caption group again; nothing moves until the learner continues or acts |
| Read again | The current caption group | Replays text only; never edits or runs code |
| Help | Nothing | Step; each press shows the next rung: repeat instruction → the "Look at" cue → Show me (an explained, undoable edit, or Run) |
| Start again | Everything the lesson is doing | Asks before replacing the lesson document's code (one undoable edit) |
| Leave / Keep coding | Everything the lesson is doing; no further speech | The document, its code, Output and Walkthrough |
| A hidden page (`visibilitychange`) | Acts as Pause | Resume needs a press; no autoplay on return |
| Switching document | Acts as Pause, and guidance becomes stale | Returning shows a Resume prompt |

No two lines ever overlap. Starting a line cancels any other. Every
cancellation clears the spotlight and any `aria-live` caption that
belongs to the cancelled step.

## 6. Accessibility and layouts

- **Keyboard:** the strip's controls are buttons in the tab order after
  the editor's toolbar. Esc then Tab leaves the editor, as now. The
  spotlight never takes focus. Prompts that ask for an action move focus
  only when the learner presses Continue (as built, the lesson never moves
  focus out of the strip; a demonstration's edit returns focus to the strip).
- **Touch:** every lesson control is at least 44 px (64 px recommended
  for children). Bring back my code replaces reliance on keyboard undo.
- **Captions:** in a polite live region, one at a time, with the
  speaker's role under a "Development preview: captions only, no
  recordings yet" note while recordings are
  missing. In the caption-only preview they stay until an explicit continuation or
  the requested learner action; no reading-speed auto-advance.
- **Reduced motion:** as built there is no letter-by-letter typing and no
  moving spotlight in any motion setting. A
  still outline plus the text "Look at: print" instead.
- **Enlarged text and narrow screens:** the strip wraps; nothing covers
  the code, Output or the explanation. On narrow screens it sits above
  the editor and follows the existing panel switching (Back to editing).
- **High contrast and forced colours:** the spotlight uses `outline` with
  the system colour `Highlight`, never colour alone.
- **Screen readers:** spotlit parts are announced by name and text
  ("Spotlight: print, built-in function"). The editor's own announcements
  are unchanged.

## 7. Done means (K3 acceptance, for the owner to judge)

- The whole pilot works in Chromium and Firefox with the real Python
  runtime, from a fresh profile and with ten documents already open.
- The learner's existing documents and saved work are unchanged
  byte for byte. Undo restores each demonstration edit.
- Every `fix.*` and `system.*` step is reached in a browser test from its
  real trigger (runtime failure simulated only by blocking the runtime
  download, as existing specs do).
- The independent task accepts at least three different messages.
- Keyboard-only, touch-only, reduced motion, 390 px, 200% text, Dark and
  high contrast pass, as does axe on every step's screen.
- The full monitored regression suite passes at the documented limits.
- Captions are marked as standing in for missing recordings. No
  characters and no synthetic voice.
