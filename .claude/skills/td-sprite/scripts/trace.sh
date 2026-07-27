#!/usr/bin/env bash
# td-sprite trace — Phase 0 of every sprite creation. Starts with an existing
# tiny-rpg sprite as reference, generates a pixel-perfect SVG replica, and
# drops both the reference and the replica into the viewer so the user can
# confirm we're tracing from the right thing before we start editing.
#
# Usage:  trace.sh REFERENCE.png OUTPUT.svg [--frame N] [--frame-width W]
# Example:
#   trace.sh src/assets/enemies/tiny-rpg/Orc_Walk.png \
#            src/assets/enemies/generated/goblin_idle.svg \
#            --frame 0 --frame-width 100
#
# After running, ALWAYS report to the user:
#   "I'm going to trace over <REFERENCE>, frame <N>.
#    View at http://localhost:5173/sprite-comparison.html
#    (Reference is marked REFERENCE. Any variant we make is edited from the trace SVG.)"

set -euo pipefail

if [ $# -lt 2 ]; then
  echo "Usage: $0 REFERENCE.png OUTPUT.svg [--frame N] [--frame-width W]" >&2
  exit 1
fi

REFERENCE="$1"
OUTPUT="$2"
shift 2

if [ ! -f "$REFERENCE" ]; then
  echo "[error] reference not found: $REFERENCE" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
PUBLIC="$REPO_ROOT/public"
MANIFEST="$PUBLIC/tdsprite-manifest.json"

# Ensure venv exists (compare.sh does this on first run, but trace may run first)
if [ ! -d "$SCRIPT_DIR/.venv" ]; then
  echo "[setup] Creating venv"
  python3 -m venv "$SCRIPT_DIR/.venv"
  "$SCRIPT_DIR/.venv/bin/pip" install --quiet Pillow
fi

PY="$SCRIPT_DIR/.venv/bin/python3"

# ── Generate the SVG replica ─────────────────────────────────────────────
"$PY" "$SCRIPT_DIR/from-reference.py" "$REFERENCE" "$OUTPUT" "$@"

# ── Extract + save the tightly-cropped reference PNG for the viewer ──────
REF_BASENAME="$(basename "$REFERENCE" .png)"
FRAME_ARG=0
FRAME_WIDTH_ARG=""
while [ $# -gt 0 ]; do
  case "$1" in
    --frame) FRAME_ARG="$2"; shift 2 ;;
    --frame-width) FRAME_WIDTH_ARG="$2"; shift 2 ;;
    *) shift ;;
  esac
done

REF_STEM="ref-${REF_BASENAME}-f${FRAME_ARG}"
REF_PNG_PATH="$PUBLIC/tdsprite-${REF_STEM}.png"

"$PY" - "$REFERENCE" "$REF_PNG_PATH" "$FRAME_ARG" "$FRAME_WIDTH_ARG" <<'PY'
import sys
from PIL import Image

ref_path, out_path, frame_str, frame_w_str = sys.argv[1:5]
frame = int(frame_str)
img = Image.open(ref_path).convert("RGBA")
frame_w = int(frame_w_str) if frame_w_str else img.width
x0 = frame * frame_w
tight_frame = img.crop((x0, 0, x0 + frame_w, img.height))
bbox = tight_frame.getbbox()
tight = tight_frame.crop(bbox) if bbox else tight_frame
tight.save(out_path)
print(f"[ref-png] {out_path}: {tight.size}")
PY

# ── Update manifest: add reference entry + kick off the trace bake ───────
"$PY" - "$MANIFEST" "$REF_STEM" "$REFERENCE" "$FRAME_ARG" <<'PY'
import json, os, sys
from datetime import datetime, timezone

manifest_path, ref_stem, ref_source, frame_str = sys.argv[1:5]
try:
    with open(manifest_path) as f:
        data = json.load(f)
except (FileNotFoundError, json.JSONDecodeError):
    data = {"sprites": []}

references = data.setdefault("references", [])
new_ref = {
    "stem": ref_stem,
    "png": f"/tdsprite-{ref_stem}.png",
    "source_ref": os.path.abspath(ref_source),
    "frame": int(frame_str),
    "added_at": datetime.now(timezone.utc).isoformat(),
}
# Auto-prune: keep only the new reference. Deletes orphan reference PNGs.
old_ref_pngs = {r['png'].lstrip('/') for r in references if r.get('stem') != ref_stem}
data["references"] = [new_ref]

# Delete orphan reference PNGs from public/
import glob
public_dir = os.path.dirname(manifest_path)
for orphan in old_ref_pngs:
    fp = os.path.join(public_dir, orphan)
    if os.path.exists(fp):
        os.remove(fp)

with open(manifest_path, "w") as f:
    json.dump(data, f, indent=2)
PY

# ── Bake the trace SVG and add it to the sprites list via compare.sh ─────
"$SCRIPT_DIR/compare.sh" "$OUTPUT"

echo ""
echo "[trace] reference:  $REFERENCE (frame $FRAME_ARG)"
echo "[trace] output SVG: $OUTPUT"
echo "[trace] view:       http://localhost:5173/sprite-comparison.html"
