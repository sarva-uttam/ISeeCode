# KM3 "Do it again": English narration script (draft for owner review)

Status: **wording for owner review; not recorded.** Revision 1, 31 October
2026: used by the development preview
(`kid-mode/locales/en/km3.json` holds the same words, checked word for word
by `Tests/unit/kid.test.mjs`). The activity is specified in
[../../lessons/KM3-DO-IT-AGAIN.md](../../lessons/KM3-DO-IT-AGAIN.md).

**For the voice review:** every new clip in one numbered list, names filled
in: [KM3-RECORDING-LIST.md](KM3-RECORDING-LIST.md).

## 1. Conventions

KM1's conventions apply ([KM1-SCRIPT.md](KM1-SCRIPT.md), section 1):

- stable IDs;
- one clip per line, `assets/kid/audio/en/<id>.ogg`;
- the caption is exactly the spoken text;
- card names spoken as ordinary words ("Repeat Step" is the card's name);
- numbers on the count buttons spoken as words ("Tap 2" is "Tap two");
- "tap" for every control;
- `{walker}` (Mr. Bwoo) and `{friend}` (Ms. Bloo) are set once, in
  `km1.json`, and their pronunciation awaits the owner.

KM3's IDs begin `km3.`. Lines KM1 and KM2 already have are reused, not
re-recorded (section 4).

**Hear it again** replays the latest line from its start and interrupts
whatever is playing; a new line stops the one before it. Lines marked
"cut short" stop when the child acts, so a stale line never plays after
the child has moved on.

## 2. Narration clips (42)

Prefixes:

- **C**: stage narration;
- **F**: feedback;
- **G**: guided prompts (the two guided tasks) and Help's third rung;
- **H**: hints and Show me;
- **W**: why a plan missed.

✱ marks a clip that says a name.

### Stage narration

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| C01 | `km3.intro.1` | Sometimes we want to do the same thing more than once. | The parent taps **Start with my child**. | Mr. Bwoo on the start square | In order |
| C02 | `km3.intro.look` | Look at these two plans. | C01 ends; the comparison appears. | Plan 1 (Step, Step) and Plan 2 (Repeat Step × 2), each with the two Steps it makes | In order |
| C03 | `km3.intro.steps` | This plan says Step, then Step. | C02 ends; Plan 1 is outlined. Then "One", "Two" as its two Steps light in turn. | Plan 1 outlined; its Steps lighting | In order |
| C04 | `km3.intro.repeat` | This plan says Repeat Step, two times. | The count of Plan 1 ends; Plan 2 is outlined. Then "One", "Two" as its two Steps light in turn. | Plan 2 outlined; its Steps lighting | In order |
| C05 ✱ | `km3.intro.same` | These two plans ask {walker} to take two steps. | The count of Plan 2 ends; both plans are outlined. | Both plans | In order |
| C06 | `km3.intro.means` | Repeat means: do it again. | C05 ends; the comparison then goes. | Both plans | In order |
| C07 | `km3.demo.known` | First, a plan we know. | After "Mr. Bwoo wants to walk home and wave to Ms. Bloo." (KM2's line); the guide then taps Step, Step, Wave and Play, counting the Steps. | Pointer: Step, Step, Wave, Play | In order |
| C08 | `km3.demo.worked` | Step, Step, Wave. That works. | The guide's play ends (Ms. Bloo waved back); the plan then clears. | Mr. Bwoo at home | In order |
| C09 | `km3.repeat.intro` | Now let's use the Repeat Step card. | The Repeat Step card appears, spotlit; the guide then taps it. | Repeat Step card (spotlit, guide taps) | In order |
| C10 | `km3.repeat.card` | Repeat Step does Step more than once. | The card is in the plan (× 2). | The Repeat card in the plan | In order |
| C11 | `km3.count.intro` | These numbers say how many times. Tap 2 for two times. | The 2 and 3 buttons appear, spotlit; the guide then taps 2. | Count buttons (spotlit, guide taps 2) | In order |
| C12 | `km3.count.two` | Now the card says 2: Step, two times. | 2 is chosen (ticked). | The card's "× 2" and two markers; 2 ticked | In order |
| C13 | `km3.demo.wave` | Then Wave. | The Wave card is spotlit; the guide then taps it. | Wave card (spotlit, guide taps) | In order |
| C14 | `km3.demo.watch` | Watch each Step. | The plan is Repeat Step × 2, Wave; the guide then taps Play, counting "One", "Two" as each repeated Step runs. | The Repeat card lit; its markers filling one at a time | In order |
| C15 | `km3.demo.same` | Two Steps, then Wave. Both plans did the same thing! | The guide's play ends (Ms. Bloo waved back); the plan then clears. | Mr. Bwoo at home | In order |
| C16 | `km3.g1.goal` | Your turn: Repeat Step two times, then Wave. | Guided practice 1 starts (home 2 Steps away). | Empty plan | In order |
| C17 | `km3.g2.three` | Now home is three steps away. | Guided practice 2, after "Now home is here."; the guide then taps Repeat Step. | Home on square 4 | In order |
| C18 | `km3.count.change` | To change the number, tap 3. | The plan is Repeat Step × 2; the count buttons are spotlit; the guide then taps 3. | Count buttons (spotlit, guide taps 3) | In order |
| C19 | `km3.count.three` | Now the card says 3: Step, three times. | 3 is chosen; the plan then clears. | The card's "× 3" and three markers; 3 ticked | In order |
| C20 | `km3.g2.goal` | Your turn: Repeat Step three times, then Wave. | C19 ends; the child builds. | Empty plan | In order |
| C21 | `km3.indep.goal` | Your turn: use Repeat Step to get home, then Wave. | The independent task starts (home stays 3 Steps away, lit while this plays). | Home lit | In order |
| C22 | `km3.finish.1` | You used Repeat to do it again! | The independent task is done (after "You did it!" and "Mr. Bwoo waved at home. That matches the goal!"). | Mr. Bwoo at home | In order |

### Feedback

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| F01 ✱ | `km3.fb.plain` | That works! {walker} got home and waved. | After "You did it!", when the child's plan reaches the goal with separate Steps, not Repeat. | Mr. Bwoo at home | Cut short if the child acts |
| F02 | `km3.fb.offer` | Those Steps can be one Repeat Step card. Want to try? Or tap Go on. | F01 ends; Go on appears, spotlit. | Go on (spotlit); the plan | Cut short if the child acts |
| F03 | `km3.fb.toomany` | That's more Steps than the path has. | Adding a card or choosing a count would make more than 4 Steps; nothing changes. | The plan (shakes) | Cut short if the child acts |
| F04 | `km3.fb.change` | Let's change the plan and try again. | After the reason, when the child's own play misses in the independent task. | Mr. Bwoo where the plan ended | Cut short if the child acts |

### Why a plan missed

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| W01 ✱ | `km3.why.short` | {walker} needs another step. | A play ends before home (and after Watch again's slow replay of it). | Mr. Bwoo before home | Cut short if the child acts (after a play); in order (after a replay) |
| W02 | `km3.why.toomany` | That repeated too many steps. | A play with a Repeat card ends past home. | Mr. Bwoo past home | As W01 |
| W03 ✱ | `km3.why.wave` | The Wave came before {walker} reached home. | A play reaches home but its Wave came before. | Mr. Bwoo at home, Think | As W01 |

### Guided prompts

Said in the two guided tasks, after each change, for the plan as it is now
(the next of the fewest changes to a working plan with Repeat). Help's
third rung says the same line, with the card marked "Look" or the control
spotlit.

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| G01 | `km3.g.repeat` | Tap Repeat Step. | The plan needs a Repeat Step card. | Repeat Step card | Cut short if the child acts |
| G02 | `km3.g.count2` | Tap 2: Step two times. | The Repeat card should say 2 (in guided practice 1, also to choose 2 when it already says 2). | Count buttons | Cut short if the child acts |
| G03 | `km3.g.count3` | Tap 3: Step three times. | The Repeat card should say 3. | Count buttons | Cut short if the child acts |
| G04 | `km3.find.step` | Find a Step to take away. Tap it. | A Step is to go, and no card is chosen. | The plan | Cut short if the child acts |
| G05 | `km3.find.wave` | Find a Wave to take away. Tap it. | A Wave is to go, and no card is chosen. | The plan | Cut short if the child acts |
| G06 | `km3.find.repeat` | Find a Repeat Step card to take away. Tap it. | A Repeat card is to go, and no card is chosen. | The plan | Cut short if the child acts |
| G07 | `km3.find.swap` | Let's use Repeat Step for the Steps. Find a Step to take away. | The plan has separate Steps and no Repeat card, and taking a Step away makes room for Repeat (it doesn't already make the plan work). | The plan | Cut short if the child acts |

### Hints and Show me

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| H01 | `km3.hint.need2` | So Step needs to happen two times. | Help, rung 2, home 2: after "Let's count the squares." and "One", "Two" as the squares light. | Squares to home | In order |
| H02 | `km3.hint.need3` | So Step needs to happen three times. | Help, rung 2, home 3: after the count to "Three". | Squares to home | In order |
| H03 | `km3.hint.number` | The number on Repeat Step says how many times. | Help, rung 3, when the plan has a Repeat card; a G line follows. | Count buttons (spotlit) | In order |
| H04 | `km3.show.count2` | Home is two steps away, so Repeat Step two times. | Show me (rung 4), home 2: the guide has built Repeat Step × 2, Wave; Play follows. | The fixed plan | In order |
| H05 | `km3.show.count3` | Home is three steps away, so Repeat Step three times. | Show me, home 3. | The fixed plan | In order |
| H06 | `km3.show.reset` | Now the plan is empty again, so you can try. | Show me: the guide's play ends and "Now it matches the goal." has played; the plan then empties. | The plan emptying | In order |

## 3. Not narrated

Control labels (`km3.ctl.*`: "Repeat Step", "How many times?", "2 times",
"3 times", "Go on"), the comparison's labels and description
(`km3.compare.*`), and screen-reader strings (`km3.sr.*`: each Repeat
card's name, "Repeat Step, 3 times.", and "Step 1 of 3" as each repeated
Step runs). Titles (`kid.title.km3`), the chooser and Next activity
(`parent.kid.next.*`) and the parent text (`parent.km3.*`) are text only.

## 4. Clips reused (already in KM1's and KM2's lists)

| ID | Wording | Where in KM3 |
|---|---|---|
| `km2.goal` | {walker} wants to walk home and wave to {friend}. | The demonstration starts |
| `km1.num.1`–`km1.num.3` | One … Three | The comparison; each Step in the guide's plays; Help's count |
| `km1.home.moved` | Now home is here. | Guided practice 2 |
| `km1.finish.again` | Play again? | Finish |
| `km1.fb.success` | You did it! | A child's plan reaches the goal |
| `km2.fb.matches` | {walker} waved at home. That matches the goal! | After "You did it!", for a plan with Repeat |
| `km1.fb.help` | Let's look together. | The first Help |
| `km1.fb.replay` | Let's watch it again. | Watch again |
| `km1.fb.full` | The plan is full. Tap Remove to make room. | Adding to a full plan |
| `km1.fb.empty` | Add a card first. | Play with an empty plan |
| `km1.fb.stopped` | Stopped. | The child's Stop |
| `km1.why.past` | {walker} walked past home. | Past home, with no Repeat card |
| `km1.why.nowave` | {walker} got home, but didn't wave. | Home reached, no Wave |
| `km2.why.alsowave` | And the Wave came too early. | After W01, when a Wave also came before home |
| `km1.hint.goal` | Here is home. Here is {walker}. | Help, rung 1 |
| `km1.hint.count` | Let's count the squares. | Help, rung 2 |
| `km1.hint.show` | Let me show you. | Show me |
| `km1.hint.yourturn` | Now it's your turn. | Show me ends |
| `km2.hint.works` | This plan works. Tap Play. | Help, rung 3, when the plan already works |
| `km2.tap.remove` | Now tap Remove. | A guided prompt: the chosen card is one to take away |
| `km2.choose.other` | That card is fine. Look for another one. | A guided prompt: the chosen card isn't |
| `km2.add.step` | Tap Step to add one more Step. | A guided prompt or rung 3 |
| `km2.add.wave` | Tap Wave. Wave goes on the end. | A guided prompt or rung 3 |
| `km2.test` | Now tap Play to test it. | A guided prompt: the plan works |
| `km2.show.remove` | This card goes. | Show me takes a card away |
| `km2.show.fixed` | Now it matches the goal. | Show me's play ends |
