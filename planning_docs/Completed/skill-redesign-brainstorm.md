---
date: 2026-05-02
topic: skill-redesign
---

# Skill Redesign Brainstorm

## Core Design Principle

**Every skill must do one of the Big 5. A little extra damage is never the answer.**

1. **Hit more enemies** (AoE, splash, chain, bounce)
2. **Hit faster** (attack speed, more mages, more arrows)
3. **Change the hit-to-kill breakpoint** (enough extra damage to save a whole hit)
4. **Buy more time** (slow, freeze, knockback, range)
5. **Big cooldown moments** (nukes, clears, map-wide effects)

If a skill doesn't clearly serve one of these, it doesn't belong.
Economy belongs in the neutral shop, not element skills.

---

## Element Identities

| Element | Role | How It Helps |
|---------|------|-------------|
| Fire | Chain/Bounce | Arrows chain between enemies, hitting multiple targets per shot |
| Ice | Control/Time | Slows, freezes, buys time for all mages to shoot |
| Earth | Area Damage | Splash, AoE, hitting clusters simultaneously |
| Air | Speed + Precision | More arrows, crits, raw throughput |

## Base Stats

| Element | Damage | Attack Speed | DPS | Identity |
|---------|--------|-------------|-----|----------|
| Fire | 9 | 0.45/s | 4.05 | Medium dmg, medium speed |
| Ice | 8 | 0.50/s | 4.00 | Medium dmg, medium speed |
| Earth | 15 | 0.25/s | 3.75 | High dmg, slow |
| Air | 5 | 0.75/s | 3.75 | Low dmg, fast |

Note: Fire and Ice base stats are nearly identical. Identity comes entirely from skills.

---

## Fire Skills (L5-55) — Chain/Bounce Identity

| Level | Skill | Big 5 | Effect | Status |
|-------|-------|-------|--------|--------|
| 5 | **Chain** | #1 Hit more | Arrows bounce to nearest enemy within radius at 50% damage | NEW (replaces Burn) |
| 10 | **% Health Damage** | #3 Breakpoint | Fire arrows do % enemy max HP on hit | Working (keep for now, revisit) |
| 25 | **Shatter** (Fire+Ice) | #1 + #4 | Frozen enemies explode on death, FREEZING all nearby enemies | NEW (replaces Freezeburn) |
| 35 | **Flame Burst** | #1 Hit more | Cone attack hitting all enemies in a cone in front of the mage | NEW (replaces Burn Stacking) |
| 45 | **Crit Bounce** (Fire+Air) | #1 + #3 | Air attacks bounce whenever they crit | NEW (replaces Firewave) |
| 55 | **Lightning Bolt** | #5 Big moment | Instant kill highest HP enemy on map | Working |

### Fire Upgrades
- Chain: bounce radius, bounce count
- Flame Burst: cone width, cone range

### Fire Notes
- Burn DoT is REMOVED as core mechanic. Fire is about chaining damage across multiple enemies.
- % Health Damage (L10) may not clearly hit a Big 5. Revisit later — it changes breakpoints in theory but may not in practice.
- Lightning Bolt fits perfectly as fire's Big Moment.

---

## Ice Skills (L5-55) — Control/Time Identity

| Level | Skill | Big 5 | Effect | Status |
|-------|-------|-------|--------|--------|
| 5 | **Slow** | #4 Buy time | Ice attacks slow enemy movement speed | Working |
| 10 | **Permafrost** | #4 Buy time | Freeze enemy for 1s on first hit from ice tower | Working |
| 25 | **Shatter** (Ice+Fire) | #1 + #4 | Frozen enemies explode on death, FREEZING nearby enemies | NEW (shared with Fire L25) |
| 35 | **Snow Bank** | #4 Buy time | Vertical line across map that slows + damages all enemies passing through it | NEW |
| 45 | **Blizzard** (Ice+Earth) | #1 + #4 | Slow + damage circle on map, NOT on enemy front line | Redesigned |
| 55 | **Absolute Zero** | #5 Big moment | Freeze ALL enemies on map for 1-2s (long cooldown) | NEW |

---

## Earth Skills (L5-55) — AoE Identity

| Level | Skill | Big 5 | Effect | Status |
|-------|-------|-------|--------|--------|
| 5 | **Splash** | #1 Hit more | AoE damage on hit around impact point | Working |
| 10 | **Smart Targeting** | #1 Hit more | Target highest enemy density for maximum splash | Shell, implement |
| 25 | **Vortex** (Earth+Air) | #1 Hit more | Pull enemies into tighter groups for better AoE | Working |
| 35 | **Fissure** | #1 Hit more | Every Xth attack damages all enemies in a line | NEW (replaces Stone Skin) |
| 45 | **Blizzard** (Ice+Earth) | #1 + #4 | Slow + damage circle on map | Shared with Ice L45 |
| 55 | **Earthquake** | #1 + #5 | Damage ALL enemies on screen (no slow — ice is the slow element) | Redesigned |

