#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
EXT_DIR="$ROOT_DIR/subtext"
OUT_DIR="$ROOT_DIR/safari"

if ! xcrun --find safari-web-extension-converter >/dev/null 2>&1; then
  echo "Error: safari-web-extension-converter was not found." >&2
  echo "Install full Xcode from the Mac App Store, then select it with:" >&2
  echo "  sudo xcode-select -s /Applications/Xcode.app/Contents/Developer" >&2
  exit 1
fi

echo "Converting $EXT_DIR into Safari Web Extension Xcode project at $OUT_DIR..."
xcrun safari-web-extension-converter "$EXT_DIR" \
  --project-location "$OUT_DIR" \
  --app-name "Subtext" \
  --bundle-identifier "com.subtext.extension" \
  --force \
  --no-open

echo "Done! Open $OUT_DIR/Subtext/Subtext.xcodeproj in Xcode to build and enable in Safari."
