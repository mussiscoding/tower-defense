import type { SkillContext } from "../../types/GameState";
import { SKILL_BASE_VALUES } from "../allSkills";
import { calculateSkillValue } from "../../utils/skills";
import { createDefender } from "../../utils/gameLogic/defender";
import { GAME_DIMENSIONS, MAGE_Y } from "../../constants/gameDimensions";

// Where copies stand: the gaps between the mage rows, nearest the air mage first.
export const MIRROR_SLOTS = [450, 325, 200];

// The air mage splits: full copies stand on the wall for a while, attacking and
// using every per-mage skill the air mage has.
export const airMirrorImageGlobalCast = (context: SkillContext) => {
  const copies = calculateSkillValue(SKILL_BASE_VALUES.AIR_MIRROR_COPIES, "air_mirror_image_copies_upgrade", context.purchases);
  const until = Date.now() + SKILL_BASE_VALUES.AIR_MIRROR_DURATION;
  for (const y of MIRROR_SLOTS.slice(0, copies)) {
    const copy = createDefender(GAME_DIMENSIONS.DEFENDER_SPAWN_X, y, "air");
    copy.mirror = { until, fromY: MAGE_Y.air };
    context.mirrorImages?.push(copy);
  }
};
