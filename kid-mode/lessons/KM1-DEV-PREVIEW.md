# KM1 "Step by step": development preview (for owner review)

Status: **built as a development preview, 30 October 2026, for owner
review.** Not accepted, not merged or deployed, and not presented as
ready:

- it is reachable only at `#/kid-preview`;
- Home and the header still say Kid · "Not built yet";
- every screen carries a **Development preview** label;
- the characters are labelled temporary development visuals;
- there is no voice: the parent is asked to read the captions aloud.

**Media checkpoint (30 October 2026).** The walker now uses the owner's
five clips: Idle, Step (walking), Wave, Think and Celebrate. They are
prepared with transparent backgrounds and a shared foot line;
[../characters/KM1-MEDIA.md](../characters/KM1-MEDIA.md) records the
inspection, trims, checks and open points. A second pass:

- shows the whole wave, including the lowering;
- puts every action's duration in `ui/js/kid/timing.js`;
- adds still fallbacks for clips that fail to load;
- pauses clips while hidden or after leaving.

Point has no clip: Idle stands in, labelled "Point clip not supplied".
**30 October 2026, with KM2:** the preview now also holds KM2 "Spot it.
Fix it.", chosen in the introduction or Grown-ups; Step by step's finish
offers Next activity; the Start and Home labels are drawn above the
characters; the parent summary has a table per activity
([KM2-DEV-PREVIEW.md](KM2-DEV-PREVIEW.md), section 3). **31 October 2026,
with KM3:** "Do it again" is the third activity in the chooser; Step by
step itself is unchanged ([KM3-DEV-PREVIEW.md](KM3-DEV-PREVIEW.md),
section 3).

The characters are confirmed: **Mr. Bwoo** (the walker) and **Ms. Bloo**
(the friend). Ms. Bloo rests at home and waves back when Mr. Bwoo waves
there, from the owner's two clips, at his height
([../characters/KM1-MEDIA.md](../characters/KM1-MEDIA.md), section 9).
Recording waits on the voice review of
[../locales/en/KM1-RECORDING-LIST.md](../locales/en/KM1-RECORDING-LIST.md).

The plan it follows is [KM1-FIRST-ACTIVITY.md](KM1-FIRST-ACTIVITY.md).
The words are in [../locales/en/KM1-SCRIPT.md](../locales/en/KM1-SCRIPT.md)
(revision 3) and `../locales/en/km1.json`.

## 1. What is built

| Part | Where | What it does |
|---|---|---|
| Route and view | `#/kid-preview`; `ui/js/kid/kidView.js` (loaded only when the route opens); `index.html`; `navigation.js` | The parent introduction (stage 0), then the activity. The site header is replaced by a simplified bar: Development preview, the title, Hear it again and Grown-ups (D5). |
| Interpreter | `ui/js/kid/interpreter.js` | A pure function from plan, home and part to actions and outcome. **The activity's state decides movement, order and outcome:** one Step moves exactly one square, and Wave happens on the current square. Rejects any plan the cards can't make (at most 4 cards; no Wave in Part A). Show me's edits (`fixSteps`) remove before adding, so they never exceed 4 cards. |
| Stages | `ui/js/kid/km1.js` | Stages 1–12 as data (home, part, what each teaches and requires, the answer, the prompts) with a short script each. Message IDs only; no words. |
| Controls | `kidView.js` | Step and Wave cards, a 4-slot plan, Play (which becomes Stop while playing), Remove, Watch again, Help, Try again, Play again, Hear it again and Grown-ups. Each is taught and demonstrated before the child is asked to use it (section 2). |
| Recovery | `kidView.js` | After a valid plan misses the goal: the walker stays where it ended in the **Think** state, "Oops! Let's try again.", and Watch again, Help and Try again are offered. **Watch again** is a slow replay counting the Steps, then the reason. **Try again** sends the walker back, keeping the plan. After 2 misses in a row, Help pulses once. **The hint ladder** (Help) goes goal, count the squares, count the Steps, then Show me. |
| Outcome kinds | `kidView.js` | The four kinds of plan section 5 are kept apart: goal reached; a valid plan that misses; an editor limit (full or empty plan); and a system failure (dimmed scene, no walker pose, "Something went wrong. Let's restart." and Restart). Stop is not a play and has no outcome ("Stopped."). |
| Parent support | `kidView.js` | The introduction; the Grown-ups dialog (it pauses the activity), with concept, question, hint, signs of understanding, the offline game, sound on/off, notes on failures or missing media, Exit Kid Mode, and the **session-only summary**: on their own, with hints, after being shown, or not reached yet, for each practice stage. |
| Character renderer | `ui/js/kid/renderer.js` | **Replaceable.** The activity calls `setState(actor, state)` and moves the walker itself; the renderer only shows the state. A state with media in the manifest shows it: the owner's video, looped or cut to the activity's timing, or a still for reduced motion. A state without media may name a fallback state (Point: Idle), shown with a development label. A clip that fails to load is replaced by its still, and a still by the labelled temporary development visual; the parent panel lists each. Clips pause with Grown-ups, a hidden page or leaving. |
| Asset manifest | `assets/kid/km1-manifest.json` | The owner's eight states: **Idle, Step, Wave, Point, Celebrate, Think** (Mr. Bwoo) and **Resting, Greeting** (Ms. Bloo). Each has its actor and label. Five have the owner's prepared clips (`{ "type": "video", "src", "still", "playback" }`; `"image"` also works), with their source, checksum, frame ranges and inspection; Ms. Bloo's `friendRest` and `friendGreeting` came in the third pass; Point has `media: null` and names Idle as its fallback. `preparation.actors` records each character's crop, scale and anchors. `narration` maps message IDs to approved recordings and is empty. |
| Narration adapter | `ui/js/kid/narrator.js` | `say(id)` shows the caption and, when the manifest has a recording for that ID, plays it. A missing or failing recording is skipped and noted for the parent. No speech synthesis, and no substitute voice. Each caption stays long enough to read aloud (about 1.4 s plus 0.4 s a word). |
| Clock | `ui/js/kid/clock.js` | Every wait can be paused (Grown-ups open) and cancelled (Stop, Restart, Play again, leaving the view). |
| Messages | `kid-mode/locales/en/km1.json` | English only, keyed by stable IDs. The names, Mr. Bwoo and Ms. Bloo, are set once in `names` (script revision 4). Checked word for word against the script by the unit tests. |
| Styles | `ui/css/kid.css` | The app's tokens only, so Light, Dark and high contrast apply unchanged. Controls are at least 64 px. Reduced motion means no transitions or animations: the walker jumps square to square at the same pace, and each card is still highlighted in turn. One column below 56 rem (narrow or enlarged). |

