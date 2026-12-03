# Damage Pipeline

> Also read: [design-philosophy.md](design-philosophy.md)

**Covers:** `src/utils/gameLogic/defender.ts`, `src/utils/gameLogic/arrow.ts`, `src/utils/gameLogic/damageFlush.ts`, `src/utils/gameLogic/targeting.ts`, `src/utils/gameLogic/mutations.ts`, `src/data/elements.ts`

## The Full Flow

```
Defender Attack → Arrow Created → Arrow Flies → Arrow Impacts → Damage Applied → XP Granted
                                                     ↓
                                              Skill onHit fires
                                                     ↓
                                              Enemy dies? → onEnemyDeath fires → Gold popup
```

## 1. Defender Attacks (`defender.ts`)

**`updateDefenders()`** runs every tick (50ms).

**Cooldown check:** `canDefenderAttack()`
```
interval = 1000 / (defender.attackSpeed * attackSpeedMultiplier)
fires if: currentTime - defender.lastAttack > interval
```

**Targeting:**
- Earth (with `earth_smart_targeting`): `findBestSplashEnemy()` — targets highest enemy density
- All others: `findNearestEnemy()` — closest to castle

**Active skill check:** `getBestActiveSkill()` fires highest-priority active skill that's off cooldown and passes `canCast`. If an active skill fires, its `onAttack` handler runs instead of (or in addition to) normal attack.

## 2. Targeting (`targeting.ts`)

### `findNearestEnemy()`
- Filters enemies in range via `getEnemiesInRange()`
- Skips enemies where predicted health <= 0 (already doomed by in-flight arrows)
- Returns enemy closest to castle (smallest `x - CASTLE_WIDTH`)

### `findBestSplashEnemy()`
- For each enemy in range, counts nearby enemies within splash radius
- Returns enemy with highest density score
- Falls back to nearest if density <= 1

### Predicted damage tracking
- `predictedArrowDamage: Map<enemyId, totalInFlightDamage>`
- **On arrow creation:** add arrow damage to map
- **On arrow impact:** subtract actual damage from map
- Prevents multiple defenders from all targeting the same low-health enemy

## 3. Arrow Creation (`arrow.ts`)

**`createArrow()`** creates:
```typescript
{
  id, startX, startY,           // Defender position (+20 offset)
  endX, endY,                   // Predicted enemy position
  startTime, duration,          // Flight time = distance / ARROW_SPEED
  targetEnemyId,                // Precise targeting
  elementType, sourceDefenderId,
  onHitEffects: Skill[],        // Skills to trigger on impact
  damageOverride?,              // For bounce arrows (reduced damage)
  bounceCount?,                 // How many bounces so far
}
```

**Flight:** `progress = (currentTime - startTime) / duration` — arrow removed when progress >= 1.

## 4. Damage Calculation (`elements.ts`)

### Level scaling: `getBaseDamageWithLevelBonus(type, level)`
```
base = element base damage (e.g., 9 for fire)
for each level 2 to N:
  base += max(1, floor(base * 0.05))   // 5% compound per level
```

### Star multiplier: `getStarDamageMultiplier(progress)`
```
multiplier = 3^(totalStars - 1)
```

### Final damage stored in `element.baseStats.damage`:
```
floor(getBaseDamageWithLevelBonus(type, level) * starMultiplier)
```

### Power-up multipliers (applied at impact):
- Fury: x2 all damage
- Elemental Surge: x3 for one element

## 5. Arrow Impact (`arrow.ts`)

**`processArrowImpacts()`** — when arrow progress >= 1:

1. **Find target:** by `targetEnemyId` (precise) or within 30px (fallback)
2. **Calculate damage:** `damageOverride ?? floor(element.baseStats.damage * powerUpMult)`
3. **Apply damage:** `damageEnemy(enemy, damage)` → `health = max(0, health - damage)`
4. **Grant XP:** `grantElementXP(elements, type, floor(damage * xpMult), mageProgress)`
5. **Update predicted damage:** subtract actual damage dealt from map
6. **Fire onHit handlers:** all skills with `onHit` from `arrow.onHitEffects`
7. **If dead:** fire `onEnemyDeath` handlers, `handleEnemyDeath()` for gold

## 6. XP & Level-ups (`mutations.ts`)

**`grantElementXP()`:**
```
element.xp += xp
element.totalDamage += xp   // Tracks lifetime damage
check level-up: getLevelFromXP(element.xp)
if leveled: recalculateElementDamage() → updates baseStats.damage
```

