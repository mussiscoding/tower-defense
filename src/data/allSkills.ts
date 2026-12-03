import type {
  Skill,
  Enemy,
  Defender,
  SkillContext,
  SkillCategory,
} from "../types/GameState";

import { calculateSkillValue } from "../utils/skills";
import {
  fireChainOnHit,
  fireFlameBurstOnHit,
  shatterOnEnemyDeath,
  iceSlowOnHit,
  icePermafrostOnHit,
  earthSplashOnHit,
  airBurstOnAttack,
  airCriticalHitOnHit,
  fireRingOfFireGlobalCast,
  airGustGlobalCast,
  earthBoulderGlobalCast,
  iceSnowballGlobalCast,
  iceWallGlobalCast,
  airMirrorImageGlobalCast,
  earthGolemGlobalCast,
  fireDragonGlobalCast,
  earthEchoGlobalCast,
  iceLensGlobalCast,
  airUpdraftGlobalCast,
  fireLightningBoltGlobalCast,
  vortexGlobalCast,
} from "./skillEffects";
import {
  earthFissureOnAttack,
  earthFissureCanCast,
} from "./skillEffects/earthFissureOnAttack";
import { earthEarthquakeGlobalCast } from "./skillEffects/earthEarthquakeGlobalCast";
import { earthMortarsGlobalCast } from "./skillEffects/earthMortarsGlobalCast";
import { airTornadoGlobalCast } from "./skillEffects/airTornadoGlobalCast";
import { airDoubleAttackSpeedGlobalCast } from "./skillEffects/airDoubleAttackSpeedGlobalCast";
import { iceSnowBankGlobalCast } from "./skillEffects/iceSnowBankGlobalCast";
import { iceBlizzardGlobalCast } from "./skillEffects/iceBlizzardGlobalCast";
import { fireFirestormGlobalCast } from "./skillEffects/fireFirestormGlobalCast";
import { earthLandMinesOnIdle } from "./skillEffects/earthLandMinesOnIdle";
import { corpseBloomOnDeath } from "./skillEffects/corpseBloomOnDeath";
import { iceAbsoluteZeroGlobalCast } from "./skillEffects/iceAbsoluteZeroGlobalCast";
import { fireFatalBondsOnAttack } from "./skillEffects/fireFatalBondsOnAttack";
import { fireFlameColumnGlobalCast } from "./skillEffects/fireFlameColumnGlobalCast";

