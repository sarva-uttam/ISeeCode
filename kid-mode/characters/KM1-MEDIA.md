> Historical media inspection record. The KM1–KM3 walking-board activities and
> their playback/teaching requirements were withdrawn by the owner on 1 November
> 2026. Retained only for source provenance, trims, checksums and visual findings.
> The current product direction is [the Kiddy Mode brief](../README.md).

# KM1 media integration: Mr. Bwoo and Ms. Bloo (for owner review)

Status: **media-integration checkpoint, 30 October 2026, for owner
review.** The five owner-supplied clips are inspected, prepared and used
by the development preview (`#/kid-preview`), which keeps its Development
preview label and its "Not built yet" status on Home. Integrating the
clips is not visual acceptance of the character. Not accepted, not merged
or deployed. The completed preview this builds on is
`kid-mode/lessons/KM1-DEV-PREVIEW.md` (withdrawn in `da8b4f2`; in Git history; commits
`3989c22`, `39f31f5`, `8989938`).

This record covers three passes:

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
- **Third pass** (`519ef10`, section 9): the owner-confirmed characters, **Mr. Bwoo**
  (the walker) and **Ms. Bloo** (the friend); Ms. Bloo's resting and
  greeting clips at Mr. Bwoo's height; the names in captions and the
  recording list.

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
4. **Scale** by exactly one half, to 224 × 352 (232 × 352 from the
   third pass; section 9) (Lanczos), then clear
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
| Idle | `idle.webm` | 180 | 7.50 s | 192 kB | `idle.png` (46) | 77 kB |
| Step | `step.webm` | 10 | 0.42 s | 32 kB | `step.png` (47) | 94 kB |
| Wave | `wave.webm` | 72 | 3.00 s | 107 kB | `wave.png` (75) | 80 kB |
| Think | `think.webm` | 26 | 1.08 s | 64 kB | `think.png` (60) | 74 kB |
| Celebrate | `celebrate.webm` | 88 | 3.67 s | 212 kB | `celebrate.png` (76) | 92 kB |

