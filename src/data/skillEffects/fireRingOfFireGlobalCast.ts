import type { SkillContext, AoeZoneData } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { calculateSkillValue } from "../../utils/skills";
import {
  RING_OF_FIRE_BEAT_MS,
  RING_OF_FIRE_RING_MS,
  RING_OF_FIRE_WINDUP_MS,
} from "../../components/skillVisuals/ringOfFireRenderer";

// A wind-up (an ember mark glowing on the ground), then rings of flame bop
// outwards one after another, each hitting the enemies in its band once.
// The rings travel far faster than enemies walk.

export const fireRingOfFireGlobalCast = (context: SkillContext) => {
  const enemies = context.enemies.filter(
    (e) => e.health > 0 && e.x > GAME_DIMENSIONS.CASTLE_WIDTH && e.x < GAME_DIMENSIONS.WIDTH - 20,
  );
  if (enemies.length === 0) return;

  const rings = calculateSkillValue(SKILL_BASE_VALUES.FIRE_RING_OF_FIRE_RINGS, "fire_ring_of_fire_rings_upgrade", context.purchases);
  const width = SKILL_BASE_VALUES.FIRE_RING_OF_FIRE_WIDTH;
  const reach = rings * width;

  // Centre on the enemy with the most others within reach.
  const centre = (e: (typeof enemies)[number]) => ({ x: e.x + 10, y: e.y + 15 });
  let best = enemies[0];
  let bestCount = -1;
  for (const e of enemies) {
    const c = centre(e);
    const count = enemies.filter((o) => Math.hypot(o.x + 10 - c.x, o.y + 15 - c.y) <= reach).length;
    if (count > bestCount) {
      best = e;
      bestCount = count;
    }
  }
  const { x, y } = centre(best);

  const now = Date.now();
  const damage = (context.elements.fire?.baseStats.damage || 9) * SKILL_BASE_VALUES.FIRE_RING_OF_FIRE_DAMAGE_MULT;
  const id = `ring_of_fire_${now}_${Math.random().toString(36).slice(2, 9)}`;

  for (let i = 0; i < rings; i++) {
    const zone: AoeZoneData = {
      id: `${id}_${i}`,
      x,
      y,
      // Bands overlap a little so an enemy walking inwards between beats isn't missed.
      innerRadius: Math.max(0, i * width - 6),
      radius: (i + 1) * width,
      startTime: now + RING_OF_FIRE_WINDUP_MS + i * RING_OF_FIRE_BEAT_MS,
      duration: 100,
      slowEffect: 0,
      damagePerTick: damage,
      elementType: "fire",
      once: true,
    };
    context.aoeZones.push(zone);
  }

  context.skillVisuals.push(
    createSkillVisual(x, y, reach, now, {
      style: "ring_of_fire",
      duration: RING_OF_FIRE_WINDUP_MS + (rings - 1) * RING_OF_FIRE_BEAT_MS + RING_OF_FIRE_RING_MS,
      width,
    }),
  );
};
