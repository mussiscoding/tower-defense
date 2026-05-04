---
title: "feat: Skill Redesign L5-55"
type: feat
status: active
date: 2026-05-03
---

# Skill Redesign L5-55 — Master Plan

## Overview

Redesign and implement all element skills from Level 5 to Level 55, plus dual-element synergies at L25 and L45. This master plan links to 4 per-element plans for detailed implementation.

See `planning_docs/In progress/skill-redesign-brainstorm.md` for full design rationale and `planning_docs/In progress/ability-design-matrix.md` for the ability design matrix.

## Core Design Principle

Every skill must do one of the Big 5:
1. Hit more enemies (AoE, splash, chain, bounce)
2. Hit faster (attack speed, more mages, more arrows)
3. Change the hit-to-kill breakpoint (enough extra damage to save a whole hit)
4. Buy more time (slow, freeze, knockback)
5. Big cooldown moments (nukes, clears, map-wide effects)

A little extra damage is never the answer.

## Implementation Order

1. **Fire element plan** — biggest change (burn removal + chain rewrite), do first
2. **Earth element plan** — mostly implementing existing shells, lower risk
3. **Ice element plan** — new mechanics (Snow Bank, Absolute Zero)
4. **Air element plan** — new mechanics (Tornado) + passive buff system

Dual-element synergies are included in the plan of whichever element is listed first:
- Shatter (Fire+Ice) → Fire plan
- Crit Bounce (Fire+Air) → Fire plan
- Blizzard (Ice+Earth) → Ice plan
- Vortex (Earth+Air) → already working

## Per-Element Plans

- `docs/plans/2026-05-03-feat-fire-skills-plan.md`
- `docs/plans/2026-05-03-feat-earth-skills-plan.md`
- `docs/plans/2026-05-03-feat-ice-skills-plan.md`
- `docs/plans/2026-05-03-feat-air-skills-plan.md`

## Cross-Cutting Concerns

### Save System Migration

Not needed — this is a solo local dev project. Old saves can just be reset.

### Shell Removal (After All Elements Done)

Remove all skill shells beyond L55 scope (L65, L75, L85) from `allSkills.ts`:
- `fire_bonus_1`, `fire_bonus_2`
- `ice_bonus_1`, `ice_bonus_2`
- `earth_fissure` (old L75 version), `earth_fragment_explosion` (L85)
- `air_bonus_1`, `air_bonus_2`
- `disco_inferno` (L65), `icy_wind` (L65)

### Performance Note

For distance comparisons where we only need "closer/farther" (not actual distance), use squared distance or Manhattan distance — skip the sqrt:
```typescript
// Instead of: Math.sqrt(dx*dx + dy*dy) <= radius
// Use: dx*dx + dy*dy <= radius*radius
const dx = e.x - enemy.x;
const dy = e.y - enemy.y;
if (dx * dx + dy * dy <= radiusSquared) { ... }
```

### Shop Integration

Skills appear automatically in the Skills Row UI (Mages component) from `allSkills.ts`. No separate shop entry is needed — updating the skill definition is sufficient.

## References

- Brainstorm: `planning_docs/In progress/skill-redesign-brainstorm.md`
- Design matrix: `planning_docs/In progress/ability-design-matrix.md`
- Existing skill patterns: `src/data/skillEffects/vortexOnAttack.ts` (best reference for complex active skills)
- Arrow/hit processing: `src/utils/gameLogic/arrow.ts:96-327`
- Defender attack flow: `src/utils/gameLogic/defender.ts:57-241`
- Game loop: `src/components/GameArea.tsx:70-270`
- Skill types: `src/types/GameState.ts:263-287`
- Completed vortex plan: `planning_docs/Completed/vortex-skill-implementation-plan.md`
