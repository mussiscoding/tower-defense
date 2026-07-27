#!/usr/bin/env bash
# td-sprite compare — bake an SVG at 256+32, save as a NEW versioned iteration.
#
# Frame detection: if the SVG filename ends in "-f<N>" (e.g. sunflower-f2.svg),
# it's treated as frame N of the "sunflower" family. Otherwise it's frame 1
# of a family named after the whole stem (single-frame sprite, existing model).
#
# Auto-prune keeps the whole current family (all its frames), purges others.
# Iteration versions within each frame are preserved.
#
# If the new render is byte-identical to the previous version of this frame,
# no new version is created (avoids bloat from no-op reruns).
#
# Usage:  compare.sh path/to/sprite.svg

set -euo pipefail

if [ $# -lt 1 ]; then
  echo "Usage: $0 path/to/sprite.svg" >&2
  exit 1
fi

SVG="$1"
if [ ! -f "$SVG" ]; then
  echo "[error] SVG not found: $SVG" >&2
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../../../.." && pwd)"
PUBLIC="$REPO_ROOT/public"
MANIFEST="$PUBLIC/tdsprite-manifest.json"

if [ ! -d "$PUBLIC" ]; then
  echo "[error] public/ not found at $PUBLIC" >&2
  exit 1
fi

STEM="$(basename "$SVG" .svg)"
SVG_DIR="$(dirname "$SVG")"

# Bake to scratch first
"$SCRIPT_DIR/bake.sh" "$SVG" 256
"$SCRIPT_DIR/bake.sh" "$SVG" 32
SCRATCH_256="$SVG_DIR/${STEM}_256.png"
SCRATCH_32="$SVG_DIR/${STEM}_32.png"

# Update manifest + versioning + auto-prune
"$SCRIPT_DIR/.venv/bin/python3" - "$MANIFEST" "$STEM" "$SVG" "$PUBLIC" "$SCRATCH_256" "$SCRATCH_32" <<'PY'
import hashlib
import json
import os
import re
import shutil
import sys
from datetime import datetime, timezone

manifest_path, stem, source_svg, public_dir, scratch_256, scratch_32 = sys.argv[1:7]

def sha256(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(65536), b''):
            h.update(chunk)
    return h.hexdigest()

new_hash = sha256(scratch_256)

# Detect family + frame_num from stem (convention: <family>-f<N>)
m = re.match(r'(.+)-f(\d+)$', stem)
if m:
    family, frame_num = m.group(1), int(m.group(2))
else:
    family, frame_num = stem, 1

# Load manifest
try:
    with open(manifest_path) as f:
        data = json.load(f)
except (FileNotFoundError, json.JSONDecodeError):
    data = {"sprites": []}

sprites = data.setdefault("sprites", [])

# Find (or create) entry for this stem
entry = next((s for s in sprites if s.get("stem") == stem), None)
if entry is None:
    entry = {
        "stem": stem,
        "family": family,
        "frame_num": frame_num,
        "source_svg": os.path.abspath(source_svg),
        "versions": []
    }
    sprites.append(entry)

# Legacy migration
if "versions" not in entry:
    versions = []
    if entry.get("inspect"):
        versions.append({
            "v": 1, "inspect": entry["inspect"], "native": entry.get("native"),
            "added_at": entry.get("added_at"),
        })
    entry["versions"] = versions
    entry.pop("inspect", None); entry.pop("native", None); entry.pop("added_at", None)
entry.setdefault("family", family)
entry.setdefault("frame_num", frame_num)

versions = entry["versions"]
next_v = max((v["v"] for v in versions), default=0) + 1

# Dedupe against latest version of THIS frame
latest = versions[0] if versions else None
if latest and latest.get("hash") == new_hash:
    print(f'[compare] {stem}: no change since v{latest["v"]}, skipping new version')
    os.remove(scratch_256); os.remove(scratch_32)
    # Still auto-prune below so a switch to a new family still cleans up
else:
    inspect_name = f'tdsprite-{stem}-v{next_v}-256.png'
    native_name  = f'tdsprite-{stem}-v{next_v}-32.png'
    shutil.copy2(scratch_256, os.path.join(public_dir, inspect_name))
    shutil.copy2(scratch_32,  os.path.join(public_dir, native_name))
    os.remove(scratch_256); os.remove(scratch_32)
    versions.insert(0, {
        "v": next_v,
        "inspect": f"/{inspect_name}",
        "native":  f"/{native_name}",
        "hash": new_hash,
        "added_at": datetime.now(timezone.utc).isoformat(),
    })
    entry["source_svg"] = os.path.abspath(source_svg)
    entry["latest_v"] = next_v
    print(f'[compare] {stem} (family {family}, frame {frame_num}): wrote v{next_v}')

# Auto-prune: keep the whole current family (all frames), drop sprites of other families
kept = [s for s in sprites if s.get("family") == family]
data["sprites"] = kept

# Compute all keep-paths
keep_paths = set()
for s in kept:
    for v in s.get("versions", []):
        keep_paths.add(v['inspect'].lstrip('/'))
        keep_paths.add(v['native'].lstrip('/'))
for r in data.get('references', []):
    keep_paths.add(r['png'].lstrip('/'))

# Delete orphan tdsprite-*.png files
for f in os.listdir(public_dir):
    if f.startswith('tdsprite-') and f.endswith('.png') and f not in keep_paths and 'ref-' not in f:
        os.remove(os.path.join(public_dir, f))

with open(manifest_path, "w") as f:
    json.dump(data, f, indent=2)
PY

echo ""
echo "[view] http://localhost:5173/sprite-comparison.html"
