#!/bin/sh
# Builds the logo and favicons from the robot portrait.
# 1. With the dev server running, open
#    http://localhost:5180/?portrait&px=1024&save&dist=1.32&ly=0.03&cy=0.1&yaw=-0.18&hx=0.3&hz=-0.3
#    (drop &save and &px, add &bg, to preview). It writes scripts/out/robot-portrait.png.
# 2. Run: npm run logo   (needs ImageMagick)
set -e
cd "$(dirname "$0")/.."
OUT=scripts/out
magick "$OUT/robot-portrait.png" -crop 820x820+120+110 +repage "$OUT/bust.png"
magick -size 512x512 radial-gradient:'#3b2a8f'-'#0c0a22' \
  \( "$OUT/bust.png" -resize 430x430 \) -gravity center -geometry +0+46 -compose Over -composite \
  \( -size 512x512 xc:black -fill white -draw "circle 256,256 256,4" \) -alpha off -compose CopyOpacity -composite \
  \( -size 512x512 xc:none -fill none -stroke '#9b7bff' -strokewidth 10 -draw "circle 256,256 256,9" \) -compose Over -composite \
  -depth 8 -strip "$OUT/logo-512.png"
mkdir -p public/brand
magick "$OUT/logo-512.png" -resize 180x180 -depth 8 -strip public/brand/apple-touch-icon.png
magick "$OUT/logo-512.png" -resize 96x96 -depth 8 -strip public/brand/logo-96.png
magick "$OUT/logo-512.png" -resize 32x32 -depth 8 -strip public/brand/favicon-32.png
magick "$OUT/logo-512.png" -define icon:auto-resize=48,32,16 public/favicon.ico
echo "logo built"
