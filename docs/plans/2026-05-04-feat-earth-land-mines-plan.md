---
title: "feat: Earth Land Mines Skill (L15)"
type: feat
status: completed
date: 2026-05-04
---

# Earth Land Mines Skill (L15)

## Overview

When an earth defender has its attack cooldown ready but no enemies are in range, it plants a land mine at a random position on the enemy path. When an enemy walks directly over a mine, it explodes dealing splash damage to all nearby enemies. Max 3 active mines globally (shared across all earth defenders); when a 4th is planted, the oldest mine is removed to make room.

**Big 5 category:** Hit more enemies (earth's identity)

## Problem Statement

Earth defenders currently do nothing when no enemies are in range. Between waves, they sit idle. Land Mines give the earth mage productive downtime — converting idle ticks into pre-placed traps that reward the player when the next wave arrives. This creates satisfying "between-wave prep" moments unique to earth.

## Proposed Solution

### New Event Handler: `onIdle`

The existing skill event handlers (`onAttack`, `onHit`, `onEnemyDeath`, `onGlobalCast`) all require enemies to exist or be targeted. Land Mines need a new trigger: **the defender is ready to attack but has no target**.

Add a new optional handler to the `Skill` interface:

```typescript
// src/types/GameState.ts — Skill interface
onIdle?: (defender: Defender, context: SkillContext) => void;
```

This fires in `updateDefenders()` at the point where `!target` currently returns early (defender.ts:113-118). Instead of just returning, check if the defender has a purchased `onIdle` skill. If so, run the same wind-up and attack animation sequence as a normal attack — the mage visually "throws" the mine before the `onIdle` handler fires and plants it. This reuses the existing idle-to-wind-up logic (defender.ts:120-144) so mine planting looks like a deliberate action, not a silent spawn.

### New Data Type: `LandMineData`

```typescript
// src/types/GameState.ts
export interface LandMineData {
  id: string;
  x: number;           // X position on the map
  y: number;           // Y position on the path
  damage: number;      // Explosion damage
  splashRadius: number; // AoE radius
  plantedTime: number; // When it was planted (for FIFO: oldest is index 0 since we append via push)
  detonatedTime?: number; // When set, mine has detonated — triggers explosion animation before removal
}
```

### Mine Placement Logic

File: `src/data/skillEffects/earthLandMinesOnIdle.ts`

When the handler fires:
1. Check global mine count — if already 3, remove the oldest (FIFO: first in, first out)
2. Pick random X between `CASTLE_WIDTH + 100` and `GAME_DIMENSIONS.WIDTH - 100` (well inside the walkable area)
3. Pick random Y between `100` and `HEIGHT - 100` (inside enemy spawn Y range)
4. Calculate damage from `context.elements.earth.baseStats.damage` (scales with level)
5. Push new `LandMineData` to `context.landMines`
6. Update `defender.lastAttack` to current time (consumes the attack cooldown)

### Mine Detonation Logic

File: `src/utils/gameLogic/landMine.ts`

Processor function called each game tick (like `processTornados`, `processAoeZones`):

```typescript
export const processLandMines = (
  mines: LandMineData[],
  enemies: Enemy[],
  currentTime: number,
): { activeMines: LandMineData[]; damageNumbers: DamageNumber[] }
```

Damage is baked into `LandMineData.damage` at placement time. The processor doesn't need `elements` or `mageProgress` — XP is granted by the caller (GameArea.tsx), consistent with how other damage sources work.

For each mine:
- **If `detonatedTime` is set and explosion animation complete** (`LAND_MINE_EXPLOSION_DURATION` since `detonatedTime`): remove from active list
- **If `detonatedTime` is set but still animating:** keep in list, skip contact checks
- **If not detonated** (`detonatedTime` undefined), for each alive enemy:
  - **Contact check:** enemy center (`enemy.x + 10`, `enemy.y + 15`) is within `LAND_MINE_CONTACT_RADIUS` of mine position
  - On contact: set `mine.detonatedTime = currentTime`
  - Apply `mine.damage` to triggering enemy, then apply splash damage to all enemies within `mine.splashRadius` of the mine
  - Create `DamageNumber` entries via `createDamageNumber()` for each enemy hit
  - Grant earth XP via `grantElementXP()` for total damage dealt
  - Break out of enemy loop (mine can only detonate once)

**No batched damage** needed here (unlike tornados/aoe zones) — mines are one-shot explosions, not per-tick effects. The mine stays in the active list during its explosion animation for visual purposes only.

### Visual Component

File: `src/components/LandMineEffect.tsx`

Sprite-based animation using `landmines.png` — 6 frames, each 25x25px:
- **Idle (placed mine):** Alternate between frames 1 and 2 on a loop (~300ms per frame). This is the resting state while the mine sits on the map waiting.
- **Explosion (detonation):** Play frames 3, 4, 5, 6 sequentially (~80ms per frame, ~320ms total). When frame 6 completes, remove the mine from state.

Implementation:
- When `processLandMines` detects a contact, it sets `mine.detonatedTime = currentTime`. The mine stays in the active list during the explosion animation.
- The component checks `detonatedTime`: if undefined, show idle loop (frames 1-2); if set, calculate which explosion frame to show from elapsed time, and after frame 6 completes, the processor removes it.
- Damage is applied immediately on contact (when `detonated` is first set), not during the animation.

### Game Loop Integration

In `GameArea.tsx`, add to the game loop (after enemy movement, before arrow impacts):

```typescript
// Process land mines
const { activeMines, damageNumbers: mineDmgNums } =
  processLandMines(state.entities.landMines, state.entities.enemies, currentTime);
state.entities.landMines = activeMines;
allDamageNumbers.push(...mineDmgNums);
```

Render `LandMineEffect` components in the game area JSX (alongside tornados, snow banks, etc.).

### State Storage

Add to `state.entities`:
```typescript
landMines: LandMineData[];
```

Initialize as `[]` in the default game state.

## Technical Considerations

### Defender Cooldown & Animation

When a mine is planted, `defender.lastAttack` must be set to `currentTime` so the defender doesn't plant multiple mines in rapid succession. This reuses the normal attack cooldown — the mage "attacks" the ground instead of an enemy.

The mage plays the full wind-up + attack animation before the mine appears, exactly like a normal attack. The existing idle-to-wind-up logic (defender.ts:120-144) already handles the case where a defender has been idle and needs to play wind-up frames before firing. The `onIdle` path should reuse this same flow — if the mage has been idle long enough, play wind-up first, then on the next cooldown-ready tick, fire `onIdle` and play the attack animation.

### Save/Load

Mines are transient — reset to `[]` on load, consistent with all other entity-layer objects (tornados, snow banks, aoe zones, vortexes, arrows). They are cheap to re-place between waves.

### Pause Behavior

Mines should persist through pause (they're static objects). The game loop doesn't tick when paused, so no special handling needed.

### Predicted Damage System

Mines don't interact with the predicted damage tracking system. Mines are positional traps — we can't predict which enemy will hit which mine. This is fine; the predicted damage system only matters for arrow-based attacks to prevent overkill targeting.

### Multiple Earth Defenders

Mine cap is global (3 total), shared across all earth defenders. If 2 earth mages both have Land Mines and are idle, they alternate planting into the same shared pool. When the pool is full (3 mines), the next plant from either mage removes the oldest mine regardless of who planted it. This keeps the minefield manageable and avoids balance issues with stacking mages.

### Interaction with Other Earth Skills

- **Rubble (L5, onHit):** Does not interact — mines don't fire arrows
- **Fissure (L35, onAttack):** Does not interact — Fissure requires `attackCount` which only increments on normal attacks. Mine planting doesn't increment `attackCount`
- **Smart Targeting (L25):** Does not interact — targeting is for arrow-based attacks
- **Earthquake (L55, global):** Independent — global skills fire on their own cooldown regardless of mines

## Acceptance Criteria

- [x] Earth defender plants a mine when attack cooldown is ready and no enemies are in range
- [x] Mine appears visually on the map at a random path position
- [x] Mine detonates on contact when an enemy walks over it
- [x] Detonation deals splash damage to all enemies within radius
- [x] Placed mines show idle animation (frames 1-2 loop)
- [x] Detonation plays explosion animation (frames 3-6) before mine is removed
- [x] Damage numbers appear for each enemy hit
- [x] Max 3 mines globally across all earth defenders (oldest removed when 4th is planted)
- [x] Planting consumes the attack cooldown
- [x] Mines reset to `[]` on save/load (transient, like tornados/snow banks)
- [x] XP awarded to earth element for mine damage
- [x] Skill definition in `allSkills.ts` updated with `onIdle` handler

## Implementation Files

| File | Action | Purpose |
|------|--------|---------|
| `src/types/GameState.ts` | Edit | Add `LandMineData` interface, `onIdle` to Skill, `landMines` to entities |
| `src/data/allSkills.ts` | Edit | Wire `onIdle` handler to `earth_land_mines` skill; add `EARTH_LAND_MINE_CAP`, `LAND_MINE_CONTACT_RADIUS`, `LAND_MINE_EXPLOSION_DURATION` to `SKILL_BASE_VALUES` |
| `src/data/skillEffects/earthLandMinesOnIdle.ts` | Create | Mine placement handler |
| `src/data/skillEffects/index.ts` | Edit | Export new handler |
| `src/utils/gameLogic/landMine.ts` | Create | Mine detonation processor (uses `createDamageNumber`, `grantElementXP`) |
| `src/utils/gameLogic/defender.ts` | Edit | Call `onIdle` when `!target` and cooldown ready; trigger wind-up + attack animation same as normal attacks |
| `src/utils/initialState.ts` | Edit | Add `landMines: []` to `createInitialEntityState()` |
| `src/components/LandMineEffect.tsx` | Create | Sprite-based mine visual (frames 1-2 idle, 3-6 explosion) |
| `src/components/GameArea.tsx` | Edit | Add mine processor to game loop, render mine components |
| `src/utils/saveSystem.ts` | Edit | Add `landMines: []` to transient reset on load |

## Balance Notes

- **Damage:** Use base earth damage (15 at level 1, scales with level via +10%/level)
- **Splash radius:** 50px (`EARTH_LAND_MINE_SPLASH_RADIUS` in `SKILL_BASE_VALUES`)
- **Contact radius:** 20px (`LAND_MINE_CONTACT_RADIUS` in `SKILL_BASE_VALUES` — tight, enemy must walk over it)
- **Max mines:** 3 global (`EARTH_LAND_MINE_CAP` in `SKILL_BASE_VALUES`, shared across all earth defenders)
- **Explosion animation duration:** 320ms (`LAND_MINE_EXPLOSION_DURATION` — 4 frames at 80ms)
- **Plant rate:** Matches attack speed (earth base: 0.25 attacks/sec = one mine every 4 seconds)
- **Skill cost:** 60,000 gold (already defined in `allSkills.ts`)
- **Unlock level:** Earth level 15 (already defined)

At 3 mines max with 4s plant time, a single earth mage needs 12 seconds of idle time to fill the field. Between waves (every 3 seconds), this means mines accumulate over ~4 wave gaps. With 2 earth mages idle, the field fills in ~6 seconds (~2 wave gaps). This feels right — you see mines building up and get the payoff when the next wave arrives.

## References

- Existing skill definition: `src/data/allSkills.ts:328-336`
- Defender idle path: `src/utils/gameLogic/defender.ts:113-118`
- Persistent effect pattern: `src/utils/gameLogic/tornado.ts` (processor), `src/components/TornadoEffect.tsx` (visual)
- Splash effect creation: `src/utils/gameLogic/arrow.ts:83` (`createSplashEffect`)
- Enemy spawn Y range: `src/components/GameArea.tsx:133` (`Math.random() * (rect.height - 100) + 50`)
- Game dimensions: `src/constants/gameDimensions.ts` (WIDTH=1000, HEIGHT=600, CASTLE_WIDTH=75)
