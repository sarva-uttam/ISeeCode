# KM2 "Spot it. Fix it.": English narration script (draft for owner review)

Status: **wording for owner review; not recorded.** Revision 1, 30 October
2026: used by the development preview
(`kid-mode/locales/en/km2.json` holds the same words, checked word for word
by `Tests/unit/kid.test.mjs`). The activity is specified in
[../../lessons/KM2-SPOT-IT.md](../../lessons/KM2-SPOT-IT.md).

**For the voice review:** every new clip in one numbered list, names filled
in: [KM2-RECORDING-LIST.md](KM2-RECORDING-LIST.md).

## 1. Conventions

KM1's conventions apply ([KM1-SCRIPT.md](KM1-SCRIPT.md), section 1):

- stable IDs;
- one clip per line, `assets/kid/audio/en/<id>.ogg`;
- the caption is exactly the spoken text;
- card names spoken as ordinary words;
- "tap" for every control;
- `{walker}` (Mr. Bwoo) and `{friend}` (Ms. Bloo) are set once, in
  `km1.json`, and their pronunciation awaits the owner.

KM2's IDs begin `km2.`. Lines KM1 already has are reused, not re-recorded
(section 4).

**Hear it again** replays the latest line from its start and interrupts
whatever is playing; a new line stops the one before it. Lines marked
"cut short" stop when the child acts, so a stale line never plays after
the child has moved on.

## 2. Narration clips (38)

Prefixes:

- **C**: stage narration;
- **F**: feedback;
- **G**: guided prompts (the two guided repairs only);
- **H**: hints and Show me;
- **W**: why a plan missed.

✱ marks a clip that says a name.

### Stage narration

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| C01 | `km2.intro.1` | Sometimes a plan runs, but we get a different result. | The parent taps **Start with my child**. | Mr. Bwoo on the start square | In order |
| C02 | `km2.intro.bug` | A mistake in our instructions is called a bug. | C01 ends. | Scene | In order |
| C03 | `km2.intro.debug` | Debugging means finding the bug and fixing it. | C02 ends. | Scene | In order |
| C04 | `km2.intro.simple` | Let's look for one kind of bug. | C03 ends. | Scene | In order |
| C05 ✱ | `km2.goal` | {walker} wants to walk home and wave to {friend}. | The demonstration starts; Ms. Bloo appears and home lights. | Home lit; Ms. Bloo resting | In order |
| C06 | `km2.demo.plan` | Here is a plan. | C05 ends; the plan Step, Wave, Step appears. | The supplied plan | In order |
| C07 ✱ | `km2.demo.predict` | Step, Wave, Step. What will {walker} do? | C06 ends; a pause of 1.5 s follows to think. | The supplied plan | In order |
| C08 | `km2.demo.run` | Let's play it and watch each card. | After the pause; the guide then taps Play. | Play (guide taps); each card lights as it runs | In order |
| C09 ✱ | `km2.demo.result` | Every card ran. But {walker} waved before getting home. | The guide's play ends (Mr. Bwoo Think, on home, Ms. Bloo resting). | Mr. Bwoo on home, Think | In order |
| C10 | `km2.demo.bug` | That's a bug! This Wave is in the wrong place. | C09 ends. | The plan | In order |
| C11 | `km2.choose.intro` | Tap a card in the plan to choose it. | C10 ends; the guide then taps the Wave card. | Card 2 (guide taps); "Chosen" label | In order |
| C12 | `km2.choose.remove` | Remove takes the chosen card away. | The card is chosen; Remove is spotlit, then the guide taps it. | Remove (spotlit, guide taps) | In order |
| C13 | `km2.demo.wavelast` | Now Wave goes on the end. | The Wave is removed; the Wave card is spotlit, then the guide taps it. | Wave card (spotlit, guide taps) | In order |
| C14 | `km2.demo.test` | Let's test it. | The plan is Step, Step, Wave; the guide then taps Play. | Play (guide taps) | In order |
| C15 | `km2.demo.fixed` | Two Steps reach home. Then Wave. That matches the goal! | The fixed plan's play ends (Ms. Bloo waved back). | Mr. Bwoo at home | In order |
| C16 | `km2.demo.debugged` | We found the bug and fixed it. That's debugging. | C15 ends; the plan then clears. | Scene | In order |
| C17 | `km2.fix1.goal` | Here is a new plan. Tap Play to watch it first. | Guided repair 1 starts with Step, Wave (only Play active). | The supplied plan; Play spotlit | In order |
| C18 | `km2.fix2.goal` | Here is another plan with a bug. Tap Play to watch it first. | Guided repair 2 starts with Step, Step, Step, Wave (only Play active). | The supplied plan; Play spotlit | In order |
| C19 | `km2.indep.goal` | Your turn: watch this plan, then find the bug and fix it. | The independent task starts with Step, Step, Wave, Step, after "Now home is here." | The supplied plan; home on square 4 | In order |
| C20 | `km2.finish.1` | You found the bugs and fixed them! | The independent task is done (after "You did it!" and F01). | Mr. Bwoo at home | In order |

