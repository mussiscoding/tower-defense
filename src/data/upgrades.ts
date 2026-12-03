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
  maxPurchases?: number; // no cap when unset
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
  maxPurchases?: number;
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
    maxPurchases: config.maxPurchases,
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
  }),
  createUpgrade({
    id: "fire_ring_of_fire_rings_upgrade",
    name: "Ring of Fire Rings",
    upgradeAmount: 1,
    cost: 50000000, // 50M, 51B, 52T, 54Q: each ring widens the area a lot, so they come slowly
    prerequisiteSkill: "fire_ring_of_fire",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " extra ring",
    maxPurchases: 4,
  }),
  createUpgrade({
    id: "fire_flame_burst_range_upgrade",
    name: "Flame Burst Range",
    upgradeAmount: 16, // +20% of the 80px base per purchase
    cost: 1000000,
    prerequisiteSkill: "fire_flame_burst",
    costScalingFactor: 1024,
    unit: "px",
    maxPurchases: 5,
  }),
  createUpgrade({
    id: "fire_dragon_flight_upgrade",
    name: "Dragon Flight",
    upgradeAmount: 3000,
    cost: 1000000000000000, // 1Q
    prerequisiteSkill: "fire_dragon",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " flight (a slower pass, more breaths)",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "fire_phoenix_souls_upgrade",
    name: "Phoenix Hunger",
    upgradeAmount: -8,
    cost: 50000000000000000, // 50Q
    prerequisiteSkill: "fire_phoenix",
    costScalingFactor: 1024,
    description: "8 fewer souls to hatch the phoenix",
    maxPurchases: 3,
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
  }),
  createUpgrade({
    id: "fire_lightning_bolt_cooldown_upgrade",
    name: "Lightning Bolt Cooldown",
    upgradeAmount: 2000, // 10s -> 4s at most
    cost: 5000000000000000,
    prerequisiteSkill: "fire_lightning_bolt",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " cooldown reduction",
    maxPurchases: 3,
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
  }),
  // Ice element ability upgrades
  createUpgrade({
    id: "ice_permafrost_freeze_upgrade",
    name: "Permafrost Duration",
    upgradeAmount: 500, // +0.5s per purchase
    cost: 3000000,
    prerequisiteSkill: "ice_permafrost",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " freeze duration",
    maxPurchases: 4,
  }),
  createUpgrade({
    id: "ice_blizzard_area_upgrade",
    name: "Blizzard Area",
    upgradeAmount: 33, // 80px -> 113px radius (doubles area)
    cost: 2000000000, // 2B
    prerequisiteSkill: "ice_blizzard",
    costScalingFactor: 1,
    unit: "px",
    descriptionSuffix: " radius (2x area)",
    maxPurchases: 1,
  }),
  createUpgrade({
    id: "ice_snow_bank_permafrost_upgrade",
    name: "Snow Bank Permafrost",
    upgradeAmount: 1, // boolean toggle (1 purchase = enabled)
    cost: 5000000000000, // 5T
    prerequisiteSkill: "ice_snow_bank",
    costScalingFactor: 1,
    displayAmount: "freeze",
    descriptionSuffix: " enemies for 0.5s on first contact",
    maxPurchases: 1,
  }),
  createUpgrade({
    id: "ice_snowball_size_upgrade",
    name: "Snowball Size",
    upgradeAmount: 10,
    cost: 50000000000000000, // 50Q
    prerequisiteSkill: "ice_snowball",
    costScalingFactor: 1024,
    unit: "px",
    descriptionSuffix: " final radius",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "ice_wall_hold_upgrade",
    name: "Ice Wall Strength",
    upgradeAmount: 5000,
    cost: 5000000000000000, // 5Q
    prerequisiteSkill: "ice_wall",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " of enemy hacking",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "ice_frozen_dead_max_upgrade",
    name: "Frozen Dead Thralls",
    upgradeAmount: 1,
    cost: 500000000000000, // 500T
    prerequisiteSkill: "ice_frozen_dead",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " thrall",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "ice_lens_shards_upgrade",
    name: "Ice Lens Shards",
    upgradeAmount: 1,
    cost: 1000000000000000, // 1Q
    prerequisiteSkill: "ice_lens",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " shard",
    maxPurchases: 1,
  }),
  createUpgrade({
    id: "ice_snow_bank_duration_upgrade",
    name: "Snow Bank Duration",
    upgradeAmount: 2000, // +2s per purchase
    cost: 1000000000, // 1B
    prerequisiteSkill: "ice_snow_bank",
    costScalingFactor: 500, // 1B, 500B
    unit: "s",
    descriptionSuffix: " duration",
    maxPurchases: 2,
  }),
  // Earth element ability upgrades
  createUpgrade({
    id: "earth_splash_area_upgrade",
    name: "Splash Area",
    upgradeAmount: 25, // radius 50 → 75 → 100px, each about doubling the area
    cost: 600000, // 600K, then 5T: a second chance for Rubble to matter later
    prerequisiteSkill: "earth_splash",
    costScalingFactor: 8333333,
    unit: "px",
    descriptionSuffix: " radius",
    maxPurchases: 2,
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
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "earth_land_mine_damage_upgrade",
    name: "Spore Damage",
    description: "Double spore trap explosion damage",
    upgradeAmount: 1,
    cost: 2000000000, // 2B
    prerequisiteSkill: "earth_land_mines",
    costScalingFactor: 1,
    maxPurchases: 1,
  }),
  createUpgrade({
    id: "earth_fissure_hits_upgrade",
    name: "Vine Whip Frequency",
    description: "Reduce vine whip attacks required by 1",
    upgradeAmount: -1, // Negative: reduces hits required
    cost: 400000000, // 400M
    prerequisiteSkill: "earth_fissure",
    costScalingFactor: 1024,
    maxPurchases: 5,
  }),
  createUpgrade({
    id: "earth_mortar_count_upgrade",
    name: "Rockfall Count",
    upgradeAmount: 1, // +1 mortar per purchase (1→5)
    cost: 2000000000, // 2B
    prerequisiteSkill: "earth_mortars",
    costScalingFactor: 1024, // 2B, 2T, 2Q, 2Qi
    unit: "",
    descriptionSuffix: " boulder",
    maxPurchases: 4,
  }),
  createUpgrade({
    id: "earth_earthquake_cooldown_upgrade",
    name: "Earthquake Cooldown",
    upgradeAmount: 15000, // 15 second reduction
    cost: 500000000000000, // 500T
    prerequisiteSkill: "earth_earthquake",
    costScalingFactor: 1024, // 500T, 500Q
    unit: "s",
    descriptionSuffix: " cooldown reduction",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "earth_echo_window_upgrade",
    name: "Echo Window",
    upgradeAmount: 2000,
    cost: 5000000000000000, // 5Q
    prerequisiteSkill: "earth_echo",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " of echoing",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "earth_boulder_stun_upgrade",
    name: "Boulder Stun",
    upgradeAmount: 500,
    cost: 500000000000000, // 500T
    prerequisiteSkill: "earth_rolling_boulder",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " stun",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "earth_golem_duration_upgrade",
    name: "Golem Lifetime",
    upgradeAmount: 5000,
    cost: 50000000000000000, // 50Q
    prerequisiteSkill: "earth_golem",
    costScalingFactor: 1024,
    unit: "s",
    descriptionSuffix: " lifetime",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "earth_corpse_bloom_attacks_upgrade",
    name: "Extra Thorns",
    upgradeAmount: 1, // +1 attack per purchase (2→3→4)
    cost: 250000000000000, // 250T
    prerequisiteSkill: "earth_corpse_bloom",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " thorns",
    maxPurchases: 2,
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
    maxPurchases: 5,
  }),
  createUpgrade({
    id: "air_critical_hit_damage_upgrade",
    name: "Critical Hit Damage",
    upgradeAmount: 0.5,
    cost: 20000000, // 20M
    prerequisiteSkill: "air_critical_hit",
    costScalingFactor: 1024,
    unit: "x",
    descriptionSuffix: " crit multiplier",
    maxPurchases: 6,
  }),
  createUpgrade({
    id: "air_double_speed_multiplier_upgrade",
    name: "Attack Speed Multiplier",
    description: "Increase attack speed buff from 2x to 4x",
    upgradeAmount: 2, // +2x (2→4)
    cost: 2000000000, // 2B
    prerequisiteSkill: "air_double_attack_speed",
    costScalingFactor: 1,
    maxPurchases: 1,
  }),
  createUpgrade({
    id: "air_double_speed_duration_upgrade",
    name: "Attack Speed Duration",
    upgradeAmount: 2000, // +2s per purchase
    cost: 5000000000000, // 5T
    prerequisiteSkill: "air_double_attack_speed",
    costScalingFactor: 1024, // 5T, 5Q
    unit: "s",
    descriptionSuffix: " duration",
    maxPurchases: 2,
  }),
  createUpgrade({
    id: "vortex_pull_radius_upgrade",
    name: "Vortex Radius",
    description: "Double vortex pull radius",
    upgradeAmount: 120, // 120→240px (doubles radius)
    cost: 400000000, // 400M
    prerequisiteSkill: "air_vortex",
    costScalingFactor: 1,
    maxPurchases: 1,
  }),
  createUpgrade({
    id: "vortex_pull_strength_upgrade",
    name: "Vortex Strength",
    description: "Double vortex pull strength",
    upgradeAmount: 2, // 2→4 px per tick (doubles strength)
    cost: 5000000000000, // 5T
    prerequisiteSkill: "air_vortex",
    costScalingFactor: 1,
    maxPurchases: 1,
  }),
  createUpgrade({
    id: "air_updraft_reach_upgrade",
    name: "Updraft Reach",
    upgradeAmount: 15,
    cost: 500000000000000, // 500T
    prerequisiteSkill: "air_updraft",
    costScalingFactor: 1024,
    unit: "px",
    descriptionSuffix: " lift radius",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "air_gust_force_upgrade",
    name: "Gust Force",
    upgradeAmount: 20,
    cost: 50000000000000, // 50T
    prerequisiteSkill: "air_gust",
    costScalingFactor: 1024,
    unit: "px",
    descriptionSuffix: " pushback",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "air_mirror_image_copies_upgrade",
    name: "Mirror Image Copies",
    upgradeAmount: 1,
    cost: 1000000000000000, // 1Q
    prerequisiteSkill: "air_mirror_image",
    costScalingFactor: 1024,
    unit: "",
    descriptionSuffix: " copy",
    maxPurchases: 2,
  }),
  createUpgrade({
    id: "air_wind_blade_threshold_upgrade",
    name: "Wind Blade Edge",
    upgradeAmount: 5,
    cost: 50000000000000000, // 50Q
    prerequisiteSkill: "air_wind_blade",
    costScalingFactor: 1024,
    unit: "%",
    descriptionSuffix: " execute threshold",
    maxPurchases: 3,
  }),
  createUpgrade({
    id: "air_tornado_cooldown_upgrade",
    name: "Tornado Cooldown",
    upgradeAmount: 10000, // 10s reduction per purchase
    cost: 500000000000000, // 500T
    prerequisiteSkill: "air_tornado",
    costScalingFactor: 1024, // 500T, 500Q, 500Qi
    unit: "s",
    descriptionSuffix: " cooldown reduction",
    maxPurchases: 3,
  }),
];

export function isUpgradeMaxed(upgrade: UpgradeShopItem, purchases: Record<string, number>): boolean {
  return upgrade.maxPurchases !== undefined && (purchases[upgrade.id] || 0) >= upgrade.maxPurchases;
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
