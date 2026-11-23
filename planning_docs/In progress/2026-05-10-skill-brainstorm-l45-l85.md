---
date: 2026-05-10
topic: skill-brainstorm-l45-l85
status: brainstorm
---

# Skill Brainstorm — L45-L85

Filling the remaining 17 open skill slots (4 each for Fire/Ice/Earth, 5 for Air).

Design bar: **Must feel unique and visually satisfying.** The best existing skills (Rockfall, Earthquake, Absolute Zero) create moments you notice. Every new skill needs that same payoff.

---

## Current Skill Map

| Level | Fire | Ice | Earth | Air |
|-------|------|-----|-------|-----|
| **L5** | Flame Chain ✅ | Ice Shots ✅ | Rubble ✅ | Flurry ✅ |
| **L10** | % Health Damage ✅ | Permafrost ✅ | Spore Traps ✅ | Critical Hit ✅ |
| **L15** | Flame Burst ✅ | Blizzard ✅ | Smart Targeting ✅ | Attack Speed Buff ✅ |
| **L25** | Chain Reaction ✅ | Shatter ✅ | Vine Whip ✅ | Vortex ✅ |
| **L35** | Fatal Bonds ✅ | Snow Bank ✅ | Rockfall ✅ | Tornado ✅ |
| **L45** | Lightning Bolt ✅ | Absolute Zero ✅ | Earthquake ✅ | Gust |
| **L55** | Firestorm ✅ | Brittle | Pollen Haze | **[TBD]** |
| **L65** | Flame Column ✅ | **[TBD]** | Spreading Roots | Madness ✅ |
| **L75** | **[TBD]** | Snowball | Corpse Bloom | **[TBD]** |
| **L85** | Volcano | **[TBD]** | Sprout | **[TBD]** |

✅ = implemented in-game. Ticks verified against `src/data/allSkills.ts`.

---

## Idea Bank

### Fire — Chain/Spread Identity

| Idea | Level? | Mechanic | Origin/Shape/Duration | Big 5 | Notes |
|------|--------|----------|----------------------|-------|-------|
| **Fatal Bonds** ✅ | L35 | Link a group of enemies together. Each takes a % of damage dealt to the others | Enemy / Chain / Lingering | #1 Hit more | Shipped at L35. Warlock (Dota 2) inspiration — chains aren't just bouncing damage, they're linking fates |
| **Firestorm** ✅ | L55 | Periodic global cast that damages enemies in an area | Global cast / Circle / Lingering | #5 Big moment | Legacy skill, predates this brainstorm |
| **Flame Column** ✅ | L65 | 7 staggered fire pillars along a line — sprite animation sweeps down the row, damage lands at frame 3 of each column | Mage->Map point / Line / Staggered | #1 Hit more | Priest_Attack effect sprite. Smart-targets densest cluster + best angle |
| **Volcano** | L85 | Fire capstone. Eruption from the fire mage — rocks launching out as staggered AoE hits PLUS a lava flow streaming away from the mage as a persistent damage zone | Mage / Circle(s) + Rectangle / Staggered + Lingering | #1 + #5 Big moment | Combines erupting rocks AND lava pit into one big capstone package |
| **[Open]** | L75 | | | | |

### Ice — Control Identity (beyond just slow)

| Idea | Level? | Mechanic | Origin/Shape/Duration | Big 5 | Notes |
|------|--------|----------|----------------------|-------|-------|
| **Brittle** | L55 | Frozen/slowed enemies take amplified damage from ALL sources | Enemy / Single / Lingering | #3 Breakpoint | Gives ice offensive impact without being damage itself. Visual: cracking ice overlay, bigger damage numbers |
| **Ice Shards** | L65 | Create a wall of ice shards on the map. Enemies cannot pass through — they stop on contact (effectively 0 move speed). Piles up enemies behind the wall as more arrive | Map point / Wall / Lingering | #4 Buy time | Tusk (Dota 2). Mechanically distinct — terrain creation, not a debuff. Causes enemy clustering for AoE synergy. Visually completely different from freeze |
| **Snowball** | L75 | Growing projectile that starts small at the ice mage, expands as it travels. Clips front-line enemies, crushes back of the pack | Mage / Cone-with-delay / Moving | #1 Hit more | Natural upgrade hooks: starting size, growth rate, max size. Strong synergy with Ice Shards (pile up enemies, then snowball rolls through the cluster) |
| **[Open]** | L85 | | | | |

### Earth — Nature/AoE Identity

