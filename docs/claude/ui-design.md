# UI Design

The look the game is heading for, and the few rules that hold it together. For how individual effects are drawn, see [visual-effects.md](visual-effects.md).

**Covers:** `src/App.css`, `src/components/GameHeader.tsx`, `HudControls.tsx`, `Treeline.tsx`, `fieldRenderer.ts`, `src/constants/elementColors.ts`

## Pixel art, mid-transition

We're aiming for a pixel-art game throughout. Not everything is there yet: the shop's panels, text and buttons, some effects and a few emoji-style icons are still "not yet pixel art". Don't take those as the style to match. When adding or reworking something, make it pixel art; when touching an old piece, it's fine to leave it as it is unless the task is to convert it.

## The art pixel

**One art pixel is 2×2 screen pixels**, everywhere. Pixel-art canvases are drawn at half the on-screen size and scaled up with `image-rendering: pixelated` (field backdrop, treeline, projectiles, effects all use `*_PX = 2`). Don't mix scales: a sprite drawn at 1 or 3 screen px per art pixel looks wrong next to the rest. Position in whole art pixels (`Math.round`) so nothing lands on a half pixel.

## Palette

Bright and saturated, not muddy: clear highlights, a dark outline where a shape needs to read against the field, and three-tone shading lit from the upper left. Reuse these rather than inventing near-duplicates:

| Use | Colours |
|---|---|
| Meadow grass | `#4a6e3a` `#446836` `#50753e`; blades `#6a9a40` `#9ac060` `#33502a` |
| Foliage (canopy, moss, spores) | `#2a4a1a` `#3e6a28` `#5a8a3a` `#7cb050` `#b8d878` |
| Stone (wall, rocks) | `#c8ccd8` `#a8a898` `#a0a4b0` `#848474` `#5e5e52` `#4a4e58` |
| Earth / wood / dirt path | `#8a6a40` `#7a5a34` `#8a6030` `#6a4020` `#3a2010` |
| Fire ramp | `#5a120c` `#d83a1a` `#ff8a1a` `#ffcc00` `#ffe680` |
| Ice / lightning | `#ffffff` `#dceaf8` `#bfe0ff` `#a6f2ff` `#3ccfff` `#6fa8e8` `#2a7fd0` |
| Highlights, flowers, sparkle | `#ffe680` `#ff9ac0` `#f4f4f8` |
| Outlines | `#1a1010` (warm), `#1a2a10` (on greens) |

Each element's bright colour (`ELEMENT_BRIGHT_COLORS`) is what to use for text and glows tied to that element. The older `ELEMENT_COLORS` predate this palette.

## Screen layout

A **fixed 1360×600 stage** (`.game-stage`), desktop-first:

- **Field** (0–1000px): the play area. The castle wall is on the left; enemies spawn at x = 1000.
- **Treeline** (1000–1360px): scenery only, the wood the enemies come out of. It overlaps the field by 40px and sits above it to hide where the field clips spawning enemies.
- **Shop drawer**: slides over the treeline from the right, so opening or closing it never covers play. A handle on its left edge toggles it; clicking a mage opens it on that mage. Slide it with `right`, not a transform (a transform breaks the `position: fixed` popups inside).

The drawer's own styling isn't prescribed. It sits over the trees, so dark greens suit it.

Scale-to-fit (scaling the whole stage to the window) and mobile aren't done yet. Keep new UI inside the stage, so scaling it later stays a one-box change.

## Floating HUD pills

There's no header bar; the HUD floats over the field in small pills: dark translucent fill `rgba(26, 20, 10, 0.72)`, 2px `#c8a060` border, small radius, pixel icon and a short value, no text labels.

- **Top left, beside the castle** (`GameHeader.tsx`): the numbers the player watches: gold, castle HP, and level with that wave's gold / HP (it shows what pushing a level is worth).
- **On the drawer's left edge** (`HudControls.tsx`): less-used controls: pause, stats, and the dev-only reset / boost. They ride with the drawer as it opens and closes.

New HUD items go in whichever group matches how often they're used.

## Big numbers

Always show numbers through `formatNumber` (`src/utils/formatNumber.ts`): short-scale suffixes K, M, B, T, Q, Qi (quintillion), s (sextillion), S (septillion), O, N, D, switching at 10 of each unit so up to four digits show before it (9999.9K, then 10M). Add a suffix to its table when late-game numbers outgrow D.

## Skill cooldown clocks

Bought skills with a cooldown show a clock on their icon in the drawer (`SkillsRow.tsx`): a dark wedge for the time left that clears clockwise from 12 o'clock, so the icon is fully lit when the skill is ready. It reads `tracking.globalSkillCooldowns` (global skills) or the element's `defender.skillCooldowns` (per-mage actives) every frame and writes a `--cooldown` CSS variable straight to the DOM; don't route it through React state.
