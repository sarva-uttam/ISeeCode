# KM1 "Step by step": English narration script (final draft for owner review)

Status: **wording for owner review; not recorded.** Revision 4,
30 October 2026 (the owner-confirmed names; section 7): used by the development preview
(`kid-mode/locales/en/km1.json` holds the same words, checked word for
word by `Tests/unit/kid.test.mjs`). The owner's implementation instruction
restored **Stop** and **Try again**, which revision 2 had removed, so four
lines teach them (C36–C38, F08; section 7). Reconciled with the four-card
plan and the outcome kinds in
[../../lessons/KM1-FIRST-ACTIVITY.md](../../lessons/KM1-FIRST-ACTIVITY.md)
(sections 3–6). Recording requirements are in
[../../lessons/KM1-ASSET-BRIEF.md](../../lessons/KM1-ASSET-BRIEF.md),
section 7.

**For the voice review:** all 60 clips in one numbered list (number,
ID, exact wording, trigger, file name), generated from this file:
[KM1-RECORDING-LIST.md](KM1-RECORDING-LIST.md).

## 1. How this file is organised (for later translations)

- **Stable IDs.** Each line has a stable ID. The activity definition
  refers only to IDs and clip numbers; it never contains words.
- **Translations.** A translation copies sections 3–5 with the wording
  translated and its own recordings. It is reviewed by a fluent speaker
  and an early-childhood educator ([locales README](../README.md)).
  Triggers and clip numbers never change with the locale, and neither
  does card behaviour.
- **Names.** `{walker}` is the main character's name and `{friend}` the
  friend's, both confirmed by the owner (30 October 2026): **Mr. Bwoo**
  and **Ms. Bloo** (`names` in `km1.json`, the one place they are set).
  How they are spoken is **awaiting the owner's confirmation**: no
  pronunciation is assumed and nothing is recorded until it is. A locale
  may adapt the names. The characters are never referred to with a
  pronoun, only by name, so no locale has to choose one.
- **Card names.** "Step" and "Wave" are the cards' names. They are
  capitalised in captions and spoken like ordinary words. A locale
  translates them, and the same word must then appear on the card label
  (`km1.ctl.*`).
- **Audio.** Every child-facing line has one clip:
  `assets/kid/audio/en/<id>.ogg`. Parent text (section 6) isn't narrated
  in KM1.
- **"Tap"** is spoken for every control, including for keyboard users.
  The parent notes explain that Enter or Space does the same.

## 2. Captions and spoken words

The caption is exactly the spoken text. `{walker}` and `{friend}` are
replaced by the names in both ("This is Mr. Bwoo.").

**Length:** most lines are under 6 words. The longest is F05 (9 words),
heard only when the plan is full; then C16 and C24 (7 words).

## 3. Narration clips (60)

Prefixes:

- **C**: stage narration;
- **F**: feedback;
- **H**: hint ladder;
- **N**: numbers;
- **W**: Watch again reasons.

Names: ✱ marks the 10 clips that say a name (`{walker}` or `{friend}`),
which are recorded once the owner confirms how the names are spoken.

### Stage narration

