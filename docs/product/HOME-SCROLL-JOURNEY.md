# HOME-SCROLL-JOURNEY — Home as a journey through the owner's footage

Status: **HOME-JOURNEY revision implemented as a bounded checkpoint,
awaiting owner review; not owner-approved, not merged or deployed.**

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
  and pointer reaction (5 / 14 / 10 px), and the gesture and pace
  settings are single numbers in `timeline.js`; please try them on your
  own touchpad and mouse.
- Dark mode: keep the framed light stage, or supply footage for a dark
  scene.
- Windows shorter than 640 px get the still page.
- The copyright line "© 2026 ISeeCode" still needs your wording.
