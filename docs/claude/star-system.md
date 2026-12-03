# Star/Merge System

**Covers:** `src/utils/starSystem.ts`, `src/types/GameState.ts` (MageProgress, MageTier)

## Tiers & Stars

10 tiers, 5 stars each = 50 max total stars per element.

```
Tier 0: Initiate     (stars 1-5)    color: #B8912E (bronze 1)
Tier 1: Apprentice   (stars 6-10)   color: #D4944A (bronze 2)
Tier 2: Journeyman   (stars 11-15)  color: #DAA520 (bronze 3)
Tier 3: Adept        (stars 16-20)  color: #9999A8 (silver 1)
Tier 4: Mage         (stars 21-25)  color: #C0C0C0 (silver 2)
Tier 5: Sorcerer     (stars 26-30)  color: #E0E0E8 (silver 3)
Tier 6: Magus        (stars 31-35)  color: #B8860B (gold 1)
Tier 7: Archmage     (stars 36-40)  color: #FFD700 (gold 2)
Tier 8: Grand Magus  (stars 41-45)  color: #FFE55C (gold 3)
Tier 9: Archon       (stars 46-50)  color: #FFFFFF (white, max)
```

## MageProgress Type

```typescript
interface MageProgress {
  stars: number;    // 1-5 within current tier
  tier: MageTier;   // "initiate" | "apprentice" | ... | "archon"
}
```

## Key Functions

### `getTotalStars(progress)`
```
tierIndex * 5 + stars
// Example: journeyman + 3 stars = 2*5 + 3 = 13
```

### `progressFromTotalStars(n)`
```
tierIndex = floor((n-1) / 5)
stars = n - tierIndex * 5
```

### `advanceStar(progress)`
Returns next star position. Caps at 50 (Archon 5).

### `getStarDamageMultiplier(progress)`
```
3^(totalStars - 1)
```
| Stars | Multiplier |
|-------|-----------|
| 1 | 1x |
| 2 | 3x |
| 5 | 81x |
| 10 | 19,683x |
| 20 | ~1.2 billion |
| 50 | ~8.6 x 10^23 |

### `getStarUpgradeCost(progress)` — next star
500 for the 2nd star, x3 a star through Initiate, then x4 a star from Apprentice on:
```
totalStars < 5:  500 * 3^(totalStars - 1)
totalStars >= 5: 13,500 * 4^(totalStars - 4)
```
| Stars | Cost of the next |
|-------|------|
| 1 | 500 |
| 2 | 1,500 |
| 3 | 4,500 |
| 4 | 13,500 |
| 5 | 54,000 |
| 10 | ~55M |

(Until Dec 2026 it was `125 * 4^totalStars` throughout, so every price from Apprentice on was 2.4x what it is now; balance checkpoints 1-3 were played on that.)

### `getHireMageCost(progress)` — hire the element's mage
```
floor(100 * 4^(totalStars - 1))
```
100 gold in a new game (1 star).

## One Mage Per Element

Each element has exactly one mage, at `MAGE_Y[element]`. The mage-shop button hires it, then each further purchase adds a star (`advanceStar`, `recalculateElementDamage`, a star-up burst via `mergeAnimations`; `totalMerges` counts star-ups). Saves with two mages of an element keep one and refund the other's hire cost.

## How Stars Affect Stats

Stars only affect **damage** via the multiplier. Attack speed and range are unchanged.

```typescript
// In recalculateElementDamage() (mutations.ts):
starMultiplier = getStarDamageMultiplier(mageProgress[type]);
baseStats.damage = floor(getBaseDamageWithLevelBonus(type, level) * starMultiplier);
```

## Don't Do This

- **Don't forget to call `recalculateElementDamage()` after star changes** — damage won't update
- **Don't confuse stars (1-5) with totalStars (1-50)** — `progress.stars` is within-tier, `getTotalStars()` is absolute
- **Don't assume linear scaling** — it's `3^n`, so each star triples damage. This is intentional.
- **Don't add star-based features without considering endgame** — at 50 stars the multiplier is ~10^23
