# Vendored Python runtime: Pyodide 314.0.7 (CPython 3.14.2)

These files let **Run** execute Python on the learner's device. They are
served from this site, nothing is loaded from a CDN, and they are downloaded
only when a Python program is first run. The application refuses any file
whose size or SHA-256 doesn't match `ui/js/run/runtimeManifest.js`.

| File | What it is | Size | SHA-256 |
|---|---|---|---|
| `pyodide-capped.asm.wasm` | `pyodide.asm.wasm` from `pyodide@314.0.7` with its **memory maximum lowered from 65536 pages (4 GiB) to 1024 pages (64 MiB)**. Two bytes differ (offsets 37477–37478, inside the memory section); nothing else changes | 9,598,218 bytes | `32d1514e3fa8275b0f1cc94d0964ddac592480f5392e9e2fb0faa9be94924cfc` |
| `pyodide-runtime.js` | `pyodide.mjs` and `pyodide.asm.mjs` from the same package, bundled into one classic script (defines `globalThis.ISeeCodePyodide`); no source changes | 1,615,343 bytes | `e0f8729c8ec649dcb436713144ca3b2aba1833f780214b184d40deb242bd2c79` |
| `python_stdlib.zip` | The package's Python standard library, copied byte-for-byte | 2,545,637 bytes | `fa1957e5777068fc4f7437f96d860ae2fbe9c19732ba06c84e004ec16dd7dd7a` |
| `licenses/`, `NOTICES.md` | Licence notices for every component; see [NOTICES.md](NOTICES.md) | | |

Total download: 13,759,198 bytes (about 6.3 MB if the server compresses it
with gzip; the standard library is already compressed).

## Provenance

Downloaded from the npm registry with `npm pack pyodide@314.0.7` and checked
against the registry's published integrity
`sha512-0YvXxEhfEdpLfb/XkM2BFAeMROq0iMUX2bzzH9pOttyMcWkwq+HbE5uyuGD82LN7y2q+SNvi/6V5JEsOlD2R1A==`
(licence field: MPL-2.0). The original files used:

| Original file (npm package) | SHA-256 |
|---|---|
| `pyodide.asm.wasm` | `cc36e3cab04fdfc9a63ff13eb52eae2b911bf46c025cc7b281f394bd3de1d5e6` |
| `python_stdlib.zip` | `fa1957e5777068fc4f7437f96d860ae2fbe9c19732ba06c84e004ec16dd7dd7a` |
| `pyodide.mjs` | `6f1d60f7bf529beb300f0f47983c921d3982363640ba20af0e38efdddbc66109` |
| `pyodide.asm.mjs` | `f7cdc8ece80678ceb712f8e65ebe6d3a83203a180c399865f49612a051693635` |

The package's lock file says Python 3.14.2, Emscripten 5.0.3, ABI `2026_0`.

## The two changes, and why

**The loader is bundled** with esbuild 0.28.2 (build tool only) into a
classic script:

```text
esbuild entry.mjs --bundle --format=iife --platform=browser --target=es2022 \
  --external:node:* --external:ws --legal-comments=inline --outfile=pyodide-runtime.js
```

where `entry.mjs` imports `loadPyodide` from `pyodide.mjs` and the default
export of `pyodide.asm.mjs`. Pyodide's loader is an ES module, and Chromium
refuses module workers inside an opaque-origin sandboxed frame (Stage 7C).

**The memory maximum is lowered when the file is vendored**, not in the
browser. The official binary defines its memory inside the module with a
4 GiB maximum and doesn't accept a memory from outside, so the only way to
give it a real memory limit is to change that declared maximum. The script
parses the binary's structure (`ui/js/run/wasmMemory.js`), checks the
original values (one memory, defined in the module and exported, minimum 480
pages, maximum 65536), writes 1024 in the same three-byte field so no offset
moves, re-parses the result and checks that only those bytes changed.

In the browser, the sandbox frame checks the same structure again on the
exact bytes it compiles (minimum 480, maximum 1024, no imported memory) and
refuses to start Python otherwise, even if a file passed the checksum.

The maximum bounds the Python engine's WebAssembly memory (its heap, stack
and interpreter data). It is **not** a limit on the browser's total memory:
the worker's own JavaScript, compiled code and anything outside the engine
are not counted.

## Reproduce or update

```bash
node scripts/vendor-pyodide.mjs            # writes ui/vendor/pyodide/
node scripts/vendor-pyodide.mjs /tmp/check # or somewhere else, to compare
```

The script downloads and verifies the package, bundles the loader, caps the
memory, copies the standard library, downloads and verifies the licence
notices, and prints the original and vendored SHA-256 values. Running it
twice on 18 October 2026 produced byte-identical folders.

To update Pyodide: change the version, integrity and original hashes in the
script, review the components and notice URLs against the new release's
build files, run it, review the diff, update the checksums in
`ui/js/run/runtimeManifest.js`, this file and `NOTICES.md`, and run the
Python browser tests (`Tests/e2e/python-run*.spec.mjs`). The memory minimum,
the classic-worker bundling and `createPyodideModule` (documented as
experimental) can change between releases.
