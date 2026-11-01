# K2: child-friendly explanations

Status: **proposed for owner review, 2 November 2026; used as the working
draft by the K3 development preview (1 November 2026,
[K3-DEV-PREVIEW.md](K3-DEV-PREVIEW.md)), where Kid mode shows it labelled
"Draft wording". Not approved.** Normal Mode wording is unchanged. This document covers the audit of the
existing Live meaning and Walkthrough, the approach, the content schema,
the integration points and the fallback rules. The pilot's mappings are
in [explanations/en/PYTHON-PILOT.md](explanations/en/PYTHON-PILOT.md)
(generated from [explanations/en/python.json](explanations/en/python.json)
and [explanations/en/shared.json](explanations/en/shared.json)).

**Coverage claimed: one construct, Python `print` with one string
message.** Every other construct in Python, JavaScript, C# and C++ still
uses the standard explanation, under an honest "Not in Kiddy words yet"
label. This pilot is not Kiddy coverage of any whole language.

## 1. Audit: what the existing pipeline provides

| Piece | Where | What Kiddy wording can reuse |
|---|---|---|
| Analysis | `ui/js/analysis/analyze.js`: `analyzeSource({ languageId, source })` | One result per construct: `entryId` (such as `python.print`), `state`, `parts`, `quick`, `whole`, `details`, and `pending` for unfinished unknown forms. Also the tokens (with `type`, `start`, `end`, and `unterminated` on strings), the per-token roles, `lineStarts`, `isEmpty` and `catalogueVersion`. |
| States | `STATES`, `effectiveState()` | `empty`, `recognized`, `incomplete`, `malformed`, `unsupported`. An incomplete construct counts as "still being written" while it is the line being edited, and as "check this" otherwise. An unsupported construct with `pending` is "still being written" while being edited. Kiddy wording keys on the **effective** state, as the panel does. |
| Parts (components) | Each result's `parts` | Source spans (`start` and `end`, or several tokens, as for the two parentheses), `role`, `label` ("Built-in function", "Arguments", "Argument") and `term`. These are the highlight targets and the keys for part wording. |
| Catalogues | `ui/js/catalogues/<language>/catalogue.js` | Entries with a stable `id`, a `conceptId` shared across languages (`output`: `python.print`, `javascript.console-log`, `csharp.console-write`, `cpp.output`), `coverage`, `theory`, `example`, `commonMistakes`, `lessonRefs` and `verification` cases. Only the selected language's catalogue is consulted. |
| Live meaning | `ui/js/views/learningPanel.js`, `renderLive()` | Follows the caret (`findFocus`). Shows the line badge, the construct title, the state badge, the code, `stateGuidance(state, result)`, then "Parts of this line" with the part detail. It has its own empty-editor and blank-line texts. |
| Walkthrough | `learningPanel.js` | Belongs to one snapshot, the pair (revision, language). Editing marks it stale ("Code changed. This walkthrough describes the earlier code." with Explain again). A language change discards it. Its header says nothing has been run. |
| Freshness | `ui/js/core/store.js` | `revision` increases on any source or language change, never on a caret move. Run output is marked stale the same way (`outputView.markStale`). |
| Run results | `ui/js/views/outputView.js`, `pythonRunner.js` | Status `succeeded`, `syntax`, `runtime`, `timeout`, `memory`, `stack`, `output-limit`, `cancelled`, `load-failure`, `internal-error` or `sandbox-violation`, plus `failure.name` and `message` and the output streams. Kiddy recovery keys on these, never on guesses. |

