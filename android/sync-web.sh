#!/usr/bin/env bash
# Nakili faili za app ya web ndani ya Android assets kabla ya ku-build
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/android/app/src/main/assets/www"
rm -rf "$DEST" && mkdir -p "$DEST"
cp "$ROOT/index.html" "$ROOT/manifest.webmanifest" "$ROOT/sw.js" "$DEST/"
cp -r "$ROOT/assets" "$DEST/"
# Biblia yenye leseni: tumia faili lililolindwa (.dat) pekee ndani ya APK
if [ -f "$DEST/assets/bible/bible.dat" ]; then rm -f "$DEST/assets/bible/bible.json"; fi
rm -f "$DEST/assets/bible/README.md"
echo "✓ Web files copied to $DEST"
