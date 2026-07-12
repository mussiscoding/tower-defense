import React, { useState, useEffect } from "react";
import "./Mages.css";
import type { ElementData, Defender, MageProgress } from "../types/GameState";
import type { ElementType } from "../data/elements";
import { getXPForLevel } from "../data/elements";
import { allSkills } from "../data/allSkills";
import { getCurrentPrice } from "../data/shopItems";
import { formatNumber } from "../utils/formatNumber";
import { allUpgrades, castleMaxHpUpgrade, empowerClickUpgrade, getStrongestMageDamage, getUpgradeRequiredStars, UPGRADE_MAXED_STARS } from "../data/upgrades";
import {
  getStarUpgradeCost,
  getTrainMageCost,
  canPurchaseMoreStars,
  getStarDamageMultiplier,
  getTotalStars,
  getRankName,
  getRankColor,
  getNextRankName,
  progressFromTotalStars,
} from "../utils/starSystem";
import { getBaseDamageWithLevelBonus } from "../data/elements";
import SkillsRow from "./SkillsRow";


interface MagesProps {
  elements: Record<ElementType, ElementData>;
  onPurchaseMage?: (elementType: ElementType) => void;
  onPurchaseUpgrade?: (itemId: string) => void;
  onPurchaseSkill?: (skillId: string) => void;
  currentGold?: number;
  purchases?: Record<string, number>;
  defenders?: Defender[];
  mageProgress?: Record<ElementType, MageProgress>;
  maxCastleHealth?: number;
  forceElement?: ElementType | "general" | null;
}

