# HOME-SCROLL-JOURNEY — Home as a journey through the owner's footage

Status: **HOME-JOURNEY composition corrections implemented as a bounded
checkpoint, awaiting owner review; not owner-approved, not merged or
deployed.**

History: the first version (commit `8790339`) scrubbed the footage with
ordinary scrolling; the revision (`c789ad9`) introduced stops (the eye
as Modes, steps along the strands, lessons around the brain). **This
revision (HOME-JOURNEY: "exact frame timing, component redesign and
interactive effects")** follows the owner's five annotated screenshots and
exact frame schedule: the owner's stop frames; one shared, much larger
heading style; one hero action; mode circles orbiting the eye that open
into the pupil; How it works as one step at a time with a real code
example; lessons and languages floating round the brain; no standalone
Languages section, Skip animation link or scroll captions; the footer
directly after Lessons. It replaces HOME-COMPANION's travelling mascot.
**The composition corrections that follow it** (HOME-JOURNEY:
"composition corrections and animation polish", from four more annotated
screenshots; section 5a) move and enlarge the hero's text and align its
button left, move the eye and its whole interface to the right, bring the
How it works card in through a slit, and restore grey connectors between
the brain and its bubbles, with more real topics and a few decorative
symbols. The frame schedule is unchanged. That brief's hero screenshot
was not attached (the brain screenshot arrived twice), so the hero
follows its text.

Sources: the owner's briefs, the annotated screenshots (red: remove;
blue: placement; green: the corridor for the step; yellow: the Lessons
text to keep; the annotations themselves never appear), and the supplied
video `gemini_generated_video_aa28d5dc.mp4` (every derivative is made
from the video itself). The fifth screenshot arrived twice; there was no
separate hero screenshot, so the hero follows the brief's text.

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

**Stop frames: the owner's schedule (HOME-JOURNEY).** The owner gave
the frames in one-based numbers (frame 1 is `000.webp`). They are kept
as given in `STOP_FRAMES` and converted once to zero-based indices
(`toIndex`) in `timeline.js`; nothing else uses one-based numbers. Each
held frame was checked against the source files (contact sheet of the
frames either side of every stop).

| Purpose | Frames (one-based) | Index (zero-based) | File |
| --- | --- | --- | --- |
| Opening fall and landing | 1–22 | 0–21 | `000`–`021` |
| **Hero** | **23** | 22 | `022.webp` — spectacles settled at the right |
| Hero → Modes | 24–95 | 23–94 | |
| **Modes** | **96** | 95 | `095.webp` — the eye, facing forward, centred |
| Modes → How it works | 97–140 | 96–139 | |
| **Write** | **141** | 140 | `140.webp` — edge-on eye at the left edge, strands across |
| **Understand** | **151** | 150 | `150.webp` — the eye leaving the left edge |
| **Run** | **161** | 160 | `160.webp` — strands only |
| How it works → Lessons | 162–239 | 161–238 | |
| **Lessons** | **240** | 239 | `239.webp` — the settled brain, the last frame |

Every transition ends on the stop's exact frame, which is then held (the
arrival plays 1–22 and settles on 23). All 240 source frames are kept.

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
and `inert`. After the stage the page continues normally to the footer
(no Languages section in between).

**Moving.**

- A gesture is a run of wheel movement in one direction without a pause
  over 180 ms (a touchpad flick and its momentum are one gesture); a
  change of direction is a new one. It counts once it has moved 40 px
  (one mouse-wheel notch is about 100), and **moves one stop at most**.
  A swipe counts after 40 px, once per touch. Keys: Page Down / Up, Arrow
  Down / Up, Space / Shift+Space; Arrow Left / Right move between the
  steps. Keys keep their own meaning in fields and dialogs; Enter and
  Space activate the mode circles and bubbles.
- Once started, a transition **plays to its stop by itself** and holds.
  Pace (`PACE`): 60 footage frames a second, at least 0.55 s and at most
  1.5 s (hero → Modes 1.22 s; Modes → Write 0.75 s; step to step 0.55 s;
  Run → Lessons 1.32 s); eased in and out from rest.