**Not stored:** progress, the summary and the sound setting live in page
memory ([LOCAL-DATA.md](../../docs/product/LOCAL-DATA.md)). Nothing is
fetched after the activity's two files load. There are no accounts,
purchases, prices or paid gates.

## 2. Teaching before use (as built)

| Stage | Taught and demonstrated | Then the child |
|---|---|---|
| 2 Hear it again | Spotlight on the speaker, C04 | taps it (only it is active) |
| 3 Step | Spotlight, C05–C07; the guide taps Step | — |
| 3 Play | Spotlight, C08; the guide taps Play | — |
| 4 Guided A1 | — | Step, Step, Play (errorless) |
| 5 Try again | The guide's 4-Step plan walks past home (Think). Spotlight, C36; the guide taps Try again | — |
| 5 Remove | Spotlight, C15; the guide taps Remove | Remove, then Play (errorless) |
| 6 Watch again | Spotlight, C17 | taps it (errorless) |
| 6 Stop | Spotlight on Play, C37; the guide taps Play, then Stop during the second Step; C38 | uses it freely from stage 8 |
| 7 Help | Spotlight, C19 | taps it (rung 1), C20 |
| 9 Wave | Spotlight, C23–C24; the guide's two plans (C25–C27) | — |
| 8, 10, 11 | — | practice: free building with full recovery |
| 12 Play again | Spotlight, C35 | Play again starts over |

**Changed from the plan, at the owner's instruction:** Stop and Try again
are back (revision 2 had removed them). They are taught in stages 5 and 6,
with the new lines C36–C38 and F08 (script, revision 3). Stop can't be
used before it has been demonstrated, so the errorless plays of stages 4
and 5 can't be stopped.

**Other differences from the plan:**

- **Asset states.** The manifest uses the owner's seven states. Point
  replaces the brief's "look home", Think replaces "not yet", and Friend
  greeting replaces "wave back". "Return to start" is a movement the
  activity makes, not an animation. The friend rests (`friendRest`)
  between greetings; there is no friend cheer.
- **The activity definition** is a JavaScript module (`ui/js/kid/km1.js`)
  rather than a file under `kid-mode/lessons/km1/`, because each stage
  has a small script. It still holds no words.
- **The spotlight** is a simple outline on the control being taught. The
  workspace tutorial's spotlight wasn't extracted, so the tutorial is
  unchanged.
- **The demonstration pointer** is a dashed outline labelled "Guide
  taps" on the control, a development stand-in for the brief's pointer
  hand.
- **Sound effects** (brief X01–X09) aren't played: none have been made.

