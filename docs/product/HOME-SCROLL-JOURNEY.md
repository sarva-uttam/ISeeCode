# HOME-SCROLL-JOURNEY — Home played by scrolling through the owner's footage

Status: **implemented as a bounded checkpoint, awaiting owner review; not
owner-approved, not merged or deployed.** Source: the owner's brief
("HOME-SCROLL-JOURNEY — implement the interactive homepage") and the
supplied video `gemini_generated_video_aa28d5dc.mp4` (with an ezgif frame
export, `ezgif-6eb009e71b324a81-jpg.zip`, 240 JPEGs, which was looked at
but not used: every derivative is made from the video itself). Replaces
HOME-COMPANION's travelling mascot on Home.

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

## 2. Inspected timeline

Four numbered contact sheets (60 frames each) and the mean absolute
difference between neighbouring frames (greyscale, 320 × 180, 0–255)
gave these boundaries. They live in one place,
`ui/js/views/journey/timeline.js` (`SCENES`, `ARRIVAL`, `HOLDS`), and
nowhere in event handlers.

| Frames | Scene | Evidence |
| --- | --- | --- |
| 0–19 | Fall and bounce | Differences 2.1–3.6 per frame, falling to 0.73 at 19 → 20 |
| **20** | **First settled frame** | 20 → 21: 0.093; frames 21–31 within 0.36 of frame 20 (sensor-level drift) |
| 20–31 | Settled, still | |
| 32–73 | Camera approaches the lens and passes through it | Differences rise from 0.58 (32) to 23.8 (59) |
| 74–103 | Abstract eye, facing the camera; steady from 84 | 0.70–0.91 per frame from 84 to 103 |
| 104–119 | The eye turns side-on; strands appear | |
| 120–165 | Sideways along the strands; the eye leaves the left edge at about 152 | |
| 166–239 | The brain enters at the right (166) and settles from about 225 | 0.25–0.55 per frame from 225 |

Held frames: hero **20**, Modes **96** (eye), Write **124**, Understand
**142**, Run **160** (strands converging towards the brain), Languages
**166** (covered by the section), Lessons **239** (brain).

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

**Choice: the frame sequence.** Both ways were frame-accurate here, but a
seek takes 23–26 ms (up to 43) and seeks must run one after another, so
fast scrolling queues behind them; a decoded frame redraws at once and an
undecoded one decodes in under 12 ms, with no queue. The cost is 2.06 MB
instead of 0.84 MB. All 240 of the source's frames are kept (no measured
reason to drop any), at the source's own 1280 × 720.

## 4. Loading, memory and drawing

- **Derivatives:** `assets/home/journey/000.webp` … `239.webp` (no audio,
  made by `scripts/home-journey-frames.sh`).
- **Order:** the arrival's frames (0–20) first, then the held frames, then
  the rest nearest to where the visitor is (ahead before behind), **at most
  4 requests at a time** (`frames.js`). Each frame is fetched once and kept
  compressed (2.06 MB in all).
- **Decoded memory:** at most **8 decoded frames, plus the one on screen,
  plus at most 3 being decoded** (1280 × 720 × 4 bytes ≈ 3.7 MB each, so
  at most about 44 MB); those furthest from the wanted frame are released
  first. All 240 are never decoded at once. Leaving Home releases every
  decoded frame and cancels pending downloads (unit-tested with a
  stand-in network and decoder: `Tests/unit/journey-frames.test.mjs`).
- **Never blank:** while a frame decodes, the last frame stays; after a
  resize (which clears the canvas) the last frame is drawn again at once.
- **Drawing:** one canvas, redrawn only when the frame or its placement
  changes. Its backing size uses the device pixel ratio only while the
  footage would otherwise have fewer pixels than the screen, and never
  more than 2: on the desktop sizes tested the ratio is 1 (the footage is
  shown larger than its 1280 × 720).
