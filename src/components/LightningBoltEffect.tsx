import type { LightningBoltData } from "../types/GameState";
import lightningSrc from "../assets/effects/lightning.png";

// Sprite sheet: 720x72, 10 frames of 72x72 each
// Frames 0-3: charge-up sparks at origin (render at native size, no stretch)
// Frames 4-7: bolt extending out (stretch to reach target)
// Frames 8-9: bolt fading away (stretch + opacity fade)
const FRAME_SIZE = 72;
const TOTAL_FRAMES = 10;
const CHARGE_FRAMES = 4; // frames 0-3
const BOLT_FRAMES = 4; // frames 4-7
const FADE_FRAMES = 2; // frames 8-9

// Fraction of duration spent on charge-up vs bolt+fade.
// Also used by GameArea.tsx to time delayed damage delivery.
export const LIGHTNING_CHARGE_FRACTION = 0.75;

// Manual sprite offset to align charge-up with mage's casting hand
const SOURCE_OFFSET_X = -4;
const SOURCE_OFFSET_Y = -7;

interface Props {
  bolt: LightningBoltData;
  currentTime: number;
}

const LightningBoltEffect = ({ bolt, currentTime }: Props) => {
  const elapsed = currentTime - bolt.startTime;
  const progress = elapsed / bolt.duration;
  if (progress >= 1) return null;

  // Non-uniform timing: charge-up gets 75% of duration, bolt+fade gets 25%
  let frameIndex: number;
  if (progress < LIGHTNING_CHARGE_FRACTION) {
    frameIndex = Math.min(Math.floor((progress / LIGHTNING_CHARGE_FRACTION) * CHARGE_FRAMES), CHARGE_FRAMES - 1);
  } else {
    const boltProgress = (progress - LIGHTNING_CHARGE_FRACTION) / (1 - LIGHTNING_CHARGE_FRACTION);
    frameIndex = CHARGE_FRAMES + Math.min(
      Math.floor(boltProgress * (BOLT_FRAMES + FADE_FRAMES)),
      BOLT_FRAMES + FADE_FRAMES - 1
    );
  }
  const frameOffsetX = frameIndex * FRAME_SIZE;

  const isChargePhase = frameIndex < CHARGE_FRAMES;
  const isFadePhase = frameIndex >= CHARGE_FRAMES + BOLT_FRAMES;

  const opacity = isFadePhase
    ? 1 - (frameIndex - CHARGE_FRAMES - BOLT_FRAMES + 1) / FADE_FRAMES
    : 1;

  // Bolt phase: compute stretch and rotation to reach target
  let transform: string | undefined;
  let transformOrigin: string | undefined;
  if (!isChargePhase) {
    const dx = bolt.targetX - bolt.sourceX;
    const dy = bolt.targetY - bolt.sourceY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    const angle = Math.atan2(dy, dx);
    const scaleX = distance / FRAME_SIZE;
    transform = `rotate(${angle}rad) scaleX(${scaleX})`;
    transformOrigin = "0 50%";
  }

  return (
    <div
      style={{
        position: "absolute",
        left: bolt.sourceX + SOURCE_OFFSET_X,
        top: bolt.sourceY - FRAME_SIZE / 2 + SOURCE_OFFSET_Y,
        width: FRAME_SIZE,
        height: FRAME_SIZE,
        transform,
        transformOrigin,
        backgroundImage: `url(${lightningSrc})`,
        backgroundPosition: `-${frameOffsetX}px 0`,
        backgroundSize: `${FRAME_SIZE * TOTAL_FRAMES}px ${FRAME_SIZE}px`,
        backgroundRepeat: "no-repeat",
        opacity,
        pointerEvents: "none",
        imageRendering: "pixelated",
        zIndex: 20,
      }}
    />
  );
};

export default LightningBoltEffect;
