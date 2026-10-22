# Brand assets

| File | Size | What it is | Used for |
| --- | --- | --- | --- |
| `iseecode-logo.png` | 2121 × 633 | The supplied logo (raster PNG, transparent background, navy wordmark, blue "See" and symbol). Unchanged. | Source for the files below |
| `iseecode-logo-light.png` | 640 × 109 | The supplied artwork trimmed to its visible area (8px transparent margin) and scaled down. Colours unchanged. | Header logo, light theme |
| `iseecode-logo-dark.png` | 640 × 109 | The same trim and scale, recoloured for dark backgrounds: the navy "I" and "Code" are white, and the blue "See" and symbol are lifted from #145BF6 to #4A8BFF so they read on navy (about 5.7:1 on the page colour instead of 3.4:1). Anti-aliased edges keep their original transparency. | Header logo, dark theme |
| `iseecode-icon.png` | 64 × 64 | The eye-and-brackets symbol from the supplied artwork, centred on a transparent square. | Browser tab icon |
| `logo.svg` | empty | An empty placeholder from an earlier version; no longer referenced. | — |
| `fonts/` | | Self-hosted Inter and JetBrains Mono; see [fonts/README.md](fonts/README.md). | Interface and code text |

All derived files are rasters made from the supplied PNG (cropped, scaled and,
for the dark version, recoloured pixel by pixel). None is a vector redrawing,
and the artwork's proportions are not changed.

**For owner review.** The lighter blue in the dark-theme logo is a proposal.
The derived PNGs are adequate at header size but are not a substitute for
vector originals: a vector logo (SVG, with the dark and light colourways) and
a matching vector icon would give sharp results at every size.

## Home character (HOME-CHARACTER)

| File | Size | What it is | Used for |
| --- | --- | --- | --- |
| `home-character.webp` | 1200 × 600, about 48 KB | A still of the 3D character (`ui/js/views/homeCharacter.js`), rendered from the model itself in headless Chromium (front pose, eyes towards the headline, dark-theme graphite) on a transparent background, scaled once from 1238 × 618 and encoded as WebP at quality 0.9 with alpha. | Home hero: shown in the reserved box until the 3D character is ready, and for good without WebGL |

The owner's reference image for the character was a design reference only;
it is not in the repository and is not shown. three.js, which draws the
character, is vendored in `ui/vendor/three/`.

## Home illustration (R5.6; no longer shown)

Replaced on Home by the character above; kept unchanged.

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
