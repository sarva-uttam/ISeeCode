# Fonts

Self-hosted so the interface looks the same on every system and loads no
fonts from another site (R1, owner-reviewed frontend direction).

| Family | Use | Files | Source | Licence |
| --- | --- | --- | --- | --- |
| Inter (variable, weights 100–900) | Interface and explanations | `inter-latin-wght-normal.woff2`, `inter-latin-ext-wght-normal.woff2` | `@fontsource-variable/inter` 5.3.0 (Inter v4, Google Fonts build "v20") | SIL Open Font License 1.1, [Inter-OFL.txt](Inter-OFL.txt) |
| Source Serif 4 (variable, weights 200–900) | Homepage headings only (R5.2) | `source-serif-4-latin-wght-normal.woff2` | `@fontsource-variable/source-serif-4` 5.2.9 (Google Fonts build "v14") | SIL Open Font License 1.1, [SourceSerif4-OFL.txt](SourceSerif4-OFL.txt) |
| JetBrains Mono (variable, weights 100–800) | Source code, output and inline code | `jetbrains-mono-latin-wght-normal.woff2`, `jetbrains-mono-latin-ext-wght-normal.woff2`, `jetbrains-mono-latin-wght-italic.woff2` | `@fontsource-variable/jetbrains-mono` 5.3.0 (Google Fonts build "v24") | SIL Open Font License 1.1, [JetBrainsMono-OFL.txt](JetBrainsMono-OFL.txt) |

The files are the unmodified WOFF2 subsets from those npm packages. Only the
Latin and Latin Extended subsets are included; `unicode-range` in
`ui/css/fonts.css` means the browser fetches Latin Extended only for text that
needs it, and other scripts (Cyrillic, Greek, CJK and so on) fall back to the
system fonts listed in `--sans`, `--serif` and `--mono` (`ui/css/tokens.css`). The
italic file is used only for code comments. Source Serif 4 has only its
Latin subset: it sets Home's fixed English headings. Its fallbacks are
local serif fonts resized to its measured metrics (`ui/css/fonts.css`).
Its file is Source Serif 4 version 4.004; the package's licence file opens
with a generic "Google Inc." line, so `SourceSerif4-OFL.txt` opens instead
with the copyright notice embedded in the font itself ("© 2014 - 2021 Adobe
Systems Incorporated (http://www.adobe.com/), with Reserved Font Name
'Source'"), followed by the unchanged licence text.

SHA-256:

```
3100e775e8616cd2611beecfa23a4263d7037586789b43f035236a2e6fbd4c62  inter-latin-wght-normal.woff2
34b9c504cab7a73e37b746343a449132e56cf7b5481af2cb81dc74dcff25c956  inter-latin-ext-wght-normal.woff2
18be452724bfdc236c074ca94a249a7f41a86752c7d04ab258ce9ed5651f6a7e  jetbrains-mono-latin-wght-normal.woff2
79bfdab9ba467e26eea4122e6f2567e188dd8a09a8c730d501fc487c4ab99c6e  jetbrains-mono-latin-ext-wght-normal.woff2
a8afa085e9ca5e53434e2ee918ba6b65c7dd4dda56509976b36591478c99d62e  jetbrains-mono-latin-wght-italic.woff2
c1df4596be5029233ed2afbb8b2f6ea20784b3fb1aa5d6b5c6519ccd85eb3dfb  source-serif-4-latin-wght-normal.woff2
```
