import type { Defender, Enemy, SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";

/**
 * onAttack: binds the fire mage's target and the unbound enemies nearest it,
 * straight away (no projectile, so it can't miss). A skull mark appears under
 * each and chains rise out of them (fatalBondsRenderer, from `bondedAt`).
 */
export const fireFatalBondsOnAttack = (
  _defender: Defender,
  target: Enemy,
  context: SkillContext
) => {
  const unbound = context.enemies.filter((e) => e.health > 0 && !e.bondGroupId && !e.carried);
  if (unbound.length < 2) return;

  const groupSize = calculateSkillValue(
    SKILL_BASE_VALUES.FIRE_FATAL_BONDS_GROUP_SIZE,
    "fire_fatal_bonds_targets_upgrade",
    context.purchases
  );
  const dist = (a: Enemy, b: Enemy) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2;

  // Its target, or the nearest unbound enemy to it if the target's already bound.
  const first = unbound.includes(target) ? target : unbound.reduce((best, e) => (dist(e, target) < dist(best, target) ? e : best));
  const group = [first, ...unbound.filter((e) => e !== first).sort((a, b) => dist(a, first) - dist(b, first))].slice(0, groupSize);

  const now = Date.now();
  const groupId = `bond_${now}_${Math.random().toString(36).slice(2, 11)}`;
  for (const e of group) {
    e.bondGroupId = groupId;
    e.bondedAt = now;
  }
};
