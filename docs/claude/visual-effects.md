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
| `tornados` | TornadoEffect.tsx (tornadoRenderer.ts) | tornado.ts | Moving damage zone; stacked wind rings (Vortex stood upright) with loose debris, foot on the tornado position |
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
- **flame_column** — pixel-art pillar of fire (`flameColumnRenderer.ts`), see "Flame Column" below
- **blizzard** — 30 ice-shard sprites falling within radius, then landing frame
- **firestorm** — 25 fireball sprites falling within radius, then impact frame

### Pairing with AoeZone

For skills that need damage-over-time or slow inside a circle (blizzard, firestorm, mortars, flame column), the handler pushes **both** an AoeZone (mechanics) and a SkillVisual (rendering) with matching position/duration. Keep them in lockstep manually — future work could let a SkillVisual declare "spawn AoeZone at frame X" so timing lives in one place.

## Lightning Bolt

`LightningBoltEffect.tsx` draws each bolt with `lightningRenderer.ts` on a field-sized canvas (2 screen px per art pixel). For the first `FIRE_LIGHTNING_CHARGE_FRACTION` (75%) of the duration an orb gathers at the fire mage's staff (a soft halo, one or two short arcs hugging it, motes of light drifting in, and a pulse just before it fires) head (`sourceX/Y` in `fireLightningBoltGlobalCast.ts`); then a jagged, forked bolt (midpoint displacement, re-formed every 45ms) strikes the target with a double flicker and an impact flash. Damage is delayed to that same moment: the bolt carries `pendingDamage: { targetId, amount, elementType }`, which GameArea's loop applies once the charge fraction has passed. Tune on `sprite-demo/lightning.html`.

## Timings: the skill owns them, the renderer fits inside

Any timing the game logic reads lives with the skill (`SKILL_BASE_VALUES`, or `GAME_TIMING` for non-skill effects like the level-up): the delay from cast to damage (wind-ups), the gap between hits, travel time, and how long the visual lasts (the cast sets the visual's `duration`, and cleanup uses it). Renderers read those (from the skill data, or the `duration` they're given) and fit their animation inside them as fractions of each window, so changing a timing in the skill needs no VFX change. Only purely cosmetic beats inside a window (how fast a pillar shoots up, when embers start) are numbers of the renderer's own. Progress-driven motion (glow building, a ball growing) stretches with the window; texture (flicker, sparks) runs on real time so a long wind-up doesn't look slow-motion.

**Nothing imports from a renderer.** Imports run skill data → logic → renderer, never back. Casts in `skillEffects/` importing renderers is what once caused a circular import that broke a demo page.

## Demo pages

Effects below mention pages in `sprite-demo/` for tuning them on a loop (served by `npm run dev`). That folder is local and gitignored, so a fresh clone won't have them — build a page that imports the effect's renderer when you need one.

## Projectiles

All arrows are drawn by `ProjectileLayer.tsx` on one canvas over the field, via `projectileRenderer.ts` (2 screen px per art pixel, like the other pixel effects). Each element has its own sprite and trail — fireball, ice shard, tumbling rock, wind blade — and `Arrow.projectile` swaps in a special look (the `"madness"` orb). When an arrow disappears from the list it gets a small burst in its colours. Tune on `sprite-demo/projectiles.html` (dev only; `?at=500` freezes a moment).

## Flame Burst

`ConeEffect.tsx` draws each cone effect with `flameBurstRenderer.ts` (2 screen px per art pixel, canvas centred on the cone origin): a fire jet whose front races out to `range`, then cooling and guttering out with embers and smoke. Built like Ring of Fire: a smooth heat gradient (hottest at the source and down the middle of the cone) with fine per-pixel flicker, a ragged front, and short tongues licking upwards. (It used to streak in wide noise bands, which looked chunky.) The cone's `duration` is `FIRE_FLAME_BURST_MS`. Tune on `sprite-demo/flameburst.html`.

## Rockfall & Rubble

