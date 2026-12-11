#!/bin/sh
# Dev-only test tones for the music studio (soft chord pads, 40 s each), used by
# the dev server until real songs are listed in content.music.tracks.
set -e
cd "$(dirname "$0")/.."
OUT=public/audio/dev
mkdir -p "$OUT"
pad() { # name f1 f2 f3
  ffmpeg -loglevel error -y \
    -f lavfi -i "sine=f=$2:d=40" -f lavfi -i "sine=f=$3:d=40" -f lavfi -i "sine=f=$4:d=40" \
    -filter_complex "amix=inputs=3:normalize=0,volume=0.18,tremolo=f=0.25:d=0.5,aecho=0.8:0.7:420:0.35,afade=t=in:d=3,afade=t=out:st=36:d=4" \
    -ac 2 -b:a 96k "$OUT/$1.mp3"
}
pad drift 220 277.18 329.63
pad orbit 196 246.94 293.66
pad nebula 174.61 220 261.63
echo "dev tones in $OUT"
