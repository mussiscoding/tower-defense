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
  maxPurchases?: number;           // Cap on purchases; no cap when unset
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

## Pacing by price, not locks

Upgrades aren't locked behind mage stars; price alone paces them. With x1024 scaling each purchase costs about what a whole tier of stars does, so the player chooses between the next star and the next upgrade rather than having it chosen for them. Price a new upgrade so each purchase costs at least what reaching the tier you'd expect it at costs (gold to buy that element's stars up to Apprentice 6, Journeyman 11, Adept 16...); otherwise it's affordable far too early.

`maxPurchases` caps an upgrade; `isUpgradeMaxed(upgrade, purchases)` checks it. Maxed upgrades stay in the shop, greyed out with no price and a "Maxed" tag, sorted to the bottom, so the player can see what they own and the shop doesn't empty out.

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
- **Don't let a cooldown upgrade reach 0** — give it `maxPurchases` so base − max × amount stays sensible. `calculateActualCooldown` floors every cooldown at 1s as a backstop (at 0 a skill fires every tick).
- **Don't underprice an upgrade** — with no star locks, a cheap upgrade (or slow scaling, like x100) is bought tiers earlier than intended
