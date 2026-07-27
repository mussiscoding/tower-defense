# Tracing (Phase 0 of every sprite creation)

**We never design a sprite from scratch.** Every sprite starts by tracing a known-good tiny-rpg reference — copying its pixels 1-to-1 into SVG — and then editing from there. This preserves the "reads correctly as pixel art" property, which is nearly impossible to achieve by designing pixel-by-pixel from priors.

This document is standalone: you can invoke *just* the tracing step (e.g. "make me an SVG replica of the Necromancer") without proceeding to the full sprite workflow. But every full sprite creation MUST run this step first.

---

## Step 0 — Preprocess EXTERNAL references first (skip for tiny-rpg)

If the reference is one of the tiny-rpg PNGs (`src/assets/enemies/tiny-rpg/*.png`), skip this step — those are already at native pixel resolution and trace cleanly.

If the reference is **anything else** (a screenshot, an upscaled pixel-art image the user provided, a stock-art PNG), run the **K-Centroid preprocess** first. Naive nearest-neighbour downsampling is bad here — it picks arbitrary source pixels per block, which drops mid-tones, splits multi-green stems onto their darkest single green, breaks silhouettes, and speckles outline pixels across fills. K-Centroid runs k-means per source block and emits the largest cluster's centroid, which preserves the dominant colour intent per region.

```bash
.claude/skills/td-sprite/scripts/preprocess.py \
    src/assets/reference-external/<name>-source.png \
    src/assets/reference-external/<name>-ref.png \
    --target 48 --k 2 --bg-remove "#b0b0b0" --bg-tolerance 30 --palette-quantize 12
```

Options worth tuning:
- `--target N` — longest side of output in pixels. **48 is a good default** for detailed sprites; 24 sits at tiny-rpg humanoid scale but loses fine details; 32 is a middle ground.
- `--k 2` (default) — foreground vs background per block. Use `--k 3` if blocks typically contain three distinct materials (e.g. a highlighted metal on a shadowed body over a background).
- `--bg-remove` — `"auto"` uses the top-left pixel as background; a hex like `"#6c9340"` is explicit; `"none"` keeps everything.
- `--bg-tolerance` — how permissive the background-match is. Bigger = more aggressive removal. Grey backgrounds need ~30, saturated colours need ~15.
- `--palette-quantize N` — snap to N colours after K-Centroid. 8-12 is usually right for sprites.

After preprocessing, view the output at ~8× scale to confirm it looks right before tracing. If the leaf shapes are wrong or the colour palette dropped a colour you wanted, retune the K-Centroid parameters — don't proceed with a bad reference.

The output of this step is the file you pass to `trace.sh` in the next step. Never trace an unprocessed screenshot — it wastes time and produces garbage.

**Why K-Centroid, not the alternatives:** researched 2026-07-27. Astropulse's K-Centroid (per-block k-means, largest cluster wins) is the de-facto community standard for pixel-art downscale. Fixes wrong-colour-dominance (majority vote merges near-identical tones into one winning cluster), structural distortion (block clustering discards noise), and detail-bleeding (sub-dominant clusters like sparse outline pixels are discarded per-block). Alternatives (Kopf 2013 Content-Adaptive, DPID, HQx) are either too heavy or wrong-tool-for-the-job. Full research writeup: git log around 2026-07-27.

---

## Step 1 — Pick a reference

Find the closest existing tiny-rpg sprite. `src/assets/enemies/tiny-rpg/` contains:

| Reference file | Best fit for |
|---|---|
| `Orc_Walk.png` | goblin, orc, kobold, imp, small green humanoid |
| `Elite Orc_Walk.png` | bigger/tougher green humanoid |
| `Armored Orc_Walk.png` | armoured green humanoid |
| `Soldier_Walk.png` | generic soldier, guard, human warrior |
| `Swordsman_Walk.png` | sword-wielder, red-tunic warrior |
| `Knight_Walk.png` | knight, paladin, armoured human with sword |
| `Knight Templar_Walk01.png` / `_Walk02.png` | heavier plate knight variants |
| `Armored Axeman_Walk.png` | axe-wielding armoured human |
| `Lancer_Walk01.png` / `_Walk02.png` | mounted or heavy spear warrior |
| `Wizard_Walk.png` | wizard, mage, robed caster with hat |
| `Priest_Walk.png` | priest, cleric, robed healer |
| `Necromancer_Walk.png` | necromancer, dark caster, hooded |
| `Skeleton_Walk.png` | skeleton, undead |
| `Skeleton Archer_Walk.png` | skeleton archer |
| `Armored Skeleton_Walk.png` | armoured skeleton |
| `Archer_Walk.png` | archer, ranger, bow-wielder |
| `Slime_Walk.png` | slime, blob, jelly enemy |
| `Bat_Flying.png` | bat, flying creature |
| `Werewolf_Walk.png` / `Werebear_Walk.png` | beast, wolf, bear |
| `Orc rider_Walk.png` | mounted rider |

All these are 100-pixel-wide frames in a strip (multiple frames per file).

### What if nothing fits?

If the requested creature has no obvious match — e.g. "a flying skull" (bat is closest for the flying part, skeleton for the skull) — **ask the user via `AskUserQuestion`**. Give 2–3 candidate references with a short reason for each. Don't guess for niche subjects.

### What if the user provides their own reference image?

If they give you an external PNG (screenshot, high-res pixel art, stock art), route it through Step 0 (K-Centroid preprocess) first. Do NOT trace external images directly — nearest-neighbour downsample inside `trace.sh` is only tuned for tiny-rpg-native references.