**XP per level:** `floor(400 * 1.5^(level-1))` — cap at level 99

**`recalculateElementDamage()`:** Recomputes `baseStats.damage` with current level + star multiplier. This is the live value arrows use.

## 7. Zone Damage Flush (`damageFlush.ts`)

For tornados, AOE zones, snow banks that hit every tick:

- Damage accumulated in `Map<enemyId, totalDamage>` per zone
- Flushed every 5 ticks (250ms) via `flushAccumulatedDamage()`
- Creates single batched damage number (prevents visual spam)
- Grants XP in batches

Fatal Bonds binds its group the moment the fire mage casts it (no projectile, so it never misses), and `fatalBonds.ts` shares 50% of what each bonded enemy took this tick with the rest of its group. What each one took is measured for the whole group before any of it is shared, so shared damage is never passed on again (it once cascaded round the group within a tick, which made Fatal Bonds a third of all damage). Its shared damage is batched the same way, per enemy rather than per zone: a bonded enemy shows at most one combined number per 250ms (or straight away when it dies), since the source can be in a zone that damages it every tick. Anything that deals damage every tick needs batching like this, or it sprays a number per tick.

## Kills per mage

`hurt()` and `damageEnemy()` tag the enemy with `lastHitBy`, the element of the damage source (`elementOfSource` in `damageLedger.ts`: skill ids and arrow sources start with the element; "shatter" is ice). When GameArea gathers each tick's kills it credits each to `core.killsByElement[lastHitBy]` (saved), shown as Kills on the mage panel. Last hit takes the kill: a Fatal Bonds share that finishes an enemy is fire's, a thrall's punch is ice's.

## Damage Reference Table (Fire Mage, base 9)

Star scaling is the dominant force. **Consult this table when doing any damage math for skills, upgrades, or balancing.**

| Stars | Level 1 | Level 25 | Level 50 | Level 75 | Level 99 |
|-------|---------|----------|----------|----------|----------|
| 1 | 9 | 33 | 85 | 266 | 835 |
| 5 | 729 | 2.7K | 6.9K | 21.5K | 67.6K |
| 10 | 177K | 650K | 1.7M | 5.2M | 16.4M |
| 15 | 43M | 158M | 407M | 1.3B | 4.0B |
| 20 | 10.5B | 38.4B | 98.8B | 309B | 971B |
| 25 | 2.5T | 9.3T | 24T | 75T | 236T |
| 30 | 618T | 2.3 Quad | 5.8 Quad | 18.3 Quad | 57.3 Quad |
| 35 | 150 Quad | 550 Quad | 1.4 Quin | 4.4 Quin | 13.9 Quin |
| 40 | 36.5 Quin | 134 Quin | 345 Quin | 1,078 Quin | 3,384 Quin |
| 45 | 8,863 Quin | 32,497 Quin | 83,706 Quin | 261,949 Quin | 822,284 Quin |
| 50 | 2.15M Quin | 7.9M Quin | 20.3M Quin | 63.7M Quin | 199.8M Quin |

Level 1→99 is ~93x. Star 1→50 is ~2.4×10^23. Stars dominate by many orders of magnitude.

Other elements follow the same curve with different base values (Ice: 8, Earth: 15, Air: 5).

## Key Formulas

| Mechanic | Formula |
|----------|---------|
| Attack cooldown | `1000 / (atkSpeed * speedMult)` ms |
| Level damage | `base * ~1.05^(level-1)` (iterative) |
| Star multiplier | `3^(totalStars - 1)` |
| Final arrow damage | `floor(levelDamage * starMult * powerUpMult)` |
| XP per level | `floor(400 * 1.5^(level-1))` |
| Gold per kill | `floor(enemy.goldValue * goldMult)` |
| Zone flush interval | Every 5 ticks (250ms) |

## Don't Do This

- **Don't apply damage without granting XP** — every damage source must call `grantElementXP()` or accumulate for flush
- **Don't forget to update `predictedArrowDamage`** when creating or destroying arrows — stale predictions break targeting
- **Don't divide base damage by large constants in skills** — `element.baseStats.damage` already includes level + star scaling, which reaches trillions. Dividing by 100 makes it useless at scale.
- **Don't mutate enemy health directly** — use `damageEnemy()` which returns `{ enemy, isDead }`
- **Don't create damage numbers for every tick of zone damage** — use the flush system
