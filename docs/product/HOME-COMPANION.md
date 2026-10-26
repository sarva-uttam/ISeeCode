# HOME-COMPANION — Homepage redesign with a travelling companion

Status: **implemented as a bounded checkpoint; replaced on Home by
[HOME-SCROLL-JOURNEY](HOME-SCROLL-JOURNEY.md) (the owner's footage played
by scrolling).** The companion's modules (`ui/js/views/companion/`),
styles (`ui/css/companion.css`, now loaded only by the prototype) and
prototype (`prototypes/companion/`) stay for a future model; the app no
longer loads them. The record below describes the companion as it was on
Home. Not owner-approved. Source: the owner's brief ("Homepage redesign: a
travelling ISeeCode companion") and handoff package
`ISeeCode-Companion-Handoff-v1.zip` (README, START-HERE, specs, concept
PNG, proposed views sheet). Not merged or deployed.

## 1. Assets: what was supplied and what is used

| Supplied | Used | Notes |
| --- | --- | --- |
| `assets/companion-concept.png` (1402 × 1122, RGBA, 733 KB) | Yes: as the **static fallback** | Trimmed to its visible area (+6 px) and encoded once as WebP: `assets/companion/companion-fallback.webp`, 1002 × 760, 61 KB. Colours, shape and alpha unchanged. |
| `assets/proposed-model-views.png` (front, profile, back, three-quarter) | No | Opaque grey background; a design proposal, not geometry (the package says so). |
| GLB, Blender scene, skeleton, animation clips, costumes | **Not supplied** | See section 6 for the exact requirements. |

Because there is no model, the companion **cannot genuinely turn, move its
eyes or gesture with its arms**. The page doesn't pretend otherwise: the
flat picture is never spun or rotated about a vertical axis. It is
mirrored to face the content beside it, moved between places, lifted and
squashed a little for a boop, and tilted in its own plane (a few degrees)
when dragged, wheeled over or leaning. The renderer reports its
capabilities (`turn: false, eyes: false, gestures: false`) and the stage
only uses what is reported.

The chest mark in the concept picture is **generated artwork, not the
official ISeeCode symbol** (`assets/iseecode-icon.png`, blue). It was not
traced, altered or presented as a logo; a delivered model must carry the
official mark (section 6).

## 2. What was built

1. **Prototype first.** `prototypes/companion/index.html` (open
   `/prototypes/companion/` with `npm run serve`): the same modules and
   styles as Home on placeholder sections, with a one-line state readout
   (state, mode, place, route, renderer capabilities, transitions), a
   Reduce motion toggle, a theme toggle and a jump link. Not linked from the
   app.
2. **Home**, rebuilt in `index.html`, `ui/css/home.css`,
   `ui/css/companion.css`, `ui/js/views/homeView.js` and
   `ui/js/views/companion/` (`motion.js` rules, `stage.js` page,
   `figure.js` renderer adapter), `ui/js/views/languageLogos.js`.
