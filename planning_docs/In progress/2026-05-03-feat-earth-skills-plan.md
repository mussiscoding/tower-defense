---
title: "feat: Earth Skills L5-55"
type: feat
status: active
date: 2026-05-03
---

# Earth Skills L5-55

## Skill Stack

| Level | Skill | Big 5 | Status |
|-------|-------|-------|--------|
| 5 | **Splash** | #1 Hit more | Working |
| 10 | **Smart Targeting** | #1 Hit more | Shell — verify it works |
| 25 | **Vortex** (Earth+Air) | #1 Hit more | Working |
| 35 | **Fissure** | #1 Hit more | NEW (replaces Stone Skin) |
| 55 | **Earthquake** | #1 + #5 Big moment | Redesigned (damage only, NO slow) |

---

## Phase 1: Verify Smart Targeting (L10)

Already implemented in `defender.ts:91-93` — Earth defenders use `findBestSplashEnemy` when `earth_smart_targeting` is purchased. Density scoring exists in `targeting.ts:65-130`.

**Tasks:**
- [ ] Play-test: buy the skill, verify Earth targets clusters instead of nearest
- [ ] Confirm density scoring picks genuinely better targets
- [ ] Check edge case: what happens with 1 enemy (should fall back to nearest)

No code changes expected — just validation.

---

## Phase 2: Implement Fissure (L35)

**New file: `src/data/skillEffects/earthFissureOnAttack.ts`**

Every Xth attack (e.g. every 5th hit), damages all enemies in a horizontal line at the mage's Y position.

**Hit-count tracking, NOT cooldown:**
This must be hits-based, not time-based. Reason: with cooldown-based skills, if enemies are cleared and the cooldown expires, everything fires the moment the first enemy enters range. With hit-counting, the mage has to actually land shots to build up the fissure.

**Visual concept:** Small rocks build up next to the mage with each hit. At 5 rocks, they all disappear and the fissure fires.

**Implementation approach:**
- Track hit count per defender. Options:
  - (a) Add `hitCounts?: Record<string, number>` to Defender interface (skill_id → count)
  - (b) Use `skillCooldowns` map with a negative number convention (hacky, avoid)
  - (c) Add count to the SkillContext and read/write from purchases (persists across sessions — probably not what we want)
  - Recommend (a): `hitCounts` on Defender, reset on fissure trigger
- Fissure is an `onHit` handler (fires every time earth hits), but internally counts and only triggers the line attack every Nth hit
- Line hit detection: all enemies within Y range of defender's Y position (+/- 30px)
- Damage: mage's base damage to each enemy hit
- On trigger: reset hit counter, apply line damage, visual effect

```typescript
// Pseudo-implementation
export const earthFissureOnHit = (
  enemy: Enemy,
  damage: number,
  context: SkillContext
) => {
  const defender = context.currentDefender; // need to pass this through
  const hitsRequired = 5;

  // Increment hit counter
  if (!defender.hitCounts) defender.hitCounts = {};
  const count = (defender.hitCounts["earth_fissure"] || 0) + 1;

  if (count >= hitsRequired) {
    // FIRE FISSURE — horizontal line at defender's Y
    defender.hitCounts["earth_fissure"] = 0;

    const bandHalfHeight = 30; // +/- 30px from defender Y
    for (const e of context.enemies) {
      if (e.health <= 0) continue;
      if (Math.abs(e.y - defender.y) <= bandHalfHeight) {
        e.health = Math.max(0, e.health - damage);
        context.bonusDamage.push({
          amount: damage,
          x: e.x + 10,
          y: e.y - 10,
          elementType: "earth",
        });
      }
    }
    // Create line visual effect
  } else {
    defender.hitCounts["earth_fissure"] = count;
  }
};
```

**Design issue — defender access in onHit:**
Currently `onHit` signature is `(enemy, damage, context)` — no defender reference. Options:
- (a) Add `currentDefender?: Defender` to SkillContext — set before calling onHit in arrow processing
- (b) Change to `onHit` handler passing defender — breaks existing signature
- Recommend (a): add to SkillContext, minimal disruption

**Visual — rock buildup:**
- Track count visually: show 0-4 small rock sprites next to the Earth mage
- On fissure trigger: rocks disappear, horizontal line effect appears
- New component `src/components/FissureEffect.tsx` — horizontal line visual
- Rock indicators could be rendered in the Defender component based on hitCounts

**Files to modify:**
- `src/data/skillEffects/earthFissureOnHit.ts` — new file (note: onHit, not onAttack)
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `earth_stone_skin` shell → `earth_fissure` with onHit handler. Note: an old L75 `earth_fissure` shell may exist — remove it to avoid duplicate IDs
- `src/types/GameState.ts` — add `hitCounts?: Record<string, number>` to Defender interface
- `src/types/GameState.ts` — add `currentDefender?: Defender` to SkillContext
- `src/utils/gameLogic/arrow.ts` — set `skillContext.currentDefender` before calling onHit effects
- `src/components/FissureEffect.tsx` — new horizontal line visual component
- `src/components/GameArea.tsx` — render fissure effects
- `src/components/Defender.tsx` — render rock buildup indicator (0-4 rocks)

**Acceptance criteria:**
- [ ] Every 5th earth hit triggers a fissure
- [ ] Fissure damages all enemies in a horizontal band at mage's Y (+/- 30px)
- [ ] Hit-count based, NOT cooldown (mage must actually attack to build up)
- [ ] Visual: small rocks build up next to mage (0-4), disappear on fissure
- [ ] Visual: horizontal line effect when fissure fires
- [ ] Counter resets after fissure fires
- [ ] Damage is mage's base damage per enemy hit

---

## Phase 3: Implement Earthquake (L55)

**New file: `src/data/skillEffects/earthEarthquakeOnAttack.ts`**

Active skill with long cooldown. Damages ALL enemies on the map. Pure AoE damage — NO slow (ice is the slow element).

**Implementation:**

```typescript
export const earthEarthquakeOnAttack = (
  _defender: Defender,
  _target: Enemy,
  context: SkillContext
) => {
  const element = context.elements["earth"];
  const damage = element?.baseStats.damage || 15;

  for (const enemy of context.enemies) {
    if (enemy.health <= 0) continue;
    enemy.health = Math.max(0, enemy.health - damage);
    context.bonusDamage.push({
      amount: damage,
      x: enemy.x + 10,
      y: enemy.y - 10,
      elementType: "earth",
    });
  }
};
```

**Visual:** Screen shake or brown flash overlay. Could reuse splash effects or create a full-screen overlay.

**Files to modify:**
- `src/data/skillEffects/earthEarthquakeOnAttack.ts` — new file
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `earth_earthquake` shell with onAttack handler, add cooldown
- Add `EARTH_EARTHQUAKE_COOLDOWN` to `SKILL_BASE_VALUES` (30s+)

**Acceptance criteria:**
- [ ] Earthquake damages ALL enemies on map
- [ ] NO slow effect (pure damage)
- [ ] Damage is mage's base damage per enemy
- [ ] Long cooldown (30s+)
- [ ] Earthquake kills credit gold and XP to earth element
- [ ] Visual feedback (screen shake, damage numbers on all enemies)
- [ ] Damage numbers appear on every hit enemy
