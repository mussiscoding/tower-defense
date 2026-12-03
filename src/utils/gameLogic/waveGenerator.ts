import type { EnemyType } from "../../types/GameState";
import { ARMOR_TIERS, type EnemySpriteKey } from "../../data/enemySprites";

export interface WaveEnemy {
  health: number;
  enemyType: EnemyType;
  speed: number;
}

export interface WaveComposition {
  totalDifficultyValue: number;
  waveEnemies: WaveEnemy[];
}

export type WaveMode = "fixed-budget" | "fixed-mean";

export const WAVE_BASE_HP = 50;
export const WAVE_GROWTH_RATE = 1.365;
const MEAN_BASE_HP = 10;
const MIN_ENEMIES = 2;
const MAX_ENEMIES = 10;
const SIGMA_RATIO = 0.33;

// Armor window grows from 1 → 2 → 3 tiers, then slides.
// Level 1-2:   [tier 0]                (1 tier — introduces armored skeleton)
// Level 3-6:   [tier 0, tier 1]        (2 tiers — adds plain skeleton)
// Level 7+:    [tier 0, tier 1, tier 2] then shifts one tier every ARMOR_WINDOW_STEP levels
const ARMOR_WINDOW_MAX_SIZE = 3;
const ARMOR_WINDOW_STEP = 7;
const ARMOR_SIZE_2_LEVEL = 3;
const ARMOR_SIZE_3_LEVEL = 7;

// Special roles compete with the standard armor tier for each enemy slot in a
// wave. Each role has stat modifiers and a `spriteFor(level)` function that
// picks the actual EnemyType to render — the fast role slides its sprite
// through bat / mounted_orc / mounted_human as levels progress.
type SpecialRoleKey = "fast" | "slime";
type SpecialRole = {
  key: SpecialRoleKey;
  weight: number;
  minLevel: number;
  hpMod: number;
  speed: number;
  spriteFor: (level: number) => EnemyType;
};

const SPECIAL_ROLES: readonly SpecialRole[] = [
  {
    key: "fast",
    weight: 5,
    minLevel: 10,
    hpMod: 1.0,
    speed: 2,
    spriteFor: (level) =>
      level >= 50 ? "mounted_human" : level >= 30 ? "mounted_orc" : "bat",
  },
  {
    key: "slime",
    weight: 2,
    minLevel: 24,
    hpMod: 0.5,
    speed: 0.9,
    spriteFor: () => "slime",
  },
];
// Standard armor-tier weight; specials compete against this.
const STANDARD_WEIGHT = 20;

// Debut waves: at these exact levels the normal wave is replaced with a
// fixed-count wave of one enemy type. Total HP delivered equals the wave
// budget (accounting for slime splits), so the debut isn't easier or harder
// than the standard wave that would have spawned — it's just visually distinct.
// `waveCount` = how many debut waves in a row before normal waves resume at
// that level (used per-savefile — see core.debutWavesTriggered).
interface DebutWaveConfig {
  role: SpecialRoleKey;
  enemyType: EnemyType;
  enemiesPerWave: number;
  waveCount: number;
}

const DEBUT_WAVES: Record<number, DebutWaveConfig> = {
  10: { role: "fast", enemyType: "bat", enemiesPerWave: 12, waveCount: 2 },
  24: { role: "slime", enemyType: "slime", enemiesPerWave: 6, waveCount: 2 },
  30: { role: "fast", enemyType: "mounted_orc", enemiesPerWave: 5, waveCount: 2 },
  50: { role: "fast", enemyType: "mounted_human", enemiesPerWave: 5, waveCount: 2 },
};

export function getDebutWaveConfig(level: number): DebutWaveConfig | undefined {
  return DEBUT_WAVES[level];
}

// Guardians spawn at level 3, then every 7 levels up to LAST_GUARDIAN. Up to 56
// that's when a new armor tier joins the window, and the guardian's sprite is
// that incoming tier, so beating it previews the enemy about to appear in
// normal waves. After the window locks they cycle through sprites never seen
// in waves, so each still feels like a new boss.
const LAST_GUARDIAN = 147; // every 7 up to level 150 for now
export const GUARDIAN_MILESTONES: readonly number[] = [3, ...Array.from({ length: LAST_GUARDIAN / 7 }, (_, i) => 7 * (i + 1))];
const LATE_GUARDIAN_SPRITES: readonly EnemySpriteKey[] = ["archer", "priest", "wizard", "werewolf", "skeleton_archer", "werebear"];

// Level 100's guardians: one of every enemy type. Each carries a guardian
// number of FINAL_GUARDIAN_BASE + its index here, which picks its sprite.
export const FINAL_LEVEL = 100;
export const FINAL_GUARDIAN_BASE = 10000;
export const FINAL_GUARDIAN_SPRITES: readonly EnemySpriteKey[] = [
  ...(ARMOR_TIERS as readonly EnemySpriteKey[]), "bat", "slime", "mounted_orc", "mounted_human",
];
export const isFinalGuardian = (milestone: number | undefined) => milestone !== undefined && milestone >= FINAL_GUARDIAN_BASE;

export function guardianTierSprite(milestone: number): EnemySpriteKey | undefined {
  if (isFinalGuardian(milestone)) return FINAL_GUARDIAN_SPRITES[milestone - FINAL_GUARDIAN_BASE];
  const idx = GUARDIAN_MILESTONES.indexOf(milestone);
  if (idx < 0) return undefined;
  if (idx + 1 < ARMOR_TIERS.length) return ARMOR_TIERS[idx + 1] as EnemySpriteKey;
  return LATE_GUARDIAN_SPRITES[(idx + 1 - ARMOR_TIERS.length) % LATE_GUARDIAN_SPRITES.length];
}