| No. | ID | Exact wording | Trigger | Stage |
|---|---|---|---|---|
| C01 ✱ | `km1.meet.1` | This is {walker}. | Stage 1 begins, straight after the parent taps **Start with my child**. The walker is Idle on the start square. | 1 |
| C02 ✱ | `km1.meet.2` | {walker} wants to go home. | C01 ends. The walker plays Point; home is lit. | 1 |
| C03 | `km1.meet.3` | Let's help! | C02 ends. | 1 |
| C04 | `km1.hear.1` | Tap the speaker to hear me again. | C03 ends; the spotlight moves to the speaker. Plays again when the child taps the speaker. Stage 3 starts when that repeat ends. | 2 |
| C05 | `km1.step.intro` | This is Step. | Stage 3 begins; the spotlight moves to the Step card. | 3 |
| C06 | `km1.step.means` | Step means: move one square. | C05 ends. | 3 |
| C07 | `km1.step.demo.tap` | I tap Step. It goes in the plan. | C06 ends. The pointer taps Step on "tap", and the card enters slot 1 on "plan". | 3 |
| C08 | `km1.play.intro` | Play does the plan. | C07 ends; the spotlight moves to Play, then the pointer taps Play. | 3 |
| C09 | `km1.step.demo.watch` | Watch: one Step, one square. | The demonstration play starts (the walker steps 1 square). Then the walker returns and the plan clears. | 3 |
| C10 | `km1.a1.tapstep` | Tap Step. | Stage 4 begins (only Step is active). Also an 8 s hint: in stage 8 when the plan is empty, and in stage 10 after C29 or C30. | 4, 8, 10 |
| C11 | `km1.a1.again` | Tap Step again. | Stage 4: the first card enters the plan. | 4 |
| C12 | `km1.a1.play` | Now tap Play. | When it's time for the child to play (only Play active): stage 4 after the second card; stage 5 after the child's Remove; stage 10 after the third card. | 4, 5, 10 |
| C13 | `km1.remove.watch` | Watch this plan. | Stage 5 begins. The pointer then taps Step 4 times and plays; the walker ends 2 squares past home. | 5 |
| C14 | `km1.remove.intro` | Oops, too many Steps. | The guide's play ends; the walker plays Think. | 5 |
| C15 | `km1.remove.means` | Remove takes the last card away. | C14 ends; the spotlight moves to Remove. The pointer taps Remove on "last card", and 3 cards are left. | 5 |
| C16 | `km1.remove.try` | Still too many. Now you tap Remove. | C15 ends (only Remove active). | 5 |
| C17 | `km1.watch.intro` | Tap Watch again to see it slowly. | After F01 in stage 5; the spotlight moves to Watch again (only it active). | 6 |
| C18 | `km1.home.moved` | Now home is here. | Home moves (stage 7: to square 3; stage 9: back to 2; stage 11: to 3), as the home fades into its new square. | 7, 9, 11 |
| C19 | `km1.help.intro` | If you get stuck, tap Help. | C18 ends in stage 7; the spotlight moves to Help (only it active). | 7 |
| C20 | `km1.help.more` | Tap Help again for more help. | H01 ends in stage 7 only. Stage 8 starts when C20 ends. | 7 |
| C21 | `km1.a2.ask` | How many Steps to get home? | Stage 8 begins (free building). | 8 |
| C22 ✱ | `km1.wave.friend` | {friend} is waiting at home. | C18 ends in stage 9; the friend appears at home (resting). | 9 |
| C23 | `km1.wave.intro` | This is Wave. | C22 ends; the spotlight moves to the Wave card. | 9 |
| C24 | `km1.wave.means` | Wave means: say hello with your hand. | C23 ends. The pointer then builds Step, Step, Wave and plays. | 9 |
| C25 | `km1.wave.demo.right` | Step, Step, then Wave. Hello! | The friend starts Friend greeting (the walker waved at home). Then the pointer taps Remove 3 times and builds Wave, Step, Step. | 9 |
| C26 | `km1.wave.demo.wrong` | Wave first? Too far away to see. | In the second demonstration play, the walker waves on the start square; the friend stays resting. The play then continues home. | 9 |
| C27 | `km1.order` | The computer does the cards in order. | The second demonstration play ends (the walker Think at home). | 9 |
| C28 | `km1.b.goal` | Walk home, then wave. | Stage 10 begins. | 10 |
| C29 | `km1.b.first` | What comes first? | C28 ends. | 10 |
| C30 | `km1.b.next` | What comes next? | Stage 10: the first card enters the plan. | 10 |
| C31 | `km1.b.last` | What comes last? | Stage 10: the second card enters the plan. | 10 |
| C32 | `km1.b.tapwave` | Tap Wave. | Stage 10: 8 s after C31 with no new card. | 10 |
| C33 | `km1.indep.goal` | Your turn: go home and wave. | C18 ends in stage 11. No prompts after this. | 11 |
| C34 ✱ | `km1.finish.1` | You helped {walker} get home! | F01 ends in stage 11 (with the celebration). | 12 |
| C35 | `km1.finish.again` | Play again? | C34 ends; **Play again** and **Grown-ups** are shown. | 12 |
| C36 ✱ | `km1.tryagain.means` | Try again takes {walker} back to the start. | Stage 5, after C14; the spotlight moves to Try again, then the pointer taps it and the walker returns (the plan is kept). | 5 |
| C37 | `km1.stop.intro` | Look: Play turns into Stop. | Stage 6, after the child's Watch again; the spotlight moves to Play. The pointer then taps Play, and taps Stop during the second Step. | 6 |
| C38 | `km1.stop.means` | Stop ends the walk early. | The guide's Stop has sent the walker back to the start. | 6 |

