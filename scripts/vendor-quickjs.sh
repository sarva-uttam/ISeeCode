#!/usr/bin/env bash
# Reproduces ui/vendor/quickjs/ (the JavaScript runtime used by Run) from the
# npm registry. Not part of the app build: run it only to verify or update the
# vendored files, then review the diff and the printed checksums.
#
#   bash scripts/vendor-quickjs.sh [output-dir]
#
# 1. Downloads the pinned package tarballs with `npm pack`.
# 2. Checks each tarball against the registry's published sha512 integrity.
# 3. Copies the WebAssembly engine byte-for-byte and the licence text.
# 4. Bundles the JavaScript loader into one classic script with a pinned
#    esbuild (a build tool only; nothing from esbuild is shipped).
# 5. Prints SHA-256 checksums for ui/js/run/runtimeManifest.js.
set -euo pipefail

VERSION="0.32.0"
ESBUILD="esbuild@0.28.2"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="${1:-$ROOT/ui/vendor/quickjs}"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

declare -A INTEGRITY=(
  ["quickjs-emscripten-core"]="sha512-QFnPfjFey8EqknSrSxe1hZrf1/8z7/6s1QzGOmKo6++02r7QRRX7ZoyNaZh7JuVjWsVW87KnQrbZqnHkOAzUyg=="
  ["@jitl/quickjs-wasmfile-release-sync"]="sha512-BKNDI/TPBfGlLNGYpLrhcDGXmIk4xHm4MRAisOBnOzpXVn9HZWsfmMAc9WMBrAHjvvds6HOikKeaOBKdPdpVrg=="
  ["@jitl/quickjs-ffi-types"]="sha512-v9T+GQpmk43VDJ7d72sf0Nexhk+ArvtUihW27dy7lqAl0zBObFKtSBBIm5RBjwIhE8VwsPPm9PNuvPvNqLWUEg=="
)

cd "$WORK"
mkdir -p node_modules/@jitl
for pkg in "${!INTEGRITY[@]}"; do
  tgz="$(npm pack --silent "$pkg@$VERSION")"
  actual="sha512-$(openssl dgst -sha512 -binary "$tgz" | base64 -w0)"
  if [[ "$actual" != "${INTEGRITY[$pkg]}" ]]; then
    echo "Integrity mismatch for $pkg: $actual" >&2
    exit 1
  fi
  mkdir -p "node_modules/$pkg"
  tar -xzf "$tgz" -C "node_modules/$pkg" --strip-components=1
  echo "verified $pkg@$VERSION ($actual)"
done

cat > entry.mjs <<'EOF'
import { newQuickJSWASMModuleFromVariant, newVariant, shouldInterruptAfterDeadline } from "quickjs-emscripten-core";
import variant from "@jitl/quickjs-wasmfile-release-sync";
globalThis.ISeeCodeQuickJS = { newQuickJSWASMModuleFromVariant, newVariant, shouldInterruptAfterDeadline, variant };
EOF

npx --yes "$ESBUILD" entry.mjs --bundle --format=iife --platform=browser \
  --target=es2020 --minify --legal-comments=inline --log-level=error \
  --outfile=quickjs-runtime.js

mkdir -p "$OUT"
cp quickjs-runtime.js "$OUT/quickjs-runtime.js"
cp node_modules/@jitl/quickjs-wasmfile-release-sync/dist/emscripten-module.wasm "$OUT/quickjs.wasm"
cp node_modules/@jitl/quickjs-wasmfile-release-sync/LICENSE "$OUT/LICENSE"

echo
echo "SHA-256 (copy into ui/js/run/runtimeManifest.js and ui/vendor/quickjs/README.md):"
(cd "$OUT" && sha256sum quickjs-runtime.js quickjs.wasm LICENSE)