| Idea | Level? | Mechanic | Origin/Shape/Duration | Big 5 | Notes |
|------|--------|----------|----------------------|-------|-------|
| **Pollen Haze** | L55 | Mage exhales a lingering pollen cloud in a zone. Any enemy caught takes 2x damage from all sources — permanently, even after leaving the cloud | Mage / Circle / Lingering (cloud) + Permanent (debuff) | #3 Breakpoint | Doubling damage genuinely saves shots on every subsequent hit — clean fit for hit-to-kill breakpoint. Earth's version of ice's Brittle but stickier. Support verb earth didn't have. Visual: yellow pollen cloud, dusted-yellow overlay on marked enemies |
| **Spreading Roots** | L65 | A vine targets one enemy, roots it, then bounces to nearby enemies rooting each in sequence | Enemy / Chain / Staggered | #4 Buy time + #1 Hit more | Nature's Wrath (Dota 2) but with roots instead of damage. CC chaining — distinct from fire's damage chaining. Visual of vines snaking between enemies |
| **Corpse Bloom** | L75 | X% chance on kill: a flower sprouts at the corpse and sits waiting. Fires 1–3 thorn barbs at the nearest enemies in range, then wilts (or wilts after ~Ns if no target ever arrives). Cap ~10–15 live flowers globally | Enemy death / Projectile / Persistent (until barbs fired) | #1 Hit more + #2 Hit faster | Zyra plants (LoL) — a temp mini-tower spawned from kills. Crucially decouples in time from the source kill: barbs land on the *next* enemies that arrive, not the pack that spawned the flower — so it isn't redundant with the AoE/arrow that produced the kill. Distinct from Spore Traps (single AoE, planted when idle) and Sprout (one big third mage). Upgrade hooks: barb count, spawn chance, damage per barb, live-flower cap. Assets are easy — small static flower sprite + a thorn projectile (reskinned arrow) |
| **Sprout (Third Mage)** | L85 | Summon a temporary extra earth mage further down the map. 180s cooldown, 45s duration | Mage / N/A / Lingering (45s) | #2 Hit faster | +50% earth DPS while active. Extra vine whip, extra splash. Earth fits best — growing a tree/treant. Capstone slot |

### Air — Speed/Precision/Force Identity

| Idea | Level? | Mechanic | Origin/Shape/Duration | Big 5 | Notes |
|------|--------|----------|----------------------|-------|-------|
| **Gust (Knockback)** | L45 | Wind blast pushes enemies backwards along the path | Mage / Cone or Line / Instant | #4 Buy time | Only knockback in the game. Air = force and movement. Gusty wind VFX |
| **Crit Vulnerability** | L55 | Mark enemies — all towers get guaranteed crits against marked targets | Enemy / Single or Circle / Lingering | #3 Breakpoint | Support skill. Air = precision, calling targets |
| **Madness** | L65 | Fire 6 purple arrows. Hit enemies turn and kamikaze into a nearby enemy, dealing their current HP as damage | Mage / Projectile(6) / Instant | #1 Hit more | Mind control via precision targeting. Wild variance from random HP distribution within waves |
| **[Open]** | L75 | | | | |
| **[Open]** | L85 | | | | |

---

## Discarded / Parked Ideas

| Idea | Why parked |
|------|-----------|
| **Piercing Shot (Air)** | Feels mid. "Hit two enemies in a line" isn't exciting enough at L65+ |
| **Lava Pit (Fire)** | Merged into Volcano capstone as the lava flow component |
| **Stun (Ice)** | Too similar to Permafrost freeze. Ice Shards achieves the "hard stop" differently |
| **Entangle (Earth)** | Too similar to Spreading Roots — both root, both start from the mage. Roots wins on the visual chaining |
| **Coconut/Hedge Wall (Earth)** | Duplicates Ice Shards' blocking-terrain mechanic |
| **Sunflower Economy (Earth)** | Off-theme — the game has no economic sub-skills |
| **Cherry Bomb (Earth)** | Just a recoloured Rockfall / Earthquake |
| **Zyra Plant Turrets (Earth)** | Sprout already covers the "extra shooter" fantasy |

---

## Design Decisions Still Open

