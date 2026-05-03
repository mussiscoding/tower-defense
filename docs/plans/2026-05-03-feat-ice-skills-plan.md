---
title: "feat: Ice Skills L5-55"
type: feat
status: active
date: 2026-05-03
---

# Ice Skills L5-55

## Skill Stack

| Level | Skill | Big 5 | Status |
|-------|-------|-------|--------|
| 5 | **Slow** | #4 Buy time | Working |
| 10 | **Permafrost** | #4 Buy time | Working |
| 25 | **Shatter** (Fire+Ice) | #1 + #4 | In Fire plan |
| 35 | **Snow Bank** | #4 Buy time | NEW |
| 45 | **Blizzard** (Ice+Earth) | #1 + #4 | NEW |
| 55 | **Absolute Zero** | #5 Big moment | NEW |

---

## Phase 1: Implement Snow Bank (L35)

**New file: `src/data/skillEffects/iceSnowBankOnAttack.ts`**

Active skill with cooldown. Creates a vertical wall across the map that slows + damages all enemies passing through it.

**New data type:**
```typescript
interface SnowBankData {
  id: string;
  x: number;           // X position of the vertical line center
  width: number;        // thickness of the wall (e.g. 40px)
  startTime: number;
  duration: number;     // how long it persists (e.g. 5s)
  slowEffect: number;   // slow percentage while inside
  damagePerTick: number; // damage per game tick (50ms)
}
```

**Implementation:**
- `onAttack` handler with cooldown (~20s)
- Place wall at strategic X position (e.g. middle of map, or X position of densest enemy cluster)
- Add `snowBanks: SnowBankData[]` to GameState entities
- Game loop processing: each tick, for enemies whose X is within `snowBank.x +/- snowBank.width/2`:
  - Apply slow effect
  - Apply damage per tick
- Duration: ~5s

**Game loop integration (GameArea.tsx):**
```typescript
// Process snow banks — after moving enemies, before defender attacks
state.entities.snowBanks = state.entities.snowBanks.filter(
  sb => now < sb.startTime + sb.duration
);
for (const sb of state.entities.snowBanks) {
  for (const enemy of enemies) {
    if (enemy.x >= sb.x - sb.width / 2 && enemy.x <= sb.x + sb.width / 2) {
      enemy.slowEffect = Math.max(enemy.slowEffect || 0, sb.slowEffect);
      enemy.slowEndTime = Math.max(enemy.slowEndTime || 0, now + 200);
      enemy.health = Math.max(0, enemy.health - sb.damagePerTick);
    }
  }
}
```

**Visual:** Vertical translucent blue/white rectangle spanning the full map height.

**Files to modify:**
- `src/data/skillEffects/iceSnowBankOnAttack.ts` — new file
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `ice_damage_upgrade` shell → `ice_snow_bank`
- `src/types/GameState.ts` — add `SnowBankData` interface
- `src/types/GameStateSlices.ts` — add `snowBanks` to entities slice
- `src/utils/initialState.ts` — initialize `snowBanks: []`
- `src/components/GameArea.tsx` — add snow bank processing + render
- `src/components/SnowBankEffect.tsx` — new visual component
- `src/utils/saveSystem.ts` — don't persist (transient) or initialize empty on load

**Acceptance criteria:**
- [ ] Snow Bank creates a vertical wall spanning map height
- [ ] Enemies inside are slowed AND take damage each tick
- [ ] Wall persists for ~5s
- [ ] Cooldown ~20s
- [ ] Max 1 Snow Bank active at a time (new one replaces old)
- [ ] Zone kills credit gold and XP to ice element
- [ ] Visual: translucent blue/white vertical bar
- [ ] Wall placed at strategic position (middle of map or enemy cluster)

---

## Phase 2: Implement Blizzard (Ice+Earth L45)

**New file: `src/data/skillEffects/blizzardOnAttack.ts`**

Active skill with cooldown. Places a circular slow + damage zone on the map, NOT on the enemy front line — placed mid-map or behind.

**Implementation:**
- Reuse `SnowBankData` pattern but circular — or create a generic `DamageZoneData`:
  ```typescript
  interface DamageZoneData {
    id: string;
    x: number;
    y: number;
    radius: number;
    startTime: number;
    duration: number;
    slowEffect: number;
    damagePerTick: number;
    type: "blizzard" | "snowbank"; // for visual rendering
  }
  ```
- Consider merging Snow Bank and Blizzard into one `DamageZoneData` type with shape variants
- Place at a random position behind the front enemy's X (i.e. X > frontmost enemy's X). Random Y within map bounds. The only rule is "don't land it on the front enemy like a normal arrow."
- Duration: 5-8s, cooldown: 25-30s

**Game loop integration:** Same pattern as Snow Bank but with circular distance check (use squared distance).

**Visual:** Circular blizzard effect — swirling ice/snow particles.

**Files to modify:**
- `src/data/skillEffects/blizzardOnAttack.ts` — new file
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `blizzard` shell with onAttack handler
- Possibly refactor Snow Bank + Blizzard into shared `DamageZoneData` type
- `src/components/BlizzardEffect.tsx` — new visual component
- `src/components/GameArea.tsx` — process blizzard zones (if not already handled by shared zone system)

**Acceptance criteria:**
- [ ] Blizzard creates a circular zone that slows + damages enemies inside
- [ ] Zone is NOT placed on the front enemy — random position behind frontmost enemy X
- [ ] Requires Ice L45 AND Earth L45
- [ ] Duration ~5-8s, cooldown ~25-30s
- [ ] Max 1 Blizzard active at a time (new one replaces old)
- [ ] Zone kills credit gold and XP to ice element
- [ ] Visual: circular blizzard effect

---

## Phase 3: Implement Absolute Zero (L55)

**New file: `src/data/skillEffects/iceAbsoluteZeroOnAttack.ts`**

Active skill with long cooldown. Freezes ALL enemies on the map for 1-2 seconds.

**Implementation:**
- `onAttack` handler with long cooldown (45-60s)
- Iterate all `context.enemies`, apply freeze
- Reuse existing freeze mechanic: `slowEffect: 100, slowEndTime: now + 1500`
- A 100% slow = frozen (enemies don't move, same as Permafrost)

```typescript
export const iceAbsoluteZeroOnAttack = (
  _defender: Defender,
  _target: Enemy,
  context: SkillContext
) => {
  const freezeDuration = 1500; // 1.5 seconds
  const now = Date.now();

  for (const enemy of context.enemies) {
    if (enemy.health <= 0) continue;
    enemy.slowEffect = 100;
    enemy.slowEndTime = now + freezeDuration;
  }
};
```

**Visual:** Screen-wide ice flash, all enemies get ice block overlay (if Permafrost already has one).

**Files to modify:**
- `src/data/skillEffects/iceAbsoluteZeroOnAttack.ts` — new file
- `src/data/skillEffects/index.ts` — add export
- `src/data/allSkills.ts` — update `ice_critical_vulnerability` shell → `ice_absolute_zero`
- Add `ICE_ABSOLUTE_ZERO_COOLDOWN` to `SKILL_BASE_VALUES` (45-60s)

**Acceptance criteria:**
- [ ] Absolute Zero freezes ALL enemies on map for 1.5s
- [ ] Long cooldown (45-60s)
- [ ] Enemies visually frozen (ice block overlay)
- [ ] Enemies resume normal movement after freeze ends
- [ ] Uses existing slow/freeze mechanic (slowEffect: 100)