In stages 8 and 10, the prompts and 8 s hints stop once the child has
played; after a miss, only the recovery lines (F, H, W) are used.

### Feedback (the four outcome kinds, plan section 5)

| No. | ID | Exact wording | Trigger | Outcome kind |
|---|---|---|---|---|
| F01 | `km1.fb.success` | You did it! | A child's own play reaches the goal (stages 4, 5, 8, 10, 11), with Celebrate and X06. Never after a demonstration or Show me. | 1 Goal reached |
| F02 | `km1.fb.retry` | Oops! Let's try again. | A child's own play misses (stages 8, 10, 11), with Think. Watch again and Help stay available. | 2 Valid plan, missed goal |
| F03 | `km1.fb.help` | Let's look together. | The first Help tap since the last Play or stage start, just before H01 | (help) |
| F04 | `km1.fb.replay` | Let's watch it again. | Watch again tapped, before the slow replay | (help) |
| F05 | `km1.fb.full` | The plan is full. Tap Remove to make room. | A card tapped while the plan has 4 cards (stages 8, 10, 11), with X08 | 3 Editor limit |
| F06 | `km1.fb.empty` | Add a card first. | Play tapped with an empty plan (stages 8, 10, 11) | 3 Editor limit |
| F07 | `km1.fb.system` | Something went wrong. Let's restart. | A system failure (plan section 5), with the scene dimmed and **Restart** shown. Not used for audio failures (those are skipped quietly). | 4 System failure |
| F08 | `km1.fb.stopped` | Stopped. | The child taps Stop during their own play (stages 8, 10, 11): the walker goes back to the start and the plan is kept. | Not a play: no outcome |

### Hint ladder (each Help tap moves one rung, plan section 6)

| No. | ID | Exact wording | Trigger |
|---|---|---|---|
| H01 ✱ | `km1.hint.goal` | Here is home. Here is {walker}. | Rung 1, after F03. Home lights on "home"; the walker plays Point on its name. |
| H02 | `km1.hint.count` | Let's count the squares. | Rung 2. Then N01 … up to home's square (2 or 3), each lighting the next square. |
| H03 | `km1.hint.wavelast` | Wave comes last. | Rung 2 in Part B (stages 10, 11), after the counting |
| H04 | `km1.hint.steps` | Now let's count your Steps. | Rung 3, when the plan has at least one Step. Then N01 … for each Step card (up to N04), each lighting the card. |
| H05 | `km1.hint.show` | Let me show you. | Rung 4 (Show me), before the guide fixes and plays the plan |
| H06 | `km1.hint.yourturn` | Now it's your turn. | After Show me's play, the guide's Remove taps and the walker's return |

### Numbers

Used by H02, H04 and Watch again, which counts each Step card as it
plays.

| No. | ID | Exact wording |
|---|---|---|
| N01 | `km1.num.1` | One |
| N02 | `km1.num.2` | Two |
| N03 | `km1.num.3` | Three |
| N04 | `km1.num.4` | Four |

Spoken as counting: level, not as questions, each about 0.5 s.

### Watch again: reasons

Spoken once the slow replay of a **missed** play ends. A replay of a
successful play ends without a reason.

