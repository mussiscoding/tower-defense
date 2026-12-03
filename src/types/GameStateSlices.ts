import type { ElementType } from "../data/elements";
import type {
  Enemy,
  Defender,
  Arrow,
  ElementData,
  VortexData,
  TornadoData,
  SnowBankData,
  SweepData,
  IceWallData,
  GolemData,
  DragonData,
  EchoState,
  IceLensState,
  CastleRebuild,
  ThrallData,
  PhoenixData,
  AoeZoneData,
  LandMineData,
  FlowerData,
  AttackSpeedBuff,
  GoldPopup,
  XpPopup,
  FloatingText,
  DamageNumber,
  SkillVisual,
  ConeEffect,
  LevelUpAnimation,
  UpgradeAnimation,
  MageProgress,
  MergeAnimation,
  LightningBoltData,
} from "./GameState";

// Power-up system types
export interface PowerUpDef {
  id: string;
  name: string;
  description: string;
  icon: string; // name of a pixel icon in src/assets/ui-icons/
  color: string;
  duration: number; // 0 = instant, otherwise ms
  applyEffect: (state: GameState) => void;
  spawnWeight: number;
  resolveElementType?: (state: GameState) => ElementType; // For element-specific buffs
}

export interface ActivePowerUp {
  id: string;
  powerUpId: string;
  startTime: number;
  duration: number;
  elementType?: ElementType; // For element-specific buffs (e.g. Elemental Surge, Mentorship)
}

export interface SpawnedPowerUp {
  id: string;
  powerUpId: string;
  x: number;
  y: number;
  spawnTime: number;
  despawnTime: number;
}

// Core game state - persistent, saved
export interface CoreState {
  gold: number;
  castleHealth: number;
  maxCastleHealth: number;
  timeSurvived: number;
  clickDamage: number;
  difficultyLevel: number;
  isPaused: boolean;
  lastSave: number;
  purchases: Record<string, number>;
  elements: Record<ElementType, ElementData>;
  mageProgress: Record<ElementType, MageProgress>;
  achievements: Record<string, number>; // id -> unlock timestamp (0 = locked)
  totalEnemiesKilled: number;
  killsByElement: Record<ElementType, number>; // credited to the element that landed the killing hit
  totalGoldSpent: number;
  totalGoldEarned: number;
  totalMerges: number;
  totalPowerUpsCollected: number;
  totalCriticalHits: number;
  totalCastleDeaths: number;
  collectedPowerUpTypes: string[];
  activePowerUps: ActivePowerUp[];
  guardianMilestonesDefeated: number[];
  finalWon: boolean; // beat level 100's guardians: levels past 100 open up
  shownTooltips: string[];
  sameLevelSince: number;
  debutWavesTriggered: Record<number, number>; // level -> times fired

}

// Entity state - game objects
export interface EntityState {
  enemies: Enemy[];
  pendingEnemies: Enemy[]; // Enemies waiting to spawn (staggered wave spawning)
  defenders: Defender[];
  arrows: Arrow[];
  vortexes: VortexData[];
  tornados: TornadoData[];
  snowBanks: SnowBankData[];
  sweeps: SweepData[];
  iceWalls: IceWallData[];
  golems: GolemData[];
  dragons: DragonData[];
  echo: EchoState;
  iceLens: IceLensState;
  frozenDead: ThrallData[]; // Frozen Dead thralls (not saved)
  finalWave: { ids: string[]; killed: string[] };
  castleRebuild?: CastleRebuild; // the castle has fallen and is being rebuilt (not saved) // level 100's guardians in play (not saved: a reload respawns them)
  phoenix: PhoenixData | null; // the Phoenix egg cycle, while Phoenix is owned
  aoeZones: AoeZoneData[];
  landMines: LandMineData[];
  flowers: FlowerData[];
  attackSpeedBuff?: AttackSpeedBuff;
  spawnedPowerUp: SpawnedPowerUp | null;
}

// Tracking state - used for targeting logic
export interface TrackingState {
  predictedArrowDamage: Map<string, number>;
  globalSkillCooldowns: Record<string, number>; // skill_id -> ready_at timestamp
}

// Visual effects - ephemeral, NOT saved
export interface VisualEffects {
  goldPopups: GoldPopup[];
  xpPopups: XpPopup[];
  floatingTexts: FloatingText[];
  damageNumbers: DamageNumber[];
  skillVisuals: SkillVisual[];
  coneEffects: ConeEffect[];
  levelUpAnimations: LevelUpAnimation[];
  upgradeAnimations: UpgradeAnimation[];
  mergeAnimations: MergeAnimation[];
  lightningBolts: LightningBoltData[];
  achievementQueue: string[]; // achievement IDs waiting to show popup
  victory?: boolean; // the "you win" screen is up
}

// Combined game state (what gets passed around)
export interface GameState {
  core: CoreState;
  entities: EntityState;
  tracking: TrackingState;
  visuals: VisualEffects;
}
