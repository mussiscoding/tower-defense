import type { Enemy } from "../types/GameState";
import type React from "react";

interface BondGhost {
  x: number;
  y: number;
  bondGroupId: string;
  expireTime: number;
}

interface FatalBondsEffectProps {
  enemies: Enemy[];
  bondGhosts: BondGhost[];
  currentTime: number;
}

interface BondNode {
  x: number;
  y: number;
  flashing: boolean;
}

// Layered line widths and opacities for glow falloff (outermost first)
const GLOW_LAYERS = [
  { width: 8, opacity: 0.06 },
  { width: 5, opacity: 0.1 },
  { width: 3, opacity: 0.15 },
  { width: 1.5, opacity: 0.35 },
];

const FLASH_GLOW_LAYERS = [
  { width: 10, opacity: 0.1 },
  { width: 7, opacity: 0.15 },
  { width: 4, opacity: 0.25 },
  { width: 2, opacity: 0.5 },
];

const FatalBondsEffect: React.FC<FatalBondsEffectProps> = ({
  enemies,
  bondGhosts,
  currentTime,
}) => {
  const bondGroups = new Map<string, BondNode[]>();

  for (const enemy of enemies) {
    if (!enemy.bondGroupId || enemy.health <= 0) continue;
    let group = bondGroups.get(enemy.bondGroupId);
    if (!group) {
      group = [];
      bondGroups.set(enemy.bondGroupId, group);
    }
    const flashing = !!enemy.bondFlashUntil && currentTime < enemy.bondFlashUntil;
    group.push({ x: enemy.x, y: enemy.y, flashing });
  }

  for (const ghost of bondGhosts) {
    if (currentTime >= ghost.expireTime) continue;
    let group = bondGroups.get(ghost.bondGroupId);
    if (!group) {
      group = [];
      bondGroups.set(ghost.bondGroupId, group);
    }
    group.push({ x: ghost.x, y: ghost.y, flashing: true });
  }

  const lines: React.ReactElement[] = [];

  for (const [groupId, group] of bondGroups) {
    if (group.length < 2) continue;

    const isFlashing = group.some((n) => n.flashing);
    const layers = isFlashing ? FLASH_GLOW_LAYERS : GLOW_LAYERS;
    const color = isFlashing ? "#ff4444" : "#aa2020";

    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        const a = group[i];
        const b = group[j];
        const x1 = a.x + 10;
        const y1 = a.y + 15;
        const x2 = b.x + 10;
        const y2 = b.y + 15;

        for (let l = 0; l < layers.length; l++) {
          const layer = layers[l];
          lines.push(
            <line
              key={`${groupId}_${i}_${j}_${l}`}
              x1={x1} y1={y1} x2={x2} y2={y2}
              stroke={color}
              strokeWidth={layer.width}
              strokeOpacity={layer.opacity}
              strokeLinecap="round"
            />
          );
        }
      }
    }
  }

  if (lines.length === 0) return null;

  return (
    <svg
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        zIndex: 5,
      }}
    >
      {lines}
    </svg>
  );
};

export default FatalBondsEffect;