const Mages: React.FC<MagesProps> = ({
  elements,
  onPurchaseMage,
  onPurchaseUpgrade,
  onPurchaseSkill,
  currentGold = 0,
  purchases = {},
  defenders = [],
  mageProgress,
  maxCastleHealth = 500,
  forceElement = null,
}) => {
  const defaultProgress: MageProgress = { stars: 1, tier: "initiate" };
  const [selectedElement, setSelectedElement] = useState<ElementType | "general" | null>(
    null
  );
  const [elementTab, setElementTab] = useState<"stats" | "shop">("shop");

  useEffect(() => {
    if (forceElement) {
      setSelectedElement(forceElement);
      setElementTab("shop");
    }
  }, [forceElement]);

  const getXPProgress = (element: ElementData) => {
    const currentLevelXP = getXPForLevel(element.level);
    const nextLevelXP = getXPForLevel(element.level + 1);
    const currentXP = element.xp;

    // Calculate progress from current level XP to next level XP
    const xpForCurrentLevel = currentLevelXP;
    const xpForNextLevel = nextLevelXP;
    const xpProgress = currentXP - xpForCurrentLevel;
    const xpNeeded = xpForNextLevel - xpForCurrentLevel;

    const progress = xpNeeded > 0 ? (xpProgress / xpNeeded) * 100 : 0;
    return Math.max(0, Math.min(progress, 100));
  };

  const getElementColor = (elementType: ElementType) => {
    switch (elementType) {
      case "fire":
        return "#ff4444";
      case "ice":
        return "#6688ff";
      case "earth":
        return "#cd853f";
      case "air":
        return "#7eacc4";
      default:
        return "#666666";
    }
  };

  const getElementThemeStyle = (elementType: ElementType): React.CSSProperties => {
    const themes: Record<ElementType, { color: string; dim: string; bg: string }> = {
      fire:  { color: "#ff4444", dim: "rgba(255, 68, 68, 0.3)",  bg: "rgba(255, 68, 68, 0.06)" },
      ice:   { color: "#6688ff", dim: "rgba(102, 136, 255, 0.3)", bg: "rgba(102, 136, 255, 0.06)" },
      earth: { color: "#cd853f", dim: "rgba(205, 133, 63, 0.3)",  bg: "rgba(205, 133, 63, 0.06)" },
      air:   { color: "#7eacc4", dim: "rgba(126, 172, 196, 0.3)", bg: "rgba(126, 172, 196, 0.06)" },
    };
    const t = themes[elementType];
    return {
      "--element-color": t.color,
      "--element-color-dim": t.dim,
      "--element-bg": t.bg,
    } as React.CSSProperties;
  };

  const getElementName = (elementType: ElementType) => {
    return elementType.charAt(0).toUpperCase() + elementType.slice(1);
  };

  const handleElementClick = (elementType: ElementType) => {
    setSelectedElement(elementType);
  };

  const handlePurchaseMage = (elementType: ElementType) => {
    if (onPurchaseMage) {
      onPurchaseMage(elementType);
    }
  };

  const navButtons = (
    <div className="element-detail-header">
      <div className="element-nav-buttons">
        <button
          className="element-nav-btn"
          onClick={() => setSelectedElement(null)}
        >
          X
        </button>
        {(["fire", "ice", "earth", "air"] as const).map((el) => (
          <button
            key={el}
            className={`element-nav-btn ${selectedElement === el ? "active" : ""}`}
            onClick={() => setSelectedElement(el)}
            disabled={selectedElement === el}
          >
            {el.charAt(0).toUpperCase()}
          </button>
        ))}
        <button
          className={`element-nav-btn general-nav-btn ${selectedElement === "general" ? "active" : ""}`}
          onClick={() => setSelectedElement("general")}
          disabled={selectedElement === "general"}
        >
          🖱️
        </button>
      </div>
    </div>
  );

  if (selectedElement === "general") {
    const strongestDamage = mageProgress
      ? getStrongestMageDamage(elements, mageProgress)
      : 0;
    const empowerCost = getCurrentPrice(empowerClickUpgrade, purchases);
    const canAffordEmpower = currentGold >= empowerCost;

    const castleCost = getCurrentPrice(castleMaxHpUpgrade, purchases);
    const canAffordCastle = currentGold >= castleCost;
    const nextMaxHp = maxCastleHealth * 5;

    return (
      <div className="mages-container">
        {navButtons}

        <div className="element-detail-content">
          <h2 style={{ marginBottom: "12px" }}>General Upgrades</h2>

          <div className="element-shop-section">
            <div
              className={`shop-item general-upgrade ${!canAffordCastle ? "disabled" : ""}`}
              onClick={() => canAffordCastle && onPurchaseUpgrade?.(castleMaxHpUpgrade.id)}
            >
              <h5 className="shop-item-name">
                Fortify Castle - 💰{formatNumber(castleCost)}
              </h5>
              <p className="shop-item-description">
                5x castle max HP ({formatNumber(maxCastleHealth)} → {formatNumber(nextMaxHp)})
              </p>
            </div>

            <div
              className={`shop-item general-upgrade ${!canAffordEmpower ? "disabled" : ""}`}
              onClick={() => canAffordEmpower && onPurchaseUpgrade?.(empowerClickUpgrade.id)}
            >
              <h5 className="shop-item-name">
                Empower Click - 💰{formatNumber(empowerCost)}
              </h5>
              <p className="shop-item-description">
                Set click damage to half your strongest mage's damage ({formatNumber(Math.floor(strongestDamage / 2))})
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (selectedElement) {
    const elementData = elements[selectedElement];

    // Get all purchased skills that unlock with this element
    const purchasedSkillsForElement = allSkills.filter((skill) => {
      // Check if skill has unlock requirement for this element AND is purchased
      const hasElementRequirement =
        skill.unlockRequirements[selectedElement] !== undefined;
      const isPurchased = purchases[skill.id] > 0;
      const hasStats = skill.statName && skill.statValue;

      return hasElementRequirement && isPurchased && hasStats;
    });

    // Create abilities object dynamically from skills
    const currentAbilities: Record<string, string | number> = {};
    purchasedSkillsForElement.forEach((skill) => {
      if (skill.statName && skill.statValue) {
        const value =
          typeof skill.statValue === "function"
            ? skill.statValue(purchases)
            : skill.statValue;
        currentAbilities[skill.statName] = value;
      }
    });
    return (
      <div className="mages-container" style={getElementThemeStyle(selectedElement)}>
        {navButtons}

        <div className="element-detail-content">
          {/* Element Header with Icon and Name */}
          <div className="element-detail-header">
            <div
              className="element-icon-large"
              style={{ backgroundColor: getElementColor(selectedElement) }}
            >
              {selectedElement.charAt(0).toUpperCase()}
            </div>
            <div className="element-detail-info">
              <h2>{getElementName(selectedElement)}</h2>
              <div className="element-level">Level {elementData.level}</div>
              {mageProgress && (
                <div
                  className="element-stars"
                  style={{ color: getRankColor(mageProgress[selectedElement].tier) }}
                >
                  {"★".repeat(mageProgress[selectedElement].stars)}
                  {"☆".repeat(5 - mageProgress[selectedElement].stars)}
                  {" "}{getRankName(mageProgress[selectedElement].tier)}
                </div>
              )}
              <div className="element-xp-bar">
                <div
                  className="xp-progress"
                  style={{
                    width: `${getXPProgress(elementData)}%`,
                    backgroundColor: getElementColor(selectedElement),
                  }}
                />
              </div>
            </div>
          </div>

          {/* Element Tab Navigation */}
          <div className="element-tabs">
            <button
              className={`element-tab-button ${
                elementTab === "shop" ? "active" : ""
              }`}
              onClick={() => setElementTab("shop")}
            >
              🛒 Shop
            </button>
            <button
              className={`element-tab-button ${
                elementTab === "stats" ? "active" : ""
              }`}
              onClick={() => setElementTab("stats")}
            >
              📊 Stats
            </button>
          </div>

          {elementTab === "stats" && (
            <>
              <div className="element-detail-stats">
                <div className="stat-grid">
                  <div className="stat-item">
                    <span className="stat-label">Base Damage:</span>
                    <span className="stat-value">
                      {getBaseDamageWithLevelBonus(selectedElement, elementData.level)}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Star Multiplier:</span>
                    <span className="stat-value">
                      {formatNumber(getStarDamageMultiplier(mageProgress?.[selectedElement] ?? defaultProgress))}x
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Effective Damage:</span>
                    <span className="stat-value">
                      {formatNumber(elementData.baseStats.damage)}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Attack Speed:</span>
                    <span className="stat-value">
                      {elementData.baseStats.attackSpeed.toFixed(1)}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Range:</span>
                    <span className="stat-value">
                      {elementData.baseStats.range}
                    </span>
                  </div>
                  {/* Dynamically display purchased skill stats */}
                  {Object.entries(currentAbilities).map(
                    ([statName, statValue], index) => (
                      <div
                        key={statName}
                        className={`stat-item ${
                          index === Object.entries(currentAbilities).length - 1
                            ? "stat-item-last"
                            : ""
                        }`}
                      >
                        <span className="stat-label">{statName}:</span>
                        <span className="stat-value">{statValue}</span>
                      </div>
                    )
                  )}

                  <div className="stat-separator"></div>

                  <div className="stat-item">
                    <span className="stat-label">Total XP:</span>
                    <span className="stat-value">{formatNumber(elementData.xp)}</span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Next Level At:</span>
                    <span className="stat-value">
                      {formatNumber(getXPForLevel(elementData.level + 1))}
                    </span>
                  </div>
                  <div className="stat-item">
                    <span className="stat-label">Remaining XP:</span>
                    <span className="stat-value">
                      {formatNumber(getXPForLevel(elementData.level + 1) - elementData.xp)}
                    </span>
                  </div>
                </div>
              </div>
            </>
          )}

          {elementTab === "shop" && (
            <div className="element-shop-section">
              {/* Skills Row */}
              <SkillsRow
                elementType={selectedElement}
                elements={elements}
                currentGold={currentGold}
                purchases={purchases}
                onPurchaseSkill={onPurchaseSkill}
              />

              {/* Mage Purchase / Merge */}
              {(() => {
                const progress = mageProgress?.[selectedElement] ?? defaultProgress;
                const magesOnField = defenders.filter(
                  (d) => d.type === selectedElement
                ).length;
                const isMerge = magesOnField >= 2;
                const cost = isMerge ? getStarUpgradeCost(progress) : getTrainMageCost(progress);
                const canAfford = currentGold >= cost;
                const canBuyMore = canPurchaseMoreStars(progress);
                const canPurchase = canAfford && canBuyMore;
                const nextTotal = getTotalStars(progress) + 1;
                const nextStars = ((nextTotal - 1) % 5) + 1;
                const nextRank = getNextRankName(nextTotal);
                const nextColor = getRankColor(progressFromTotalStars(nextTotal).tier);

                return (
                  <div
                    className={`shop-item shop-item-buy-mage ${!canPurchase ? "disabled" : ""}`}
                    onClick={() =>
                      canPurchase && handlePurchaseMage(selectedElement)
                    }
                  >
                    <div className="shop-item-row">
                      {isMerge ? (
                        <div className="merge-preview" style={{ color: nextColor }}>
                          <span className="merge-stars">{"★".repeat(nextStars)}</span>
                          <span className="merge-rank">{nextRank}</span>
                        </div>
                      ) : (
                        <div
                          className="mage-preview"
                          style={{ backgroundColor: getElementColor(selectedElement) }}
                        >
                          {selectedElement.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="shop-item-text">
                        <h5 className="shop-item-name">
                          {isMerge ? `Become ${nextRank} ${nextStars}` : `Train ${getRankName(progress.tier)} ${progress.stars}`}
                        </h5>
                        <span className="shop-item-cost">💰{formatNumber(cost)}</span>
                      </div>
                    </div>
                    {!canBuyMore && (
                      <p className="shop-item-description">Max rank reached!</p>
                    )}
                  </div>
                );
              })()}

              {/* Element-specific upgrades */}
              {allUpgrades
                .filter((item) => {
                  const matchesElement = item.id.startsWith(selectedElement);

                  const hasPrerequisite =
                    !item.prerequisiteSkill ||
                    (purchases[item.prerequisiteSkill] || 0) > 0;

                  // Hide maxed-out upgrades (requiredStars returns 999+ when at max purchases)
                  const purchaseCount = purchases[item.id] || 0;
                  const starsRequired = getUpgradeRequiredStars(item, purchaseCount);
                  const isMaxed = starsRequired >= UPGRADE_MAXED_STARS;

                  return matchesElement && hasPrerequisite && !isMaxed;
                })
                .map((item) => {
                  const purchaseCount = purchases[item.id] || 0;
                  const totalStars = mageProgress
                    ? getTotalStars(mageProgress[selectedElement])
                    : 1;
                  const starsNeeded = getUpgradeRequiredStars(item, purchaseCount);
                  const starLocked = starsNeeded > 0 && totalStars < starsNeeded;

                  if (starLocked) {
                    const rankNeeded = getRankName(progressFromTotalStars(starsNeeded).tier);
                    return (
                      <div
                        key={item.id}
                        className="shop-item disabled"
                      >
                        <h5 className="shop-item-name">
                          {item.name} - 🔒
                        </h5>
                        <p className="shop-item-description">
                          Unlocks at {rankNeeded}
                        </p>
                      </div>
                    );
                  }

                  const cost = getCurrentPrice(item, purchases);
                  const canAfford = currentGold >= cost;
                  return (
                    <div
                      key={item.id}
                      className={`shop-item ${!canAfford ? "disabled" : ""}`}
                      onClick={() => canAfford && onPurchaseUpgrade?.(item.id)}
                    >
                      <h5 className="shop-item-name">
                        {item.name} - 💰{formatNumber(cost)}
                      </h5>
                      <p className="shop-item-description">
                        {item.description}
                      </p>
                    </div>
                  );
                })}

            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mages-container">
      <h2>Mages</h2>
      <div className="elements-overview">
        {Object.entries(elements).map(([elementType, elementData]) => (
          <div
            key={elementType}
            className="element-card clickable"
            onClick={() => handleElementClick(elementType as ElementType)}
          >
            <div className="element-header">
              <div
                className="element-icon"
                style={{
                  backgroundColor: getElementColor(elementType as ElementType),
                }}
              >
                {elementType.charAt(0).toUpperCase()}
              </div>
              <div className="element-info">
                <h3>{getElementName(elementType as ElementType)}</h3>
                <div className="element-level">Level {elementData.level}</div>
                {mageProgress && (
                  <div
                    className="element-stars"
                    style={{ color: getRankColor(mageProgress[elementType as ElementType].tier) }}
                  >
                    {"★".repeat(mageProgress[elementType as ElementType].stars)}
                    {"☆".repeat(5 - mageProgress[elementType as ElementType].stars)}
                  </div>
                )}
              </div>
            </div>

            <div className="xp-section">
              <div className="xp-bar-container">
                <div className="xp-bar">
                  <div
                    className="xp-progress"
                    style={{
                      width: `${getXPProgress(elementData)}%`,
                      backgroundColor: getElementColor(
                        elementType as ElementType
                      ),
                    }}
                  />
                </div>
                <div className="xp-tooltip">
                  XP: {elementData.xp} / {getXPForLevel(elementData.level + 1)}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Mages;