All clips and stills are 232 × 352 with alpha (sizes as rebuilt in the
third pass's 464-wide box; 224 × 352 before). Each state's media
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
  - all are 352 tall (the walker's 224 wide in the first two passes, 232
    from the third; section 9);
  - the feet are on row 341 (± 3, the shoes' own movement);
  - the first frames' tops differ by at most 3 px.

  So changing action never changes the character's height or jumps its
  feet.
- **World position is the activity's.** The walker's box moves one
  square per Step (CSS `--kid-at`). Inside it, the clip stands at the
  bottom centre (drawn at the box's height from the third pass). The walk is in place,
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
| **Friend greeting** | The friend waving back when the walker waves at home | Supplied in the third pass (section 9). |

Grown-ups lists what is missing: since the third pass, "Character clips
not supplied yet: Mr. Bwoo's Point (Idle is shown instead)." It also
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

1. **The character itself (D2).** Confirmed by the owner in the third
   pass: Mr. Bwoo (section 9).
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
   - (the friend's greeting and resting arrived in the third pass).

   Ideally in the same style, framing and green.

Recordings remain separate:
`kid-mode/locales/en/KM1-RECORDING-LIST.md` (withdrawn in `da8b4f2`; in Git history)
listed all 60 clips for the voice review. For each it gives the trigger,
how it plays, what is on screen and pronunciation notes. Nothing is
recorded.

## 9. Third pass: Mr. Bwoo and Ms. Bloo

**Owner decisions (30 October 2026).** The walker is **Mr. Bwoo**, the
owner's supplied adult male character (unchanged). The friend is
**Ms. Bloo**: straight black hair with bangs, round glasses, brown eyes, a
gentle smile, from the owner's female reference and animated in the owner's
two new videos. The names and the character direction are approved; each
animation, the narration, the activity and any deployment are still for
review.

### 9.1 The supplied clips

Both files are from the owner's Downloads folder. Both are Ms. Bloo, and
neither is Mr. Bwoo or a concept video. They are kept byte for byte in
`assets/kid/source/`.

| | `gemini_generated_video_9f83682c.mp4` | `gemini_generated_video_dd8a31e6.mp4` |
|---|---|---|
| Kept as | `bloo-idle.mp4` | `bloo-think-wave.mp4` |
| SHA-256 | `e078b94a…53ac31` | `70d2c883…f7839e` |
| Video | H.264, 1280 × 720, 24 fps, 240 frames, 10.0 s | H.264, 1280 × 720, 24 fps, 240 frames, 10.0 s |
| Audio | AAC, 10.03 s (dropped) | AAC, 10.01 s (dropped) |
| Background (median) | #28D831 | #1BDF1E |
| Opening pose | Standing, arms down, smiling | Standing, arms down, smiling |
| Action | Sways 0–79; arms open a little with an open-mouthed smile 80–146; sway again, blink near 138 | Sways 8–31; hand to chin 32–52, held 53–80 (thinking); arm out and up 81–93; waves 94–137 (12 frames a wave); lowers 138–163 |
| Closing pose | Standing (swaying) | Standing (swaying) 164–239 |
| Malformed frames, character changes | None | None |
| Usable for | **Idle** (resting) | **Greeting/Wave** (the hand-to-chin part is a Think that KM1 doesn't need for her) |

So both Idle and Greeting are present, in separate files, and both are
mapped. The open-armed smile is not a wave and isn't used as one.

### 9.2 Trims

| State | Frames | Length | Why |
|---|---|---|---|
| `friendRest` (loop) | 9–72 | 2.67 s | The calm sway; frame 73 matches frame 9 (difference 0.82, below her frame-to-frame change), so the loop is seamless. |
| `friendGreeting` (once) | 82–114 + 127–163 | 2.92 s | Arm out and up, waving, then the lowering back to standing. One wave (115–126) is left out so it fits Mr. Bwoo's 3.0 s Wave; frame 115 matches 127 (difference 0.77). |

**For review:** the source reaches the wave from the hand-to-chin pose,
so the greeting starts with her hand at her chest. Coming from resting,
that first frame is a cut (difference about 6, against the clip's
fastest motion of 2.6). Including the chin pose would read as "thinking"
and take 4.4 s.

### 9.3 Background removal

The same pipeline (`scripts/kid-media.mjs`): the sampled green per clip,
chromakey 0.10/0.05 at full resolution, despill, faint alpha cleared, scale
by one half (Lanczos), VP9 with alpha, PNG stills.

- **Every used frame:** 0 green-fringe pixels, at most 2 character pixels
  lost.
- **Edges:** nothing touches the edge of the box. This check is new, and
  it found Mr. Bwoo's raised fist in Celebrate on the last column of his
  448-wide box. His box is now 464 wide, the same scale, rebuilt; that
  pass also changed his clips' bytes.
- **Glasses:** frames, lenses and eyes are intact on dark and light (the
  close-ups in the review package). The frames are dark outlines, far
  from the key, so they aren't keyed out.

| File | Size |
|---|---|
| `assets/kid/friend/rest.webm` | 66 173 B |
| `assets/kid/friend/rest.png` | 74 896 B |
| `assets/kid/friend/greeting.webm` | 154 692 B |
| `assets/kid/friend/greeting.png` | 95 940 B (frame 100, hand up) |

### 9.4 One height and one foot line

Measured in each neutral pose at full resolution:

| | Height | Head top | Feet | Body centre | Head width |
|---|---|---|---|---|---|
| Mr. Bwoo | 640 px | y 44 | y 683 | x 632 | 276 px |
| Ms. Bloo | 640–642 px | y 58–60 | y 699 | x 639–642 | 234 px |

They are the same standing height in the source, so both are scaled by
**one half**, with no stretching.

- **Her box** (`preparation.actors.friend` in the manifest): x 405–884,
  y 16–719.
  - It starts 16 px lower than his, so her feet are on the same line
    (683 of 704) and her head at the same height (44).
  - It is 480 wide, so her wave (x 448–879) fits uncropped.
  - Her body is at 49% across it, as his is.
- **His box:** x 404–867, 464 wide.
- **On the page,** both clips are drawn at the height of identical boxes
  (one square wide, 1.45 squares tall), so the different canvas widths
  never change the scale.
- **Tests:**
  - a unit test checks the crops give one scale, one foot line and one
    head height;
  - browser tests check both are drawn at the same height (±1 px), with
    their feet the same distance above their squares, at desktop width,
    on a 390 px phone and at 200% zoom;
  - they also check neither character covers the caption, the plan or
    the controls.

**Proportions:** her head is narrower than his (234 against 276 px; 2.74
head widths tall against his 2.32). That is how she is drawn, and it is
reported rather than distorted.

### 9.5 In the activity

- **Placement.** Ms. Bloo stands on home, in the row above the path, and
  moves with home (`--kid-home`). Her lane is now as tall as the walker's.
- **Facing.** She is drawn facing the viewer, not Mr. Bwoo. She isn't
  mirrored:
  - mirroring would move her waving hand and her hair's parting;
  - a front-facing pose can't face him either way.
- **Resting:** a calm loop while she waits (Part B, stages 9–12).
- **The greeting** plays only when Mr. Bwoo waves on the home square (the
  interpreter's `seen`). It starts as his wave starts, never before, and
  she rests again when his Wave ends.
  - An early wave is still a valid plan that misses the goal: she stays
    resting, so it isn't rewarded.
  - Success is still decided by the model.
- **Stop, leaving and hiding:**
  - Stop returns her to resting;
  - leaving Kid Mode, or the stages before Part B, take her off the
    scene, and her clips stop;
  - Grown-ups and a hidden page pause her with him;
  - her clips are created once and reused.
- **Failures:** a failed clip shows its still, then the labelled
  development visual (named Ms. Bloo). The outcome is unchanged, and
  Grown-ups names the state ("Ms. Bloo's Greeting").
- **Reduced motion:** both characters are shown as stills, her greeting
  too. The screen reader hears "Ms. Bloo waves back." once.
- **Dark theme:** the same subtle light outline as Mr. Bwoo. In high
  contrast she is shown unchanged.

### 9.6 Names

`names` in `km1.json` is the one place the names are set: `walker: "Mr. Bwoo"`,
`friend: "Ms. Bloo"`. Captions, the screen-reader text, the parent
text, the development labels, Grown-ups diagnostics and the recording
list all fill them in from there. Script revision 4:

- C22 is now "{friend} is waiting at home.";
- `km1.sr.wave.back` is now "{friend} waves back.";
- the development note names the characters.

The IDs are unchanged, and the recording list still has **60 clips**. 10
of them say a name: 9 say Mr. Bwoo and 1 says Ms. Bloo. How the names are
spoken **awaits the owner's confirmation**, so nothing is recorded.

### 9.7 Still missing

- **Mr. Bwoo's Point:** Idle stands in, labelled.
- **Narration:** all 60 lines, waiting on the voice (D3) and the
  pronunciation of the names.
- **Sound effects.**

The Chibis concept videos are not used.

### 9.8 Review package

`C:\Users\uttam\Downloads\ISeeCode-KM1-preview-review\km1-bloo-integration\`:

| Folder | Contents |
|---|---|
| `1-side-by-side/` | Mr. Bwoo, Ms. Bloo resting and Ms. Bloo greeting, on warm off-white, milky white and dark charcoal; one copy with the shared head and foot lines |
| `2-board/` | The live board, resting and greeting, Light, Dark and high contrast (Light and Dark); a 390 px phone; 640 × 360 (200% zoom) |
| `3-reduced-motion/` | Both characters as stills, resting and greeting |
| `4-edge-closeups/` | Glasses, hair, the waving hand and the shoes at 4×, on dark and light |
| `5-recording/` | 55 s at real speed: Ms. Bloo appears, the guide's right plan (she waves back), the early wave (she doesn't), then the child's right plan |
| `6-friend-clips/` | Her resting and greeting clips playing beside his Idle and Wave, on five backgrounds (MP4) |
| `README.txt` | Sources, checksums, trims, sizes, scale settings, remaining assets |
| `KM1-RECORDING-LIST.md` | The updated narration inventory |

### 9.9 For the owner's review

1. **Her greeting's first frame:** her hand starts at her chest (9.2).
2. **Facing:** she faces the viewer, not Mr. Bwoo, and isn't mirrored.
3. **Proportions:** her head is narrower than his (9.4).
4. **The labels:** she partly covers the "Home" label, as Mr. Bwoo
   covers "Start".
5. **Pronunciation of "Mr. Bwoo" and "Ms. Bloo",** before any recording.
