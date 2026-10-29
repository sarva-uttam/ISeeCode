# KM1 — First Kid Mode activity: "Step by step" (plan for owner review)

Status: **plan only, for owner review before implementation.** Nothing in
this document is built. Prepared 29 October 2026, after the owner approved
R1–R7 and asked for Kid Mode preparation. No purchases, accounts, paid
gates, telemetry or remote services are part of KM1. Not merged or
deployed.

Sources: [Kid Mode specification](../README.md),
[research and validation](../RESEARCH-AND-VALIDATION.md), the folder
READMEs, [the account boundaries](../../docs/product/CLAUDE-FUTURE-USER-ACCOUNTS-AND-PROFILES.md#13-kid-and-pro-boundaries)
and [the localisation guidance](../../docs/product/CLAUDE-FUTURE-SETTINGS-AND-LOCALISATION.md#human-language-catalogues),
and the current application (section 6).

The English words the child and parent see and hear are in
[../locales/en/KM1-SCRIPT.md](../locales/en/KM1-SCRIPT.md), keyed by the
message IDs used below.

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
  - counting to at most 3;
  - no reading (pictures, narration and captions);
  - no left/right or turning (both often unreliable at this age);
  - no dragging (taps or keys only);
  - no time limits.
- **The result is visible right away.** Each card lights up while its
  action happens, so the link between instruction and action is shown,
  not just described (the "visually connect instruction to action"
  recommendation in the research notes).
- **Mistakes are results, not errors.** Every plan the child can build
  runs to the end. The character stops short, walks past home or waves in
  the wrong place. Nothing "can't run", so KM1 never needs the
  error-versus-wrong-result distinction, which the specification places
  in a later debugging activity.
- **It is where well-known early-childhood curricula start.** ScratchJr's
  CAL curriculum and Code.org's pre-reader material both begin with
  sequencing ([RESEARCH-AND-VALIDATION.md](../RESEARCH-AND-VALIDATION.md)).
  This is a design hypothesis, not evidence that KM1 will work; that
  needs the family evaluation in section 8.

**Why not the README's "Help the robot get home" pilot as written.** It
also includes fixing an extra instruction (debugging) and creating a
different route. KM1 keeps its goal (getting home) and its sequence, but
leaves debugging for KM2, where it can be taught first as the
specification requires. KM1's "Remove" control is plan editing before
Play, not debugging a program that ran.

**Two instructions, not one.** With only Step, order can't matter (every
card is the same), so the activity would teach counting rather than
sequence. A second, non-moving instruction, **Wave** (the character waves
where it stands), makes order visible without any failure state:
Step, Step, Wave waves at home; Wave, Step, Step waves at the start.

**Smaller alternative (owner decision D1).** If the owner prefers a
shorter first activity, KM1 can stop after Part A (Step only: "one card,
one action") and Wave moves to KM2. Section 3 marks the cut point.

## 2. The activity's world (language-neutral)

- One row of 6 squares, left to right, numbered 0–5 internally (never
  shown as numbers unless counting help is on). The character starts on
  square 0. **Home** is on square 2 or 3, depending on the level. The
  squares after home stay visible, so walking past home can be seen.
- A **friend** waits at home (Part B only).
- **Cards (instructions):**
  - **Step**: move one square to the right. On the last square it stays
    put and shows a small bump; nothing breaks.
  - **Wave**: wave on the current square; the friend waves back only
    when the character is home.
- **The plan:** a strip holding up to 6 cards, in the order they were
  added. Tapping a card adds it to the end.
- **Play** always starts the character from square 0 and carries out the
  plan from the first card to the last, one card at a time. The current
  card is highlighted, with a marker under it. While playing, Play becomes
  **Stop**: the character goes back to the start and the plan is kept.
- **Success** (Part A): after the last card, the character is on home.
  **Success** (Part B): the character is on home, and it waved while on
  home.

There is no source code in KM1. The cards are a picture language with
exactly the rules above; they are not presented as C++, Python,
JavaScript or C#, and the selected programming language plays no part.
Showing real source comes in a later checkpoint, once the owner decides
how picture instructions map to each language without inventing a fifth
syntax (decision D6).

The interpreter is a pure function (plan + level → steps and outcome),
so every outcome above can be unit-tested exhaustively for all plans up
to 6 cards.

## 3. Sequence

Every stage lists what it teaches and what it requires. Nothing is
required before it has been taught and demonstrated (the specification's
teaching contract). Child-facing feedback is short and generic (the
owner's correction); longer explanation is available on request (Watch
again, Help) and in the parent notes.

| # | Stage | Teaches | Requires (already taught) | Activity |
|---|---|---|---|---|
| 0 | **Parent introduction** (adult screen) | What KM1 teaches, how to help, sound, length (about 10–15 minutes), what is and isn't stored | — | Parent reads (or listens to) the introduction and taps **Start with my child**. That tap also allows sound to play (browsers require a tap first). |
| 1 | **Meet** | The character, home, the goal | — | Short narrated scene: "This is {friend}. {friend} wants to go home." |
| 2 | **Hear it again** | The speaker button | — | "Tap the speaker to hear me again." The child taps it once and the line repeats. |
| 3 | **Step: introduce and demonstrate** | Step card; the plan strip; Play | — | A pointer hand taps Step (the card appears in the plan), then Play. The character moves one square while the card lights up. "Step means: move one square." |
| 4 | **Guided A1** (home at 2) | — | Step, Play | Only Step and Play are shown. Prompts name each tap: "Tap Step." → "Tap Step again." → "Now tap Play." Success: "You did it!" with a short celebration. |
| 5 | **Remove: introduce and demonstrate** | Remove (takes the last card off the plan) | Step | The pointer adds three Steps for a home 2 squares away: "Oops, one too many." It taps Remove, and the last card leaves the plan. Then the child is asked to tap Remove once, on a plan the guide built. |
| 6 | **Watch again: introduce** | Watch again (slow replay with each card and square highlighted, counting aloud) | Play | On the plan from stage 5, after Play: "Tap Watch again to see it slowly." The child taps it and watches. |
| 7 | **Guided A2** (home at 3) | — | Step, Play, Remove, Watch again | Fewer prompts: "How many Steps to get home?" After 8 s with no tap: "Tap Step." If the plan is wrong after Play: recovery (section 4). |
| — | *Cut point for the smaller alternative (D1): finish here.* | | | |
| 8 | **Wave: introduce and demonstrate** | Wave card; the friend; order | Step, Play | The pointer builds Step, Step, Wave (home at 2): the character walks home and waves, and the friend waves back. Then Wave, Step, Step: the character waves at the start, the friend doesn't see, and the character walks home. "The computer does the cards in order." |
| 9 | **Guided B** (home at 2) | — | Step, Wave, Play, Remove, Watch again | "Walk home, then wave." Prompts ask what comes first, then next, then last, each with a hint after a pause. |
| 10 | **Help: introduce** | Help (Let's look together) | — | Before the independent task: "If you get stuck, tap Help." The child taps it once to see what it does, then closes it. |
| 11 | **Independent** (home at 3) | Nothing new | Step, Wave, Play, Remove, Watch again, Help | "Your turn: go home and wave." No step-by-step prompts. Help is offered, never forced (hint ladder, section 4). A familiar variation: the same cards and rules, a home one square further. |
| 12 | **Finish and replay** | Play again; Grown-ups | — | "You did it!" Short celebration. Choices: **Play again** (back to stage 1) and **Grown-ups** (the parent summary, section 5). |

**Pace.** Each card takes about 0.8 s to play (Watch again: about 1.5 s).
Narration lines are short (most under 6 words). Prompts don't time out;
the only waiting is an optional repeat of the current prompt after 8 s
without a tap (guided stages only).

## 4. Recovery: friendly, never blind retry

After a Play that doesn't reach the goal:

1. The character stays where the plan left it for a moment (stopped
   short, past home, or waved in the wrong place), so the result can be
   seen. Feedback: **"Oops! Let's try again."** (`km1.fb.retry`). Nothing
   suggests the child is wrong or that anyone stopped the program.
2. Three buttons are offered, each already taught: **Watch again**,
   **Help**, and **Try again**, which keeps the plan for editing with
   Remove (Remove is never used to punish; the plan is never cleared
   automatically).
3. **Hint ladder** (Help, "Let's look together"; each tap moves one rung,
   and the child can stop at any time):
   1. Point to the goal: home lights up, along with where the character
      ended.
   2. Count together: the squares from the start to home light up one by
      one with spoken numbers. In Part B, also "Wave comes last."
   3. Compare: the plan's cards are counted aloud, against the squares.
   4. **Show me**: the guide fixes the plan in front of the child (with
      Remove and the cards), plays it, then clears the plan so the child
      builds it again themselves.
4. Repeated wrong plays don't escalate the tone or lock anything. After
   the second wrong play in a row, Help pulses gently once (not
   repeatedly; reduced-motion: a static outline).
5. **System failures** (an asset fails to load, audio can't play) show
   **"Something went wrong. Let's restart."** (`km1.fb.system`), never
   the retry message. A missing audio file falls back to the caption and
   the activity continues silently. The activity never depends on the
   network after the first load.

Longer explanations ("The plan had three Steps, so {friend} walked three
squares, one past home.") are spoken in Watch again and written in the
parent notes, not in the default feedback.

## 5. Parent support (adult area, no gate in KM1)

- **Introduction (stage 0):**
  - what KM1 teaches, in one sentence;
  - how to help: sit beside the child, let them tap, ask "What will happen
    if…?", offer Help before showing, don't take over;
  - the length;
  - sound and captions;
  - that nothing is stored or sent, and that there are no accounts,
    purchases or advertising.
- **Grown-ups button**, always visible in a corner, away from the child's
  controls. It opens the parent panel: the current stage's concept, a
  question to ask, a hint to offer, signs of understanding, Exit Kid
  Mode, and sound and caption settings.
- **End summary**, in page memory only (shown, not stored). For each
  practice stage it says how it was finished:
  - *on their own*: independent, no Help;
  - *with hints*: Help rungs 1–3;
  - *after being shown*: Show me.

  This follows the research notes' distinction between explored,
  practised with help and demonstrated. It gives no score, star, speed,
  ranking or streak, and the parent notes say that completing the
  activity isn't proof of understanding.
- **Offline extension:** "Be the robot": the child gives a grown-up
  Step and Wave instructions along a row of floor tiles or cushions.
- **No parental gate in KM1.** Nothing behind the Grown-ups button can
  cost money, change an account or reach the internet, so a gate would
  protect nothing. A real gate, and a separate transaction consent, are
  designed only when paid content exists, as the specification requires.

## 6. Reusable infrastructure audit (current application)

| Area | What exists | Use in KM1 |
|---|---|---|
| Routing | Hash routes for every view (`ui/js/views/navigation.js`); unknown routes go Home | Add `#/kid` as a view. The Modes list's "Kid · Not built yet" (`index.html`, `homeView.js` mode text) links to it once KM1 is accepted. |
| Preferences | Theme, contrast (incl. measured high contrast), motion, text size; applied before first paint (`ui/js/core/preferences.js`, `boot.js`) | Reused unchanged. Kid view tokens get high-contrast and dark values measured like R7's. Reduced motion: no walking or celebration animation; the character jumps square to square with the card highlight and a still pose. |
| Local storage | Guarded storage with refusal handling (`ui/js/core/storage.js`), documented keys (LOCAL-DATA.md) | **Not used by KM1**: nothing is stored (progress and summary stay in page memory). This keeps the privacy and data inventory unchanged; storing progress is a later, separate decision (D7). |
| Spotlight and inert page | The workspace tutorial's spotlight, inert rest-of-page and keyboard handling (`ui/js/views/tour.js`) | Extract the spotlight and inert parts into a small shared helper for "this is the control we're learning". The tutorial's steps stay as they are. |
| DOM helper | `h()` in `ui/js/views/render.js` | Reused. |
| Animation | Home's requestAnimationFrame journey and companion motion with reduced-motion handling (`ui/js/views/journey/`, `companion/`) | Patterns only. KM1 needs a small sprite player (frame sheet, timing, loop or one-shot, a still for reduced motion) as specified in [animations/README.md](../animations/README.md). |
| Runners, run coordinator, catalogues, analyzer, lessons | Real execution and explanations for four languages | **Not used.** KM1's picture instructions have their own tiny pure interpreter; it starts no runtime and downloads nothing. |
| Text and locales | None: all interface text is English, inline in HTML and JS. No string catalogue exists. | **New, small:** KM1 text lives in a per-locale message file keyed by stable IDs (`km1.*`, `parent.km1.*`), separate from the language-neutral activity definition (levels, stages, cards, which IDs and audio clips each stage uses). English only; other locales aren't selectable until reviewed (localisation guidance). A unit test checks every ID the activity uses exists in English, with its audio reference. |
| Audio | None (no audio element or speech anywhere) | **New:** a small player for recorded narration clips. It starts only after the parent's Start tap, has mute and "hear again", always shows captions, and falls back to captions when a clip is missing. Browser speech synthesis is **not** recommended: voice quality and availability vary by browser and system (often no voices on Linux Firefox), and some Chrome voices are generated by a remote service, which would send text off the device. |
| Tests | node:test units, Playwright in Chromium and Firefox, axe scans, `freshPage` helpers | Reused: unit tests for the interpreter, stage machine and locale completeness. End-to-end: the full activity by pointer and by keyboard alone, reduced motion, high contrast, larger text, axe in both themes, no storage writes, no requests after load. |
| Header and navigation | Full app header on every view | Kid view: a simplified bar with only Grown-ups and the speaker, so the child isn't shown every tool at once (the specification's progressive introduction). The full app stays one tap away through Grown-ups → Exit Kid Mode. Decision D5. |

Proposed locations: runtime code `ui/js/kid/` and `ui/css/kid.css`; the
activity definition and English messages in `kid-mode/lessons/km1/` and
`kid-mode/locales/en/` (served as static files with the app); exported
artwork and audio in `assets/kid/`, with sources and production records
under `kid-mode/characters/` and `kid-mode/animations/`.

## 7. Artwork and audio required

None of this exists, and none will be generated or invented by Claude.
It needs an owner-approved original design (characters README). Until it
arrives, implementation can use plain labelled placeholders (shapes and
words), marked as such, and KM1 isn't accepted until real assets replace
them.

**Character ("{friend}"; name and design: owner decision D2).** A
consistent pixel character. Each state needs a frame sheet and a
reduced-motion still (the animations README's production record: asset
ID, frame size, timing, loop or one-shot, anchor, trigger, interruption):

| Asset ID | State | Kind |
|---|---|---|
| `char.idle` | idle (standing, gentle breathing) | loop |
| `char.step` | one step right (the length of one square) | one-shot |
| `char.bump` | small bump at the end of the row | one-shot |
| `char.wave` | wave | one-shot |
| `char.arrive` | arriving home (pleased) | one-shot |
| `char.notyet` | "not there yet": thinking/looking, neutral, not sad or blamed | one-shot then hold |
| `char.celebrate` | celebration dance, short (≤ 2 s) | one-shot |

**The friend at home:** `friend.idle`, `friend.waveback`, and a neutral
`friend.didntsee`.

**Scene:** square tile (normal and highlighted), start marker, home,
background (calm, low detail behind the squares), and the end-of-row edge.

**Controls:** Step card, Wave card (each a picture plus a word), Play,
Stop, Remove, Watch again, Help, Try again, Play again, speaker
(hear again) and mute, Grown-ups, and the pointer hand used in
demonstrations. Each must be readable at 64 px and in high contrast.

**Audio, English:**

- narration, one clip per message ID in the script (about 40 short
  clips);
- gentle sounds: card added, step, bump, wave, arrive, celebration;
- **no** failure buzzer;
- recommended format: a single voice, recorded, normalised, with silence
  trimmed.

Who records it is decision D3.

## 8. Acceptance criteria for KM1

**Automated (can be checked by tests here):**

- K1. Every stage's prerequisites are met by earlier stages. A unit test
  walks the stage list and fails if a stage requires a card, control or
  concept that hasn't been taught and demonstrated before it.
- K2. The interpreter's outcome (end square, waves, success, stopped
  short, past home, waved elsewhere) is correct for every plan of up to
  6 cards at both home positions.
- K3. The whole activity can be completed with a pointer and with the
  keyboard alone. Every control is a button with an accessible name; the
  plan is an ordered list; each action and outcome is announced in a
  polite live region; focus is visible and never lost.
- K4. No dragging is needed anywhere. Touch targets are at least 64 px.
- K5. Reduced motion: no walking, celebration or pulsing animation; the
  card highlight and position still show every step in order.
- K6. High contrast and both themes: text at least 7:1 and controls and
  focus at least 4.5:1, measured as in R7; axe finds nothing in any stage.
- K7. Text size at 200%: no lost or overlapping controls at 1280 × 720.
- K8. Feedback: the only retry wording is `km1.fb.retry`, always followed
  by at least one taught next step (Watch again, Help, Try again). A
  simulated system failure shows `km1.fb.system`, never the retry
  wording.
- K9. Sound plays only after the parent's Start tap. Mute works. Every
  narrated line has its caption, and a missing clip doesn't stop the
  activity.
- K10. Locale structure: every message ID used exists in the English file
  with an audio reference; no other locale is selectable.
- K11. Nothing is written to local storage, no request is made after the
  activity's files load, and there are no accounts, purchases, prices,
  upgrade prompts or paid gates.
- K12. The rest of the application is unchanged: the full regression
  suite passes at the agreed test configuration.

**Owner review (not automatable):**

- K13. Script wording, character design and voice approved by the owner.
- K14. Animation continuity and pixel quality inspected (animations
  README).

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

## 9. Owner decisions needed before implementation

| ID | Decision | Recommendation |
|---|---|---|
| D1 | Full KM1 (Step and Wave) or the smaller Part A only | Full KM1: order is the concept. |
| D2 | The character and friend: design, name, who draws them | An original pixel pair drawn to a brief, approved before animation. |
| D3 | Narration voice: who records it | One recorded English voice. No synthesised speech (privacy and quality). |
| D4 | Theme | A walk home to a friend: calm, everyday and theme-independent, because feedback stays generic. |
| D5 | The Kid view's top bar | Simplified bar (Grown-ups and speaker only), full app through Grown-ups. |
| D6 | When and how real source appears | Not in KM1. Decide the mapping (per language, without an invented syntax) before the checkpoint that first shows code. |
| D7 | Storing progress | Not in KM1 (page memory only). Decide with the privacy inventory later. |
| D8 | Whether Kid Mode shows up on Home before KM1 is accepted | No. Keep "Not built yet" until acceptance. |

## 10. Bounded implementation checkpoint (after approval)

KM1 implementation would contain only:

- the `#/kid` view;
- the interpreter, stage machine, sprite player, audio player and message
  loader;
- KM1's activity definition and English messages;
- the extracted spotlight helper;
- placeholders until the assets arrive;
- the tests in section 8, with docs (this plan updated, Help's mention of
  Kid Mode, LOCAL-DATA confirming nothing new is stored).

It stops for owner review with screenshots and the full regression
results. KM2 (debugging, taught first) is not part of it.
