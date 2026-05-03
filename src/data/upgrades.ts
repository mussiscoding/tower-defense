import type { ShopItem, ElementData, MageProgress } from "../types/GameState";
import type { GameState } from "../types/GameState";
import type { ElementType } from "./elements";
import { getAvailableElements, getBaseDamageWithLevelBonus } from "./elements";
import { getStarDamageMultiplier } from "../utils/starSystem";

export interface UpgradeEffect {
  (state: GameState): GameState;
}

export interface UpgradeShopItem extends ShopItem {
  effect: UpgradeEffect;
  prerequisiteSkill?: string; // ID of the skill that must be purchased first
  upgradeAmount?: number;
}

// Helper function to create upgrades with dynamic descriptions
const createUpgrade = (config: {
  id: string;
  name: string;
  upgradeAmount: number;
  cost: number;
  prerequisiteSkill: string;
  costScalingFactor?: number;
  unit?: string; // e.g., "%", "shots", "s", "radius"
  descriptionSuffix?: string; // custom description ending
}): UpgradeShopItem => ({
  id: config.id,
  name: config.name,
  description: config.unit === "s"
    ? `Increase ${config.name.toLowerCase()} +${config.upgradeAmount / 1000}s${config.descriptionSuffix || ""}`
    : `Increase ${config.name.toLowerCase()} +${config.upgradeAmount}${config.unit || ""}${config.descriptionSuffix || ""}`,
  shortName: config.unit === "s"
    ? `+${config.upgradeAmount / 1000}s`
    : `+${config.upgradeAmount}${config.unit || ""}`,
  cost: config.cost,
  type: "upgrade",
  costScalingFactor: config.costScalingFactor || 2.0,
  prerequisiteSkill: config.prerequisiteSkill,
  upgradeAmount: config.upgradeAmount,
  effect: (state: GameState) => {
    const currentUpgrades = state.purchases[config.id] || 0;
    return {
      ...state,
      purchases: {
        ...state.purchases,
        [config.id]: currentUpgrades + 1,
      },
    };
  },
});

export const allUpgrades: UpgradeShopItem[] = [
  // Fire element ability upgrades
  createUpgrade({
    id: "fire_burn_damage_upgrade",
    name: "Burn Damage",
    upgradeAmount: 1,
    cost: 1000,
    prerequisiteSkill: "fire_burn",
    descriptionSuffix: " of tower damage",
    unit: "%",
  }),
  createUpgrade({
    id: "fire_percentage_damage_upgrade",
    name: "Percentage Health Damage",
    upgradeAmount: 5,
    cost: 5000,
    prerequisiteSkill: "fire_percentage_damage",
    unit: "%",
  }),
  createUpgrade({
    id: "fire_lightning_bolt_cooldown_upgrade",
    name: "Lightning Bolt Cooldown",
    upgradeAmount: 1000, // 1 second reduction
    cost: 50000,
    prerequisiteSkill: "fire_lightning_bolt",

    unit: "s",
    descriptionSuffix: " cooldown reduction",
  }),
  // Ice element ability upgrades
  createUpgrade({
    id: "ice_slow_effect_upgrade",
    name: "Slow Effect",
    upgradeAmount: 1,
    cost: 1000,
    prerequisiteSkill: "ice_slow",
    unit: "%",
  }),
  // Earth element ability upgrades
  createUpgrade({
    id: "earth_splash_damage_upgrade",
    name: "Splash Damage",
    upgradeAmount: 5,
    cost: 1000,
    prerequisiteSkill: "earth_splash",
    unit: "%",
  }),

  createUpgrade({
    id: "earth_splash_radius_upgrade",
    name: "Splash Radius",
    upgradeAmount: 1,
    cost: 10000,
    prerequisiteSkill: "earth_splash",
    unit: "",
    descriptionSuffix: " radius",
  }),
  // Air element ability upgrades
  createUpgrade({
    id: "air_burst_shots_upgrade",
    name: "Burst Shots",
    upgradeAmount: 1,
    cost: 1000,
    costScalingFactor: 10,
    prerequisiteSkill: "air_burst",
    unit: "",
    descriptionSuffix: " shot",
  }),

  createUpgrade({
    id: "air_burst_cooldown_upgrade",
    name: "Burst Cooldown",
    upgradeAmount: 1000,
    cost: 10000,
    prerequisiteSkill: "air_burst",
    unit: "s",
    descriptionSuffix: " cooldown reduction",
  }),
  createUpgrade({
    id: "air_critical_hit_damage_upgrade",
    name: "Critical Hit Damage",
    upgradeAmount: 0.5,
    cost: 10000,
    prerequisiteSkill: "air_critical_hit",
    unit: "x",
    descriptionSuffix: " critical hit damage",
  }),
];

/**
 * Get the strongest mage's effective damage (base + level + star multiplier).
 */
export function getStrongestMageDamage(
  elements: Record<ElementType, ElementData>,
  mageProgress: Record<ElementType, MageProgress>
): number {
  let strongest = 0;
  for (const elementType of getAvailableElements()) {
    const elementData = elements[elementType];
    if (!elementData) continue;
    const progress = mageProgress[elementType];
    const baseDmg = getBaseDamageWithLevelBonus(elementType, elementData.level);
    const starMult = getStarDamageMultiplier(progress);
    strongest = Math.max(strongest, Math.floor(baseDmg * starMult));
  }
  return strongest;
}

export const empowerClickUpgrade: UpgradeShopItem = {
  id: "empower_click",
  name: "Empower Click",
  description: "Set click damage to half your strongest mage's damage",
  shortName: "Empower",
  cost: 1000,
  type: "upgrade",
  costScalingFactor: 10,
  effect: (state: GameState) => state, // Handled specially in purchase handler
};
