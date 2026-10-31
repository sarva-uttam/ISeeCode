# KM3 "Do it again": development preview (implementation record)

Status: **built in the Kid Mode development preview (`b97c933`), 31 October 2026, for
owner review.** Not accepted, not public, not merged or deployed; KM1 and
KM2 are not accepted either. KM4 is not started. The specification is
[KM3-DO-IT-AGAIN.md](KM3-DO-IT-AGAIN.md).

## 1. Where it is

- **One route,** `#/kid-preview`, as before. It is still not linked from
  Home or the header, and Kid Mode still says "Not built yet".
- **The chooser** (introduction and Grown-ups, development only) now lists
  "1. Step by step, 2. Spot it. Fix it., 3. Do it again".
- **KM3's introduction** says it builds on both earlier activities and
  offers **Do Spot it. Fix it. first**; KM2's still offers **Do Step by
  step first**, so every prerequisite can be revisited.
- **At the end of Spot it. Fix it.,** beside Play again, **Next activity:
  Do it again** (for the grown-up; not narrated). Step by step's finish
  still offers Spot it. Fix it.; Do it again's finish offers no next
  activity.
- **Every screen** keeps the "Development preview" label, and nothing is
  stored.

## 2. Code

| Part | Where | What changed |
|---|---|---|
| Board and evaluation | `ui/js/kid/interpreter.js` | Part "C" accepts the Repeat Step card, `{ type: "repeat", card: "step", count }`, validated (count 2 or 3, Step only, no other fields). `expand` turns a plan into ordinary actions, each repeated Step with `iteration` and `of`; `runPlan` evaluates the expanded actions exactly as before. The limits `MAX_STEPS` (4) and `MAX_ACTIONS` (6) with `planSize` and `withinLimits`; an over-limit plan is refused (RangeError), never cut short. Parts A and B behave as before. |
| Activity definition | `ui/js/kid/km3.js` | The stages (message IDs only); `reasons`; the guidance: `pathTo` (fewest edits, within the limits, to a working plan with Repeat, or to Show me's plan), `nextMove`, `distance`, `showSteps`, `applyEdit`. All pure. |
| UI state and controller | `ui/js/kid/kidView.js` | KM3 added to `ACTIVITIES` (with `prereq` and `next` for every activity). New: the Repeat card button, the count buttons and which card they change, the Repeat card's face with its markers, per-iteration playback, the limits' refusal, the comparison, KM3's prompts, Help and Show me, the Go on offer. KM1's and KM2's behaviour is unchanged. |
| Timing | `ui/js/kid/timing.js` | `REPEAT_GAP_MS` (0.25 s) after each repeated Step. |
| Messages | `kid-mode/locales/en/km3.json` | KM3's English (`km3.*`, `parent.km3.*`, `kid.title.km3`, `parent.kid.next.km3`); never redefines an earlier ID. KM2's `parent.kid.next` became `parent.kid.next.km2` (same words). |
| Styles | `ui/css/kid.css` | The Repeat card, the count buttons, the markers and the comparison. |

**Still shared, not extracted.** KM3 uses KM1's controller like KM2 does;
it adds the KM3 branches and one new card. No general block editor and no
nesting were built.

**Media.** Nothing new: Mr. Bwoo's Idle, Step, Wave, Think and Celebrate,
and Ms. Bloo's resting and greeting, with their stills and fallbacks. Each
repeated Step plays the Step clip as its own movement; the activity's
state, not a clip, decides every square.

## 3. Changes to KM1 and KM2 in this checkpoint

- **KM2's finish** offers Next activity: Do it again (its browser test now
  expects it).
- **Ms. Bloo** is shown at home in every part that uses Wave (KM2's and
  KM1's Part B as before, and KM3's Part "C"); KM1's Part A still has no
  friend.
- **The action log** (test hook) adds the card index, iteration and count
  for repeated Steps only; KM1's and KM2's entries are unchanged.
- **The recording-list script** writes KM3's list too; KM2's list changed
  in one heading word ("Clips reused").

Nothing else in KM1 or KM2 changed; their tests pass unchanged apart from
the one KM2 assertion above.

## 4. Choices for the owner to review

- **The count buttons** sit under the cards rather than on the card in the
  plan: two 64 px buttons do not fit inside a plan slot. They change the
  chosen Repeat card, otherwise the last.
