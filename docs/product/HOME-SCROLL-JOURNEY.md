# HOME-SCROLL-JOURNEY — Home as a journey through the owner's footage

Status: **revised and implemented as a bounded checkpoint, awaiting owner
review; not owner-approved, not merged or deployed.** Sources: the owner's
brief "HOME-SCROLL-JOURNEY — immersive homepage redesign" (the revision:
stop-to-stop transitions, the eye as the Modes interface, How it works as
steps along the strands, lessons around the brain), its four screenshots,
and the supplied video `gemini_generated_video_aa28d5dc.mp4` (with an
ezgif frame export, `ezgif-6eb009e71b324a81-jpg.zip`, looked at but not
used: every derivative is made from the video itself). The first version
of this checkpoint (commit `8790339`) scrubbed the footage with ordinary
scrolling; the revision replaces that with stops. Replaces
HOME-COMPANION's travelling mascot on Home.

Of the four screenshots, the second (the eye with its controls shifted to
the right, red, inside the larger blue area) and the third (the edge-on
eye with its strands) were used as described; the fourth and fifth images
were the same picture (the brain with blue boxes for lesson topics). No
separate hero screenshot was received; the hero follows the brief's text
(the spectacles at the right, the introduction at the left).

## 1. The footage, as supplied

Checked with ffprobe (the owner's own build, `ffmpeg-N-123074-g4e32fb4c2a`,
installed with winget; no tool was downloaded for this):

| Property | Measured |
| --- | --- |
| Video | H.264 High, yuv420p, **1280 × 720**, **24/1 fps**, **10.000 s** |
| Frames | `nb_frames` 240; **240 decoded** (`-count_frames`) |
| Audio | AAC LC, 48 kHz stereo, 10.005 s (removed from every derivative) |
| File | 2,328,400 bytes, SHA-256 `e700192aed1134bffa5fb2a6361fb2de1f263635f88c37e1cccc159edf1ede10` |

Kept unchanged as the source: `assets/source/home-journey-original.mp4`
(same SHA-256; not loaded by the app).

What it shows, as the brief says: spectacles fall and settle; the camera
approaches a lens; an abstract eye; sideways movement along flexible
strands; arrival at a brain. Accepted source limitations (not corrected,
no masks, interpolation or distortion): the eye shows in the lens
earlier than ideal (from about frame 44), and the brain is anatomical.

## 2. Inspected timeline and stop frames

Contact sheets (every frame, and every sixth from 84), the mean absolute
difference between neighbouring frames (greyscale, 320 × 180, 0–255) and
the position of the objects in candidate frames (dark-pixel extents on a
320 × 180 greyscale copy) gave these boundaries and stops. They live in
one place, `ui/js/views/journey/timeline.js` (`SCENES`, `ARRIVAL`,
`PLACES`, `ANCHORS`, `VIEWS`, `PACE`), and nowhere in event handlers.

| Frames | Scene | Evidence |
| --- | --- | --- |
| 0–19 | Fall and bounce | Differences 2.1–3.6 per frame, falling to 0.73 at 19 → 20 |
| 20–31 | Settled, still | 20 → 21: 0.093; frames 21–31 within 0.36 of frame 20 |
| 32–73 | Camera approaches the lens and passes through it | Differences rise from 0.58 (32) to 23.8 (59) |
| 74–103 | Abstract eye, facing the camera, centred; steady from 84 | 0.70–0.91 per frame from 84 to 103 |
| 104–125 | The eye turns side-on; the strands grow from it | |
| 126–165 | Sideways along the strands; the eye leaves the left edge at about 152 | |
| 166–239 | The brain enters at the right (166) and settles from about 225 | 0.25–0.55 per frame from 225 |

