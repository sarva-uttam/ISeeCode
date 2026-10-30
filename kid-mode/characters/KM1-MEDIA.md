# KM1 media integration: the owner's walker clips (for owner review)

Status: **media-integration checkpoint, 30 October 2026, for owner
review.** The five owner-supplied clips are inspected, prepared and used
by the development preview (`#/kid-preview`), which keeps its Development
preview label and its "Not built yet" status on Home. Integrating the
clips is not visual acceptance of the character. Not accepted, not merged
or deployed. The completed preview this builds on is
[../lessons/KM1-DEV-PREVIEW.md](../lessons/KM1-DEV-PREVIEW.md) (commits
`3989c22`, `39f31f5`, `8989938`).

This record covers two passes:

- **First pass** (`3054dfa`): preparation and integration.
- **Second pass** (`e4c73b3`):
  - the whole wave gesture, including the lowering;
  - every action's duration in one place;
  - Point standing in with Idle;
  - still and development fallbacks for media that fail to load;
  - pausing for hidden pages and on leaving;
  - the phone layout;
  - the extended recording list;
  - a review package.

## 1. The clips

**Source.** The five clips were in `Documents/I-chibi`, the folder next
to the `Documents/Chibis` folder named first. `Chibis` holds 47
concept-demonstration videos ("Array or list", "Boolean", "Bug" and so
on), and **none of them is used**.

The originals are copied byte for byte to `assets/kid/source/` (8.3 MB),
the repository's place for source media. No frame dumps or intermediate
files are committed.

| Owner's file | Kept as | SHA-256 (start) |
|---|---|---|
| Idle pose.mp4 | `idle-pose.mp4` | `39f7c955faf83e74` |
| walking pose.mp4 | `walking-pose.mp4` | `d86fa7840a25f01e` |
| Wave pose.mp4 | `wave-pose.mp4` | `7047be458bb2a53d` |
| Thinking pose.mp4 | `thinking-pose.mp4` | `4ec2c6017f92ea98` |
| Celebration pose.mp4 | `celebration-pose.mp4` | `182c9b75ce1f47f5` |

- **Checksums:** the full checksums are in
  `assets/kid/km1-manifest.json`. The owner's folder still matches them.
  The unit tests check them, and the preparation script refuses a source
  that differs.
- **Properties, verified with ffprobe:** all five are 1280 × 720, 24 fps,
  240 frames (10.0 s), H.264. Each has an AAC audio track, which the
  derivatives drop.

## 2. Inspection

Filenames weren't taken as proof of suitability. Every clip was reviewed
over its whole length, using:

- contact sheets;
- frame-by-frame differences;
- each frame's difference from the opening frame;
- per-frame bounding boxes.

| Check | Finding |
|---|---|
| **Character consistency** | The same character in all five: a chibi man with black hair and a beard, in a dark suit and white shirt, drawn as pixel art. Proportions, palette and costume match. The hair's shape varies slightly between clips, which is typical of generated video and only noticeable side by side. No identity changes within a clip. |
| **Framing** | Identical in all five. Every first frame has the same box (x 498–775, y 44–683, 639 px tall), so **the scale and foot line are identical**. Across every frame of every clip the character stays inside x 426–859 and y 18–687, including the jump and the raised hand. |
| **Background** | Flat chroma green, a slightly different shade per clip, sampled from the corners: #14CB1A to #1FCD2A, not #00FF00. It is even, with no shadows, and the character has no green in it. |
| **Malformed frames** | None. The largest frame-to-frame changes are fast motion: the celebration's jump (frames 47–52 and 71), the thinking hand reaching the chin (47) and the walk's turn (143). Each was checked frame by frame. |
| **Start and end** | Every clip opens and closes in the same neutral standing pose, with a slow breathing sway throughout. |

**Action boundaries** (source frames at 24 fps):

