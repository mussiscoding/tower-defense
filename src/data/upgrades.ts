import type { ShopItem, ElementData, MageProgress } from "../types/GameState";
import type { GameState } from "../types/GameState";
import type { ElementType } from "./elements";
import { getAvailableElements, getBaseDamageWithLevelBonus } from "./elements";
import { getStarDamageMultiplier } from "../utils/starSystem";

// Sentinel value: when requiredStars returns this, the upgrade is maxed out
export const UPGRADE_MAXED_STARS = 999;

export interface UpgradeEffect {
  (state: GameState): GameState;
}

export interface UpgradeShopItem extends ShopItem {
  effect: UpgradeEffect;
  prerequisiteSkill?: string; // ID of the skill that must be purchased first
  upgradeAmount?: number;
  requiredStars?: number | ((purchaseCount: number) => number); // Stars needed to unlock (or per-purchase function)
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
  displayAmount?: string; // override for display (e.g., "+0.5s" when upgradeAmount is 0.5)
  descriptionSuffix?: string; // custom description ending
  description?: string; // full override for description
  requiredStars?: number | ((purchaseCount: number) => number);
}): UpgradeShopItem => {
  const displayAmt = config.displayAmount
    ?? (config.unit === "s" ? `${config.upgradeAmount / 1000}s` : `${config.upgradeAmount}${config.unit || ""}`);
  return {
    id: config.id,
    name: config.name,
    description: config.description ?? `Increase ${config.name.toLowerCase()} +${displayAmt}${config.descriptionSuffix || ""}`,
    cost: config.cost,
    type: "upgrade",
    costScalingFactor: config.costScalingFactor || 2.0,
    prerequisiteSkill: config.prerequisiteSkill,
    upgradeAmount: config.upgradeAmount,
    requiredStars: config.requiredStars,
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
  };
};

