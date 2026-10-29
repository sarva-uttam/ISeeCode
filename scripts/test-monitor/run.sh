#!/bin/bash
# Runs the browser suite (or any Playwright arguments) while recording machine
# conditions, so a timing failure can be traced to the machine or the app
# (docs/product/TEST-RELIABILITY.md). Linux only (reads /proc).
#   scripts/test-monitor/run.sh <out-dir> [playwright args...]
# Then: node scripts/test-monitor/report.mjs <out-dir> [--all-runtime]
set -u
out=$(realpath -m "$1"); shift
mkdir -p "$out"
here=$(dirname "$(realpath "$0")")
cd "$here/../.."
node "$here/sampler.mjs" "$out/sched.jsonl" &
sampler=$!
start=$(date +%s)
PLAYWRIGHT_JSON_OUTPUT_NAME="$out/results.json" npx playwright test --reporter=list,json "$@" 2>&1 | tee "$out/list.log"
code=${PIPESTATUS[0]}
kill $sampler
echo "exit=$code minutes=$(( ($(date +%s) - start) / 60 ))" | tee "$out/done.txt"
exit $code