### Feedback

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| F01 ✱ | `km2.fb.matches` | {walker} waved at home. That matches the goal! | After "You did it!" and the celebration, when the child's own plan reaches the goal. | Mr. Bwoo at home, Ms. Bloo | In order |
| F02 | `km2.fb.find` | Let's find the card to fix. | After the reason, when the child's own play misses in the independent task. | Mr. Bwoo where the plan ended | Cut short if the child acts |

### Why a plan missed

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| W01 ✱ | `km2.why.short1` | {walker} needs one more Step. | A play ends one square short (and after Watch again's slow replay of it). | Mr. Bwoo one square before home | Cut short if the child acts (after a play); in order (after a replay) |
| W02 | `km2.why.alsowave` | And the Wave came too early. | After W01 or "stopped before home", when a Wave also came before home. | The plan | As W01 |

### Guided prompts

Said in the two guided repairs, after the child's play and after each
change, for the plan as it is now (not the supplied plan).

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| G01 | `km2.find.wave` | Find the Wave that came too early. Tap it. | A Wave before home is the card to change, and no card is chosen. | The plan | Cut short if the child acts |
| G02 | `km2.find.step` | Find the extra Step. Tap it. | A Step past home is the card to change, and no card is chosen. | The plan | Cut short if the child acts |
| G03 | `km2.find.last` | The plan is full. Choose a card to take away. | The plan is full and a card must go before one can be added. | The plan | Cut short if the child acts |
| G04 | `km2.choose.other` | That card is fine. Look for another one. | The chosen card isn't one whose removal helps. | The chosen card | Cut short if the child acts |
| G05 | `km2.tap.remove` | Now tap Remove. | The chosen card is one to take away. | The chosen card; Remove | Cut short if the child acts |
| G06 | `km2.add.step` | Tap Step to add one more Step. | Nothing to take away, and Mr. Bwoo would stop short. | Step card | Cut short if the child acts |
| G07 | `km2.add.wave` | Tap Wave. Wave goes on the end. | Mr. Bwoo would reach home but not wave there. | Wave card | Cut short if the child acts |
| G08 | `km2.test` | Now tap Play to test it. | The plan as it is now reaches the goal. | Play | Cut short if the child acts |

### Hints and Show me

| No. | ID | Exact wording | Trigger | On screen | How it plays |
|---|---|---|---|---|---|
| H01 | `km2.hint.watch` | Let's watch what happened. | Help, rung 2 (after rung 1, "Here is home. Here is Mr. Bwoo."); a slow replay of the plan as it is now follows, counting Steps, then its reason. | The plan replaying slowly | In order |
| H02 | `km2.hint.works` | This plan works. Tap Play. | Help, rung 2 or 3, when the plan as it is now already reaches the goal. | Play (spotlit) | In order |
| H03 | `km2.show.remove` | This card goes. | Show me (rung 4): the guide has chosen a card it will remove. | The chosen card | In order |
| H04 | `km2.show.add` | This card goes on the end. | Show me: the guide has added a card. | The new card | In order |
| H05 | `km2.show.fixed` | Now it matches the goal. | Show me: the guide's play of the fixed plan ends. | Mr. Bwoo at home | In order |
| H06 | `km2.show.yourturn` | Here is the plan with the bug again. Now you fix it. | Show me ends; the supplied plan is put back. | The supplied plan | In order |

Help's rung 3 uses G01, G02, G03, G06, G07 or H02 for the plan as it is now,
with a "Look" marker on the card (or the control spotlit).

## 3. Not narrated

Screen-reader strings: `km2.sr.card` ("Card {n}: {card}", each plan card's
accessible name), `km2.sr.chosen`, `km2.sr.unchosen` and the visible label
`km2.sr.chosen.label` ("Chosen"). Titles (`kid.title.*`), the chooser
(`parent.kid.*`) and the parent text (`parent.km2.*`) are text only.

## 4. KM1 clips reused (already in KM1's list)

| ID | Wording | Where in KM2 |
|---|---|---|
| `km1.home.moved` | Now home is here. | Before the independent task |
| `km1.finish.again` | Play again? | Finish |
| `km1.fb.success` | You did it! | A child's plan reaches the goal |
| `km1.fb.help` | Let's look together. | The first Help |
| `km1.fb.replay` | Let's watch it again. | Watch again |
| `km1.fb.full` | The plan is full. Tap Remove to make room. | Adding to a full plan |
| `km1.fb.empty` | Add a card first. | Play with an empty plan |
| `km1.fb.stopped` | Stopped. | The child's Stop |
| `km1.why.short` | {walker} stopped before home. | More than one square short |
| `km1.why.past` | {walker} walked past home. | Past home |
| `km1.why.wave` | {walker} waved before getting home. | Home reached, Wave too early |
| `km1.why.nowave` | {walker} got home, but didn't wave. | Home reached, no Wave |
| `km1.hint.goal` | Here is home. Here is {walker}. | Help, rung 1 |
| `km1.hint.show` | Let me show you. | Show me |
| `km1.num.1`–`km1.num.4` | One … Four | Counting in Help's replay and Watch again |
