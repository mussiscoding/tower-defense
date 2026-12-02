import React from "react";
import type { Enemy as EnemyType } from "../types/GameState";
import IceBlockEffect from "./IceBlockEffect";
import EnemySprite from "./EnemySprite";
import { enemySpriteSize } from "../utils/enemySpriteKey";
import { airborneHeight } from "../utils/gameLogic/updraft";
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

  const { h: spriteHeight, scale } = enemySpriteSize(enemy.enemyType, enemy.guardianMilestone);
  // Tall sprites (cavalry, necromancer) get a bigger ice block so it covers them.
  const iceScale = spriteHeight >= 45 ? 3 : 2;

  // Spawn animation: visual-only arc from parent center to final position
  let spawnOffsetY = 0;
  if (enemy.spawnAnimation) {
    const t = Math.min(1, (Date.now() - enemy.spawnAnimation.startTime) / enemy.spawnAnimation.duration);
    const baseOffset = enemy.spawnAnimation.originY - enemy.y; // distance from final pos to parent center
    spawnOffsetY = baseOffset * (1 - t) + Math.sin(t * Math.PI) * -10; // lerp + arc
  }

  // Lifted by Updraft: the body rises and wobbles, kicking; its shadow stays on the ground.
  const now = Date.now();
  const lift = enemy.airborne ? airborneHeight(enemy.airborne, now) : 0;
  const lifter: React.CSSProperties | undefined = enemy.airborne
    ? { transform: `translateY(${-lift}px) rotate(${Math.sin(now / 80) * 9}deg)` }
    : undefined;

  return (
    <div
      className={`enemy ${isSlowed ? "enemy-slow" : ""} ${enemy.enemyType === "guardian" ? "enemy-guardian" : ""}`}
      style={{
        left: `${enemy.x}px`,
        top: `${enemy.y}px`,
        transform: `translateY(${spawnOffsetY}px) scale(${scale})`,
        transformOrigin: "center center",
        visibility: enemy.carried ? "hidden" : undefined, // inside a Snowball: only its legs show (enemyStatusRenderer)
      }}
      onClick={() => onClick(enemy)}
    >
      {enemy.airborne && <div className="enemy-air-shadow" style={{ opacity: 0.45 - lift / 200 }} />}
      <div className="enemy-lifter" style={lifter}>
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
    </div>
  );
};

export default Enemy;
