import { useCallback, useEffect } from "react";
import type { GameState } from "../types/GameStateSlices";
import type { ElementType } from "../data/elements";
import type { MergeAnimation, Skill } from "../types/GameState";
import { shopItems, getCurrentPrice } from "../data/shopItems";
import { allUpgrades, castleMaxHpUpgrade, getStrongestMageDamage, isUpgradeMaxed } from "../data/upgrades";
import { createDefender } from "../utils/gameLogic/defender";
import {
  createUpgradeAnimation,
} from "../utils/gameLogic/uiUtils";
import { GAME_DIMENSIONS, MAGE_Y } from "../constants/gameDimensions";
import { purchaseSkillSliced } from "../utils/skillUtils";
import { advanceStar, getStarUpgradeCost, getHireMageCost } from "../utils/starSystem";
import { recalculateElementDamage } from "../utils/gameLogic/mutations";
import { formatNumber } from "../utils/formatNumber";

import { tryUnlockAchievement } from "../utils/achievementUtils";
import AchievementGrid from "./AchievementGrid";
import "./GameSidebar.css";
import Mages from "./Mages";
import GoldIcon from "./GoldIcon";
import PixelIcon from "./PixelIcon";
import { MAGE_BODY, MAGE_FEET } from "../constants/mageLayout";

export type SidebarTab = "mages" | "stats";

interface GameSidebarProps {
  stateRef: React.MutableRefObject<GameState>;
  triggerRender: () => void;
  forceElement?: ElementType | "general" | null;
  forceKey?: number; // bumps to re-apply forceElement (e.g. clicking the same mage again)
  activeTab: SidebarTab;
  onTabChange: (tab: SidebarTab) => void;
  onReset: () => void;
}

