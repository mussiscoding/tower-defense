import "./Defender.css";
import type { ElementType } from "../data/elements";
import type { MageProgress } from "../types/GameState";
import { mageAttackSprites } from "../assets/mages/mage-sprites";
import { getRankColor } from "../utils/starSystem";

interface DefenderProps {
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
}

const Defender: React.FC<DefenderProps> = ({
  type,
  x,
  y,
  currentAnimationFrame = 0,
  mageProgress,
  isSpeedBuffed,
  fissureProgress,
  madnessProgress,
}) => {
  const starIndicator = mageProgress && mageProgress.stars > 0 && (
    <div className="defender-stars-arc">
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
  const spriteSrc = mageAttackSprites[spriteKey];

  return (
    <div
      className={`defender defender-${type}`}
      style={{
        left: `${x}px`,
        top: `${y}px`,
      }}
    >
      <div className="defender-sprite-container">
        <img
          src={spriteSrc}
          alt={`${type} mage attack frame ${currentAnimationFrame}`}
          className={`defender-sprite-image defender-sprite-${type}`}
        />
      </div>
      {isSpeedBuffed && (
        <svg className="wind-gust-effect" viewBox="0 0 50 40" xmlns="http://www.w3.org/2000/svg">
          <path d="M2 12 Q10 10 20 12 Q30 14 38 11" stroke="rgba(180,220,255,0.7)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          <path d="M5 20 Q15 18 25 20 Q35 22 45 19" stroke="rgba(180,220,255,0.6)" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <path d="M0 28 Q12 26 22 28 Q32 30 42 27" stroke="rgba(180,220,255,0.5)" strokeWidth="1" fill="none" strokeLinecap="round" />
        </svg>
      )}
      {starIndicator}
      {fissureProgress && fissureProgress.current > 0 && (
        <div className="fissure-rock-stack">
          {Array.from({ length: fissureProgress.current }, (_, i) => (
            <div
              key={i}
              className="fissure-rock"
              style={{ bottom: `${i * 7}px` }}
            >
              🪨
            </div>
          ))}
        </div>
      )}
      {madnessProgress && madnessProgress.current > 0 && (
        <div className="madness-stack">
          {Array.from({ length: madnessProgress.current }, (_, i) => (
            <div
              key={i}
              className="madness-orb"
              style={{
                left: `${(i % 2) * 8}px`,
                bottom: `${Math.floor(i / 2) * 7}px`,
              }}
            >
              💜
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Defender;
