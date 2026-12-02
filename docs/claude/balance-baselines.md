# Balance Baselines

> Also read: [damage-pipeline.md](damage-pipeline.md), [enemies.md](enemies.md), [design-philosophy.md](design-philosophy.md)

Playtested checkpoints: "with this setup, at this commit, this wave is survivable and feels like X". Before changing damage, attack speed, wave HP or a skill, check what the change does to each checkpoint here. If a change is meant to move a checkpoint, say so and add a new entry (don't overwrite old ones; they're the history).

**Adding a checkpoint from a live game:** `python3 scripts/save-snapshot.py --held N` (N = the highest wave held) reads the local dev save straight out of Chrome and prints the setup (levels, stars, skills, upgrades) plus the derived numbers below; `--json` dumps the raw save, `--profile "Profile 1"` for another Chrome profile.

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

## Checkpoint 2: Level ~90, Sorcerer 1, wave 115

**Commit:** `ac89c6d` (Phoenix, a pixel-art Flame Column, and skill-owned effect timings), 2026-11-28

**Setup:** read from a live save. All four mages Sorcerer 1 (26 total stars each): fire level 94, ice 88, earth 91, air 89. Castle HP upgraded 23 times (max 5.96 × 10¹⁸).

| Fire | Ice | Earth | Air |
|---|---|---|---|
| Flame Chain (5) | Ice Shots (5) | Rubble (5) | Flurry (5) |
| Ring of Fire (10) | Permafrost (10) | Spore Traps (10) | Critical Hit Chance (10) |
| Flame Burst (15) | Blizzard (15) | Smart Targeting (15) | Attack Speed Buff (15) |
| Chain Reaction (25) | Shatter (25) | Vine Whip (25) | Vortex (25) |
| Fatal Bonds (35) | Snow Bank (35) | Rockfall (35) | Tornado (35) |
| Lightning Bolt (45) | Absolute Zero (45) | Earthquake (45) | Gust (45) |
| Firestorm (55) | Snowball (55) | Rolling Boulder (55) | — (55, empty slot) |
| Flame Column (65) | Ice Wall (65) | — (65, empty slot) | Madness (65) |
| — (75, empty slot) | — (75, empty slot) | Corpse Bloom (75) | Mirror Image (75) |
| Phoenix (85) | — (85, empty slot) | Golem (85) | Wind Blade (85) unlocked, **not bought** |

Upgrades: most older ones maxed (Chain Bounces 4, Flurry shots 4, Flame Burst range 4, Permafrost 4, Crit damage 4, Ring of Fire rings 4, Chain Split 3, Rockfall count 3, Spore capacity 3, Vine Whip 3); the newer ones mostly 1–2 (Gust Force 2, Boulder Stun 1, Snowball Size 1, Ice Wall Strength 1, Mirror Image Copies 1, Golem Lifetime 1, Phoenix Hunger 1, Lightning Bolt cooldown 1, Tornado cooldown 1, Earthquake cooldown 1).

**Observed:** **holds wave 115; dies at wave 116.**

**Derived numbers** (Q = 10¹⁵; mage damage and attack speed are the save's live `baseStats`):

| | Wave 115 | Wave 116 |
|---|---|---|
| Wave budget | 127Q HP | 173Q HP |
| Incoming (one wave per 4s) | 31.8Q HP/s | 43.4Q HP/s |
| Mean enemy (6 per wave) | 21.2Q | 28.9Q |

| Mage | Damage | Atk/s | Arrow DPS | Hits to kill a mean wave-116 enemy |
|---|---|---|---|---|
| Fire | 557T | 0.585 | 326T | 52 |
| Ice | 398T | 0.65 | 259T | 73 |
| Earth | 643T | 0.4 | 257T | 45 |
| Air | 362T | 0.975 | 353T | 80 |
| **Team** | | | **1.19Q** | |

**What this tells us:**
- Basic arrows cover only **~4%** of wave 115's incoming HP/s (3% of 116's), against 16–50% at checkpoint 1. At this stage **skills are ~95% of the damage**: anything that changes skill damage moves this checkpoint far more than mage damage does.
- One wave level is ×1.365 HP, so the step from holding (115) to dying (116) is a 36% gap; a change worth more than that in skill output should move the wall by about a level.
- Typical enemies take 45–80 arrow hits, so arrows here mostly soften enemies for skills rather than kill them.

## Checkpoint 3: Level 98, Magus 2, wave 141

**Commit:** `1bbeb3f` (Updraft, and number suffixes past Q), 2026-11-29

**Setup:** read from a live save. All four mages level 98, Magus 2 (32 total stars each). Castle HP upgraded 23 times (max 5.96Qi): none bought since checkpoint 2. Every skill slot owned except ice 75 and 85 (still empty), including the newer skills: Dragon, Phoenix, Echo, Golem, Updraft, Mirror Image, Wind Blade.

Upgrades: Chain Bounces 5, Flurry shots 5, Flame Burst range 5, Crit damage 6, Vine Whip 5, Permafrost 4, Ring of Fire rings 4, Rockfall count 4, Chain Split 4; Gust Force 3, Snowball Size 3, Earthquake cooldown 3, Fatal Bonds targets 3, Spore capacity 3; 2 each of Boulder Stun, Ice Wall Strength, Golem Lifetime, Phoenix Hunger, Lightning Bolt cooldown, Mirror Image copies, Tornado cooldown, Wind Blade Edge, Echo Window, Dragon Flight, Updraft Reach, Firestorm duration, Snow Bank duration, Attack Speed duration, Extra Thorns.

**Observed:** **holds wave 141; dies at wave 142.** (26 waves past checkpoint 2, for one star tier and a full set of new skills.)

**Derived numbers** (Qi = 10¹⁸, Q = 10¹⁵):

| | Wave 141 | Wave 142 |
|---|---|---|
| Wave budget | 415Qi HP | 566Qi HP |
| Incoming (one wave per 4s) | 104Qi HP/s | 141Qi HP/s |
| Mean enemy (6 per wave) | 69.1Qi | 94.3Qi |

| Mage | Damage | Atk/s | Arrow DPS | Hits to kill a mean wave-142 enemy |
|---|---|---|---|---|
| Fire | 492Q | 0.585 | 288Q | 192 |
| Ice | 469Q | 0.65 | 305Q | 201 |
| Earth | 656Q | 0.4 | 262Q | 144 |
| Air | 406Q | 0.975 | 396Q | 232 |
| **Team** | | | **1.25Qi** | |

**What this tells us:**
- Basic arrows now cover only **~1%** of incoming HP/s (4% at checkpoint 2). Skills, and how they stack (Echo, Mirror Image, Updraft/Ice Wall clustering for the AoEs), are effectively all the damage.
- Mage damage rose ~900× since checkpoint 2 (one star tier) while wave HP rose ~3,300× (26 levels), so the 26 extra waves came from skills, not stars.
- **Castle HP wasn't upgraded** past 23 purchases (max 5.96Qi, ~6% of one mean wave-142 enemy), so here any enemy reaching the wall ends the run. Castle upgrades still scale fine (×5 each); the player just hadn't bought more, so this checkpoint is with a weak castle and more castle HP would likely buy a few waves.
