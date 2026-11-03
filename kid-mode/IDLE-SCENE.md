# Kiddy idle Chat scene and the pending animation

Status: **built for owner review, 3 November 2026. The animation is
pending:** no scene artwork has been supplied, so none is shown. Not
owner-approved, not merged or deployed.

## 1. What Chat shows

Chat in Kid mode has three states, one at a time (`ui/js/kiddy/chatView.js`):

| State | Shows | Never shows |
|---|---|---|
| **Idle** (no lesson) | A scene filling Chat below the Chat / Summary tabs, with one centred button, **Let’s learn!** | Headings, paragraphs, cards, a composer, the line explanation ("Meaning follows the line…"), Mr. Bwoo or Ms. Bloo, the lesson dimmer |
| **Catalogue** (after Let’s learn!) | Kiddy's own lessons: a heading "Kid lessons", Back, the four languages, and the chosen language's Kid lessons | Normal's lessons |
| **Lesson** | The existing lesson header, characters and message thread | The scene (stopped and released) |

Exit, Finish, leaving the workspace, choosing Normal or closing the
lesson's tab returns Chat to **Idle**; documents and Output stay. How the
lesson ended is announced (and kept in a visually hidden status line), so
the idle scene still has only its button. Summary keeps its own content and
freshness notice; the scene belongs to Chat only.

The old idle content is removed: the Python invitation card with its title,
description and Start the lesson button, and the line explanation under it.

## 2. The catalogue (`ui/js/kiddy/catalogue.js`)

- Lists only Kid lessons that are built. Today: Python, "Let's make Python
  say hello!" (Development preview). JavaScript, C# and C++ say "No Kid
  lessons for … yet." Nothing planned is listed as playable. The new
  curriculum is a separate instruction and is not started here.
- Opens at the active document's language when it has a Kid lesson,
  otherwise at the first language that has one (Python), shown as the
  chosen language (pressed, with a tick).
- Choosing a language (in the catalogue, or the header's Languages while
  the catalogue is open) shows that language's first available Kid lesson.
  It never routes to Normal's lessons. The header's Languages keeps its
  workspace behaviour (a document with code is kept; a new one opens).
- **Start** starts the lesson exactly as before (its own "Say hello" tab).
- Not changed: the header's **Lessons** in Kid mode still opens Normal's
  Lessons page (recorded as a limitation).

## 3. Media integration (`ui/js/kiddy/idleScene.js`)

`IDLE_SCENE` holds `video`, `poster` and `still` (all `null` now) and
`seconds: 20`. The scene's layer reports what it shows in `data-media`:
`pending` (no media: the palette background), `still`, `paused` or
`playing`.

| Situation | Result |
|---|---|
| No media (now) | A calm palette picture in CSS (sky, a soft sun, two hills), no characters |
| Video, motion allowed, scene seen | Plays muted, inline, looping, no controls, no sound, `object-fit: cover` from the bottom, no pointer events |
| Reduced motion (system or Settings > Motion) | The still, else the poster; no video element |
| The viewer presses the corner pause button | Paused on its frame; press again to play |
| Summary tab, another view, Normal mode, page hidden, a lesson starting | Video paused and released (no source, element removed) |
| Video fails to load | Poster, then still, then palette |
| Poster or still fails | The next layer down |

The pause button is a 44 px round button in the scene's bottom-right corner,
named "Pause the background animation" / "Play the background animation",
with `aria-pressed`; it appears only when there is a video to pause.
Settings > Motion also stops it. Let’s learn! is on a solid yellow surface
with a navy border and text, above the media, so moving artwork never
reduces its contrast. One scene object lives for the page: entering and
leaving lessons never adds video elements or listeners (tested three
times in a row).

Tests can supply media through `window.__iseecodeKiddyScene = { video,
poster, still }` before the page loads. The tests use the owner's walker
clip and still for this; they are **not** the scene artwork and are not
shown in the product.

**Existing assets checked:** `assets/kid/` has only single-character
transparent clips and stills (walker and friend poses), made for the lesson
frames. None is a composed scene of the characters walking and relaxing
together, so none is used for the idle scene.

## 4. Acceptance requirements for the animation (the artwork task)

To be supplied by the owner; nothing here may be generated or substituted.

1. **Content:** the supplied chibis (Mr. Bwoo and Ms. Bloo, as confirmed in
   `characters/cast.json`) walking around, relaxing or doing their own
   actions, in one composed scene. No text, logos or interface in the
   picture.
2. **Length:** 20 seconds, one seamless loop.
3. **Seamless:** the last frame must lead into the first. The opening and
   closing compositions match; each character ends where and how it began
   (position, pose, facing, scale); movement is continuous across the cut
   (no jump in speed or direction); background, light and camera are the
   same at both ends. The `loop` attribute only restarts the file: it
   cannot hide a mismatch.
4. **Centre kept quiet:** the button sits in the middle; the area behind it
   (about 40% of the width and 30% of the height, centred) should hold no
   important action or faces, and nothing should flash there.
5. **Framing:** the scene is cropped to fill Chat (`object-fit: cover`,
   anchored at the bottom), from about 3:2 on desktop to taller on phones.
   Keep the characters within the central 60% of the width and the lower
   two-thirds, with ground and sky that can be cropped. Characters are never
   stretched.
6. **Motion:** gentle; no flashing (WCAG 2.3.1: no more than three flashes
   a second), no fast camera moves.
7. **Files:** WebM (VP9) and/or MP4 (H.264), no audio track, 1280 × 720 or
   larger, ideally under 3 MB; a **poster** (PNG or WebP) that is the
   loop's first frame; optionally a separate **still** for reduced motion.
   Placed in `assets/kid/scene/`, then set in `IDLE_SCENE`.
8. **Colours:** compatible with Kiddy's yellow, blue, green and lavender,
   in Light and Dark (the scene is the same file in both; the button keeps
   its own surface).

## 5. Not done

The artwork; owner review; real screen readers and devices; families.