- **Content follows the footage** (`CONTENT`): the artwork never fades;
  the HTML of the stop being left fades out in 160 ms as travel begins,
  and the destination's fades in (300 ms, with a 6 px rise) over the end
  of the transition, finishing as the frame settles. A reversal or
  interruption re-targets the same way, so no stale panel, pupil or
  bubble stays over the wrong scene. Steps of How it works fade while the
  strands move; their buttons stay.
- **Latest intent, no queue.** A gesture during a transition starts a new
  transition from the frame on show (eased out, so it keeps speed): the
  same way goes on to the stop after the one it was heading for; the
  **opposite way reverses at once** towards the stop before. However many
  gestures arrive, there is one destination.
- Down: hero → Modes → Write; **from any step straight on to Lessons**, a
  swift pass along the rest of the strands (130 frames a second, at most
  0.95 s; the step fades while it moves); from
  Lessons the page scrolls on, normally. Up: **Lessons → Run** (the
  nearest step, by the same strands in reverse: predictable, and Previous
  then reaches the other steps); from any step → Modes; Modes → hero.
- Steps: Back (unavailable at Write: `aria-disabled`, so focus stays
  on it) and Next; "Step n of 3"; at Run, Next reads **Continue to
  Lessons** and plays the rest of the strands as a scroll would (swift).
  Nothing advances by itself.
- **No scroll lock.** The journey only holds back the scroll of a gesture
  it is using (while the stage fills the window). From Lessons a scroll
  down is ordinary scrolling to the footer; scrolling back
  to the top stops there, and a *new* gesture up returns to Run. Nothing
  above the hero. Buttons and links work during transitions.
- **Section dots** at the right edge (a dot per stop, its name on hover
  and focus; the current one marked `aria-current`). There is no Skip
  animation link and no scroll caption (removed by the owner); the
  animation preference is Settings > Motion, reached from the header's
  settings button, and the system's reduced-motion setting is honoured
  automatically. A section dot next door plays the footage; further away
  it goes straight there. The header and footer **Modes** links go
  straight to the eye from any view (no transitions on the way) and focus
  its heading; Workspace, Lessons and Help keep their destinations.
- **Arrival.** Once per visit (this tab's session), entering Home at the
  top plays frames 1–22 at 24 fps (0.92 s) as soon as they have
  downloaded (at most 1.2 s; otherwise frame 23 at once), then holds
  frame 23. The heading, header and actions work from the first frame. A
  gesture during the fall moves on to Modes from the frame on show (never
  back, never replaying); returning to the hero shows the settled frame.
- **Focus.** Focus inside a stop that leaves moves to the new stop's
  heading (so it is never on hidden content); otherwise it stays where it
  is. A polite status message names the stop reached (once per stop, not
  per frame). Tab order: header, the stop on show, the section dots,
  then the footer. Nothing traps focus.
- **History.** Home's stop and scroll position are kept on its history
  entry: Back and Forward return straight to them (no arrival, no
  transition); the logo is a new visit to the hero.

## 5. The stops

Composition: the footage covers the stage at its own aspect ratio (never
stretched, never with an open edge; unit-tested at six window shapes),
centred. Controls are placed from the objects' measured positions, scaled
to the current stage (`ANCHORS` → CSS variables `--eye-*`, `--strands-*`,
`--brain-*`, and the same numbers passed to homeView.js for the orbit and
the bubbles), recomputed on resize, zoom and enlarged text. The footage is
never pushed into a column to avoid overlap.

**Shared heading.** Hero, Modes and How it works share one serif heading
style (`.home-title`): `clamp(2.5rem, 1rem + 3.6vw, 4.4rem)`, line height
1.04, balanced wrapping within 11 characters, and on the stage held to its
column with container units (`min(size, 19cqi)`) so it never runs into the
artwork; Lessons uses the same style at 0.85. Real font sizes, never
`transform: scale()`.

- **Hero (frame 23).** "Make sense of the code you write." (about 68 px at
  1440 × 900, three lines), "See what each line means, then try it
  yourself.", and one action, **Start coding** (centred label, 48 px
  high, centred under the text group; opens the workspace as before).
  Browse lessons, the large Skip animation link and "Scroll to explore"
  are gone from the hero.
