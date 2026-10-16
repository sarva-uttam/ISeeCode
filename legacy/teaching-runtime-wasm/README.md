# Legacy teaching-runtime WebAssembly build (not shipped)

`vi_wasm.js` and `vi_wasm.wasm` are the browser build of the ISeeCode
*teaching language* interpreter (`src/`, specified in
`docs/language-spec/`). That language is a small custom teaching language; it
is **not** C++, Python, JavaScript or C#.

## Status

- **Not loaded by the application.** The learner interface does not offer
  Run for any language until a verified runtime exists (see
  `docs/architecture/ADR-0001-execution.md`).
- **Provenance unknown / stale.** These files were checked in before the
  runtime fixes in commit c5855ef (failure reporting, scope, logical
  operators, input, limits). They have not been rebuilt from current source,
  so they still contain the recorded defects (for example, failures reported
  as `ok=true` and no execution limits).
- Rebuild from source with `scripts/build-wasm.sh` (requires Emscripten). A
  rebuilt artifact must be verified in a browser before any interface uses it.
