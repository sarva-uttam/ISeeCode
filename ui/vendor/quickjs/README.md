# Vendored JavaScript runtime: QuickJS (quickjs-emscripten 0.32.0)

These files let **Run** execute JavaScript on the learner's device. They are
served from this site; nothing is loaded from a CDN. The application refuses
any file whose SHA-256 doesn't match `ui/js/run/runtimeManifest.js`.

| File | What it is | Size | SHA-256 |
|---|---|---|---|
| `quickjs.wasm` | `dist/emscripten-module.wasm` from `@jitl/quickjs-wasmfile-release-sync@0.32.0`, copied byte-for-byte: the QuickJS engine compiled to WebAssembly | 503,134 bytes | `105c3bed22d457e43e3d1c3c1c6959fda62a8fe06f0fc8a985303c3a2be72232` |
| `quickjs-runtime.js` | The packages' JavaScript loader, bundled into one classic script (defines `globalThis.ISeeCodeQuickJS`) | 53,968 bytes | `1f980a9e03adac5ea0a7bea4f0d21e9d3a39f3c7ee4e1cc6bfeaebee19bf9818` |
| `LICENSE` | `LICENSE` from `@jitl/quickjs-wasmfile-release-sync@0.32.0`: the MIT licences of quickjs-emscripten (Jake Teton-Landis) and QuickJS (Fabrice Bellard, Charlie Gordon) | 2,263 bytes | `446a69ae534aa8612d8b16d3bfc670c5a5050597dca3ce9820441a60d5d04fbb` |

## Provenance

Downloaded from the npm registry on 17 October 2026 with `npm pack`, and each
tarball checked against the registry's published integrity before use:

| Package | Licence | Registry integrity (sha512) | shasum (sha1) |
|---|---|---|---|
| `quickjs-emscripten-core@0.32.0` | MIT | `sha512-QFnPfjFey8EqknSrSxe1hZrf1/8z7/6s1QzGOmKo6++02r7QRRX7ZoyNaZh7JuVjWsVW87KnQrbZqnHkOAzUyg==` | `a7b1c923fb57538c2ee543c70a6755df52533b3f` |
| `@jitl/quickjs-wasmfile-release-sync@0.32.0` | MIT | `sha512-BKNDI/TPBfGlLNGYpLrhcDGXmIk4xHm4MRAisOBnOzpXVn9HZWsfmMAc9WMBrAHjvvds6HOikKeaOBKdPdpVrg==` | `275f951f0370b7c8c2c06307a87ad8864838e919` |
| `@jitl/quickjs-ffi-types@0.32.0` | MIT | `sha512-v9T+GQpmk43VDJ7d72sf0Nexhk+ArvtUihW27dy7lqAl0zBObFKtSBBIm5RBjwIhE8VwsPPm9PNuvPvNqLWUEg==` | `43664daea79b1c42d69c262d80ebe743da25dc7d` |

The loader was bundled with **esbuild 0.28.2** (MIT), a build tool only;
nothing from esbuild is shipped:

```text
esbuild entry.mjs --bundle --format=iife --platform=browser --target=es2020 \
  --minify --legal-comments=inline --outfile=quickjs-runtime.js
```

where `entry.mjs` imports `newQuickJSWASMModuleFromVariant`, `newVariant` and
`shouldInterruptAfterDeadline` from `quickjs-emscripten-core` and the variant
from `@jitl/quickjs-wasmfile-release-sync`. The bundle contains no `eval` or
`new Function` (the sandbox's content security policy forbids both).

## Reproduce or update

```bash
bash scripts/vendor-quickjs.sh            # writes ui/vendor/quickjs/
bash scripts/vendor-quickjs.sh /tmp/check # or somewhere else, to compare
```

The script downloads the pinned tarballs, verifies their integrity, copies
the WebAssembly and licence, bundles the loader and prints the SHA-256 of
each file. Running it twice on 17 October 2026 produced byte-identical files.

To update the version: change `VERSION` and the three integrity values in the
script (from `npm view <package>@<version> dist.integrity`), run it, review
the diff, update the checksums in `ui/js/run/runtimeManifest.js` and this
file, and run the boundary tests (`Tests/e2e/run-limits.spec.mjs`), since the
safe stack limit and the error messages can change between versions.