3. Removed from Home: the HOME-CHARACTER 3D code character
   (`homeCharacter.js`, its spec and still picture; recoverable from
   `54de311`), Continue coding and the hero processing note (the
   package's HOME-INTEGRATION.md drops both), and the Kid/Pro dialog
   (replaced by the wheel). three.js stays vendored (unused by Home now) for
   a future model adapter.

## 3. The companion

### One state model, one priority

`motion.js` holds a single controller. States: `staticFallback`, `paused`,
`disposed`, `dragging`, `boop`, `presentingLeft`, `presentingRight`,
`travelling`, `peeking`, `idle`. Priority, highest first:

| Rank | Source | Rule |
| --- | --- | --- |
| 1 | Reduced motion, Pause | Win over everything; pending travel is dropped. |
| 2 | Leaving Home | Disposes listeners, observers, timers and frames. |
| 3 | Drag | A section change during a drag waits (kept as pending) and happens when the drag ends. |
| 4 | Boop, hand messages | A section change during a boop waits; an open message closes when travel starts. |
| 5 | Travel | No drag, boop or peek starts in flight (the figure takes no input while it moves, about a second). |
| 6 | Peek | Only from idle; any input stops it at once. |
| 7 | Idle | |

Every transition is recorded (`log`; the prototype shows the count). The
figure's element carries `data-state`, `data-at` and `data-route` for the
prototype and tests.

### Places (anchors)

Measured after layout and again on resize, never fixed coordinates:

| Section | Place | Facing |
| --- | --- | --- |
| Hero | Its reserved place at the right of the hero (`.home-companion-place`) | Natural (towards the visitor and the headline) |
| Modes | Left lane, level with the heading | Mirrored, towards the wheel |
| How it works | Right lane | Towards the example |
| Languages | Left lane | Towards the choices |
| Lessons | Right lane, with a small lean towards the example | Towards the example |
| Footer | Its reserved place beside the logo and line | Natural |

The section column is 50rem; the lanes are the margins beside it. One lane
scale (at most half the hero size) is computed from the narrowest lane.
If the figure would be under 96 px tall there (below about 1150 px of
window width, with browser zoom, or with enlarged text), it stays in the
hero, in the page flow, and does not travel (`inline` mode).

### Movement

- **Leaving the hero** only once the hero figure's place is entirely out of
  view; returning to the hero as soon as any of it is back in view.
- **Section choice**: the section under a reading line at 40% of the
  window, with 48 px hysteresis; the footer once it reaches 60% of the
  window or the page end, kept within 64 px of the end (so reading the
  footer never sends it back up).
- **Paths through open space**: down or up the lane, across the empty band
  between the two sections (`.home-gap`, sized to fit the figure at lane
  scale), then to the next place. Scale changes only on the vertical leg
  at the larger place, so it never changes suddenly. Sides alternate left
  and right.
- **The centre transition**: between How it works and Languages it stops
  for 380 ms in the middle of the band and "looks down". With the flat
  picture this is a 5 px dip and a slight squash, not a head movement.
- **Never over content**: before a path is used it is sampled every 16 ms
  of its timeline against every heading, paragraph, list item, link,
  button, picture, figure and table on Home (4 px margin); if any would be
  touched, or the band is too low, it **fades** (140 ms out, 140 ms in)
  between the places instead.
- **Reversing**: scrolling back during a journey runs the same path
  backwards from where it is.
- **Fast scrolls and jumps** (faster than 3 px/ms, or Home, End, Page
  Up/Down, Space): the decision waits until the scrolling stops, then the
  companion fades straight to the destination; a journey to a place more
  than one section away is always a fade. A new section during a journey
  waits for that journey's end.
- **Resizing**: a width change during a journey rests at the destination,
  measured again; a height-only change (pictures loading) is measured after
  the journey. Otherwise a resize keeps it at its place.
- **Rendering stops** when nothing moves: there is no continuous loop;
  frames run only during a journey, boop, peek or tilt. A hidden page
  finishes any journey at once and cancels effects.

### Direct interaction

| Interaction | Behaviour | Keyboard / touch |
| --- | --- | --- |
| Eyes follow the pointer | **Unavailable**: the picture's eyes are painted | — |
| Boop | Click or tap: squash, hop and settle (550 ms) | The figure is a button in the hero ("Boop the ISeeCode companion"): Enter or Space |
| Drag | More than 6 px sideways starts a drag (and suppresses the click); the picture **tilts** up to 7° and springs back. It does not turn (no model) | Touch keeps vertical scrolling (`touch-action: pan-y`) |
| Wheel over the companion | A small tilt; the listener is passive, so the page scrolls normally | — |
| Hand messages | Resting on a hand's area for 180 ms shows its message beside it; moving onto the message keeps it; leaving both hides it after 350 ms. Text: left "A variable remembers. So you don’t have to.", right "Unexpected output? Let’s follow the steps." Plain HTML text | "Show left message" / "Show right message" buttons toggle them (tap too); Escape closes and returns focus; no focus is forced on hover |
| Pause animation | Quiet toggle above the hero place (`aria-pressed`); keeps the companion still where it is; remembered for the session only (`sessionStorage`) | Tab, Enter or Space |

Hand messages and the boop button are offered where the companion rests in
the hero (or stays in the page flow); elsewhere the figure is pointer-only,
so the Tab order never jumps far down the page.

### Reduced motion

Settings → Reduce motion, or the system preference: the companion stays
in the hero, still, with **both messages showing** as text; no travel,
tilt, springs, boop motion or peek; the Pause toggle is hidden (nothing to
pause). Changing the setting on Home applies at once.

### Peekaboo

No browser-zoom detection. After 12 s without input on Home (no pointer,
key, scroll or focus change), and only if the companion rests fully in view,
no page control has focus and the page is visible: one lean towards the
visitor (4% larger, 5 px up, 3° towards the page, 1.1 s) inside its place's
margin, then back. At most once per visit to a place, with a 60 s cooldown;
any input stops it at once. Off with reduced motion and Pause. Browser
zoom and reflow are untouched.

## 4. Home

- **Own palette**, applied only while Home is shown (`body[data-current-view="home"]`
  and the root-URL first frame), following the saved Light, Dark or System
  theme; no filters. Light: page `#F8F4EC`, text `#1F2A37`, actions
  `#1F6B5C` (white text), cream `#F2E8D4`, muted blue `#E2EAF2`. Dark: page
  `#1D1F22`, text `#F2EDE4`, actions `#7CC4B5`, blue `#A3C4E3`; the
  companion gets a soft rim of light (two `drop-shadow`s) and a faint pool
  of light behind its hero place. The workspace keeps its colours (tested).
- **Typography**: the site's R5.4 rule (serif headings and explanatory
  prose, sans-serif controls), body at normal size, h1 2.1–2.9rem, h2
  1.6–1.9rem.
