# Guardian Enemies Brainstorm

**Date:** 2026-05-08
**Status:** Ready for planning
**Prior art:** [docs/ideas/2026-05-08-guardian-enemies.md](../ideas/2026-05-08-guardian-enemies.md)

## What We're Building

A guardian enemy that spawns as a bonus wave whenever the player pushes difficulty to a new multiple of 5 (5, 10, 15, 20...) for the first time. Guardians are pure HP sponges — no special abilities — with massive health pools that make single-target, high-damage skills feel valuable. They're visually distinct: a scaled-up enemy sprite with a visible health bar.

## Why This Approach

- **Enemy variety is low** — guardians add a visually distinct, memorable enemy without needing complex new mechanics
- **High-damage skills feel pointless** — even giants die in ~5 hits from 8 mages. Guardians with 2x wave HP create a target that actually survives sustained fire
- **Simple to implement** — reuses existing enemy infrastructure, just scaled up. No new AI, no special abilities, no gating mechanics
- **Bonus wave avoids difficulty cliffs** — guardian doesn't replace a normal wave, so difficulty progression stays smooth. If the guardian is too hard, normal waves still flow normally

## Key Decisions

| Decision | Choice | Rationale |
|----------|--------|-----------|
| Wave integration | Extra/bonus wave | Doesn't disrupt normal wave pacing. May be too hard layered on top — will test |
| HP | 2x total wave budget at that difficulty | Wave budgets are already substantial (50 * 1.365^(d-1)). Giants are ~15-30% of wave HP; guardian at 2x is ~7-10x a giant |
| Speed | 0.8 (arbitrary until tested) | Slower than normal (1.0), faster than giants (0.7). Distinct from both. Will tune |
| Mechanics | Pure HP sponge (v1) | No special abilities, shields, or resistances. Just big and slow. Complexity can come later |
| Visuals | Scaled-up sprite + health bar | Reuse existing enemy sprite at 1.5-2x scale, add visible HP bar. No unique art needed for v1 |
| Gold reward | Proportional to HP (no special logic) | Existing gold formula naturally gives ~2x a wave's gold since guardian has 2x wave HP |
| Lightning bolt interaction | No special treatment | Lightning bolt was reworked to 5x damage multiplier (not % HP), so no one-shot concern |
| Trigger | First time reaching each difficulty multiple of 5 | Needs tracking of which guardian milestones have been reached |
| Achievements | Yes, guardian-specific | First guardian kill, milestone counts, etc. |

## Scaling Reference

| Difficulty | Wave Budget HP | Guardian HP (2x) |
|-----------|---------------|-------------------|
| 5 | ~174 | ~348 |
| 10 | ~1,050 | ~2,100 |
| 15 | ~6,350 | ~12,700 |
| 20 | ~38,400 | ~76,800 |

## Resolved Questions

1. **Which sprite to scale up?** Always use the giant sprite — giants are already the "big enemy" archetype
2. **Health bar style?** Floating bar above the guardian, follows it as it moves
3. **Spawn timing?** Whatever is easiest to implement (likely immediate spawn when difficulty is pushed)
4. **Castle damage?** Standard 1 HP — same as any other enemy
