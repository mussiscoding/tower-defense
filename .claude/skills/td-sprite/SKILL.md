---
name: td-sprite
description: Author pixel-art sprites for the tower defense game as SVG code by tracing an existing tiny-rpg sprite and editing from there. Never designs from scratch. Use when creating a new enemy, effect, structure, or projectile — or when iterating a variant of an existing sprite (armoured goblin from goblin, red slime from green slime). Consistent with the tiny-rpg pack aesthetic.
user_invocable: true
---

# td-sprite

Author pixel-art sprites for this tower defense game **as SVG code** and bake them to PNG via `rsvg-convert`. Everything runs locally. No external API costs, no image-model dependency — just Claude writing structured SVG, then a Python bake step.

## Scope for now

- **Static sprites only.** Idle poses, single-frame renders. Animation (multi-frame sprite sheets) is the next iteration — the templates and pipeline are wired for it but this pass ships static.
- **Match tiny-rpg pack.** New sprites must sit next to `src/assets/enemies/tiny-rpg/` without looking foreign. That's the aesthetic target.

## When to use vs. skip

**Use it for:**
- New enemy sprite (goblin, cultist, boss variant)
- Variant of an existing enemy (armoured X, elite X, poisoned X)
- Structure (flower turret, totem, banner)
- Projectile (arrow, thorn, orb)

**Skip it for:**
- Effects that are better as animated components (particles, expanding rings) — those live in `src/components/skillVisuals/`
- UI/HUD elements
- One-off decoration

## Core principle — silhouette-first, by body part, asymmetric

Three rules that transformed our results from unusable to shippable-first-pass. Break them at your peril.

### 0. Everything about the sprite is asymmetric — and the direction is FIXED

Tiny-rpg humanoids are **3/4-front but never mirror-symmetric**, and by convention they all face the **same direction: viewer's RIGHT** (walking right). This is measured from the actual pixel positions of the reference sprites — do not reason about it, measure it.

**The measured convention** (Orc frame 1, extracted eye pixel positions at (6,5) and (9,5) in a 12-pixel-wide head):

- **Eyes:** Both on the **RIGHT half of the face**. One near centre (~50% of head width), one near the right edge (~75% of head width). NOT on the left, NOT symmetric-either-side.
- **Face shadow:** On the **LEFT half of the face** — the receding side that's turned away.
- **Face highlight:** On the **RIGHT cheek** — the side facing the viewer.
- **Head silhouette bulge / ear / back-of-head feature:** On the **LEFT** of the head — this is the back-of-head extending outward as it wraps around from the far side.
- **Weapon:** Extends past the body silhouette on the **RIGHT**, matching the walk direction.
- **Legs:** ONE foot forward, ONE back (in a walk cycle these alternate; static pose picks one).

**If your character has eyes on the LEFT half of the face, you've drawn them facing the wrong way.** This was the exact mistake made in v3 of the templates — eyes were mirror-flipped from the reference and every sprite read as facing viewer's left while the weapon said viewer's right.

**Common failure mode:** reasoning from anatomy ("if character faces right, we see their right side more, so right eye moves to center..."). This is the wrong approach — the pixel positions in the reference are the ground truth. When in doubt, extract pixel positions from the closest tiny-rpg sibling and match them literally:

```bash
.claude/skills/td-sprite/scripts/.venv/bin/python3 -c "
from PIL import Image
img = Image.open('src/assets/enemies/tiny-rpg/Orc_Walk.png')
tight = img.crop((0, 0, 100, img.height))
tight = tight.crop(tight.getbbox())
pixels = tight.load()
for y in range(tight.height):
    for x in range(tight.width):
        r, g, b = pixels[x, y][:3]
        if r > 100 and g < 80 and b < 80:  # red eye pixels
            print(f'eye at ({x},{y}) — head width={tight.width}, so {x/tight.width*100:.0f}% across')
"
```

### 1. Silhouette-first

Draw the **dark outline of the whole shape as one contiguous ring**, THEN fill inward.

- ✅ Sprite reads as one creature, sits in the tiny-rpg family
- ❌ Placing primitives (rectangles for each body part, coloured first) → looks like a collection of parts orbiting a centre

The outline is the character. Everything else is dressing.

### 2. Organise SVG groups by BODY PART, not by layer type

```xml
<!-- ✅ Good: iteration-friendly -->
<g id="head">      <!-- outline + skin + eye + ear pixels together -->
<g id="torso">     <!-- outline + fill + shading -->
<g id="arm-forward">   <!-- outline + fill + weapon attached -->
<g id="loincloth">
<g id="legs">

<!-- ❌ Bad: hard to iterate -->
<g id="outline">   <!-- 30 rects for the whole silhouette -->
<g id="skin-fill">
<g id="clothes">
<g id="weapons">
```

**Why:** the real workflow is *"take the goblin, make it armoured"*. With body-part grouping, that's `swap the torso group`. With layer-type grouping, you're hunting armour pixels through the whole outline layer.

## Other conventions

