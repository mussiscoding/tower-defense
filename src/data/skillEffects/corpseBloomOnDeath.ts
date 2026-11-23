import type { Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";

export const corpseBloomOnDeath = (
  enemy: Enemy,
  context: SkillContext,
) => {
  if (Math.random() >= SKILL_BASE_VALUES.CORPSE_BLOOM_SPAWN_CHANCE) return;

  context.flowers.push({
    id: `flower_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    x: enemy.x,
    y: enemy.y,
    spawnedAt: Date.now(),
    attacksFired: 0,
  });
};
