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

### `getStarUpgradeCost(progress)` — merge cost
```
floor(100 * 4^totalStars)
```
| Stars | Cost |
|-------|------|
| 1 | 400 |
| 2 | 1,600 |
| 5 | 102,400 |
| 10 | ~105M |

### `getTrainMageCost(progress)` — buy 2nd mage cost
```
floor(100 * 4^(totalStars - 1))
```
Always 1/4 of merge cost — ensures 2nd mage is affordable after merging.

## Merge Flow

1. Player has two mages of the same element (both at same star level)
2. Pays merge cost: `getStarUpgradeCost(progress)`
3. Both mages merge into one at `advanceStar(progress)`
4. `recalculateElementDamage()` updates `baseStats.damage` with new star multiplier
5. Player can then train a new 2nd mage at `getTrainMageCost(newProgress)`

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
