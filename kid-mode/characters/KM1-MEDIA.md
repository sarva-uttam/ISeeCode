# KM1 media integration: the owner's walker clips (for owner review)

Status: **media-integration checkpoint, 30 October 2026, for owner
review.** The five owner-supplied clips are inspected, prepared and used
by the development preview (`#/kid-preview`), which keeps its Development
preview label and its "Not built yet" status on Home. Not accepted, not
merged or deployed. The completed preview this builds on is
[../lessons/KM1-DEV-PREVIEW.md](../lessons/KM1-DEV-PREVIEW.md) (commits
`3989c22`, `39f31f5`, `8989938`).

## 1. The clips

**Source.** The five clips were in `Documents/I-chibi`, the folder next
to the `Documents/Chibis` folder that was named. `Chibis` holds 47
concept-demonstration videos ("Array or list", "Boolean", "Bug" and so
on), and **none of them is used**.

The originals are copied byte for byte to `assets/kid/source/`:

| Owner's file | Kept as | SHA-256 (start) |
|---|---|---|
| Idle pose.mp4 | `idle-pose.mp4` | `39f7c955faf83e74` |
| walking pose.mp4 | `walking-pose.mp4` | `d86fa7840a25f01e` |
| Wave pose.mp4 | `wave-pose.mp4` | `7047be458bb2a53d` |
| Thinking pose.mp4 | `thinking-pose.mp4` | `4ec2c6017f92ea98` |
| Celebration pose.mp4 | `celebration-pose.mp4` | `182c9b75ce1f47f5` |

The full checksums are in `assets/kid/km1-manifest.json`. The unit tests
check them, and the preparation script refuses a source that differs.

All five clips are 1280 × 720, 24 fps, 240 frames (10 s), H.264, with an
AAC audio track. The audio isn't used.

## 2. Inspection

Filenames weren't taken as proof of suitability. Each clip was inspected
from contact sheets, frame-by-frame differences and per-frame measurements
of the character's bounding box.

