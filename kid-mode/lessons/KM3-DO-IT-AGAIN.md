# KM3 "Do it again": activity specification (for owner review)

Status: **implemented in the development preview (`#/kid-preview`), 31
October 2026, for owner review.** Not accepted, not public, not merged or
deployed. KM1 and KM2 are not accepted either. KM4 is not started. The
implementation record is [KM3-DEV-PREVIEW.md](KM3-DEV-PREVIEW.md); the
words are in [../locales/en/KM3-SCRIPT.md](../locales/en/KM3-SCRIPT.md).

## 1. Goal and audience

**For** children of about 5–6 with a grown-up beside them, after KM1
"Step by step" and KM2 "Spot it. Fix it.".

**The idea:** when we want the same action more than once, we can use
Repeat. Repeat Step two times makes the same moves as Step, Step.

**Kept small on purpose:**

- one repeated instruction, Step;
- counts 2 and 3 only;
- a separate Wave after the repetition.

No repeats inside repeats, no repeating groups of cards, no repeating
forever, no conditions, no variables and no source code. The parent text
says so.

## 2. What KM3 reuses

- **The board:** five squares, home, Mr. Bwoo on the start square and Ms.
  Bloo waiting at home.
- **The rules** (`ui/js/kid/interpreter.js`):
  - one Step moves exactly one square, and one repeated Step is exactly
    one Step;
  - Wave happens where Mr. Bwoo stands;
  - Ms. Bloo greets only a wave on the home square.
- **The plan:** at most four cards; Step and Wave; choosing a card (KM2)
  and Remove of the chosen card, otherwise the last; cards added on the
  end. KM1's and KM2's editing is unchanged.
- **The controls:** Play/Stop, Remove, Watch again, Help, Try again, Hear
  it again and Grown-ups.
- **Captions** and the narration adapter (no recordings yet; the grown-up
  reads aloud), the characters' prepared clips and stills, themes, high
  contrast and reduced motion.

**The model decides.** Success is the interpreter's "success". Any plan
that reaches the goal is accepted, with Repeat or with separate Steps. A
video never decides position, order or completion.

**Prerequisites.** KM3 starts with KM1's controls and KM2's choosing on
screen (`FROM_EARLIER` in `ui/js/kid/km3.js`). Its introduction says what
it builds on and offers **Do Spot it. Fix it. first**; the chooser reaches
every activity.

## 3. Sequence

Introduce → demonstrate → practise together → try on their own. Every new
control is demonstrated by the guide before the child is asked to use it
(unit test "KM3: introduced, demonstrated, …").

