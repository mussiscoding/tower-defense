---
title: Castle Health & Enemy Damage Rework
type: feat
status: active
date: 2026-05-11
brainstorm: docs/brainstorms/2026-05-11-castle-health-brainstorm.md
---

# Castle Health & Enemy Damage Rework

## Overview

Enemies deal damage equal to their remaining HP when they reach the castle (replacing flat 5 damage). Castle starts at 500 HP with a purchasable Max HP upgrade in the General shop that scales exponentially.

## Problem Statement

Currently every enemy deals a flat 5 damage regardless of how much HP it has left. A full-health giant and a nearly-dead goblin hurt the same. This makes partial damage on leaking enemies feel pointless and removes strategic depth from castle defense.

## Proposed Solution

Three changes:
1. **Enemy damage = remaining HP** — weakening enemies on the way matters
2. **Starting HP: 500** — forgiving early game (wave 1 total HP is ~50, so a full leak = 10% of castle)
3. **Max HP upgrade** — exponential scaling in General shop, creating offense vs defense gold tension

## Implementation Steps

### Step 1: Add `maxCastleHealth` to state

**Files:** `GameStateSlices.ts`, `initialState.ts`, `gameState.ts`, `saveSystem.ts`

- Add `maxCastleHealth: number` to `CoreState` interface
- Set initial values: `castleHealth: 500`, `maxCastleHealth: 500`
- In `saveSystem.ts` load function: `maxCastleHealth: parsed.core?.maxCastleHealth ?? 500`
- In `gameState.ts` default core: `maxCastleHealth: 500`

### Step 2: Change `damageCastle()` to use remaining HP

**File:** `src/utils/gameLogic/enemy.ts` (line 104)

Change:
```typescript
const damage = enemiesAtCastle.length * 5;
```
To:
```typescript
const damage = enemiesAtCastle.reduce((sum, enemy) => sum + enemy.health, 0);
```

### Step 3: Update castle reset on destruction

**File:** `src/components/GameArea.tsx` (line 417)

Change:
```typescript
state.core.castleHealth = 100;
```
To:
```typescript
state.core.castleHealth = state.core.maxCastleHealth;
```

### Step 4: Update castle health display

**File:** `src/components/GameHeader.tsx` (line 51)

Change:
```typescript
<span className="stat-value">{core.castleHealth}/100</span>
```
To:
```typescript
<span className="stat-value">{formatNumber(core.castleHealth)}/{formatNumber(core.maxCastleHealth)}</span>
```

### Step 5: Add Max HP upgrade

**File:** `src/data/upgrades.ts`

Create a new castle HP upgrade (separate from the skill-based `createUpgrade` helper since it has no `prerequisiteSkill`):

```typescript
export const castleMaxHpUpgrade: UpgradeShopItem = {
  id: "castle_max_hp",
  name: "Fortify Castle",
  description: "5x castle max HP",
  shortName: "5x HP",
  cost: 500,
  type: "upgrade",
  costScalingFactor: 5,
  effect: (state: GameState) => {
    const oldMax = state.core.maxCastleHealth;
    state.core.maxCastleHealth *= 5;
    state.core.castleHealth += state.core.maxCastleHealth - oldMax; // heal by the amount gained
    state.core.purchases = {
      ...state.core.purchases,
      castle_max_hp: (state.core.purchases.castle_max_hp || 0) + 1,
    };
    return state;
  },
};
```

**Scaling analysis:**
- Enemy wave HP: `50 x 1.365^(d-1)`
- Gold per wave: `~waveHP / 2`
- Castle HP per purchase: `500 x 5^n` (500, 2.5K, 12.5K, 62.5K...)
- Cost per purchase: `500 x 5^n` (500, 2.5K, 12.5K, 62.5K...)

Both castle HP and cost scale at 5x per purchase — same rate as gold income growth. Every upgrade costs ~16-20 waves of income regardless of difficulty. Each purchase covers ~5 difficulty levels so the player isn't spamming upgrades constantly.

**Why base cost 500:** At difficulty 1, gold income is ~25/wave. First upgrade costs ~20 waves. Not urgent (500 HP is plenty early) but accessible.

### Step 6: Add upgrade to General shop UI

**File:** `src/components/Mages.tsx` (in the `selectedElement === "general"` block, ~line 141)

Add the castle HP upgrade below the Empower Click item. Follow the same pattern: calculate cost, check affordability, render shop item with name/cost/description.

Show current and next max HP in the description: e.g., "Double castle max HP (1000 → 2000)"

### Step 7: Wire up purchase handler

**File:** `src/components/GameSidebar.tsx`

Add castle_max_hp to the purchase handler, similar to empower_click. The upgrade's `effect` function handles the state mutation, but we need to:
- Deduct gold
- Track totalGoldSpent
- Call the effect
- Cap `castleHealth` to not exceed `maxCastleHealth`
- Trigger render

### Step 8: Export from shopItems.ts

**File:** `src/data/shopItems.ts`

Add `castleMaxHpUpgrade` to exports so it's available to the General shop section.

## Acceptance Criteria

- [ ] Enemies deal their remaining HP as damage when reaching the castle
- [ ] Castle starts at 500 HP (new games)
- [ ] Existing saves load with maxCastleHealth defaulting to 500
- [ ] Header shows `castleHealth / maxCastleHealth` with formatNumber
- [ ] "Fortify Castle" upgrade available in General shop
- [ ] Each purchase 5x max HP and heals by the gained amount
- [ ] Cost scales 5x per purchase (500, 2.5K, 12.5K, 62.5K...)
- [ ] Castle resets to maxCastleHealth on destruction (not hardcoded 100)
- [ ] Gold penalty (50%) still applies on destruction

## References

- Brainstorm: `docs/brainstorms/2026-05-11-castle-health-brainstorm.md`
- Previous planning: `planning_docs/To do/2026-05-02-enemy-damage-castle-health.md`
- `damageCastle()`: `src/utils/gameLogic/enemy.ts:97-118`
- Castle reset: `src/components/GameArea.tsx:415-437`
- General shop: `src/components/Mages.tsx:141-170`
- Upgrade system: `src/data/upgrades.ts`
- Cost formula: `src/data/shopItems.ts:6-14`