function sampleHP(mean: number, stddev: number, min: number, max: number): number {
  const u1 = Math.random() || 0.0001;
  const u2 = Math.random();
  const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
  const raw = mean + z * stddev;
  return Math.round(Math.max(min, Math.min(max, raw)));
}

function randomEnemyCount(): number {
  return MIN_ENEMIES + Math.floor(Math.random() * (MAX_ENEMIES - MIN_ENEMIES + 1));
}

/**
 * The armor tiers available at a given difficulty level. Window grows from
 * 1 → 2 → 3 tiers, then slides one tier every ARMOR_WINDOW_STEP levels once
 * it reaches the max size. Caps at the last possible window (top 3 tiers).
 */
export function armorWindowForLevel(level: number): EnemyType[] {
  if (level < ARMOR_SIZE_2_LEVEL) return ARMOR_TIERS.slice(0, 1) as EnemyType[];
  if (level < ARMOR_SIZE_3_LEVEL) return ARMOR_TIERS.slice(0, 2) as EnemyType[];
  const shifts = Math.floor((level - ARMOR_SIZE_3_LEVEL) / ARMOR_WINDOW_STEP);
  const maxStart = ARMOR_TIERS.length - ARMOR_WINDOW_MAX_SIZE;
  const start = Math.min(shifts, maxStart);
  return ARMOR_TIERS.slice(start, start + ARMOR_WINDOW_MAX_SIZE) as EnemyType[];
}

function pickStandardTier(level: number): EnemyType {
  const window = armorWindowForLevel(level);
  return window[Math.floor(Math.random() * window.length)];
}

function availableSpecials(level: number): SpecialRole[] {
  return SPECIAL_ROLES.filter((r) => level >= r.minLevel);
}

function pickRole(level: number): "standard" | SpecialRoleKey {
  const available = availableSpecials(level);
  const totalWeight = STANDARD_WEIGHT + available.reduce((s, r) => s + r.weight, 0);
  let roll = Math.random() * totalWeight;
  if (roll < STANDARD_WEIGHT) return "standard";
  roll -= STANDARD_WEIGHT;
  for (const r of available) {
    if (roll < r.weight) return r.key;
    roll -= r.weight;
  }
  return "standard";
}

function specialToEnemy(
  role: SpecialRole,
  baseHealth: number,
  enemyType: EnemyType,
): WaveEnemy {
  return {
    health: Math.max(5, Math.floor(baseHealth * role.hpMod)),
    enemyType,
    speed: role.speed,
  };
}

// Debut waves hit 1.3x the normal wave HP budget — they're supposed to feel
// like a special moment, not a freebie.
const DEBUT_WAVE_HP_MULTIPLIER = 1.3;

function generateDebutWave(level: number, budget: number): WaveComposition {
  const debut = DEBUT_WAVES[level];
  const role = SPECIAL_ROLES.find((r) => r.key === debut.role)!;
  const debutBudget = Math.floor(budget * DEBUT_WAVE_HP_MULTIPLIER);
  const perUnitBase = Math.floor(debutBudget / debut.enemiesPerWave);
  const waveEnemies: WaveEnemy[] = [];
  for (let i = 0; i < debut.enemiesPerWave; i++) {
    waveEnemies.push(specialToEnemy(role, perUnitBase, debut.enemyType));
  }
  return { totalDifficultyValue: debutBudget, waveEnemies };
}

export function generateWave(
  level: number,
  { isDebut = false, mode = "fixed-budget" }: { isDebut?: boolean; mode?: WaveMode } = {},
): WaveComposition {
  const budget = Math.floor(WAVE_BASE_HP * Math.pow(WAVE_GROWTH_RATE, level - 1));

  if (isDebut && level in DEBUT_WAVES) return generateDebutWave(level, budget);

  const enemyCount = randomEnemyCount();
  const mean =
    mode === "fixed-budget"
      ? budget / enemyCount
      : Math.floor(MEAN_BASE_HP * Math.pow(WAVE_GROWTH_RATE, level - 1));
  const stddev = mean * SIGMA_RATIO;
  const minHP = Math.max(5, Math.floor(mean * 0.3));
  const maxHP = Math.floor(mean * 2);

  const waveEnemies: WaveEnemy[] = [];
  const standardTiers: EnemyType[] = [];
  const standardHPs: number[] = [];

  // First pass: pick roles + sample HPs. Standards go into a bucket so we can
  // sort them by tier before assigning HPs (heavier armor → higher HP), so a
  // wave never shows a plain skeleton with more HP than the orc next to it.
  for (let i = 0; i < enemyCount; i++) {
    const baseHealth = sampleHP(mean, stddev, minHP, maxHP);
    const role = pickRole(level);
    if (role === "standard") {
      standardTiers.push(pickStandardTier(level));
      standardHPs.push(baseHealth);
    } else {
      const special = SPECIAL_ROLES.find((r) => r.key === role)!;
      waveEnemies.push(specialToEnemy(special, baseHealth, special.spriteFor(level)));
    }
  }

  standardTiers.sort((a, b) => ARMOR_TIERS.indexOf(a) - ARMOR_TIERS.indexOf(b));
  standardHPs.sort((a, b) => a - b);
  for (let i = 0; i < standardTiers.length; i++) {
    waveEnemies.push({
      health: standardHPs[i],
      enemyType: standardTiers[i],
      speed: 1,
    });
  }

  return { totalDifficultyValue: budget, waveEnemies };
}
