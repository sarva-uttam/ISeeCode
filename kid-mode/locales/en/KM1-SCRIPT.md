# KM1 "Step by step": English script (draft for owner review)

Status: **draft wording for review; not implemented, not recorded.** It
belongs to the plan in
[../../lessons/KM1-FIRST-ACTIVITY.md](../../lessons/KM1-FIRST-ACTIVITY.md).

How this file is organised, so later translations can follow it:

- Each line has a stable **ID**. The activity definition refers only to
  IDs; it never contains words. A translation is a copy of this table with
  the Caption column translated and its own audio clips, reviewed by a
  fluent speaker and an early-childhood educator ([locales README](../README.md)).
- `{friend}` is the character's name (owner decision D2). Names and card
  words are placeholders that each locale may adapt; card *behaviour*
  never changes with the locale.
- **Audio**: each child-facing line has one clip, named after its ID
  (`km1.meet.1` → `assets/kid/audio/en/km1.meet.1.ogg`). Parent lines are
  text only in KM1; audio for them is optional (D3).
- Child lines are short on purpose (the owner's short-feedback policy);
  longer explanations are in Watch again and the parent notes.

## Child-facing lines

| ID | Caption (and what is spoken) | Where |
|---|---|---|
| `km1.meet.1` | This is {friend}. | Stage 1 |
| `km1.meet.2` | {friend} wants to go home. | Stage 1 |
| `km1.meet.3` | Let's help! | Stage 1 |
| `km1.hear.1` | Tap the speaker to hear me again. | Stage 2 |
| `km1.step.intro` | This is Step. | Stage 3 |
| `km1.step.means` | Step means: move one square. | Stage 3 |
| `km1.step.demo.tap` | I tap Step. It goes in the plan. | Stage 3 |
| `km1.play.intro` | Play does the plan. | Stage 3 |
| `km1.step.demo.watch` | Watch: one Step, one square. | Stage 3 |
| `km1.a1.tapstep` | Tap Step. | Stage 4 |
| `km1.a1.again` | Tap Step again. | Stage 4 |
| `km1.a1.play` | Now tap Play. | Stage 4 |
| `km1.remove.intro` | Oops, one too many. | Stage 5 |
| `km1.remove.means` | Remove takes the last card away. | Stage 5 |
| `km1.remove.try` | Now you tap Remove. | Stage 5 |
| `km1.watch.intro` | Tap Watch again to see it slowly. | Stage 6 |
| `km1.a2.ask` | How many Steps to get home? | Stage 7 |
| `km1.wave.intro` | This is Wave. | Stage 8 |
| `km1.wave.means` | Wave means: say hello with your hand. | Stage 8 |
| `km1.wave.friend` | {friend}'s friend is at home. | Stage 8 |
| `km1.wave.demo.right` | Step, Step, then Wave. Hello! | Stage 8 |
| `km1.wave.demo.wrong` | Wave first? Too far away to see. | Stage 8 |
| `km1.order` | The computer does the cards in order. | Stage 8 |
| `km1.b.goal` | Walk home, then wave. | Stage 9 |
| `km1.b.first` | What comes first? | Stage 9 |
| `km1.b.next` | What comes next? | Stage 9 |
| `km1.b.last` | What comes last? | Stage 9 |
| `km1.help.intro` | If you get stuck, tap Help. | Stage 10 |
| `km1.indep.goal` | Your turn: go home and wave. | Stage 11 |
| `km1.finish.1` | You did it! | Stage 12 |
| `km1.finish.again` | Play again? | Stage 12 |

## Feedback (generic, the owner's wording)

| ID | Caption | Used when |
|---|---|---|
| `km1.fb.success` | You did it! | Goal reached |
| `km1.fb.retry` | Oops! Let's try again. | Goal not reached; always followed by Watch again, Help and Try again |
| `km1.fb.help` | Let's look together. | Help opened |
| `km1.fb.replay` | Let's watch it again. | Watch again started |
| `km1.fb.system` | Something went wrong. Let's restart. | Asset or audio failure; never the child's mistake |

## Hint ladder and Watch again

| ID | Caption | Notes |
|---|---|---|
| `km1.hint.goal` | Here is home. Here is {friend}. | Rung 1 |
| `km1.hint.count` | Let's count the squares. | Rung 2, then numbers |
| `km1.hint.wavelast` | Wave comes last. | Rung 2, Part B only |
| `km1.hint.cards` | Now let's count your cards. | Rung 3 |
| `km1.hint.show` | Let me show you. Then it's your turn. | Rung 4 (Show me) |
| `km1.num.1` … `km1.num.3` | one / two / three | Counting clips |
| `km1.why.short` | {friend} stopped before home. | Watch again, plan too short |
| `km1.why.past` | {friend} walked past home. | Watch again, plan too long |
| `km1.why.wave` | {friend} waved before getting home. | Watch again, wave too early |

## Controls (accessible names and visible labels)

| ID | Label |
|---|---|
| `km1.ctl.step` | Step |
| `km1.ctl.wave` | Wave |
| `km1.ctl.play` | Play |
| `km1.ctl.stop` | Stop |
| `km1.ctl.remove` | Remove |
| `km1.ctl.watch` | Watch again |
| `km1.ctl.help` | Help |
| `km1.ctl.tryagain` | Try again |
| `km1.ctl.playagain` | Play again |
| `km1.ctl.hear` | Hear it again |
| `km1.ctl.mute` | Sound off / Sound on |
| `km1.ctl.grownups` | Grown-ups |
| `km1.sr.plan` | Plan: {count} cards. {list} |
| `km1.sr.position` | {friend} is on square {n}. Home is square {home}. |

## Parent introduction and notes (text)

| ID | Text |
|---|---|
| `parent.km1.title` | Before you start: Step by step |
| `parent.km1.what` | Your child will learn that a computer follows instructions one at a time, in order, exactly as they are. |
| `parent.km1.how` | Sit beside your child and let them do the tapping. Ask "What do you think will happen?" before they press Play. If they get stuck, suggest the Help button before showing them. |
| `parent.km1.time` | It takes about 10 to 15 minutes. You can stop at any time. |
| `parent.km1.sound` | There is spoken narration with captions. You can turn sound off with the speaker button. |
| `parent.km1.privacy` | Nothing is stored or sent. There are no accounts, purchases or adverts. |
| `parent.km1.start` | Start with my child |
| `parent.km1.concept` | Today: instructions happen one at a time, in order. |
| `parent.km1.question` | Ask: "Which card makes {friend} wave? When should it come?" |
| `parent.km1.hint` | Hint: count the squares together, then count the cards. |
| `parent.km1.signs` | Signs of understanding: your child predicts where {friend} will stop before pressing Play, or fixes a plan without help. |
| `parent.km1.caution` | Finishing the activity isn't proof of understanding, and taking longer isn't a problem. |
| `parent.km1.offline` | Try this later: play "Be the robot". Your child gives you Step and Wave instructions along a row of cushions. |
| `parent.km1.summary.own` | On their own |
| `parent.km1.summary.hints` | With hints |
| `parent.km1.summary.shown` | After being shown |
| `parent.km1.exit` | Exit Kid Mode |
