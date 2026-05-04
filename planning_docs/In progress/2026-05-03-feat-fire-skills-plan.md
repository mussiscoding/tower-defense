---
title: "feat: Fire Skills L5-55"
type: feat
status: active
date: 2026-05-03
---

# Fire Skills L5-55

## Skill Stack

| Level | Skill | Big 5 | Status |
|-------|-------|-------|--------|
| 5 | **Chain** | #1 Hit more | NEW (replaces Burn) |
| 10 | **% Health Damage** | #3 Breakpoint | Working (keep for now) |
| 25 | **Shatter** (Fire+Ice) | #1 + #4 | NEW (replaces Freezeburn) |
| 35 | **Flame Burst** | #1 Hit more | NEW (replaces Burn Stacking) |
| 45 | **Crit Bounce** (Fire+Air) | #1 + #3 | NEW (replaces Firewave) |
| 55 | **Lightning Bolt** | #5 Big moment | Working |

---

## Phase 1: Remove Burn System

Strip all burn DoT mechanics from the codebase.

**Files to modify:**
- `src/data/skillEffects/fireBurnOnHit.ts` — delete (replaced by fireChainOnHit.ts)
- `src/utils/gameLogic/effects.ts` — remove `processBurnDamage` function
- `src/components/GameArea.tsx:149` — remove burn damage processing step (steps 6-7 in game loop)
- `src/types/GameState.ts:45-46` — remove `burnDamage` and `burnEndTime` from Enemy interface
- `src/data/elements.ts:20-21` — remove `burnDamagePercent`/`burnDuration` from fire abilities
- `src/types/GameState.ts:85-86` — remove burn fields from `ElementAbilities`
- `src/data/allSkills.ts:23-24` — remove `FIRE_BURN_DAMAGE` from `SKILL_BASE_VALUES`
- `src/data/upgrades.ts:55-63` — remove `fire_burn_damage_upgrade`
- `src/utils/gameLogic/index.ts` — remove `processBurnDamage` export
- `src/components/GameArea.tsx` — remove burn kill tracking, `burn_kill` achievement checks

**Cleanup sweep:**
- Search all references to `burnDamage`, `burnEndTime`, `predictedBurnDamage`, `processBurnDamage`
- `predictedBurnDamage` tracking — evaluate if still needed for any mechanic; if not, remove
- No save migration needed — solo local dev, old saves can be reset

---

## Phase 2: Implement Chain/Bounce (L5)

**New file: `src/data/skillEffects/fireChainOnHit.ts`**

When a fire arrow hits an enemy, it spawns a NEW ARROW projectile that flies to the nearest enemy within radius, dealing 50% of the original damage. Must be a real arrow — uses existing arrow mechanics, looks like a fire arrow.

**Implementation:**

```typescript
// fireChainOnHit.ts
// On hit: find nearest enemy within bounce radius
// Spawn a new arrow from the hit enemy's position to the bounce target
// Arrow carries reduced damage (50% of original hit)
// The bounce arrow should NOT trigger another chain (prevent infinite loops)

export const fireChainOnHit = (
  enemy: Enemy,
  damage: number,
  context: SkillContext
) => {
  const bounceRadius = calculateSkillValue(
    SKILL_BASE_VALUES.FIRE_CHAIN_RADIUS,
    "fire_chain_radius_upgrade",
    context.purchases
  );
  const bounceDamagePercent = SKILL_BASE_VALUES.FIRE_CHAIN_DAMAGE;
  const bounceDamage = Math.floor(damage * bounceDamagePercent / 100);

  // Find nearest enemy using squared distance (skip sqrt)
  const radiusSq = bounceRadius * bounceRadius;
  let nearestEnemy: Enemy | null = null;
  let nearestDistSq = Infinity;

  for (const e of context.enemies) {
    if (e.id === enemy.id || e.health <= 0) continue;
    const dx = e.x - enemy.x;
    const dy = e.y - enemy.y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= radiusSq && distSq < nearestDistSq) {
      nearestDistSq = distSq;
      nearestEnemy = e;
    }
  }

  if (nearestEnemy) {
    // Create a real arrow from hit enemy to bounce target
    // Arrow should NOT carry onHitEffects to prevent chain loops
    const arrow = createArrow(
      enemy.x + 10,    // from hit enemy position
      enemy.y + 15,
      nearestEnemy.x + 10,
      nearestEnemy.y + 15,
      Date.now(),
      "fire",
      nearestEnemy.id,
      []  // empty onHitEffects — no further chaining
    );
    // Override arrow damage somehow — need to pass bounce damage
    // Option: add a damageOverride field to Arrow, or create the arrow
    // and track predicted damage at bounceDamage instead of full damage
    context.arrows.push(arrow);

    // Update predicted damage
    const current = context.predictedArrowDamage.get(nearestEnemy.id) || 0;
    context.predictedArrowDamage.set(nearestEnemy.id, current + bounceDamage);
  }
};
```

