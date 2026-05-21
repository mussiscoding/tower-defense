# Upgrades & Shop

> Also read: [design-philosophy.md](design-philosophy.md)

**Covers:** `src/data/upgrades.ts`, `src/data/shopItems.ts`, `src/utils/skills.ts` (value calculation)

## Upgrade Definition

```typescript
interface UpgradeShopItem extends ShopItem {
  id: string;
  name: string;
  description: string;
  cost: number;                    // Base cost before scaling
  costScalingFactor: number;       // Multiplied per purchase
  effect: (state: GameState) => GameState;  // Just increments purchases[id]
  prerequisiteSkill?: string;      // Skill that must be purchased first
  upgradeAmount?: number;          // Value added per purchase
  requiredStars?: number | ((purchaseCount: number) => number);  // Star gate
}
```

## Cost Formula

```
finalCost = floor(baseCost * costScalingFactor^purchaseCount)
```

Computed by `getCurrentPrice()` in `shopItems.ts`.

| Scaling Factor | Pattern | Use Case |
|---------------|---------|----------|
| 1 | One-time purchase | Simple unlocks (area +8px) |
| 5 | Moderate scaling | Castle HP |
| 10 | Fast scaling | Click damage |
| 100 | Very fast | Repeatable upgrades |
| 1024 | Extreme | Powerful repeatables (bounce count, mine cap) |

## Star Requirements

Upgrades are gated behind star progress:

- **Static:** `requiredStars: 6` — always needs 6 stars
- **Dynamic:** `requiredStars: (purchaseCount) => 6 + purchaseCount * 5` — increases each purchase
  - Purchase 0: 6 stars, Purchase 1: 11 stars, Purchase 2: 16 stars...
- **Maxed sentinel:** `UPGRADE_MAXED_STARS = 999` — upgrade fully purchased

Use `getUpgradeRequiredStars(upgrade, purchaseCount)` to handle both cases.

## How Upgrades Apply

Most upgrades just increment `purchases[upgradeId]`. The actual effect is applied at runtime:

```typescript
// In skill effect code:
const bounceCount = calculateSkillValue(
  SKILL_BASE_VALUES.fire_chain.bounceCount,  // base: 1
  "fire_chain_bounce_upgrade",                // upgrade ID
  purchases                                    // current purchases
);
// Result: 1 + (purchases["fire_chain_bounce_upgrade"] * upgradeAmount)
```

**`calculateSkillValue(baseValue, upgradeId, purchases, maxValue?)`** in `skills.ts`:
```
result = baseValue + (upgradeCount * upgradeAmount)
capped at maxValue if provided
```

**`calculateCooldownValue(baseValue, cooldownUpgradeId, purchases, minNumber?)`** in `skills.ts`:
```
result = baseValue - (upgradeCount * upgradeAmount)
floored at minNumber if provided
```

## Special Upgrades (not in main array)

```typescript
castleMaxHpUpgrade  // id: "castle_max_hp", cost: 500, scaling: 5x
empowerClickUpgrade // id: "empower_click", cost: 1000, scaling: 10x
```

These have special handling in the purchase flow (not just increment + runtime lookup).

## Shop Items (`shopItems.ts`)

```typescript
export const shopItems = [...allUpgrades, empowerClickUpgrade];
// Note: castleMaxHpUpgrade is NOT in shopItems (special handling)
```

## Don't Do This

- **Don't forget `prerequisiteSkill`** — upgrades for a skill should require the skill to be purchased first
- **Don't use scaling factor 1 for repeatable upgrades** — cost never increases, player buys infinitely
- **Don't add upgrades without connecting them** — the upgrade ID must be referenced in the skill's `calculateSkillValue()` call or it does nothing
- **Don't forget star requirements** for powerful upgrades — use dynamic requirements to pace across progression