- **Modes**: a wheel of three radio buttons (Normal, Kiddy, Pro) with
  previous/next buttons and arrow keys; the chosen one turns to the top the
  short way while names stay upright; no auto-spin. The centre button
  ("Details for …") shows details below the wheel in the page flow.
  Normal: Available, Open workspace. Kiddy: In development, planned
  features from `kid-mode/README.md`, "It isn't available yet." Pro:
  Concept, "Proposed features: None have been decided yet." Choosing a
  planned mode opens its details; no buttons, prices or dates. Narrow
  windows and reduced motion get a stacked list.
- **How it works**: Write, Understand, Run, each beside a capture of the
  real workspace (section 5) with a caption saying what it is.
- **Languages**: the owner's paragraph (product claims checked, below);
  a slider of four cards with logos in their own colours, name and support
  ("Explain and Run"; C++ "Explain only"); previous/next buttons (hidden
  when all four fit, as at desktop widths), arrow keys, no automatic
  movement, vertical wheel scrolls the page. Choosing a language opens the
  workspace with it: an empty active document takes the language; one
  with code in another language is kept and a new empty document opens in
  the chosen language; at the 10-document limit nothing changes and the
  limit message is shown.
- **Lessons**: a short introduction, `age = 5` drawn by the lessons' own
  figure renderer (catalogue terms Name, Assignment, Literal), "age is a
  name. This line makes it refer to the number 5.", and Browse lessons.
