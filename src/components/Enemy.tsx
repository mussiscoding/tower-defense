import React from "react";
import type { Enemy as EnemyType } from "../types/GameState";
import IceBlockEffect from "./IceBlockEffect";
import EnemySprite from "./EnemySprite";
import { ENEMY_SPRITES } from "../data/enemySprites";
import { spriteKeyFor } from "../utils/enemySpriteKey";
import "./Enemy.css";

interface EnemyProps {
  enemy: EnemyType;
  onClick: (enemy: EnemyType) => void;
  isPaused: boolean;
}

const Enemy: React.FC<EnemyProps> = ({ enemy, onClick, isPaused }) => {
  const healthPercentage = (enemy.health / enemy.maxHealth) * 100;

  // Check if enemy is slowed
  const isSlowed = !!(
    enemy.slowEffect &&
    enemy.slowEndTime &&
    Date.now() < enemy.slowEndTime
  );

  const isMaddened = !!enemy.madness;
  // Tall sprites (cavalry, necromancer) get a bigger ice block so it covers them.
  const spriteHeight = ENEMY_SPRITES[spriteKeyFor(enemy.enemyType, enemy.guardianMilestone)].displayHeight;
  const iceScale = spriteHeight >= 45 ? 3 : 2;

  const scaleMap: Record<string, number> = { slime_child: 0.7, guardian: 4 };
  const scale = scaleMap[enemy.enemyType ?? "skeleton"] ?? 1;

  // Spawn animation: visual-only arc from parent center to final position
  let spawnOffsetY = 0;
  if (enemy.spawnAnimation) {
    const t = Math.min(1, (Date.now() - enemy.spawnAnimation.startTime) / enemy.spawnAnimation.duration);
    const baseOffset = enemy.spawnAnimation.originY - enemy.y; // distance from final pos to parent center
    spawnOffsetY = baseOffset * (1 - t) + Math.sin(t * Math.PI) * -10; // lerp + arc
  }

  return (
    <div
      className={`enemy ${isSlowed ? "enemy-slow" : ""} ${enemy.enemyType === "guardian" ? "enemy-guardian" : ""} ${isMaddened ? "enemy-madness" : ""}`}
      style={{
        left: `${enemy.x}px`,
        top: `${enemy.y}px`,
        transform: `translateY(${spawnOffsetY}px) scale(${scale})`,
        transformOrigin: "center center",
      }}
      onClick={() => onClick(enemy)}
    >
      <div className="enemy-health-bar">
        <div
          className="enemy-health-fill"
          style={{ width: `${healthPercentage}%` }}
        ></div>
      </div>
      <div className="enemy-sprite-area">
        <EnemySprite
          enemyType={enemy.enemyType}
          guardianMilestone={enemy.guardianMilestone}
          isPaused={isPaused}
        />
        <IceBlockEffect freezeUntil={enemy.freezeUntil} pixelSize={iceScale} />
      </div>
      <div className="enemy-health-text">
        {enemy.health}/{enemy.maxHealth}
      </div>
    </div>
  );
};

export default Enemy;