- **Rockfall** (`skillVisuals/Mortar.tsx` → `rockfallRenderer.ts`): a field-sized canvas per boulder. It's lobbed from the earth mage in an arc with a growing shadow, while a dotted ring tightens on the target; it lands at `duration / 2`, exactly when the mortar's damage zone fires, with a flash, crater, cracks, a dust shockwave, billowing dust and bouncing debris. Tune on `sprite-demo/rockfall.html`.
- **Rubble** (`skillVisuals/EarthRocks.tsx` → `rubbleRenderer.ts`): rock chunks and grit burst from each earth splash and hop to the ground (`EARTH_SPLASH_VISUAL_MS`).

## Mage charge counters

`MageCharges.tsx` draws the Vine Whip charge (a vine climbing beside the earth mage, in Vine Whip's colours) and the Madness charge (a small Madness orb per 2 crits, up to the 6 that fire, circling on the mage's left) next to their mages. Both reuse the projectile renderer's `drawOutlined` / `madnessOrbPixels`. `sprite-demo/charges.html` mounts the real `Defender` at 3×.

## Level-up & Fatal Bonds

- **Level-up** (`LevelUpAnimation.tsx` → `levelUpRenderer.ts`): a light column and orbiting four-point stars at the mage's feet (`x/y` = defender.x + 14, defender.y + 33), plus the "Level up!" `FloatingText`, which uses `ELEMENT_BRIGHT_COLORS` and a hard pixel outline.
- **Fatal Bonds** (`FatalBondsEffect.tsx` → `fatalBondsRenderer.ts`): one field canvas drawing each bond group as sagging pixel chains along a minimum spanning tree (n−1 chains, not every pair). Links flare gold with a running glint while `bondFlashUntil` is set. Binding has no projectile: the cast bonds its group at once and sets `bondedAt`, and for `FIRE_FATAL_BONDS_RISE_MS` a skull mark glows on the ground under each enemy with a red ring, a chain climbs out of it to the enemy, and the group's links fade in once the chains are up. Tune on `sprite-demo/fatalbonds.html`.
- Both tune on `sprite-demo/levelup-bonds.html`.

## Ice Block & Vortex

