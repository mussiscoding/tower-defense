---
date: 2026-05-14
topic: Fire L55 Fatal Bonds skill
status: brainstorm
---

# Fatal Bonds — Fire L55

## What We're Building

A per-defender active skill for fire mages. Each fire mage periodically casts Fatal Bonds, linking 5-6 nearby enemies together. While bonded, any damage dealt to one enemy causes 20% of that damage to be dealt to all other bonded enemies. Bonds persist until the enemy dies.

This extends fire's chain identity — chains aren't just bouncing arrows anymore, they're linking fates. Kill one and the others feel it.

## Why This Approach

- **Per-defender active** (not global) — each fire mage bonds its own group, so having two fire mages means two bond groups. Scales with investment.
- **20% shared damage** — subtle enough that it doesn't trivialize waves, but noticeable when you have multiple damage sources hitting bonded targets. Rewards having diverse elements attacking the same group.
- **Permanent bonds (until death)** — no timer management, simpler state. Enemies die fast enough that bonds don't stack forever. Also means bonds on tanky enemies have maximum payoff.
- **One level only (no recursion)** — shared damage does NOT trigger further sharing. Prevents infinite loops and keeps damage predictable.

## Key Decisions

- **Trigger:** Per-defender active with cooldown (like Vine Whip, Flurry pattern). Each fire mage casts independently using `defender.skillCooldowns`.
- **Bond size:** 5-6 enemies nearest to the defender's target
- **Share percentage:** 20% of damage dealt to any bonded enemy is applied to all others in the bond group
- **Duration:** Until enemy dies (no expiry timer)
- **Recursion:** None — shared damage is "bond damage" and does not trigger further sharing
- **Bond group identity:** Enemies store a `bondGroupId`. All enemies with the same ID are linked. When an enemy in a group takes non-bond damage, iterate the group and apply 20%.
- **Visual:** Needs some kind of link/tether visual between bonded enemies. Could be simple lines, glowing outlines with matching color, or chain-link particles. TBD during implementation.
- **Cooldown:** Needs tuning — probably 15-20s range given it's a powerful L55 skill
- **Cost:** Follows L55 cost pattern (should be around 100B-1T gold range based on existing L45 skills at 10B)

## Resolved Questions

- **Visual:** Lines/tethers drawn between bonded enemies. Dull red by default, flash bright red whenever a bonded enemy takes damage (shows the bond activating).
- **Distance:** Bonds stay linked regardless of distance. No break mechanic.
- **Group shrink:** Group stays bonded as enemies die. Remaining enemies keep sharing.

## Open Questions

- What cooldown feels right? (15s? 20s? 30s?) — tune during implementation
