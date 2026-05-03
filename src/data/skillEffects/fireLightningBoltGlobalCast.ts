import type { SkillContext } from "../../types/GameState";

// Fire Lightning Bolt - instantly kills highest HP enemy on map
export const fireLightningBoltGlobalCast = (
  context: SkillContext
) => {
  // Find the enemy with the highest current health
  const highestHpEnemy = context.enemies.reduce((highest, current) => {
    return current.health > highest.health ? current : highest;
  }, context.enemies[0]);

  if (!highestHpEnemy) {
    return; // No enemies on map
  }

  // Instantly kill the highest HP enemy by setting health to 0
  const damage = highestHpEnemy.health;
  highestHpEnemy.health = 0;

  // Grant XP via bonusDamage for the kill
  context.bonusDamage.push({
    amount: damage,
    x: highestHpEnemy.x + 10,
    y: highestHpEnemy.y - 10,
    elementType: "fire",
  });

  // TODO: Add visual lightning bolt effect here when we implement visual effects
  console.log(
    `⚡ Lightning bolt struck ${highestHpEnemy.id} for instant kill!`
  );
};
