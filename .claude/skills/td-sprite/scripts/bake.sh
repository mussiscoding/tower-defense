#!/usr/bin/env bash
# td-sprite bake — renders an SVG to PNG at a chosen size.
# On first run: creates .venv/ next to this script and installs Pillow.
# Usage:  bake.sh path/to/sprite.svg [size]   (size defaults to 256)
# Output: path/to/sprite_<size>.png

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 path/to/sprite.svg [size]" >&2
  echo "  size defaults to 256 (author-time preview). Use 32 for game-native." >&2
  exit 1
fi

SVG="$1"
SIZE="${2:-256}"

if [ ! -f "$SVG" ]; then
  echo "[error] SVG not found: $SVG" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
VENV="$SCRIPT_DIR/.venv"
FORGE="$SCRIPT_DIR/sprite-forge.py"

# ── Ensure venv + Pillow (first-run setup) ─────────────────────────────
if [ ! -d "$VENV" ]; then
  echo "[setup] Creating venv at $VENV"
  python3 -m venv "$VENV"
  "$VENV/bin/pip" install --quiet Pillow
  echo "[setup] Done"
fi

# ── Ensure rsvg-convert ────────────────────────────────────────────────
if ! command -v rsvg-convert >/dev/null 2>&1; then
  echo "[error] rsvg-convert not found. Install with: brew install librsvg" >&2
  exit 1
fi

# ── Bake ───────────────────────────────────────────────────────────────
STEM="$(dirname "$SVG")/$(basename "$SVG" .svg)"
OUTPUT="${STEM}_${SIZE}.png"

"$VENV/bin/python3" "$FORGE" "$SVG" \
  --frames 1 --no-gif --no-meta \
  --size "$SIZE" \
  --output "$OUTPUT"

echo "[bake] $OUTPUT"
