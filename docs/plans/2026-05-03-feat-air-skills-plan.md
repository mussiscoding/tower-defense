---
title: "feat: Air Skills L5-55"
type: feat
status: active
date: 2026-05-03
---

# Air Skills L5-55

## Skill Stack

| Level | Skill | Big 5 | Status |
|-------|-------|-------|--------|
| 5 | **Burst** | #2 Hit faster | Working |
| 10 | **Critical Hit** | #3 Breakpoint | Working |
| 25 | **Vortex** (Air+Earth) | #1 Hit more | Working |
| 35 | **Double Attack Speed** | #2 Hit faster | Shell — implement |
| 45 | **Crit Bounce** (Fire+Air) | #1 + #3 | In Fire plan |
| 55 | **Tornado** | #1 + #5 Big moment | NEW |

---

## Phase 1: Implement Double Attack Speed (L35)

**New file: `src/data/skillEffects/airDoubleAttackSpeedOnAttack.ts`**

Active skill with cooldown and duration. When activated, ALL mages on the field (including the air mage itself) attack at 2x speed for a duration. Wind visual effect appears around all mages while active.

**Implementation:**

- `onAttack` handler with cooldown
- On activation: apply a timed buff to the game state
- New data type or simple state field:
  ```typescript
  interface AttackSpeedBuff {
    startTime: number;
    duration: number;      // e.g. 5-8 seconds
    multiplier: number;    // 2x
  }
  ```
- Add `attackSpeedBuff?: AttackSpeedBuff` to GameState (or entities slice)
- In `updateDefenders` / game loop: check if buff is active, apply multiplier to ALL defenders' attack speed
- Buff expires when `now > startTime + duration`

**Game loop integration:**
```typescript
// In GameArea.tsx, compute attack speed multiplier:
let attackSpeedMultiplier = getAttackSpeedMultiplier(state.core.activePowerUps, now);

// Apply air double attack speed buff if active
if (state.entities.attackSpeedBuff && now < state.entities.attackSpeedBuff.startTime + state.entities.attackSpeedBuff.duration) {
  attackSpeedMultiplier *= state.entities.attackSpeedBuff.multiplier;
} else {
  state.entities.attackSpeedBuff = undefined; // clean up expired
}
```

**Visual — wind effect around all mages:**
- While buff is active, render a wind/swirl effect around every defender on the field
- Could be a CSS animation (rotating translucent swirl) on each Defender component
- Pass `isSpeedBuffed: boolean` prop to Defender component based on buff state
- Effect should feel airy/fast — spinning wind lines or particle swirls

**Files to modify:**
- `src/data/skillEffects/airDoubleAttackSpeedOnAttack.ts` — new file
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `air_double_attack_speed` shell with onAttack handler + cooldown. Change category from `"attack_modifier"` to `"active"`
- `src/types/GameState.ts` — add `AttackSpeedBuff` interface
- `src/types/GameStateSlices.ts` — add `attackSpeedBuff` to entities slice
- `src/utils/initialState.ts` — initialize `attackSpeedBuff: undefined`
- `src/components/GameArea.tsx` — apply buff multiplier, clean up expired buff
- `src/components/Defender.tsx` — render wind effect when buff is active
- Add `AIR_DOUBLE_SPEED_COOLDOWN`, `AIR_DOUBLE_SPEED_DURATION` to `SKILL_BASE_VALUES`

**Acceptance criteria:**
- [ ] Active skill with cooldown (e.g. 30s cooldown, 5-8s duration)
- [ ] While active, ALL mages attack at 2x speed (including air mage itself)
- [ ] Visual: wind/swirl effect around every mage while buff is active
- [ ] Buff expires after duration — mages return to normal speed
- [ ] Stacks multiplicatively with existing attack speed power-ups
- [ ] Shows as an active skill with cooldown in the UI

---

## Phase 2: Implement Tornado (L55)

**New file: `src/data/skillEffects/airTornadoOnAttack.ts`**

Active skill with cooldown. Spawns a fast-moving tornado entity that roams the map dealing rapid small damage ticks to enemies it touches.

