import type { GameState } from "../types/GameStateSlices";
import type { ElementType } from "./elements";
import { allSkills } from "./allSkills";

export type TooltipPlacement = "top" | "bottom" | "left" | "right" | "center";

const ELEMENT_TYPES: ElementType[] = ["fire", "ice", "earth", "air"];
const ELEMENT_PURCHASE_KEYS = new Set<string>(ELEMENT_TYPES);

const hasBoughtAnyUpgrade = (purchases: Record<string, number>): boolean =>
  Object.keys(purchases).some((k) => !ELEMENT_PURCHASE_KEYS.has(k));

const firstSkillUnlockLevel: Record<ElementType, number> = ELEMENT_TYPES.reduce(
  (acc, et) => {
    const levels = allSkills
      .map((s) => s.unlockRequirements[et])
      .filter((v): v is number => typeof v === "number");
    acc[et] = levels.length > 0 ? Math.min(...levels) : Infinity;
    return acc;
  },
  {} as Record<ElementType, number>,
);

export const getElementReadyForFirstUpgrade = (
  state: GameState,
): ElementType | null => {
  for (const et of ELEMENT_TYPES) {
    const hasMage = state.entities.defenders.some((d) => d.type === et);
    if (!hasMage) continue;
    const level = state.core.elements[et]?.level ?? 0;
    if (level >= firstSkillUnlockLevel[et]) return et;
  }
  return null;
};

export interface IntroTooltip {
  id: string;
  text: string;
  anchorSelector: string | null;
  placement: TooltipPlacement;
  reward: number;
  repeatable?: boolean;
  shouldShow: (state: GameState) => boolean;
}

export const TOOLTIP_REWARD = 100;
const KEEP_PUSHING_LEVELS_NAG_SECONDS = 600;

// Ordered by priority — earlier wins if multiple are eligible at once.
export const introTooltips: IntroTooltip[] = [
  {
    id: "click_enemy",
    text: "Click on an enemy to damage them!",
    anchorSelector: ".enemy",
    placement: "top",
    reward: TOOLTIP_REWARD,
    shouldShow: (state) =>
      state.entities.enemies.length > 0 &&
      state.entities.defenders.length === 0,
  },
  {
    id: "buy_first_mage",
    text: "Buy your first mage to kill enemies for you!",
    anchorSelector: ".shop-item-buy-mage",
    placement: "left",
    reward: TOOLTIP_REWARD,
    shouldShow: (state) =>
      state.entities.defenders.length === 0 && state.core.gold >= 100,
  },
  {
    id: "element_abilities",
    text: "Mages of different elements have different abilities — you'll need all of them!",
    anchorSelector: ".element-nav-buttons",
    placement: "left",
    reward: TOOLTIP_REWARD,
    shouldShow: (state) => state.entities.defenders.length >= 1,
  },
  {
    id: "buy_first_upgrade",
    text: "Buy your first mage skill!",
    anchorSelector: ".skill-icon.purchaseable, .skill-icon.insufficient_gold",
    placement: "left",
    reward: TOOLTIP_REWARD,
    shouldShow: (state) =>
      !hasBoughtAnyUpgrade(state.core.purchases) &&
      getElementReadyForFirstUpgrade(state) !== null,
  },
  {
    id: "guardian_appeared",
    text: "Guardians come every few levels and are extra strong!",
    anchorSelector: ".enemy-guardian",
    placement: "left",
    reward: TOOLTIP_REWARD,
    shouldShow: (state) =>
      state.entities.enemies.some((e) => e.enemyType === "guardian"),
  },
  {
    id: "level_up_difficulty",
    text: "Increase the level for more gold (and tougher enemies!)",
    anchorSelector: ".level-stat",
    placement: "bottom",
    reward: TOOLTIP_REWARD,
    shouldShow: (state) =>
      state.core.difficultyLevel === 1 && state.core.timeSurvived >= 90,
  },
  {
    id: "castle_death_warning",
    text: "If your castle dies, all is not lost — but you'll lose most of your remaining gold in rebuilding it.",
    anchorSelector: ".castle-container",
    placement: "right",
    reward: TOOLTIP_REWARD,
    shouldShow: (state) =>
      state.core.timeSurvived >= 120 && state.core.totalCastleDeaths === 0,
  },
  {
    id: "keep_pushing_levels",
    text: "Remember to keep pushing levels to earn more gold.",
    anchorSelector: ".level-stat",
    placement: "bottom",
    reward: 0,
    repeatable: true,
    shouldShow: (state) =>
      state.entities.defenders.length >= 1 &&
      state.core.timeSurvived - state.core.sameLevelSince >=
        KEEP_PUSHING_LEVELS_NAG_SECONDS,
  },
];

export const getNextTooltip = (state: GameState): IntroTooltip | null => {
  const shown = new Set(state.core.shownTooltips);
  for (const t of introTooltips) {
    if (!t.repeatable && shown.has(t.id)) continue;
    if (t.shouldShow(state)) return t;
  }
  return null;
};
