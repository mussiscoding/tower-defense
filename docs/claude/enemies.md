# Enemy System

**Covers:** `src/utils/gameLogic/enemy.ts`, `src/utils/gameLogic/waveGenerator.ts`, `src/types/GameState.ts` (Enemy + EnemyType), `src/components/Enemy.tsx`, `src/components/EnemySprite.tsx`, `src/data/enemySprites.ts`

## Enemy Types

```typescript
type EnemyType =
  | "skeleton" | "skeleton_armored"
  | "orc" | "orc_armored" | "orc_elite"
  | "soldier" | "swordsman" | "knight" | "knight_templar" | "axeman"
  | "bat" | "slime" | "slime_child" | "mounted_orc" | "mounted_human"
  | "guardian";
```

10 armor tiers ordered weakest → strongest (see `ARMOR_TIERS` in `enemySprites.ts`), plus 4 special roles (bat, slime, mounted, guardian) and slime split children. The tier ordering is a flat list of "how tough this looks" — no meaningful class grouping.

| Type | Role | HP mod | Speed | Unlock | Weight | Special |
|------|------|-------|-------|--------|-------|---------|
| Armor tiers (all 10) | Standard | 1× | 1× | Sliding window (see below) | 20 | — |
| Bat / Mounted orc / Mounted human | Fast | 1× | 2× | Level 10 (bat), 30 (orc), 50 (human) | 5 | One "fast" role, sprite slides at L30 (orc rider) and L50 (lancer) |
| Slime | Splitter | 0.5× | 0.9× | Level 24 (debut wave) | 2 | Splits into 2 `slime_child` on death (each half HP) |
| Slime child | — | parent/2 | 0.9× | — | — | Spawned by slime death |
| Guardian | Boss | 3× wave budget | 0.5× | Tier milestones (see below) | — | Sprite = the armor tier that joins the window at that level, at 4× scale |

## Sliding Armor Window

Standard enemies pick their tier from a window into `ARMOR_TIERS` (defined in `src/data/enemySprites.ts`). The window **grows** from 1 → 2 → 3 tiers in the early game, then **slides** one tier every 7 levels.

```
Level 1-2    [ArmSkel]                                       (window size 1)
Level 3-6    [ArmSkel, Skel]                                 (window size 2)
Level 7-13   [ArmSkel, Skel, Orc]                            (window size 3, slide begins)
Level 14-20  [Skel, Orc, ArmOrc]
Level 21-27  [Orc, ArmOrc, EliteOrc]
Level 28-34  [ArmOrc, EliteOrc, Soldier]
Level 35-41  [EliteOrc, Soldier, Swordsman]
Level 42-48  [Soldier, Swordsman, Knight]
Level 49-55  [Swordsman, Knight, Knight Templar]
Level 56+    [Knight, Knight Templar, Axeman]                ← locked
```

Constants (in `waveGenerator.ts`): `ARMOR_WINDOW_MAX_SIZE = 3`, `ARMOR_WINDOW_STEP = 7`, `ARMOR_SIZE_2_LEVEL = 3`, `ARMOR_SIZE_3_LEVEL = 7`.

The "fast" special role slides its sprite across level ranges: **Bat (L10-29) → Orc Rider (L30-49) → Lancer (L50+)**. Same stats (1× HP, 2× speed) and same weight (5) throughout — only the sprite changes. Each transition has its own debut wave.

## Guardians

Guardians spawn at level 3 and then every 7 levels up to 147 (`GUARDIAN_MILESTONES` in `waveGenerator.ts`). Up to 56 they're tier-aligned: each guardian's sprite is the armor tier that joins the sliding window at that level, so beating the guardian previews the enemy about to appear in normal waves.

| Level | Tier that joins | Guardian sprite |
|---|---|---|
| 3 | Skeleton | Skeleton |
| 7 | Orc | Orc |
| 14 | Armored Orc | Armored Orc |
| 21 | Elite Orc | Elite Orc |
| 28 | Soldier | Soldier |
| 35 | Swordsman | Swordsman |
| 42 | Knight | Knight |
| 49 | Knight Templar | Knight Templar |
| 56 | Axeman | Axeman |

After 56 the window has locked, so guardians cycle through sprites that never appear in waves: archer, priest, wizard, werewolf, skeleton archer, werebear (`LATE_GUARDIAN_SPRITES`; the necromancer is kept back for its own enemy, see the jot). They stop at 147 for now; past 231 the numbers outrun `formatNumber`'s suffixes (D, 10³³), so extending beyond that needs more suffixes first. Each milestone has its own tiered achievement (`guardian_<level>`); past the hand-set rewards up to 56, the reward is 1.5× the wave's HP budget at that level (~3× its wave gold).