### Earth Notes
- Earth is the AoE king. Every single skill reinforces "hit more enemies."
- Fissure at L35 replaces Stone Skin (defensive doesn't fit the Big 5 well).
- Earthquake is pure AoE damage — no slow (ice is the slow element). It's Earth's Big Moment.
- Smart Targeting is straightforward to implement — already have density scoring in targeting.ts.

---

## Air Skills (L5-55) — Speed/Precision Identity

| Level | Skill | Big 5 | Effect | Status |
|-------|-------|-------|--------|--------|
| 5 | **Burst** | #2 Hit faster | Periodic multi-shot attack | Working |
| 10 | **Critical Hit** | #3 Breakpoint | Crit chance for big damage | Working |
| 25 | **Vortex** (Air+Earth) | #1 Hit more | Pull enemies together | Working |
| 35 | **Double Attack Speed** | #2 Hit faster | Active: 2x attack speed for ALL mages (cooldown + duration) | Shell, implement |
| 45 | **Crit Bounce** (Air+Fire) | #1 + #3 | Air attacks bounce whenever they crit | NEW (shared with Fire L45) |
| 55 | **Tornado** | #5 Big moment | Spawns a fast-moving tornado that roams the map, dealing rapid small ticks of damage to enemies it touches. No slow — pure speed damage. Upgrade: tornado can crit | NEW |

---

## Dual-Element Synergy Skills Summary

| Skill | Elements | Level | Big 5 | Effect |
|-------|----------|-------|-------|--------|
| **Shatter** | Fire + Ice | 25 | #1 + #4 | Frozen enemies explode on death, freezing nearby |
| **Vortex** | Earth + Air | 25 | #1 | Pull enemies into tighter groups |
| **Blizzard** | Ice + Earth | 45 | #1 + #4 | Slow + damage circle on map (not front line) |
| **Crit Bounce** | Fire + Air | 45 | #1 + #3 | Air attacks bounce on crit |

Note: Fire+Earth and Ice+Air L65 synergies exist in old plan but are out of scope (L5-55 only for now).

---

## Neutral Shop Items

| Item | Category | Effect |
|------|----------|--------|
| **Empower Click** | Existing | Set click damage to half strongest mage |
| **Castle Fortification** | Health | Increase castle max HP |
| **Gold Interest** | Economy | 1% of held gold every 60s |
| **Bounty Increase** | Economy | Increase gold from enemy kills |
| **Powerup Magnetism** | Utility | Powerups drop more often |

---

## All Slots Filled (L5-55)

No open design gaps remaining. Neutral shop deferred to a separate brainstorm.

---

## Implementation Priority

### Phase 1: Core Changes
- Replace Fire Burn with Chain mechanic (base ability rewrite)
- Fix burn/chain to scale with level + star damage
- Implement Shatter (Fire+Ice L25)
- Implement Flame Burst (Fire L35)

### Phase 2: Implement Earth + Air Shells
- Earth Smart Targeting (L10) — density targeting already coded
- Earth Fissure (L35) — every Xth attack, line damage
- Earth Earthquake (L55) — map-wide damage + slow
- Air Double Attack Speed (L35) — neighbor buff

### Phase 3: Ice Mid/Late + Air Capstone
- Ice Snow Bank (L35) — vertical slow + damage wall
- Ice Absolute Zero (L55) — map-wide freeze
- Air Tornado (L55) — roaming fast damage entity

### Phase 4: Dual-Element Skills
- Blizzard (Ice+Earth L45) — area slow + damage circle
- Crit Bounce (Fire+Air L45) — air attacks bounce on crit

### Phase 5: Neutral Shop (separate brainstorm)
- Health, income, bounty, powerup items

---

## Ideas Parked for Later (L65+)

From Element TD research, good candidates for future skills:
- **Execute** (damage scales with missing HP) — maybe Air L65+
- **Periodic X** (every Nth hit triggers effect) — hits-based instead of time-based
- **Attack Speed Buff tower** (buff neighbors) — already in Air L35
- **Damage Buff** (buff neighbor damage) — future support skill
- **Overkill Transfer** — excess damage spills to nearby enemies
- **Death Explosion** — stacks on target, explode as AoE on death
