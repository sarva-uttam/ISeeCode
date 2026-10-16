#!/usr/bin/env bash
# Build the teaching-language CLI and native test suite, then run the suite.
# Uses CMake when available; otherwise compiles directly with $CXX (default g++).
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT="$ROOT/build/native"
mkdir -p "$OUT"

if command -v cmake >/dev/null 2>&1; then
  cmake -S "$ROOT" -B "$OUT" -DCMAKE_BUILD_TYPE=Debug >/dev/null
  cmake --build "$OUT" -j >/dev/null
  cd "$OUT/Tests" && ctest --output-on-failure
  exit $?
fi

CXX="${CXX:-g++}"
FLAGS=(-std=c++20 -Wall -Wextra -Wpedantic -I"$ROOT/src")
CORE=(
  "$ROOT/src/lexer/lexer.cpp"
  "$ROOT/src/parser/parser.cpp"
  "$ROOT/src/runtime/evaluator.cpp"
  "$ROOT/src/trace/json_writer.cpp"
  "$ROOT/src/trace/trace.cpp"
  "$ROOT/src/wasm/runner.cpp"
)

"$CXX" "${FLAGS[@]}" -o "$OUT/vi" "$ROOT/src/main.cpp" "${CORE[@]}"
"$CXX" "${FLAGS[@]}" -o "$OUT/vi_tests" "$ROOT"/Tests/*.cpp "${CORE[@]}"

# Conformance tests write temporary files into the working directory.
mkdir -p "$OUT/run"
cd "$OUT/run"
VI_CLI="$OUT/vi" "$OUT/vi_tests"
