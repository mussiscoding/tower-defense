# TD Palette (locked)

Every colour used in a `td-sprite` SVG **must exist in this file**. If you need a new one, add it here with a comment first, then reference it in the SVG.

Why this matters: colour drift across the roster is what makes a game feel visually incoherent. A goblin's `#5a8a3a` and a green slime's `#5a8a3a` are siblings; a goblin's `#5a8a3a` and a green slime's `#67a344` are not.

---

## Outlines

| Name | Hex | Notes |
|---|---|---|
| Outline | `#1a1010` | Near-black, warm-tinted. Used on every silhouette edge in every sprite. |

## Skin — Greens (goblins, orcs, slimes, plant creatures)

| Name | Hex | Notes |
|---|---|---|
| Green dark | `#2a4a1a` | Back-of-body shadow. |
| Green main | `#5a8a3a` | Primary fill. |
| Green light | `#7cb050` | Highlight on face/leading edge only. Use sparingly. |

## Skin — Human

| Name | Hex | Notes |
|---|---|---|
| Skin dark | `#a06840` | Back-of-face shadow, jaw underside. |
| Skin main | `#f0c898` | Primary human face fill. |
| Skin light | `#f8dcb0` | Highlight (cheek, forehead). Use sparingly. |

## Skin — Bones/Undead

*(Empty for now — add when we do a skeleton variant.)*

## Cloth — Browns (loincloths, leather, straps)

| Name | Hex | Notes |
|---|---|---|
| Brown dark | `#3a2010` | Cloth shadow, boot toes. |
| Brown main | `#6a4020` | Primary loincloth/leather. |
| Brown light | `#8a6030` | Highlight. |

## Metals

| Name | Hex | Notes |
|---|---|---|
| Metal | `#a0a4b0` | Iron/steel — dagger blades, buckles. |
| Metal shadow | `#4a4e58` | Under-blade, back of armour. |

## Wood

| Name | Hex | Notes |
|---|---|---|
| Wood handle | `#6a4a2a` | Weapon handles, staffs. |

## Purples (flower turret, magic, poison)

| Name | Hex | Notes |
|---|---|---|
| Purple dark | `#4d1868` | Petal shadow, back-of-purple parts. |
| Purple main | `#7c2ea3` | Primary petal fill. |
| Purple light | `#a355c9` | Front petal / highlight. |

## Yellows (flower centres, gold accents)

| Name | Hex | Notes |
|---|---|---|
| Yellow shadow | `#c98f1a` | Yellow ring/shadow. |
| Yellow bright | `#ffcc00` | Primary yellow. |
| Yellow highlight | `#ffe680` | Sharp highlight, use in single pixels. |

## Whites & greys (snow, wind, bone, stone)

| Name | Hex | Notes |
|---|---|---|
| White | `#f4f4f8` | Snow, wind, bone. Slightly cool so it isn't stark. |
| Grey light | `#c8ccd8` | Shade on white; light stone. |

## Ice blues

| Name | Hex | Notes |
|---|---|---|
| Ice light | `#bfe0ff` | Frost, shard edges, snowflakes. |
| Ice main | `#6fa8e8` | Ice body, cores. |

## Fire

| Name | Hex | Notes |
|---|---|---|
| Fire red | `#d83a1a` | Flame base and outer edge. Pair with yellows for the core. |
| Fire orange | `#ff8a1a` | Flame body. |

## Accents (eyes, gems, blood, magic)

| Name | Hex | Notes |
|---|---|---|
| Eye red | `#c00020` | Menacing eye dot. |
| Eye yellow | `#c8a000` | Alternative: greedy/feral eye. |

## Shadow (ground)

Not a hex — always `rgba(0,0,0,0.25)` to `rgba(0,0,0,0.28)` on an `<ellipse>`. Consistency comes from the alpha, not a hex.

---

## Additions log

When you add a new colour, note the sprite that drove the addition. This is how we spot drift ("why are there three shades of red now?").

- Initial palette — extracted from the flower v2 + goblin v1 sessions (2026-07-26).
- Human skin tones — added for armoured_human_idle (2026-07-26). Palette hexes from pixel-chunky.md's skin/skin-dark suggestions.
- Whites/greys, ice blues, fire red/orange — added for the skill icons (2026-11-23).

## Stone — Golem (cool rock greys, contrast with the grass)

| Name | Hex | Notes |
|---|---|---|
| Rock deepest | `#2a2c34` | Darkest crevices. |
| Rock dark | `#3a3e48` | Back-of-body shadow. |
| Rock shadow | `#4a4e58` | Also the boulder/rubble shadow. |
| Rock low | `#5e6270` | |
| Rock mid | `#747886` | Primary body fill. |
| Rock high | `#8c909c` | |
| Rock light | `#a0a4b0` | Also the boulder/rubble mid. |
| Rock lightest | `#c8ccd8` | Leading-edge highlights, knuckles. Also boulder light. |
| Crystal glow | `#b8ff60` | Golem eyes and core: earth magic. |

