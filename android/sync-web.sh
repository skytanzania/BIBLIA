#!/usr/bin/env bash
# Nakili faili za app ya web ndani ya Android assets kabla ya ku-build
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DEST="$ROOT/android/app/src/main/assets/www"
rm -rf "$DEST" && mkdir -p "$DEST"
cp "$ROOT/index.html" "$ROOT/manifest.webmanifest" "$ROOT/sw.js" "$DEST/"
cp -r "$ROOT/assets" "$DEST/"
echo "✓ Web files copied to $DEST"