| Stop | Frame | Why this frame | Where things are (fraction of the frame) |
| --- | --- | --- | --- |
| Hero | **20** | First settled frame | Spectacles x 0.46–0.88, y 0.58–0.82: right of the text |
| Modes | **96** | Eye steady and facing forward, centred | Eye outline x 0.27–0.73, y 0.26–0.69; pupil radius 0.07 of the height |
| Write | **130** | The edge-on eye with the strands just leaving it (as in the owner's third screenshot) | Eye x 0.20–0.29; strands to x 0.92, y 0.24–0.72 |
| Understand | **146** | Halfway along: the eye leaving the left edge | Strands across the frame |
| Run | **160** | Strands only, converging towards the brain (which enters at 166) | Strands across the frame |
| Lessons | **239** | The settled brain, the last frame | Brain x 0.55–0.88, y 0.33–0.80; strands entering from the left |

Accepted source limitations (not corrected; no masks, interpolation,
extra frames or distortion): the eye shows in the lens earlier than ideal
(from about frame 44); the brain is anatomical; the footage is light only
(see Dark, section 6); the strands occupy most of the frame's height at
the step frames, so the step panel sits under them and overlaps their
lower edge on shorter windows.

## 3. Playback: a prototype, then a choice

`prototypes/scroll-journey/` (not linked from the app) plays the same
footage both ways, scrubbed by native scrolling (`?mode=frames` or
`?mode=video`), and `window.bench()` measures them in the browser it runs
in. Candidates were encoded from the source:

| Candidate | Bytes | Notes |
| --- | --- | --- |
| **WebP frames, 1280 × 720, quality 72** | **2,055,430** (240 files, largest 11,236) | SSIM Y 0.9922, PSNR Y 43.68 dB against lossless frames |
| WebP frames, 1280 × 720, quality 62 | 1,852,190 | SSIM Y 0.9914 |
| WebP frames, 960 × 540, quality 72 | 1,401,914 | below the source's resolution |
| WebP frames, 960 × 540, quality 62 | 1,261,604 | |
| VP9 WebM, keyframe every frame | 3,262,630 | |
| VP9 WebM, keyframe every 6 frames (CRF 34) | 842,714 | the prototype's video |

Measured by `bench()` in headless Playwright on this machine (WSL2, Linux,
software rendering), 1440 × 900, device pixel ratio 1. Firefox reports
times to whole milliseconds.

| | Chromium 156 (headless shell) | Firefox 157 |
| --- | --- | --- |
| Download, all 240 frames (local server) | 325–341 ms | 431 ms |
| Decode one frame (`createImageBitmap`), median / p95 / max | 6.7–6.9 / 8.6–8.8 / 10.2–11.5 ms | 6 / 9 / 10 ms |
| Redraw a decoded frame | 0–0.1 ms | 3–5 ms |
| Video seek to a frame (seeked + next video frame), forward, median / p95 / max | 22.7–25 / 28–36 / 43 ms | 24 / 41 / 43 ms |
| Video seek backward | 25.6–25.7 / 28 / 42–43 ms | 23 / 41 / 42 ms |
| Video seek, 40 random jumps | 24–26 / 30 / 31–42 ms | 24 / 42 / 42 ms |
| Wrong frame shown after a seek (519 seeks) | 0 | 0 |

**Choice: the frame sequence** (kept for the revision). Both ways were
frame-accurate here, but a seek takes 23–26 ms (up to 43) and seeks must
run one after another, so a fast transition (up to 130 footage frames a
second) would queue behind them; a decoded frame redraws at once and an
undecoded one decodes in under 12 ms, with no queue. The cost is 2.06 MB
instead of 0.84 MB. All 240 of the source's frames are kept (no measured
reason to drop any), at the source's own 1280 × 720.

## 4. Interaction: stops and transitions

No library: the brief's GSAP "animated sections" reference was used for
behaviour only. GSAP's Observer would have given wheel and touch
direction detection, but the rest (stops, steps, footage, focus, history)
is this page's own, the gesture rule fits in 60 lines
(`createGestureReader`) and the app has no build step or dependencies at
runtime, so nothing was added.

