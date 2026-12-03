import type { SweepDirection } from "../utils/gameLogic/sweepFront";
import type { ElementType } from "../data/elements";

// Sliding-window armor tiers, plus specials.
// See src/data/enemySprites.ts for sprite config and ARMOR_TIERS ordering.
export type EnemyType =
  | "skeleton"
  | "skeleton_armored"
  | "orc"
  | "orc_armored"
  | "orc_elite"
  | "soldier"
  | "swordsman"
  | "knight"
  | "knight_templar"
  | "axeman"
  | "bat"
  | "slime"
  | "slime_child"
  | "mounted_orc"
  | "mounted_human"
  | "guardian";

export type MageTier =
  | "initiate"
  | "apprentice"
  | "journeyman"
  | "adept"
  | "mage"
  | "sorcerer"
  | "magus"
  | "archmage"
  | "grand_magus"
  | "archon";

export interface MageProgress {
  stars: number;
  tier: MageTier;
}

export interface MergeAnimation {
  id: string;
  elementType: ElementType;
  toPosition: { x: number; y: number };
  startTime: number;
  duration: number;
  resultStars: number;
  resultTier: MageTier;
}

export interface Enemy {
  id: string;
  x: number;
  y: number;
  health: number;
  maxHealth: number;
  speed: number;
  goldValue: number;
  enemyType?: EnemyType;
  spawnTime?: number; // When this enemy should spawn (for pending enemies)
  slowEffect?: number;
  slowEndTime?: number;
  freezeUntil?: number;
  knockback?: { until: number; speed: number }; // pushed back towards spawn, `speed` px per tick
  stunUntil?: number; // stopped in place, stars circling (not a freeze: frozen-only effects ignore it)
  lastHitBy?: ElementType; // the element whose hit landed last: it gets the kill (core.killsByElement)
  carried?: { sweepId: string; angle: number; z: number; radius: number; burstDamage: number; stunMs: number }; // rolled up in a Snowball: moves with it, stuck in at a point on the ball (`angle` round it, `z` towards the viewer)
  airborne?: { start: number; landAt: number; damage: number; cx: number; cy: number }; // lifted by Updraft, slams down at landAt
  permafrostCount?: number;
  spawnAnimation?: {
    originY: number;    // parent's Y (center)
    startTime: number;  // Date.now() at spawn
    duration: number;   // ~300ms
  };
  guardianMilestone?: number; // For guardian enemies: which difficulty milestone (5, 10, 15...) this guardian represents
  bondGroupId?: string; // Fatal Bonds: enemies with the same ID share damage
  bondFlashUntil?: number; // Timestamp until which bond lines flash bright (damage was shared)
  bondedAt?: number; // when it was bound: a skull mark under it and its chain rising (fatalBondsRenderer)
  vortexEffect?: {
    vortexId: string;
    centerX: number; // pulled towards this each tick (enemy x/y coordinates)
    centerY: number;
    pullStrength: number; // px per tick
    endTime: number;
  };
  madness?: {
    targetEnemyId: string;
    speed: number; // pixels per tick
  };
}

export interface Defender {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  damage: number;
  attackSpeed: number;
  range: number;
  lastAttack: number;
  level: number;
  cost: number;
  currentAnimationFrame?: number; // Current animation frame (1-7)
  skillCooldowns?: Record<string, number>; // skill_id -> end_time mapping for active cooldowns
  attackCount?: number; // Total normal attacks fired, for skills that trigger every Nth attack
  madnessStacks?: number; // Air crit stacks toward Madness trigger
  mirror?: { until: number; fromY: number }; // a Mirror Image copy: gone at `until`, split off a mage at `fromY`; never saved
}

export interface ElementBaseStats {
  damage: number; // Effective damage: includes level scaling + star multiplier (mutated in place)
  attackSpeed: number;
  range: number;
}

export interface ElementAbilities {
  slowEffect?: number;
  slowDuration?: number;
  splashDamage?: number;
  splashRadius?: number;
  burstShots?: number;
  burstCooldown?: number;
}

export interface ElementData {
  level: number;
  xp: number;
  totalDamage: number;
  baseStats: ElementBaseStats;
  abilities: ElementAbilities;
}

export interface LevelUpAnimation {
  id: string;
  elementType: ElementType;
  x: number;
  y: number;
  startTime: number;
  duration: number;
}