**What it does not provide, and Kiddy must not pretend it does:** no
execution trace, no values from a run inside explanations, no diagnosis
of arbitrary mistakes, and no prediction of output beyond the
catalogue's static description. Three Python `print` cases are described
less precisely than a child needs. They are recorded as catalogue gaps
in [lessons/say-hello/README.md](lessons/say-hello/README.md#3-what-the-lesson-can-and-cannot-recognise)
and left unchanged in Normal Mode.

## 2. Approach

1. **One semantic source.** Kiddy wording is a presentation layer over
   the existing analysis result. It selects reviewed text by `entryId`,
   effective state and part label, plus a few named conditions computed
   from the same tokens and parts. It never re-parses code or decides
   meaning itself.
2. **Truth over smoothness.** Each Kiddy text says less than the standard
   text, never something different. Where the standard wording is
   imprecise (the catalogue gaps), a lesson-scoped condition gives the
   more precise wording. Each such condition is defined in section 4 and
   checked against real analysis output in
   `Tests/unit/kiddy-content.test.mjs`.
3. **The real name stays visible.** Simple words come first, then the
   real term ("round brackets, called parentheses"; "Text in quotes is
   called a string").
4. **Normal is unchanged.** Kiddy wording appears only when Kiddy Mode
   presents the workspace. The standard explanation stays reachable
   beneath it (section 5).
5. **Explain is not Run.** The Walkthrough header's Kiddy text keeps the
   "not run" truth (`shared.explain-does-not-run`).

## 3. Content schema (proposed: `iseecode.kiddy-explanations/1`)

One file per locale and programming language
(`kid-mode/explanations/<locale>/<language>.json`), plus one shared file
per locale for states and fallbacks that do not depend on the language.

```text
{
  schema: "iseecode.kiddy-explanations/1",
  status: "proposed" | "reviewed …",      // whole-file review state
  locale: "en",
  languageId: "python" | null,             // null: shared
  catalogueVersion: "python-1.1.0",        // the catalogue it was reviewed against
  scope: "…",                              // what it covers, in words
  entries: [{
    id: "python.print.part.string",        // stable; also the key for any audio
    concept: "string",                     // a shared concept key (reusable across languages)
    match: {
      entryId: "python.print",             // catalogue entry
      state: "recognized",                 // effective state
      part: "Argument",                    // optional: a part label
      when: ["partIsString"]               // optional: named conditions, all true
    },
    text: "{message}: the message. …",     // the Kiddy wording; {slots} from source spans only
    slots: { message: "…" },               // what each slot shows
    label: "…",                            // fallbacks only: the visible coverage label
    example: "hello",                      // a source snapshot the test checks it matches
    replaces: "…",                         // the standard wording, for review
    gap: "…"                               // optional: a catalogue imprecision this works around
  }]
}
```

**Slots** insert source text, shown as code exactly as written (quotes
included). A slot never inserts a predicted run result.

**Lessons** use a separate schema (`iseecode.kiddy-lesson/1`, see
[lessons/say-hello/lesson.en.json](lessons/say-hello/lesson.en.json)). It
holds sources (each with its verified analysis and run result), steps
(objective, prerequisites, source, highlight, explanation ID, lines,
action, progress condition, controls, recovery) and lines (role,
spoken, caption, adult detail, pronunciation). A step refers to
explanation IDs and never copies their text.

**Reusable vs language-specific**

- **Shared, any language:** `shared.json`'s states and fallbacks (empty,
  stale, explain-does-not-run, still writing, unsupported, not in Kiddy
  words yet, later lesson), the run-state recovery wording
  (`system.*` lines), the lesson controls, the lesson schema and the
  condition names that apply to any language: `unterminatedString`,
  `curlyQuotes`, `hasOpenParenthesis`, `stringsTerminated`.
- **Shared concept, per-language text:** the `concept` keys (`output`,
  `string`, `call-parentheses`, `names-are-exact`). JavaScript's
  `console.log`, C#'s `Console.WriteLine` and C++'s `std::cout <<` share
  the *output* idea, but each needs its own reviewed sentence and part
  labels. C++ cannot be run, so no C++ Kiddy text may say "when you press
  Run".
- **Language-specific:** entry IDs, part labels, conditions about one
  language's syntax (`calleeLowercaseIsPrint`, `noParenthesis`), and every
  example.

## 4. Conditions (named, computed from the existing analysis)

| Name | True when | Uses |
|---|---|---|
| `singleStringArgument` | The result has exactly one part labelled "Argument", and its text starts with a quote | parts |
| `partIsString` | The matched part's text starts with a quote | parts |
| `stringsTerminated` | No string token is marked `unterminated` | tokens |
| `unterminatedString` | Some string token is marked `unterminated` | tokens |
| `hasOpenParenthesis` / `noParenthesis` | A `(` token is / is not present | tokens |
| `noStringArgument` | No string token is present | tokens |
| `curlyQuotes` / `noCurlyQuotes` | A token that is not a string or comment does / does not contain U+201C, U+201D, U+2018 or U+2019 (K3: inside a valid string they are message text) | tokens |
| `calleeLowercaseIsPrint` | The "Function name" part, lower-cased, is `print`, but isn't `print` itself | parts |
| `lessonExpectsString` | The active lesson step expects a string message (lesson context, not code) | lesson state |

K3 implements each condition once, in the Kiddy presentation module
(`ui/js/kiddy/explanations.js`), not in the catalogues.
`Tests/unit/kiddy-content.test.mjs` uses that implementation to show every
pilot mapping matches its example and no mistake matches two whole-line
mappings.

## 5. Integration points (built in K3, 1 November 2026)

As built: `ui/js/kiddy/explanations.js` (`kiddyWording`, `kiddyPartWording`,
`explanationFor`, the conditions), the content as a generated module
(`ui/js/kiddy/content.js`) and the panel's `kiddy` option. Details and
verification are in [K3-DEV-PREVIEW.md](K3-DEV-PREVIEW.md). The plan as
written before K3 follows.

- **A pure module, `ui/js/kiddy/explanations.js`:**
  `kiddyWording(analysis, resultIndex, { focusIndex, lesson })` returns
  `{ id, text, label, reviewed, standard }`. It loads the JSON content
  (as a generated ES module or by fetch; decided in K3), evaluates
  conditions from the analysis already computed and returns `null` when
  nothing matches.
- **`learningPanel.js`:** when Kiddy Mode is presenting (a flag passed in,
  never inferred from colours), `renderLive` and the Walkthrough
  renderer show the Kiddy text first. The standard text sits under a
  small "Standard explanation" disclosure. The part list keeps the real
  labels and source chips. The empty, blank-line, stale and header texts
  use `shared.json`. Everything else in the panel (selection, focus, the
  token links to the editor, freshness) is reused unchanged.
- **The lesson controller (K3)** reads the same function for
  `step.explanation` and spotlights `step.highlight` using the part's
  token ranges, which come from `analysis.tokens`.
- **The version pin:** if a catalogue's version differs from a file's
  `catalogueVersion`, its entries are treated as unreviewed (fallback)
  until someone re-reviews them, so a catalogue change can't silently
  leave old Kiddy wording describing different behaviour.

## 6. Fallback when no reviewed Kiddy text exists

The order is:

1. A reviewed Kiddy entry for this language that matches.
2. A shared state text: empty, stale, still writing, or unsupported
   (`shared.unsupported`, "Not explained yet").
3. For a construct the catalogue recognises but Kiddy doesn't cover:
   `shared.later-lesson` inside a lesson when the construct belongs to a
   later topic, otherwise `shared.not-in-kiddy-words`.

A fallback always shows its visible **label** ("Not in Kiddy words
yet", "From a later lesson" or "Not explained yet") with the standard
explanation directly beneath it. Unreviewed or technical text is never
presented as child-friendly content. Entries whose file `status` is
not "reviewed" may be shown only in the development preview, labelled
"Draft wording".

## 7. The pilot's wording

Every mapping, the standard wording it replaces (computed from the
current catalogue) and any catalogue gap it works around are in
[explanations/en/PYTHON-PILOT.md](explanations/en/PYTHON-PILOT.md). They
cover:

- the line `print("Hello!")`;
- the parts `print`, `( )` and `"Hello!"`;
- an incomplete example (`print("Hello!"`) and an unfinished string
  (`print("Hello!)`);
- the malformed example the system recognises (`print "Hello!"`);
- missing quotes, curly quotes and `Print`;
- code outside the pilot's scope (`name = "Sam"`, which falls back to
  the later-lesson text);
- the shared empty, stale and "Explain did not run it" texts.
