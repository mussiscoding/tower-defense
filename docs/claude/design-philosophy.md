# Design Philosophy

Cross-cutting design principles referenced by other docs.

## Core Rule: The Player Must Feel It

It is **worse** to have an ability/upgrade/effect fire where the player can't tell the impact than to have nothing happen at all.

### What "Feeling Good" Looks Like
- **Anticipation + Payoff**: Player sees what's about to happen, then watches it resolve (e.g. arrow fires then hits enemy; mortar targeting ring shrinks, then explodes)
- **Visual clarity**: Enemies visibly take damage, get displaced, or die as a direct result
- **Scale matches expectation**: Big cooldown = big visible effect. Cheap upgrade = subtle improvement.

### Anti-patterns
- Skill fires but player can't tell what it did
- Effect is visually underwhelming relative to cooldown/cost
- Damage happens with no visual feedback connecting skill to result
- Numbers that look impressive but don't match game impact

## Damage Scaling Expectations

Damage scales **exponentially** from two compounding sources:

| Stage | Approx Level | Stars | Effective Damage | Gold Income |
|-------|-------------|-------|-----------------|-------------|
| Early | 1-10 | 1-2 | 10s-100s | 100s |
| Mid | 20-40 | 5-10 | 10K-10M | 100K-10M |
| Late | 50-80 | 15-30 | Billions+ | Billions+ |
| Endgame | 80-99 | 30-50 | Trillions+ | Trillions+ |

**Key implication**: Any skill/upgrade that uses `element.baseStats.damage` already includes the full level + star multiplier. Don't divide by large constants or the feature becomes useless at scale. A `damagePerTick` of `baseDamage` is already the full effective damage per tick.

## Game Speed Principles

The game intentionally **slows down** as it progresses. Gold income is directly proportional to enemy health, which is directly proportional to the damage we deal. So gold scales at the same rate as damage. But costs scale **faster** than damage — star merge cost uses `4^n` while damage uses `3^n`. This means each upgrade takes longer to afford than the last, pacing the player's progression.

- Gold income ~= damage output (gold comes from killing enemies whose health matches our damage)
- Costs outpace income by design — the gap between upgrades grows
- Gold Rush (power-up) scales at 5% of total earned — stays relevant at every stage
- Achievement rewards should feel meaningful at the stage the player earns them (50g early, billions late)

## Achievement Tier Pattern

For tiered achievements tracking levels/progression (cap ~99), use: **2, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 99**

Why: Early achievements (2, 5) reward players quickly. Then consistent milestones every 10 levels to cap.

## Skill Design Guidelines

1. **Every skill needs a clear visual**: If you can't show the player what happened, rethink the design
2. **Cooldown should match impact**: 60s cooldown = multi-enemy death or all-enemy noticeable impact (damage, freeze, movement). 8s cooldown = nice bonus.
3. **Skills should feel different per element**: Fire = aggressive/chain, Ice = control/slow, Earth = area/heavy, Air = speed/burst
4. **Passive skills (attack_modifier) must proc often enough to notice**: A 1% chance proc is invisible to the player
5. **Global skills are the spectacle**: These are the big moments players watch for
6. **Effects need anticipation or duration**: If the impact is immediate, it must have a build-up first (e.g., Lightning Bolt charges up before firing, mages have a backswing before attacking). If the impact is over time, it can begin immediately (e.g., blizzard zone appears and persists). The reason: anticipation lets the player see the "before" state, so they feel satisfaction at the payoff. An instant kill with no build-up means the player never sees where the enemy was.
7. **A damage skill is top five the moment it's bought, then it can fall.** It should feel impactful *and* be impactful: when a damaging skill is bought, it should land in the top five damage sources right away. It's fine for it to drop down the table as later skills arrive. Skills that drop low should have upgrades that bring them back up, so there's a rotation of powerful skills through the whole game rather than each one peaking once and fading. Check this with the damage tracker (the ` panel, or `scripts/balance-log.py` over a run; see balance-baselines.md).

## Upgrade Design Guidelines

1. **Each upgrade purchase should be noticeable**: If +1 to a stat doesn't change gameplay feel, the upgrade is too granular
2. **Price paces upgrades, not locks**: upgrades aren't gated on mage stars. Each purchase should cost about what reaching the next mage tier does, so buying it is a real choice against the next star (see upgrades-and-shop.md).
3. **Upgrades are how faded skills come back**: a skill that has dropped well down the damage table should have a later, pricier upgrade that pushes it back up (e.g. Rubble's second Splash Area at 5T). See skill guideline 7.
4. **Core rule applies to upgrades too**: It is worse to have an upgrade that makes no noticeable impact than to have no upgrade at all. If the player can't feel the difference after purchasing, the upgrade needs to be stronger or removed.