- **Modes (frame 96): circles orbiting the eye.** "Choose how you learn"
  and the owner's paragraph at the left; their column ends before the
  circles' widest reach. Three circular buttons — **Normal, Kid, Pro**
  (Kid keeps the internal id `kiddy`) — sit 120° apart on a circle round
  the pupil (1.2 eye half-heights; Normal at the top, Kid lower left, Pro
  lower right, as marked in blue) and turn very slowly (one turn in two
  minutes) with their labels upright (translation only). They hold still
  under the pointer or keyboard focus, and only move while Modes is held,
  the tab is visible and the page is the journey. **Choosing one** turns
  the set the short way until it is at the top centre of the eye (0.52 s),
  then a surface opens from that circle into the pupil (0.42 s) and the
  mode's title, a short description and its action fade in inside the
  pupil's circle. Choosing another closes the description and repeats
  from where the set is; rapid choices cancel what an earlier one still
  had to do (one description, never stacked). The chosen circle has
  `aria-expanded="true"` (`aria-controls` the pupil region) and keeps
  focus. Scrolling away closes the pupil at once and leaves the scene at
  rest for the next visit. No status badges.
  **What exists:** only Normal is implemented. Normal — "Plain-English
  explanations of each line, short lessons, and running Python,
  JavaScript and C#." → **Open workspace**. Kid — "Short, playful steps
  for younger learners. Kid mode isn't built yet; the current workspace
  is open to everyone." → **Open current workspace**. Pro — "Deeper
  explanations for confident coders. Pro mode isn't built yet; …" →
  **Open current workspace**. Neither is presented as a working mode; no
  voice, guided activities or advanced workflows are claimed.
