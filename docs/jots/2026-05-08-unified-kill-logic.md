---
date: 2026-05-08
idea: Refactor duplicated enemy kill logic into a single path
type: extension
extends: game logic / enemy death handling
status: idea
---

# Unified Kill Logic

There are multiple places in the codebase where enemies get killed — arrow impacts, skill effects (fissure, earthquake, tornado, land mines, etc.), and each one duplicates some combination of health check, death handling, XP granting, gold reward, onEnemyDeath skill triggers, and cleanup. This is fragile and means new skills have to remember to do all the right things on kill.

## Rough shape
- Single `killEnemy()` or `processEnemyDeath()` function that handles all post-kill logic
- All damage sources just deal damage, then a unified pass checks for deaths and runs the kill path
- The existing `damageFlush.ts` batched damage system might be a natural place to hook this in

## Open questions
- Does the current damageFlush already handle some of this, or is it purely damage application?
- Which kill paths currently exist and what does each one do/miss?
- Are there any kill sources that intentionally skip parts of the death flow (e.g. no gold, no XP)?
