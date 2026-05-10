# Design Philosophy

## Skills

**Every skill must do one of the Big 5. A little extra damage is never the answer.**

1. **Hit more enemies** (AoE, splash, chain, bounce)
2. **Hit faster** (attack speed, more mages, more arrows)
3. **Change the hit-to-kill breakpoint** (enough extra damage to save a whole hit)
4. **Buy more time** (slow, freeze, knockback, range)
5. **Big cooldown moments** (nukes, clears, map-wide effects)

If a skill doesn't clearly serve one of these, it doesn't belong. Economy belongs in the neutral shop, not element skills.

### Player Feel

**The player must *feel* the skill happen.** The goal is anticipation + payoff. It is worse to have an ability go off where the user cannot tell the impact or is disappointed by the effect than to have no ability go off at all.

Good examples:
- **Mortar**: Large circle shrinks (anticipation) → explosion damages enemies (payoff). The player watches the whole arc.
- **Earthquake**: Full map-wide effect + screen shake. Player reaction: "Oh yeah, the thing happened."

Anti-patterns:
- Skill fires but player can't tell what it did
- Effect is visually underwhelming relative to the cooldown/cost
- Damage happens with no visual feedback connecting skill to result

### Element Identities

| Element | Role | How It Helps |
|---------|------|-------------|
| Fire | Chain/Bounce | Arrows chain between enemies, hitting multiple targets per shot |
| Ice | Control/Time | Slows, freezes, buys time for all mages to shoot |
| Earth | Area Damage | Splash, AoE, hitting clusters simultaneously |
| Air | Speed + Precision | More arrows, crits, raw throughput |

---

## Upgrades

- Upgrades should be impactful (~2x power jump), not small incremental stats
- Only add an upgrade where it feels good — not every skill needs one
- Mage star purchases already fill the "drip feed" purchasing role
- Every upgrade should serve one of the Big 5
- Always unlock at a star boundary (6, 11, 16, 21, 26, 31...) but pricing may be anywhere in that star bracket (e.g. an upgrade unlocked at 11★ may cost anywhere between the cost of 11★–16★ mages)

### Star Bracket Reference

Star merge costs follow `100 * 4^totalStars`:

| Bracket | Unlock Stars | Merge cost range |
|---------|-------------|-----------------|
| Early | 6★ | ~400K – 400M |
| Mid | 11★ | ~400M – 400B |
| Late | 16★ | ~400B – 400T |
| End | 21★ | ~400T+ |