Guardian HP is `3 × wave_budget_at_that_level`. Rendered at 4× scale (via `scaleMap` in `Enemy.tsx`). A guardian spawns when the difficulty crosses its milestone, so levels already passed don't spawn one retroactively.

## Level 100: the final level

Level 100 is the end of the game (`finalLevel.ts`, run every tick). One guardian of every enemy type (the 10 armor tiers plus bat, slime and both cavalry: `FINAL_GUARDIAN_SPRITES`) marches in, 500ms apart and spread across the field, each with 3× the level-100 wave budget and drawn at 2.5× (smaller than other guardians, so fourteen fit). Normal waves keep coming. They must all die: if any gets through, or the castle falls, the whole set respawns at full health. `entities.finalWave` tracks the set's ids and which have been killed (`processGuardianKill` records final guardians there instead of in `guardianMilestonesDefeated`); it isn't saved, so a reload respawns the set. Final guardians are marked by a guardian number of `FINAL_GUARDIAN_BASE` (10000) + their index, which is how `guardianTierSprite` picks their sprite. Killing the last one sets `core.finalWon` (saved), unlocks the "Completed level 100" achievement, pauses the game and shows `VictoryScreen` ("Keep Playing" unpauses). Until then the level can't go past 100 (the + button is disabled at 100).

## Debut Waves

At specific levels the normal wave is replaced with a **fixed-count, all-of-one-type wave** to introduce a new special enemy. Total HP delivered is **1.3× the standard wave budget** (via `DEBUT_WAVE_HP_MULTIPLIER`) — a bit harder than a normal wave to make the moment feel like an event. Each debut fires twice consecutively per savefile, tracked in `core.debutWavesTriggered`.

| Level | Wave | Count | Notes |
|---|---|---|---|
| 10 | Bat swarm | 12 bats | Introduces `bat` |
| 24 | Slime nest | 6 slimes | Splits into 12 children |
| 30 | Orc cavalry | 5 mounted orcs | Introduces `mounted_orc` |
| 50 | Lancer charge | 5 lancers | Introduces `mounted_human` |

After a debut wave the enemy joins the normal weighted-random pool for future waves.

## Wave Generation (`waveGenerator.ts`)

### Budget formula
```
budget = WAVE_BASE_HP (50) * 1.365^(level - 1)
```

### Wave composition
1. Random enemy count: 2-10
2. HP per enemy: normal distribution around `budget / count` (stddev = 33%), clamped to `[mean * 0.3, mean * 2]`
3. Each enemy's role picked by `pickRole(level)` — weighted random over `standard` (weight 20) + unlocked specials
4. If standard: type picked uniformly from the 3-wide armor window
5. If special: HP scaled by `hpMod` and speed set from role config
6. **Standard enemies are HP-sorted by tier** — after rolling, standards are re-assigned HPs in ascending order matching their tier index. So a plain skeleton never has more HP than an orc in the same wave. Specials don't participate; their HP is set by role mod.

### Spawn staggering
Enemies go into `pendingEnemies` with random `spawnTime` delays (0-3s). Moved to active `enemies` when `now >= spawnTime`.

### Difficulty progression
- Waves spawn every 4 seconds (`WAVE_SPAWN_TICKS = 4000 / TICK_MS`)
- `difficultyLevel` is set by the player (+/- in the header)
- Higher level = exponentially more HP in the budget

## Enemy Movement (`enemy.ts`)

**`moveEnemies(enemies, currentTime)`** — speed modifiers in priority order:

1. **Freeze / stun** (highest priority): `effectiveSpeed = 0` if `currentTime < freezeUntil` or `< stunUntil`. Stun (Rolling Boulder) stops an enemy like a freeze but isn't one: frozen-only effects (Shatter) ignore it, and it shows stars instead of an ice block.
2. **Slow**: `effectiveSpeed = speed * (1 - slowEffect/100)`
3. **Vortex pull**: adds directional vector (normalized * pullStrength)
4. **Final position**: `x -= effectiveSpeed`, `y += vortexPullY`
5. **Airborne** (`Enemy.airborne`, set by Updraft): doesn't walk at all; `processAirborne` (`updraft.ts`) draws it towards the whirl's middle while it rises and hangs, then slams it down for its damage at `landAt`. It can still be hit while in the air. `Enemy.tsx` lifts its body (`airborneHeight`) off a shadow left on the ground.
5b. **Ice Walls** (`blockAtIceWalls`, `iceWall.ts`): an enemy moving into a standing wall from its right is stopped at the wall's face; enemies already past a wall aren't affected.
6. **Knockback** (overrides all of the above, even freeze): while `currentTime < knockback.until`, `x += knockback.speed` per tick instead of walking, capped at `WIDTH - 20` so enemies stay on the field (and never pulled forwards by the cap). Set by Gust.