- **Ice block** (`IceBlockEffect.tsx` → `iceBlockRenderer.ts`): shown on any enemy with `freezeUntil` in the future (Permafrost, Absolute Zero, Snow Bank's permafrost). A translucent pixel cube painted once and shared; it's on at full size the instant the enemy freezes (the speed of the freeze is part of the charm), glints on a 300ms/800ms rhythm, and melts away top-down over the last 120ms before `freezeUntil`.
- **Vortex** (`VortexEffect.tsx` → `vortexRenderer.ts`): three counter-clockwise spiral arms, gust arcs between them, and debris sucked in towards the eye. Opens over 300ms and fades over the last 300ms.
- Both tune on `sprite-demo/ice-vortex.html`, which mounts the real `Enemy` and `VortexEffect`.

## Madness & Attack Speed Buff

- **Madness on enemies** (`EnemyStatusLayer.tsx` → `enemyStatusRenderer.ts`): one field canvas over all enemies; maddened ones get three Madness orbs circling above the health bar. Placement uses `enemySpriteSize()` (sprite size and Enemy's scale). Slowed enemies keep the blue CSS glow (`.enemy-slow` in `Enemy.css`).
- **Attack Speed Buff** (`MageSprite.tsx`, `windBuff`): wind ribbons circling each mage, the back half drawn behind the sprite and the front half over it.
- Tune on `sprite-demo/status.html`.

## Updraft

The `updraft` skill visual is drawn by `Updraft.tsx` with `updraftRenderer.ts` (2 screen px per art pixel, canvas standing on the whirl's centre), timed from the skill data (`AIR_UPDRAFT_RISE_MS`, `_HANG_MS`, `_DROP_MS`): a ring of wind dashes spins on the ground and a spiralling column of air grows out of it, carrying leaves and dust, spins while the enemies hang, collapses as they drop, then a ring of dust and slam lines bursts out. The lifted enemies themselves are drawn by `Enemy.tsx`: the body (`.enemy-lifter`) rises by `airborneHeight` and wobbles, kicking, over a shadow (`.enemy-air-shadow`) that stays on the ground and fades as they rise. Tune on `sprite-demo/updraft.html`.

## Echo

While Echo's window is open, `EchoLayer.tsx` draws `echoRenderer.ts` on a field canvas (2 screen px per art pixel): earthen rune glyphs wheeling round every mage (dimmer as they pass behind), a green glow pulsing along the castle wall's face, and a ripple running down the wall as the window opens. Echoed casts' skill visuals carry `echo: true`, and `SkillVisual.tsx` wraps them in `.skill-echo` (a grayscale/sepia filter at 80% opacity, covering the field so positions are unchanged), so a repeat is the same effect, ghostly and stone-tinted. Effects drawn on shared layers (Ice Wall, Golem, Dragon) aren't tinted when echoed. Tune on `sprite-demo/echo.html`.

## Frozen Dead

`FrozenDeadLayer.tsx` draws every thrall with `frozenDeadRenderer.ts` on a 1:1 field canvas (z-index 8, like the Golem; effects in 2px art pixels). Each thrall is its own enemy's walk cycle, recoloured into a five-step ice ramp by brightness (made once per sprite sheet and cached), unflipped so it faces the forest. It grows up out of the ground over `ICE_FROZEN_DEAD_RISE_MS` in a puff of frost and walks with sparkles drifting off it. While it holds an enemy it stands on frame 0 and lunges into each punch, with an ice star and flying shards at the fist. Over the last `ICE_FROZEN_DEAD_CRUMBLE_MS` it fades and breaks into falling chunks of ice. Tune on `sprite-demo/frozendead.html`, which runs the real logic against real enemy sprites.

## Castle falling and rebuilt

When the castle falls, GameArea sets `entities.castleRebuild` (`start`, `goldFrom`, `goldTo`; not saved) and the game loop holds still (no tick, just renders) for `CASTLE_CRUMBLE_MS + CASTLE_REBUILD_MS + CASTLE_RISE_MS` (`GAME_TIMING`; helpers in `utils/castleRebuild.ts`). `CastleRebuildLayer.tsx` draws `castleRebuildRenderer.ts` on two canvases: the castle (z 1, under the mages) crumbles segment by segment into rubble, chunks and dust thrown out towards the field, then is rebuilt top-down behind a glowing gold front; the coins (z 95, over everything) stream from the gold pouch in the header to that front as it runs down. The mages are knocked down (`Defender` `fallen`, a CSS tilt-and-drop) from the crumble until the castle is whole, then stand back up. The gold counter (`displayedGold`) ticks down from `goldFrom` to `goldTo` over the rebuild; the real gold is halved at once. Tune on `sprite-demo/castle.html`.

## Ice Lens

`IceLensLayer.tsx` draws `iceLensRenderer.ts` on a field canvas (2 screen px per art pixel, z-index 14, under the projectiles so shards fly out over it): a tall, slim crystal lens seen edge-on at `ICE_LENS_X`, which grows up out of the ground over 350ms, with a sheen running down it and twinkling facets, and fades over its last 350ms. A four-point star flares for `ICE_LENS_FLASH_MS` at every split point (`entities.iceLens.flashes`). The shards are ordinary projectiles. Tune on `sprite-demo/icelens.html`, which runs the real `processIceLens` on a small simulated field.

## Dragon

`DragonLayer.tsx` draws every Dragon with `dragonRenderer.ts` on a field canvas (2 screen px per art pixel), drawn in code rather than from a sprite: side-on and flying right, a red body with a golden banded belly, a long neck to a horned head, membrane wings flapping, a swaying spade-tipped tail, built as a pixel map from body parts (back to front) and outlined as one silhouette. Its position comes from `dragonPosition` in `dragon.ts` (one pass from the castle side into the trees on a looping, seed-shaped path), the same function the logic uses. It breathes on the nearest enemy in reach anywhere except the 90° straight behind it. On each breath the jaw drops and a stream of fire widens from it to the target, white-hot at the mouth to red at the edges, with flames bursting where it lands (`DRAGON_BREATH_SHOW_MS`). Tune on `sprite-demo/dragon.html`.

## Phoenix

`PhoenixLayer.tsx` draws the whole Phoenix cycle with `phoenixRenderer.ts` on one field canvas (2 screen px per art pixel), from `entities.phoenix`: an egg on an ember nest at the top or bottom middle of the field (the top one below the HUD pills), growing and glowing as souls arrive, cracking past ~60% and shaking near full; flame souls arcing in from every kill; the shell bursting in a flash; the phoenix, seen from above (wings spread in fans of feathers, tapering body, crest and flaming tail), diving down or up the field in a long S ahead of a dense wall of fire across the full width, which fades behind it; then ash falling and gathering into a new egg at the other end. The flight uses `sweepFront` like the sweep that deals its damage. Tune on `sprite-demo/phoenix.html`.

## Golem

`GolemLayer.tsx` draws every Golem with `golemRenderer.ts` on a field-sized canvas at 1:1, so the sprite can be drawn at a crisp 3x (effects stay on 2px art pixels). The sprite is `src/assets/golem/Golem_Walk.png`: the tiny-rpg Werebear walk cycle recoloured to cool rock greys, mossy vines, a glowing crystal core and crystal tips where the ears were (palette in `.claude/skills/td-sprite/palette.md`, "Stone — Golem"). It climbs out of the ground in a dust cloud (`GOLEM_RISE_MS`), walks with the 8-frame cycle while moving and flips to face its target, lunges into each punch with a four-point flash, a dust ring and flying rock chips, and sinks into a burst of rubble as its core's glow goes out (`GOLEM_CRUMBLE_MS`). Logic in `golem.ts`. Tune on `sprite-demo/golem.html`.

## Mirror Image

Copies are ordinary `Defender` components with a `mirror` prop (`Defender.css`): they slide out of the air mage to their slot over 0.45s (`--mirror-dy`), shimmer pale blue and translucent with no stars, and blink in their last second before they're removed.

## Ice Wall

`IceWallLayer.tsx` draws every Ice Wall on one field canvas with `iceWallRenderer.ts` (2 screen px per art pixel), straight from `entities.iceWalls`: a full-height wall of laid ice blocks rises from the ground in 250ms, cracks spread across it as enemies hack through its `hp` (20 enemy-seconds: one enemy takes 20s, twenty take 1s; it shatters anyway after 30s, the cooldown, so only one is ever up) (few at first, many near the end), ice chips fly off its face while enemies press against it (`pressing`), and when it breaks (`brokenAt`) it flashes and bursts into shards over the crowd behind it for 600ms. Tune on `sprite-demo/icewall.html`.

## Wind Blade

When a crit executes an enemy (`windBladeExecute` in `airCriticalHitOnHit.ts`), a `wind_blade` skill visual is drawn by `WindBlade.tsx` with `windBladeRenderer.ts` (2 screen px per art pixel, canvas centred on the enemy): a sharp white crescent sweeps across it in 110ms from upper left to lower right, with a pale afterimage, then fades by 380ms flinging off flecks of wind. The cut HP shows as a crit damage number. Tune on `sprite-demo/windblade.html`.

## Snowball

`Snowball.tsx` draws the `snowball` skill visual with `snowballRenderer.ts` on a field-sized canvas (2 screen px per art pixel): thrown from the ice mage's row, the snowball grows as it rolls to the forest edge along its sweep lane (`SkillVisual.lane`, the same band the hits use, via `sweepLaneAt`), lit from a highlight up and to the left with clumps that turn as it rolls, flinging up powder. Behind it is only a short streak of packed snow (half the ball's width, fading in `ICE_SNOWBALL_TRAIL_MS`), so it reads as a ball picking up snow rather than a cone, even though the area it hits is one. When it stops, it bursts: clumps of snow fly out over `ICE_SNOWBALL_TRAIL_MS`. Enemies it carries are hidden (`Enemy.tsx`), and `SnowballCargoLayer.tsx` draws what pokes out of the ball with `snowballCargoRenderer.ts`, on a canvas above it (z-index 16). Each enemy is stuck in at a point on the ball's sphere (`carried.angle` round it, `carried.z` towards the viewer, mostly on the front and rim) that turns with the roll (the same turn as the clumps), and what pokes out runs along the sphere's normal there. Legs on the rim stick out sideways, kicking. Legs on the face point at you, foreshortened, with the soles of their boots showing and a shadow on the snow. Legs round the back only show past the ball's edge. Each has a collar of packed snow. Legs are coloured by enemy (cloth, bone, orc green, steel, robe, fur with paw pads); slimes bulge out as a goo dome with eyes, and bats as a flapping wing. Tune on `sprite-demo/snowball.html`, which runs the real cast and `processSweeps` on still enemies.

## Rolling Boulder & stun stars

`Boulder.tsx` draws the `boulder` skill visual with `boulderRenderer.ts` on a field-sized canvas (2 screen px per art pixel): a grey boulder, outlined and shaded from the upper left with pits that turn as it rolls, crosses the field along its lane in `EARTH_BOULDER_ROLL_MS`, kicking up clods and dust. Behind it is a churned brown path with cleated tread ruts either side, each stretch fading over 1.2s once the boulder has passed. It is a sweep (`sweep.ts`) and both use `sweepFront`, so each enemy in the lane is hit and stunned as it's reached. Stunned enemies get three stars wheeling above their heads, drawn in `enemyStatusRenderer.ts` alongside the Madness orbs. Tune on `sprite-demo/boulder.html`.

## Gust

`Gust.tsx` draws the `gust` skill visual with `gustRenderer.ts` on a field-sized canvas (2 screen px per art pixel): a wavering, curling wall of wind with a pale dithered wash behind it sweeps from the castle to the field's edge in `AIR_GUST_SWEEP_MS`, wind streaks trailing and leaves and dust tumbling along, then the streaks drift on and fade for 400ms. It is a sweep (`sweep.ts`) and both use `sweepFront`, so each enemy is hit and shoved back (`Enemy.knockback`) as the front passes it. Tune on `sprite-demo/gust.html`.

## Flame Column

`FlameColumn.tsx` draws each column of the barrage with `flameColumnRenderer.ts` (2 screen px per art pixel, canvas standing on the column's ground point): a scorch circle glows hotter and spits sparks for `FIRE_FLAME_COLUMN_ERUPT_MS`, then a pillar of fire erupts in ~70ms (white-hot at the base, ragged red tongues at the top) with a shockwave ring and embers at its foot, and burns out over the rest of `FIRE_FLAME_COLUMN_MS`, thinning, its base lifting off and its top breaking into rising embers, leaving a fading scorch mark. The cast and the renderer both read `FIRE_FLAME_COLUMN_ERUPT_MS` from the skill data, so each column's damage lands as it erupts. Tune on `sprite-demo/flamecolumn.html`.

## Ring of Fire

`RingOfFire.tsx` draws the `ring_of_fire` skill visual with `ringOfFireRenderer.ts` (2 screen px per art pixel, canvas centred on the cast): an ember mark winds up for `FIRE_RING_OF_FIRE_WINDUP_MS`, then a disc and successive rings of flame bop outwards every `FIRE_RING_OF_FIRE_BEAT_MS`, each flaring, licking up and burning down to a charred ring. The cast (`fireRingOfFireGlobalCast.ts`) reads the same timings from the skill data, so each ring's damage (a `once` AoE zone with an `innerRadius`, hitting only its band) lands as it bops. Tune on `sprite-demo/ringoffire.html`.

## Spore Traps

`LandMineEffect.tsx` draws each trap with `sporeTrapRenderer.ts` (2 screen px per art pixel, canvas centred on the trap): a spotted green spore pod that sprouts over 300ms, breathes and lets off the odd spore, then on detonation flashes and bursts into a yellow-green spore cloud across `splashRadius` with pod bits thrown out. The burst lasts `LAND_MINE_EXPLOSION_DURATION` (700ms); damage is applied once at detonation. Everything is derived from time and the trap's id. Tune on `sprite-demo/spores.html`.

## Snow Bank

`SnowBankEffect.tsx` is a canvas drawn by `snowBankRenderer.ts` at 2 screen px per art pixel:
- Static snow is painted once per bank (seeded from its id): overlapping dome mounds lit from the upper left, an icy rim and a ground shadow, plus twinkling sparkles.
- Visible rows come from `getSnowBankYExtent()` — the same extent that slows enemies — with ragged leading edges. Snow pours in at the growing front, falls lightly while it holds, and puffs blow off the top as it breaks up.
- Tune it on `sprite-demo/snowbank.html` (dev only), which imports the same renderer.

## Mage Sprites & Particles

`MageSprite.tsx` draws each mage's current frame **and** its ambient particles into one canvas, in sprite pixels (80px frame + 8px margin). Keeping them in one canvas means particles can't drift out of line with the mage. **Size and attachment points** (body, feet, staff head) live in `constants/mageLayout.ts` — change `MAGE_FRAME` to resize mages, and the stars, upgrade burst, level-up, Lightning Bolt, Rockfall and charge counters all follow.

- **Frames:** `src/assets/mages/<element>/` holds per-element recolours of the base frames, generated by `.claude/skills/td-sprite/scripts/mage_recolor.py` (themes live there). Frames are 80–82px; they're drawn bottom-anchored so the feet stay on one row.
- **Particles:** `mageParticleEmitters.ts` — one emitter per element (fire embers from the hair, ice snow from the staff head, earth pebbles from the ground, air streaks). Positions use boxes measured from the frames (`HEAD`, `FEET`, per-frame `STAFF`); re-measure if the frames change.
- **Size:** particles are `PARTICLE_SCALE` (2) sprite px, about one screen px at the mage's scale.
- **Tuning:** `sprite-demo/mages.html` (dev only, http://localhost:5173/sprite-demo/mages.html) shows current/recolour/elemental-tier/particles side by side. Its emitters are a copy — port changes back to `mageParticleEmitters.ts`.

## Screen layout & field backdrop

The game is a fixed 1360x600 stage (`.game-stage`, App.css): the 1000x600 play area, then 360px of treeline scenery the enemies walk out of (`Treeline.tsx`), with the shop drawer sliding over the treeline. The treeline overlaps the field by 40px and sits above it, so its first row of trees hides where the field clips spawning enemies. A second canvas animates it (`treelineLife.ts`): four birds perch, peck and flit between treetops, and now and then (1 in 4 spawns, at most every 4s) an enemy rustles the tree it spawns under. Enemies still spawn at x=1000, so nothing about play changes when the drawer opens or closes. The meadow, path and ruined castle wall are painted once onto one canvas (`fieldRenderer.ts`, drawn by `Castle.tsx`, seeded so it's identical every load); `.castle-container` is an invisible box kept for the castle intro tooltip.

The HUD floats over the field: gold, castle and level with the wave's gold/HP (`GameHeader.tsx`). Pause, stats and the dev tools ride on the drawer's left edge (`HudControls.tsx`). Clicking a mage opens the drawer on that element (`onMageClick` → `forceElement` + `forceKey`); intro tooltips pointing into the drawer open it.

## Don't Do This

- **Don't create damage without a visual** — every damage source needs a corresponding damage number or effect
- **Don't forget cleanup** — new effect types must be added to the cleanup section in GameArea.tsx or they leak
- **Don't use `setTimeout` for effect timing** — use `startTime + duration` pattern checked against `currentTime` in the game loop
- **Don't add heavy per-frame calculations in effect components** — they render every 50ms tick, keep them lightweight
- **Don't forget the two-tier distinction** — entity effects have game logic (damage, slow), visual effects are purely cosmetic
