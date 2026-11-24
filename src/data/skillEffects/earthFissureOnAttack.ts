import type { Defender, Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { calculateSkillValue } from "../../utils/skills";
import { VINE_DURATION } from "../../components/skillVisuals/vineWhipRenderer";

export const earthFissureCanCast = (
  defender: Defender,
  context: SkillContext
): boolean => {
  const hitsRequired = calculateSkillValue(
    SKILL_BASE_VALUES.EARTH_FISSURE_HITS,
    "earth_fissure_hits_upgrade",
    context.purchases,
  );
  return (defender.attackCount || 0) >= hitsRequired;
};

export const earthFissureOnAttack = (
  defender: Defender,
  _target: Enemy,
  context: SkillContext
) => {
  // Reset attack counter
  defender.attackCount = 0;

  const element = context.elements[defender.type];
  const damage = element?.baseStats.damage || 15;
  const bandHalfHeight = SKILL_BASE_VALUES.EARTH_FISSURE_BAND;
  const defenderX = defender.x + 20;
  const defenderY = defender.y + 20;

  const now = Date.now();

  // Find the angle from defender that hits the most enemies
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  let bestAngle = 0;
  let bestHits: Enemy[] = [];

  for (const candidate of aliveEnemies) {
    const dx = (candidate.x + 10) - defenderX;
    const dy = (candidate.y + 15) - defenderY;
    const angle = Math.atan2(dy, dx);
    const sinA = Math.sin(angle);
    const cosA = Math.cos(angle);

    const hits: Enemy[] = [];
    for (const e of aliveEnemies) {
      const ex = (e.x + 10) - defenderX;
      const ey = (e.y + 15) - defenderY;
      if (Math.abs(sinA * ex - cosA * ey) <= bandHalfHeight) hits.push(e);
    }
    if (hits.length > bestHits.length) {
      bestAngle = angle;
      bestHits = hits;
    }
  }

  // Apply damage to enemies in the best band
  for (const e of bestHits) {
    e.health = Math.max(0, e.health - damage);
    context.bonusDamage.push({
      amount: damage,
      x: e.x + 10,
      y: e.y - 10,
      elementType: "earth",
    });
  }

  // Visual: a vine lashing out along the chosen angle
  context.skillVisuals.push(
    createSkillVisual(defenderX, defenderY, bandHalfHeight, now, {
      style: "fissure",
      duration: VINE_DURATION,
      width: GAME_DIMENSIONS.WIDTH,
      angle: bestAngle,
    })
  );
};
