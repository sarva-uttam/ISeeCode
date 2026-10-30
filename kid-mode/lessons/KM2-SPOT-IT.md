# KM2 "Spot it. Fix it.": activity specification (for owner review)

Status: **implemented in the development preview (`#/kid-preview`), 30
October 2026, for owner review.** Not accepted, not public, not merged or
deployed. KM1 is not accepted either. The implementation record is
[KM2-DEV-PREVIEW.md](KM2-DEV-PREVIEW.md); the words are in
[../locales/en/KM2-SCRIPT.md](../locales/en/KM2-SCRIPT.md).

## 1. Goal and audience

**For** children of about 5–6 with a grown-up beside them, after KM1
"Step by step".

**The idea:** sometimes our instructions run, but the result is different
from what we wanted. We can watch, find the instruction that needs
changing, and try again.

**Words introduced, simply:**

- a **bug** is a mistake in our instructions;
- **debugging** means finding the bug and fixing it.

The parent text says this is one simple kind of bug (a plan that runs but
misses its goal) and that real bugs come in many kinds. Nothing about
syntax errors, crashes or debugging tools.

## 2. What KM2 reuses from KM1

Everything except one new interaction (section 4):

- **The board:** five squares, home, Mr. Bwoo and Ms. Bloo.
- **The rules,** unchanged (`ui/js/kid/interpreter.js`):
  - one Step moves exactly one square;
  - Wave happens where Mr. Bwoo stands;
  - Ms. Bloo greets only a wave on the home square.
- **The plan:** at most four cards, Step and Wave only. No reading,
  dragging, left/right or timers.
- **The controls:** Play/Stop, Remove, Watch again, Help, Try again,
  Hear it again and Grown-ups.
- **The voice and media:** the caption and narration adapter (captions
  without recordings; parents read aloud), and the existing character
  media and stills.
- **Display:** themes, high contrast and reduced motion.

**The model decides.** Success means the interpreter's outcome is
"success". Any plan that reaches the goal is accepted, not only the
answers below. A video never decides position, order or completion.

**Prerequisite.** The introduction says KM2 builds on Step by step (Step,
Wave, Play, Remove, Watch again, Help) and offers **Do Step by step
first**. KM2 starts with KM1's controls on screen (`FROM_KM1` in
`ui/js/kid/km2.js`).

## 3. Sequence

The plans were checked against the board model before implementation
(unit tests: `Tests/unit/kid.test.mjs`, "KM2: …").

| Stage | Home | Supplied plan | What happens | Fixed plan |
|---|---|---|---|---|
| **1. A bug** (introduce) | square 3 | none | "Sometimes a plan runs, but we get a different result." A bug, debugging, "Let's look for one kind of bug." | — |
| **2. Demonstration** (waved too early) | square 3 (2 Steps) | Step → Wave → Step | 1. The goal, with home lit. 2. The plan. 3. "What will Mr. Bwoo do?" (1.5 s to think). 4. The guide plays it, each card lit as it runs. 5. "Every card ran. But Mr. Bwoo waved before getting home." "That's a bug!" 6. The guide chooses the Wave and removes it, then adds Wave on the end. 7. The guide plays it: Ms. Bloo waves back. 8. "Two Steps reach home. Then Wave. That matches the goal!" "…That's debugging." | Step → Step → Wave |
| **3. Guided repair 1** (one Step missing) | square 3 | Step → Wave | The child plays it: Mr. Bwoo stops one short and waves there. "Mr. Bwoo needs one more Step. And the Wave came too early." Guided prompts follow the plan as it is now. | Step → Step → Wave |
| **4. Guided repair 2** (one Step too many) | square 3 | Step → Step → Step → Wave | The child plays it: Mr. Bwoo walks past home (to square 4, a real square). "Mr. Bwoo walked past home." Any of the three Steps may be removed. | Step → Step → Wave |
| **5. On their own** (the early wave, further away) | square 4 (3 Steps) | Step → Step → Wave → Step | "Now home is here." The child watches, edits and retries as they like, with no time limit and no step-by-step prompts. | Step → Step → Step → Wave |
| **6. Finish** | | | "You found the bugs and fixed them!" Play again. | |

Each repair starts with Mr. Bwoo on the start square. A plan that misses
is a normal result of the model, never an error.