## 3. Tests

- **Unit** (`Tests/unit/kid.test.mjs`, 10 tests):
  - every plan's end square and outcome for both parts and both homes
    (5 + 31 plans × 2), against an independently written rule;
  - only plans the cards can make are accepted;
  - Show me never needs more than 4 cards and always ends with the
    answer, from every possible plan. **This found a real bug:** a plan
    longer than the answer but starting with it wasn't trimmed. Fixed.
  - K1: no stage asks for a control before it has been taught and
    demonstrated, and every recovery control comes before the first stage
    where a plan can miss;
  - the stage order;
  - every message ID used exists, and the English file matches the
    script's 60 clips and its text tables word for word;
  - the manifest has the seven states and no substitute media or
    recordings;
  - the clock's pause, resume and cancel;
  - the narration adapter.
- **End-to-end** (`Tests/e2e/kid.spec.mjs`, 18 tests in each of Chromium
  and Firefox):
  - not linked anywhere; the header is replaced;
  - the complete activity by pointer, with every control demonstrated
    before the child's first use, nothing stored, the summary, and Play
    again;
  - movement and order follow the plan;
  - recovery with Watch again and Try again, and Help's pulse;
  - Part B's two kinds of miss and their reasons;
  - the whole hint ladder and Show me (removing before adding; no
    celebration for the guide), with the summary saying "After being
    shown";
  - the full plan and empty Play;
  - Stop;
  - a simulated system failure and Restart;
  - activity files that don't load;
  - the owner's media used when listed and missing media falling back
    (with a real video for Step, a missing one for Wave, and a missing
    recording);
  - Grown-ups pauses, and Exit Kid Mode goes Home and cancels everything
    (Back returns to the introduction);
  - the complete activity by keyboard alone and by touch alone (targets
    at least 64 px);
  - reduced motion;
  - no requests after loading;
  - axe in Light, Dark and both high contrasts;
  - 1280 × 720 at 200% with no sideways scrolling.
- **Results:** section 5.

The tests run the activity faster through `window.__km1TestHooks`
(`timeScale`, an event log, `startAt` to begin at a stage, `failAt` to
simulate a failure). The application never sets them.

## 4. Demonstration

Captured with Chromium at 1280 × 800 by a throwaway script (not
committed), with the activity at 0.45 of its real pace:

- a video of one complete run, including a miss with Watch again and
  Try again, the hint ladder to Show me, a full plan and the summary;
- 21 screenshots: every stage, Dark, high contrast, and a system failure.

Ten of the screenshots are committed in [km1-preview/](km1-preview/):

- the parent introduction;
- the Step demonstration;
- the Stop demonstration;
- a missed goal with its recovery choices;
- Help counting the squares;
- Show me;
- the Grown-ups summary;
- Dark;
- high contrast;
- a system failure.

The video (11 MB) is not committed.

## 5. Results

At the documented configuration (2 workers), 30 October 2026, monitored
with `scripts/test-monitor/run.sh`:

- **Unit:** 713 tests, 691 passed, 0 failed, 22 skipped (the native C#
  checks; no .NET 10 SDK here). The 10 new KM1 tests all pass.
- **Native:** all tests passed.
- **End-to-end, full suite:** **1113 passed, 0 failed, 1 skipped** (touch
  swipe, Firefox) in 46.1 min. That is the 1077 from before plus the 36
  KM1 tests (18 per engine). No test was flaky.
- **Machine during the run:**
  - Linux never had less than 3308 MB available, with no swapping;
  - the sampler was at most 144 ms late;
  - Windows had little free memory throughout: down to 263 MB, about
    1.5 GB before the start, against the roughly 6 GB the reliability
    record advises ([TEST-RELIABILITY.md](../../docs/product/TEST-RELIABILITY.md));
  - the WSL VM held up to 3.8 GB.

  This probably explains why the run took longer than the 36.5 min
  before; no test failed.

## 6. What the owner reviews, and what remains

**For review:**

- the flow and pace;
- the wording on screen (script, revision 3);
- the restored Stop and Try again;
- the development visuals' layout (where the characters will go);
- the parent introduction and Grown-ups panel.

**Remains before KM1 can be accepted:**

- **D2:** the characters are confirmed (Mr. Bwoo, Ms. Bloo); each
  animation is still for review, and Mr. Bwoo's Point clip is missing.
  The names' pronunciation awaits the owner.
- **D3:** the recordings. They go into the manifest's `narration`.
- Sound effects.
- K13–K15: owner approval, animation inspection and the family
  evaluation.
- A decision on when Kid Mode appears on Home (D8 keeps "Not built yet"
  until acceptance).