- **Measured in the page** (headless, this machine, 1440 × 900, frames
  already downloaded, 330 wheel steps down and back up): from a scroll
  event to the new frame drawn, median 0.8 ms (Chromium) and 3–5 ms
  (Firefox), p95 22–34 ms, maximum 34–37 ms; no long tasks in Chromium
  (Firefox doesn't report them). These are not figures for the owner's
  desktop or any real device.

## 5. The page

Native scrolling throughout: no captured wheel, no snapping, no locks
(tested: a 137 px wheel scrolls 137 px). The footage is on a sticky
stage behind the sections (`.journey-stage`, `aria-hidden`, no pointer
events); everything else is HTML in reading order.

- **Arrival.** On an entry at the top of Home (not on Back/Forward to a
  place further down, not with reduced motion), frames 0–20 play once at
  24 fps (0.83 s), as soon as they have downloaded (at most 1.2 s;
  otherwise the settled frame is shown without the fall). Frame 20 then
  stays until the visitor scrolls. Heading, header, Start coding and
  Browse lessons work from the first frame.
- **Scrolling.** The scroll offset maps to a position on the timeline:
  a held frame while a section passes the middle of the window
  (`HOLDS[].range`, measured from the section's real size, so longer or
  larger text holds longer), and the footage in between, forwards or
  backwards. Stopping stops it. A jump of more than 2 frames catches up
  within a few hundred milliseconds instead of playing every frame;
  scrolling during the arrival carries on from where the arrival is,
  never back. The top shows the settled spectacles, not the fall again.
- **Hero.** "Make sense of the code you write.", "See what each line
  means, then try it yourself.", Start coding, Browse lessons, and Skip
  animation. The header (official logo; Workspace, Lessons, **Modes**,
  Help; Settings and Profile) lies over the stage without a background.
  No Continue coding, no processing badge.
- **Modes, at the eye (frame 96).** Normal, Kiddy and Pro are radio
  buttons placed around the eye of the held frame: Normal above it,
  Kiddy and Pro under its two corners (positions measured from the eye's
  outline on frame 96 and the current framing, `--eye-*`), Details at
  its centre. They never turn. The selected mode's description is beside
  the eye, in the page text: Normal — Available (Plain-English
  explanations; Run Python, JavaScript and C# — from the language
  registry; Lessons and work saved in this browser; Open workspace);
  Kiddy — In development (Planned guided activities, visual learning,
  voice support); Pro — Concept (Proposed deeper explanations, advanced
  workflows). Planned modes have no buttons. Details takes keyboard and
  screen-reader focus to the description. The choices show only while
  the eye is held (a 240 ms fade); hidden, they take no clicks, and
  reaching one by keyboard brings the eye into view at once, so focus is
  never on something unseen. The Modes links (header and footer) go to
  this section from any view and focus its heading.
- **How it works, along the strands.** Write (124), Understand (142), Run
  (160), each with a capture of the real workspace (the current UI,
  `age = 5` / `print(age)`, no personal source; made at HOME-COMPANION,
  `assets/README.md`). Captions keep the kinds apart: "The workspace
  editor.", "An explanation of the source code, read before anything
  runs.", "The output of an actual run of this program." Nothing claims
  runtime values are traced. Text sits in the left column; the strands
  are drawn smaller at the right with their open edge faded into the page.
- **Languages, a quiet interval.** A section with its own background
  passes over the footage. The owner's sentence, then four framed
  choices with their logos: Python, JavaScript, C# — Explain + Run; C++ —
  Explain only. All four fit at desktop widths; narrower, the slider's
  previous/next buttons appear (no automatic movement). Choosing one
  follows the existing safeguards (an empty document takes the language;
  code is never replaced; the 10-document limit is respected).
- **Lessons, beside the brain (239).** "Start with one idea." and the
  owner's paragraph, `age = 5` drawn by the lessons' own figure renderer
  (Name, Assignment, Literal, as in the lessons), "age is a name. This
  line makes it refer to the number 5.", Browse lessons. The brain is
  drawn smaller and subdued (blended 45% towards the page colour in
  Light; dimmed in Dark).
- **Footer**, back in the ordinary page flow after the journey: the
  official logo, Product (Workspace, Lessons, Modes, Help, Settings),
  Information (About ISeeCode, Privacy, Terms of use — the existing
  page's title), the confirmed contact links (unchanged), and "© 2026
  ISeeCode" (wording still pending the owner). No new social accounts,
  newsletter, operator details or legal claims.

## 6. Visual treatment and themes

Light: the page is the footage's own warm off-white (`#E7E1D7`, sampled
from the frames' backgrounds), navy-charcoal text (`#1F2A37`), teal only
for primary actions (`#1F6B5C`, white text 6.3:1), serif headings at the
site's sizes, body text at normal size. The footage fills the window for
the hero and is drawn smaller beside the text elsewhere, never stretched
or cropped across essential geometry (unit-tested at five window shapes).

**Dark: tested as a framed light panel** to the right of the text (the
page stays `#1D1F22`; no filters; the footage is never inverted and
nothing pretends it is transparent). In the screenshots it reads as a
deliberate window onto a lit studio rather than a harsh block, so the
static dark fallback was not used. It is still a large light area in a
dark page: **footage made for a dark scene remains the better answer**
and is the owner's call. Light, Dark and System are followed, and a
change of theme on Home redraws at once.

## 7. Still pages, accessibility and fallbacks

The still page (`<html data-home-mode="still">`) is the same content as
ordinary stacked sections, each with its scene's still picture (frames
20, 96, 142, 239; decorative, empty alt, lazily loaded). It is used for:

- reduced motion (system or Settings; never an autoplayed fall);
- **Skip animation** (hero, for this session; then "Play animation");
- windows under 64 × 36 rem (1024 × 576 at normal text size), which also
  covers narrow windows, browser zoom and enlarged text;
- footage that fails to load or decode (any of the arrival's or held
  frames, or more than four others): a picture that can't load is
  hidden, never shown broken.

boot.js chooses the layout before the first paint, so it doesn't jump.
Every section is reachable without watching anything; text is selectable
and searchable; the canvas never takes a click; there are no live
regions, so nothing is announced as frames change.

## 8. Lifecycle and integration

The journey runs only on Home. `mount()` starts it once (returning Home
doesn't add a second; one canvas, each frame drawn once per change, as
tested); `unmount()` removes every listener and observer, cancels the
animation frame and pending downloads, and releases decoded frames. A
hidden tab stops drawing and downloading and finishes the arrival; it
catches up when shown. Back and Forward return to Home where it was left
(its place is kept on Home's history entry once scrolling settles); the
logo is a new visit to its top. Home loads no execution runtime and none
of the companion. Drafts, tabs, caret, saved work and running programs
are untouched (existing tests). The companion's modules, styles and
prototype stay in the repository for a future model; the app no longer
loads them.

## 9. Verification

Automated (see the HOME-SCROLL-JOURNEY row in
[IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md) for full-suite
counts): `Tests/unit/journey-timeline.test.mjs` (7) and
`Tests/unit/journey-frames.test.mjs` (5); `Tests/e2e/home-journey.spec.mjs`
(26 tests per engine, Chromium and Firefox): the fall played once and
then held; early-scroll handover without going back; slow forward and
reverse scrolling with every hold reached and the top restored; a fast
jump and Home key; native wheel amounts; each hold's frame; clicks and
text selection over the canvas; the Modes link from another view; the
choices around the eye; keyboard choice and Details; hidden choices and
keyboard reveal; Skip animation and Play animation across a reload;
reduced motion; failed footage; narrow, short and enlarged-text windows;
resizing across the threshold; download order, each frame once, no
runtime or companion requests; leaving and re-entering; Back and Forward;
a hidden tab; the `/ISeeCode-VI/` subpath; canvas pixels in Light and
Dark; the playback prototype both ways. `home.spec.mjs`,
`interface.spec.mjs` and `pages.spec.mjs` were updated for the new copy,
colour and the Modes link; `preferences.test.mjs` checks boot.js's
layout choice; the companion's Home tests were replaced (its
prototype test stays).

Full suite on 26 October 2026: unit 650 (629 passed, 0 failed, 21
skipped without a .NET 10 SDK), native passed, end-to-end 944 passed and
0 failed. A first full run failed one test (Firefox, 360 px, 16 px text:
with Modes added the four header buttons wrapped to two rows); the
narrow header's button padding went from 0.75 to 0.5 rem and the whole
suite was run again.

Review captures (not in the repository), at 1440 × 900 in Chromium and
Firefox, Light and Dark: settled hero, Modes, Write, Understand, Run,
Languages, Lessons and footer, plus a 17-second recording of scrolling
forwards through the journey and back (Chromium, Light, 1280 × 720), in
`C:\Users\uttam\Downloads\ISeeCode-HOME-SCROLL-JOURNEY-review\`.

**Not done:** real browser zoom (window size and root text size stand in
for it), a screen reader, real devices and touch, WebKit/Safari, timing
on the owner's desktop or a GPU, and a real slow network.

## 10. For the owner

- Dark mode: keep the light panel, or supply footage made for a dark scene.
- The two source limitations above (early eye, anatomical brain) remain.
- Details at the eye's centre takes focus to the description (which is
  always shown) rather than opening and closing it.
- The copyright line "© 2026 ISeeCode" still needs your wording.