**New data type:**
```typescript
interface TornadoData {
  id: string;
  x: number;
  y: number;
  radius: number;          // damage radius (~40px)
  damagePerTick: number;   // small damage each game tick
  speed: number;            // movement speed (fast — e.g. 5px per tick)
  startTime: number;
  duration: number;         // 15 seconds
  directionX: number;       // normalized movement direction
  directionY: number;
}
```

**Movement pattern:**
- Starts at the mage's position, moves toward the right (toward enemies)
- Bounces off map edges (top, bottom, right)
- Fast movement — ~5px per 50ms tick = 100px/second
- Random slight angle changes on bounce for variety

**Damage:**
- Each game tick (50ms), find all enemies within tornado radius
- Apply `damagePerTick` to each (small amount — total damage over 15s should be meaningful)
- Example: if mage does 100 damage per hit, tornado could do 1 damage per tick = 20 damage/second = 300 total over 15s

**Damage number batching:**
- Keep an accumulator map on TornadoData: `accumulatedDamage: Map<string, number>` (enemy_id → damage)
- Each tick, add damage to the accumulator instead of showing immediately
- Every 5 ticks (250ms), flush: emit one damage number per enemy with the accumulated total, then clear
- This prevents 20 damage numbers per second per enemy

**Upgrade path (future):** Tornado can crit. Add `canCrit` field, check against air crit chance each tick.

**Game loop integration (GameArea.tsx):**
```typescript
// Process tornados — after enemy movement, before defender attacks
state.entities.tornados = state.entities.tornados.filter(
  t => now < t.startTime + t.duration
);
for (const tornado of state.entities.tornados) {
  // Move tornado
  tornado.x += tornado.directionX * tornado.speed;
  tornado.y += tornado.directionY * tornado.speed;

  // Bounce off edges
  if (tornado.x < 0 || tornado.x > GAME_DIMENSIONS.WIDTH) {
    tornado.directionX *= -1;
  }
  if (tornado.y < 50 || tornado.y > GAME_DIMENSIONS.HEIGHT - 50) {
    tornado.directionY *= -1;
  }

  // Damage enemies in radius (squared distance)
  const radiusSq = tornado.radius * tornado.radius;
  for (const enemy of enemies) {
    const dx = enemy.x - tornado.x;
    const dy = enemy.y - tornado.y;
    if (dx * dx + dy * dy <= radiusSq) {
      enemy.health = Math.max(0, enemy.health - tornado.damagePerTick);
    }
  }
}
```

**Visual:** Spinning tornado sprite/effect. New component `TornadoEffect.tsx`.
- Could use a CSS animation (rotating element)
- Or a simple SVG spiral that spins
- Should feel fast and energetic

**Files to modify:**
- `src/data/skillEffects/airTornadoOnAttack.ts` — new file
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `air_smart_burst_targeting` shell → `air_tornado`
- `src/types/GameState.ts` — add `TornadoData` interface
- `src/types/GameStateSlices.ts` — add `tornados` to entities slice
- `src/utils/initialState.ts` — initialize `tornados: []`
- `src/components/TornadoEffect.tsx` — new visual component
- `src/components/GameArea.tsx` — add tornado processing + rendering
- `src/utils/saveSystem.ts` — don't persist (transient) or initialize empty on load
- Add `AIR_TORNADO_COOLDOWN`, `AIR_TORNADO_DURATION`, `AIR_TORNADO_SPEED`, `AIR_TORNADO_RADIUS` to `SKILL_BASE_VALUES`

**Acceptance criteria:**
- [ ] Tornado spawns at mage position and moves fast across the map
- [ ] Deals small damage every game tick (50ms) to enemies within radius
- [ ] Bounces off map edges
- [ ] Lasts 15 seconds, cooldown 90 seconds
- [ ] Max 1 tornado active at a time
- [ ] Tornado kills credit gold and XP to air element
- [ ] Visual: spinning tornado effect that moves across the screen
- [ ] Damage numbers shown (batched to avoid spam — accumulate per-enemy, flush every 5 ticks / 250ms)
- [ ] Uses squared distance for performance
