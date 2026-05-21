# Enemy System

**Covers:** `src/utils/gameLogic/enemy.ts`, `src/utils/gameLogic/waveGenerator.ts`, `src/types/GameState.ts` (Enemy type), `src/components/Enemy.tsx`, `src/components/EnemySprite.tsx`

## Enemy Types

```typescript
type EnemyType = "goblin" | "giant" | "beast" | "slime" | "slime_child" | "guardian"
```

| Type | Min Difficulty | Health Mod | Speed Mod | Special |
|------|---------------|------------|-----------|---------|
| Goblin | 1 | 1x | 1x | Default |
| Beast | 5 | 0.5x | 2x | Fast |
| Giant | 10 | 3x | 0.7x | Slow, tough |
| Slime | 15 | 0.5x | 0.9x | Splits into 2 children on death |
| Slime Child | — | parent/2 | 0.9x | Spawned by slime death |
| Guardian | special | milestone-based | 0.5x | Boss, spawned at milestones |

## Wave Generation (`waveGenerator.ts`)

### Budget formula
```
budget = WAVE_BASE_HP (50) * 1.365^(difficulty - 1)
```

### Wave composition
1. Random enemy count: 2-10
2. HP per enemy: normal distribution around `budget / count` (stddev = 33%)
3. HP clamped to `[mean * 0.3, mean * 2]`
4. Type picked by `pickEnemyType(difficulty)` — weighted random from unlocked types
5. Type modifiers applied to health and speed

### Spawn staggering
Enemies go into `pendingEnemies` with random `spawnTime` delays (0-3s). Moved to active `enemies` when `now >= spawnTime`.

### Difficulty progression
- Waves spawn every 3 seconds (`WAVE_SPAWN_TICKS = 60`)
- `difficultyLevel` increments as enemies are killed
- Higher difficulty = exponentially more HP in the budget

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
  colorIndex: number;            // 0-11 for sprite variation

  // Status effects
  slowEffect?: number;           // 0-100 percentage
  slowEndTime?: number;
  freezeUntil?: number;
  permafrostCount?: number;      // Stacking counter

  // Special mechanics
  bondGroupId?: string;          // Fatal Bonds group
  vortexEffect?: { vortexId, pullDirectionX/Y, pullStrength, endTime };
  madness?: { targetEnemyId, speed };  // Air skill
  spawnAnimation?: { originY, startTime, duration };
  guardianMilestone?: number;    // Boss milestone
}
```

## Don't Do This

- **Don't mutate enemy health directly** — use `damageEnemy()` which tracks isDead correctly
- **Don't forget slime splitting** — when a slime dies, `spawnSplitterChildren()` must be called or children are lost
- **Don't assume enemy types exist at all difficulties** — check `ENEMY_TYPE_TABLE` for `minDifficulty`
- **Don't add new enemy types without updating** `ENEMY_TYPE_TABLE` in waveGenerator.ts, the `EnemyType` union in GameState.ts, and sprite rendering in EnemySprite.tsx