### Changes from the proposed sequence, and why

1. **No card-replacement control.** The proposal suggested changing a
   card into Step or Wave. Instead, one new interaction does every repair:
   **choose a card, and Remove takes it away**, with cards still added on
   the end. That is one thing to learn rather than two.
   - Every task works this way.
   - The demonstration's fix is "take away the early Wave, put Wave on the
     end". It gives the same plan as changing the last two cards (Step →
     Step → Wave).
2. **A short introduction before the demonstration** says what a bug and
   debugging are, so the words aren't first heard mid-demonstration.
3. **Show me gives the plan back.** After it fixes and plays the plan, it
   puts back the plan with the bug: "Now you fix it." KM1's Show me
   clears the plan; here the point is to repair, not rebuild.
4. **Guided repair 1's explanation** names both problems, since the
   supplied plan has both: one Step missing and the Wave too early.

## 4. Choosing a card (the one new interaction)

- **Choosing:** tap (or Tab and Enter/Space) a card in the plan to choose
  it; tap it again to un-choose.
  - The chosen card has a heavy dashed outline and a **"Chosen"** label,
    so it isn't shown by colour alone.
  - It is a toggle button (`aria-pressed`, named "Card 2: Wave").
  - Screen readers hear "Card 2, Wave, chosen."
- **What edits do:**
  - **Remove** takes the chosen card away; with nothing chosen, it takes
    the last card, as in KM1.
  - **Step and Wave** always add on the end, and clear the choice.
- **Size:** cards are at least 64 px on desktop, a 390 px phone and at 200%
  zoom (tested).