| No. | ID | Exact wording | Which miss |
|---|---|---|---|
| W01 ✱ | `km1.why.short` | {walker} stopped before home. | Short |
| W02 ✱ | `km1.why.past` | {walker} walked past home. | Past (takes priority over the wave reasons) |
| W03 ✱ | `km1.why.wave` | {walker} waved before getting home. | Waved early (Part B) |
| W04 ✱ | `km1.why.nowave` | {walker} got home, but didn't wave. | No wave (Part B) |

**Clips that say a name (✱):** `{walker}` in C01, C02, C34, C36, H01 and
W01–W04 (9); `{friend}` in C22 (1). 10 in all.

**Not narrated:** stage 0 (parent text), the Grown-ups panel and the
screen-reader strings in section 4.

## 4. Controls and screen-reader text (not recorded)

| ID | Text | Use |
|---|---|---|
| `km1.ctl.step` | Step | Card label and accessible name |
| `km1.ctl.wave` | Wave | Card label and accessible name |
| `km1.ctl.play` | Play | Button |
| `km1.ctl.stop` | Stop | The Play button while a plan plays |
| `km1.ctl.tryagain` | Try again | Button, shown after a missed goal (and in its stage 5 demonstration) |
| `km1.ctl.remove` | Remove | Button |
| `km1.ctl.watch` | Watch again | Button |
| `km1.ctl.help` | Help | Button |
| `km1.ctl.playagain` | Play again | Button (stage 12) |
| `km1.ctl.restart` | Restart | Button (system failure only) |
| `km1.ctl.hear` | Hear it again | Speaker button |
| `km1.ctl.grownups` | Grown-ups | Button |
| `km1.sr.plan` | Plan: {count} of 4 cards. {list} | Live region and plan label, e.g. "Plan: 3 of 4 cards. Step, Step, Wave." |
| `km1.sr.plan.empty` | Plan: empty. | Live region and plan label when the plan is empty |
| `km1.sr.slot.empty` | Empty | An empty slot in the plan list |
| `km1.sr.position` | {walker} is on square {n}. Home is square {home}. | Live region after each card (squares counted from 1 for listeners) |
| `km1.sr.demo` | Watch: the guide taps {control}. | Live region when the pointer taps |
| `km1.sr.wave.back` | {friend} waves back. | Live region (X05) |

## 5. Sound effects

Not words, so not translated. Listed for completeness: see the
[asset brief](../../lessons/KM1-ASSET-BRIEF.md), section 7 (X01–X09). No
sound marks a miss or a system failure.

## 6. Parent text (stage 0 and the Grown-ups panel; text only)

| ID | Text |
|---|---|
| `parent.km1.title` | Before you start: Step by step |
| `parent.km1.what` | Your child will learn that a computer follows instructions one at a time, in order, exactly as they are. |
| `parent.km1.how` | Sit beside your child and let them do the tapping. Ask "What do you think will happen?" before they press Play. If they get stuck, suggest the Help button before showing them. |
| `parent.km1.keys` | Using a keyboard? Tab moves between buttons; Enter or Space taps. |
| `parent.km1.time` | It takes about 10 to 15 minutes. You can stop at any time. |
| `parent.km1.sound` | There is spoken narration with captions. You can turn sound off in the Grown-ups panel. |
| `parent.km1.privacy` | Nothing is stored or sent. There are no accounts, purchases or adverts. |
| `parent.km1.start` | Start with my child |
| `parent.km1.concept` | Today: instructions happen one at a time, in order. |
| `parent.km1.question` | Ask: "Which card makes {walker} wave? When should it come?" |
| `parent.km1.hint` | Hint: count the squares together, then count the Step cards. |
| `parent.km1.signs` | Signs of understanding: your child says where {walker} will stop before pressing Play, or fixes a plan without help. |
| `parent.km1.misses` | "Oops! Let's try again." means the plan worked but didn't reach the goal yet. That's a normal part of learning, not a mistake by the app. |
| `parent.km1.caution` | Finishing the activity isn't proof of understanding, and taking longer isn't a problem. |
| `parent.km1.offline` | Try this later: play "Be the robot". Your child gives you Step and Wave instructions along a row of cushions. |
| `parent.km1.sound.toggle` | Sound |
| `parent.km1.sound.note` | Some sounds couldn't play. The captions show every line. |
| `parent.km1.failure` | Something in the activity didn't load or work properly. This wasn't caused by your child. Restart goes back to the start of this part. |
| `parent.km1.summary.title` | How it went |
| `parent.km1.summary.own` | On their own |
| `parent.km1.summary.hints` | With hints |
| `parent.km1.summary.shown` | After being shown |
| `parent.km1.summary.notyet` | Not reached yet |
| `parent.km1.summary.a2` | Guided practice: Steps |
| `parent.km1.summary.b` | Guided practice: Steps and Wave |
| `parent.km1.summary.indep` | On their own: home and wave |
| `parent.km1.exit` | Exit Kid Mode |
| `parent.km1.close` | Back to the activity |
| `parent.km1.dev.title` | Development preview |
| `parent.km1.dev.note` | This is a development preview of Kid Mode, for review. The characters, Mr. Bwoo and Ms. Bloo, are draft animations; anything still missing is shown as a labelled temporary development visual, and there are no voice recordings yet: please read the words on screen aloud to your child. |
| `parent.km1.dev.readaloud` | No recordings yet: read each line aloud. |

