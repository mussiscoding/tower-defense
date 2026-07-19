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
| **L5** | Flame Chain | Ice Shots | Rubble | Flurry |
| **L10** | % Health Damage | Permafrost | Spore Traps | Critical Hit |
| **L15** | Flame Burst | Blizzard | Smart Targeting | Attack Speed Buff |
| **L25** | Chain Reaction | Shatter | Vine Whip | Vortex |
| **L35** | Firestorm | Snow Bank | Rockfall | Tornado |
| **L45** | Lightning Bolt | Absolute Zero | Earthquake | **[TBD]** |
| **L55** | Firestorm | **[TBD]** | **[TBD]** | **[TBD]** |
| **L65** | Flame Column ✅ | **[TBD]** | **[TBD]** | Madness ✅ |
| **L75** | **[TBD]** | **[TBD]** | **[TBD]** | **[TBD]** |
| **L85** | **[TBD]** | **[TBD]** | **[TBD]** | **[TBD]** |

---

## Idea Bank

### Fire — Chain/Spread Identity

| Idea | Level? | Mechanic | Origin/Shape/Duration | Big 5 | Notes |
|------|--------|----------|----------------------|-------|-------|
| **Fatal Bonds** | L55 | Link a group of enemies together. Each takes a % of damage dealt to the others | Enemy / Chain / Lingering | #1 Hit more | Warlock (Dota 2). Perfect fit for fire's chain identity — chains aren't just bouncing damage, they're linking fates |
| **Flame Column** ✅ | L65 | 7 staggered fire pillars along a line — sprite animation sweeps down the row, damage lands at frame 3 of each column | Mage->Map point / Line / Staggered | #1 Hit more | Implemented. Priest_Attack effect sprite. Smart-targets densest cluster + best angle |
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
| **Entangle** | L55 | Vine shoots from mage to a target point, then a circle blooms out rooting enemies in place | Mage->Map point / Circle / Lingering | #4 Buy time | Vine animation from mage to center gives it a totally different feel from Blizzard despite both being circle AoEs |
| **Spreading Roots** | L65 | A vine targets one enemy, roots it, then bounces to nearby enemies rooting each in sequence | Enemy / Chain / Staggered | #4 Buy time + #1 Hit more | Nature's Wrath (Dota 2) but with roots instead of damage. CC chaining — distinct from fire's damage chaining. Visual of vines snaking between enemies |
| **Sprout (Third Mage)** | L75 | Summon a temporary extra earth mage further down the map. 180s cooldown, 45s duration | Mage / N/A / Lingering (45s) | #2 Hit faster | +50% earth DPS while active. Extra vine whip, extra splash. Earth fits best — growing a tree/treant |
| **[Open]** | L85 | | | | |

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

---

## Design Decisions Still Open

### Fire L75 — One slot open
- Fatal Bonds (L55), Flame Column (L65), Volcano (L85) feel solid
- L75 gap. Ideas:
  - Something that enhances chain further? (chain crits? chain ignite?)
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

### Earth L85 — One slot open
- Entangle (L55), Spreading Roots (L65), Sprout (L75) fill most slots
- Need capstone. Ideas:
  - **Overgrowth** — map-wide root (earth's Absolute Zero equivalent)
  - Something that enhances all earth AoE permanently?

### Third Mage — Earth-specific or universal?
- Currently Earth-specific (Sprout at L75). 180s cooldown, 45s duration
- Could be universal at L85 for all elements, but feels less unique per element
- Leaning: Earth-only. Other elements get different capstones

### Knockback — Air, not Ice
- Originally brainstormed as Glacial Surge, but gusty wind fits air better
- Frees ice for terrain creation (Ice Shards) instead

### Earth identity — renames done
- Mortars -> Rockfall, Land Mines -> Spore Traps, Fissure -> Vine Whip
- Earth now feels nature-themed throughout

---

## Slots Summary

- **Fire:** 3 of 4 filled (L55 Fatal Bonds, L65 Flame Column, L85 Volcano) — L75 open
- **Ice:** 3 of 4 filled (L55 Brittle, L65 Ice Shards, L75 Snowball) — L85 open
- **Earth:** 3 of 4 filled (L55 Entangle, L65 Spreading Roots, L75 Sprout) — L85 open
- **Air:** 3 of 5 filled (L45 Gust, L55 Crit Vulnerability, L65 Madness) — L75, L85 open
- **Total:** 12 of 17 filled, 5 open

---

## Ideas To Explore Later

These aren't slotted yet — just interesting directions to revisit.

- **Turbulence / Confusion** — instead of straight knockback, scatter enemies in semi-random directions (backwards, sideways, diagonal — never forward). Visually chaotic, like leaves in wind. Could replace or evolve the Gust concept for Air
- **Walking Elemental** — summon a creature (golem, fire sprite, frost wisp) that roams the map and fights enemies directly. Different from Third Mage (stationary tower) and Tornado (impersonal weather). Has personality and presence. Could fit any element
- **Focus Fire** — force all mages to target the same specific enemy. Support verb nobody has. Especially good late-game against tanky enemies. Natural fit for Air's "battlefield commander" fantasy alongside Crit Vulnerability
- **Snowball** — growing projectile that starts small at the ice mage, expands as it travels. Clips front-line enemies, crushes back of the pack. Mechanically a cone with delay, but visually distinct. Natural upgrade hooks: starting size, growth rate, max size. Strong synergy with Ice Shards (pile up enemies, then snowball rolls through the cluster)
- **Target priority variants** — skills that target specific enemy types (fastest, most dangerous) rather than closest/highest HP. Could create interesting strategic choices
- **Madness (Air)** — air mage fires 6 purple arrows that afflict hit enemies with madness. Maddened enemies turn and kamikaze into a nearby enemy, dealing their current HP as damage. Creates wild variance — a beefy enemy one-shots a weak neighbor, a weak one barely scratches a giant. Fits air's precision identity: the mage chooses targets with projectiles rather than casting a blanket AoE. Purple arrows give it a distinct "mind control" visual