export interface FloatingText {
  id: string;
  text: string;
  x: number;
  y: number;
  startTime: number;
  duration: number;
  color: string;
  elementType: ElementType;
}

export interface UpgradeAnimation {
  id: string;
  startTime: number;
  duration: number;
  elementType: ElementType;
  mageX: number;
  mageY: number;
}

export interface DamageNumber {
  id: string;
  damage: number;
  x: number;
  y: number;
  elementType: ElementType;
  startTime: number;
  isCritical?: boolean;
}

export interface GameState {
  gold: number;
  castleHealth: number;
  timeSurvived: number;
  clickDamage: number;
  defenders: Defender[];
  enemies: Enemy[];
  arrows: Arrow[];
  goldPopups: GoldPopup[];
  skillVisuals: SkillVisual[];
  vortexes: VortexData[]; // Active vortex effects
  levelUpAnimations: LevelUpAnimation[];
  floatingTexts: FloatingText[];
  upgradeAnimations: UpgradeAnimation[];
  damageNumbers: DamageNumber[];
  lastSave: number;
  isPaused: boolean;
  purchases: Record<string, number>;
  difficultyLevel: number; // 1-10000, controls wave intensity and unlocks enemy types
  predictedArrowDamage: Map<string, number>;
  elements: Record<ElementType, ElementData>;
}

export interface Arrow {
  id: string;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  startTime: number;
  duration: number; // milliseconds
  targetEnemyId?: string; // Optional target enemy ID for precise targeting
  elementType: ElementType; // Element type of the defender that fired this arrow
  sourceDefenderId?: string; // ID of the defender that fired this arrow
  onHitEffects?: Skill[]; // Skills that should trigger when this arrow hits
  damageOverride?: number; // Override damage (e.g. bounce arrows deal reduced damage)
  bounceCount?: number; // How many times this arrow has bounced (for chain limit)
  projectile?: "madness"; // Special projectile look instead of the element's
  source?: string; // what to credit its damage to (balance tracking); default "<element>_arrow"
  lensed?: boolean; // already through the Ice Lens (or one of its shards), so it doesn't split again
}

export interface GoldPopup {
  id: string;
  x: number;
  y: number;
  amount: number;
  startTime: number;
}

export interface XpPopup {
  id: string;
  x: number;
  y: number;
  amount: number;
  startTime: number;
  elementType?: string;
}

export interface SkillVisual {
  id: string;
  centerX: number;
  centerY: number;
  radius: number;
  startTime: number;
  duration: number; // milliseconds
  style?: "earth" | "ice" | "fissure" | "earthquake" | "mortar" | "flame_column" | "blizzard" | "firestorm" | "ring_of_fire" | "gust" | "boulder" | "snowball" | "wind_blade" | "updraft"; // Visual style (defaults to earth)
  width?: number; // For fissure-style effects (line length)
  angle?: number; // Rotation in radians (0 = pointing right)
  lane?: SweepData["lane"]; // For sweep visuals whose band drifts and grows (Snowball)
  echo?: boolean; // an Echo repeat: drawn ghostly and stone-tinted
}

export interface VortexData {
  id: string;
  centerX: number;
  centerY: number;
  radius: number;
  pullStrength: number;
  startTime: number;
  duration: number;
  affectedEnemyIds: Set<string>;
}

export interface ConeEffect {
  id: string;
  originX: number;
  originY: number;
  direction: number; // angle in radians (0 = right)
  range: number;
  spreadAngle: number; // total cone angle in radians
  startTime: number;
  duration: number;
}

export interface TornadoData {
  id: string;
  x: number;
  y: number;
  radius: number;
  damagePerTick: number;
  speed: number;
  startTime: number;
  duration: number;
  directionX: number;
  directionY: number;
  accumulatedDamage: Map<string, number>; // enemy_id -> accumulated damage for batching
  ticksSinceFlush: number;
}

export interface SweepData {
  id: string;
  element: ElementType; // whose damage numbers and XP
  source: string; // the skill, for balance tracking
  startTime: number;
  duration: number; // time for the front to cross from the castle to the far edge
  damage: number; // dealt once to each enemy the front reaches
  // Only enemies in this band; none = the whole field. With endY/endRadius the
  // band drifts and grows as the front crosses (Snowball).
  lane?: { y: number; radius: number; endY?: number; endRadius?: number };
  pushDistance?: number; // px shoved back (Gust)
  stunMs?: number; // stun (Rolling Boulder)
  slow?: { effect: number; ms: number }; // % slow and how long
  carry?: { burstDamage: number; stunMs: number }; // picks up what it reaches and drops it at the end, hurt and stunned (Snowball)
  direction?: SweepDirection; // default "right", from the castle; "down"/"up" cross the field vertically (Phoenix)
}

