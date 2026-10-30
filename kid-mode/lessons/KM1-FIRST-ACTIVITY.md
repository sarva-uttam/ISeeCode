# KM1 — First Kid Mode activity: "Step by step"

Status: **built as a development preview (30 October 2026), for owner
review; not accepted, not public.** What was built, how it differs from
this plan and how it was tested: [KM1-DEV-PREVIEW.md](KM1-DEV-PREVIEW.md).
First prepared on 29 October 2026, after the owner approved R1–R7.

**Revision 3 (30 October 2026, implementation).** The owner's
instruction to build KM1 lists **Stop and Try again** among the
controls, so both are back:

- **Try again** is taught in stage 5: the guide taps it after its own
  plan walks past home (C36).
- **Stop** is demonstrated in stage 6: the guide stops a play during its
  second Step (C37–C38).
- **F08** "Stopped." confirms a child's Stop, which is not a play and has
  no outcome.

The stage table and section 6 below are updated; the bump stays removed.

**Revision 2 (30 October 2026).**

- **Approved by the owner, as recommended:** decisions D1 and D4–D8.
- **Still pending:** D2 (character) and D3 (voice), awaiting character and
  voice review (section 11).
- **The four-card limit is reconciled** with every demonstration, practice
  task and recovery path (section 4). This changed the row to 5 squares,
  removed the bump and the Try again and Stop buttons, and moved Help
  before the first practice where a plan can miss.
- **Outcomes are separated.** A valid plan that misses the goal is no
  longer confused with a system failure (section 5).

Companion documents:

- [KM1-ASSET-BRIEF.md](KM1-ASSET-BRIEF.md): the artwork and audio brief.
- [../locales/en/KM1-SCRIPT.md](../locales/en/KM1-SCRIPT.md): the final
  English narration script, with every clip numbered.

No purchases, accounts, paid gates, telemetry or remote services are part
of KM1. Not merged or deployed.

Sources:

- [Kid Mode specification](../README.md),
  [research and validation](../RESEARCH-AND-VALIDATION.md), and the folder
  READMEs;
