# Claude Reference Docs

## Goal
Create curated reference docs so Claude can quickly understand each game system without re-reading all the code. Keep them up to date as we make changes.

## Documents to Create (in `docs/claude/`)

1. **design-philosophy.md** - Cross-cutting design principles: scaling expectations, "player must feel it" rule, cost/income ratios, achievement tier pattern, visual feedback guidelines. Consolidates existing memory notes.

2. **skills.md** - How skills are defined (allSkills.ts, skillEffects/), handler signatures (onAttack, onHit, onEnemyDeath, onGlobalCast, onIdle, canCast), cooldown mechanics (global vs per-defender), how to add a new skill end-to-end. Header: "Also read: design-philosophy.md"

3. **damage-pipeline.md** - Flow from defender attack -> arrow creation -> flight -> impact -> damage flush. Predicted damage tracking. Star multiplier application. XP granting. Header: "Also read: design-philosophy.md"

4. **state-architecture.md** - The 4 slices (Core, Entity, Tracking, Visual), what lives where, ref-based pattern, how to add new entity types.

5. **enemies.md** - Types, spawning (waveGenerator.ts), movement, health, death flow, difficulty scaling.

6. **upgrades-and-shop.md** - How upgrades are defined, cost formulas, how they apply to stats. Shop items. Header: "Also read: design-philosophy.md"

7. **star-system.md** - Star/tier progression, merge costs, damage multiplier math, how stars affect stat recalculation.

8. **visual-effects.md** - How ephemeral effects work (popups, animations, splashes, cones, AOE zones). The effect component pattern.

9. **save-system.md** - What serializes, what doesn't, Map/Set conversion, common pitfalls when adding new state.

## Each Doc Includes
- **Covers:** list of files/directories it describes
- **Also read:** pointer to related docs (especially design-philosophy.md)
- Key types and where they live
- The flow / call chain
- Invariants that must hold
- "Don't do this" section for known mistakes

## CLAUDE.md Updates
Add a "Reference Docs" section with the rule:
> Before modifying a system, read its reference doc in `docs/claude/`. After finishing, update the doc if anything changed.

Include an index mapping areas to docs so it's clear which to read.

## `/update-docs` Skill
A skill that audits all `docs/claude/` files against the current codebase. For periodic catch-up sweeps to find drift between docs and code.

## Order of Work
1. Create `docs/claude/` directory
2. Write all 9 documents
3. Update CLAUDE.md with reference docs section
4. Create the `/update-docs` skill
5. Clean up memory files that are now covered by the docs