- **No drag-and-drop.**
- **Taught** in the demonstration: the guide chooses the Wave ("Tap a card
  in the plan to choose it.") and taps Remove ("Remove takes the chosen
  card away."), before the child is asked to.
- **During a play** nothing can be edited or chosen. Stop is the child's
  only control, and it ends the play with no result.
- **The current card** is lit while it runs (KM1's highlight).
- **After a miss,** Mr. Bwoo stays where the plan left him. Choosing a
  card doesn't move him, so the child can compare. Any edit makes the old
  result out of date: he goes back to the start square, and Watch again
  is unavailable until the next play.
- **Every play** starts from the start square.

## 5. Outcomes and feedback

Kept apart, as in KM1:

1. **Goal reached:** "You did it!", the celebration, then "Mr. Bwoo waved at
   home. That matches the goal!"
2. **A valid plan that misses:** Mr. Bwoo's Think pose, then the reason:
   - "Mr. Bwoo needs one more Step." (one square short), or "Mr. Bwoo
     stopped before home." (further);
   - "And the Wave came too early." (when a Wave came before home);
   - "Mr. Bwoo walked past home.";
   - "Mr. Bwoo waved before getting home.";
   - "Mr. Bwoo got home, but didn't wave."

   Then a next step: the guided prompt, or "Let's find the card to fix."
3. **Editor limits:** "The plan is full. Tap Remove to make room." and "Add
   a card first." These are not plays.
4. **System failure:** "Something went wrong. Let's restart." with
   Restart. Never worded as the child's mistake.

There are no scores, streaks, counters, lost rewards or frightening
reactions.

## 6. Guided prompts, Help and Show me

**Guided prompts** (the two guided repairs only) come from the plan as it
is now (`diagnose` in `km2.js`):

1. "Find the Wave that came too early. Tap it." or "Find the extra Step.
   Tap it.";
2. once a right card is chosen, "Now tap Remove.". A right card is any
   card whose removal brings the plan closer to the goal. A card that
   isn't gets "That card is fine. Look for another one.";
3. "Tap Step to add one more Step." / "Tap Wave. Wave goes on the end.";
4. "Now tap Play to test it."

**Help,** one rung per tap, for the plan as it is now:

1. **The goal:** home lights and Mr. Bwoo stands in for Point. "Here is
   home. Here is Mr. Bwoo."
2. **Watch what happened:** a slow replay of the plan as it is now,
   counting Steps, then its reason. With an empty plan, this rung is
   skipped.
3. **Find the card:** a "Look" marker on the card to remove, or the Step
   or Wave card spotlit when something is missing, with its line. If the
   plan already works: "This plan works. Tap Play." It never points at a
   card from the supplied plan that the child has already changed.
4. **Show me:**
   - the guide chooses and removes each card that has to go, saying "This
     card goes.";
   - adds what's missing on the end, saying "This card goes on the end.";
   - plays it: "Now it matches the goal.";
   - puts back the plan with the bug.

   It works from any plan and never holds more than four cards (unit
   tested over every plan of up to four cards). The task is then recorded
   as done "After being shown" when the child completes it.

Help can't be tapped while its rung runs, so repeated taps never stack
replays, demonstrations or lines.

## 7. Parent summary and session state

The summary lives in page memory only. There is no storage, analytics or
accounts, and nothing is sent.

- **Rows:**
  - "Fixing a plan: one Step missing";
  - "Fixing a plan: one Step too many";
  - "On their own: a Wave too early".
- **Each row reads** "On their own", "With hints", "After being shown" or
  "Not reached yet". Never "mastered".
- **Restart** begins the current task again, with its row reset.
- **Start and Play again** clear that activity's summary.
- **Switching activity** keeps each activity's summary separately.
  Grown-ups shows both, one table each.
- **A reload** clears everything.

## 8. Lifecycle

Every wait, play, line and clip callback goes through the activity's
cancellable signals. Each of these leaves nothing of the old run behind:

- **Stop:** ends the play, with no result.
- **Restart:** the task again.
- **Help and Watch again:** while one runs, the controls are inactive.
- **Grown-ups:** pauses the clock, narration and clips.
- **A hidden page:** pauses the clips.
- **Switching activity:** from the introduction's chooser, Grown-ups or
  Next activity. It cancels the whole run.
- **Leaving Kid Mode:** stops everything.

Browser tests check that no event is logged afterwards.

## 9. Accessibility and presentation

KM1's preview styling is kept; a colour redesign is a separate decision.

- **Keyboard-only and touch-only completion** are tested.
- **Visible focus;** targets at least 64 px.
- **Themes:** Light, Dark and high contrast, axe-checked with a chosen card.
- **Reduced motion:** stills, with the same results.
- **Enlarged text:** 640 × 360 CSS px with no sideways scrolling.
- **Captions** without narration.
- **Card states** (chosen, current, hinted) are shown by outline style and
  a text label, not colour alone.
- **Labels:** the Start and Home labels sit in the squares' lower corners,
  drawn above the characters, and are tested not to be covered.
- **Not done:** family validation, screen-reader review and real-device
  testing. They are not claimed.

## 10. Assets

| Need | Used | Status |
|---|---|---|
| Mr. Bwoo: Idle, Step, Wave, Think, Celebrate | The owner's prepared clips (KM1) | Reused |
| Mr. Bwoo: Point (Help, rung 1) | Idle stands in, labelled | **Missing** |
| Ms. Bloo: resting, greeting | The owner's prepared clips (KM1) | Reused |
| A debugging illustration | None (section 11) | Not needed |
| Narration, 38 new clips | Captions; parents read aloud | **Not recorded** (voice D3; name pronunciation) |
| Sound effects | None | **Missing** (as KM1) |

## 11. The concept-demonstration videos

The three candidates in the owner's Chibis collection were inspected:

- **"Bugging — chibi bug finder":** a detective with a magnifier inspects
  three arrow cards, and a small bug creature sits among them and is
  flicked away. It shows a creature as the bug, which the brief rules
  out. Its cards include a left arrow, which KM2 doesn't teach.
- **"Logic error — chibi route planner":** a character with a map beside an
  abstract route diagram. Not Mr. Bwoo's board.
- **"Testing — chibi training coach":** a coach with a clipboard and a
  machine showing a warning. It suggests machines and alarms rather than
  a plan.

**None is used.** Each would bring a new character and an unrelated
picture into the one moment where the child should watch the real plan,
and none directly supports the explanation. Their absence doesn't affect
KM2.

## 12. Acceptance (for the owner's review)

- The teaching order: introduce → demonstrate → two guided repairs → one
  on their own.
- The wording (KM2-SCRIPT.md) and the 38-clip recording list.
- The choose-then-Remove interaction instead of replacement (section 3).
- The open items from KM1 still apply:
  - Ms. Bloo's greeting transition and front-facing pose;
  - the one-stride walk;
  - the missing Point;
  - narration and sound effects.
- A family evaluation, as for KM1.