**The stage.** Home's first screen is the stage (`.journey-frame`, the
window's height; the header lies over it in Light). On it, one stop at a
time: the stop being shown is visible and usable, the others are hidden
and `inert`. After the stage the page continues normally: Languages, then
the footer.

**Moving.**

- A gesture is a run of wheel movement in one direction without a pause
  over 180 ms (a touchpad flick and its momentum are one gesture); a
  change of direction is a new one. It counts once it has moved 40 px
  (one mouse-wheel notch is about 100), and **moves one stop at most**.
  A swipe counts after 40 px, once per touch. Keys: Page Down / Up, Arrow
  Down / Up, Space / Shift+Space; Arrow Left / Right move between the
  steps. Keys keep their own meaning in the mode choices (a radio group),
  the language slider, fields and dialogs.
- Once started, a transition **plays to its stop by itself** and holds.
  Pace (`PACE`): 60 footage frames a second, at least 0.55 s and at most
  1.5 s (hero → Modes 1.27 s; Modes → Write 0.57 s; step to step 0.55 s;
  Run → Lessons 1.32 s); eased in and out from rest.
- **Latest intent, no queue.** A gesture during a transition starts a new
  transition from the frame on show (eased out, so it keeps speed): the
  same way goes on to the stop after the one it was heading for; the
  **opposite way reverses at once** towards the stop before. However many
  gestures arrive, there is one destination.
- Down: hero → Modes → Write; **from any step straight on to Lessons**, a
  swift pass along the rest of the strands (130 frames a second, at most
  0.95 s; the step panel fades and blurs slightly while it moves); from
  Lessons the page scrolls on, normally. Up: **Lessons → Run** (the
  nearest step, by the same strands in reverse: predictable, and Previous
  then reaches the other steps); from any step → Modes; Modes → hero.
- Steps: Previous (unavailable at Write: `aria-disabled`, so focus stays
  on it) and Next; "Step n of 3"; at Run, Next reads **Continue to
  Lessons** and plays the rest of the journey at the normal pace. Nothing
  advances by itself.
- **No scroll lock.** The journey only holds back the scroll of a gesture
  it is using (while the stage fills the window). From Lessons a scroll
  down is ordinary scrolling to Languages and the footer; scrolling back
  to the top stops there, and a *new* gesture up returns to Run. Nothing
  above the hero. Buttons and links work during transitions.