**Design decision — bounce arrow damage:**
The arrow system calculates damage from `element.baseStats.damage` at impact time, not from a value stored on the arrow. For bounce arrows to deal reduced damage, we need one of:
- (a) Add `damageOverride?: number` to the Arrow interface — cleanest
- (b) Create a separate "bounce damage" tracking — complex
- Recommend (a): add `damageOverride` to Arrow, check it in `processArrowImpacts`

**New values in `SKILL_BASE_VALUES`:**
```typescript
FIRE_CHAIN_RADIUS: 80,       // pixels, bounce search radius
FIRE_CHAIN_DAMAGE: 50,        // percent of original damage
```

**New upgrades in `allUpgrades`:**
- `fire_chain_radius_upgrade` — +10 bounce radius per purchase, cost 1000

**Files to modify:**
- `src/data/skillEffects/fireChainOnHit.ts` — new file
- `src/data/skillEffects/index.ts` — update exports
- `src/data/allSkills.ts` — update `fire_burn` → `fire_chain` skill definition
- `src/data/upgrades.ts` — replace burn upgrade with chain radius upgrade
- `src/types/GameState.ts` — add `damageOverride?: number` to Arrow interface
- `src/utils/gameLogic/arrow.ts:170-171` — use `arrow.damageOverride ?? element.baseStats.damage` for damage calc

**Acceptance criteria:**
- [ ] Fire arrows spawn a bounce arrow projectile to nearest enemy within 80px
- [ ] Bounce arrow is a real arrow that flies visually from enemy to enemy
- [ ] Bounce arrow deals 50% of original damage
- [ ] Bounce arrow does NOT trigger further chains (no infinite loops)
- [ ] Bounce arrow has `damageOverride` set, processed correctly in `processArrowImpacts`
- [ ] Bounce target must be alive (health > 0)
- [ ] Distance comparison uses squared distance (no sqrt)

---

## Phase 3: Implement Flame Burst (L35)

**New file: `src/data/skillEffects/flameBurstOnAttack.ts`**

Active skill (onAttack with cooldown). Fires damage in a cone toward the enemy path. Cone range is HALF the defender's range. Cone opens toward the right (toward enemies).

**Implementation:**

```typescript
// Cone detection:
// - Origin: mage position
// - Direction: toward enemies (positive X)
// - Angle: ~60 degrees total (30 degrees each side of center)
// - Range: defender.range / 2
// - Base of cone is curved (arc) to match range at different angles (nice-to-have)
//
// For each enemy:
//   1. Calculate angle from mage to enemy
//   2. Check angle is within cone spread
//   3. Check distance is within half range (use squared distance)

const coneAngle = Math.PI / 3;  // 60 degrees
const halfCone = coneAngle / 2;
const maxRange = defender.range / 2;
const maxRangeSq = maxRange * maxRange;

for (const enemy of context.enemies) {
  const dx = enemy.x - defender.x;
  const dy = enemy.y - defender.y;
  const distSq = dx * dx + dy * dy;

  if (distSq > maxRangeSq) continue;

  // Angle from mage to enemy (0 = right/toward enemies)
  const angle = Math.atan2(dy, dx);
  if (Math.abs(angle) <= halfCone) {
    // Enemy is in cone — apply damage
    enemy.health = Math.max(0, enemy.health - currentDamage);
    context.bonusDamage.push({ ... });
  }
}
```

**Visual effect — new ConeEffect:**
- New interface `ConeEffect` (origin, angle, range, startTime, duration)
- New component `src/components/ConeEffect.tsx`
- Render as red semi-transparent cone (CSS/SVG)
- Nice-to-have: curved base to match range arc

