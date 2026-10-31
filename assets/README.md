# Brand assets

| File | Size | What it is | Used for |
| --- | --- | --- | --- |
| `iseecode-logo.png` | 2121 × 633 | The supplied logo (raster PNG, transparent background, navy wordmark, blue "See" and symbol). Unchanged. | Source for the files below |
| `iseecode-logo-light.png` | 640 × 109 | The supplied artwork trimmed to its visible area (8px transparent margin) and scaled down. Colours unchanged. | Header logo, light theme |
| `iseecode-logo-dark.png` | 640 × 109 | The same trim and scale, recoloured for dark backgrounds: the navy "I" and "Code" are white, and the blue "See" and symbol are lifted from #145BF6 to #4A8BFF so they read on navy (about 5.7:1 on the page colour instead of 3.4:1). Anti-aliased edges keep their original transparency. | Header logo, dark theme |
| `iseecode-icon.png` | 64 × 64 | The eye-and-brackets symbol from the supplied artwork, centred on a transparent square. | Browser tab icon |
| `iseecode-logo-light.svg`, `iseecode-logo-dark.svg` | 1923 × 327 view box (aspect of the 640 × 109 PNGs) | **Vector logo (R7)**, traced from the supplied PNG by `scripts/trace-logo.mjs`: each of the artwork's two colours (navy #1d2532 and blue #1559f4, measured from it) traced along its 50% alpha edge with sub-pixel accuracy and simplified within 0.25 px; holes kept (even-odd). Same frame as the PNGs. The dark version uses the dark PNG's recolouring (navy → white, blue → #4A8BFF). Against the PNGs at 640 × 109: mean difference on inked pixels 7.6 (light) and 10.3 (dark) of 255, only along anti-aliased edges. | Header and Home footer logo |
| `iseecode-icon.svg` | square | The symbol (the blue shapes left of the wordmark), from the same trace, centred as in `iseecode-icon.png`. | Browser tab icon (the PNG stays as a fallback) |
| `logo.svg` | empty | An empty placeholder from an earlier version; no longer referenced. | — |
| `fonts/` | | Self-hosted Inter and JetBrains Mono; see [fonts/README.md](fonts/README.md). | Interface and code text |

All derived files are rasters made from the supplied PNG (cropped, scaled and,
for the dark version, recoloured pixel by pixel). None is a vector redrawing,
and the artwork's proportions are not changed.

**For owner review.** The lighter blue in the dark-theme logo is a proposal.
R7 added SVG versions traced from the supplied artwork (above); they keep
its shapes and proportions and are sharp at every size, but they are an
automatic trace (straight segments a fraction of a pixel long), not the
designer's own vector master. If the original vector files exist, they
should replace these.

## Home's footage (HOME-SCROLL-JOURNEY)

| File | Size | What it is | Used for |
| --- | --- | --- | --- |
| `source/home-journey-original.mp4` | 1280 × 720, 24 fps, 240 frames, 10 s, H.264 + AAC; 2,328,400 bytes | The owner's supplied video (`gemini_generated_video_aa28d5dc.mp4`), unchanged (SHA-256 `e700192a…1ede10`). | Source only; not loaded by the app |
| `home/journey/000.webp` … `239.webp` | 1280 × 720 each; 2,055,430 bytes in all (largest 11,236) | Every frame of the source, without audio, encoded as WebP quality 72 (SSIM Y 0.992 against lossless frames). Not retouched, masked or interpolated. | Home's journey; frames 022, 095, 150 and 239 (the owner's frames 23, 96, 151 and 240) are also the still pictures |

Made by `scripts/home-journey-frames.sh`, which also makes
`prototypes/scroll-journey/journey-vp9-g6.webm` (842,714 bytes, VP9, no
audio) for the playback prototype only. The footage was made with an AI
video generator (as its file name says); its eye appears early and its
brain is anatomical, accepted for now (docs/product/HOME-SCROLL-JOURNEY.md).

## Home companion (HOME-COMPANION; no longer shown on Home)

| File | Size | What it is | Used for |
| --- | --- | --- | --- |
| `companion/companion-fallback.webp` | 1002 × 760, 61 KB | The owner's concept picture (`companion-concept.png` from ISeeCode-Companion-Handoff-v1, 1402 × 1122 RGBA) trimmed to its visible area plus 6 px, scaled once and encoded as WebP (quality 0.9, alpha kept) in headless Chromium. Not recoloured or retouched. | The companion prototype (`prototypes/companion/`); Home stopped using it at HOME-SCROLL-JOURNEY |