- **Section buttons** at the right edge (a dot per stop, its name on
  hover and focus; the current one marked `aria-current`) and a **cue** at
  the bottom right that does what a scroll would ("Scroll to explore",
  "Scroll for how it works", "Scroll to continue to Lessons", "Scroll for
  languages"). A section button next door plays the footage; further away
  it goes straight there. The header and footer **Modes** links go
  straight to the eye from any view (no transitions on the way) and focus
  its heading; Workspace, Lessons and Help keep their destinations.
- **Arrival.** Once per visit (this tab's session), entering Home at the
  top plays frames 0–20 at 24 fps (0.83 s) as soon as they have
  downloaded (at most 1.2 s; otherwise the settled frame), then holds
  frame 20. The heading, header and actions work from the first frame. A
  gesture during the fall moves on to Modes from the frame on show (never
  back, never replaying); returning to the hero shows the settled frame.
- **Focus.** Focus inside a stop that leaves moves to the new stop's
  heading (so it is never on hidden content); otherwise it stays where it
  is. A polite status message names the stop reached (once per stop, not
  per frame). Tab order: header, the stop on show, the section buttons
  and Skip animation, the cue, then Languages and the footer. Nothing
  traps focus.
- **History.** Home's stop and scroll position are kept on its history
  entry: Back and Forward return straight to them (no arrival, no
  transition); the logo is a new visit to the hero.

## 5. The stops

Composition: the footage covers the stage at its own aspect ratio (never
stretched, never with an open edge; unit-tested at six window shapes),
centred; the eye is placed a little above the middle. Controls are placed
from the objects' measured positions, scaled to the current stage
(`ANCHORS` → CSS variables `--eye-*`, `--strands-*`, `--brain-*`), and
recomputed on resize.

- **Hero (20).** "Make sense of the code you write.", "See what each line
  means, then try it yourself.", Start coding, Browse lessons, Skip
  animation; the settled spectacles at the right.
- **Modes, the eye (96), centred.** The heading and its sentence at the
  top left. Normal above the eye, Kiddy and Pro at its left and right
  corners, **Details** in the pupil, the selected mode's description
  under the eye joined to it by a short line (a compact panel, its points
  in a row). Radio buttons (`role="radio"`, arrow keys, visible focus);
  Normal selected first; nothing turns or selects itself. Copy checked
  against the app: Normal — Available (Plain-English explanations; Run
  Python, JavaScript and C#, from the language registry; Lessons and work
  saved in this browser; Open workspace); Kiddy — In development (Planned
  guided activities, visual learning, voice support; no buttons); Pro —
  Concept (Proposed deeper explanations, advanced workflows; no buttons).
  Details takes focus to the description. Tested at 1400 × 900,
  1280 × 720, 1920 × 1080 and 1024 × 700: positions around the eye, sizes
  of at least 24 px, inside the stage, clear of the heading.
- **How it works, the strands (130, 146, 160).** The heading and "Three
  steps. Use the arrows to explore them, or scroll on to Lessons." above
  the strands; one step at a time in a translucent panel under them, with
  its capture of the real workspace beside it (the existing HOME-COMPANION
  captures, `age = 5` / `print(age)`, current UI, no personal data) and the
  step controls. Copy: Write — Start small, or try an example from
  Lessons. Understand — Read what the parts mean and how they fit
  together. Run — Run supported code, inspect the output and try a change.
  Captions keep an explanation of the source apart from the output of an
  actual run; C++ is never said to run; nothing suggests runtime tracing.
  On windows under 760 px high the captures are smaller and their
  captions visually hidden (the alternative text and the step say what
  they show).
- **Lessons, the brain (239).** At the left, over a soft wash of the
  stage colour: "Start with one idea.", the owner's paragraph, the
  selected lesson's preview, Browse lessons. Around the brain, with short
  lines to it: five real lessons from the lesson list (Code structure,
  Variables, Conditions, Loops, Functions; their names come from
  `LESSON_SEQUENCE`). Selecting one (a toggle button, `aria-pressed`)
  shows its one-sentence summary and an example taken from its Python
  lesson; Variables is selected first, with `age = 5` drawn by the
  lessons' own figure renderer and "age is a name. This line makes it
  refer to the number 5." Tested: the topics overlap neither each other
  nor the text.
- **Languages, after the journey.** A quiet reading interval in the
  ordinary page after Lessons, so the visual journey stays eye → strands →
  brain without an unrelated scene in between, and the four choices are
  reached by the first ordinary scroll: the owner's sentence, Python,
  JavaScript, C# — Explain + Run; C++ — Explain only, with logos; choosing
  one uses the existing safeguards (an empty document takes the language;
  code is never replaced; the document limit is respected).
- **Footer** (unchanged): the official logo, Product (Workspace, Lessons,
  Modes, Help, Settings), Information (About ISeeCode, Privacy, Terms of
  use), the confirmed contact links, and "© 2026 ISeeCode" (wording still
  pending the owner).

## 6. Visual treatment and themes

Light: the footage's own warm off-white (`#E7E1D7`), navy-charcoal text
(`#1F2A37`), teal only for primary actions and the selected choice;
serif headings and prose (the site's existing type), sans-serif controls.
The header lies over the stage without a background.

**Dark: a framed light stage.** The footage is light only; it is never
inverted, filtered or made to look transparent. In Dark the stage is a
light panel with rounded corners under the dark header, a 12 px dark
margin around it, and everything on it uses the light palette (text,
buttons, code colours, the light workspace captures), so the composition
is the same as in Light; the page around it, Languages and the footer are
dark. It reads as a lit window in a dark page rather than as a mistake,
but it is a large light area: **footage made for a dark scene would be
the better answer**, and that is the owner's call. A change of theme on
Home applies at once.

## 7. Playback, loading and memory

- **Derivatives:** unchanged from the first version:
  `assets/home/journey/000.webp` … `239.webp`, 1280 × 720, WebP quality 72,
  **2,055,430 bytes** in all (largest 11,236), no audio, made by
  `scripts/home-journey-frames.sh`; the original MP4 is kept unchanged in
  `assets/source/` and never loaded by the app.
- **Order:** the arrival's frames (0–20) first, then the stop frames (96,
  130, 146, 160, 239), then the rest nearest to where the visitor is
  (ahead first), **at most 4 requests at a time**, each once (tested).
- **Decoded memory:** at most 8 decoded frames, plus the one on screen,
  plus 3 being decoded (≈ 44 MB at most); furthest released first;
  everything released on leaving Home (unit-tested).
- **Fast transitions:** frames are decoded ahead at the transition's own
  stride (a swift pass moves about 2 footage frames per drawn frame), and
  a frame not decoded in time is replaced by the nearest decoded one on
  the way, so the footage keeps moving; while nothing newer is available
  the last frame stays (never a blank stage).
- **Drawing:** one opaque canvas, redrawn only when the frame or the
  stage size changes, at most at the footage's own resolution.
- **Measured** (headless, this machine: WSL2, software rendering,
  1440 × 900, frames already downloaded; time from the gesture to the
  stop's frame drawn, and the gap between drawn frames):

  | Transition | Chromium | Firefox |
  | --- | --- | --- |
  | Hero → Modes (76 frames) | 1.24 s, 60 drawn, gaps median 16.7 / max 50 ms | 1.23 s, 59 drawn, 17 / 50 ms |
  | Modes → Write (34) | 0.54 s, 26 drawn, 16.7 / 33 ms | 0.54 s, 26 drawn, 17 / 34 ms |
  | Write → Understand, arrow (16) | 0.53 s, 16 drawn, 33 / 50 ms | 0.55 s, 16 drawn, 33 / 51 ms |
  | Understand → Lessons, swift (93) | 0.69 s, 38 drawn, 16.7 / 33 ms | 0.69 s, 38 drawn, 17 / 32 ms |
  | Lessons → Run, reverse (79) | 1.28 s, 63 drawn, 16.7 / 50 ms | 1.27 s, 63 drawn, 17 / 51 ms |

  Gaps of 33–50 ms are the footage itself: near the ends of an eased
  transition it moves less than one frame per screen refresh. Before the
  stride and nearest-frame change the swift pass held one frame for
  about 230–250 ms; that is what the change fixed. These are not figures
  for the owner's desktop or any real device.

## 8. Still pages, accessibility and fallbacks

The still page (`<html data-home-mode="still">`) has the same content as
ordinary stacked sections, each with its scene's still picture (frames
20, 96, 146, 239; decorative, empty alt, lazy): all three steps at once
(no step controls), the mode choices as a plain list, the lesson topics
as a row of buttons. Nothing is inert there. It is used for:

- reduced motion (system or Settings; the fall never plays);
- **Skip animation** (in the hero, and with the section buttons at every
  other stop; for this session; then "Play animation" in the hero);
- windows under **64 × 40 rem** (1024 × 640 at normal text size; raised
  from 36 rem so the description under the eye fits), which also covers
  narrow and short windows, browser zoom and enlarged text; a 390 px
  phone gets the stacked page;
- footage that fails to load or decode: a picture that can't load is
  hidden, never shown broken. Slow footage: text and controls work at
  once, a gesture still moves on, and the stop arrives when its frame does.

boot.js chooses the layout before the first paint. Changing between the
layouts (resize, Settings, Skip) keeps the stop being read.

## 9. Lifecycle and integration

The journey runs only on Home: `mount()` once (returning doesn't add a
second; tested by drawing each frame once per transition), `unmount()`
removes every listener (wheel, touch, keys, resize, visibility) and
observer, cancels the animation and pending downloads, and releases
decoded frames. A hidden tab stops drawing and downloading; a transition
under way finishes on its stop. Home loads no execution runtime and none
of the companion. Drafts, documents, lessons, saved work and running
programs are untouched (existing suites).

## 10. Verification

Automated: `Tests/unit/journey-timeline.test.mjs` (9: footage and scenes;
stops in order; down/up rules; step arrows; transition times and easing;
gestures — one move per flick with momentum, pauses and reversals, page-
owned gestures; wheel units; covering at six window shapes; anchors) and
`Tests/unit/journey-frames.test.mjs` (5). `Tests/e2e/home-journey.spec.mjs`
(44 tests in Chromium, 43 in Firefox where the touch test is skipped):
arrival once and held, not replayed; a scroll during the fall; reduced
motion; one scroll → one stop, held, page not scrolled, other stops
inert; a touchpad flick moves one stop; reversal mid-transition; repeated
scrolls without a queue; upward Lessons → Run → Modes → hero; links during
transitions; the step arrows, Previous unavailable, Continue to Lessons,
focus moving to the new heading; a swift scroll to Lessons from each step;
the panel fading while moving; Languages and footer after Lessons and the
hand-back at the top; the cue; keys; Tab order with nothing hidden
focusable; the Modes link from another view and from Lessons, and the
section buttons; a touch swipe (Chromium); the eye controls at four
window sizes; mode choice, status and Details; lesson topics clear of
each other and of the text, lines to the brain, previews and Browse
lessons; Skip and Play animation; reduced motion; failed and slow
footage; narrow, short and enlarged-text windows; resizing across the
threshold; download order with each frame once and no runtime; leaving
and returning; Back and Forward to a stop and to the footer; a hidden
tab; the `/ISeeCode-VI/` subpath; Light and Dark; the playback prototype.
`home.spec.mjs` was updated for the new order and markup, and
`preferences.test.mjs` for the 40 rem height.

Full-suite results are in the HOME-SCROLL-JOURNEY (revised) row of
[IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md).

Review package (not in the repository), Chromium, 1440 × 900, Light and
Dark: hero; eye with Normal, Kiddy and Pro; Write; Understand; Run;
Lessons (Variables, and Loops selected); Languages; footer; a 390 px
phone and reduced motion (full pages); and a 24-second recording
(1280 × 720, Light): hero → Modes → Write, the steps by their arrows and
back, a scroll from Understand straight to Lessons, and back up to the
hero, in `C:\Users\uttam\Downloads\ISeeCode-HOME-SCROLL-JOURNEY-revised-review\`
(webm and mp4).

**Not done:** a real touchpad and a real touch screen (wheel and touch
events are synthesised; real touchpad momentum varies by device and
system), real browser zoom (window size and root text size stand in), a
screen reader, WebKit/Safari, a real slow network, timing on the owner's
desktop or a GPU.

## 11. For the owner

- Feel: the gesture rule (180 ms pause, 40 px) and the pace (60 frames a
  second, 0.55–1.5 s) are first settings, tuned on synthetic input; please
  try them with your own touchpad and mouse. Both are single numbers in
  `timeline.js`.
- Up from Lessons stops at Run (step 3), not Write.
- Dark mode: keep the framed light stage, or supply footage for a dark
  scene.
- Windows shorter than 640 px (for example a 1280 × 720 screen with the
  browser's own bars) get the still page.
- The source limitations in section 2 remain.
- The copyright line "© 2026 ISeeCode" still needs your wording.
