#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
DIST_DIR="$ROOT_DIR/dist"
TMP_DIR="$ROOT_DIR/.build_tmp"

VERSION="$(node -p "require('$ROOT_DIR/manifest.json').version")"
NAME="litedark-mv3-v${VERSION}"
ZIP_PATH="$DIST_DIR/${NAME}.zip"

rm -rf "$TMP_DIR"
mkdir -p "$TMP_DIR" "$DIST_DIR"

cp "$ROOT_DIR/manifest.json" "$TMP_DIR/"
cp -R "$ROOT_DIR/src" "$TMP_DIR/"
cp -R "$ROOT_DIR/icons" "$TMP_DIR/"
cp "$ROOT_DIR/README.md" "$TMP_DIR/"

(
  cd "$TMP_DIR"
  zip -qr "$ZIP_PATH" .
)

rm -rf "$TMP_DIR"

echo "Created: $ZIP_PATH"