- **How it works (frames 141, 151, 161).** "How it works" and the owner's
  paragraph in the upper right; one step at a time in the corridor the
  strands leave free in the middle (a restrained translucent panel, left
  of the heading's column): title, two sentences, the same selectable
  Python example (`age = 5` / `print(age)`, HTML coloured with the
  editor's roles), one closing sentence, then Back · Step n of 3 · Next.
  Write — the example. Understand — the example and its parts: `age`
  Name, `=` Assignment, `5` Number (a literal), `print(age)` displays the
  value `age` refers to (never "equals"). Run — the example and an output
  box labelled "Output — An example; nothing has run." showing `5`, and
  "Change 5 to 6, and this example will display 6 when run again." No
  screenshots; nothing is executed or downloaded for it. Next: 141 → 151
  → 161 → Continue to Lessons (240); Back the other way; a scroll at any
  step goes straight to Lessons.
- **Lessons (frame 240): ideas round the brain.** At the left only "Start
  with one idea.", the owner's paragraph and a compact Browse lessons.
  The old topic heading, description, `age = 5` figure and preview
  switching are gone. Round the brain float the **eight real lessons**
  (`LESSON_SEQUENCE`, names in the selected language — C# says
  "Methods") and the **four languages** (approved logos; Python,
  JavaScript, C#: Explain + Run; C++: Explain only, in each button's text
  and shown beside the logo on hover and focus). Twelve fixed slots
  (`BRAIN_SLOTS`, in the brain's half-sizes) are spaced so no two bubbles
  can touch; eight are shown at a time; **every 3 s** the one shown longest
  fades out (380 ms, slight scale) and 450 ms later the one hidden longest
  fades in, so every lesson and language comes round. Shown bubbles float
  5 px round their slots; when the pointer arrives at the brain the
  nearby ones start away (up to 14 px, easing back over 0.7 s), then lean
  softly towards it (up to 10 px); all movement is capped at 24 px. A
  bubble under the pointer or focused **stops moving and is never
  retired**; touch gets no pointer effect. Using the keyboard among them
  shows all twelve, in place and still. A lesson bubble opens **that
  lesson** (the learning panel's own route: Lessons, then the lesson); a
  modified click opens Lessons in a new tab. A language uses the existing
  safe flow (an empty document takes the language; code is never
  replaced; the document limit is respected).
- **Footer** (unchanged), directly after the stage: the official logo,
  Product, Information, the confirmed contact links, "© 2026 ISeeCode"
  (wording pending the owner). Scrolling up from it re-enters the journey
  at Lessons; a new gesture up goes on to Run.

## 5a. Composition corrections (HOME-JOURNEY, second revision)

The frame schedule (23 / 96 / 141 / 151 / 161 / 240, one-based), the
arrival, scroll travel between stops, Next and Back, a scroll from any
step straight to Lessons, reverse navigation, the footer, reduced motion
and the still page are unchanged. Where the earlier sections say
otherwise, this section replaces them.

**Hero.** The headline moves up and widens: its block starts
`clamp(1.75rem, 9vh, 6.5rem)` below the header (not centred vertically),
its column is `min(58rem, 56vw)`, and the heading has its own, larger size
(`--hero-title-size: clamp(2.9rem, 0.9rem + 4.7vw, 6rem)`, held to
`10.5cqi` of its column; 82 px at 1440 × 900, against 68 px for the
shared heading) in two deliberate
lines, "Make sense of" / "the code you write." (two `.title-line` spans;
the accessible name is unchanged), line height 1.02. The caption is
larger (`clamp(1.2rem, 0.85rem + 0.75vw, 1.6rem)`). **Start coding** now
sits at the left edge of the headline and caption (label centred inside;
same workspace action). Tested at four window sizes: below the header, in
the upper quarter, clear of the settled spectacles' measured rectangle
and of the section dots. Real font sizes only.

**Modes: the eye and everything on it, to the right.** The footage itself
moves; nothing is cut out, duplicated or masked, and the source MP4 and
frames are untouched.
- `COMPOSITION.eye` in `timeline.js`: the eye's centre goes to `x` = 0.63
  of the stage's width (the owner's red ellipse is at 0.632), but never so
  far that its right tip comes within `clearRight` = 4.5 % of the width
  of the right edge (the section dots). `eyeShift(width, height)` turns
  that into pixels from the eye's measured anchor, so it holds at any
  window size (tested at seven shapes; the eye's tip ends at 0.86–0.94 of
  the width, so the room rule is a guard none of them needs).
- Each view in `VIEWS` has a `shift` weight (0–1); `placeFrame` adds
  `shift × eyeShift` to the frame's x after covering. Keyframes: 0 at
  frame 83 (zero-based; the spectacles' arm has left the picture by 79),
  1 at 95 (Modes) and still at 101, 0 again at 117 (the eye has turned
  and the strands are growing; the eye is still clear of the left edge).
  Between them it eases with the footage, and being a function of the
  frame it is identical played backwards.
- **The band this opens at the left** is filled in the renderer
  (`journey.js`): the frame's own outermost two columns are drawn out
  across it, row by row. The studio background there is a smooth
  vertical gradient with a horizon, so the band continues it without a
  seam (measured: at the seam neighbouring pixels differ by about 1
  level in 255; across the band each row matches the frame's edge within
  its compression noise, 2–4 levels), and nothing in
  the picture is copied. No scaling was needed, so the eye keeps its size
  and aspect ratio. The test resizes the window at Modes (which clears
  the canvas) and checks the band; with the fill disabled it fails.
- Every overlay uses the same transformed coordinates, because they all
  come from `anchorOnStage(ANCHORS.eye)`, which uses the same view: the
  pupil, the orbit's centre and radius, the circles, the top-centre
  position a chosen circle turns to, the surface opening into the pupil
  and the description. Recalculated on every resize. The heading and
  paragraph stay at the left; their column now ends further right.

**How it works: the card through a slit.** The card (`.how-panel`) sits
inside a presentation area (`.how-slit`) that is clipped at its right
edge only (`clip-path: inset(-6rem 0 -6rem -100vw)`): the slit, between
the card and the heading, `--slit-gap` (`clamp(1rem, 2.2vw, 2.5rem)`)
right of the card. The card is up to 45 rem wide, starting at 20 % of the
stage. A faint 2 px fold of shadow marks the slit only while the card
passes through it. All text, code and controls stay real HTML.
- **Entering** (from Modes, or from anywhere other than a step): the card
  starts beyond the slit, turned away (`rotateY(-42deg)` about its right
  edge in a 1600 px perspective), so a narrow edge appears first; it
  moves left along a slight curve (down 14 px, up 9 px), turning to face
  the front, overshoots by 5 px and 2.5° and settles (`CARD.enterMs`
  860 ms). It starts `CARD.leadMs` (480 ms) before the footage settles at
  Write, so the two arrive together. At rest the animation is removed:
  no transform, sharp text.
- **Between the steps** the card stays where it is, at one size (the
  three steps share one grid cell; the step not shown is hidden with
  `visibility`, so its height still counts). Only the step inside it
  fades while the footage moves ([data-stepping]); nothing replays.
  Rapid clicks replace the transition; one step is ever shown.
- **Leaving for Lessons** (Continue to Lessons, or a scroll down from any
  step): the card goes left, turning the other way about its left edge
  (up to 30°) along a small arc and fading out (`CARD.leaveMs` 520 ms,
  starting with the footage). The heading fades as before. While it
  leaves, the scene stays visible for it (`.is-leaving`) but nothing in
  it takes the pointer or focus (the scene is inert; focus moves to the
  Lessons heading), and once it has gone it is hidden with its scene.
- **Back up to Modes** plays the entrance backwards (back through the
  slit); **returning from Lessons** to Run plays the exit backwards (in
  from the left). A movement interrupted by the opposite one reverses
  from where it is; any other change cancels it. A section dot far away
  (a cut) shows or hides the card at once.
- The heading's column is `min(30rem, 27vw)` and "How it works" keeps to
  one line wherever it fits. In a narrow card (under 34 rem) the step
  buttons sit closer, so Back, the count and Continue to Lessons stay on
  one line inside the card (at 1024 px Continue to Lessons had been cut
  off by the slit).
- Reduced motion and small windows use the still page, where the card is
  an ordinary list of the three steps.

**A fix found on the way.** A frame exactly as tall as the stage (Dark's
framed stage at 1440 × 900 is 1416 × 832) came out 831.999… px tall, so
the covering rule skipped it and the eye's view left a 21 px band at the
top showing an earlier frame (a thin dark line in the Dark review
screenshot). The rule now allows for floating point; a unit test covers
it.

**Lessons: connectors, more topics, symbols.**
- **Slots** (`BRAIN_SLOTS`, 12) now lie on and immediately round the
  brain's silhouette (none further than 1.16 of its half-sizes from its
  centre); floating is 4 px, the start away from the pointer 8 px and the
  lean 6 px (cap 14 px), and no bubble's centre may leave the ellipse
  `bound` = 1.25 round the brain. The pointer reaction stays; hovered or
  focused bubbles hold still and are never retired.
- **Connectors** (`.brain-links`, one SVG behind the bubbles,
  `aria-hidden`, no pointer events): for each shown bubble a thin grey
  stem (`#8d9298`, 1.25 px) from a small circle at the bubble's edge
  (radius 3.5 px; on the pill's edge for a topic, on the circle for a
  language) towards the brain's centre, `stem` = 0.2 of its half-height
  long and never ending further out than `inside` = 0.85 of it. The brain
  end is fixed by the slot; the bubble end is recomputed every frame from
  the same offset that moves the bubble, so it stays attached while
  floating and reacting. Each fades with its bubble. Bubble sizes are
  read when the layout or names change, never on pointer movement.
- **More real topics.** The catalogue has eight lessons; all are in the
  pool, plus nine ideas named in those lessons' own titles, each opening
  its own lesson in the selected language: Expressions, Statements,
  Blocks (Code structure); Keywords, Literals, Operators (Tokens and
  syntax); Comparisons (Conditions); Parameters, Arguments (Functions).
  Their accessible names say which lesson they open ("Comparisons
  (lesson: Conditions)"). No lesson was invented. With the four languages
  that is a pool of 21; eight are shown (two languages, six topics),
  lessons and ideas alternating from the start. Every 3 s the bubble
  shown longest goes and, 450 ms later, the one of its kind hidden
  longest appears at the slot that has been free longest.
- **Symbols**: 📚 🐛 💻 💡, two at a time, in four slots of their own
  (`DECOR_SLOTS`) clear of the bubbles' slots, swapping every other cycle
  and floating gently. They are decoration only (`aria-hidden`, not
  focusable, no pointer events, not styled as buttons, never over a
  bubble) and are left out when the brain is under 200 px half-width.
- Keyboard use among the bubbles still makes them all still and in
  place: the eight lessons and four languages fill the twelve slots (the
  ideas rest hidden; their lessons are all there) and the symbols go.
  The still page lists the eight lessons and four languages only, with
  no connectors or symbols.

**Scene control.** One controller still decides what moves: the hero's
change is layout only; the Modes offset is part of the frame's
placement; the orbit and pupil run only while Modes is held; the card
moves only on arriving at or leaving How it works (`onPlace` now also
passes the transition's duration); the bubbles, connectors and symbols
animate only while Lessons is held. Leaving, a hidden tab and the still
page stop them, cancel stale transitions and remove their listeners as
before.

## 6. Visual treatment and themes

Light: the footage's own warm off-white (`#E7E1D7`), navy-charcoal text
(`#1F2A37`), teal only for primary actions and the selected choice;
serif headings and prose (the site's existing type), sans-serif controls.
The header lies over the stage without a background.

**Dark: a framed light stage.** The footage is light only; it is never
inverted, filtered or made to look transparent. In Dark the stage is a
light panel with rounded corners under the dark header, a 12 px dark
margin around it, and everything on it uses the light palette (text,
buttons, circles, the pupil, code colours, bubbles), so the composition
is the same as in Light; the page around it and the footer are dark. It reads as a lit window in a dark page rather than as a mistake,
but it is a large light area: **footage made for a dark scene would be
the better answer**, and that is the owner's call. A change of theme on
Home applies at once.

## 7. Playback, loading and memory

- **Derivatives:** unchanged from the first version:
  `assets/home/journey/000.webp` … `239.webp`, 1280 × 720, WebP quality 72,
  **2,055,430 bytes** in all (largest 11,236), no audio, made by
  `scripts/home-journey-frames.sh`; the original MP4 is kept unchanged in
  `assets/source/` and never loaded by the app.
- **Order:** the arrival's frames (indices 0–22) first, then the other
  stop frames (95, 140, 150, 160, 239), then the rest nearest to where the visitor is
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
- **Orbit and bubbles:** one `requestAnimationFrame` loop each, running
  only while its scene is held, the page is the journey and the tab is
  visible; transforms and opacity only; the stage's position is read once
  (not per pointer event) and again after a scroll or resize; everything
  stops on leaving the scene or Home.
- **Measured** (HOME-JOURNEY, headless, this machine: WSL2, software
  rendering, 1440 × 900, Light, frames already downloaded; time from the
  gesture to the stop's frame drawn, and the gap between drawn frames):

  | Transition | Chromium | Firefox |
  | --- | --- | --- |
  | Hero → Modes (frames 23 → 96) | 1.19 s, 57 drawn, gaps median 16.7 / max 50 ms | 1.17 s, 58 drawn, 17 / 53 ms |
  | Modes → Write (96 → 141) | 0.76 s, 35 drawn, 16.7 / 50 ms | 0.74 s, 35 drawn, 17 / 48 ms |
  | Write → Understand, Next (141 → 151) | 0.51 s, 10 drawn, 50 / 50 ms | 0.54 s, 10 drawn, 49 / 51 ms |
  | Understand → Lessons, scroll, swift (151 → 240) | 0.69 s, 36 drawn, 16.7 / 33 ms | 0.68 s, 36 drawn, 17 / 35 ms |
  | Lessons → Run, reverse (240 → 161) | 1.31 s, 63 drawn, 16.7 / 50 ms | 1.29 s, 63 drawn, 17 / 51 ms |
  | Lessons held, bubbles moving | 60.5 animation frames a second | 60.5 |

  Gaps of 33–50 ms are the footage itself: near the ends of an eased
  transition (and over the 10 frames between steps) it moves less than
  one frame per screen refresh. These are not figures for the owner's
  desktop or any real device.

## 8. Still pages, accessibility and fallbacks

The still page (`<html data-home-mode="still">`) has the same content as
ordinary stacked sections, each with its scene's still picture (frames
23, 96, 151, 240; decorative, empty alt, lazy): the hero; the three mode
circles in a row, standing still, a choice showing its description at
once below them; all three steps at once (no step buttons); every lesson
and every language as plain buttons and links in two labelled lists; the
footer. Nothing is inert there and nothing depends on chasing an
animation. It is used for:

- reduced motion (the system's setting, or Settings > Motion; the fall
  never plays);
- windows under **64 × 40 rem** (1024 × 640 at normal text size; not
  raised), which also covers narrow and short windows, browser zoom and
  enlarged text; a 390 px phone gets the stacked page (no pointer
  effects, straightforward taps);
- footage that fails to load or decode: a picture that can't load is
  hidden, never shown broken. Slow footage: text and controls work at
  once, a gesture still moves on, and the stop arrives when its frame does.

The session "Skip animation" switch is removed; boot.js ignores the old
session key. boot.js chooses the layout before the first paint; changing
between the layouts (resize, Settings) keeps the stop being read.

## 9. Lifecycle and integration

The journey runs only on Home: `mount()` once (returning doesn't add a
second; tested by drawing each frame once per transition), `unmount()`
removes every listener (wheel, touch, keys, resize, visibility) and
observer, cancels the animation and pending downloads, and releases
decoded frames; the orbit, the bubble cycle and their timers and
listeners stop with it. A hidden tab stops drawing, downloading and the
scenes' movement; a transition under way finishes on its stop. Home loads no execution runtime and none
of the companion. Drafts, documents, lessons, saved work and running
programs are untouched (existing suites).

## 10. Verification

Automated (HOME-JOURNEY): `Tests/unit/journey-timeline.test.mjs` (11:
the owner's one-based schedule and its zero-based indices and files;
footage and scenes; stops in order; down/up rules; step buttons;
transition times and easing; gestures; wheel units; covering at six
window shapes; anchors; the orbit and bubble configuration — 120°
spacing, slow period, slot spacing, capped movement) and
`journey-frames.test.mjs` (5). `Tests/e2e/home-journey.spec.mjs` (in
Chromium and Firefox; the touch test is Chromium only): arrival 1–22 held
on 23 and not replayed; one scroll → one stop with every drawn frame
between the stops (never blank); flick, reversal, no queue, upward
journey; Back/Next on frames 141/151/161 and Continue to Lessons on 240;
a scroll from each step straight to Lessons; content fading out as
travel begins and in as it settles; the footer directly after the stage
and the hand-back at the top; no Skip animation or scroll captions at any
stop; keys (including Enter on a circle); Tab order; the Modes link and
section dots; touch; the circles at four window sizes (on the orbit,
upright, ≥ 44 px, clear of the heading); the orbit moving slowly and
holding still under hover and focus; choosing a mode (top centre, pupil,
honest copy and real actions), rapid switching, reset on scrolling away;
eight bubbles shown, clear of each other and the text, cycling; a
hovered bubble neither leaving nor moving; bounded pointer displacement;
a lesson bubble opening that lesson; a language opening the workspace in
it; keyboard showing all twelve; the still page via Settings > Motion
(all content, circles still); reduced motion; failed and slow footage;
narrow, short and enlarged-text windows; resizing; download order;
leaving and returning; Back/Forward; a hidden tab; the `/ISeeCode-VI/`
subpath; Light and Dark; the prototype. `home.spec.mjs`: the hero's one
centred action and large heading without overflow; the exact copy of
modes, steps (code, parts, example output) and lessons; no Languages
section; the language buttons' safeguards; Kid and Pro honest on the
still page. The broad "no prices" scan was narrowed to currency and
pricing terms (ordinary words are allowed). `accessibility.spec.mjs`
checks Home with a mode open in the pupil.

Full-suite results are in the HOME-JOURNEY row of
[IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md).

Review package (not in the repository), Chromium, 1440 × 900, Light and
Dark: hero; Modes at rest; Normal, Kid and Pro open in the pupil; Write
(141), Understand (151), Run (161); Lessons with the bubbles (and a
language's detail on hover); the footer right after Lessons; a 390 px
phone and reduced motion (full pages, Light); and a 45-second recording
(1280 × 720, Light): landing and hold, hero → Modes, choosing and
switching modes, Modes → Write, Next and Back through the steps, a scroll
from a step straight to Lessons, the bubbles reacting to the pointer and
a lesson opening, Lessons → footer, and the reverse journey to the hero;
in `C:\Users\uttam\Downloads\ISeeCode-HOME-JOURNEY-review\` (webm and
mp4).

**Composition corrections** add to these: `journey-timeline.test.mjs`
(13: the Modes offset at seven window shapes — moved right, clear of the
dots, never stretched, at the owner's 0.632 at the screenshot's
proportions, blended in and out with the frame and only where the band
shows plain background; the card's timings against the transitions; the
slots near the brain and the symbols' slots clear of them; the tighter
movement caps) and a new "composition corrections" group in
`home-journey.spec.mjs`: the hero at four sizes; no seam in the band
after a resize; the card's entrance through the slit, rest without a
transform, the steps inside it at one size, its exit to the left, nothing
left in the pointer's way and focus on the Lessons heading; interrupted
entrance and exit, and rapid Next/Back; connectors attached to every
shown bubble before and during pointer movement, short, grey, ending
inside the brain, bubbles within the brain's region; symbols as
decoration only; an idea opening its own lesson. Existing tests were
updated for the moved eye, the left-aligned button, the larger pool and
the tighter cap.

Review package for the corrections:
`C:\Users\uttam\Downloads\ISeeCode-HOME-JOURNEY-corrections-review\`.

**Not done:** a real touchpad and a real touch screen (events are
synthesised), real browser zoom (window size and root text size stand
in), a screen reader, WebKit/Safari, a real slow network, timing on the
owner's desktop or a GPU.

## 11. For the owner

- Kid and Pro: only Normal exists in the app. Their circles describe the
  intended style, say they aren't built yet, and offer "Open current
  workspace". Decide the wording, or whether to show them before they
  exist.
- Lesson bubbles open the chosen lesson; the app has no per-lesson URL,
  so a modified click (new tab) opens Lessons at its start.
- Removing the Languages section also removed its "Language support"
  link to Help; support is now on each language bubble.
- Feel: the orbit period (2 min a turn), bubble cycle (3 s), floating
  and pointer reaction (4 / 8 / 6 px), the eye's place (`COMPOSITION`),
  the card's timings (`CARD`) and the gesture and pace settings are
  single numbers in `timeline.js`; please try them on your own touchpad
  and mouse.
- The extra topics are ideas named in the lessons' titles, each opening
  its whole lesson (the app has no links to a section within a lesson).
- Dark mode: keep the framed light stage, or supply footage for a dark
  scene.
- Windows shorter than 640 px get the still page.
- The copyright line "© 2026 ISeeCode" still needs your wording.
