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
| Bat | Fast | 0.5× | 2× | Level 5 | 5 | Fastest enemy |
| Slime | Splitter | 0.5× | 0.9× | Level 10 | 2 | Splits into 2 `slime_child` on death (each half HP) |
| Mounted (orc<42, human>=42) | Heavy | 2× | 1.3× | Level 20 | 1 | Cavalry: heavy + fast |
| Slime child | — | parent/2 | 0.9× | — | — | Spawned by slime death |
| Guardian | Boss | milestone-based | 0.5× | Milestone every 5 levels | — | Uses `axeman` sprite (temp) at 4× scale |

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

The mounted heavy sprite also swaps at **level 42** — Orc Rider below, Lancer at 42+ — matching the first all-human sliding window `[Soldier, Swordsman, Knight]`.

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
- Waves spawn every 3 seconds (`WAVE_SPAWN_TICKS = 60`)
- `difficultyLevel` increments as enemies are killed
- Higher level = exponentially more HP in the budget

## Enemy Movement (`enemy.ts`)

**`moveEnemies(enemies, currentTime)`** — speed modifiers in priority order:

1. **Freeze** (highest priority): `effectiveSpeed = 0` if `currentTime < freezeUntil`
2. **Slow**: `effectiveSpeed = speed * (1 - slowEffect/100)`
3. **Vortex pull**: adds directional vector (normalized * pullStrength)
4. **Final position**: `x -= effectiveSpeed`, `y += vortexPullY`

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
