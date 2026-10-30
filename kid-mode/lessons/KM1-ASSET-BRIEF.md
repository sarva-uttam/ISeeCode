# KM1 "Step by step": asset brief (for owner review)

Status: **brief only; no asset exists or has been generated.** It is for
the owner's character review (decision D2) and voice review (D3), and for
whoever then draws, animates and records. Prepared 30 October 2026 for
[KM1-FIRST-ACTIVITY.md](KM1-FIRST-ACTIVITY.md). The narration wording and
triggers are in [../locales/en/KM1-SCRIPT.md](../locales/en/KM1-SCRIPT.md).

**As built (30 October 2026).** The development preview's manifest
(`assets/kid/km1-manifest.json`, [KM1-DEV-PREVIEW.md](KM1-DEV-PREVIEW.md))
uses the owner's seven states:

- Idle;
- Step;
- Wave;
- Point (this brief's `lookhome`);
- Celebrate;
- Think (this brief's `notyet`);
- Friend greeting (this brief's `friend.waveback`).

Each state takes the owner's character videos (or images) with an
optional still. "Return" is a movement, not an animation. The friend's
idle and cheer are optional extras.

**What the brief does and doesn't fix:**

- **It fixes** what each asset must do, its size, timing, states and
  limits.
- **It deliberately doesn't fix** what the walker and friend look like
  or are called. That is D2, and nothing here assumes an answer.

The production records follow [animations/README.md](../animations/README.md):

- stable asset ID;
- character and version;
- purpose or state;
- frame size and timing;
- loop or one-shot;
- anchor and transparency;
- trigger;
- interrupt and exit behaviour;
- reduced-motion still.

## 1. The walker (the main character, `{walker}`)

**Role.** The child's helper. It carries out the plan exactly, one card
at a time. It never decides anything itself, never refuses, and never
looks blamed or sad.

**Requirements for the design (D2):**

- **Original.** Not based on, or resembling, an existing character,
  mascot or product (for example ScratchJr's cat, Code.org's characters,
  Bee-Bot, or game and cartoon characters). The ISeeCode eye symbol may
  inspire it only if the owner wants a brand link.
- **Readable at size.** Readable at 32 × 32 pixels, shown at 128 px. One
  clear silhouette that reads without colour, and a front-or-side view
  that faces right (the walking direction).
- **Free of language and identity cues.**
  - No letters, numbers, words or flags on it, so every locale can use
    the same art.
  - No gender cues the story depends on. The script never uses a
    pronoun for it, only its name, which also helps translation.
  - If it is a person, the owner decides how skin tone and culture are
    represented. A robot, animal or invented creature avoids that choice.
- **Mirror-safe.** Nothing asymmetric that would read wrongly if a later
  right-to-left locale mirrors the row. KM1 itself is left-to-right
  only.
- **Expressions:** calm, friendly and curious. "Not yet" is thinking or
  looking, never crying, frowning, shaking its head or slumping.
- **Name:**
  - short (1–2 syllables);
  - easy for a 5-year-old to say;
  - not an existing character's name;
  - a locale may adapt it.

  It appears in 8 narration clips (script, section 3).

**Technical:**

| Item | Value |
|---|---|
| Native frame | 32 × 32 px; the body about 20–24 px wide, leaving room for the waving arm |
| Display | 128 px (×4, nearest-neighbour, no smoothing), the same scale as the tiles |
| Anchor | Bottom centre, between the feet; it stands on the centre of a square |
| Palette | At most 16 colours, including a 1 px dark outline all round, so it reads on the light, dark and high-contrast scenes (outline against the scene at least 4.5:1, K6) |
| Format | A transparent PNG per state: a horizontal strip of frames, plus one still PNG. Source files (e.g. Aseprite) under `kid-mode/characters/`. |
| Movement | Each state is drawn in place. The app moves the sprite between squares (32 native px per Step), so the walk frames don't include the travel. |

## 2. The friend (Part B)

**Role.** Waits at home and waves back when the walker waves there. It
makes "waving at the right time" visible. It isn't a judge or a teacher,
and it never reacts to a miss.

**Requirements:** as for the walker (original, readable, no text,
mirror-safe, friendly), with two more:

- **Distinct from the walker** by silhouette and size, not only colour.
- **Unnamed.** It is "a friend" in the script, so there are no extra
  name clips or translations.

Technical as for the walker. It faces left, towards the walker, and is
anchored on the home square, just behind where the walker stops.

## 3. Animation states

Folders follow [animations/README.md](../animations/README.md):

- `teaching-actions/`: what the cards do;
- `expressions/`;
- `celebrations/`.

Timings are at normal speed; "slow" is Watch again. **Reduced motion:**

- each state is replaced by its still;
- position changes are instant;
- the card highlight still advances one card at a time, at the same pace.

**Seven walker states:**

| # | Asset ID | Folder | Frames, timing | Loop | Trigger | Interrupt and exit | Still (reduced motion) |
|---|---|---|---|---|---|---|---|
| 1 | `walker.idle` | expressions | 4 × 250 ms (1 s cycle), a gentle breath or blink | loop | Default whenever no other state plays | Replaced at once by any other state | Standing, facing right |
| 2 | `walker.step` | teaching-actions | 8 × 100 ms = 0.8 s (slow: 8 × 190 ms ≈ 1.5 s). The app moves the walker one square during it. | one-shot | Each Step card in a play, Watch again, a demonstration or Show me | Not interrupted (plays last ≤ 4 cards); ends in `idle` | Mid-stride, facing right |
| 3 | `walker.wave` | teaching-actions | 6 × 100 ms = 0.6 s (slow: 6 × 200 ms = 1.2 s) | one-shot | Each Wave card | Ends in `idle` | Arm raised, waving |
| 4 | `walker.lookhome` | expressions | 4 × 150 ms, then hold the last frame | one-shot, hold | C02 (meet) and H01 (Help, rung 1) | Returns to `idle` when the line ends | Looking towards home |
| 5 | `walker.notyet` | expressions | 6 × 120 ms, then hold the last frame | one-shot, hold | After a play that misses (a child's play, or the guide's planned misses in stages 5 and 9) | Holds until the plan changes, Play, Watch again or Help; then `return` or `idle`. **Never used for a system failure.** | Curious or thinking pose; neutral face |
| 6 | `walker.celebrate` | celebrations | Up to 16 × 120 ms (≤ 2 s); a small dance in place | one-shot | After F01, only on a child's own success | Ends in `idle`; not repeated | Arms up, smiling |
| 7 | `walker.return` | teaching-actions | 4 × 100 ms; the app moves the walker back to square 0 in 0.4 s, whatever the distance | one-shot | The plan is changed or Play tapped while the walker isn't on square 0; Show me's reset | Ends in `idle` | — (instant move; idle still) |

The former "bump at the end of the row" state is gone: with 4 cards on
5 squares it can't happen (plan, section 4).

**Three friend states:**

| # | Asset ID | Folder | Frames, timing | Loop | Trigger | Interrupt and exit | Still |
|---|---|---|---|---|---|---|---|
| 1 | `friend.idle` | expressions | 4 × 250 ms | loop | Default while visible (stages 9–12). Also when the walker waves elsewhere: the friend simply doesn't notice, with no reaction. | Replaced at once | Standing, facing left |
| 2 | `friend.waveback` | teaching-actions | 6 × 100 ms = 0.6 s | one-shot | The walker plays `wave` while on home (in any play, demonstration or Show me) | Ends in `idle` | Arm raised |
| 3 | `friend.cheer` | celebrations | Up to 16 × 120 ms (≤ 2 s) | one-shot | With `walker.celebrate`, Part B success only | Ends in `idle` | Arms up |

**Continuity checks before acceptance (K14):**

- the same proportions, palette and outline in every state;
- the first and last frames of every loop join without a jump;
- every one-shot starts from the `idle` pose and ends in it, or in its
  hold pose;
- no flashing more than 3 times a second;
- inspected at 128 px against all three scenes (light, dark, high
  contrast).

## 4. Scene

Pixel art at the same scale (32 px tiles, shown ×4), PNG with
transparency where noted. Calm and low detail: the squares, the walker
and the cards must stand out.

| # | Asset ID | Native size | What it is | Notes |
|---|---|---|---|---|
| 1 | `scene.square` | 32 × 32 | A plain path square | 5 in a row (640 px shown) |
| 2 | `scene.square.lit` | 32 × 32 | The same square, highlighted | The square being moved onto, and counting in hints. A brighter fill **and** a border, not colour alone. |
| 3 | `scene.start` | 32 × 32, transparent | A start mark on square 0 (e.g. a mat) | No text or arrow that implies left/right |
| 4 | `scene.home` | 32 × 48, transparent | Home, standing behind the home square | Taller than a square. The walker standing on it stays fully visible. It moves between squares 2 and 3 with a 0.3 s fade (reduced motion: instant). |
| 5 | `scene.home.lit` | 32 × 48, transparent | Home, highlighted | Help rung 1 and the meet stage |
| 6 | `scene.background` | 400 × 120 | A calm backdrop band behind the row (sky and ground, nothing moving) | Light and dark versions. In high contrast it is replaced by a flat colour token, so it isn't drawn. |
| 7 | `scene.row.caps` | 2 × (8 × 32), transparent | Left and right ends of the path, so the row looks finished | Decorative; no "edge" meaning |

**High contrast:** squares and home also come as flat, outlined
versions (`*.hc`), each measured against the flat background.

Made in CSS, not artwork:

- the plan strip and its 4 slots (empty slots as dashed outlines);
- the current-card highlight and marker;
- the spotlight;
- focus rings;
- captions.

## 5. Controls, cards and the pointer

**Style.** Vector icons as inline SVG:

- 24 × 24 view box;
- 2 px round strokes, drawn in `currentColor`, the app's existing icon
  style, so they follow theme and high contrast;
- inside buttons of at least 64 × 64 px, with the word under the
  picture.

Children use the picture; the word helps parents and screen readers, and
comes from the message file (translatable).

| # | Asset ID | Picture | Label (ID) | Where | Notes |
|---|---|---|---|---|---|
| 1 | `card.step` | Footprints, or a figure mid-step, moving right | Step (`km1.ctl.step`) | Card button (96 px) and in the plan (72 px) | Its own colour **and** shape, different from Wave |
| 2 | `card.wave` | An open raised hand with motion marks | Wave (`km1.ctl.wave`) | As above | — |
| 3 | `icon.play` | A right-pointing triangle | Play (`km1.ctl.play`) | Under the plan | Main action; largest after the cards |
| 4 | `icon.remove` | A card lifting out of a slot, with an upward arrow | Remove (`km1.ctl.remove`) | At the end of the plan strip | **Not** a cross, bin or red: removing a card isn't a failure |
| 5 | `icon.watch` | An eye with a circular arrow | Watch again (`km1.ctl.watch`) | Next to Play | — |
| 6 | `icon.help` | A magnifying glass ("let's look together") | Help (`km1.ctl.help`) | Next to Watch again | Pulses once after 2 misses (reduced motion: static outline) |
| 7 | `icon.again` | A circular arrow | Play again (`km1.ctl.playagain`), Restart (`km1.ctl.restart`) | End screen; system-failure panel | One glyph, two labels; never on screen together |
| 8 | `icon.speaker` | A speaker with sound waves (off: no waves) | Hear it again (`km1.ctl.hear`) | Kid bar | — |
| 9 | `icon.grownups` | An adult and a child side by side | Grown-ups (`km1.ctl.grownups`) | Kid bar, far corner from the child's controls | — |
| 10 | `pointer.hand` | A hand with a pointing finger, outlined | — (decorative; demonstrations are announced in the live region) | Over the control the guide taps | Tap animation: a 150 ms press. Reduced motion: a static hand and a ring. Clearly not the child's own pointer. |

Removed from the first plan, and not needed:

- **Stop:** plays are at most 3.2 s (Watch again at most 6 s), started by
  the child, and nothing teaches or needs Stop.
- **Try again:** changing the plan and pressing Play is trying again.
- **Mute in the child's bar:** sound off is in the Grown-ups panel, as
  text.

## 6. Delivery and review of artwork

- **Exports:**
  - `assets/kid/sprites/<asset-id>.png` (frame strips) and
    `<asset-id>.still.png`;
  - `assets/kid/scene/`;
  - icons as SVG source under `assets/kid/icons/`.
- **Sources and production records** under `kid-mode/characters/` and
  `kid-mode/animations/<folder>/`, one record per asset ID with the
  fields listed at the top.
- **Rights:** original work, with written permission for the project to
  use, change and translate it. If any tool helped make it, a record of
  which.
- **Review order:**
  1. character sheets (both characters: front, side and 3 expressions);
  2. owner approval (D2);
  3. animation;
  4. continuity inspection (K14).

## 7. Audio

**Narration (D3).** 56 clips, numbered with exact wording and triggers in
[the script](../locales/en/KM1-SCRIPT.md), section 3.

**Requirements for the voice:**

- one adult voice for the whole activity;
- warm, calm and unhurried (roughly 120–140 words a minute);
- clear consonants;
- no character voice or exaggerated excitement, so wrong plans and
  right plans sound equally friendly;
- questions with a natural rising tone.

The English variety (for example British or international) is part of
D3.

**Not browser speech synthesis.** Voice availability and quality vary by
browser and system (Linux Firefox often has none), and some Chrome voices
send the text to a remote service.

**Recording and files:**

| Item | Value |
|---|---|
| Masters | 48 kHz, 24-bit, mono WAV; kept as source, not served |
| Served | Ogg Opus, 48 kHz mono, about 48 kbit/s: `assets/kid/audio/en/<id>.ogg` (e.g. `km1.meet.1.ogg`) |
| Loudness | Narration −16 LUFS integrated, true peak ≤ −1 dBTP; every clip matched, so none is louder than another |
| Edges | Silence trimmed to 50 ms before and 150 ms after; no breaths or clicks at the cut |
| Names | The 8 clips that say `{walker}` are recorded only after D2 names the character |
| Rights | A written release from the speaker for use, editing and distribution in the app |

**Sound effects (9).** Short, soft and original (or with a recorded
licence). Each sits about 6 dB under the narration, and none sounds like
an alarm, buzzer or "wrong" tone:

| # | ID | Sound | Trigger | Length |
|---|---|---|---|---|
| X01 | `sfx.card.add` | A soft click or pop | A card goes into the plan | ≤ 0.2 s |
| X02 | `sfx.card.remove` | The same sound, reversed or lower | Remove takes a card out | ≤ 0.2 s |
| X03 | `sfx.step` | A light footstep | Each Step card as it plays | ≤ 0.3 s |
| X04 | `sfx.wave` | A small "swish" | The walker waves | ≤ 0.4 s |
| X05 | `sfx.waveback` | A gentle two-note "hello" | The friend waves back | ≤ 0.6 s |
| X06 | `sfx.celebrate` | A short, light jingle | A child's own success, with `celebrate` | ≤ 2 s |
| X07 | `sfx.return` | A soft whoosh | The walker goes back to the start | ≤ 0.4 s |
| X08 | `sfx.full` | A muted tap, as if a card bumps a full strip | A card tapped while the plan is full (with F05) | ≤ 0.2 s |
| X09 | `sfx.spotlight` | A soft chime | The spotlight moves to a control being taught (stages 2–9) | ≤ 0.5 s |

There is **no sound** for a miss (the narration F02 is enough) and none
for a system failure.

**Playback rules:**

- **Overlap:**
  - one narration clip at a time;
  - a new line stops the previous one, except that a line waits for an
    in-progress card action to finish;
  - effects may overlap narration.
- **Sound off** silences both narration and effects; captions always
  show.
- **A clip that fails** is skipped, with its caption shown (plan,
  section 5).

## 8. What the owner is asked to review here

1. **For D2:** the character requirements (sections 1–2) and the seven
   plus three states (section 3), before anyone draws.
2. **For D3:** the voice and recording requirements (section 7).
3. **The scene and control list** (sections 4–5), including the removal
   of Stop, Try again and the bump state.
