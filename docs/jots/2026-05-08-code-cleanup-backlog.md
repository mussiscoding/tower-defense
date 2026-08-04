---
date: 2026-05-08
idea: Pre-existing code patterns worth cleaning up
type: extension
extends: codebase quality
status: idea
---

# Code Cleanup Backlog

Two patterns flagged during the upgrade system review that aren't urgent but would be nice to tidy up at some point.

## Pre-existing reuse issues
Flagged by code review agents — none introduced by recent work, all pre-existing:
- **Duplicate ID generators** — `generateArrowId`, `generateSplashEffectId`, `generateLandMineId`, `generateDefenderId` etc. all do the same `{prefix}_{Date.now()}_{random}` pattern. Could be one shared `generateId(prefix)` helper.
- **Random alive enemy boilerplate** — 5 global-cast skill effects repeat identical "filter alive, pick random, offset +10/+15" code. Could be a `pickRandomAliveEnemy()` utility.
- **`Math.sqrt` + `Math.pow` for radius** — `earthSplashOnHit.ts` and `vortexGlobalCast.ts` use sqrt when the rest of the codebase uses squared-distance comparisons (faster, no sqrt).
- **Enemy center offsets (+10, +15)** — magic numbers repeated across 13+ files with no named constant.
- **Bounce arrows rebuild `onHitEffects`** — `fireChainOnHit.ts` re-queries `getActiveSkillsForElement` instead of inheriting from parent arrow's `onHitEffects`.
- **Inline SplashEffect in shatter** — `shatterOnEnemyDeath.ts` constructs a raw object instead of using `createSplashEffect()`.

## Stringly-typed purchase checks
`context.purchases["fire_chain_reaction"]` and similar raw string lookups have no typo protection. A `SKILL_IDS` const object (like `SKILL_BASE_VALUES`) would catch typos at compile time. Proven risky — we just renamed `fire_chain_recursive` to `fire_chain_reaction` and any missed reference would silently fail.

## Open questions
- Is the stringly-typed thing worth fixing across the whole codebase or just living with?
- Are there enough duration upgrades coming that the ms/s pattern needs a convention?
