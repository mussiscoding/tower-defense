# Visual Effects

**Covers:** `src/types/GameStateSlices.ts` (VisualEffects), `src/components/GameArea.tsx` (rendering + cleanup), all effect components in `src/components/`

## Two-Tier System

Effects are split into two categories:

### 1. Ephemeral UI Effects (VisualEffects slice, NOT saved)
Short-lived animations cleaned up every 200ms.

| Type | Component | Duration | Purpose |
|------|-----------|----------|---------|
| `goldPopups` | GoldPopup.tsx | CSS animation | Flying gold numbers |
| `xpPopups` | XpPopup.tsx | CSS animation | Flying XP text |
| `damageNumbers` | DamageNumber.tsx | 1500ms | Floating damage values |
| `floatingTexts` | FloatingText.tsx | 3000ms | "Level up!" etc |
| `skillVisuals` | SkillVisual.tsx | varies | Earth arrows, ice shatter, fissure, earthquake, mortar, flame column, blizzard, firestorm |
| `coneEffects` | ConeEffect.tsx | varies | SVG radial gradient cone |
| `levelUpAnimations` | LevelUpAnimation.tsx | 3000ms | 12 sparkles around mage |
| `upgradeAnimations` | UpgradeFireworks.tsx | varies | Fireworks at mage |
| `mergeAnimations` | MergeAnimation.tsx | varies | Merge particles |
| `lightningBolts` | LightningBoltEffect.tsx | varies | Charge-up + bolt sprite |
| `achievementQueue` | AchievementPopup.tsx | — | Achievement unlock popups |

### 2. Entity-Based Effects (EntityState, game logic + visual)
Game objects with both logic (damage, slow) and visual rendering. Processed every tick.

| Type | Component | Logic File | Purpose |
|------|-----------|------------|---------|
| `vortexes` | VortexEffect.tsx | — | Pull enemies, rotating SVG |
| `tornados` | TornadoEffect.tsx | tornado.ts | Moving damage zone, sprite |
| `snowBanks` | SnowBankEffect.tsx | snowBank.ts | Slow wall, tiled sprites |
| `aoeZones` | (no component — visual comes from paired SkillVisual) | aoeZone.ts | Damage-per-tick + optional slow within a circle. Purely a mechanic; caller pushes its own SkillVisual for rendering. |
| `landMines` | LandMineEffect.tsx | landMine.ts | Idle + explosion sprite sheet |

Additionally, these render on enemies directly (not in VisualEffects):
| Component | Purpose |
|-----------|---------|
| IceBlockEffect.tsx | SVG overlay on frozen enemies |
| FatalBondsEffect.tsx | SVG lines connecting bonded enemies |

## Common Pattern

**Creation:** Push into state array with `startTime` + `duration`:
```typescript
{ id, centerX, centerY, radius, startTime: currentTime, duration: 300, style: "earth" }
```

**Rendering:** Component calculates progress:
```typescript
const elapsed = currentTime - effect.startTime;
const progress = Math.min(elapsed / effect.duration, 1);
// Use progress for opacity, scale, sprite frame, etc.
```

**Cleanup (GameArea.tsx, every 200ms):**
```typescript
// Filter out expired effects
skillVisuals = skillVisuals.filter(v => currentTime - v.startTime < v.duration);
damageNumbers = damageNumbers.filter(e => currentTime - e.startTime < 1500);
```

**Component callbacks:** Some use `onComplete()` callback (e.g., gold/xp popups via CSS `onAnimationEnd`).

## SkillVisual Styles

`SkillVisual.tsx` dispatches on `style`:
- **earth** (default) — 4 corner rocks animating outward from impact
- **ice** — 4-frame sprite animation (ice shatter)
- **fissure** — diagonal line with rotation
- **earthquake** — full-screen overlay at 40% opacity
- **mortar** — targeting ring (contracts) + impact flash
- **flame_column** — 5-frame priest attack sprite (pillar rises + falls, damage on frame 3)
- **blizzard** — 30 ice-shard sprites falling within radius, then landing frame
- **firestorm** — 25 fireball sprites falling within radius, then impact frame

### Pairing with AoeZone

For skills that need damage-over-time or slow inside a circle (blizzard, firestorm, mortars, flame column), the handler pushes **both** an AoeZone (mechanics) and a SkillVisual (rendering) with matching position/duration. Keep them in lockstep manually — future work could let a SkillVisual declare "spawn AoeZone at frame X" so timing lives in one place.

## Lightning Bolt Special Behavior

- 10-frame sprite: 4 charge frames, 4 bolt frames, 2 fade frames
- **Delayed damage:** Damage is NOT applied when bolt is created. Instead, it fires when charge-up reaches `LIGHTNING_CHARGE_FRACTION` of duration. This is processed in the game loop cleanup section (GameArea.tsx).
- `pendingDamage: { targetId, amount, elementType }` stored on the bolt data

## Demo pages

Effects below mention pages in `sprite-demo/` for tuning them on a loop (served by `npm run dev`). That folder is local and gitignored, so a fresh clone won't have them — build a page that imports the effect's renderer when you need one.

## Projectiles

All arrows are drawn by `ProjectileLayer.tsx` on one canvas over the field, via `projectileRenderer.ts` (2 screen px per art pixel, like the other pixel effects). Each element has its own sprite and trail — fireball, ice shard, tumbling rock, wind blade — and `Arrow.projectile` swaps in a special look (`"madness"` orb, `"fatal_bonds"` skull). When an arrow disappears from the list it gets a small burst in its colours. Tune on `sprite-demo/projectiles.html` (dev only; `?at=500` freezes a moment).

## Flame Burst