## 7. Changes from the first draft (29 October)

**Renamed:**

- `{friend}` (the main character) → `{walker}`.
- The friend at home is now unnamed: C22 is "A friend is waiting at home."
- `km1.hint.cards` → `km1.hint.steps`, so it counts Step cards
  (H04).

**New:**

- C13 `km1.remove.watch`, C18 `km1.home.moved`, C20 `km1.help.more` and
  C32 `km1.b.tapwave`;
- F05 `km1.fb.full`, F06 `km1.fb.empty`, H06 `km1.hint.yourturn`, N04
  `km1.num.4` and W04 `km1.why.nowave`;
- the parent texts `parent.km1.keys`, `parent.km1.misses`,
  `parent.km1.sound.note` and `parent.km1.failure`;
- the screen-reader strings for slots, demonstrations and the friend.

**Changed wording:**

- C14 was "Oops, one too many."; it is now "Oops, too many Steps." The
  demonstration plan is 4 Steps, 2 past home.
- C16 now starts with "Still too many.", because one card is still
  extra after the guide's Remove.
- C34 replaces the duplicate "You did it!" (`km1.finish.1`), which F01
  already says.
- `parent.km1.sound` now says sound is turned off in the Grown-ups panel.

**Removed:** `km1.ctl.mute`; sound off is a parent toggle.

**Revision 3 (30 October 2026, implementation).** The owner's instruction
to implement KM1 lists Play, Stop, Remove, Watch again, Help and Try
again, so `km1.ctl.stop` and `km1.ctl.tryagain` are back, taught by the new
C36–C38 and confirmed by F08. Also added: `km1.sr.plan.empty`,
`parent.km1.summary.notyet`, `parent.km1.close`, and the three
development-preview notes (`parent.km1.dev.*`), which go once real
assets and recordings exist. The C and F numbers are unchanged; the new
lines are numbered after the existing ones.

**Revision 4 (30 October 2026, the owner's character decision).** The
owner confirmed the characters' names: the walker is **Mr. Bwoo** and the
friend **Ms. Bloo**. `names` in `km1.json` holds both; `{friend}` is
back as the friend's name (in revision 2 it was renamed `{walker}`, and
the friend was left unnamed). Changed wording, with the same IDs:

- C22 `km1.wave.friend`: "A friend is waiting at home." → "{friend} is
  waiting at home." ("Ms. Bloo is waiting at home."). It now says a name
  (✱), so 10 clips do.
- `km1.sr.wave.back` (screen reader, not recorded): "The friend waves
  back." → "{friend} waves back."
- `parent.km1.dev.note` (development preview only): names the characters
  and says only what is still missing is a development visual.

No clip was added or removed: still 60. How the names are spoken is
awaiting the owner's confirmation.

Later the same day (with KM2), the parent summary's three task names,
written in the code until then, moved into `km1.json`
(`parent.km1.summary.a2`, `.b`, `.indep`; section 6), with the same
words. Not narrated.
