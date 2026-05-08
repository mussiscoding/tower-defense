---
title: Guardian Enemies
type: feat
status: active
date: 2026-05-08
brainstorm: docs/brainstorms/2026-05-08-guardian-enemies-brainstorm.md
---

# Guardian Enemies

Boss-like enemies that spawn as a bonus wave when the player pushes difficulty to a new multiple of 5 for the first time. Pure HP sponges with 2x wave budget HP, rendered at 4x scale using the goblin sprite.

## Acceptance Criteria

- [ ] Guardian spawns when difficulty reaches a new multiple of 5 (5, 10, 15, 20...) that hasn't been defeated yet
- [ ] Milestone is only recorded when the guardian is killed, NOT on spawn
- [ ] If guardian reaches the castle (not killed), it is NOT recorded — player must fight it again next time they reach that difficulty
- [ ] Guardian has HP = 2x the wave budget at that difficulty level
- [ ] Guardian uses giant sprite scaled up to 4x — existing HP bar/text renders automatically
- [ ] Guardian moves at 0.8 speed
- [ ] Guardian deals standard castle damage (5 HP, same as all enemies)
- [ ] Gold reward is proportional to HP (existing formula, no special logic)
- [ ] Defeated milestones are persisted across saves
- [ ] Guardian-specific achievements unlock on kills

## Implementation

### 1. Add `"guardian"` enemy type

**`src/types/GameState.ts:3`** — Add `"guardian"` to the `EnemyType` union.

Add an optional `guardianMilestone?: number` field to the `Enemy` interface — stores which difficulty level this guardian represents (e.g., 5, 10, 15). Used on death to record the defeated milestone.

### 2. Track guardian milestones in CoreState

**`src/types/GameStateSlices.ts`** — Add to `CoreState`:
- `guardianMilestonesDefeated: number[]` — which multiples of 5 have triggered a guardian
- `totalGuardiansKilled: number` — for achievements

**`src/utils/initialState.ts`** — Add defaults: `guardianMilestonesDefeated: []`, `totalGuardiansKilled: 0`

**`src/utils/saveSystem.ts`** — Add migration fallbacks following existing `parsed.core?.field ?? default` pattern.

### 3. Spawn guardian on difficulty change

**`src/App.tsx:47`** — In `handleDifficultyChange`, after updating difficulty:
1. Check all multiples of 5 between old and new difficulty (inclusive of new)
2. For each milestone: skip if already in `guardianMilestonesDefeated` OR if a guardian with that `guardianMilestone` already exists in `enemies`/`pendingEnemies`
3. For each remaining milestone: create a guardian enemy via `createEnemy()` with:
   - HP = `2 * Math.floor(WAVE_BASE_HP * Math.pow(WAVE_GROWTH_RATE, milestone - 1))` (use the milestone's difficulty, not the final difficulty)
   - Speed = 0.8
   - `enemyType: "guardian"` (do NOT set `isGiant: true` — guardians are their own type)
   - Position: right edge, random Y
   - `spawnTime: Date.now()` (immediate)
4. Push to `stateRef.current.entities.pendingEnemies`
5. Do NOT record milestone here — only record on kill

### 4. Render guardian with scaled sprite

**`src/components/Enemy.tsx:31`** — Add `guardian: 4` to `scaleMap`. No HP bar work needed — all enemies already render health bars and HP text (lines 53-65).

**`src/components/EnemySprite.tsx`** — Add `case "guardian"` that reuses the goblin sprite frames (same visual, just bigger via scale).

### 5. Track guardian kills

**`src/components/GameArea.tsx`** — Guardian kill tracking must go in ALL THREE kill paths:
- **Arrow kills** (line 332, `killedEnemies.forEach`): check `enemy.enemyType === "guardian"`
- **Splash/AOE kills** (line 376, `splashKilled.forEach`): catches all direct health mutation kills (AOE zones, tornados, snow banks, land mines, earthquake, skill effects)
- **Click kills** (line 520, `isDead` check): player clicking enemies to death

In all three paths, when a guardian is killed:
  - Add `enemy.guardianMilestone` to `state.core.guardianMilestonesDefeated`
  - Increment `state.core.totalGuardiansKilled`
  - Trigger guardian achievement checks

### 6. Add achievements

**`src/data/achievements.ts`** — Add guardian achievements:
- `guardian_first` — "Guardian Slayer" — Kill your first guardian (event-based, triggered on first guardian kill)
- `guardian_killer_5` — "Guardian Hunter" — Kill 5 guardians (state-based, checks `totalGuardiansKilled >= 5`)
- `guardian_killer_10` — "Guardian Bane" — Kill 10 guardians (state-based)

Use tieredGroup `"guardian_kills"` following existing achievement patterns.

## Key Files

| File | Change |
|------|--------|
| `src/types/GameState.ts` | Add `"guardian"` to EnemyType |
| `src/types/GameStateSlices.ts` | Add milestone + kill tracking to CoreState |
| `src/utils/initialState.ts` | Defaults for new fields |
| `src/utils/saveSystem.ts` | Migration fallbacks |
| `src/App.tsx` | Guardian spawn logic in difficulty handler |
| `src/utils/gameLogic/enemy.ts` | Guardian-aware createEnemy if needed |
| `src/components/Enemy.tsx` | Scale map entry |
| `src/components/EnemySprite.tsx` | Guardian sprite case |
| `src/data/achievements.ts` | Guardian achievements |
| `src/components/GameArea.tsx` | Guardian kill tracking |

## Notes

- Guardian gold is naturally large (~wave budget) since `goldValue = ceil(health/2)`
- Lightning bolt (5x damage multiplier) doesn't need special treatment
- No special abilities for v1 — pure HP sponge
- Speed 0.8 is arbitrary, tune after testing
- HP multiplier (2x wave budget) may need tuning — start here and adjust