export interface IceWallData {
  id: string;
  x: number; // centre of the wall; enemies to its right are stopped at its face
  startTime: number;
  hp: number; // enemy-ms left: each enemy pressing against it takes 1ms per ms
  maxHp: number;
  pressing: number; // enemies against it this tick (for the chipping visual)
  brokenAt?: number; // when it shattered; it lingers briefly for the visual
  shatterDamage: number;
}

export interface GolemData {
  id: string;
  x: number; // centre of its feet
  y: number;
  startTime: number;
  until: number; // crumbles at this time
  facing: 1 | -1; // 1 = facing right, towards the forest
  moving: boolean;
  lastPunch: number;
  punchTargetX?: number; // where the last punch landed, for the impact burst
  punchTargetY?: number;
  crumbleAt?: number;
  damage: number;
}

export interface DragonData {
  id: string;
  startTime: number;
  duration: number; // its one pass from the castle side to the forest
  seed: number; // shapes its wandering path
  damage: number; // per breath, to the target (half to enemies beside it)
  lastBreath: number;
  breathX?: number; // where the last breath landed
  breathY?: number;
}

/** A skill cast to repeat when Echo is up: a global spell, or a mage's active skill. */
export interface EchoCast {
  skillId: string;
  at: number;
  defenderId?: string; // set for per-mage active skills
}

export interface EchoState {
  from: number; // when the current window opened
  until: number; // the Echo window: skills cast before this happen twice
  queue: EchoCast[];
}

/** An enemy that died frozen or slowed, risen in ice to fight its own side (Frozen Dead). */
export interface ThrallData {
  id: string;
  x: number; // same box as an enemy: x, y its top left
  y: number;
  enemyType?: EnemyType; // which sprite it rose from
  guardianMilestone?: number;
  punch: number; // damage per punch
  startTime: number;
  until: number;
  targetId?: string; // the enemy it's holding and punching
  lastPunch: number;
  moving?: boolean; // walking (not holding an enemy or waiting at the forest edge)
}

/** The castle falling and being rebuilt with gold (castleRebuildRenderer). */
export interface CastleRebuild {
  start: number;
  goldFrom: number; // the counter ticks down from this…
  goldTo: number; // …to this (half), while the wall is rebuilt
}

export interface IceLensState {
  from: number; // when the lens rose
  until: number; // projectiles crossing it before this split
  flashes: { x: number; y: number; at: number }[]; // where projectiles split, for the glint
}

export interface PhoenixData {
  side: "top" | "bottom"; // which edge of the field the egg sits on (middle of it)
  souls: number; // souls the egg has taken in
  soulsNeeded: number;
  incoming: { fromX: number; fromY: number; startTime: number }[]; // souls flying to the egg
  hatchAt?: number; // the egg cracking open
  flightStart?: number; // the phoenix sweeping across the field
  rebornAt?: number; // ash settling into a new egg on the other side
}

export interface SnowBankData {
  id: string;
  x: number;           // X position of the vertical line center
  width: number;       // thickness of the wall (e.g. 40px)
  startTime: number;
  duration: number;    // how long it persists (e.g. 5s)
  slowEffect: number;  // slow percentage while inside
  damagePerTick: number; // damage per game tick (50ms)
  permafrost?: boolean; // if true, freezes enemies for 0.5s on first contact
}

export interface LandMineData {
  id: string;
  x: number;
  y: number;
  damage: number;
  splashRadius: number;
  plantedTime: number;
  detonatedTime?: number; // When set, mine has detonated — explosion animation plays before removal
}

export interface FlowerData {
  id: string;
  x: number;
  y: number;
  spawnedAt: number;
  attacksFired: number;
  lastAttackAt?: number;
  attackStartedAt?: number;
  wiltStartedAt?: number;
}

export interface LightningBoltData {
  id: string;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  startTime: number;
  duration: number;
  // Delayed damage: dealt when charge-up finishes
  pendingDamage?: {
    targetId: string;
    amount: number;
    elementType: ElementType;
  };
  damageDealt?: boolean;
}

