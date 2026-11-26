# Balance Baselines

> Also read: [damage-pipeline.md](damage-pipeline.md), [enemies.md](enemies.md), [design-philosophy.md](design-philosophy.md)

Playtested checkpoints: "with this setup, at this commit, this wave is survivable and feels like X". Before changing damage, attack speed, wave HP or a skill, check what the change does to each checkpoint here. If a change is meant to move a checkpoint, say so and add a new entry (don't overwrite old ones; they're the history).

Numbers below are derived from the formulas in `elements.ts` (level + star damage) and `waveGenerator.ts` (wave budget). They're **basic arrows only**; skills are listed but not modelled.

## Checkpoint 1: Level 20, Apprentice 1–2, wave 30

**Commit:** `a779bef` (Ring of Fire replaces Percentage Health Damage at fire L10), 2026-11-26

**Setup:** all four mages level 20, each Apprentice 1 or 2 (6 or 7 total stars). All skills unlocked by level 20 bought:

| Fire | Ice | Earth | Air |
|---|---|---|---|
| Flame Chain (5) | Ice Shots (5) | Rubble (5) | Flurry (5) |
| Ring of Fire (10) | Permafrost (10) | Spore Traps (10) | Critical Hit Chance (10) |
| Flame Burst (15) | Blizzard (15) | Smart Targeting (15) | Attack Speed Buff (15) |

**Observed:** survives wave 30, but evenly: it's a fair fight, not a cruise. Mages take **4–5 hits** to kill a typical enemy.

**Derived numbers:**

Wave 30 budget = `floor(50 × 1.365^29)` = **414,779 HP** per wave, one wave every 4s → **~104K HP/s incoming**. Waves have 2–10 enemies, so a typical enemy is 41K–207K HP (69K at the mean of 6).

| Mage | L20 base | Dmg @ 6★ | Dmg @ 7★ | Atk/s | DPS @ 6★ | DPS @ 7★ | Hits to kill 69K @ 6★ / 7★ |
|---|---|---|---|---|---|---|---|
| Fire | 28 | 6,804 | 20,412 | 0.585 | 4.0K | 11.9K | 10.2 / 3.4 |
| Ice | 27 | 6,561 | 19,683 | 0.65 | 4.3K | 12.8K | 10.5 / 3.5 |
| Earth | 34 | 8,262 | 24,786 | 0.325 | 2.7K | 8.1K | 8.4 / 2.8 |
| Air | 24 | 5,832 | 17,496 | 0.975 | 5.7K | 17.1K | 11.9 / 4.0 |
| **Team** | | | | | **16.6K** | **49.8K** | |

**What this tells us:**
- The observed 4–5 hits matches a mix of 6★ and 7★ mages (3–4 hits at 7★, 8–12 at 6★); the extra hits from skills pull it down.
- Basic arrows cover only **16–48%** of incoming HP/s. Skills (Ring of Fire, Rubble splash, Flame Chain, crits, Flurry, Attack Speed Buff, Spore Traps) make up the rest. So at this stage **skills are about half the damage or more**, and nerfing or removing an L≤20 skill can easily flip wave 30 from survivable to losing.
- One star is 3× damage; one wave level is 1.365× HP. So **one star ≈ 3.5 wave levels**. Getting from all-6★ to all-7★ should take you about 3–4 waves further.

**Changes since this checkpoint:**
- Earth base attack speed 0.325 → 0.4 (+23%): earth DPS 3.3K @ 6★ / 9.9K @ 7★; team 17.2K / 51.7K (arrows now cover 17–50% of wave 30's incoming HP/s). Not re-playtested.
