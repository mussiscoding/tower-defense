#!/usr/bin/env python3
"""
Replicate a tiny-rpg PNG sprite as an SVG built from unit-pixel <rect>s.

Every non-transparent pixel becomes one <rect> at (x*scale, y*scale) with
size (scale, scale), coloured with the pixel's RGB. The result is a pixel-
perfect reproduction of the reference — as SVG code we can then edit by
hand for variants (change palette, add gear, etc.).

Usage:
    from-reference.py INPUT.png OUTPUT.svg [--frame N] [--frame-width W]
                                            [--scale N] [--viewbox N]
                                            [--group NAME]

Options (all optional):
    --frame N          Which frame to extract from a sprite strip (default 0)
    --frame-width W    Frame width in pixels for strip mode (default: auto — full image)
    --scale N          SVG units per source pixel (default 2, matches our chunky style)
    --viewbox N        Square viewBox side length (default 64)
    --group NAME       Wrap the rects in a <g id="NAME"> group (default: no group)
"""

import argparse
import sys
from collections import defaultdict
from pathlib import Path

from PIL import Image


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument("--frame", type=int, default=0)
    ap.add_argument("--frame-width", type=int, default=None)
    ap.add_argument("--scale", type=int, default=2)
    ap.add_argument("--viewbox", type=int, default=64)
    ap.add_argument("--group", type=str, default=None)
    args = ap.parse_args()

    if not args.input.exists():
        sys.exit(f"[error] input not found: {args.input}")

    img = Image.open(args.input).convert("RGBA")
    frame_w = args.frame_width or img.width
    x0 = args.frame * frame_w
    if x0 + frame_w > img.width:
        sys.exit(f"[error] frame {args.frame} out of range (image width={img.width}, "
                 f"frame_width={frame_w})")

    frame = img.crop((x0, 0, x0 + frame_w, img.height))

    # Tight-crop to non-transparent pixels
    bbox = frame.getbbox()
    if bbox is None:
        sys.exit("[error] frame is entirely transparent")
    tight = frame.crop(bbox)
    print(f"[input]  {args.input.name} frame {args.frame}: cropped to {tight.size}")

    # Compute placement inside viewBox — bottom-centred by default,
    # so the feet sit above where a shadow ellipse would go.
    scale = args.scale
    sprite_w_svg = tight.width * scale
    sprite_h_svg = tight.height * scale
    if sprite_w_svg > args.viewbox or sprite_h_svg > args.viewbox:
        print(f"[warn]  sprite ({sprite_w_svg}×{sprite_h_svg} SVG units) is larger "
              f"than viewBox ({args.viewbox}²). Reducing scale may help.")
    x_off = (args.viewbox - sprite_w_svg) // 2
    # Bottom-align with a small gap for the ground shadow
    y_off = args.viewbox - sprite_h_svg - 4
    if y_off < 0:
        y_off = 0

    # Group rects by colour for compactness (fewer file bytes, easier to
    # search/replace when swapping palettes)
    by_colour = defaultdict(list)
    pixels = tight.load()
    for y in range(tight.height):
        for x in range(tight.width):
            r, g, b, a = pixels[x, y]
            if a < 128:  # transparent
                continue
            hex_colour = f"#{r:02x}{g:02x}{b:02x}"
            by_colour[hex_colour].append((x, y))

    # Emit SVG
    lines = [
        f'<!-- Replicated from {args.input.name} (frame {args.frame}).',
        f'     Source pixels: {tight.width}×{tight.height}. SVG scale: {scale}× per pixel.',
        f'     Rects are grouped by colour for compactness. Each rect is one source pixel.',
        f'     Edit by finding the rects for the pixels you want to change. -->',
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {args.viewbox} {args.viewbox}" shape-rendering="crispEdges">',
    ]
    indent = "  "
    if args.group:
        lines.append(f'{indent}<g id="{args.group}">')
        indent = "    "

    # Emit in a deterministic order (darkest to lightest, roughly — helps
    # with layering if we later composite groups)
    def brightness(hex_colour):
        r = int(hex_colour[1:3], 16)
        g = int(hex_colour[3:5], 16)
        b = int(hex_colour[5:7], 16)
        return r + g + b

    for colour in sorted(by_colour.keys(), key=brightness):
        coords = by_colour[colour]
        lines.append(f'{indent}<!-- {colour} ({len(coords)}px) -->')
        lines.append(f'{indent}<g fill="{colour}">')
        for (x, y) in coords:
            sx = x_off + x * scale
            sy = y_off + y * scale
            lines.append(f'{indent}  <rect x="{sx}" y="{sy}" width="{scale}" height="{scale}"/>')
        lines.append(f'{indent}</g>')

    if args.group:
        lines.append('  </g>')
    lines.append('</svg>')

    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text("\n".join(lines) + "\n")
    total_rects = sum(len(v) for v in by_colour.values())
    print(f"[output] {args.output}: {total_rects} rects across {len(by_colour)} colours")


if __name__ == "__main__":
    main()