export const allUpgrades: UpgradeShopItem[] = [
  // Fire element ability upgrades
  createUpgrade({
    id: "fire_chain_bounce_upgrade",
    name: "Chain Bounces",
    upgradeAmount: 1,
    cost: 600000,
    prerequisiteSkill: "fire_chain",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " extra bounce",
    requiredStars: (purchaseCount) => 6 + purchaseCount * 5, // 6, 11, 16, 21, ...
  }),
  createUpgrade({
    id: "fire_flame_burst_range_upgrade",
    name: "Flame Burst Range",
    upgradeAmount: 16, // +20% of the 80px base per purchase
    cost: 1000000,
    prerequisiteSkill: "fire_flame_burst",
    costScalingFactor: 1024,
    unit: "px",
    requiredStars: (purchaseCount) => purchaseCount >= 5 ? UPGRADE_MAXED_STARS : [6, 11, 16, 21, 26][purchaseCount], // max 5
  }),
  createUpgrade({
    id: "fire_chain_split_upgrade",
    name: "Chain Split",
    upgradeAmount: 1,
    cost: 1000000000,
    prerequisiteSkill: "fire_chain_reaction",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " extra split target",
    requiredStars: 11,
  }),
  createUpgrade({
    id: "fire_lightning_bolt_cooldown_upgrade",
    name: "Lightning Bolt Cooldown",
    upgradeAmount: 5000, // 5 second reduction
    cost: 5000000000000000,
    prerequisiteSkill: "fire_lightning_bolt",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " cooldown reduction",
    requiredStars: 21,
  }),
  createUpgrade({
    id: "fire_firestorm_duration_upgrade",
    name: "Firestorm Duration",
    upgradeAmount: 1000, // +1s per purchase
    cost: 500000000000000,
    prerequisiteSkill: "fire_firestorm",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " duration",
    requiredStars: 21,
  }),
  createUpgrade({
    id: "fire_fatal_bonds_targets_upgrade",
    name: "Fatal Bonds Targets",
    upgradeAmount: 3,
    cost: 5000000000000,
    prerequisiteSkill: "fire_fatal_bonds",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " extra targets",
    requiredStars: (purchaseCount) => 16 + purchaseCount * 5,
  }),
  // Ice element ability upgrades
  createUpgrade({
    id: "ice_permafrost_freeze_upgrade",
    name: "Permafrost Duration",
    upgradeAmount: 500, // +0.5s per purchase
    cost: 3000000,
    prerequisiteSkill: "ice_permafrost",
    costScalingFactor: 100, // 3M, 300M, 30B, 3T (fits 6*, 11*, 16*, 21* brackets)
    descriptionSuffix: " freeze duration",
    requiredStars: (purchaseCount) => purchaseCount >= 4 ? UPGRADE_MAXED_STARS : [6, 11, 16, 21][purchaseCount], // max 4
  }),
  createUpgrade({
    id: "ice_blizzard_area_upgrade",
    name: "Blizzard Area",
    upgradeAmount: 33, // 80px -> 113px radius (doubles area)
    cost: 2000000000, // 2B — within 11* bracket (400M-400B)
    prerequisiteSkill: "ice_blizzard",
    costScalingFactor: 1,
    unit: "px",
    descriptionSuffix: " radius (2x area)",
    requiredStars: (purchaseCount) => purchaseCount >= 1 ? UPGRADE_MAXED_STARS : 11, // max 1 purchase
  }),
  createUpgrade({
    id: "ice_snow_bank_permafrost_upgrade",
    name: "Snow Bank Permafrost",
    upgradeAmount: 1, // boolean toggle (1 purchase = enabled)
    cost: 5000000000000, // 5T — within 16* bracket (400B-400T)
    prerequisiteSkill: "ice_snow_bank",
    costScalingFactor: 1,
    displayAmount: "freeze",
    descriptionSuffix: " enemies for 0.5s on first contact",
    requiredStars: (purchaseCount) => purchaseCount >= 1 ? UPGRADE_MAXED_STARS : 16, // max 1 purchase
  }),
  createUpgrade({
    id: "ice_snow_bank_duration_upgrade",
    name: "Snow Bank Duration",
    upgradeAmount: 2000, // +2s per purchase
    cost: 1000000000, // 1B — within 11* bracket (400M-400B)
    prerequisiteSkill: "ice_snow_bank",
    costScalingFactor: 500, // 1B, 500B (fits 11*, 16* brackets)
    descriptionSuffix: " duration",
    requiredStars: (purchaseCount) => purchaseCount >= 2 ? UPGRADE_MAXED_STARS : [11, 16][purchaseCount], // max 2
  }),
  // Earth element ability upgrades
  createUpgrade({
    id: "earth_splash_area_upgrade",
    name: "Splash Area",
    upgradeAmount: 8, // radius 20 → 28px (doubles area: r × √2 ≈ 28)
    cost: 600000,
    prerequisiteSkill: "earth_splash",
    costScalingFactor: 1,
    unit: "px",
    descriptionSuffix: " radius (2x area)",
    requiredStars: (purchaseCount) => purchaseCount >= 1 ? UPGRADE_MAXED_STARS : 6, // max 1
  }),
  createUpgrade({
    id: "earth_land_mine_cap_upgrade",
    name: "Spore Capacity",
    upgradeAmount: 3, // +3 mines per purchase (5→8→11→14)
    cost: 600000,
    prerequisiteSkill: "earth_land_mines",
    costScalingFactor: 1024, // 600K, 600M, 600B
    unit: "",
    descriptionSuffix: " max traps",
    requiredStars: (purchaseCount) => purchaseCount >= 3 ? UPGRADE_MAXED_STARS : [6, 11, 16][purchaseCount],
  }),
  createUpgrade({
    id: "earth_land_mine_damage_upgrade",
    name: "Spore Damage",
    description: "Double spore trap explosion damage",
    upgradeAmount: 1,
    cost: 2000000000, // 2B — within 11★ bracket
    prerequisiteSkill: "earth_land_mines",
    costScalingFactor: 1,
    requiredStars: (purchaseCount) => purchaseCount >= 1 ? UPGRADE_MAXED_STARS : 11,
  }),
  createUpgrade({
    id: "earth_fissure_hits_upgrade",
    name: "Vine Whip Frequency",
    description: "Reduce vine whip attacks required by 1",
    upgradeAmount: -1, // Negative: reduces hits required
    cost: 400000000, // 400M — within 11★ bracket
    prerequisiteSkill: "earth_fissure",
    costScalingFactor: 1024,
    requiredStars: (purchaseCount) => purchaseCount >= 5 ? UPGRADE_MAXED_STARS : [11, 16, 21, 26, 31][purchaseCount],
  }),
  createUpgrade({
    id: "earth_mortar_count_upgrade",
    name: "Rockfall Count",
    upgradeAmount: 1, // +1 mortar per purchase (1→5)
    cost: 2000000000, // 2B — within 11★ bracket
    prerequisiteSkill: "earth_mortars",
    costScalingFactor: 1024, // 2B, 2T, 2Q, 2Qi
    unit: "",
    descriptionSuffix: " boulder",
    requiredStars: (purchaseCount) => purchaseCount >= 4 ? UPGRADE_MAXED_STARS : [11, 16, 21, 26][purchaseCount],
  }),
  createUpgrade({
    id: "earth_earthquake_cooldown_upgrade",
    name: "Earthquake Cooldown",
    upgradeAmount: 15000, // 15 second reduction
    cost: 500000000000000, // 500T — within 21★ bracket
    prerequisiteSkill: "earth_earthquake",
    costScalingFactor: 1024, // 500T, 500Q
    unit: "s",
    descriptionSuffix: " cooldown reduction",
    requiredStars: (purchaseCount) => purchaseCount >= 3 ? UPGRADE_MAXED_STARS : [21, 26, 31][purchaseCount],
  }),
  createUpgrade({
    id: "earth_corpse_bloom_attacks_upgrade",
    name: "Extra Thorns",
    upgradeAmount: 1, // +1 attack per purchase (2→3→4)
    cost: 25000000000000, // 25T — within 21★ bracket
    prerequisiteSkill: "earth_corpse_bloom",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " thorns",
    requiredStars: (purchaseCount) => purchaseCount >= 2 ? UPGRADE_MAXED_STARS : [21, 26][purchaseCount],
  }),
  // Air element ability upgrades
  createUpgrade({
    id: "air_burst_shots_upgrade",
    name: "Burst Shots",
    upgradeAmount: 1,
    cost: 600000,
    costScalingFactor: 1024,
    prerequisiteSkill: "air_burst",
    unit: "",
    descriptionSuffix: " shot per burst",
    requiredStars: (purchaseCount) => purchaseCount >= 5 ? UPGRADE_MAXED_STARS : [6, 11, 16, 21, 26][purchaseCount],
  }),
  createUpgrade({
    id: "air_critical_hit_damage_upgrade",
    name: "Critical Hit Damage",
    upgradeAmount: 0.5,
    cost: 600000,
    prerequisiteSkill: "air_critical_hit",
    costScalingFactor: 1024,
    unit: "x",
    descriptionSuffix: " crit multiplier",
    requiredStars: (purchaseCount) => purchaseCount >= 6 ? UPGRADE_MAXED_STARS : [6, 11, 16, 21, 26, 31][purchaseCount],
  }),
  createUpgrade({
    id: "air_double_speed_multiplier_upgrade",
    name: "Attack Speed Multiplier",
    description: "Increase attack speed buff from 2x to 4x",
    upgradeAmount: 2, // +2x (2→4)
    cost: 2000000000, // 2B — within 11★ bracket
    prerequisiteSkill: "air_double_attack_speed",
    costScalingFactor: 1,
    requiredStars: (purchaseCount) => purchaseCount >= 1 ? UPGRADE_MAXED_STARS : 11,
  }),
  createUpgrade({
    id: "air_double_speed_duration_upgrade",
    name: "Attack Speed Duration",
    upgradeAmount: 2000, // +2s per purchase
    cost: 5000000000000, // 5T — within 16★ bracket
    prerequisiteSkill: "air_double_attack_speed",
    costScalingFactor: 1024, // 5T, 5Q
    unit: "s",
    descriptionSuffix: " duration",
    requiredStars: (purchaseCount) => purchaseCount >= 2 ? UPGRADE_MAXED_STARS : [16, 21][purchaseCount],
  }),
  createUpgrade({
    id: "vortex_pull_radius_upgrade",
    name: "Vortex Radius",
    description: "Double vortex pull radius",
    upgradeAmount: 50, // 50→100px (doubles radius)
    cost: 400000000, // 400M — within 11★ bracket
    prerequisiteSkill: "air_vortex",
    costScalingFactor: 1,
    requiredStars: (purchaseCount) => purchaseCount >= 1 ? UPGRADE_MAXED_STARS : 11,
  }),
  createUpgrade({
    id: "vortex_pull_strength_upgrade",
    name: "Vortex Strength",
    description: "Double vortex pull strength",
    upgradeAmount: 0.6, // 0.6→1.2 (doubles strength)
    cost: 5000000000000, // 5T — within 16★ bracket
    prerequisiteSkill: "air_vortex",
    costScalingFactor: 1,
    requiredStars: (purchaseCount) => purchaseCount >= 1 ? UPGRADE_MAXED_STARS : 16,
  }),
  createUpgrade({
    id: "air_tornado_cooldown_upgrade",
    name: "Tornado Cooldown",
    upgradeAmount: 10000, // 10s reduction per purchase
    cost: 500000000000000, // 500T — within 21★ bracket
    prerequisiteSkill: "air_tornado",
    costScalingFactor: 1024, // 500T, 500Q, 500Qi
    unit: "s",
    descriptionSuffix: " cooldown reduction",
    requiredStars: (purchaseCount) => purchaseCount >= 3 ? UPGRADE_MAXED_STARS : [21, 26, 31][purchaseCount],
  }),
];

/**
 * Get the required stars for a given upgrade at a given purchase count.
 * Returns 0 if no star requirement.
 */
export function getUpgradeRequiredStars(
  upgrade: UpgradeShopItem,
  purchaseCount: number
): number {
  if (!upgrade.requiredStars) return 0;
  if (typeof upgrade.requiredStars === "function")
    return upgrade.requiredStars(purchaseCount);
  return upgrade.requiredStars;
}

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

export const castleMaxHpUpgrade: UpgradeShopItem = {
  id: "castle_max_hp",
  name: "Fortify Castle",
  description: "5x castle max HP",
  cost: 500,
  type: "upgrade",
  costScalingFactor: 5,
  effect: (state: GameState) => state, // Handled specially in purchase handler
};

export const empowerClickUpgrade: UpgradeShopItem = {
  id: "empower_click",
  name: "Empower Click",
  description: "Set click damage to half your strongest mage's damage",
  cost: 1000,
  type: "upgrade",
  costScalingFactor: 10,
  effect: (state: GameState) => state, // Handled specially in purchase handler
};
