# Save System

**Covers:** `src/utils/saveSystem.ts`, `src/utils/initialState.ts`

## Overview

- Auto-saves every 5 seconds to localStorage key `"towerDefenseSave"`
- Manual save/load/clear via `saveGame()`, `loadGame()`, `clearSave()`, `hasSaveData()`

## What Gets Saved

### CoreState (fully persisted)
All fields: gold, health, difficulty, purchases, elements (level/XP/stats), mageProgress (stars/tier), achievements, lifetime counters, activePowerUps, guardianMilestonesDefeated.

### EntityState (partial)
- **Saved:** `enemies`, `defenders`
- **NOT saved:** `arrows`, `pendingEnemies`, `vortexes`, `tornados`, `snowBanks`, `aoeZones`, `landMines`, `attackSpeedBuff`, `spawnedPowerUp`

### TrackingState (partial)
- **Saved:** `globalSkillCooldowns`
- **NOT saved:** `predictedArrowDamage` (invalid without arrows)

### VisualEffects
**NOT saved.** All ephemeral.

## Loading & Migration

### Default fallback pattern
```typescript
const defaultCore = createInitialCoreState();
gold: parsed.core?.gold ?? defaultCore.gold
```
Every field falls back to defaults if missing — safe to add new fields.

### Damage recalculation on load
```typescript
const starMult = getStarDamageMultiplier(mageProgress[et]);
const baseDamage = getBaseDamageWithLevelBonus(et, elements[et].level);
elements[et].baseStats.damage = Math.floor(baseDamage * starMult);
```
Damage is **always recalculated** from level + stars on load. Never trust the saved damage value.

### Old tier migration
Legacy save data with `bronze/silver/gold` tiers is converted to the current 10-tier system via `OLD_TIER_MAP`.

### Defender migration
- Max 2 defenders per element — extras are removed on load
- Defenders repositioned to fixed Y slots from `MAGE_POSITIONS`

### Active power-up cleanup
Expired power-ups filtered out on load:
```typescript
activePowerUps = saved.filter(p => Date.now() < p.startTime + p.duration)
```

## Adding New State

When adding a new field to any state slice:

1. **Add to the type** in `GameStateSlices.ts`
2. **Add default value** in `initialState.ts` (`createInitialCoreState` / `createInitialEntityState`)
3. **Add to save/load** in `saveSystem.ts` — use the `?? default` pattern
4. **Decide persistence:** Should it survive page reload?
   - Yes → add to save serialization
   - No → just needs a default in initial state

When adding a new entity type to EntityState:
- Most entity types are **transient** (not saved) — tornados, mines, etc. reset on reload
- Only add to save if the player would be upset to lose it on reload

## Don't Do This

- **Don't save Maps/Sets directly** — JSON can't serialize them. Convert to arrays first (see predictedArrowDamage — it's a Map, so it's NOT saved)
- **Don't trust saved damage values** — always recalculate from level + stars on load
- **Don't forget the default fallback** — every new field needs `?? defaultValue` in the load function or old saves break
- **Don't save ephemeral state** — arrows, visual effects, pending enemies should start fresh
- **Don't add new CoreState fields without adding them to saveSystem.ts** — they'll reset to defaults every reload
