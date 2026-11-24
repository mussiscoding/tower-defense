#!/usr/bin/env python3
"""Per-element mage sprites: a material-aware palette swap of src/assets/mages/*.png.

Each pixel of the base mage is sorted into a material (outline, wood, skin, hair,
cape, robe) by hue and brightness, then a theme maps that material's brightness
onto a new colour ramp, keeping the original shading. Works on every animation
frame, so the attack cycle stays consistent with no per-frame drawing.

Usage: mage_recolor.py [element ...] [--preview out.png]
  Writes sprite-demo/mages/<element>/<Frame>.png for all 8 frames (all elements
  by default). Review them at http://localhost:5173/sprite-demo/mages.html, then
  copy approved frames into src/assets/mages/<element>/ to ship.
  --preview renders base / material classes / recoloured for two frames.
"""
import colorsys, sys
from pathlib import Path
from PIL import Image

REPO = Path(__file__).resolve().parents[4]
MAGES = REPO / "src/assets/mages"
DEMO = REPO / "sprite-demo/mages"
FRAMES = ["Idle"] + [f"Attack{i}" for i in range(1, 8)]


def hx(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def ramp(stops, t):
    t = max(0.0, min(1.0, t))
    seg = t * (len(stops) - 1)
    i = min(int(seg), len(stops) - 2)
    return lerp(stops[i], stops[i + 1], seg - i)


def classify(r, g, b):
    h, s, v = colorsys.rgb_to_hsv(r / 255, g / 255, b / 255)
    deg = h * 360
    if v < 0.2:
        return "outline", v
    if 15 <= deg <= 55 and s > 0.28:
        return "wood", v
    # Shaded wood and leather (staff's dark side, belt, boots) is a dull warm brown.
    if (deg >= 320 or deg <= 30) and s >= 0.13 and v <= 0.5:
        return "wood", v
    if (deg >= 320 or deg <= 35) and v > 0.5:
        return "skin", v
    if 200 <= deg <= 290 and v > 0.55:
        return "hair", v
    if 200 <= deg <= 290 and s > 0.18 and v >= 0.3:
        return "cape", v
    return "robe", v


THEMES = {
    "fire": {
        "hair": [hx("#d83a1a"), hx("#ff8a1a"), hx("#ffcc00"), hx("#ffe680")],
        "robe": [hx("#2a0c0c"), hx("#5a1a14"), hx("#8a2a1a")],
        "cape": [hx("#5a120c"), hx("#a82a14"), hx("#d83a1a"), hx("#ff8a1a")],
    },
    "ice": {
        "hair": [hx("#6fa8e8"), hx("#bfe0ff"), hx("#f4f4f8"), hx("#ffffff")],
        "robe": [hx("#141a3a"), hx("#22306a"), hx("#34489a")],
        "cape": [hx("#22306a"), hx("#4a6ad0"), hx("#6fa8e8"), hx("#bfe0ff")],
    },
    "earth": {
        "hair": [hx("#2a4a1a"), hx("#5a8a3a"), hx("#7cb050"), hx("#b8d878")],
        "robe": [hx("#2a1a0c"), hx("#4a2c14"), hx("#6a4020")],
        "cape": [hx("#2a4a1a"), hx("#3e6a28"), hx("#5a8a3a"), hx("#7cb050")],
    },
    "air": {
        "hair": [hx("#a0a4b0"), hx("#c8ccd8"), hx("#f4f4f8"), hx("#ffffff")],
        "robe": [hx("#3a4450"), hx("#5a6878"), hx("#7a8a9a")],
        "cape": [hx("#3a6a8a"), hx("#5a94b4"), hx("#7eacc4"), hx("#bfe0ff")],
    },
}

# Brightness range of each material in the source, used to normalise the ramp.
RANGES = {"robe": (0.2, 0.45), "cape": (0.3, 0.6), "hair": (0.55, 0.9)}


def classify_image(img):
    p = img.load()
    cls = {}
    for y in range(img.height):
        for x in range(img.width):
            r, g, b, a = p[x, y]
            if a:
                cls[(x, y)] = classify(r, g, b)
    # Hair's darker edge pixels read as cape; reclaim cape pixels that sit mostly among hair.
    fixed = dict(cls)
    for (x, y), (c, v) in cls.items():
        if c != "cape":
            continue
        n = [cls.get((x + dx, y + dy), ("", 0))[0] for dx in (-1, 0, 1) for dy in (-1, 0, 1)]
        if n.count("hair") > n.count("cape") - 1:
            fixed[(x, y)] = ("hair", v)
    return fixed


def recolor(img, theme, debug=False):
    img = img.convert("RGBA")
    out = img.copy()
    p, o = img.load(), out.load()
    dbg = {"outline": (0, 0, 0), "wood": (160, 100, 40), "skin": (255, 190, 170),
           "hair": (255, 255, 255), "cape": (60, 90, 255), "robe": (120, 120, 120)}
    for (x, y), (c, v) in classify_image(img).items():
        a = p[x, y][3]
        if debug:
            o[x, y] = dbg[c] + (a,)
            continue
        stops = theme.get(c)
        if not stops:
            continue
        lo, hi = RANGES[c]
        o[x, y] = ramp(stops, (v - lo) / (hi - lo)) + (a,)
    return out


# ── Elemental tier: per-element additions drawn on top of the recolour ──────
# Experimental. Positions come from the material map, so they follow the pose.
OUTLINE = hx("#1a1010")


def hair_tops(cls):
    """Top hair pixel per column, head only (light cape folds can also read as hair)."""
    hair = [(x, y) for (x, y), (c, _) in cls.items() if c == "hair"]
    crown = min(y for _, y in hair)
    tops = {}
    for x, y in hair:
        if y <= crown + 12 and y < tops.get(x, 999):
            tops[x] = y
    return tops


def feet_span(img, bottom=None):
    """x-range of the feet: wide opaque runs in the bottom rows (the staff is a thin run)."""
    p = img.load()
    bottom = img.height - 1 if bottom is None else bottom
    xs = set()
    for y in range(bottom - 3, bottom + 1):
        run = []
        for x in range(img.width + 1):
            if x < img.width and p[x, y][3]:
                run.append(x)
            elif run:
                if len(run) >= 4:
                    xs.update(run)
                run = []
    return min(xs), max(xs)


def draw(out, pixels):
    """Paint new pixels, then a dark outline round them where they meet empty space."""
    o = out.load()
    for (x, y), col in pixels.items():
        if 0 <= x < out.width and 0 <= y < out.height:
            o[x, y] = col + (255,)
    for (x, y) in pixels:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx, ny = x + dx, y + dy
            if 0 <= nx < out.width and 0 <= ny < out.height and o[nx, ny][3] == 0 and (nx, ny) not in pixels:
                o[nx, ny] = OUTLINE + (255,)


def fire_extra(out, cls, fi):
    tops = hair_tops(cls)
    flame = [hx("#ffe680"), hx("#ffcc00"), hx("#ff8a1a"), hx("#d83a1a")]
    px = {}
    xs = sorted(tops)
    mid = (xs[0] + xs[-1]) / 2
    for x in xs:
        h = 1 + (x * 7 + fi * 3) % 4 + max(0, 4 - int(abs(x - mid) / 2))
        for k in range(h):
            px[(x, tops[x] - 1 - k)] = flame[min(3, k * 4 // h)]
    for i in range(3):
        ex = xs[0] + (i * 5 + fi * 3) % (len(xs))
        px[(ex, min(tops.values()) - 9 - (fi + i * 2) % 4)] = flame[1]
    o = out.load()
    for (x, y), col in px.items():  # flames glow, so no outline
        if 0 <= y < out.height:
            o[x, y] = col + (255,)


def ice_extra(out, cls, fi):
    # Icy skin
    o = out.load()
    for (x, y), (c, v) in cls.items():
        if c == "skin":
            o[x, y] = ramp([hx("#6fa8e8"), hx("#bfe0ff"), hx("#f4f4f8")], (v - 0.5) / 0.5) + (o[x, y][3],)
    # Crystal spikes out of the hair
    tops = hair_tops(cls)
    xs = sorted(tops)
    px = {}
    for i, x in enumerate(xs[1:-1:3]):
        h = 4 + (i * 3) % 3
        for k in range(h):
            y = tops[x] - 1 - k
            px[(x, y)] = hx("#f4f4f8") if k == h - 1 else hx("#bfe0ff")
            if k < h // 2:
                px[(x + 1, y)] = hx("#6fa8e8")
    draw(out, px)


def earth_extra(out, cls, fi):
    o = out.load()
    fx0, fx1 = feet_span(out)
    yb = out.height - 1
    px = {}
    brown, dark = hx("#6a4020"), hx("#3a2010")
    leaf, leaf_dark, leaf_light = hx("#5a8a3a"), hx("#2a4a1a"), hx("#7cb050")
    # Roots spreading along the ground from both feet, two pixels thick.
    for i in range(10):
        dip = 1 if i % 5 in (2, 3) else 0
        for side, x in ((-1, fx0 - 1 - i), (1, fx1 + 1 + i)):
            px[(x, yb - dip)] = dark
            if i < 7:
                px[(x, yb - 1 - dip)] = brown
    px[(fx0 - 6, yb - 3)] = leaf_light
    px[(fx0 - 7, yb - 3)] = leaf
    px[(fx1 + 8, yb - 3)] = leaf
    px[(fx1 + 9, yb - 3)] = leaf_light
    # Vines climbing the outside of the legs.
    for y in range(yb - 14, yb - 3):
        row = [x for x in range(fx0 - 2, fx1 + 3) if o[x, y][3]]
        if not row:
            continue
        for x, out_dx in ((row[0], -1), (row[-1], 1)):
            px[(x, y)] = leaf if (y + fi) % 3 else leaf_dark
            if (y + fi) % 4 == 0:
                px[(x + out_dx, y)] = leaf_light
    # Sprouts in the hair.
    tops = hair_tops(cls)
    xs = sorted(tops)
    for x in (xs[len(xs) // 5], xs[len(xs) // 2], xs[len(xs) * 4 // 5]):
        t = tops[x]
        for k in range(1, 4):
            px[(x, t - k)] = leaf_dark if k == 1 else leaf
        px[(x - 1, t - 4)] = leaf_light
        px[(x - 2, t - 4)] = leaf
        px[(x + 1, t - 4)] = leaf
        px[(x + 2, t - 5)] = leaf_light
    draw(out, px)


AIR_LIFT = 7  # air floats: the mage is drawn this many pixels higher, cloud beneath


def air_extra(out, cls, fi):
    yb = out.height - 1
    feet = yb - AIR_LIFT
    fx0, fx1 = feet_span(out, feet)
    cx = (fx0 + fx1) / 2
    rx = (fx1 - fx0) / 2 + 5
    wob = fi % 2
    # A flat base plus a row of round puffs gives the bumpy cloud top.
    n = max(3, round(2 * rx / 6))
    puffs = [(cx, yb - 3, rx, 3)] + [
        (cx - rx + 4 + i * (2 * rx - 8) / (n - 1) + wob, yb - (7 if i % 2 else 5), 4.2, 4.2)
        for i in range(n)
    ]
    px = {}
    for x in range(int(cx - rx - 2), int(cx + rx + 3)):
        for y in range(feet - 8, yb):
            for (pcx, pcy, prx, pry) in puffs:
                if ((x - pcx) / prx) ** 2 + ((y - pcy) / pry) ** 2 <= 1:
                    px[(x, y)] = hx("#f4f4f8") if y < yb - 5 else hx("#c8ccd8") if y < yb - 2 else hx("#a0a4b0")
    draw(out, px)


EXTRAS = {"fire": fire_extra, "ice": ice_extra, "earth": earth_extra, "air": air_extra}


def elemental(img, element, fi):
    img = img.convert("RGBA")
    if element == "air":
        lifted = Image.new("RGBA", img.size)
        lifted.paste(img, (0, -AIR_LIFT))
        img = lifted
    out = recolor(img, THEMES[element])
    EXTRAS[element](out, classify_image(img), fi)
    return out


def save_preview(theme, path):
    frames = [Image.open(MAGES / f"{f}.png").convert("RGBA") for f in ("Idle", "Attack5")]
    rows = [frames, [recolor(f, None, debug=True) for f in frames], [recolor(f, theme) for f in frames]]
    s = 5
    sheet = Image.new("RGBA", (len(frames) * (81 * s + 8), 3 * (80 * s + 8)), (110, 140, 90, 255))
    for ri, row in enumerate(rows):
        for ci, f in enumerate(row):
            sheet.alpha_composite(f.resize((f.width * s, f.height * s), Image.NEAREST),
                                  (ci * (81 * s + 8), ri * (80 * s + 8)))
    sheet.save(path)
    print(path)


if __name__ == "__main__":
    args = sys.argv[1:]
    preview = None
    if "--preview" in args:
        i = args.index("--preview")
        preview = Path(args[i + 1])
        del args[i:i + 2]
    for element in args or THEMES:
        out_dir = DEMO / element
        out_dir.mkdir(parents=True, exist_ok=True)
        elem_dir = DEMO / f"{element}-elemental"
        elem_dir.mkdir(parents=True, exist_ok=True)
        for fi, f in enumerate(FRAMES):
            img = Image.open(MAGES / f"{f}.png")
            recolor(img, THEMES[element]).save(out_dir / f"{f}.png")
            elemental(img, element, fi).save(elem_dir / f"{f}.png")
        print(f"wrote {len(FRAMES)} frames to {out_dir.relative_to(REPO)} and {elem_dir.relative_to(REPO)}")
    if preview:
        save_preview(THEMES[(args or ["fire"])[0]], preview)