### Fire L75 — One slot open
- Firestorm (L55 ✅), Flame Column (L65 ✅), Volcano (L85) fill the other slots. Fatal Bonds shipped early at L35 ✅
- L75 gap. Ideas:
  - **Ignite / burning DoT** — DoT is back on the table now that Rockfall, Flame Column, Snowball, Spreading Roots regularly hit mid/rear enemies (they survive long enough to tick). Fire's canonical secondary verb; every chain bounce could apply/refresh a stack
  - Chain-related enhancement (chain crits? chain ignite that stacks per bounce?)
  - A support skill? (fire hasn't played support yet)
  - Combustion — enemies hit by multiple chains simultaneously take bonus AoE?

### Ice L85 — One slot open
- Brittle (L55), Ice Shards (L65), and Snowball (L75) are set
- Need capstone
- Ideas to explore:
  - **Glacial Cascade** — chain freeze that spreads enemy to enemy (ice's version of fire chain?)
  - **Permafrost Zone** — permanent slow zone on the map
  - **Ice Armor** — defensive (does it fit Big 5?)
  - **Third Mage variant** — ice clone

### Air L75/L85 — Two slots open
- Gust (L45), Crit Vulnerability (L55), and Madness (L65) are set
- Need 2 more. Ideas to explore:
  - **Sonic Boom** — line damage with shockwave VFX
  - **Eye of the Storm** — zone of extreme attack speed for air mage
  - **Tailwind** — increase projectile speed for all mages
  - **Third Mage variant** — air clone
  - **Downdraft** — slam enemies into ground

### Third Mage — Earth-specific or universal?
- Now Earth-specific at L85 (Sprout). 180s cooldown, 45s duration
- Could be universal for all elements, but feels less unique per element
- Leaning: Earth-only. Other elements get different capstones

### Knockback — Air, not Ice
- Originally brainstormed as Glacial Surge, but gusty wind fits air better
- Frees ice for terrain creation (Ice Shards) instead

### Earth identity — renames done
- Mortars -> Rockfall, Land Mines -> Spore Traps, Fissure -> Vine Whip
- Earth now feels nature-themed throughout

---

## Slots Summary

- **Fire:** 3 of 4 slotted (L55 Firestorm ✅, L65 Flame Column ✅, L85 Volcano) — L75 open
- **Ice:** 3 of 4 slotted (L55 Brittle, L65 Ice Shards, L75 Snowball) — L85 open
- **Earth:** 4 of 4 slotted (L55 Pollen Haze, L65 Spreading Roots, L75 Corpse Bloom, L85 Sprout) — done
- **Air:** 3 of 5 slotted (L45 Gust, L55 Crit Vulnerability, L65 Madness ✅) — L75, L85 open
- **Total:** 13 of 17 slotted, 4 open
- **Shipped so far in the L45-L85 range:** Fire L45 Lightning Bolt, L55 Firestorm, L65 Flame Column · Ice L45 Absolute Zero · Earth L45 Earthquake · Air L65 Madness (6 of 17)

---

## Ideas To Explore Later

These aren't slotted yet — just interesting directions to revisit.

- **Turbulence / Confusion** — instead of straight knockback, scatter enemies in semi-random directions (backwards, sideways, diagonal — never forward). Visually chaotic, like leaves in wind. Could replace or evolve the Gust concept for Air
- **Walking Elemental** — summon a creature (golem, fire sprite, frost wisp) that roams the map and fights enemies directly. Different from Third Mage (stationary tower) and Tornado (impersonal weather). Has personality and presence. Could fit any element
- **Focus Fire** — force all mages to target the same specific enemy. Support verb nobody has. Especially good late-game against tanky enemies. Natural fit for Air's "battlefield commander" fantasy alongside Crit Vulnerability
- **Snowball** — growing projectile that starts small at the ice mage, expands as it travels. Clips front-line enemies, crushes back of the pack. Mechanically a cone with delay, but visually distinct. Natural upgrade hooks: starting size, growth rate, max size. Strong synergy with Ice Shards (pile up enemies, then snowball rolls through the cluster)
- **Target priority variants** — skills that target specific enemy types (fastest, most dangerous) rather than closest/highest HP. Could create interesting strategic choices
- **Madness (Air)** — air mage fires 6 purple arrows that afflict hit enemies with madness. Maddened enemies turn and kamikaze into a nearby enemy, dealing their current HP as damage. Creates wild variance — a beefy enemy one-shots a weak neighbor, a weak one barely scratches a giant. Fits air's precision identity: the mage chooses targets with projectiles rather than casting a blanket AoE. Purple arrows give it a distinct "mind control" visual
- **Bloom Cascade (Earth)** — flowers erupt in a staggered wave across a large area, each one a small pulse of damage + brief root as it opens. Same "staggered impact moment" as Flame Column but bigger area, slower cadence — a spring bloom sweeping the map. Was considered for Earth L85 but Sprout won the slot. Could resurface if another element wants a staggered-bloom capstone, or if Sprout gets displaced later
- **Venus Flytrap (Earth)** — plant 3–4 traps along the path. Each grabs the next enemy that walks over it, root+chomp for ~2s dealing heavy single-target damage, then wilts. Distinct from Spore Traps (single-shot small AoE) — this is single-target, high-commitment, visceral. PvZ Chomper energy. Held off because Spore Traps already occupies the "planted trap" mechanical space
