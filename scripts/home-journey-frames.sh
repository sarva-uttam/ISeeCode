#!/usr/bin/env bash
# HOME-SCROLL-JOURNEY: rebuilds Home's frame sequence (and the playback
# prototype's video) from the owner's footage, without audio. See
# docs/product/HOME-SCROLL-JOURNEY.md, sections 3 and 4.
#
# Usage: scripts/home-journey-frames.sh [path-to-ffmpeg]
# (or FFMPEG=…). Needs an ffmpeg with libwebp and libvpx-vp9. The files
# in the repository were made with ffmpeg N-123074-g4e32fb4c2a (Windows
# build, run from WSL); with it the frames rebuild byte for byte. The
# WebM's container header holds a random identifier, so it differs in
# those bytes only.
set -euo pipefail

FFMPEG="${1:-${FFMPEG:-ffmpeg}}"
cd "$(dirname "$0")/.."
SRC=assets/source/home-journey-original.mp4
OUT=assets/home/journey

# All 240 frames at the source's 1280 × 720, WebP quality 72, numbered from 000.
mkdir -p "$OUT"
"$FFMPEG" -v error -y -i "$SRC" -an -vf "scale=1280:-2:flags=lanczos" \
  -c:v libwebp -quality 72 -compression_level 6 -preset photo \
  -start_number 0 "$OUT/%03d.webp"

# The prototype's video: VP9, a keyframe every 6 frames.
"$FFMPEG" -v error -y -i "$SRC" -an -c:v libvpx-vp9 -b:v 0 -crf 34 -g 6 \
  -row-mt 1 -deadline good -cpu-used 2 prototypes/scroll-journey/journey-vp9-g6.webm

ls "$OUT" | wc -l