**Files to modify:**
- `src/data/skillEffects/flameBurstOnAttack.ts` — new file
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `fire_burn_stacking` shell → `fire_flame_burst`
- `src/types/GameState.ts` — add `ConeEffect` interface
- `src/components/ConeEffect.tsx` — new visual component
- `src/components/GameArea.tsx` — render cone effects, clean up expired ones
- Add `FIRE_FLAME_BURST_COOLDOWN` and `FIRE_FLAME_BURST_RANGE_MULT` to `SKILL_BASE_VALUES`

**Acceptance criteria:**
- [ ] Flame Burst hits all enemies in a ~60-degree cone from the mage
- [ ] Cone range is HALF the defender's range
- [ ] Damage is mage's current base damage to each enemy hit
- [ ] Has a cooldown (e.g. 15s)
- [ ] Visual: red semi-transparent cone effect
- [ ] Damage numbers shown on all hit enemies

---

## Phase 4: Implement Shatter (Fire+Ice L25)

**New file: `src/data/skillEffects/shatterOnEnemyDeath.ts`**

When a frozen enemy dies, it explodes and FREEZES all nearby enemies (replicating Permafrost's freeze effect).

**Implementation:**

- Uses the `onEnemyDeath` skill hook (exists in Skill interface but never wired up)
- Must wire `onEnemyDeath` into kill processing in `processArrowImpacts` or GameArea
- Note: `createSkill` helper may need updating to support `onEnemyDeath` handler — check if it passes through or ignores unknown handlers
- Check if dying enemy was frozen (`slowEffect >= 100`) — if so, trigger shatter
- Find all enemies within radius, apply freeze (`slowEffect: 100, slowEndTime: now + 1000`)
- Visual: ice-colored splash effect

**Critical integration — wiring onEnemyDeath:**
In `processArrowImpacts` (arrow.ts), when `isDead` is true:
```typescript
if (isDead) {
  // Get all purchased skills that have onEnemyDeath handlers
  // Call each handler with the dead enemy and context
  const deathSkills = getAllPurchasedSkillsWithDeathHandlers(purchases);
  deathSkills.forEach(skill => {
    skill.onEnemyDeath(targetEnemy, arrow, skillContext);
  });
}
```

**Files to modify:**
- `src/data/skillEffects/shatterOnEnemyDeath.ts` — new file
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `freezeburn` shell → `shatter` with onEnemyDeath handler
- `src/utils/gameLogic/arrow.ts` — wire up onEnemyDeath in kill processing
- `src/utils/skillUtils.ts` — add helper to get skills with onEnemyDeath handlers

**Acceptance criteria:**
- [ ] When a frozen enemy dies, nearby enemies within radius are frozen for 1s
- [ ] Requires both Fire L25 AND Ice L25 purchased
- [ ] Chain reaction: frozen → dies → freezes neighbors → they die → more freezing
- [ ] Chain depth capped at 3 propagations per initial death (prevent runaway cascades)
- [ ] Shatter kills credit gold and XP to the element that owns the skill (fire/ice)
- [ ] Visual: ice splash effect on death
- [ ] onEnemyDeath hook is properly wired into the game loop

---

## Phase 5: Implement Crit Bounce (Fire+Air L45)

**New file: `src/data/skillEffects/critBounceOnHit.ts`**

When an air attack crits, the hit spawns a bounce arrow to a nearby enemy (reusing chain mechanics).

**Implementation:**
- `onHit` handler that checks if the current hit was a critical
- Need `lastHitWasCrit` flag in SkillContext — set by `airCriticalHitOnHit`, read by `critBounceOnHit`
- If crit: find nearest enemy within radius, spawn a bounce arrow (like fire chain) at 50% crit damage
- Bounce arrow uses `damageOverride` (same as fire chain)
- Bounce arrow must have `onHitEffects: []` — no further chaining (same guard as fire chain)

**Files to modify:**
- `src/data/skillEffects/critBounceOnHit.ts` — new file
- `src/data/skillEffects/airCriticalHitOnHit.ts` — set `context.lastHitWasCrit = true` when crit happens
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `firewave` shell → `crit_bounce`
- `src/types/GameState.ts` — add `lastHitWasCrit?: boolean` to SkillContext

**Acceptance criteria:**
- [ ] When an air attack crits, a bounce arrow spawns to nearest enemy within radius
- [ ] Bounce arrow deals 50% of the crit damage
- [ ] Requires Fire L45 AND Air L45
- [ ] Bounce arrow is a real arrow projectile (same as fire chain)
- [ ] Visual: fire arrow flying from hit enemy to bounce target