The picture's chest mark is generated artwork, not the official symbol
(`iseecode-icon.png`); a delivered model must use the official mark (see
docs/product/HOME-COMPANION.md, section 6). HOME-CHARACTER's
`home-character.webp` was removed with that character (in git at `54de311`).

## Workspace captures on Home (HOME-COMPANION; no longer shown)

HOME-JOURNEY replaced these in How it works with HTML code examples, so
Home no longer loads them; they are kept for reference.

`home/write-*.webp`, `home/understand-*.webp` and `home/run-*.webp`, one
per theme: screenshots of the real workspace (Python, `age = 5` then
`print(age)`; the editor, the Live meaning panel, and Output after an
actual run), taken with Playwright at 1280 × 760 and 2×, cropped, scaled to
75% and encoded as WebP (quality 0.86). 11–22 KB each. Retake them if the
workspace's look changes.

## Language logos on Home (HOME-COMPANION)

Inline SVG in `ui/js/views/languageLogos.js`, in each language's own
colours. The marks are their owners' trademarks, used only to name the
languages.

| Language | Source | Terms | Changes |
| --- | --- | --- | --- |
| Python | Simple Icons 13.21.0 path (from python.org/community/logos) | Simple Icons CC0 1.0; PSF trademark policy | Split into its two snakes, filled #3776AB and #FFD43B |
| JavaScript | Simple Icons 13.21.0 (from logo.js, MIT) | CC0 1.0 / MIT | Black square behind, so the letters are black on #F7DF1E |
| C# | github.com/dotnet/brand `logo/language-icons/csharp-72.svg` | CC0 1.0; "do not alter" | Unaltered except the gradient's id |
| C++ | github.com/isocpp/logos `cpp_logo.svg` | Standard C++ Foundation terms | Unaltered |

## Home illustration (R5.6; no longer shown)

Replaced on Home at HOME-CHARACTER; kept unchanged.

| File | Size | What it is | Used for |
| --- | --- | --- | --- |
| `source/home-understanding-original.png` | 1536 × 1024, 1.3 MB | The owner's supplied artwork (code → values → logic → understanding), unchanged. Opaque dark background (#181C21), no transparency. | Source only; not loaded by the app |
| `home-understanding.webp` | 1232 × 592, about 27 KB | The same artwork cropped to x 280–1512, y 190–782 of the original (only empty background removed; nothing visible is cut) and encoded once as WebP at quality 0.86. Not scaled, filtered or recoloured. | Not loaded since HOME-CHARACTER (was the Home hero) |

The background is opaque, so the light theme shows the artwork as a dark
rectangle. A light-background or transparent version from the artist is
needed for the light theme to match; none has been manufactured from this
file.

## Contact symbols (R5.3)

The GitHub, LinkedIn, Facebook, Pinterest and WhatsApp symbols on Home's
footer are the path data from Simple Icons 13.21.0 (CC0 1.0), inlined in
`index.html` and drawn in the text colour. The marks are their owners'
trademarks, used only to label links to those sites. The envelope is drawn
for this project.

## Retained Kiddy Mode character media (preview withdrawn 1 November 2026)

| Files | What they are | Used for |
| --- | --- | --- |
| `kid/source/*-pose.mp4`, `kid/source/bloo-*.mp4` | The owner's clips, byte-for-byte copies: Mr. Bwoo's five (Idle, walking, Wave, Thinking, Celebration) and Ms. Bloo's two (resting; thinking then waving); checksums in `kid/km1-manifest.json` | Source only; not loaded by the app |
| `kid/walker/<state>.webm`, `<state>.png`; `kid/friend/<state>.webm`, `<state>.png` | Prepared by `scripts/kid-media.mjs`: trimmed, cropped to each character's box, chroma background removed, halved (Mr. Bwoo 232 × 352, Ms. Bloo 240 × 352, one scale and foot line), VP9 with alpha; PNG stills for reduced motion | Retained for future workspace-based lessons; no active preview |
| `kid/km1-manifest.json` | States, frame ranges, key colours, playback and fallback rules, stills and each clip's inspection; each character's crop, scale and anchors (Mr. Bwoo and Ms. Bloo); only Point (Idle stands in) has no clip yet | Retained media preparation/provenance; no active renderer |

Inspection and checks: [kid-mode/characters/KM1-MEDIA.md](../kid-mode/characters/KM1-MEDIA.md).