---

## Step 2 — Announce the trace choice BEFORE running it

Always tell the user which reference you picked, even when the choice was obvious. Format:

> **"I'm going to trace over `<Reference>.png`, frame `<N>`. View at http://localhost:5173/sprite-comparison.html once the trace is done — the reference will appear at the top of the viewer marked 🎯 TRACING FROM."**

This gives the user a chance to say "no, use X instead" *before* you commit tool time to the trace.

---

## Step 3 — Run the trace

```bash
.claude/skills/td-sprite/scripts/trace.sh \
    src/assets/enemies/tiny-rpg/<Reference>.png \
    <output.svg path> \
    --frame <N> --frame-width 100
```

This does four things in sequence:

1. Runs `from-reference.py` to generate a pixel-perfect SVG replica of the chosen reference frame — one `<rect>` per source pixel, grouped by colour.
2. Extracts the tightly-cropped reference PNG to `public/tdsprite-ref-<name>-f<N>.png` for viewer display.
3. Adds a reference entry to `public/tdsprite-manifest.json`.
4. Bakes the trace SVG at 256 + 32 sizes via `compare.sh`, adding a sprite entry to the manifest.

After it runs, the viewer at http://localhost:5173/sprite-comparison.html shows:
- **🎯 TRACING FROM** row (highlighted yellow-brown border) — the reference we're editing from
- **Trace-result row** — the pixel-perfect replica as a baked PNG (should look identical to the reference)

---

## Step 4 — Confirm before editing

Look at the viewer. Confirm the trace matches the reference visually.

For **obvious** trace choices (user asked for "a goblin" and we traced the Orc), you can proceed to editing immediately unless the user objects.

For **unusual/ambiguous** choices (user asked for "a floating skull", we traced the Bat), *wait* for the user to confirm the reference choice before editing.

---

## Step 4.5 — Add outline (for K-Centroid-preprocessed traces only)

K-Centroid downsampling strips thin outline pixels because they never win the majority-vote per-block. Restore them post-trace:

```bash
.claude/skills/td-sprite/scripts/add_outline.py <output.svg>
```

Default outline colour is `#1a1010` (matches td palette). Adds a 1-pixel dark ring around the sprite silhouette by finding every empty grid cell adjacent to an occupied one and filling it with the outline colour. Sprite pixels aren't modified — outline sits behind them and only shows on the border.

Skip this step for:
- Native tiny-rpg traces (they already have their own outlines)
- Sprites where you deliberately don't want an outline (glowing effects, particles)

Re-run `add_outline.py` after any subsequent edit that changes the silhouette — the outline auto-detects the new shape.

## Multi-frame animation: file naming convention

For animated sprites (idle → recoil → attack → back-to-idle cycles etc.), name each frame's SVG with a `-f<N>` suffix:

```
sunflower-f1.svg   ← frame 1 (idle)
sunflower-f2.svg   ← frame 2 (recoil back)
sunflower-f3.svg   ← frame 3 (fully recoiled)
sunflower-f4.svg   ← frame 4 (shoot forward)
...
```

`compare.sh` auto-detects the `-f<N>` suffix, stores each frame as a separate manifest entry grouped by "family" (the part before `-f<N>`), and the viewer renders:

- one **row per frame**, with all iteration versions of that frame horizontally scrollable
- one **animation row** below cycling the current version of every frame at 200ms (fake gif preview)

Auto-prune keeps the whole current family (all its frames). Switching to a new sprite (say `goblin-f1.svg`) prunes the sunflower family.

**Editing a single frame:** copy the previous frame's SVG to the new frame filename, apply pixel edits (typically shift or morph parts of the silhouette), regenerate outline, bake. `cp sunflower-f1.svg sunflower-f2.svg` then edit `f2.svg`.

**Single-frame sprites** (no animation) can skip the `-f<N>` suffix entirely — the whole stem becomes the family with a single frame.

---

## Step 5 — Edit the trace

The trace SVG is now your starting point. **Never regenerate from scratch — always edit the trace.**

Common edits:

- **Palette swap** — mass hex replace to shift colour family (green → red for a "fire" variant). The trace is grouped by colour, so this is a `sed` or search-replace per colour.
- **Add/remove pixels** — layer new rects on top for gear/armour, or delete rects for missing parts. Edit around the existing pixels; don't redraw them.
- **Recolour specific pixels** — for details like eye colour or accent changes, find the specific rects and change their group's `fill=` attribute.
- **Re-run add_outline.py** whenever the silhouette changes — the outline gets stale if you don't regenerate.

After each edit, re-run `compare.sh <output.svg>` to re-bake. **Each bake creates a new version (v1, v2, v3...)** — all iterations appear side-by-side in the viewer with the newest leftmost (highlighted with a gold border and "current" label). No-op re-bakes with identical output don't create new versions.

---

## Anti-patterns

- **Never skip tracing** even when you think you know how to draw the subject. Your priors are consistently worse than the reference — measured, not assumed. See the `humanoid-base` templates in git history for cases where designing-from-scratch produced sprites 2× too tall with the wrong facing direction.
- **Never assume the trace is bad** because it looks like the reference. If the reference reads correctly, the trace will too. Trust it.
- **Never combine "picking a reference" with "editing"** in the same tool call. Pick + announce + trace + confirm, THEN edit. Interleaving steps hides the reference choice from the user.