| Check | Finding |
|---|---|
| **Character consistency** | The same character in all five: a chibi man with black hair and a beard, in a dark suit and white shirt, drawn as pixel art. Proportions, palette and costume match. The hair's shape varies slightly between clips, which is typical of generated video and only noticeable side by side. |
| **Framing** | The same framing in all five. In every clip's first frame the character's box is the same (x 498–775, y 44–683: 639 px tall), so **the scale and foot line are identical** and nothing needs rescaling. Across every frame of every clip the character stays inside x 426–859 and y 18–687 (the cheer's raised arms and jump), with room to spare in the frame. |
| **Background** | Flat chroma green, a slightly different shade in each clip (from #14CB1A to #1FCD2A, measured from the corners). It is even, with no shadows, and touches no part of the character, which has no green in it. |
| **Start and end poses** | **Every clip starts and ends in the same neutral standing pose**, so the action is in the middle and each clip can be cut back to Idle. |
| **Action boundaries** | Found from frame differences, then confirmed frame by frame (next table). |
| **Facing direction** | Front-facing in Idle, Wave, Thinking and Celebration. **The walking clip walks in place and turns:** frames 42–52 face right, the direction the walker travels; after that the character turns to the camera, then to the left with a blink. |

| Clip | Action (frames at 24 fps) | Used range | Why |
|---|---|---|---|
| Idle | Standing, breathing, blinks; no large action | 46–225, loop | Frame 225 nearly matches frame 46 (mean grey difference 0.93 of 255), so the loop joins without a jump. |
| Walking | Walks in place from about frame 40 to 150, turning | 43–52, loop | The only right-facing stretch. No two-step cycle loops cleanly (best join 6.6); this single stride joins at 4.3, about one frame's normal change. |
| Wave | Arm rises from 37, waves from 45 until about 156, lowers by 168 | 37–108, once | The rise and about a second of waving. |
| Thinking | Hand rises from 27 to the chin by 45–48, held until about 123 | 27–48, once, holding 48 | Hand at the chin, held. |
| Celebration | Starts at 24; cheer, jump at 54–70, settles by 110 | 24–109, once | The whole cheer, back to standing. |

## 3. Preparation

Run with `node scripts/kid-media.mjs <ffmpeg>`; every parameter comes from
the manifest.

1. **Trim** to the used range.
2. **Crop** 448 × 704 at (412, 0): one box for every clip, containing the
   character in every frame. There is no per-clip scaling and no
   stretching, so the foot line (y 683) is the same in every clip.
3. **Key:**
   - `chromakey` on each clip's measured green (similarity 0.10, blend
     0.05), at full resolution;
   - `despill` for green, so no green tint is left on the edges;
   - alpha below 8 cleared to fully transparent.
4. **Scale** by exactly one half, to 224 × 352 (Lanczos), then clear
   alpha below 8 again: scaling had left alpha 1 of 255 across the
   background.
5. **Encode** VP9 with alpha in WebM (CRF 30, no audio). Plus a PNG
   still per state for reduced motion.

**Checks, every frame of every used range,** at full resolution against
the original:

| Clip | Frames | Green-fringe pixels (worst frame) | Character pixels lost (worst frame) |
|---|---|---|---|
| Idle | 180 | 0 | 0 |
| Step | 10 | 0 | 0 |
| Wave | 72 | 0 | 0 |
| Thinking | 22 | 0 | 0 |
| Celebration | 86 | 0 | 2 of 315,392 |

- **Green fringe** counts visible pixels whose green exceeds red and blue
  by more than 40.
- **Lost** counts pixels far from the key colour in the original that
  became more than half transparent.
- **Faint background pixels** (alpha 8–15, where the key blends into the
  edges): at most 132 per frame, along the outline.
- **The browsers render it transparent:** decoding a prepared clip shows
  alpha 0 throughout the background, and in Chromium and Firefox a canvas
  reading of the playing video gives alpha 0 at the corner and 255 on the
  body (`Tests/e2e/kid.spec.mjs`).

**Visual check against backgrounds.** The five stills were checked on
light (#F4F3EF), dark (#191D21), magenta, blue and pale green:

- No green edges and no missing details (fingers, the shirt collar, shoe
  outlines and the beard's edge are intact).
- **On dark backgrounds the dark hair and suit merge into the scene.**
  The Dark theme therefore adds a thin light outline (CSS
  `drop-shadow`). The asset is unchanged. This is for owner review.

**Size.** The prepared clips are 31–206 kB each, and 0.99 MB with the
stills. The originals total 8.3 MB.

## 4. In the activity

- **The activity's state decides, as before.** One Step moves the walker
  exactly one square, and Wave happens on the walker's square. The
  interpreter decides order and outcome. The renderer only shows the
  state it's given:
  - a looping clip repeats;
  - a "once" clip stays on its last frame;
  - every clip is cut wherever the activity changes state.

  A clip's length or ending never moves the walker, orders the cards or
  decides success. The tests check this with the real clips, and with a
  10-second video standing in for Step.
- **Consecutive Steps carry on walking.** The stride loop isn't restarted
  between Steps.
- **Feet on the square.** Every clip shares one foot line, so the walker
  stands at the same place in every state. The walker's box is taller
  than a square and anchored to its bottom edge. A test checks the drawn
  feet land in the lower part of the square.
- **No blank frame.** Every clip is loaded when the activity starts, and
  the previous picture stays until the next one can be shown.
- **Pace changes, for the clips to be seen:**
  - **Wave** now lasts 1.5 s (2.4 s in Watch again), up from 0.8 s and
    1.4 s.
  - **Celebrate** is held at least 3.6 s.

  The activity still sets both.
- **Reduced motion:** each state's still. Nothing moves.

## 5. Missing, and not substituted

| State | Used for | Status |
|---|---|---|
| **Point** | Meeting the walker ("{walker} wants to go home.") and Help's first rung ("Here is home…") | **No owner clip.** The labelled development visual is shown in its place. |
| **Friend greeting** | The friend waving back when the walker waves at home | **No owner clip.** The friend has no clips at all, including resting, so it stays a labelled development visual. |

The Grown-ups panel lists them ("Character clips not supplied yet…"). No
concept-demonstration video was used in their place.

## 6. For the owner's review

1. **The character itself.** The brief (D2) suggested a character
   without gender cues, perhaps a robot or animal, facing right. The
   supplied character is an adult man in a suit, mostly front-facing.
   That is the owner's choice to confirm. If D2 approves it, the script's
   `{walker}` needs a name.
2. **The walk.**
   - Only one right-facing stride (0.42 s) is usable, so it repeats with
     the same leg leading.
   - A side-on walk cycle of two strides, starting and ending at the
     same frame, would look more natural.
   - So would a version with the character facing right throughout.
3. **The wave's end.** The arm returns to Idle immediately when the
   activity moves on; the clip's own lowering isn't shown. Keeping the
   lowering would make each Wave last about 5 s.
4. **The Dark theme outline** (section 3).
5. **The missing clips:** Point, and the friend (greeting and resting),
   ideally in the same style, framing and green.

Recordings remain separate: [../locales/en/KM1-RECORDING-LIST.md](../locales/en/KM1-RECORDING-LIST.md)
lists all 60 clips for the voice review. Nothing is recorded.