Enemies move left toward the castle (decreasing x).

## Enemy Damage & Death (`enemy.ts`)

### `damageEnemy(enemy, damage)`
```
newHealth = max(0, enemy.health - damage)
returns { enemy: updatedEnemy, isDead: newHealth <= 0 }
```

### `handleEnemyDeath(enemy, currentTime, goldMultiplier)`
```
goldGained = floor(enemy.goldValue * goldMultiplier)
// goldValue is set to ceil(maxHealth / 2) at spawn
```
Creates gold popup at enemy position.

### `spawnSplitterChildren(parent)`
If `enemyType === "slime"`, spawns 2 `slime_child` enemies:
- Health: `max(1, floor(parent.maxHealth / 2))`
- Position: offset y +/- 15 from parent
- Includes 300ms spawn animation

## Castle Damage (`enemy.ts`)

**`damageCastle(enemies, castleHealth)`:**
- Enemies at `x <= 75` (CASTLE_WIDTH) deal their remaining health as damage
- Those enemies are removed
- If `castleHealth <= 0`: castle destroyed, lose half gold, clear all entities, increment `totalCastleDeaths`

## Enemy Interface (key fields)

```typescript
interface Enemy {
  id: string;
  x: number; y: number;
  health: number; maxHealth: number;
  speed: number;
  goldValue: number;
  enemyType?: EnemyType;

  // Status effects
  slowEffect?: number;           // 0-100 percentage
  slowEndTime?: number;
  freezeUntil?: number;
  knockback?: { until, speed };  // shoved back towards spawn (Gust)
  stunUntil?: number;            // stopped in place, stars circling (Rolling Boulder)
  permafrostCount?: number;

  // Special mechanics
  bondGroupId?: string;          // Fatal Bonds group
  vortexEffect?: { vortexId, pullDirectionX/Y, pullStrength, endTime };
  madness?: { targetEnemyId, speed };  // Air skill
  spawnAnimation?: { originY, startTime, duration };
  guardianMilestone?: number;    // Boss milestone
}
```

## Sprite Rendering (`EnemySprite.tsx`, `enemySprites.ts`)

Each enemy type maps to an entry in `ENEMY_SPRITES` giving:
- `src`: URL of the tiny-rpg spritesheet PNG
- `frameCount`: number of walk frames in the sheet (6 or 8)
- `srcRect`: `[x, y, w, h]` — tight bbox within any 100×100 tile (union of all frames)
- `displayHeight`: CSS px height; width scales proportionally

`EnemySprite.tsx` renders a `<div>` with `background-image` + animated `background-position-x`. Frame cycles at `FRAME_DURATION_MS = 130ms`. `image-rendering: pixelated` preserves the pixel art.

Special cases in the sprite key resolver:
- `slime_child` → reuses the slime sprite (scaled to 0.7× by `Enemy.tsx`'s `scaleMap`)
- `guardian` → reuses `axeman` sprite (scaled 4× by `scaleMap`) — temporary until dedicated boss art

Tuning the demo: visit `/#tiny-rpg-demo` in the dev server to preview and adjust `srcRect` + `displayHeight` per sprite, then copy the JSON dump into `src/data/enemySprites.ts`.

## Don't Do This

- **Don't mutate enemy health directly** — use `damageEnemy()` which tracks isDead correctly
- **Don't forget slime splitting** — when a slime dies, `spawnSplitterChildren()` must be called or children are lost
- **Don't assume enemy types exist at all levels** — the sliding window and `SPECIAL_ROLES.minLevel` gate what can spawn
- **Don't add new enemy types without updating**:
  - `EnemyType` union in `types/GameState.ts`
  - `ENEMY_SPRITES` in `data/enemySprites.ts` (and `ARMOR_TIERS` if it's a standard armor tier)
  - Sprite key resolver in `EnemySprite.tsx` (only if it needs a fallback like `slime_child`)
  - `checkEnemyKillAchievements` in `enemy.ts` if the new type should trigger a kill-achievement (called from four kill sites in `GameArea.tsx`)
