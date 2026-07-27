#!/usr/bin/env python3
"""
Preprocess an external reference image (screenshot, upscaled pixel art) into
a clean small-pixel-grid PNG ready for tracing.

Uses the K-Centroid algorithm: for each block of source pixels, run k-means
(k=2 by default) and emit the centroid of the largest cluster. This preserves
the dominant colour intent per block instead of nearest-neighbour's random
pixel sampling — fixes wrong-colour-dominance, structural distortion, and
detail-bleeding-into-fills failures documented against nearest-neighbour.

Based on Astropulse's K-Centroid Aseprite extension (2023) — de-facto standard
for pixel-art downscaling. Ported to Python for our trace pipeline.

Usage:
  preprocess.py INPUT.png OUTPUT.png --target 48 [--k 2] [--iters 3]
                                     [--bg-remove hex_or_auto]
                                     [--palette-quantize N]

Options:
  --target N          Longest side of output in pixels (default: 48).
                      Block size auto-derived: src_dim // N.
  --k N               Number of clusters per block (default 2 — foreground/bg).
                      Use 3 if a block typically holds 3 distinct colours.
  --iters N           k-means iterations per block (default 3, more is slower
                      and rarely better for pixel art).
  --bg-remove COLOUR  "auto" to use top-left pixel, or a hex like "#6c9340",
                      or "none" to keep everything. Removed pixels become
                      transparent BEFORE the block clustering runs.
  --bg-tolerance N    RGB distance for background matching (default 15).
  --palette-quantize N  Snap final palette to N colours via MEDIANCUT
                        AFTER K-Centroid (default: no quantisation).
"""

import argparse
import sys
import warnings
from pathlib import Path

import numpy as np
from PIL import Image
from sklearn.cluster import KMeans

warnings.filterwarnings("ignore", category=UserWarning, module="sklearn")
warnings.filterwarnings("ignore", message="Number of distinct clusters")


def strip_background(img: Image.Image, bg_spec: str, tol: int) -> Image.Image:
    """Make near-background pixels fully transparent."""
    if bg_spec == "none":
        return img
    arr = np.array(img)
    if bg_spec == "auto":
        bg = tuple(arr[0, 0][:3])
    else:
        h = bg_spec.lstrip("#")
        bg = (int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16))
    # Distance in L1 for each channel
    dist = np.abs(arr[:, :, :3].astype(int) - np.array(bg)).sum(axis=2)
    mask = dist <= tol * 3
    arr[mask, 3] = 0
    return Image.fromarray(arr, "RGBA")


def k_centroid(src: Image.Image, out_w: int, out_h: int,
               k: int, iters: int) -> Image.Image:
    """K-Centroid downsample. Per-block k-means, keep largest-cluster centroid."""
    arr = np.array(src.convert("RGBA"))
    src_h, src_w = arr.shape[:2]
    bh = src_h // out_h
    bw = src_w // out_w
    if bh == 0 or bw == 0:
        sys.exit(f"[error] target ({out_w}x{out_h}) larger than source ({src_w}x{src_h})")

    out = np.zeros((out_h, out_w, 4), dtype=np.uint8)
    for y in range(out_h):
        for x in range(out_w):
            block = arr[y * bh:(y + 1) * bh, x * bw:(x + 1) * bw].reshape(-1, 4)
            opaque = block[block[:, 3] > 127]
            if len(opaque) < k:
                # Not enough opaque pixels to cluster — treat as background
                out[y, x] = [0, 0, 0, 0]
                continue
            rgb = opaque[:, :3].astype(np.float64)
            km = KMeans(n_clusters=k, n_init=1, max_iter=iters,
                        random_state=1).fit(rgb)
            counts = np.bincount(km.labels_)
            biggest = int(counts.argmax())
            centre = km.cluster_centers_[biggest].astype(np.uint8)
            out[y, x] = [centre[0], centre[1], centre[2], 255]
    return Image.fromarray(out, "RGBA")


def palette_quantize(img: Image.Image, n_colours: int) -> Image.Image:
    """Snap to N-colour palette via MEDIANCUT, preserving alpha."""
    rgb = img.convert("RGB").quantize(colors=n_colours,
                                      method=Image.Quantize.MEDIANCUT).convert("RGB")
    alpha = img.split()[3]
    return Image.merge("RGBA", (*rgb.split(), alpha))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input", type=Path)
    ap.add_argument("output", type=Path)
    ap.add_argument("--target", type=int, default=48)
    ap.add_argument("--k", type=int, default=2)
    ap.add_argument("--iters", type=int, default=3)
    ap.add_argument("--bg-remove", type=str, default="auto")
    ap.add_argument("--bg-tolerance", type=int, default=15)
    ap.add_argument("--palette-quantize", type=int, default=0)
    args = ap.parse_args()

    if not args.input.exists():
        sys.exit(f"[error] input not found: {args.input}")

    img = Image.open(args.input).convert("RGBA")
    print(f"[input] {args.input.name}: {img.size}")

    # Strip background BEFORE clustering — so transparent pixels don't bias the k-means
    img = strip_background(img, args.bg_remove, args.bg_tolerance)

    # Derive output dimensions preserving aspect ratio, longest side = target
    if img.width >= img.height:
        out_w = args.target
        out_h = max(1, round(args.target * img.height / img.width))
    else:
        out_h = args.target
        out_w = max(1, round(args.target * img.width / img.height))

    print(f"[k-centroid] {img.size} → {out_w}×{out_h}, k={args.k}, iters={args.iters}")
    out = k_centroid(img, out_w, out_h, args.k, args.iters)

    if args.palette_quantize > 0:
        out = palette_quantize(out, args.palette_quantize)
        print(f"[palette-quantize] → {args.palette_quantize} colours")

    # Tight-crop to visible pixels
    bbox = out.getbbox()
    if bbox:
        out = out.crop(bbox)
        print(f"[tight-crop] {out.size}")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    out.save(args.output)
    print(f"[output] {args.output}")


if __name__ == "__main__":
    main()
