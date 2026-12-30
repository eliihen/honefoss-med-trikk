#!/usr/bin/env bash
# Renders the OpenMSX tracks to public/music/*.mp3 from the MIDI sources in public/music/src.
# Needs fluidsynth, ffmpeg and FluidR3_GM.sf2 (Debian/Ubuntu: apt install fluidsynth ffmpeg fluid-soundfont-gm).
set -euo pipefail
cd "$(dirname "$0")/../public/music"
SF=${SF:-/usr/share/sounds/sf2/FluidR3_GM.sf2}; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
for mid in src/*.mid; do
  b=$(basename "$mid" .mid)
  fluidsynth -ni -q -g 0.15 -r 44100 -F "$tmp/$b.wav" "$SF" "$mid"
  # same loudness for every track: -18 LUFS, with the peaks held below clipping
  lufs=$(ffmpeg -hide_banner -nostats -i "$tmp/$b.wav" -af ebur128 -f null - 2>&1 | awk '/^ +I:/ { v = $2 } END { print v }')
  gain=$(awk "BEGIN { print -18 - ($lufs) }")
  ffmpeg -v error -y -i "$tmp/$b.wav" -af "volume=${gain}dB,alimiter=limit=0.84:level=false" -ar 32000 -map_metadata -1 -c:a libmp3lame -b:a 80k "$b.mp3"
  echo "$b"
done