export interface AoeZoneData {
  id: string;
  x: number;
  y: number;
  radius: number;
  startTime: number;
  duration: number;
  slowEffect: number;
  damagePerTick: number;
  elementType: ElementType;
  source: string; // the skill, for balance tracking
  innerRadius?: number; // only hit the band between innerRadius and radius
  once?: boolean; // hit each enemy at most once (a pulse, not a lingering hazard)
}

export interface AttackSpeedBuff {
  startTime: number;
  duration: number;
  multiplier: number;
}

export interface BonusDamage {
  amount: number;
  x: number;
  y: number;
  elementType: ElementType;
}

export interface ShopItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  type: "defender" | "upgrade" | "castle";
  costScalingFactor: number;
}

export type SkillState =
  | "locked"
  | "purchaseable"
  | "insufficient_gold"
  | "purchased";

export interface SkillUnlockRequirement {
  [elementType: string]: number; // e.g., { fire: 25, ice: 25 }
}

export type SkillCategory = "attack_modifier" | "active" | "spell";

// Minimal context object for skill handlers - only what they actually need
export interface SkillContext {
  purchases: Record<string, number>;
  enemies: Enemy[];
  arrows: Arrow[]; // For skills that create arrows
  elements: Record<ElementType, ElementData>;
  skillVisuals: SkillVisual[]; // For skills that push per-frame or per-cast visual effects
  vortexes: VortexData[]; // For skills that create vortex effects
  tornados: TornadoData[]; // For skills that create tornado effects
  snowBanks: SnowBankData[]; // For skills that create snow bank zones
  iceWalls?: IceWallData[]; // Ice Walls (only global casts write these)
  golems?: GolemData[]; // Golems (only global casts write these)
  dragons?: DragonData[]; // Dragons (only global casts write these)
  echoUntil?: number; // set by Echo's cast: its window's end
  iceLensUntil?: number; // set by Ice Lens's cast: when the lens goes
  mirrorImages?: Defender[]; // Mirror Image copies to add (only global casts write these)
  sweeps?: SweepData[]; // Fronts crossing the field: Gust, Rolling Boulder, Snowball (only global casts write these)
  aoeZones: AoeZoneData[]; // For skills that create AOE zone effects (blizzard, firestorm, etc.)
  landMines: LandMineData[]; // For skills that create land mines
  flowers: FlowerData[]; // For Corpse Bloom — flowers spawned on enemy death
  attackSpeedBuff?: AttackSpeedBuff; // For skills that apply attack speed buffs
  bonusDamage: BonusDamage[];
  predictedArrowDamage: Map<string, number>;
  damageNumbers: DamageNumber[];
  coneEffects: ConeEffect[];
  lightningBolts: LightningBoltData[];
  achievementEvents?: {
    criticalHitCount: number;
    splashHitCounts?: number[];
  };
  sourceArrowBounceCount?: number; // Current arrow's bounce count (for chain limit checks)
  sourceDefenderId?: string; // ID of the defender whose arrow triggered this effect
  defenders?: Defender[]; // For skills that need to mutate defender state (e.g. madness stacks)
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  cost: number;
  unlockRequirements: SkillUnlockRequirement;
  icon: string; // 1-10 for now, real icons later
  category: SkillCategory;
  prerequisiteSkill?: string; // Skill ID that must be purchased first
  priority?: number; // For actives - higher priority casts first
  cooldown?: number; // For actives and spells - milliseconds
  global?: boolean; // If true, skill fires on its own cooldown independent of any defender
  cooldownUpgradeId?: string; // ID of upgrade that reduces this skill's cooldown

  // UI display properties - for showing skill stats in Mages component
  statName?: string; // e.g. "Bounce Radius", "Slow Effect", "Splash Radius"
  statValue?:
    | string
    | number
    | ((purchases: Record<string, number>) => string | number); // Static value or function to calculate based on purchases

  // Event handlers - optional, only implement what the skill needs
  onAttack?: (defender: Defender, target: Enemy, context: SkillContext) => void;
  onGlobalCast?: (context: SkillContext) => void; // For global skills (no defender)
  onHit?: (enemy: Enemy, damage: number, context: SkillContext) => void;
  onEnemyDeath?: (enemy: Enemy, context: SkillContext) => void;
  canCast?: (defender: Defender, context: SkillContext) => boolean;
  onIdle?: (defender: Defender, context: SkillContext) => void;
}