// Centralized skill base values - single source of truth
export const SKILL_BASE_VALUES = {
  FIRE_CHAIN_RADIUS: 80,
  FIRE_RING_OF_FIRE_COOLDOWN: 12000,
  FIRE_RING_OF_FIRE_RINGS: 3,
  FIRE_RING_OF_FIRE_WIDTH: 28, // px per ring
  FIRE_RING_OF_FIRE_DAMAGE_MULT: 0.75, // x fire damage, per ring hit
  FIRE_RING_OF_FIRE_WINDUP_MS: 350, // cast to the first ring's damage
  FIRE_RING_OF_FIRE_BEAT_MS: 180, // between rings
  FIRE_RING_OF_FIRE_RING_MS: 320, // how long each ring's flames linger
  FIRE_FLAME_BURST_RANGE: 80,
  FIRE_FLAME_BURST_MS: 550, // the burst of flame
  FIRE_FLAME_BURST_CHANCE: 0.25,
  FIRE_FLAME_BURST_DAMAGE_MULT: 1.5, // x the hit that set it off (bounces fall off, so bursts from them do too)
  FIRE_LIGHTNING_BOLT_COOLDOWN: 10000,
  FIRE_LIGHTNING_CHARGE_FRACTION: 0.75, // of the bolt's duration spent charging; damage lands when it ends
  ICE_SLOW_EFFECT: 5,
  EARTH_SPLASH_DAMAGE: 25, // % of the hit
  EARTH_SPLASH_RADIUS: 50, // px: reaches an enemy walking next to the target
  EARTH_SPLASH_VISUAL_MS: 450, // the rubble burst
  AIR_BURST_SHOTS: 2,
  AIR_BURST_COOLDOWN: 8000,
  AIR_CRITICAL_HIT_MULTIPLIER: 2,
  AIR_CRITICAL_HIT_CHANCE: 10,
  SHATTER_RADIUS: 60,
  FREEZE_DURATION: 1000,
  VORTEX_PULL_RADIUS: 120,
  VORTEX_PULL_STRENGTH: 2, // px per tick: 80px over the 2s
  VORTEX_DURATION: 2000,
  VORTEX_COOLDOWN: 20000,
  EARTH_FISSURE_HITS: 10,
  EARTH_VINE_WHIP_MS: 750, // the lash out and back
  EARTH_FISSURE_BAND: 30, // +/- pixels from defender Y
  EARTH_EARTHQUAKE_COOLDOWN: 90000,
  AIR_DOUBLE_SPEED_MULTIPLIER: 2,
  AIR_DOUBLE_SPEED_COOLDOWN: 30000,
  AIR_DOUBLE_SPEED_DURATION: 6000,
  AIR_TORNADO_COOLDOWN: 90000,
  AIR_TORNADO_DURATION: 15000,
  AIR_TORNADO_SPEED: 5,
  AIR_TORNADO_RADIUS: 40,
  AIR_TORNADO_DAMAGE_MULT: 0.25, // x air damage per tick to everything in it (5x a second)
  ICE_SNOW_BANK_COOLDOWN: 20000,
  ICE_SNOW_BANK_DURATION: 5000,
  ICE_SNOW_BANK_WIDTH: 40,
  ICE_SNOW_BANK_SLOW: 50,
  ICE_BLIZZARD_COOLDOWN: 25000,
  ICE_BLIZZARD_DURATION: 5000,
  ICE_BLIZZARD_DAMAGE_MULT: 2, // x ice damage to an enemy that stays in it the whole time
  ICE_BLIZZARD_RADIUS: 80,
  ICE_BLIZZARD_SLOW: 40,
  FIRE_FIRESTORM_COOLDOWN: 25000,
  FIRE_FIRESTORM_DURATION: 5000,
  FIRE_FIRESTORM_RADIUS: 70,
  ICE_ABSOLUTE_ZERO_DURATION: 2000,
  EARTH_LAND_MINE_CAP: 5,
  EARTH_LAND_MINE_DAMAGE_MULT: 3, // x earth damage to everything in the burst (doubled by the damage upgrade)
  LAND_MINE_CONTACT_RADIUS: 20,
  LAND_MINE_SPLASH_RADIUS: 50,
  LAND_MINE_PLANT_BAND: 200, // px: traps go this far inside the edge of the mage's range, where the next wave arrives
  LAND_MINE_EXPLOSION_DURATION: 700, // how long a burst trap stays for its spore cloud (damage is instant)
  CORPSE_BLOOM_SPAWN_CHANCE: 0.35,
  CORPSE_BLOOM_MAX_LIVE: 12,
  CORPSE_BLOOM_RANGE: 150,
  CORPSE_BLOOM_COOLDOWN_MS: 1000,
  CORPSE_BLOOM_ATTACKS_BEFORE_WILT: 2,
  CORPSE_BLOOM_WINDUP_MS: 200,
  CORPSE_BLOOM_SHOOT_ANIM_MS: 150,
  CORPSE_BLOOM_SPAWN_MS: 2000,
  CORPSE_BLOOM_WILT_MS: 2000,
  EARTH_MORTAR_COUNT: 1,
  EARTH_MORTAR_SPLASH_RADIUS: 50,
  EARTH_MORTAR_COOLDOWN: 30000,
  FIRE_LIGHTNING_BOLT_MULTIPLIER: 5,
  FIRE_CHAIN_MAX_BOUNCES: 1,
  FIRE_CHAIN_CHANCE: 0.5, // per fire hit, bounces included
  FIRE_CHAIN_FALLOFF: 0.75, // each bounce does this much of the hit it came from: 75%, 56%, 42%...
  FIRE_CHAIN_SPLIT_TARGETS: 2,
  FIRE_FATAL_BONDS_COOLDOWN: 20000,
  FIRE_FATAL_BONDS_GROUP_SIZE: 5,
  FIRE_FATAL_BONDS_SHARE_PERCENT: 0.5,
  FIRE_FATAL_BONDS_FLASH_DURATION: 300,
  FIRE_FATAL_BONDS_RISE_MS: 1400, // skull marks under the bound enemies, chains rising out of them
  ICE_SNOW_BANK_PERMAFROST_DURATION: 500, // 0.5s freeze on first contact
  AIR_MADNESS_STACKS: 12,
  AIR_GUST_COOLDOWN: 20000,
  AIR_GUST_SWEEP_MS: 1100, // time for the wind front to cross the field
  AIR_GUST_DAMAGE_MULT: 1, // x air damage, once per enemy
  AIR_GUST_PUSH: 60, // px shoved back
  EARTH_BOULDER_COOLDOWN: 15000,
  EARTH_BOULDER_ROLL_MS: 1600, // time to roll across the field
  EARTH_BOULDER_RADIUS: 24, // half the lane height it flattens
  EARTH_BOULDER_DAMAGE_MULT: 3, // x earth damage, once per enemy
  EARTH_BOULDER_STUN: 1500, // ms
  ICE_SNOWBALL_COOLDOWN: 45000,
  ICE_SNOWBALL_ROLL_MS: 4500, // time to roll across the field, slow enough to watch it gather enemies
  ICE_SNOWBALL_START_RADIUS: 8, // px, leaving the mage
  ICE_SNOWBALL_END_RADIUS: 90, // px at the forest edge
  ICE_SNOWBALL_BURST_MULT: 20, // x ice damage to each enemy it carried, when it bursts (~10% of an enemy: a carry, not a kill)
  ICE_SNOWBALL_STUN_MS: 2000, // the carried enemies lie stunned where they tumble out
  ICE_SNOWBALL_TRAIL_MS: 500, // the trail fades and the burst flies out after the ball has stopped
  ICE_WALL_COOLDOWN: 30000,
  ICE_WALL_HOLD: 20000, // enemy-ms: 1 enemy pressing breaks it in 20s, 20 enemies in 1s
  ICE_WALL_MAX_LIFE: 30000, // = the cooldown, so there's only ever one wall up
  ICE_WALL_SHATTER_MULT: 2, // x ice damage to the crowd behind it when it breaks
  ICE_WALL_SHATTER_RANGE: 60, // px behind the wall the shards reach
  AIR_UPDRAFT_COOLDOWN: 25000,
  AIR_UPDRAFT_RADIUS: 70, // px around the cluster it lifts
  AIR_UPDRAFT_RISE_MS: 400,
  AIR_UPDRAFT_HANG_MS: 1600,
  AIR_UPDRAFT_DROP_MS: 300,
  AIR_UPDRAFT_DAMAGE_MULT: 8, // x air damage to each enemy as it slams down
  EARTH_ECHO_COOLDOWN: 67000, // shares no multiples with the round cooldowns, so the window drifts against them
  EARTH_ECHO_WINDOW: 10000,
  EARTH_ECHO_DELAY_MS: 800, // between a cast and its echo
  FIRE_DRAGON_COOLDOWN: 60000,
  FIRE_DRAGON_FLIGHT_MS: 12000, // its one pass across the field
  FIRE_DRAGON_BREATH_MS: 600, // between breaths
  FIRE_DRAGON_BREATH_RANGE: 160, // px from the dragon to an enemy it can breathe on
  FIRE_DRAGON_BREATH_SPLASH: 30, // px around the target that takes half
  FIRE_DRAGON_DAMAGE_MULT: 6, // x fire damage per breath
  FIRE_PHOENIX_SOULS: 40, // kills (any) to hatch the egg
  FIRE_PHOENIX_DAMAGE_MULT: 25, // x fire damage to every enemy as it sweeps the field
  FIRE_PHOENIX_SOUL_MS: 700, // a soul's flight to the egg
  FIRE_PHOENIX_HATCH_MS: 700, // the egg bursting open, before it flies
  FIRE_PHOENIX_FLIGHT_MS: 1800, // the dive along the field
  FIRE_PHOENIX_REBIRTH_MS: 1000, // ash settling into the new egg
  EARTH_GOLEM_COOLDOWN: 90000,
  EARTH_GOLEM_DURATION: 40000,
  EARTH_GOLEM_PUNCH_MS: 900,
  EARTH_GOLEM_PUNCH_MULT: 8, // x earth damage per punch
  EARTH_GOLEM_SPLASH: 30, // px around the target that takes half
  EARTH_GOLEM_KNOCKBACK: 30, // px
  AIR_MIRROR_COOLDOWN: 180000,
  AIR_MIRROR_DURATION: 30000,
  AIR_MIRROR_COPIES: 1,
  ICE_FROZEN_DEAD_MAX: 5, // thralls up at once
  ICE_FROZEN_DEAD_LIFE_MS: 10000,
  ICE_FROZEN_DEAD_DPS: 0.12, // of the max HP the thrall had as an enemy, per second
  ICE_FROZEN_DEAD_PUNCH_MS: 600, // damage lands in punches this far apart
  ICE_FROZEN_DEAD_SPEED: 40, // px/s, walking back towards the forest
  ICE_FROZEN_DEAD_RISE_MS: 500, // rising out of the frozen corpse
  ICE_FROZEN_DEAD_CRUMBLE_MS: 400, // the end of its life, breaking into ice
  ICE_LENS_COOLDOWN: 45000,
  ICE_LENS_WINDOW: 12000,
  ICE_LENS_SHARDS: 2, // each projectile through the lens leaves as this many, each a full hit
  ICE_LENS_X: 130, // px: where the lens stands, in front of the castle wall
  ICE_LENS_FLASH_MS: 250, // the glint where a projectile splits
  AIR_WIND_BLADE_THRESHOLD: 50, // % of max HP a crit must leave the enemy at or below
  FIRE_FLAME_COLUMN_COUNT: 7,
  FIRE_FLAME_COLUMN_RADIUS: 25,
  FIRE_FLAME_COLUMN_COOLDOWN: 15000,
  FIRE_FLAME_COLUMN_ERUPT_MS: 300, // each column's wind-up; damage lands as it erupts
  FIRE_FLAME_COLUMN_MS: 850, // each column's whole visual
} as const;