| Clip | Opening hold | Action | Return to neutral | Final hold | Used | Plays |
|---|---|---|---|---|---|---|
| Idle | 0–2 | No gesture: breathing sway, a blink near 216 | (sway returns near 54, 114, 174) | 230–239 | **46–225** | Loops: frame 225 matches frame 46 (difference 0.93 of 255, below the clip's own frame-to-frame change), so the loop has no visible jump. |
| Walking | 0–34 | Walks in place from 35, turning: **42–52 face right**, then the camera, then left | 136–170 | 170–239 | **43–52** | Loops one stride: the join (4.3) is about one frame's normal change. No two-step cycle loops cleanly (best 6.6). |
| Wave | 0–33 | Arm rises 34–48, hand held 49–57, waving 58–154 (about 13 frames per wave) | 155–168 | 169–239 | **34–91, then 155–168** | Once, 3.0 s. See below. |
| Thinking | 0–22 | Hand rises 23–47 to the chin; held 48–168 (a small adjustment 63–72, a head tilt 120–135, a blink near 165) | 169–204 | 205–239 | **23–48** | Once, then holds frame 48, hand at chin. |
| Celebration | 0–22 | Fists up 23–35; jumps 40–61 and 63–76 (highest at 71); cheering 77–90 | 91–110 | 111–239 | **23–110** | Once, 3.67 s: the whole cheer, back to standing. |

**The wave is the whole gesture.** The first pass cut the wave off with
the arm still raised. Now the derivative joins two ranges:

1. the rise and about one and a half waves (34–91);
2. the clip's own lowering (155–168), back to standing.

The long middle of the waving (92–154) is left out. Frame 91 matches
frame 155: their difference is 2.3, within this clip's normal
frame-to-frame change of 1–2.6. So the join doesn't show as a jump; the
contact sheet in the review package shows it.

## 3. Preparation

Run with `node scripts/kid-media.mjs <ffmpeg>`; every parameter comes from
the manifest.

1. **Select** the used ranges, joined in order.
2. **Crop** 448 × 704 at (412, 0). This one box is used for every clip
   and contains the character in every frame. Nothing is cropped per
   frame or scaled per clip, so there's no jitter, no stretching, and the
   foot line (y 683) is shared.
3. **Key:**
   - `chromakey` on each clip's sampled green (similarity 0.10, blend
     0.05), at full resolution;
   - `despill` for green on the hair, clothing, fingers and shoes;
   - alpha below 8 cleared to fully transparent.

   There is no erosion and no blur.
4. **Scale** by exactly one half, to 224 × 352 (Lanczos), then clear
   alpha below 8 again.
5. **Encode** VP9 with alpha in WebM (CRF 30, no audio track). The PNG
   stills are taken from the same frames.

**Format.** The renderer uses `<video>`, and Chromium and Firefox both
play VP9 with alpha in WebM. The browser tests read the playing video
through a canvas in both engines: alpha is 0 at the corner and 255 on
the body. Safari isn't a target for this preview.

**Static fallback:**

- a PNG still per state, for reduced motion and for a clip that fails to
  load;
- if the still fails too, the labelled development visual.

**No runtime keying:** the browser only plays the prepared files.

**Derivatives** (`assets/kid/walker/`, 1.02 MB in all):

| State | Clip | Frames | Length | Clip size | Still (source frame) | Still size |
|---|---|---|---|---|---|---|
| Idle | `idle.webm` | 180 | 7.50 s | 191 kB | `idle.png` (46) | 76 kB |
| Step | `step.webm` | 10 | 0.42 s | 31 kB | `step.png` (47) | 92 kB |
| Wave | `wave.webm` | 72 | 3.00 s | 106 kB | `wave.png` (75) | 80 kB |
| Think | `think.webm` | 26 | 1.08 s | 63 kB | `think.png` (60) | 74 kB |
| Celebrate | `celebrate.webm` | 88 | 3.67 s | 211 kB | `celebrate.png` (76) | 91 kB |

All clips and stills are 224 × 352 with alpha. Each state's media
downloads once per visit and is reused.

**Checks on every frame of every used range,** at full resolution
against the original:

| Clip | Frames | Green-fringe pixels (worst frame) | Character pixels lost (worst frame) |
|---|---|---|---|
| Idle | 180 | 0 | 0 |
| Step | 10 | 0 | 0 |
| Wave | 72 | 0 | 0 |
| Think | 26 | 0 | 0 |
| Celebrate | 88 | 0 | 2 of 315,392 |

- **Green fringe:** visible pixels whose green exceeds red and blue by
  more than 40.
- **Lost:** pixels far from the key colour in the original that became
  more than half transparent.
- **Faint background pixels** (alpha 8–15) number at most 132 per frame,
  along the outline.

**Visual check.** Every clip and still was checked against:

- warm off-white (#F6F1E7);
- milky white (#FAFAF7);
- dark charcoal (#2A2C2E);
- the activity's squares in Light (#E9EDE9) and Dark (#303840);
- the live activity in Light and Dark.

Close-ups at 4× (hair, raised hand, shoes) show:

- no green edges and no halo;
- intact fingers, collar, shoe outlines and beard edge;
- facial features unchanged.

**On dark backgrounds the dark hair and suit merge into the scene.** The
Dark theme therefore adds a thin light outline (CSS `drop-shadow`). It
doesn't hide green: there is none to hide. The asset itself is unchanged.
This is for owner review.

## 4. Scale and position

- **One scale, one foot line.** All clips share one crop and one scale.
  A browser test reads every clip's first frame and every still:
  - all are 224 × 352;
  - the feet are on row 341 (± 3, the shoes' own movement);
  - the first frames' tops differ by at most 3 px.

  So changing action never changes the character's height or jumps its
  feet.
- **World position is the activity's.** The walker's box moves one
  square per Step (CSS `--kid-at`). Inside it, the clip is anchored at
  the bottom centre (`object-position: 50% 100%`). The walk is in place,
  so the clip adds no travel of its own.
- **Feet on the square.** A test checks the drawn feet land in the lower
  part of the square.

## 5. In the activity

**The activity decides.** The interpreter fixes the distance, order and
outcome:

- one Step moves exactly one square;
- Wave happens on the walker's square.

The renderer only shows the state it's given, and listens for no clip
ending (there is no `ended` handler). A "loop" clip repeats; a "once"
clip stays on its last frame. The activity's clock ends every action.

The tests check this with the real clips, and with a 10-second video
standing in for Step.

**Durations,** all in `ui/js/kid/timing.js`:

| Action | Activity | Clip | Notes |
|---|---|---|---|
| Step | 800 ms (slow replay 1.5 s) | 0.42 s stride, looped | Consecutive Steps keep walking without restarting the stride. |
| Wave | 3.0 s (slow 3.6 s) | 3.0 s | The whole gesture is seen; up from 1.5 s in the first pass. |
| Celebrate | at least 3.7 s | 3.67 s | The whole cheer. |
| Think | until the plan changes | 1.08 s, then held | Back to Idle at the next action. |

A unit test checks that each one-shot clip fits its action.

- **Back to Idle** after every one-shot action. Wave and Celebrate never
  loop.
- **Stop, Restart, Watch again:**
  - Stop cuts the clip, puts the walker back on the start square and
    returns it to Idle;
  - Restart begins the stage in Idle;
  - Watch again replays the model's recorded plan, so the clips follow
    the same sequence.
- **Pausing:**
  - Grown-ups pauses every clip;
  - a hidden page plays none; the activity itself carries on as before;
  - leaving Kid Mode stops every clip, and coming back starts on the
    introduction with the walker in Idle on the start square.
- **No stacking.** There is one element per clip, reused, so rapid
  Play/Stop never adds media. A browser test runs four rapid Play/Stop
  cycles and finds still 5 clips.
- **No blank frame.** Every clip loads when the activity starts, and the
  previous picture stays until the next can be shown.
- **Reduced motion** shows each state's still. Movement and feedback stay
  square by square, and nothing needs to be watched to understand the
  result.
- **Screen readers.** The scene is `aria-hidden`; the activity announces
  positions and the friend's wave in its own words. So the character adds
  nothing to hear twice.
- **Phone width.** The squares now shrink to fit a 390 px phone. The
  first pass overflowed by 8 px; a new test covers it.

## 6. Missing, and not substituted

| State | Used for | Status |
|---|---|---|
| **Point** | Meeting the walker ("{walker} wants to go home.") and Help's first rung ("Here is home…"), while the scene lights home | **No owner clip.** Idle stands in (the manifest's `fallback`), labelled "Point clip not supplied", so the character doesn't turn into a box mid-introduction. |
| **Friend greeting** | The friend waving back when the walker waves at home | **No owner clip.** The friend has no clips at all, including resting, so it stays a labelled development visual. |

Grown-ups lists both: "Character clips not supplied yet: Point (Idle is
shown instead), Friend greeting (temporary development visual)." It also
lists any clip that fails to load, saying whether its still or the
development visual is shown. No concept-demonstration video was used in
their place.

## 7. Review package

`C:\Users\uttam\Downloads\ISeeCode-KM1-preview-review\km1-character-integration\`:

| Folder | Contents |
|---|---|
| `1-backgrounds/` | Each state's still on the five backgrounds of section 3 |
| `2-states/` | Each clip (Idle, Step, Wave, Think, Celebrate) playing on the five backgrounds (MP4) |
| `3-edge-closeups/` | Hair, hand and shoes at 4× on warm off-white, milky white, dark charcoal and the Dark activity; in-app close-ups at 3× pixel density, Light and Dark |
| `4-activity-screens/` | The live activity, Light and Dark: Idle, Step, Wave at home, Think, Celebrate, Point with Idle standing in; reduced motion with stills |
| `5-recording/` | The complete activity at real speed with the owner's clips, and its screenshots |
| `README.txt` | Missing assets, trims, formats, sizes, and where the narration inventory is |

The earlier materials are kept beside it:

- the first preview's demonstration, `km1-full-run.webm`, is copied out of
  `/tmp`;
- the first media pass is in `media-checkpoint/`.

## 8. For the owner's review

1. **The character itself (D2).** The brief suggested a character
   without gender cues, perhaps a robot or animal, facing right. The
   supplied character is an adult man in a suit, mostly front-facing.
   That is the owner's choice to confirm. If D2 approves it, the script's
   `{walker}` needs a name.
2. **The walk.**
   - Only one right-facing stride (0.42 s) is usable, so it repeats with
     the same leg leading.
   - A side-on walk cycle of two strides, starting and ending on the same
     frame, would look more natural.
3. **The wave's join** (frames 91 → 155): please confirm it reads as one
   gesture.
4. **Think** holds the hand at the chin. Its own lowering isn't used; the
   walker returns to Idle at the next action.
5. **The Dark theme outline** (section 3).
6. **The missing clips:**
   - Point;
   - the friend's greeting and resting.

   Ideally in the same style, framing and green.

Recordings remain separate:
[../locales/en/KM1-RECORDING-LIST.md](../locales/en/KM1-RECORDING-LIST.md)
lists all 60 clips for the voice review. For each it gives the trigger,
how it plays, what is on screen and pronunciation notes. Nothing is
recorded.
