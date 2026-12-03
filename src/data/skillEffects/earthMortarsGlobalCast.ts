import type { SkillContext, AoeZoneData, Enemy } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { createSkillVisual } from "../../utils/gameLogic/arrow";
import { GAME_DIMENSIONS } from "../../constants/gameDimensions";
import { calculateSkillValue } from "../../utils/skills";
import { planBarrageLine, type BarragePoint } from "../../utils/gameLogic/targeting";

const MORTAR_RING_DURATION = 1000;
const MORTAR_STAGGER = 400;
const MORTAR_OVERLAP = 0.8;
const MIN_MORTAR_X = GAME_DIMENSIONS.CASTLE_WIDTH + 20;

const randomBarrageLine = (aliveEnemies: Enemy[], count: number, splashRadius: number): BarragePoint[] => {
  const target = aliveEnemies[Math.floor(Math.random() * aliveEnemies.length)];
  const centerX = target.x + 10;
  const centerY = target.y + 15;
  const angle = Math.random() * Math.PI;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const spacing = splashRadius * 2 * MORTAR_OVERLAP;
  const halfLength = ((count - 1) * spacing) / 2;
  const positions: BarragePoint[] = [];
  for (let i = 0; i < count; i++) {
    const offset = -halfLength + i * spacing;
    positions.push({ x: centerX + cosA * offset, y: centerY + sinA * offset });
  }
  return positions;
};

export const earthMortarsGlobalCast = (context: SkillContext) => {
  const aliveEnemies = context.enemies.filter((e) => e.health > 0);
  if (aliveEnemies.length === 0) return;

  const element = context.elements["earth"];
  const baseDamage = element?.baseStats.damage || 15;
  const splashRadius = SKILL_BASE_VALUES.EARTH_MORTAR_SPLASH_RADIUS;
  const mortarCount = calculateSkillValue(
    SKILL_BASE_VALUES.EARTH_MORTAR_COUNT,
    "earth_mortar_count_upgrade",
    context.purchases,
  );
  const hasSmartTargeting = (context.purchases["earth_smart_targeting"] || 0) > 0;
  const now = Date.now();

  const positions = hasSmartTargeting
    ? planBarrageLine(aliveEnemies, splashRadius, mortarCount, MORTAR_OVERLAP)
    : randomBarrageLine(aliveEnemies, mortarCount, splashRadius);
  if (!positions) return;

  positions.forEach((pos, i) => {
    const mx = Math.max(MIN_MORTAR_X, pos.x);
    const my = pos.y;
    const delay = i * MORTAR_STAGGER;

    context.skillVisuals.push(
      createSkillVisual(mx, my, splashRadius, now + delay, {
        style: "mortar",
        duration: MORTAR_RING_DURATION,
      })
    );

    const mortarZone: AoeZoneData = {
      id: `mortar_${now}_${i}_${Math.random().toString(36).slice(2, 11)}`,
      x: mx,
      y: my,
      radius: splashRadius,
      startTime: now + delay + MORTAR_RING_DURATION / 2,
      duration: 150,
      slowEffect: 0,
      damagePerTick: baseDamage,
      elementType: "earth",
      source: "earth_mortars",
    };
    context.aoeZones.push(mortarZone);
  });
};
