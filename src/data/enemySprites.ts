// Sprite viewport config for tiny-rpg character pack.
// srcRect = [x, y, w, h] within any 100x100 tile — this is the tight bbox
// of the character (union across all walk frames).
// displayHeight = CSS height in px. Width is scaled proportionally.

import type { EnemyType } from "../types/GameState";

const SPRITE_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<{ default: string }>(
      "../assets/enemies/tiny-rpg/*.png",
      { eager: true },
    ),
  ).map(([path, mod]) => [path.split("/").pop()!, mod.default]),
);

function urlFor(filename: string): string {
  const url = SPRITE_URLS[filename];
  if (!url) throw new Error(`Sprite not found: ${filename}`);
  return url;
}

export interface EnemySpriteConfig {
  src: string;
  frameCount: number;
  srcRect: readonly [x: number, y: number, w: number, h: number];
  displayHeight: number;
}

// Keys map 1:1 to the enemy taxonomy defined in GameState.ts.
export const ENEMY_SPRITES = {
  skeleton: {
    src: urlFor("Skeleton_Walk.png"),
    frameCount: 8,
    srcRect: [43, 41, 26, 16],
    displayHeight: 28,
  },
  skeleton_armored: {
    src: urlFor("Armored Skeleton_Walk.png"),
    frameCount: 8,
    srcRect: [46, 33, 18, 26],
    displayHeight: 38,
  },
  orc: {
    src: urlFor("Orc_Walk.png"),
    frameCount: 8,
    srcRect: [44, 41, 22, 17],
    displayHeight: 32,
  },
  orc_armored: {
    src: urlFor("Armored Orc_Walk.png"),
    frameCount: 8,
    srcRect: [42, 37, 25, 21],
    displayHeight: 32,
  },
  orc_elite: {
    src: urlFor("Elite Orc_Walk.png"),
    frameCount: 8,
    srcRect: [42, 33, 28, 25],
    displayHeight: 32,
  },
  soldier: {
    src: urlFor("Soldier_Walk.png"),
    frameCount: 8,
    srcRect: [41, 38, 17, 22],
    displayHeight: 32,
  },
  swordsman: {
    src: urlFor("Swordsman_Walk.png"),
    frameCount: 8,
    srcRect: [42, 38, 24, 23],
    displayHeight: 32,
  },
  knight: {
    src: urlFor("Knight_Walk.png"),
    frameCount: 8,
    srcRect: [41, 38, 26, 20],
    displayHeight: 32,
  },
  knight_templar: {
    src: urlFor("Knight Templar_Walk02.png"),
    frameCount: 8,
    srcRect: [42, 39, 28, 18],
    displayHeight: 32,
  },
  axeman: {
    src: urlFor("Armored Axeman_Walk.png"),
    frameCount: 8,
    srcRect: [44, 36, 19, 22],
    displayHeight: 32,
  },
  bat: {
    src: urlFor("Bat_Flying.png"),
    frameCount: 6,
    srcRect: [37, 36, 25, 18],
    displayHeight: 24,
  },
  slime: {
    src: urlFor("Slime_Walk.png"),
    frameCount: 6,
    srcRect: [35, 44, 28, 13],
    displayHeight: 20,
  },
  mounted_orc: {
    src: urlFor("Orc rider_Walk.png"),
    frameCount: 8,
    srcRect: [37, 28, 33, 29],
    displayHeight: 50,
  },
  mounted_human: {
    src: urlFor("Lancer_Walk02.png"),
    frameCount: 8,
    srcRect: [33, 27, 49, 30],
    displayHeight: 50,
  },

  // Not yet used — kept here so they're ready when we add "special" enemies
  // (healer, caster, etc.) or extra ranged units.
  archer: {
    src: urlFor("Archer_Walk.png"),
    frameCount: 8,
    srcRect: [40, 39, 22, 19],
    displayHeight: 32,
  },
  skeleton_archer: {
    src: urlFor("Skeleton Archer_Walk.png"),
    frameCount: 8,
    srcRect: [42, 37, 21, 23],
    displayHeight: 32,
  },
  necromancer: {
    src: urlFor("Necromancer_Walk.png"),
    frameCount: 6,
    srcRect: [32, 29, 29, 35],
    displayHeight: 52,
  },
  priest: {
    src: urlFor("Priest_Walk.png"),
    frameCount: 8,
    srcRect: [44, 37, 16, 22],
    displayHeight: 32,
  },
  wizard: {
    src: urlFor("Wizard_Walk.png"),
    frameCount: 8,
    srcRect: [43, 38, 17, 21],
    displayHeight: 32,
  },
  werewolf: {
    src: urlFor("Werewolf_Walk.png"),
    frameCount: 8,
    srcRect: [42, 40, 28, 18],
    displayHeight: 32,
  },
  werebear: {
    src: urlFor("Werebear_Walk.png"),
    frameCount: 8,
    srcRect: [42, 39, 21, 19],
    displayHeight: 32,
  },
} as const satisfies Record<string, EnemySpriteConfig>;

export type EnemySpriteKey = keyof typeof ENEMY_SPRITES;

// Ordered list of armor tiers for the sliding window in waveGenerator.
// Index 0 is the weakest (unarmored skeleton), index N-1 is the strongest
// (heavily armored human). The window slides across this as level grows.
export const ARMOR_TIERS: readonly EnemyType[] = [
  "skeleton_armored",
  "skeleton",
  "orc",
  "orc_armored",
  "orc_elite",
  "soldier",
  "swordsman",
  "knight",
  "knight_templar",
  "axeman",
] as const;
