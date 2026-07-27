#!/usr/bin/env python3
"""
Add a 1-pixel silhouette outline to a trace SVG.

K-Centroid preprocessing strips thin outline pixels because they're never the
majority in any per-block cluster. This restores the outline post-trace: for
each occupied pixel in the SVG, any of its 4 neighbours that ISN'T occupied
gets an outline pixel added there. The outline group is drawn first (behind
sprite pixels), so it's only visible on the silhouette edge where no sprite
pixel covers it.

Usage:
    add_outline.py INPUT.svg [--colour #1a1010] [--output PATH]

Options:
    --colour COLOUR  Outline fill (default: #1a1010, matches td palette)
    --output PATH    Write result here (default: overwrite INPUT in place)
"""

import argparse
import re
import sys
from pathlib import Path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input", type=Path)
    ap.add_argument("--colour", default="#1a1010")
    ap.add_argument("--output", type=Path, default=None)
    args = ap.parse_args()

    if not args.input.exists():
        sys.exit(f"[error] input not found: {args.input}")

    out_path = args.output or args.input
    svg = args.input.read_text()

    # Remove any pre-existing outline group so we can regenerate cleanly
    svg = re.sub(
        r'\s*<!-- outline[^\n]*-->\s*\n\s*<g fill="#[a-f0-9]+">.*?</g>\s*\n?',
        '',
        svg,
        flags=re.DOTALL
    )

    # Parse sprite pixel positions + rect size (all rects same size in trace output)
    grid = set()
    rect_size = None
    for r in re.finditer(r'<rect x="(\d+)" y="(\d+)" width="(\d+)"', svg):
        x, y, w = int(r.group(1)), int(r.group(2)), int(r.group(3))
        rect_size = w
        grid.add((x, y))

    if not grid:
        sys.exit("[error] no rects found in SVG — nothing to outline")

    # Neighbours of every occupied pixel that aren't themselves occupied = outline
    outline = set()
    for (x, y) in grid:
        for dx, dy in [(-rect_size, 0), (rect_size, 0), (0, -rect_size), (0, rect_size)]:
            n = (x + dx, y + dy)
            if n not in grid:
                outline.add(n)

    rects = '\n'.join(
        f'  <rect x="{x}" y="{y}" width="{rect_size}" height="{rect_size}"/>'
        for (x, y) in sorted(outline)
    )
    group = (
        f'\n  <!-- outline (1-px silhouette ring, {args.colour}) -->\n'
        f'  <g fill="{args.colour}">\n{rects}\n  </g>\n'
    )

    # Insert outline group right after the <svg ...> opening tag so it renders behind
    m = re.search(r'<svg[^>]*>', svg)
    if not m:
        sys.exit("[error] no <svg> tag found")
    new_svg = svg[:m.end()] + group + svg[m.end():].lstrip('\n')

    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(new_svg)
    print(f'[outline] wrote {out_path}: {len(outline)} outline px around {len(grid)} sprite px')


if __name__ == "__main__":
    main()