- [the account boundaries](../../docs/product/CLAUDE-FUTURE-USER-ACCOUNTS-AND-PROFILES.md#13-kid-and-pro-boundaries)
  and [the localisation guidance](../../docs/product/CLAUDE-FUTURE-SETTINGS-AND-LOCALISATION.md#human-language-catalogues);
- the current application (section 8).

## 1. Recommended first concept: instructions happen one at a time, in order

**Concept.** A program is a list of instructions. The computer does them
one at a time, in the order they are in, exactly as they are, and nothing
else. One instruction card makes one action happen.

**Why this concept first.**

- **Everything later depends on it.** Debugging, repetition, choices and
  remembering values (the planned progression in
  [lessons/README.md](README.md)) all assume the child knows that
  instructions run one after another, in order. Debugging especially: the
  specification requires explaining what a bug is before any debugging
  task, and a bug only makes sense once "the computer does exactly what
  the list says" is understood.
- **It suits what most 5–6-year-olds can already do.** Putting a few
  events in order (first, next, last), counting a handful of squares and
  tapping a big picture button are typical at this age. KM1 asks for
  nothing more:
  - plans of at most 4 cards;
  - counting to at most 3 to solve a task (a hint may count the child's
    own Step cards up to 4);
  - no reading (pictures, narration and captions);
  - no left/right or turning (both often unreliable at this age);
  - no dragging (taps or keys only);
  - no time limits.
- **The result is visible right away.** Each card lights up while its
  action happens, so the link between instruction and action is shown,
  not just described (the "visually connect instruction to action"
  recommendation in the research notes).
- **A plan that misses is a result, not an error.** Every plan the child
  can build runs to the end. The walker stops short, walks past home or
  waves in the wrong place. Nothing "can't run", so KM1 never needs the
  error-versus-wrong-result distinction, which the specification places
  in a later debugging activity (section 5).
- **It is where well-known early-childhood curricula start.** ScratchJr's
  CAL curriculum and Code.org's pre-reader material both begin with
  sequencing ([RESEARCH-AND-VALIDATION.md](../RESEARCH-AND-VALIDATION.md)).
  This is a design hypothesis, not evidence that KM1 will work; that
  needs the family evaluation in section 10.

**Why not the README's "Help the robot get home" pilot as written.** It
also includes fixing an extra instruction (debugging) and creating a
different route. KM1 keeps its goal (getting home) and its sequence, but
leaves debugging for KM2, where it can be taught first as the
specification requires. KM1's Remove control edits the plan before the
next Play; it is not presented as finding a bug.

**Two instructions, not one.** With only Step, order can't matter (every
card is the same), so the activity would teach counting rather than
sequence. A second, non-moving instruction, **Wave** (the walker waves
where it stands), makes order visible without any failure state:
Step, Step, Wave waves at home; Wave, Step, Step waves at the start.

**Full activity approved (D1).** The smaller alternative (Part A only,
stopping after stage 8) is not being built.

## 2. The activity's world (language-neutral)

- **The row:**
  - one row of **5 squares**, numbered 0–4 internally and never shown as
    numbers;
  - the **walker** (the main character, `{walker}` in the script) starts
    on square 0;
  - **home** is on square 2 or 3, depending on the stage, and the squares
    after it stay visible, so walking past home can be seen.
- **The friend** waits at home in Part B (stages 9–12).
- **Cards (instructions):**
  - **Step**: move one square to the right.
  - **Wave**: wave on the current square. The friend waves back only
    when the walker is home.
- **The plan:**
  - a strip of **4 slots**, always drawn, so how much room is left can be
    seen;
  - tapping a card adds it to the first empty slot;
  - **Remove** takes the last card off;
  - when the plan is full, tapping a card adds nothing (section 5,
    editor limits).
- **Play:**
  - always starts the walker from square 0 and carries out the plan from
    the first card to the last, one card at a time;
  - the current card is highlighted, with a marker under it.
- **No walking off the row.** With at most 4 cards from square 0, the
  walker can reach square 4 at most, the last square. No bump or edge
  state is needed.
- **After a play:**
  - the walker stays where the plan left it, so the result can be seen;
  - changing the plan or tapping Play returns the walker to square 0.
- **Success:**
  - **Part A:** after the last card, the walker is on home.
  - **Part B:** the walker is on home after the last card, and it waved
    at least once while on home. An extra wave elsewhere doesn't spoil a
    success: the goal was met.

There is no source code in KM1 (D6, approved). The cards are a picture
language with exactly the rules above. They are not presented as C++,
Python, JavaScript or C#, and the selected programming language plays no
part.

The interpreter is a pure function (plan + home + part → steps and
outcome). Part A has 5 plans (0–4 Steps) and Part B 31 (0–4 cards from
Step and Wave), so every outcome can be unit-tested exhaustively at both
home positions.

## 3. Sequence

Every stage lists what it teaches and what it requires. Nothing is
required before it has been taught and demonstrated (the specification's
teaching contract). This includes the controls a recovery uses: no stage
in which a plan can miss comes before Help, Watch again and Remove have
been taught.

Child-facing feedback is short and generic (the owner's correction).
Longer explanation is available on request (Watch again, Help) and in the
parent notes. Clip numbers (C, F, H, N, W) refer to
[the script](../locales/en/KM1-SCRIPT.md).

**Each stage starts clean:**

- the plan is empty;
- the walker is on square 0;
- the home square is set (a change is announced with C18).

**In errorless stages, only the control the prompt names is active.**
Other controls are shown, but inactive and dimmed. Such a stage can't
end in a miss.

| # | Stage | Home | Teaches | Requires | What happens |
|---|---|---|---|---|---|
| 0 | **Parent introduction** (adult screen) | — | What KM1 teaches, how to help, sound, length (10–15 min), what is and isn't stored | — | Text only. **Start with my child** also allows sound (browsers require a tap first). |
| 1 | **Meet** | 2 | Walker, home, goal | — | C01–C03. |
| 2 | **Hear it again** | 2 | Speaker | — | C04; the child taps the speaker and C04 repeats. Errorless. |
| 3 | **Step: demonstrate** | 2 | Step card, plan, Play | — | C05–C09. The pointer taps Step, then Play; the walker moves 1 square. A demonstration, not judged. |
| 4 | **Guided A1** | 2 | — | Step, Play | C10–C12. Errorless: Step, Step, Play. F01 and celebration. |
| 5 | **Try again and Remove: demonstrate, then try** | 2 | Try again, Remove | Step, Play | C13: the pointer builds Step ×4 and plays, and the walker ends 2 past home. C14. C36: the pointer taps Try again (the walker goes back; the plan stays). C15: the pointer taps Remove (3 left). C16: the child taps Remove (2 left; errorless). C12: the child taps Play; F01. |
| 6 | **Watch again and Stop** | 2 | Watch again, Stop | Play | C17: the child taps Watch again; slow replay with F04 and N01–N02. Errorless. C37: the pointer taps Play, then Stop during the second Step; C38. |
| 7 | **Help: introduce** | 3 | Help, and tapping it again for more | — | C18, C19: the child taps Help; F03, H01 (rung 1). C20 says Help again gives more. Errorless. |
| 8 | **Guided A2** | 3 | — | Step, Play, Stop, Remove, Try again, Watch again, Help | C21. Free building; a plan can miss. After 8 s without a card: C10. Full recovery (section 6). |
| 9 | **Wave: demonstrate** | 2 | Wave card, friend, order | Step, Play, Remove | C18, C22–C24. The pointer builds Step, Step, Wave and plays: the friend waves back, C25. The pointer removes the 3 cards, builds Wave, Step, Step and plays: C26 as the walker waves at the start. C27. Demonstrations, not judged. |
| 10 | **Guided B** | 2 | — | Step, Wave, Play, Remove, Watch again, Help | C28, C29; then C30 after the first card, C31 after the second and C12 after the third. 8 s hints: C10, C10, C32. A plan can miss; full recovery. |
| 11 | **Independent** | 3 | Nothing new | All of the above | C18, C33. No prompts or timed hints. Full recovery. The answer, Step ×3 then Wave, fills all 4 slots. |
| 12 | **Finish and replay** | — | Play again, Grown-ups | — | After F01: C34, C35. **Play again** returns to stage 1. **Grown-ups** opens the parent summary (section 7). |

**Pace.**

- Each card takes about 0.8 s to play (about 1.5 s in Watch again).
- Narration lines are short: most are under 6 words, and the longest is
  9.
- Prompts don't time out. The only waiting is the single 8 s prompt in
  the guided stages named above.

## 4. Four-card limit: reconciliation

The plan holds at most 4 cards everywhere, for the child and the guide
alike. Every planned and possible plan fits within it:

| Stage | Plans the guide builds (cards) | The answer (cards) | Possible child plans | Longest plan in the stage |
|---|---|---|---|---|
| 3 Step demo | Step (1) | — (not judged) | none | 1 |
| 4 Guided A1 | — | Step, Step (2) | only the answer (errorless) | 2 |
| 5 Remove | Step ×4 (**4**), then Step ×3 (3) | Step, Step (2), reached by the child's one Remove | only the answer (errorless) | **4** |
| 6 Watch again | — | the plan from stage 5 (2) | none | 2 |
| 7 Help intro | — | — | none (plan empty) | 0 |
| 8 Guided A2 | — | Step ×3 (3) | 0–4 Steps (5 plans) | **4** |
| 9 Wave demo | Step, Step, Wave (3), then Wave, Step, Step (3) | — (not judged) | none | 3 |
| 10 Guided B | — | Step, Step, Wave (3) | any 0–4 cards (31 plans) | **4** |
| 11 Independent | — | Step ×3, Wave (**4**) | any 0–4 cards (31 plans) | **4** |
| Show me (rung 4) in 8, 10, 11 | First removes the child's cards from the end until what's left starts the answer, then adds the rest | as above | — | at most 4: the guide removes before it adds |

Consequences, all reflected in sections 2, 5 and 9 and the brief:

- **5 squares are enough.** The longest walk is 4 Steps from square 0, to
  square 4. The former sixth square, the end-of-row bump and its
  animation are removed.
- **Counting:**
  - solving needs counting to 3 (home is never further than square 3);
  - the hint that counts the child's Step cards can reach 4, so there is
    a "four" clip (N04);
  - Watch again counts Steps as they play, also up to 4.
- **The independent answer fills the plan.** A child who has built
  Step ×4 there must remove a card before adding Wave. F05 says this
  ("The plan is full. Tap Remove to make room."), using only the
  already-taught Remove.
- **The guide never needs a fifth card.** The Remove demonstration uses
  exactly 4. Show me removes before adding, so even when fixing a full,
  wrong plan the strip never overflows.
- **In errorless stages a full or empty plan can't happen,** because only
  the prompted control is active.

## 5. Outcomes: a plan that misses is not a system failure

Every tap and every play ends in exactly one of four kinds of outcome.
They never share wording, sounds or walker poses.

| Kind | When | What the child sees and hears | Recorded as |
|---|---|---|---|
| **1. Goal reached** | A child's own play meets the stage's success rule (section 2) | Walker `celebrate` (and friend `cheer` in Part B), F01 "You did it!", X06 | Stage finished; the parent summary notes how (section 7) |
| **2. A valid plan that misses the goal** | A child's own play of any plan the interpreter accepts, which doesn't meet the rule. Four kinds: **short** (ended before home), **past** (ended after home), **no wave** (Part B: ended home, never waved there), **waved early** (Part B: ended home, but waved only before reaching it) | The walker stays where it ended and plays `notyet` (curious, not sad). F02 "Oops! Let's try again." The plan stays as built and is never cleared automatically. Watch again and Help are offered, both already taught. Watch again ends with the matching reason, W01–W04. | **Not a failure.** An expected part of learning. Not logged or counted, and not shown as an error. After 2 misses in a row, Help pulses gently once (reduced motion: a static outline). |
| **3. Editor limit** (not a play) | A card tapped when the plan is full; Play tapped with an empty plan | No movement, no pose change. F05 "The plan is full. Tap Remove to make room." with X08, or F06 "Add a card first." Nothing is lost. | Nothing. It can't happen in errorless stages. |
| **4. System failure** | Something the child didn't cause: an image, script or activity file fails to load or parse; the interpreter or stage machine throws; the page is in an impossible state | **No walker pose**: the scene is dimmed, so it never looks like the walker's or the child's doing. F07 "Something went wrong. Let's restart." and a **Restart** button, which reloads the activity at the start of the current stage. The Grown-ups panel says what failed in plain words. | A system failure. Shown, never stored or sent. A failure in a demonstration is still a failure, never a miss. |

**Rules that keep them apart:**

- **The interpreter never fails on a valid plan.** Plans are made only by
  the card buttons, so every plan is valid, and K2 proves the outcome for
  all of them. Any exception is kind 4, by definition.
- **The retry wording (F02) appears only for kind 2,** and the failure
  wording (F07) only for kind 4. A test simulates each kind and checks
  this (K8).
- **Audio problems degrade quietly; they aren't kind 4.** A clip that
  fails to load or play is skipped: its caption still shows, and the
  activity continues. The Grown-ups panel notes "Some sounds couldn't
  play." The child isn't interrupted for something they can't fix.
- **All files load before stage 1.** The activity checks every image,
  activity file and the English messages before stage 1, so a loading
  failure appears at the start (with the parent present), not in the
  middle of a play. Nothing is fetched after that.
- **Demonstrations that miss are not kind 2.** The guide's planned
  misses (stage 5's four Steps, stage 9's Wave first) use their own
  lines (C14, C26), not F02. Nothing is counted.

## 6. Recovery: friendly, never a blind retry

After a kind-2 miss (stages 8, 10 and 11 only):

1. **The result stays visible.** The walker stays where the plan left
   it, plays `notyet`, and F02 plays.
2. **Three taught choices are offered,** and the child can also just
   change the plan and press Play again:
   - **Try again** sends the walker back to the start, keeping the plan
     to edit.
   - **Watch again** replays slowly, highlighting each card and square
     and counting the Steps aloud, then says why (W01–W04).
   - **Help** opens the hint ladder.
3. **Hint ladder.** Each tap on Help moves one rung, as taught in
   stage 7. The child can stop at any time, and the ladder starts again
   at rung 1 after each Play.
   1. **Point to the goal.** F03, H01: home and the walker light up.
   2. **Count together.** H02: the squares from the start to home light
      up one by one with N01–N03. In Part B, H03 "Wave comes last."
      follows.
   3. **Count the plan.** H04: the plan's Step cards light up one by one
      with N01–N04. This rung is skipped if the plan has no Steps.
   4. **Show me.** H05: the guide fixes the plan in front of the child
      (section 4), then plays it. There is no F01 or celebration, because
      the child hasn't solved it yet. The guide then clears the plan with
      Remove taps and the walker returns. H06 "Now it's your turn."
4. **Repeated misses never escalate the tone or lock anything.**
5. **Longer explanations live in Watch again and the parent notes,** not
   in the default feedback. For example: "The plan had 3 Steps, so
   {walker} walked 3 squares, 1 past home."

## 7. Parent support (adult area, no gate in KM1)

- **Introduction (stage 0):**
  - what KM1 teaches, in one sentence;
  - how to help: sit beside the child, let them tap, ask "What will happen
    if…?", offer Help before showing, don't take over;
  - the length;
  - sound and captions;
  - that nothing is stored or sent, and that there are no accounts,
    purchases or advertising.
- **Grown-ups button**, always visible in a corner, away from the child's
  controls. It opens the parent panel:
  - the current stage's concept;
  - a question to ask;
  - a hint to offer;
  - signs of understanding;
  - sound on/off (with captions always shown);
  - any system-failure or sound note (section 5);
  - Exit Kid Mode.
- **End summary**, in page memory only (shown, not stored). For each
  practice stage (8, 10 and 11) it shows how the stage was finished:
  - *on their own*: no Help used;
  - *with hints*: the highest Help rung used was 1–3;
  - *after being shown*: Show me was used, then the child solved it.

  This follows the research notes' distinction between explored,
  practised with help and demonstrated. There is no score, star, speed,
  count of misses, ranking or streak. The parent notes say that finishing
  the activity isn't proof of understanding.
- **Offline extension:** "Be the robot". The child gives a grown-up Step
  and Wave instructions along a row of floor tiles or cushions.
- **No parental gate in KM1.** Nothing behind the Grown-ups button can
  cost money, change an account or reach the internet, so a gate would
  protect nothing. A real gate, and a separate transaction consent, are
  designed only when paid content exists, as the specification requires.

## 8. Reusable infrastructure audit (current application)

| Area | What exists | Use in KM1 |
|---|---|---|
| Routing | Hash routes for every view (`ui/js/views/navigation.js`); unknown routes go Home | Add `#/kid` as a view. Home keeps "Kid · Not built yet" until KM1 is accepted (D8). |
| Preferences | Theme, contrast (incl. measured high contrast), motion and text size, applied before first paint (`ui/js/core/preferences.js`, `boot.js`) | Reused unchanged. Kid view tokens get high-contrast and dark values, measured as in R7. Reduced motion: each state's still image, with instant moves (brief, section 3). |
| Local storage | Guarded storage with refusal handling (`ui/js/core/storage.js`); documented keys (LOCAL-DATA.md) | **Not used by KM1** (D7): progress and the summary stay in page memory, so the privacy and data inventory are unchanged. |
| Spotlight and inert page | The workspace tutorial's spotlight, inert rest-of-page and keyboard handling (`ui/js/views/tour.js`) | Extract the spotlight and inert parts into a small shared helper for "this is the control we're learning". The tutorial's steps stay as they are. |
| DOM helper | `h()` in `ui/js/views/render.js` | Reused. |
| Icons | Inline SVG with `currentColor` (e.g. `app.js`, `lessonsView.js`) | The same approach for KM1's control icons, so they follow theme and high contrast (brief, section 5). |
| Animation | Home's requestAnimationFrame journey and companion motion with reduced-motion handling (`ui/js/views/journey/`, `companion/`) | Patterns only. KM1 needs a small sprite player (frame strip, timing, loop or one-shot, hold, still) as specified in [animations/README.md](../animations/README.md). |
| Runners, run coordinator, catalogues, analyzer, lessons | Real execution and explanations for four languages | **Not used.** KM1's picture instructions have their own tiny pure interpreter; it starts no runtime and downloads nothing. |
| Text and locales | None: all interface text is English, inline in HTML and JS, with no string catalogue | **New, small.** KM1 text lives in a per-locale message file keyed by stable IDs, separate from the language-neutral activity definition (stages, homes, cards, which IDs and clips each stage uses). English only; other locales can't be selected until reviewed. A unit test checks that every ID the activity uses exists in English, with its clip. |
| Audio | None (no audio element or speech anywhere) | **New:** a small player for recorded clips. It starts only after the parent's Start tap, has hear-again and sound off, always shows captions, and skips a missing clip (section 5). No browser speech synthesis (D3 notes). |
| Tests | node:test units; Playwright in Chromium and Firefox; axe scans; `freshPage` helpers | Reused (section 10). |
| Header and navigation | Full app header on every view | Kid view: a simplified bar with only Grown-ups and the speaker (D5). The full app is one tap away through Grown-ups → Exit Kid Mode. |

Proposed locations:

- runtime code: `ui/js/kid/` and `ui/css/kid.css`;
- the activity definition and English messages: `kid-mode/lessons/km1/`
  and `kid-mode/locales/en/`, served as static files with the app;
- exported artwork and audio: `assets/kid/`;
- sources and production records: under `kid-mode/characters/` and
  `kid-mode/animations/`.

## 9. Artwork and audio

Specified in [KM1-ASSET-BRIEF.md](KM1-ASSET-BRIEF.md):

- the walker and the friend, with **7 walker states** and **3 friend
  states**, each with a reduced-motion still;
- scene tiles;
- control icons and the demonstration pointer;
- **56 English narration clips** (numbered, with wording and triggers in
  [the script](../locales/en/KM1-SCRIPT.md));
- 9 sound effects.

None of this exists, and Claude will not generate or invent it. No
placeholder characters have been made.

## 10. Acceptance criteria for KM1

**Automated (can be checked by tests here):**

- K1. **Teaching order.** A unit test walks the stage list and fails if a
  stage requires a card, control or concept that hasn't been taught and
  demonstrated earlier. This includes the recovery controls of any stage
  where a plan can miss, and the errorless flag of the stages before
  them.
- K2. **Interpreter.** The outcome (end square, waves, success, short,
  past, no wave, waved early) is correct for every plan at both home
  positions: Part A's 5 plans and Part B's 31. A plan can't exceed
  4 cards.
- K3. **Pointer and keyboard.** The whole activity can be completed with
  a pointer and with the keyboard alone:
  - every control is a button with an accessible name;
  - the plan is an ordered list of 4 slots;
  - each action and outcome is announced in a polite live region;
  - focus is visible and never lost.
- K4. **No dragging.** Nothing needs dragging, and touch targets are at
  least 64 px.
- K5. **Reduced motion.** No walking, celebration or pulsing animation;
  the stills, card highlight and position still show every card in
  order.
- K6. **Contrast.** In high contrast and both themes, text is at least
  7:1, and controls, focus and the walker's outline against the scene
  are at least 4.5:1, measured as in R7. Axe finds nothing in any stage.
- K7. **Text size.** At 200%, no control is lost or overlaps at
  1280 × 720.
- K8. **Outcome wording.** Each of the four outcome kinds (section 5) is
  simulated:
  - F02 appears only for a miss, and is always followed by Watch again
    and Help;
  - F05 and F06 appear only for editor limits;
  - F07 appears only for a system failure, without a walker pose;
  - a missing audio clip shows its caption and the activity continues.
- K9. **Sound.** It plays only after the parent's Start tap, and sound
  off works. Every narrated line has its caption, and the clip played for
  each trigger matches the script's table.
- K10. **Locale structure.** Every message ID used exists in the English
  file with its clip, and no other locale can be selected.
- K11. **Nothing stored or sent.** Nothing is written to local storage,
  and no request is made after the activity's files load. There are no
  accounts, purchases, prices, upgrade prompts or paid gates.
- K12. **Rest of the app unchanged.** The full regression suite passes at
  the agreed test configuration.

**Owner review (not automatable):**

- K13. The owner approves the script wording, the character design (D2)
  and the voice (D3).
- K14. Animation continuity and pixel quality are inspected
  (animations README, brief section 6).

**Family evaluation (before producing more activities; research notes):**

- K15. With parent consent and agreed observation arrangements, and no
  recordings or identifying data by default, a few children and parents
  try KM1. Questions:
  - Do children use the taught controls?
  - Can they say what a card will make happen?
  - Can they solve the independent variation?
  - Do they recover using Help?
  - Do parents understand how to help?

  Motor difficulty or speed is not read as lack of understanding. The
  findings revise KM1 before KM2. No such study has happened.

## 11. Owner decisions

| ID | Decision | Status |
|---|---|---|
| D1 | Full KM1 (Step and Wave) or Part A only | **Approved (30 Oct 2026): full KM1.** |
| D2 | The walker and the friend: design, names, who draws them | **Names and characters confirmed (30 October 2026):** the walker is **Mr. Bwoo** (the owner's adult male character), the friend **Ms. Bloo** (from the owner's female reference and clips). Each animation is still for review; how the names are spoken awaits the owner, and the 10 clips that say a name are recorded after that ([../characters/KM1-MEDIA.md](../characters/KM1-MEDIA.md), section 9). |
| D3 | Narration voice: who records it | **Pending** voice review. Requirements: brief, section 7. Recommendation unchanged: one recorded English voice, no synthesised speech (privacy and quality). |
| D4 | Theme | **Approved: a walk home to a friend.** |
| D5 | The Kid view's top bar | **Approved:** a simplified bar (Grown-ups and speaker), with the full app through Grown-ups. |
| D6 | When and how real source appears | **Approved: not in KM1.** The mapping is decided before the checkpoint that first shows code. |
| D7 | Storing progress | **Approved: not in KM1** (page memory only). |
| D8 | Kid Mode on Home before KM1 is accepted | **Approved: no.** "Not built yet" stays until acceptance. |

## 12. Bounded implementation checkpoint

**Authorised and built as a development preview on 30 October 2026**
([KM1-DEV-PREVIEW.md](KM1-DEV-PREVIEW.md)). It uses temporary development
visuals and no recordings until D2 and D3 are settled, at `#/kid-preview`
rather than `#/kid`. As planned, it contains only:

- the `#/kid` view;
- the interpreter, stage machine, sprite player, audio player and message
  loader;
- KM1's activity definition and English messages;
- the extracted spotlight helper;
- the tests in section 10, with docs (this plan updated, Help's mention of
  Kid Mode, LOCAL-DATA confirming nothing new is stored).

It needs the D2 and D3 assets, or an owner decision on what stands in for
them in the meantime. It stops for owner review with screenshots and the
full regression results. KM2 (debugging, taught first) is not part of it.
