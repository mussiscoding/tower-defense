import type { SkillContext } from "../../types/GameState";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { hurt } from "../../utils/gameLogic/damageLedger";

export const earthEarthquakeGlobalCast = (
  context: SkillContext
) => {
  const element = context.elements["earth"];
  const damage = Math.floor((element?.baseStats.damage || 15) / 2);

  for (const enemy of context.enemies) {
    if (enemy.health <= 0) continue;
    hurt(enemy, damage, "earth_earthquake");
    context.bonusDamage.push({
      amount: damage,
      x: enemy.x + 10,
      y: enemy.y - 10,
      elementType: "earth",
    });
  }

  // Full-screen earthquake visual + screen shake
  const now = Date.now();
  context.skillVisuals.push(
    createSkillVisual(
      GAME_DIMENSIONS.WIDTH / 2,
      GAME_DIMENSIONS.HEIGHT / 2,
      0,
      now,
      { style: "earthquake", duration: 600 }
    )
  );
};