- **A new Repeat card starts at 2,** and guided practice 1 still asks the
  child to tap 2 ("Select 2" in the brief).
- **The independent task is three Steps away,** so the count has to be
  chosen.
- **Separate Steps that work** succeed and are offered Repeat, with **Go
  on** to move on (a control shown only then). The summary notes it.
- **A short beat** between repeated Steps, so each reads as its own
  movement.
- **Guided prompts and Help** use the fewest edits to a working plan with
  Repeat; when taking a Step away already makes a plan of separate Steps
  work, they say "Find a Step to take away", not "use Repeat instead".

## 5. Tests

- **Unit** (`Tests/unit/kid.test.mjs`):
  - Repeat Step × 2 and × 3 against the same separate Steps, with and
    without Wave, at both homes: the same squares, order and outcome;
  - every plan within the limits (Step, Wave, Repeat × 2, Repeat × 3; up to
    four cards) at both homes, against an independent statement of the
    rules;
  - iterations in order; a count change changes the result;
  - malformed counts (0, 1, 4, 2.5, "2", null, NaN, Infinity…), other
    repeated cards, extra fields (nesting) and the card outside KM3 are
    refused; the limits, reached exactly and refused beyond;
  - the teaching order, the demonstration's order and the count change
    shown before it is needed;
  - the reasons;
  - guidance from every plan at both homes: each move gets closer, stays
    within the limits and ends with a working plan; a working plan is
    always "works";
  - Show me from every plan reaches Repeat × (Steps to home), Wave within
    the limits;
  - the script and recording list against `km3.json`, word for word; no
    names in the code.
- **Browser** (`Tests/e2e/kid-km3.spec.mjs`, Chromium and Firefox, 18
  tests each):
  - the chooser, prerequisites, KM2's Next activity, nothing public;
  - the whole activity, with the comparison checked at real speed, the
    demonstration's two plays, teaching order, no storage and no runtime
    downloads, the summary;
  - each repeated Step's marker during playback and the action log;
  - count changes, short and too-many reasons, no prompts on their own;
  - guided prompts after each edit;
  - separate Steps acknowledged, Repeat offered, Go on, the summary note;
  - Help on an edited plan, Show me's edits and reset, no stacking,
    "After being shown";
  - the limits, full and empty plans;
  - Stop on the second repeated Step, rapid Play and Stop, Grown-ups,
    switching activity, a hidden page and leaving;
  - summaries kept per activity;
  - broken media; keyboard only; touch only with 64 px targets; reduced
    motion; axe in four themes and on the comparison; phone and 200%.

Results are in [IMPLEMENTATION-STATUS.md](../../docs/product/IMPLEMENTATION-STATUS.md).

## 6. Review package

`C:\Users\uttam\Downloads\ISeeCode-KM1-preview-review\km3-do-it-again\`:

| Folder | Contents |
|---|---|
| `1-screens/` | The parent introduction; the comparison (Plan 1 counted, Plan 2's first and second Step, "the same"); the demonstration (the ordinary plan, the Repeat card added, 2 chosen, the first and second repeated Step, the same result); guided practice 1 (the start, choosing 2); guided practice 2 (the guide changing the count, 3, a miss "needs another step", the prompt "Tap 3", the third repeated Step); the independent task; separate Steps acknowledged and Repeat offered; the finish; the parent summary |
| `2-help-and-show-me/` | A "repeated too many steps" miss; each Help rung on an edited plan; Show me explaining the count, running it, saying the task resets, the empty task; the summary "After being shown"; the too-many-Steps limit |
| `3-views/` | Phone (390 px), Dark, high contrast Light and Dark, reduced motion and 200% zoom, each with the Repeat card and count, and during the second repeated Step |
| `4-recording/` | The whole activity at real speed, including a count mistake corrected and a plan of separate Steps before Repeat |
| `README.txt` | What to look at, and the open items |
| `KM3-RECORDING-LIST.md` | The narration inventory |

## 7. Remaining, for the owner's review

- **The wording and the 42 new clips:** recording waits for the voice (D3)
  and the names' pronunciation.
- **The choices in section 4.**
- **Open media items carried over,** recorded for KM1 and not raised again:
  Ms. Bloo's greeting cut and front-facing pose, the single-stride walk,
  Point (Idle stands in), narration and sound effects.
- **Not done:** family evaluation, screen-reader review and real-device
  testing.