| Stage | Home | What happens |
|---|---|---|
| **1. Two plans, the same moves** (introduce) | square 3 (2 Steps) | "Sometimes we want to do the same thing more than once." A comparison appears beside the board: **Plan 1** Step, Step and **Plan 2** Repeat Step × 2, each followed by the two Steps it makes. "This plan says Step, then Step." with "One", "Two" as Plan 1's Steps light one at a time; the same for "This plan says Repeat Step, two times." Then "These two plans ask Mr. Bwoo to take two steps." "Repeat means: do it again." The Repeat card is never drawn as one long move: its two Steps are two separate boxes. |
| **2. Demonstration** | square 3 | The goal (KM2's line, home lit). "First, a plan we know": the guide taps Step, Step, Wave and plays it, counting each Step; Ms. Bloo waves back. "Step, Step, Wave. That works." The plan clears. The Repeat Step card appears, spotlit, and the guide taps it: the card shows the Repeat and Step symbols, "× 2" and two markers. The count buttons appear, spotlit: "These numbers say how many times. Tap 2 for two times." The guide taps 2 (ticked). "Then Wave": the guide taps Wave. "Watch each Step": the guide plays it, saying "One", "Two" as each repeated Step runs, with the card lit and its markers filling one at a time. "Two Steps, then Wave. Both plans did the same thing!" |
| **3. Guided practice 1** | square 3 | "Your turn: Repeat Step two times, then Wave." Prompts follow the plan: "Tap Repeat Step." → "Tap 2: Step two times." (asked even though a new card already says 2, so the child chooses the count) → "Tap Wave. Wave goes on the end." → "Now tap Play to test it." |
| **4. Guided practice 2** | square 4 (3 Steps) | "Now home is here. Now home is three steps away." The guide taps Repeat Step (× 2), then "To change the number, tap 3." and taps 3: "Now the card says 3: Step, three times." The plan clears. "Your turn: Repeat Step three times, then Wave." Prompts follow the plan as before. |
| **5. On their own** | square 4 | Home lit: "Your turn: use Repeat Step to get home, then Wave." No step-by-step prompts. Home stays three Steps away so the child must choose the count (a new card says 2); at square 3 the default count would succeed without a choice. |
| **6. Finish** | | "You used Repeat to do it again!" Play again. |

**A working plan of separate Steps** (for example Step, Step, Step, Wave)
is a success: "You did it!", the celebration, "That works! Mr. Bwoo got
home and waved." It is never called wrong. Then an offer: "Those Steps
can be one Repeat Step card. Want to try? Or tap Go on." The child can
make it with Repeat (the task then ends as usual) or tap **Go on** (shown
only now, spotlit). The parent summary says the task was done "with
separate Steps, not Repeat".

## 4. The Repeat Step card

- **One card,** in the cards row beside Step and Wave: the Repeat symbol
  (two arrows in a loop) and the Step arrow, labelled "Repeat Step".
- **Adding:** like any card, on the end of the plan, with count 2.
- **The count:** two large buttons under the cards, "2 times" and "3
  times", each with its number and that many markers, under the question
  "How many times?". The button for the card's count is pressed
  (`aria-pressed`), ticked (✓) and heavily outlined, not shown by colour
  alone. No dragging, no typing.
- **Which card the count changes:** the chosen card if it is a Repeat
  card, otherwise the last Repeat card in the plan (as Remove takes the
  chosen card, otherwise the last). With no Repeat card the buttons rest.
- **In the plan** the card shows both symbols, "× 2" or "× 3", and one
  marker per repeated Step. Its accessible name is "Card 1: Repeat Step,
  2 times".
- **Removing or changing:** choose it and tap Remove (KM2), or tap the
  other count.
- **Taught in order:** what Repeat means (the comparison), how to add it
  and choose the count (the demonstration), recognising the count (the
  tick, "× 2", the markers, said aloud), changing the count (guided
  practice 2), and removing (KM2's choosing, already taught).

## 5. Model and limits

- **Representation:** `{ type: "repeat", card: "step", count }` in the
  plan (`repeatCard` in `interpreter.js`), in Part "C" only.
- **Validation:** the count must be the number 2 or 3, the repeated card
  Step, and no other fields (so no repeats inside repeats). Anything else
  is refused as a programming error, shown as a system failure with
  Restart, never as a missed goal. KM1's and KM2's parts refuse the card.
- **Expansion:** before anything runs the plan is expanded into ordinary
  actions; each repeated Step records its card, which time it is
  (`iteration`) and of how many (`of`). Evaluation is a pure function of
  the plan and home, independent of media and their durations.
- **Limits** (`MAX_STEPS`, `MAX_ACTIONS` in `interpreter.js`):
  - **at most 4 Steps** in a plan, counting each repeated Step: the path
    has four squares after the start, so no plan walks off the board;
  - **at most 6 actions** in all: the most four cards can make within 4
    Steps (for example Repeat Step × 3 and three Waves);
  - **4 cards,** as before.
  These allow every task and the overshoots worth showing (Repeat Step × 3
  at home square 3, Repeat Step × 3 and a Step at home square 4). A card or
  count that would break a limit is refused whole, "That's more Steps than
  the path has.", and the plan stays as it was: it is never cut short. The
  interpreter refuses an over-limit plan too, so nothing larger can run.

## 6. Playback and feedback

- **While a Repeat card runs** it stays lit, and its markers fill in turn:
  the Steps done are filled, the one running also ringed. Screen readers
  hear "Step 1 of 3". Each repeated Step is its own square movement, with
  a short beat (0.25 s) after it. Stop works at any moment: no result, the
  plan kept, Mr. Bwoo back on the start square. Then the next card runs.
- **Outcomes stay distinct:** the goal reached; a valid plan that misses
  (a result, with a reason); an editor limit (full, empty, too many Steps:
  nothing runs); a system failure (Restart).
- **Reasons,** short and blame-free:
  - one or more squares short: "Mr. Bwoo needs another step." (and "And
    the Wave came too early." when it did);
  - past home with a Repeat card: "That repeated too many steps."; without
    one, KM1's "Mr. Bwoo walked past home.";
  - home reached, Wave before it: "The Wave came before Mr. Bwoo reached
    home.";
  - home reached, no Wave: KM1's line.
- No scores, timers, counters of misses or punishment.

## 7. Guided prompts, Help and Show me

**Guided prompts** (practice 1 and 2, after each change and after a miss)
come from the plan as it is now: the first of the fewest edits (change
the count, take a card away, add a card) to a working plan with Repeat,
within the limits. A plan that already works is told "Now tap Play to
test it.", with Repeat or without. Choosing a card is answered as in KM2
("Now tap Remove." or "That card is fine. Look for another one.").

**Help** (one rung per tap; none stack while one plays):

1. **The distance:** home lit, "Here is home. Here is Mr. Bwoo."
2. **Count the Steps:** "Let's count the squares." with each square to home
   lit as it is counted, then "So Step needs to happen three times."
3. **The count control:** with a Repeat card in the plan, the count buttons
   are spotlit, "The number on Repeat Step says how many times.", then the
   next change for the plan as it is now, with the control spotlit or the
   card marked "Look" (for example "Tap 3: Step three times.").
4. **Show me:** "Let me show you." The guide changes the plan as it is now
   into Repeat Step × (Steps to home), Wave, in the fewest edits; explains
   the count ("Home is three steps away, so Repeat Step three times."),
   plays it (no celebration: it is the guide's play), "Now it matches the
   goal.", then **"Now the plan is empty again, so you can try."**, empties
   the plan and returns Mr. Bwoo, and "Now it's your turn." The parent
   summary says "After being shown" once the child completes the task.

## 8. Parent summary and wording

A separate table for KM3 in Grown-ups, page memory only: each of the three
tasks "On their own", "With hints", "After being shown" or "Not reached
yet", with "(with separate Steps, not Repeat)" when that is how it was
done. Completion is not called mastery. Parent text: what Repeat is, the
limits of this first look, the prerequisites, what is new, a question to
ask, a hint, signs of understanding and an offline game.

## 9. Not in this checkpoint

Narration recordings (awaiting the voice and the names' pronunciation),
Mr. Bwoo's Point clip (Idle stands in), sound effects, and the open media
items recorded for KM1. No new character or concept video was needed.