- **viewBox `0 0 64 64`** always. Renders scale to whatever size you need (256 for inspect, 32 for game-native, 64 as canonical source).
- **`shape-rendering="crispEdges"`** on the root `<svg>` — kills anti-aliasing.
- **2×2 SVG units per drawn "pixel"** — use even coordinates only. Gives natural chunkiness matching tiny-rpg scale.
- **Palette lock** — every colour comes from `palette.md`. Never invent a colour; add to the palette file first if you need a new one.
- **No gradients, no filters.** Flat fills only.
- **Ground shadow** on any creature/structure that sits on the ground: `<ellipse cx="32" cy="60" rx="10-14" ry="2" fill="rgba(0,0,0,0.25-0.28)"/>`.

## Workflow

**Phase 0 (always) — Trace a reference.** See [TRACING.md](TRACING.md). Every sprite starts here — you pick a tiny-rpg sibling, run `trace.sh` to generate a pixel-perfect SVG replica, and announce to the user *"I'm going to trace over X, view at http://localhost:5173/sprite-comparison.html"* before any editing. If the reference choice is ambiguous, ask the user via `AskUserQuestion` before running the trace. This is mandatory — designing from scratch produced sprites 2× too tall with the wrong facing direction (git history has receipts).

### Fresh sprite (rare — most of the time you're editing a trace or forking a template)

1. **Trace a reference** — see [TRACING.md](TRACING.md). This is Phase 0, always.
2. **Measure the closest tiny-rpg sibling first.** Crop frame 1 of the nearest existing enemy sprite tight to its visible pixels; record `width × height` and roughly what % of the sprite the head takes. Do this in Python via the skill's venv:
   ```bash
   .claude/skills/td-sprite/scripts/.venv/bin/python3 -c "
   from PIL import Image
   img = Image.open('src/assets/enemies/tiny-rpg/Orc_Walk.png')
   frame = img.crop((0, 0, 100, img.height)); print(frame.getbbox(), '→', frame.crop(frame.getbbox()).size)
   "
   ```
   This is the anchor that keeps your new sprite proportional to the roster. **Skipping this step is how you end up with a sprite twice as tall as anything else in the game.**
2. **Spec (text, in chat before writing SVG).** Write 3–5 subject anchors AND the measured target dimensions from step 1: what makes this creature distinguishable from siblings? (e.g. goblin: green skin, pointed ear, small stature, crude weapon, red eye — not orc which is bigger and armoured. Target ~20w × 22h with head as ~50% of height, matching Orc reference.)
3. **Pick the closest template** from `templates/` or an existing sprite. Read its structure.
4. **Author the SVG** following silhouette-first + by-body-part.
5. **Compare** (the only bake+view step you need): `scripts/compare.sh path/to/sprite.svg`. This bakes 256+32 sizes, drops both into `public/`, and updates `public/tdsprite-manifest.json`. Then tell the user: **"View at http://localhost:5173/sprite-comparison.html"** — the viewer auto-picks it up on reload.
6. **Iterate** — modify SVG (usually one body-part group at a time), re-run `compare.sh` (same command). The viewer shows the newest bake first with a fresh timestamp. Cap yourself at 3 iterations per session; if you're still not happy, step back and rewrite from a different template.
7. **Ship** — the 32px PNG lives next to the SVG (e.g. `mysprite.svg` + `mysprite_32.png`). Copy or symlink into `src/assets/` when integrating.

Compare.sh is idempotent: re-running it for the same stem replaces the manifest entry rather than duplicating it. Iterating on a sprite = re-running compare.sh + reloading the viewer. That's the whole loop.

### Variant (the common case — a variant of an existing traced sprite)

1. **Copy the parent SVG** to a new filename. e.g. `cp templates/sunflower-f1.svg src/assets/enemies/generated/red_sunflower-f1.svg` for a red variant of the sunflower.
2. **Edit the copy** — usually a palette swap (mass hex replace to shift colour family) or a small pixel-level tweak. The SVG is already grouped by colour, so search-replace on `fill="#..."` swaps a whole family at once.
3. **Re-run `add_outline.py`** if the silhouette changed.
4. **Compare, iterate, ship** — `scripts/compare.sh path/to/variant.svg` → share http://localhost:5173/sprite-comparison.html → edit → re-run compare.sh → reload.

## Palette

See [palette.md](palette.md) for the locked palette. Add new named colours there when you need them (with a comment explaining what family they belong to — greens, purples, metals, etc). Never introduce a hex code straight into an SVG without adding it to the palette file first, or the roster will drift.

## Templates catalogue

Trace-derived sprite SVGs live in `templates/`. Fork whichever is closest to what you want. Current entries:

| Template | What it is | How it was made |
|---|---|---|
| `orc-trace.svg` | Pixel-perfect trace of tiny-rpg Orc frame 1 | `trace.sh` on `Orc_Walk.png` |
| `sunflower-f{1..4}.svg` | 4-frame animated sunflower turret (idle → recoil → return → shoot) | Traced from an external pixel-art sunflower via `preprocess.py` + `trace.sh` + edits |

