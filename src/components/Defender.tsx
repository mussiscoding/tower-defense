import "./Defender.css";
import type { ElementType } from "../data/elements";
import type { MageProgress } from "../types/GameState";
import { mageAttackSprites, elementMageSprites } from "../assets/mages/mage-sprites";
import MageSprite from "./MageSprite";
import { MadnessCharge, VineCharge } from "./MageCharges";
import { getRankColor } from "../utils/starSystem";
import { MAGE_BODY } from "../constants/mageLayout";

interface DefenderProps {
  onClick?: () => void;
  id: string;
  type: ElementType;
  x: number;
  y: number;
  damage: number;
  attackSpeed: number;
  range: number;
  lastAttack: number;
  level: number;
  currentAnimationFrame?: number;
  mageProgress?: MageProgress;
  isSpeedBuffed?: boolean;
  fissureProgress?: { current: number; max: number };
  madnessProgress?: { current: number; max: number };
  mirror?: { until: number; fromY: number };
  fallen?: boolean; // knocked down while the castle is rebuilt
}

const Defender: React.FC<DefenderProps> = ({
  onClick,
  type,
  x,
  y,
  currentAnimationFrame = 0,
  mageProgress,
  isSpeedBuffed,
  fissureProgress,
  madnessProgress,
  mirror,
  fallen,
}) => {
  const starIndicator = !mirror && mageProgress && mageProgress.stars > 0 && (
    <div className="defender-stars-arc" style={{ left: MAGE_BODY.x - 20 }}>
      {Array.from({ length: mageProgress.stars }, (_, i) => {
        const n = mageProgress.stars;
        const radius = 16;
        // Spread stars along an arc from 30° to 150° (bottom semicircle)
        const startAngle = 30;
        const endAngle = 150;
        const angleDeg = n === 1 ? 90 : startAngle + i * (endAngle - startAngle) / (n - 1);
        const angleRad = (angleDeg * Math.PI) / 180;
        const offsetX = radius * Math.cos(angleRad);
        const offsetY = radius * Math.sin(angleRad) - 6;
        return (
          <span
            key={i}
            className="defender-star"
            style={{
              color: getRankColor(mageProgress.tier),
              left: `calc(50% + ${-offsetX}px)`,
              top: `${offsetY}px`,
            }}
          >
            ★
          </span>
        );
      })}
    </div>
  );

  const spriteKey =
    currentAnimationFrame === 0
      ? "idle"
      : (`attack${currentAnimationFrame}` as keyof typeof mageAttackSprites);
  const spriteSrc = (elementMageSprites[type] ?? mageAttackSprites)[spriteKey];

  return (
    <div
      className={`defender defender-${type}${mirror ? " defender-mirror" : ""}${mirror && mirror.until - Date.now() < 1000 ? " leaving" : ""}${fallen ? " defender-fallen" : ""}`}
      style={{
        left: `${x}px`,
        top: `${y}px`,
        ...(mirror && ({ "--mirror-dy": `${mirror.fromY - y}px` } as React.CSSProperties)),
        ...(onClick && { pointerEvents: "auto", cursor: "pointer" }),
      }}
      onClick={onClick}
    >
      <MageSprite type={type} src={spriteSrc} animationFrame={currentAnimationFrame} windBuff={isSpeedBuffed} />
      {starIndicator}
      {fissureProgress && fissureProgress.current > 0 && <VineCharge charge={fissureProgress} />}
      {madnessProgress && madnessProgress.current > 0 && <MadnessCharge charge={madnessProgress} />}
    </div>
  );
};

export default Defender;
