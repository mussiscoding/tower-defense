// Game area dimensions — must match .game-area in GameArea.css
export const GAME_DIMENSIONS = {
  WIDTH: 1000,
  HEIGHT: 600,
  CASTLE_WIDTH: 75,
  DEFENDER_SPAWN_X: 30, // X position where defenders spawn (50% of castle width)
  DEFENDER_SPAWN_Y_MIN: 50, // Minimum Y position for defenders
  DEFENDER_SPAWN_Y_MAX: 550, // Maximum Y position for defenders (600 - 50)
} as const;

// Fixed Y position of each element's mage
export const MAGE_Y = {
  fire: 137,
  ice: 262,
  earth: 387,
  air: 512,
} as const;

// Game mechanics constants
export const GAME_MECHANICS = {
  ARROW_SPEED: 300,
} as const;