Add new templates when a fresh archetype is proven (a slime after your first blob, a projectile after your first thorn).

## Scripts

```bash
# Only for EXTERNAL references (screenshots, upscaled pixel art the user provided).
# NOT needed for tiny-rpg PNGs — those are already at native resolution.
# See TRACING.md Step 0 for parameter tuning.
.claude/skills/td-sprite/scripts/preprocess.py \
    <source.png> <cleaned-ref.png> \
    --target 48 --k 2 --bg-remove "#b0b0b0" --palette-quantize 12

# Phase 0 of every sprite creation: trace a reference sprite into SVG.
# See TRACING.md for the full procedure.
.claude/skills/td-sprite/scripts/trace.sh \
    src/assets/enemies/tiny-rpg/<Reference>.png \
    <output.svg path> \
    --frame <N> --frame-width 100

# After trace + edits, restore the 1-pixel dark outline stripped by K-Centroid.
# Only needed for K-Centroid-preprocessed traces; skip for native tiny-rpg traces.
.claude/skills/td-sprite/scripts/add_outline.py path/to/sprite.svg

# Every iteration during editing: bake 256+32 as a NEW versioned iteration.
# All versions per sprite show side-by-side in the viewer (newest leftmost).
# No-op re-bakes with identical output are skipped automatically.
# ALWAYS follow with: "View at http://localhost:5173/sprite-comparison.html"
.claude/skills/td-sprite/scripts/compare.sh path/to/sprite.svg

# Skill icons (the skills-row tiles) are a separate, simpler pipeline: 11x11 pixel
# maps in this script -> src/assets/skill-icons/<skill id>.svg, outline added
# automatically. No tracing. Add a map, re-run, check the preview.
.claude/skills/td-sprite/scripts/.venv/bin/python3 .claude/skills/td-sprite/scripts/skill_icons.py \
    [skill_id ...] --preview /tmp/icons.png

# Mage recolours: material-aware palette swap of src/assets/mages/*.png per element,
# plus an experimental "elemental" tier. Writes sprite-demo/mages/ for review at
# http://localhost:5173/sprite-demo/mages.html; copy approved frames to src/assets/mages/<element>/.
.claude/skills/td-sprite/scripts/.venv/bin/python3 .claude/skills/td-sprite/scripts/mage_recolor.py [element ...]

# Only needed standalone if you want a specific size without touching the viewer.
.claude/skills/td-sprite/scripts/bake.sh path/to/sprite.svg 256   # or 32, 64, 128
```

Output PNGs land next to the source SVG (`sprite_256.png`, `sprite_32.png`). The SVG is the source of truth — PNGs regenerate. The viewer manifest lives at `public/tdsprite-manifest.json`; compare.sh maintains it.

## Iteration discipline

- **One body-part group per iteration.** If you're touching three groups at once you've lost the plot — save, bake, judge, then move on.
- **Compare at both sizes each iteration.** A sprite that reads well at 256px inspect can collapse at 32px game-native (details drop below one pixel). If the 32px render doesn't hold up, simplify the source until it does.
- **Silhouette gate.** If in doubt, render a silhouette test: temporarily change all fills to `#000` on white background. If the silhouette reads as the creature (goblin vs orc vs kobold), you're good. If it doesn't, no amount of colour will save it — go back to the outline.
- **Cap at 3 iterations.** After 3 tries, if it isn't working, either the concept is wrong or the template is wrong. Rewrite from a different template rather than pushing a fourth iteration.

## Anti-patterns (documented failures — don't repeat them)

- **Primitives-first authoring** (placing colour rectangles and hoping a silhouette emerges) → orbiting-parts look. See our sprite-forge v1 flower for what this produces.
- **Layer-type grouping** (`outline` group with everything's outline, `fill` group with everything's fill) → cannot iterate on any single body part without hunting. See our v1 goblin — the arm/dagger connection artifact was invisible until render because outline pixels lived in a different group than fill pixels.
- **1px eye dots on a 64px viewBox** → invisible at 32px native. Use 2×2 minimum.
- **Non-integer coordinates** → sub-pixel antialiasing kills the pixel-art look even with `shape-rendering="crispEdges"`. Stick to even integers.
- **Inventing colours in-place** — every hex code in an SVG must exist in `palette.md` first.

## Next iteration (planned)

Multi-frame sprite sheets — walk/idle/attack/death animation. The sprite-forge Python bake already supports it (SMIL animation → frame extraction). What we still need:

- Templates that expose animatable groups (e.g. `<g id="legs">` split into `<g id="leg-front">` + `<g id="leg-back">` so a walk cycle can rotate each independently)
- Conventions for animation-friendly body-part organisation
- A silhouette-check for the peak pose (not just rest)
- Bake command that produces horizontal sprite-sheet PNGs

Don't add animation infrastructure until you're actually building the first animated sprite — the abstractions will be wrong until you have concrete needs.
