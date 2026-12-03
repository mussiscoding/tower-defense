import React, { useEffect, useRef, useState } from "react";
import "./SkillsRow.css";
import type { ElementData, Skill, SkillState } from "../types/GameState";
import type { ElementType } from "../data/elements";
import { calculateActualCooldown, getSkillStatesForElement } from "../utils/skillUtils";
import { getSkillById } from "../utils/skills";
import { formatNumber } from "../utils/formatNumber";
import GoldIcon from "./GoldIcon";

// Skills with a src/assets/skill-icons/<skill id>.svg show it; the rest show their number.
const SKILL_ICON_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<{ default: string }>("../assets/skill-icons/*.svg", {
      eager: true,
    }),
  ).map(([path, mod]) => [path.split("/").pop()!.replace(".svg", ""), mod.default]),
);

const SkillIcon: React.FC<{ skill: Skill; className: string }> = ({
  skill,
  className,
}) => {
  const url = SKILL_ICON_URLS[skill.id];
  if (url) return <img className="skill-image" src={url} alt="" />;
  return <span className={className}>{skill.icon}</span>;
};

interface SkillsRowProps {
  elementType: ElementType;
  elements: Record<ElementType, ElementData>;
  currentGold: number;
  purchases: Record<string, number>;
  onPurchaseSkill?: (skillId: string) => void;
  getCooldownReadyAt?: (elementType: ElementType, skill: Skill) => number | undefined;
}

const SkillsRow: React.FC<SkillsRowProps> = ({
  elementType,
  elements,
  currentGold,
  purchases,
  onPurchaseSkill,
  getCooldownReadyAt,
}) => {
  const cooldownEls = useRef(new Map<string, HTMLDivElement>());
  const [hoveredSkill, setHoveredSkill] = useState<string | null>(null);
  const [popupPosition, setPopupPosition] = useState({ x: 0, y: 0 });

  const skillStates = getSkillStatesForElement(
    elementType,
    elements,
    currentGold,
    purchases
  );

  // Pad to 10 skills for consistent UI (empty slots if fewer skills)
  const paddedSkillStates: Array<{ skill: Skill; state: SkillState } | null> = [
    ...skillStates,
  ];
  while (paddedSkillStates.length < 10) {
    paddedSkillStates.push(null);
  }

  // Cooldown clocks read live timers each frame and write straight to the DOM,
  // so the sidebar doesn't re-render 60 times a second.
  const purchasedRef = useRef(purchases);
  purchasedRef.current = purchases;
  useEffect(() => {
    if (!getCooldownReadyAt) return;
    let raf = 0;
    const tick = () => {
      const now = Date.now();
      cooldownEls.current.forEach((el, skillId) => {
        const skill = getSkillById(skillId);
        const readyAt = skill && getCooldownReadyAt(elementType, skill);
        const total = calculateActualCooldown(skillId, purchasedRef.current);
        const remaining = readyAt && total ? Math.min(1, Math.max(0, (readyAt - now) / total)) : 0;
        el.style.setProperty("--cooldown", String(remaining));
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [elementType, getCooldownReadyAt]);

  const handleSkillClick = (skillId: string, state: string) => {
    if (state === "purchaseable" && onPurchaseSkill) {
      onPurchaseSkill(skillId);
    }
  };

  return (
    <div className="skills-row">
      <div className="skills-header">
        <span className="skills-title">Skills</span>
      </div>
      <div className="skills-icons">
        {paddedSkillStates.map((skillState, index) => {
          if (!skillState) {
            // Empty skill slot
            return (
              <div key={index} className="skill-icon empty">
                <span className="skill-number">—</span>
              </div>
            );
          }

          const { skill, state } = skillState;
          return (
            <div
              key={skill.id}
              className={`skill-icon ${state} ${
                state === "purchaseable" ? "clickable" : ""
              }`}
              onClick={() => handleSkillClick(skill.id, state)}
              onMouseEnter={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                setPopupPosition({
                  x: rect.left + rect.width / 2,
                  y: rect.top - 10,
                });
                setHoveredSkill(skill.id);
              }}
              onMouseLeave={() => setHoveredSkill(null)}
            >
              <SkillIcon skill={skill} className="skill-number" />
              {state === "purchased" && skill.cooldown && (
                <div
                  className="skill-cooldown"
                  ref={(el) => {
                    if (el) cooldownEls.current.set(skill.id, el);
                    else cooldownEls.current.delete(skill.id);
                  }}
                />
              )}

              {/* Hover popup */}
              {hoveredSkill === skill.id && (
                <div
                  className="skill-popup"
                  style={{
                    left: `${popupPosition.x}px`,
                    top: `${popupPosition.y}px`,
                    transform: "translateX(-50%) translateY(-100%)",
                  }}
                >
                  <div className="skill-popup-content">
                    <div className="skill-popup-header">
                      <SkillIcon skill={skill} className="skill-popup-icon" />
                      <span className="skill-popup-name">{skill.name}</span>
                    </div>

                    <div className="skill-popup-requirements">
                      {skill.prerequisiteSkill && (() => {
                        const prereq = getSkillById(skill.prerequisiteSkill);
                        const isPurchased = (purchases[skill.prerequisiteSkill] || 0) > 0;
                        return (
                          <span className={`requirement ${isPurchased ? "met" : "not-met"}`}>
                            {prereq?.name || skill.prerequisiteSkill}
                            {isPurchased ? " ✓" : ""}
                          </span>
                        );
                      })()}
                      {Object.entries(skill.unlockRequirements).map(
                        ([element, level]) => {
                          const currentLevel =
                            elements[element as ElementType]?.level || 0;
                          const requiredLevel = Number(level);
                          const isMet = currentLevel >= requiredLevel;
                          return (
                            <span
                              key={element}
                              className={`requirement ${
                                isMet ? "met" : "not-met"
                              }`}
                            >
                              Level {requiredLevel}
                              {isMet ? " ✓" : ""}
                            </span>
                          );
                        }
                      )}
                    </div>

                    {state !== "purchased" && (
                      <div className="skill-popup-cost">
                        <GoldIcon /> {formatNumber(skill.cost)}
                      </div>
                    )}

                    <div className="skill-popup-description">
                      {skill.description}
                    </div>

                    {/* Show skill stats if available */}
                    {skill.statName && skill.statValue && (
                      <div className="skill-popup-stats">
                        <strong>{skill.statName}:</strong>{" "}
                        {typeof skill.statValue === "function"
                          ? skill.statValue(purchases)
                          : skill.statValue}
                      </div>
                    )}
                    {skill.cooldown && (
                      <div className="skill-popup-stats">
                        <strong>Cooldown:</strong>{" "}
                        {+(calculateActualCooldown(skill.id, purchases) / 1000).toFixed(1)}s
                      </div>
                    )}

                    <div className="skill-popup-state">
                      {state === "purchaseable" && "Click to purchase!"}
                      {state === "insufficient_gold" && "Need more gold"}
                      {state === "locked" && "Level requirements not met"}
                      {state === "purchased" && "Purchased ✓"}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SkillsRow;
