#!/bin/sh
# Makes the football clips on the website's TV from Mixkit footage.
# Each one carries the "Mixkit Stock Video Free License" (commercial use, no credit needed).
# Check the clip's own page before adding another: some Mixkit clips are "Restricted".
set -e
OUT="$(cd "$(dirname "$0")/.." && pwd)/docs/assets/tv"; mkdir -p "$OUT"
T="$(mktemp -d)"
# The footage is 24 frames a second, which judders on a 60 Hz screen: draw the frames in between (slow, several minutes).
SMOOTH="minterpolate=fps=60:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1"
make_() { # name, longest length in seconds, clip ids in playing order
  n=$1; len=$2; shift 2; in=""; f=""; c=""; k=0
  for id in "$@"; do
    curl -fsSL --retry 3 -o "$T/$id.mp4" "https://assets.mixkit.co/videos/$id/$id-720.mp4"
    in="$in -i $T/$id.mp4"
    f="$f[$k:v]scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1,format=yuv420p[v$k];"; c="$c[v$k]"; k=$((k+1))
  done
  ffmpeg -v error -y $in -filter_complex "$f${c}concat=n=$k:v=1,$SMOOTH[o]" -map "[o]" -t "$len" -an \
    -c:v libx264 -preset slow -crf 25 -movflags +faststart "$OUT/$n.mp4"
  ffmpeg -v error -y -i "$OUT/$n.mp4" -vf scale=480:-2,fps=30 -an -c:v libx264 -preset slow -crf 28 -movflags +faststart "$OUT/$n-p.mp4" # floating window
  ffmpeg -v error -y -i "$OUT/$n.mp4" -vf scale=960:-2,fps=30 -an -c:v libx264 -profile:v main -preset slow -crf 26 -movflags +faststart "$OUT/$n-m.mp4" # phones
  ffmpeg -v error -y -ss 1 -i "$OUT/$n.mp4" -frames:v 1 -q:v 4 "$OUT/$n.jpg"
  ffmpeg -v error -y -ss 1 -i "$OUT/$n.mp4" -frames:v 1 -vf scale=320:-1 -q:v 5 "$OUT/$n-s.jpg"
}
make_ night 14 43494 43495
make_ dusk 17 43482 43485 43484
make_ day 14 43499 43481
ls -la "$OUT"
