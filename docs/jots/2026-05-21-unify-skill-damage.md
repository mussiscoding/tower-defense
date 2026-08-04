---
date: 2026-05-21
idea: Unify skill damage into a single helper to prevent recurring XP/visual/death-handler bugs
type: extension
extends: skill system, damage pipeline
status: idea
---

# Unify Skill Damage Application

We keep making the same mistakes when adding new skills that deal damage in new ways — forgetting to grant XP, forgetting damage numbers, forgetting to call onEnemyDeath handlers. The damage pipeline has multiple code paths (arrow hits, splash kills, zone ticks, detonations, on-death effects, madness) and each one needs to wire up all the same things. A single `applySkillDamage()` helper would structurally prevent these bugs.

## Rough shape

- `applySkillDamage(enemy, damage, elementType, context)` that handles:
  - `damageEnemy()` call
  - XP grant via `grantElementXP()` (or accumulation for flush)
  - Damage number creation
  - onEnemyDeath handler invocation if the enemy dies
  - Gold popup on death
- `getRandomEnemy(enemies)` targeting utility — currently inlined everywhere, each skill reimplements it differently
- Could also consider `getHighestHPEnemy()`, `getNearestEnemyTo(x, y)` as part of a small targeting utils expansion
- Centralise `onEnemyDeath` invocation — currently called in 3+ places (arrow impacts, splash kills, zone kills). New damage paths forget to call it. Should be part of the unified helper.
- Centralise achievement event tracking — currently scattered between `achievementEvents` on SkillContext (crits, splash counts) and inline checks in GameArea (giant kills, overkills, fast kills). New kill conditions miss achievement triggers.

## Open questions

- Does the flush system (batched damage numbers) need a different entry point, or can the helper detect "zone context" vs "instant context"?
- How many existing damage paths could be migrated to the helper without risky refactoring?
- Should onEnemyDeath handling live inside the helper or be returned as a flag for the caller to handle (since death can trigger slime splitting, achievements, etc.)?
