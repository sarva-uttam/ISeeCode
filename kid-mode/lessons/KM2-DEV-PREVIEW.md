# KM2 "Spot it. Fix it.": development preview (implementation record)

Status: **built in the Kid Mode development preview (`b7cfff4`), 30 October 2026, for
owner review.** Not accepted, not public, not merged or deployed; KM1 is not
accepted either. The specification is [KM2-SPOT-IT.md](KM2-SPOT-IT.md).
**31 October 2026:** KM3 "Do it again" follows it in the same preview; KM2's
finish now offers **Next activity: Do it again**
([KM3-DEV-PREVIEW.md](KM3-DEV-PREVIEW.md), section 3).

## 1. Where it is

- **One route,** `#/kid-preview`, as before. It is still not linked from
  Home or the header, and Kid Mode still says "Not built yet".
- **The introduction** opens with a development-only chooser:
  "Activities in this preview: 1. Step by step, 2. Spot it. Fix it."
  - The chosen activity's introduction and title are shown, marked with a
    ✓ and `aria-pressed`.
  - KM2's introduction explains its prerequisite and offers **Do Step by
    step first**.
- **Grown-ups** has the same chooser. Choosing there closes the panel and
  shows that activity's introduction.
- **At the end of Step by step,** beside Play again, **Next activity: Spot
  it. Fix it.** goes to KM2's introduction. It is for the grown-up and
  isn't narrated.
- **No new URL:** the activity is chosen inside the preview, so routing is
  unchanged. A reload shows Step by step. Leaving Kid Mode and coming back
  shows the last chosen activity's introduction.
- **Exit Kid Mode** (in Grown-ups) and Play again work in both activities.
- **Every screen** keeps the "Development preview" label, and nothing is
  stored.

## 2. Code

| Part | Where | What it does |
|---|---|---|
| Activity definition | `ui/js/kid/km2.js` | The stages (message IDs only): home, supplied plan, answer, what each teaches and requires. `reasons` (why a plan missed), `diagnose` (the card to change, from the plan as it is now) and `repairSteps` (Show me's edits) are pure functions. |
| Board and evaluation | `ui/js/kid/interpreter.js` | Unchanged: KM1's interpreter decides every square and outcome. |
| UI state and controller | `ui/js/kid/kidView.js` | Now runs either activity (`ACTIVITIES`). New for KM2: choosing a card, Remove of the chosen card, guided prompts, the repair hint ladder and Show me, and the chooser. KM1's behaviour is unchanged. |
| Media | `ui/js/kid/renderer.js` | Unchanged. |
| Narration | `ui/js/kid/narrator.js` | Unchanged. KM1's and KM2's messages are loaded together; the names are set once, in `km1.json`. |
| Messages | `kid-mode/locales/en/km2.json` | KM2's English, keyed by stable IDs (`km2.*`, `parent.km2.*`, `kid.*`); never redefines a KM1 ID. |
| Parent summary | `kidView.js` (`summaries`) | Per activity, in page memory. |
| Styles | `ui/css/kid.css` | The chosen and hinted cards, the chooser, and the Start/Home labels. |

**Shared, not extracted.** KM2 shares KM1's controller, because the board,
cards, controls, narration, lifecycle and recovery are the same. Only what
KM2 needs was added: `act` (the current activity), choosing, and the KM2
branches for reasons, prompts, Help and Show me. No general activity
framework was built.

## 3. Changes to KM1 in this checkpoint

- **The Start and Home labels** sit in the squares' lower left corners,
  above the characters and on the square's own background, so Mr. Bwoo
  and Ms. Bloo no longer cover them. Home's label is drawn after Ms. Bloo.
  A browser test checks both are uncovered.
- **The parent summary** shows one table per activity. KM1's task names
  moved from code into `km1.json` (`parent.km1.summary.a2`, `.b` and
  `.indep`; same words).
- **The title,** "Step by step", comes from the messages (`kid.title.km1`).
- **Next activity** at KM1's finish.

Nothing else in KM1 changed. Its tests pass unchanged, except that the two
summary assertions now look at KM1's table.

## 4. Tests

- **Unit** (`Tests/unit/kid.test.mjs`):
  - KM2's teaching order: nothing required before it is taught, and the
    guide's choose and Remove before the child's;
  - every supplied plan misses as intended and every answer succeeds;
  - the overshoot lands on a real square;
  - the reasons;
  - `diagnose` for every plan of up to four cards at both homes: it always
    names a card or addition that brings the plan closer;
  - `repairSteps` from every plan to every answer, never over four cards;
  - messages: KM2 never redefines a KM1 ID, and the script and recording
    list match `km2.json` word for word.
- **Browser** (`Tests/e2e/kid-km2.spec.mjs`, Chromium and Firefox):
  - the chooser and prerequisite, and nothing linked publicly;
  - the whole activity in order, with no storage;
  - the specific reasons;
  - choosing keeps the result in view, while editing makes it out of date;
  - a correct alternative plan is accepted;
  - guided prompts follow edits;
  - the hint ladder follows an edited plan;
  - Show me's edits, with no stacking;
  - full and empty plans;
  - Stop, Grown-ups, switching activity, a hidden page and leaving;
  - KM1's Next activity;
  - broken media don't change results;
  - keyboard only, touch only, reduced motion;
  - the labels aren't covered;
  - axe in four themes;
  - phone and 200% layouts.
- **KM1's spec** (`Tests/e2e/kid.spec.mjs`) runs unchanged, as above.

Results are in [IMPLEMENTATION-STATUS.md](../../docs/product/IMPLEMENTATION-STATUS.md).

## 5. Review package

`C:\Users\uttam\Downloads\ISeeCode-KM1-preview-review\km2-spot-it-fix-it\`:

| Folder | Contents |
|---|---|
| `1-screens/` | The parent introduction; the bug and debugging introduction; goal and supplied plan; the wrong result explained; the guide choosing the card; the fixed plan; the guided repair (what went wrong, card chosen, successful rerun); the independent task and its miss; the finish; the parent summary |
| `2-hints-and-show-me/` | Each rung on a plan the child had already edited, Show me's steps, and the summary "After being shown" |
| `3-views/` | Phone (390 px), Dark, high contrast Light and Dark, reduced motion, 200% zoom, each with a chosen card |
| `4-recording/` | The whole activity at real speed (3 min 25 s): a wrong card chosen first, the corrections, both guided repairs and the independent task |
| `README.txt` | What to look at, and the open items |
| `KM2-RECORDING-LIST.md` | The narration inventory |

## 6. Remaining, for the owner's review

- **The wording and the 38 new clips:** recording waits for the voice (D3)
  and the pronunciation of the names.
- **The choose-then-Remove interaction** instead of card replacement
  (specification, section 3).
- **Open media items carried over from KM1,** recorded here and not raised
  again:
  - Ms. Bloo's greeting starts from a cut, and she faces the viewer;
  - the walk is a single stride;
  - Point is missing, with Idle standing in;
  - narration and sound effects.
- **The Start/Home label fix** (section 3).
- **Not done:** family evaluation, screen-reader review and real-device
  testing.