`ConeEffect.tsx` draws each cone effect with `flameBurstRenderer.ts` (2 screen px per art pixel, canvas centred on the cone origin): a fire jet whose front races out to `range`, streaky tongues from noise stretched along the burst, then cooling and guttering out with embers and smoke. The cone's `duration` is `FLAME_DURATION`. Tune on `sprite-demo/flameburst.html`.

## Rockfall & Rubble

- **Rockfall** (`skillVisuals/Mortar.tsx` → `rockfallRenderer.ts`): a field-sized canvas per boulder. It's lobbed from the earth mage in an arc with a growing shadow, while a dotted ring tightens on the target; it lands at `duration / 2`, exactly when the mortar's damage zone fires, with a flash, crater, cracks, a dust shockwave, billowing dust and bouncing debris. Tune on `sprite-demo/rockfall.html`.
- **Rubble** (`skillVisuals/EarthRocks.tsx` → `rubbleRenderer.ts`): rock chunks and grit burst from each earth splash and hop to the ground (`RUBBLE_DURATION`).

## Mage charge counters

`MageCharges.tsx` draws the Vine Whip charge (a vine climbing beside the earth mage, in Vine Whip's colours) and the Madness charge (one Madness orb that swells with stacks) next to their mages. Both reuse the projectile renderer's `drawOutlined` / `madnessOrbPixels`. `sprite-demo/charges.html` mounts the real `Defender` at 3×.

## Level-up & Fatal Bonds

- **Level-up** (`LevelUpAnimation.tsx` → `levelUpRenderer.ts`): a light column and orbiting four-point stars at the mage's feet (`x/y` = defender.x + 14, defender.y + 33), plus the "Level up!" `FloatingText`, which uses `ELEMENT_BRIGHT_COLORS` and a hard pixel outline.
- **Fatal Bonds** (`FatalBondsEffect.tsx` → `fatalBondsRenderer.ts`): one field canvas drawing each bond group as sagging pixel chains along a minimum spanning tree (n−1 chains, not every pair). Links flare gold with a running glint while `bondFlashUntil` is set.
- Both tune on `sprite-demo/levelup-bonds.html`.

## Ice Block & Vortex

- **Ice block** (`IceBlockEffect.tsx` → `iceBlockRenderer.ts`): shown on any enemy with `freezeUntil` in the future (Permafrost, Absolute Zero, Snow Bank's permafrost). A translucent pixel cube painted once and shared; it's on at full size the instant the enemy freezes (the speed of the freeze is part of the charm), glints on a 300ms/800ms rhythm, and melts away top-down over the last 120ms before `freezeUntil`.
- **Vortex** (`VortexEffect.tsx` → `vortexRenderer.ts`): three counter-clockwise spiral arms, gust arcs between them, and debris sucked in towards the eye. Opens over 300ms and fades over the last 300ms.
- Both tune on `sprite-demo/ice-vortex.html`, which mounts the real `Enemy` and `VortexEffect`.

## Madness & Attack Speed Buff

- **Madness on enemies** (`EnemyStatusLayer.tsx` → `enemyStatusRenderer.ts`): one field canvas over all enemies; maddened ones get three Madness orbs circling above the health bar. Placement uses `enemySpriteSize()` (sprite size and Enemy's scale). Slowed enemies keep the blue CSS glow (`.enemy-slow` in `Enemy.css`).
- **Attack Speed Buff** (`MageSprite.tsx`, `windBuff`): wind ribbons circling each mage, the back half drawn behind the sprite and the front half over it.
- Tune on `sprite-demo/status.html`.

## Snow Bank

`SnowBankEffect.tsx` is a canvas drawn by `snowBankRenderer.ts` at 2 screen px per art pixel:
- Static snow is painted once per bank (seeded from its id): overlapping dome mounds lit from the upper left, an icy rim and a ground shadow, plus twinkling sparkles.
- Visible rows come from `getSnowBankYExtent()` — the same extent that slows enemies — with ragged leading edges. Snow pours in at the growing front, falls lightly while it holds, and puffs blow off the top as it breaks up.
- Tune it on `sprite-demo/snowbank.html` (dev only), which imports the same renderer.

## Mage Sprites & Particles

`MageSprite.tsx` draws each mage's current frame **and** its ambient particles into one canvas, in sprite pixels (80px frame + 8px margin, shown at 48px so the frame is 40px). Keeping them in one canvas means particles can't drift out of line with the mage.

- **Frames:** `src/assets/mages/<element>/` holds per-element recolours of the base frames, generated by `.claude/skills/td-sprite/scripts/mage_recolor.py` (themes live there). Frames are 80–82px; they're drawn bottom-anchored so the feet stay on one row.
- **Particles:** `mageParticleEmitters.ts` — one emitter per element (fire embers from the hair, ice snow from the staff head, earth pebbles from the ground, air streaks). Positions use boxes measured from the frames (`HEAD`, `FEET`, per-frame `STAFF`); re-measure if the frames change.
- **Size:** the game draws the sprite at 40px, so a particle needs 2 sprite px to show as 1 screen px (`PARTICLE_SCALE`).
- **Tuning:** `sprite-demo/mages.html` (dev only, http://localhost:5173/sprite-demo/mages.html) shows current/recolour/elemental-tier/particles side by side. Its emitters are a copy — port changes back to `mageParticleEmitters.ts`.

## Don't Do This

- **Don't create damage without a visual** — every damage source needs a corresponding damage number or effect
- **Don't forget cleanup** — new effect types must be added to the cleanup section in GameArea.tsx or they leak
- **Don't use `setTimeout` for effect timing** — use `startTime + duration` pattern checked against `currentTime` in the game loop
- **Don't add heavy per-frame calculations in effect components** — they render every 50ms tick, keep them lightweight
- **Don't forget the two-tier distinction** — entity effects have game logic (damage, slow), visual effects are purely cosmetic
