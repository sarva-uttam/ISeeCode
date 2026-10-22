# Vendored three.js r180 (HOME-CHARACTER)

The home page's interactive character (`ui/js/views/homeCharacter.js`) is
drawn with three.js. These files are served from this site, nothing is
loaded from a CDN, and they are downloaded only when Home is shown in a
browser with WebGL, after the page's own text.

| File | Bytes | SHA-256 |
|---|---|---|
| `three.module.min.js` | 338,908 | `e2b5ee6bccd38fd6d8a2428546b83c5f2426d84b152ef82be8055556e3b40eb6` |
| `three.core.min.js` | 381,124 | `61ba0df005b05991361d040d8ff670e1aadfd0ce7aeebd1fdb0725957a8957de` |
| `LICENSE` | | MIT, copied unchanged |

Both `.js` files are copied **unchanged** from `build/` in the npm package
`three@0.180.0` (tarball SHA-1 `b930cabfb524f6d36bf63e874b4d866888b50487`,
integrity `sha512-o+qycAMZrh+TsE01GqWUxUIKR1AL0S8pq7zDkYOQw8GqfX8b8VoCKYUoHbhiX5j+7hr8XsuHDVU6+gkQJQKg9w==`,
as published on the npm registry). `three.module.min.js` imports
`./three.core.min.js`. Together they are 720,032 bytes, about 180 KB with
gzip (level 6, computed locally, not measured from a server).

To update: `npm pack three@<version>`, copy the two files from `build/`
and `LICENSE`, and update this table.