const GameSidebar: React.FC<GameSidebarProps> = ({
  stateRef,
  triggerRender,
  forceElement = null,
  forceKey = 0,
  activeTab,
  onTabChange: setActiveTab,
  onReset,
}) => {
  const getCooldownReadyAt = useCallback(
    (elementType: ElementType, skill: Skill): number | undefined => {
      const state = stateRef.current;
      if (skill.global) return state.tracking.globalSkillCooldowns[skill.id];
      return state.entities.defenders.find((d) => d.type === elementType)?.skillCooldowns?.[skill.id];
    },
    [stateRef],
  );

  useEffect(() => {
    if (forceElement) setActiveTab("mages");
  }, [forceElement, forceKey, setActiveTab]);

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes
      .toString()
      .padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const handleSkillPurchase = (skillId: string) => {
    purchaseSkillSliced(stateRef.current, skillId);
    triggerRender();
  };

  const handlePurchase = (itemId: string) => {
    const state = stateRef.current;
    // Handle Fortify Castle upgrade (not in shopItems array)
    if (itemId === "castle_max_hp") {
      const castlePrice = getCurrentPrice(castleMaxHpUpgrade, state.core.purchases);
      if (state.core.gold < castlePrice) return;
      state.core.gold -= castlePrice;
      state.core.totalGoldSpent += castlePrice;
      const oldMax = state.core.maxCastleHealth;
      state.core.maxCastleHealth *= 5;
      state.core.castleHealth += state.core.maxCastleHealth - oldMax;
      state.core.purchases = {
        ...state.core.purchases,
        castle_max_hp: (state.core.purchases.castle_max_hp || 0) + 1,
      };
      triggerRender();
      return;
    }

    const item = shopItems.find((shopItem) => shopItem.id === itemId);
    const currentPrice = getCurrentPrice(item!, state.core.purchases);
    if (!item || state.core.gold < currentPrice) return;

    // Handle Empower Click upgrade
    if (itemId === "empower_click") {
      const strongestDamage = getStrongestMageDamage(state.core.elements, state.core.mageProgress);
      if (strongestDamage <= 0) return; // No mages yet
      state.core.gold -= currentPrice;
      state.core.totalGoldSpent += currentPrice;
      state.core.clickDamage = Math.floor(strongestDamage / 2);
      state.core.purchases = {
        ...state.core.purchases,
        [itemId]: (state.core.purchases[itemId] || 0) + 1,
      };
      triggerRender();
      return;
    }

    // Handle upgrade shop items
    const upgradeItem = allUpgrades.find((upgrade) => upgrade.id === itemId);
    if (upgradeItem) {
      // Determine the element type from the upgrade ID
      const elementType = itemId.split("_")[0] as ElementType;

      if (isUpgradeMaxed(upgradeItem, state.core.purchases)) return;

      // Find all mages of this element type to get their positions
      const magesOfType = state.entities.defenders.filter(
        (defender) => defender.type === elementType
      );

      const newUpgradeAnimations = magesOfType.map((mage) =>
        createUpgradeAnimation(
          elementType,
          // Centred on the mage's body, 14px above its feet (the burst's ground row).
          mage.x + MAGE_BODY.x,
          mage.y + MAGE_FEET.y - 14,
          Date.now()
        )
      );

      // Update state
      state.core.gold -= currentPrice;
      state.core.totalGoldSpent += currentPrice;
      state.core.purchases = {
        ...state.core.purchases,
        [itemId]: (state.core.purchases[itemId] || 0) + 1,
      };
      state.visuals.upgradeAnimations = [
        ...state.visuals.upgradeAnimations,
        ...newUpgradeAnimations,
      ];
      triggerRender();
    }
  };

  const handlePurchaseMage = (elementType: ElementType) => {
    const state = stateRef.current;
    const progress = state.core.mageProgress[elementType];
    const mage = state.entities.defenders.find((d) => d.type === elementType);
    const cost = mage ? getStarUpgradeCost(progress) : getHireMageCost(progress);

    if (state.core.gold < cost) return;

    state.core.gold -= cost;
    state.core.totalGoldSpent += cost;

    if (!mage) {
      state.entities.defenders = [
        ...state.entities.defenders,
        createDefender(GAME_DIMENSIONS.DEFENDER_SPAWN_X, MAGE_Y[elementType], elementType),
      ];
    } else {
      // Star up: one mage per element, each purchase adds a star.
      state.core.totalMerges++;
      const newProgress = advanceStar(progress);
      state.core.mageProgress[elementType] = newProgress;
      recalculateElementDamage(state.core.elements, elementType, newProgress);

      const starUp: MergeAnimation = {
        id: `merge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        elementType,
        toPosition: { x: mage.x, y: mage.y },
        startTime: Date.now(),
        duration: 1000,
        resultStars: newProgress.stars,
        resultTier: newProgress.tier,
      };
      state.visuals.mergeAnimations = [...state.visuals.mergeAnimations, starUp];
    }

    state.core.purchases = {
      ...state.core.purchases,
      [elementType]: (state.core.purchases[elementType] || 0) + 1,
    };
    triggerRender();
  };

  // Read current state for rendering
  const { core, entities } = stateRef.current;

  return (
    <div className="game-sidebar">
      <div className="sidebar-tabs">
        <button
          className={`sidebar-tab ${activeTab === "mages" ? "active" : ""}`}
          onClick={() => setActiveTab("mages")}
        >
          <PixelIcon name="hat_purple" size={22} inline /> Mages
        </button>
        <button
          className={`sidebar-tab ${activeTab === "stats" ? "active" : ""}`}
          onClick={() => {
            setActiveTab("stats");
            tryUnlockAchievement("stats_man", stateRef.current);
            triggerRender();
          }}
        >
          <PixelIcon name="chart" size={22} inline /> Stats
        </button>
      </div>

      {activeTab === "mages" && (
        <div className="sidebar-content">
          <Mages
            elements={core.elements}
            currentGold={core.gold}
            purchases={core.purchases}
            defenders={entities.defenders}
            mageProgress={core.mageProgress}
            killsByElement={core.killsByElement}
            maxCastleHealth={core.maxCastleHealth}
            onPurchaseMage={handlePurchaseMage}
            onPurchaseUpgrade={handlePurchase}
            onPurchaseSkill={handleSkillPurchase}
            forceElement={forceElement}
            forceKey={forceKey}
            getCooldownReadyAt={getCooldownReadyAt}
          />
        </div>
      )}

      {activeTab === "stats" && (
        <div className="sidebar-content stats-content">
          <div className="stats-section">
            <h3>Game Stats</h3>
            <div className="stat-row">
              <span className="stat-icon"><PixelIcon name="hourglass" size={22} /></span>
              <span className="stat-label">Time Played:</span>
              <span className="stat-value">{formatTime(core.timeSurvived)}</span>
            </div>
            <div className="stat-row">
              <span className="stat-icon"><PixelIcon name="floppy" size={22} /></span>
              <span className="stat-label">Last Save:</span>
              <span className="stat-value">
                {new Date(core.lastSave).toLocaleTimeString()}
              </span>
            </div>
            <div className="stat-row">
              <span className="stat-icon"><PixelIcon name="cursor" size={22} /></span>
              <span className="stat-label">Click Damage:</span>
              <span className="stat-value">{core.clickDamage}</span>
            </div>
            <div className="stat-row">
              <span className="stat-icon"><PixelIcon name="skull" size={22} /></span>
              <span className="stat-label">Enemies Killed:</span>
              <span className="stat-value">{formatNumber(core.totalEnemiesKilled)}</span>
            </div>
            <div className="stat-row">
              <span className="stat-icon"><GoldIcon /></span>
              <span className="stat-label">Total Gold Earned:</span>
              <span className="stat-value">{formatNumber(core.totalGoldEarned)}</span>
            </div>
            <div className="stat-row">
              <span className="stat-icon"><PixelIcon name="castle" size={22} /></span>
              <span className="stat-label">Castle Deaths:</span>
              <span className="stat-value">{core.totalCastleDeaths}</span>
            </div>
          </div>

          <div className="stats-section">
            <AchievementGrid state={stateRef.current} />
          </div>

          <button
            className="reset-game-button"
            onClick={() => {
              if (window.confirm("Reset your game? This wipes all your progress and can't be undone.")) onReset();
            }}
          >
            Reset my game
          </button>
        </div>
      )}
    </div>
  );
};

export default GameSidebar;