- **Footer**: the official logo, Product (Workspace, Lessons, Help,
  Settings), Information (About ISeeCode, Privacy, Terms of use: the
  existing page's title), Contact (the existing confirmed links), "© 2026
  ISeeCode", and the companion's resting place. About a third of the window
  at desktop sizes (`min-height: 33vh` only at ≥ 1024 × 700); wraps at
  narrow widths, zoom and enlarged text.

**Claims checked against primary sources (26 Oct 2026):** Unity's manual
("Get started with programming in Unity … your Unity C# scripts",
docs.unity3d.com/Manual/scripting-get-started.html); Microsoft's C#
overview ("The C# language is the most popular language for the .NET
platform", learn.microsoft.com/dotnet/csharp/tour-of-csharp/overview). The
paragraph names no product as built in one language.

**Needs the owner:** the copyright line names "ISeeCode" as the holder (no
legal entity or person is recorded in the repository); please confirm or
give the wording. "Terms and conditions" in the brief is linked as the
existing page, titled "Terms of use".

## 5. Captures

Made with Playwright from the real workspace (Python, `age = 5` then
`print(age)`, caret on line 1, reduced motion, 1280 × 760 at 2×), cropped
to the toolbar and editor, the Live meaning panel, and Output after an
actual Pyodide run (output `5`), scaled to 75% and encoded as WebP (q 0.86),
one per theme: `assets/home/{write,understand,run}-{light,dark}.webp`
(11–22 KB each). No personal documents; the run note shows the measured
times of that run. The step text is the content; each picture has
descriptive alt text.

## 6. Exact requirements for a real model

To replace the picture (only `figure.js` changes; the stage and page
logic stay):

- `companion-v1.glb` (glTF 2.0 binary, embedded textures), ≤ 2 MB preferred,
  ≤ 4 MB hard limit; ≤ 25k triangles; textures ≤ 1024 px; few materials; no
  cameras, lights, scripts or external URLs. Units: metres, origin at
  ground centre, forward axis stated.
- Complete front, profiles, back and underside; matte charcoal body,
  ivory face, the **official** ISeeCode eye mark (from
  `assets/iseecode-icon.png` or a vector original) as a decal or geometry.
- Separate eye meshes or pupil controls (the face panel doesn't move with
  them), root, torso, head aim, left/right shoulder, elbow, hand and feet
  controls; anatomical L/R naming, with the screen-left hero message mapped
  to the character's right hand in front view.
- Clips without root translation: `Idle` (3–4 s loop), `Boop` (0.45–0.7 s),
  `PresentLeft` and `PresentRight` (0.6–0.9 s to a held pose, stating
  anatomical or screen-relative), `PeekDown` (0.7–1 s, for the centre
  transition), `PeekForward` (0.8–1.2 s, for peekaboo), `Settle`
  (0.4–0.7 s).
- `companion-v1.blend` (or the editable source), `model-metadata.json`
  (axes, height, node names, eye controls, clip mapping, triangles, bytes,
  provenance and licence, SHA-256), `review-turntable.mp4` and
  `review-gestures.mp4`.

The adapter would then report `turn`, `eyes` and `gestures` as available
and implement `apply({ yaw, look, gesture })`; it would load three.js
(already vendored, about 700 KB uncompressed) only on Home, with the
picture kept as the fallback without WebGL.

## 7. Validation and limitations

See the HOME-COMPANION row in [IMPLEMENTATION-STATUS.md](IMPLEMENTATION-STATUS.md)
for test counts. What the automated checks cover: every frame of a full
scroll down and back up at 1280 × 720, 1366 × 768, 1440 × 900 (dark) and
1920 × 1080 in Chromium and Firefox, with no overlap of the figure with any
heading, paragraph, list item, link, button, picture or figure; the centre
transition; a fast jump in each direction; reversing; resizing mid-journey;
narrow windows and 200% root text (no travel, no horizontal overflow);
boop vs drag; wheel scrolling over the figure; hover, keyboard and tap
messages with Escape; Pause; reduced motion; peekaboo once and its
interruption; leaving and re-entering Home with one figure; no request to
`ui/vendor` (no runtime, no three.js) from Home; the prototype.

Not done: real browser zoom (the tests change the root font size and the
window size instead), a screen reader, real touch devices, WebKit/Safari,
frame-time measurement on the owner's desktop, and a hidden-tab test (the
handler is written but not exercised by a test).