export const allSkills: Skill[] = [
  createSkill({
    id: "fire_chain",
    name: "Flame Chain",
    description: "50% chance fire arrows bounce to a nearby enemy, each bounce at 75% of the last",
    cost: 1000,
    unlockRequirements: { fire: 5 },
    icon: "1",
    category: "attack_modifier",
    statName: "Max Bounces",
    baseValue: SKILL_BASE_VALUES.FIRE_CHAIN_MAX_BOUNCES,
    upgradeId: "fire_chain_bounce_upgrade",
    unit: "",
    onHit: fireChainOnHit,
  }),
  createSkill({
    id: "ice_slow",
    name: "Ice Shots",
    description: "Ice attacks slow enemy movement speed",
    cost: 1000,
    unlockRequirements: { ice: 5 },
    icon: "1",
    category: "attack_modifier",
    statName: "Slow Effect",
    baseValue: SKILL_BASE_VALUES.ICE_SLOW_EFFECT,
    unit: "%",
    onHit: iceSlowOnHit,
  }),
  createSkill({
    id: "earth_splash",
    name: "Rubble",
    description: "Earth attacks deal 25% splash damage to nearby enemies",
    cost: 1000,
    unlockRequirements: { earth: 5 },
    icon: "1",
    category: "attack_modifier",
    statName: "Splash Radius",
    baseValue: SKILL_BASE_VALUES.EARTH_SPLASH_RADIUS,
    upgradeId: "earth_splash_area_upgrade",
    unit: "px",
    onHit: earthSplashOnHit,
  }),
  createSkill({
    id: "air_burst",
    name: "Flurry",
    description: "Air defenders periodically fire multiple attacks at once",
    cost: 1000,
    unlockRequirements: { air: 5 },
    icon: "1",
    category: "active",
    priority: 9,
    cooldown: SKILL_BASE_VALUES.AIR_BURST_COOLDOWN,
    statName: "Burst Shots",
    baseValue: SKILL_BASE_VALUES.AIR_BURST_SHOTS,
    upgradeId: "air_burst_shots_upgrade",
    unit: "",
    onAttack: airBurstOnAttack,
  }),

  createSkill({
    id: "fire_ring_of_fire",
    name: "Ring of Fire",
    description: "Rings of flame burst outwards from a crowd, one after another, burning every enemy they pass",
    cost: 30000,
    unlockRequirements: { fire: 10 },
    icon: "2",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.FIRE_RING_OF_FIRE_COOLDOWN,
    priority: 5,
    statName: "Rings",
    baseValue: SKILL_BASE_VALUES.FIRE_RING_OF_FIRE_RINGS,
    upgradeId: "fire_ring_of_fire_rings_upgrade",
    unit: "",
    onGlobalCast: fireRingOfFireGlobalCast,
  }),
  createSkill({
    id: "fire_flame_burst",
    name: "Flame Burst",
    description: "25% chance any fire hit, including chain bounces, bursts into a cone of flame",
    cost: 200000,
    unlockRequirements: { fire: 15 },
    icon: "3",
    category: "attack_modifier",
    statName: "Cone Range",
    baseValue: SKILL_BASE_VALUES.FIRE_FLAME_BURST_RANGE,
    upgradeId: "fire_flame_burst_range_upgrade",
    unit: "px",
    onHit: fireFlameBurstOnHit,
  }),
  createSkill({
    id: "fire_chain_reaction",
    name: "Chain Reaction",
    description: "Each fire bounce splits to multiple enemies instead of one",
    cost: 4000000,
    unlockRequirements: { fire: 25 },
    prerequisiteSkill: "fire_chain",
    icon: "4",
    category: "attack_modifier",
    statName: "Split Targets",
    baseValue: SKILL_BASE_VALUES.FIRE_CHAIN_SPLIT_TARGETS,
    upgradeId: "fire_chain_split_upgrade",
    unit: "",
  }),
  createSkill({
    id: "fire_fatal_bonds",
    name: "Fatal Bonds",
    description:
      "Links 5 nearby enemies together. 50% of damage to one is shared to all others",
    cost: 1000000000,
    unlockRequirements: { fire: 35 },
    icon: "5",
    category: "active",
    priority: 5,
    cooldown: SKILL_BASE_VALUES.FIRE_FATAL_BONDS_COOLDOWN,
    baseValue: SKILL_BASE_VALUES.FIRE_FATAL_BONDS_GROUP_SIZE,
    upgradeId: "fire_fatal_bonds_targets_upgrade",
    statName: "Linked Targets",
    unit: "",
    onAttack: fireFatalBondsOnAttack,
  }),
  createSkill({
    id: "fire_lightning_bolt",
    name: "Lightning Bolt",
    description:
      "Lightning bolt deals massive damage to the highest HP enemy on the map",
    cost: 10000000000,
    unlockRequirements: { fire: 45 },
    icon: "6",
    category: "active",
    priority: 2,
    cooldown: SKILL_BASE_VALUES.FIRE_LIGHTNING_BOLT_COOLDOWN,
    cooldownUpgradeId: "fire_lightning_bolt_cooldown_upgrade",
    global: true,
    onGlobalCast: fireLightningBoltGlobalCast,
  }),
  createSkill({
    id: "fire_firestorm",
    name: "Firestorm",
    description:
      "Periodically summons a firestorm that damages enemies in an area",
    cost: 100000000000,
    unlockRequirements: { fire: 55 },
    icon: "7",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.FIRE_FIRESTORM_COOLDOWN,
    priority: 5,
    statName: "Duration",
    baseValue: SKILL_BASE_VALUES.FIRE_FIRESTORM_DURATION,
    upgradeId: "fire_firestorm_duration_upgrade",
    unit: "s",
    onGlobalCast: fireFirestormGlobalCast,
  }),
  createSkill({
    id: "fire_flame_column",
    name: "Flame Column",
    description:
      "A wave of fire columns sweeps across the battlefield, torching a line of enemies",
    cost: 1000000000000,
    unlockRequirements: { fire: 65 },
    icon: "8",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.FIRE_FLAME_COLUMN_COOLDOWN,
    priority: 5,
    statName: "Columns",
    baseValue: SKILL_BASE_VALUES.FIRE_FLAME_COLUMN_COUNT,
    unit: "",
    onGlobalCast: fireFlameColumnGlobalCast,
  }),
  createSkill({
    id: "fire_dragon",
    name: "Dragon",
    description: "A dragon flies once across the field, breathing fire on the enemies below",
    cost: 5_000_000_000_000_000, // 5,000T
    unlockRequirements: { fire: 75 },
    icon: "9",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.FIRE_DRAGON_COOLDOWN,
    priority: 5,
    statName: "Flight",
    baseValue: SKILL_BASE_VALUES.FIRE_DRAGON_FLIGHT_MS,
    upgradeId: "fire_dragon_flight_upgrade",
    unit: "s",
    onGlobalCast: fireDragonGlobalCast,
  }),
  createSkill({
    id: "fire_phoenix",
    name: "Phoenix",
    description: "Every kill feeds a phoenix egg. When it hatches, the phoenix burns the whole field",
    cost: 10000000000000000, // 10Q
    unlockRequirements: { fire: 85 },
    icon: "10",
    category: "attack_modifier",
    statName: "Souls to hatch",
    baseValue: SKILL_BASE_VALUES.FIRE_PHOENIX_SOULS,
    upgradeId: "fire_phoenix_souls_upgrade",
    unit: "",
  }),

  createSkill({
    id: "ice_permafrost",
    name: "Permafrost",
    description: "On first hit from ice tower, freeze enemy for 1s",
    cost: 30000,
    unlockRequirements: { ice: 10 },
    icon: "2",
    category: "attack_modifier",
    statName: "Freeze Duration",
    baseValue: SKILL_BASE_VALUES.FREEZE_DURATION,
    upgradeId: "ice_permafrost_freeze_upgrade",
    unit: "s",
    onHit: icePermafrostOnHit,
  }),
  createSkill({
    id: "ice_blizzard",
    name: "Blizzard",
    description:
      "Periodically summons a blizzard that slows and damages enemies in an area",
    cost: 200000,
    unlockRequirements: { ice: 15 },
    icon: "3",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.ICE_BLIZZARD_COOLDOWN,
    priority: 5,
    statName: "Radius",
    baseValue: SKILL_BASE_VALUES.ICE_BLIZZARD_RADIUS,
    upgradeId: "ice_blizzard_area_upgrade",
    unit: "px",
    onGlobalCast: iceBlizzardGlobalCast,
  }),
  createSkill({
    id: "shatter",
    name: "Shatter",
    description: "Frozen enemies explode on death, freezing nearby enemies",
    cost: 4000000,
    unlockRequirements: { ice: 25 },
    prerequisiteSkill: "ice_permafrost",
    icon: "4",
    category: "attack_modifier",
    statName: "Shatter Radius",
    baseValue: SKILL_BASE_VALUES.SHATTER_RADIUS,
    unit: "px",
    onEnemyDeath: shatterOnEnemyDeath,
  }),
  createSkill({
    id: "ice_snow_bank",
    name: "Snow Bank",
    description:
      "Creates a vertical wall that slows and damages enemies passing through",
    cost: 1000000000,
    unlockRequirements: { ice: 35 },
    prerequisiteSkill: "ice_slow",
    icon: "5",
    category: "active",
    priority: 3,
    cooldown: SKILL_BASE_VALUES.ICE_SNOW_BANK_COOLDOWN,
    global: true,
    statName: "Duration",
    baseValue: SKILL_BASE_VALUES.ICE_SNOW_BANK_DURATION,
    upgradeId: "ice_snow_bank_duration_upgrade",
    unit: "s",
    onGlobalCast: iceSnowBankGlobalCast,
  }),
  createSkill({
    id: "ice_absolute_zero",
    name: "Absolute Zero",
    description: "Freezes all enemies on the map for a short duration",
    cost: 10000000000,
    unlockRequirements: { ice: 45 },
    icon: "6",
    category: "spell",
    global: true,
    cooldown: 45000,
    priority: 3,
    statName: "Freeze Duration",
    baseValue: SKILL_BASE_VALUES.ICE_ABSOLUTE_ZERO_DURATION,
    unit: "s",
    onGlobalCast: iceAbsoluteZeroGlobalCast,
  }),
  createSkill({
    id: "ice_frozen_dead",
    name: "Frozen Dead",
    description: "Enemies that die frozen or slowed rise as ice thralls and fight their way back towards the forest",
    cost: 100000000000, // 100B
    unlockRequirements: { ice: 55 },
    icon: "7",
    category: "attack_modifier",
    statName: "Thralls",
    baseValue: SKILL_BASE_VALUES.ICE_FROZEN_DEAD_MAX,
    upgradeId: "ice_frozen_dead_max_upgrade",
    unit: "",
  }),
  createSkill({
    id: "ice_wall",
    name: "Ice Wall",
    description: "A crystal wall rises in front of the enemies, holding back everything behind it until they hack through and it shatters over the crowd",
    cost: 1000000000000,
    unlockRequirements: { ice: 65 },
    icon: "8",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.ICE_WALL_COOLDOWN,
    priority: 5,
    statName: "Strength (enemy-seconds)",
    baseValue: SKILL_BASE_VALUES.ICE_WALL_HOLD,
    upgradeId: "ice_wall_hold_upgrade",
    unit: "s",
    onGlobalCast: iceWallGlobalCast,
  }),
  createSkill({
    id: "ice_lens",
    name: "Ice Lens",
    description: "A crystal lens splits every projectile that passes through it into shards",
    cost: 5_000_000_000_000_000, // 5,000T
    unlockRequirements: { ice: 75 },
    icon: "9",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.ICE_LENS_COOLDOWN,
    priority: 9,
    statName: "Shards",
    baseValue: SKILL_BASE_VALUES.ICE_LENS_SHARDS,
    upgradeId: "ice_lens_shards_upgrade",
    unit: "",
    onGlobalCast: iceLensGlobalCast,
  }),
  createSkill({
    id: "ice_snowball",
    name: "Snowball",
    description: "A snowball rolls across the field, gathering up every enemy in its way, and bursts at the forest edge",
    cost: 10000000000000000, // 10Q
    unlockRequirements: { ice: 85 },
    icon: "10",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.ICE_SNOWBALL_COOLDOWN,
    priority: 5,
    statName: "Final Radius",
    baseValue: SKILL_BASE_VALUES.ICE_SNOWBALL_END_RADIUS,
    upgradeId: "ice_snowball_size_upgrade",
    unit: "px",
    onGlobalCast: iceSnowballGlobalCast,
  }),

  createSkill({
    id: "earth_land_mines",
    name: "Spore Traps",
    description:
      "When no enemies are in range, plant a spore trap that explodes for AOE damage when triggered",
    cost: 30000,
    unlockRequirements: { earth: 10 },
    icon: "2",
    category: "active",
    statName: "Max Mines",
    baseValue: SKILL_BASE_VALUES.EARTH_LAND_MINE_CAP,
    upgradeId: "earth_land_mine_cap_upgrade",
    unit: "",
    onIdle: earthLandMinesOnIdle,
  }),
  createSkill({
    id: "earth_fissure",
    name: "Vine Whip",
    description:
      "Every 10th attack lashes vines across the battlefield, damaging all enemies in a line",
    cost: 200000,
    unlockRequirements: { earth: 15 },
    prerequisiteSkill: "earth_splash",
    icon: "3",
    category: "active",
    statName: "Hits Required",
    baseValue: SKILL_BASE_VALUES.EARTH_FISSURE_HITS,
    upgradeId: "earth_fissure_hits_upgrade",
    unit: " hits",
    onAttack: earthFissureOnAttack,
    canCast: earthFissureCanCast,
  }),
  createSkill({
    id: "earth_smart_targeting",
    name: "Smart Targeting",
    description: "Target highest enemy density for maximum splash",
    cost: 4000000,
    unlockRequirements: { earth: 25 },
    icon: "4",
    category: "attack_modifier",
  }),
  createSkill({
    id: "earth_mortars",
    name: "Rockfall",
    description: "Launches boulders at enemies, each dealing splash damage. Smart Targeting picks the densest clusters",
    cost: 1000000000,
    unlockRequirements: { earth: 35 },
    icon: "5",
    category: "active",
    global: true,
    cooldown: SKILL_BASE_VALUES.EARTH_MORTAR_COOLDOWN,
    priority: 5,
    statName: "Boulders",
    baseValue: SKILL_BASE_VALUES.EARTH_MORTAR_COUNT,
    upgradeId: "earth_mortar_count_upgrade",
    unit: "",
    onGlobalCast: earthMortarsGlobalCast,
  }),
  createSkill({
    id: "earth_earthquake",
    name: "Earthquake",
    description: "Damages all enemies on the map",
    cost: 10000000000,
    unlockRequirements: { earth: 45 },
    icon: "6",
    category: "active",
    priority: 3,
    cooldown: SKILL_BASE_VALUES.EARTH_EARTHQUAKE_COOLDOWN,
    cooldownUpgradeId: "earth_earthquake_cooldown_upgrade",
    global: true,
    onGlobalCast: earthEarthquakeGlobalCast,
  }),
  createSkill({
    id: "earth_rolling_boulder",
    name: "Rolling Boulder",
    description: "A boulder rolls out from the castle along the busiest lane, flattening and stunning every enemy in its path",
    cost: 100000000000,
    unlockRequirements: { earth: 55 },
    icon: "7",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.EARTH_BOULDER_COOLDOWN,
    priority: 5,
    statName: "Stun",
    baseValue: SKILL_BASE_VALUES.EARTH_BOULDER_STUN,
    upgradeId: "earth_boulder_stun_upgrade",
    unit: "s",
    onGlobalCast: earthBoulderGlobalCast,
  }),
  createSkill({
    id: "earth_echo",
    name: "Echo",
    description: "Every 67s, for 10s, every skill any mage casts happens twice",
    cost: 1000000000000, // 1T
    unlockRequirements: { earth: 65 },
    icon: "8",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.EARTH_ECHO_COOLDOWN,
    priority: 9,
    statName: "Window",
    baseValue: SKILL_BASE_VALUES.EARTH_ECHO_WINDOW,
    upgradeId: "earth_echo_window_upgrade",
    unit: "s",
    onGlobalCast: earthEchoGlobalCast,
  }),
  createSkill({
    id: "earth_corpse_bloom",
    name: "Corpse Bloom",
    description:
      "35% chance on enemy death: a flower sprouts at the corpse and fires earth-damage thorns at nearby enemies before wilting.",
    cost: 5_000_000_000_000_000, // 5,000T
    unlockRequirements: { earth: 75 },
    icon: "9",
    category: "attack_modifier",
    statName: "Thorns",
    baseValue: SKILL_BASE_VALUES.CORPSE_BLOOM_ATTACKS_BEFORE_WILT,
    upgradeId: "earth_corpse_bloom_attacks_upgrade",
    unit: "",
    onEnemyDeath: corpseBloomOnDeath,
  }),
  createSkill({
    id: "earth_golem",
    name: "Golem",
    description: "A stone golem climbs out of the ground and stomps after the enemies, punching them back, until it crumbles",
    cost: 10000000000000000, // 10Q
    unlockRequirements: { earth: 85 },
    icon: "10",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.EARTH_GOLEM_COOLDOWN,
    priority: 5,
    statName: "Lifetime",
    baseValue: SKILL_BASE_VALUES.EARTH_GOLEM_DURATION,
    upgradeId: "earth_golem_duration_upgrade",
    unit: "s",
    onGlobalCast: earthGolemGlobalCast,
  }),

  createSkill({
    id: "air_critical_hit",
    name: "Critical Hit Chance",
    description: "% Critical hit chance for massive damage",
    cost: 30000,
    unlockRequirements: { air: 10 },
    icon: "2",
    category: "attack_modifier",
    statName: "Crit Damage",
    baseValue: SKILL_BASE_VALUES.AIR_CRITICAL_HIT_MULTIPLIER,
    upgradeId: "air_critical_hit_damage_upgrade",
    unit: "x",
    onHit: airCriticalHitOnHit,
  }),
  createSkill({
    id: "air_double_attack_speed",
    name: "Attack Speed Buff",
    description: "All mages attack at increased speed",
    cost: 200000,
    unlockRequirements: { air: 15 },
    icon: "3",
    category: "active",
    priority: 3,
    cooldown: SKILL_BASE_VALUES.AIR_DOUBLE_SPEED_COOLDOWN,
    global: true,
    statName: "Duration",
    baseValue: SKILL_BASE_VALUES.AIR_DOUBLE_SPEED_DURATION,
    upgradeId: "air_double_speed_duration_upgrade",
    unit: "s",
    onGlobalCast: airDoubleAttackSpeedGlobalCast,
  }),
  createSkill({
    id: "air_vortex",
    name: "Vortex",
    description: "Pulls enemies into tighter groups",
    cost: 4000000,
    unlockRequirements: { air: 25 },
    icon: "4",
    category: "active",
    priority: 1,
    cooldown: SKILL_BASE_VALUES.VORTEX_COOLDOWN,
    global: true,
    statName: "Pull Radius",
    baseValue: SKILL_BASE_VALUES.VORTEX_PULL_RADIUS,
    upgradeId: "vortex_pull_radius_upgrade",
    unit: "px",
    onGlobalCast: vortexGlobalCast,
  }),
  createSkill({
    id: "air_tornado",
    name: "Tornado",
    description:
      "Summons a tornado that bounces across the battlefield damaging enemies",
    cost: 1000000000,
    unlockRequirements: { air: 35 },
    icon: "5",
    category: "active",
    priority: 4,
    cooldown: SKILL_BASE_VALUES.AIR_TORNADO_COOLDOWN,
    cooldownUpgradeId: "air_tornado_cooldown_upgrade",
    global: true,
    onGlobalCast: airTornadoGlobalCast,
  }),
  createSkill({
    id: "air_gust",
    name: "Gust",
    description: "A wall of wind sweeps the field, buffeting every enemy and shoving it back towards the forest",
    cost: 10000000000,
    unlockRequirements: { air: 45 },
    icon: "6",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.AIR_GUST_COOLDOWN,
    priority: 5,
    statName: "Pushback",
    baseValue: SKILL_BASE_VALUES.AIR_GUST_PUSH,
    upgradeId: "air_gust_force_upgrade",
    unit: "px",
    onGlobalCast: airGustGlobalCast,
  }),
  createSkill({
    id: "air_updraft",
    name: "Updraft",
    description: "A whirl lifts a cluster of enemies into the air, holds them helpless, then slams them down",
    cost: 100000000000, // 100B
    unlockRequirements: { air: 55 },
    icon: "7",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.AIR_UPDRAFT_COOLDOWN,
    priority: 5,
    statName: "Lift radius",
    baseValue: SKILL_BASE_VALUES.AIR_UPDRAFT_RADIUS,
    upgradeId: "air_updraft_reach_upgrade",
    unit: "px",
    onGlobalCast: airUpdraftGlobalCast,
  }),
  createSkill({
    id: "air_madness",
    name: "Madness",
    description:
      "Every 12 air crits, fires 6 purple arrows. Hit enemies go mad, charging into a nearby enemy dealing their HP as damage",
    cost: 100000000000000,
    unlockRequirements: { air: 65 },
    icon: "8",
    category: "attack_modifier",
    statName: "Crits Required",
    baseValue: SKILL_BASE_VALUES.AIR_MADNESS_STACKS,
    unit: "",
  }),
  createSkill({
    id: "air_mirror_image",
    name: "Mirror Image",
    description: "The air mage splits: copies line the wall for 30s, attacking and using every skill the air mage has",
    cost: 5_000_000_000_000_000, // 5,000T
    unlockRequirements: { air: 75 },
    icon: "9",
    category: "spell",
    global: true,
    cooldown: SKILL_BASE_VALUES.AIR_MIRROR_COOLDOWN,
    priority: 5,
    statName: "Copies",
    baseValue: SKILL_BASE_VALUES.AIR_MIRROR_COPIES,
    upgradeId: "air_mirror_image_copies_upgrade",
    unit: "",
    onGlobalCast: airMirrorImageGlobalCast,
  }),
  createSkill({
    id: "air_wind_blade",
    name: "Wind Blade",
    description: "When an air crit leaves an enemy at half health or less, the wind cuts it down outright",
    cost: 10000000000000000, // 10Q
    unlockRequirements: { air: 85 },
    prerequisiteSkill: "air_critical_hit",
    icon: "10",
    category: "attack_modifier",
    statName: "Execute Below",
    baseValue: SKILL_BASE_VALUES.AIR_WIND_BLADE_THRESHOLD,
    upgradeId: "air_wind_blade_threshold_upgrade",
    unit: "%",
  }),

];

// Helper function to create skills with dynamic stats and centralized base values
function createSkill(config: {
  id: string;
  name: string;
  description: string;
  cost: number;
  unlockRequirements: Record<string, number>;
  prerequisiteSkill?: string;
  icon: string;
  category: SkillCategory;
  statName?: string;
  baseValue?: number;
  upgradeId?: string;
  unit?: string;
  maxValue?: number;
  priority?: number;
  cooldown?: number;
  cooldownUpgradeId?: string; // For cooldown upgrades
  global?: boolean;
  onHit?: (enemy: Enemy, damage: number, context: SkillContext) => void;
  onAttack?: (defender: Defender, target: Enemy, context: SkillContext) => void;
  onGlobalCast?: (context: SkillContext) => void;
  onEnemyDeath?: (enemy: Enemy, context: SkillContext) => void;
  canCast?: (defender: Defender, context: SkillContext) => boolean;
  onIdle?: (defender: Defender, context: SkillContext) => void;
}): Skill {
  const skill: Skill = {
    id: config.id,
    name: config.name,
    description: config.description,
    cost: config.cost,
    unlockRequirements: config.unlockRequirements,
    icon: config.icon,
    category: config.category,
  };

  // Add optional fields
  if (config.prerequisiteSkill)
    skill.prerequisiteSkill = config.prerequisiteSkill;
  if (config.priority !== undefined) skill.priority = config.priority;
  if (config.global) skill.global = true;
  if (config.onHit) skill.onHit = config.onHit;
  if (config.onAttack) skill.onAttack = config.onAttack;
  if (config.onGlobalCast) skill.onGlobalCast = config.onGlobalCast;
  if (config.onEnemyDeath) skill.onEnemyDeath = config.onEnemyDeath;
  if (config.canCast) skill.canCast = config.canCast;
  if (config.onIdle) skill.onIdle = config.onIdle;

  // Add static cooldown - dynamic calculation happens in defender logic
  if (config.cooldown !== undefined) {
    skill.cooldown = config.cooldown;
  }
  if (config.cooldownUpgradeId) {
    skill.cooldownUpgradeId = config.cooldownUpgradeId;
  }

  // Add dynamic stat calculation if base value is provided
  if (config.statName && config.baseValue !== undefined) {
    skill.statName = config.statName;

    if (config.upgradeId) {
      // Dynamic stat value with upgrades
      skill.statValue = (purchases: Record<string, number>) => {
        const finalValue = calculateSkillValue(
          config.baseValue!,
          config.upgradeId!,
          purchases,
          config.maxValue,
        );
        const displayValue = config.unit === "s" ? finalValue / 1000 : finalValue;
        return `${displayValue}${config.unit || ""}`;
      };
    } else {
      // Static stat value
      const displayValue = config.unit === "s" ? config.baseValue / 1000 : config.baseValue;
      skill.statValue = `${displayValue}${config.unit || ""}`;
    }
  }

  return skill;
}
