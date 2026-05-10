import type { LightningBoltData } from "../types/GameState";
import thunder1 from "../assets/effects/thunder1.png";
import thunder2 from "../assets/effects/thunder2.png";
import thunder3 from "../assets/effects/thunder3.png";

// Each sprite sheet: 2 frames side-by-side (bolt | fade)
// Bolt goes from top-left to bottom-right in each frame
const VARIANTS = [
  { src: thunder1, sheetW: 132, sheetH: 124 }, // frame: 66×124
  { src: thunder2, sheetW: 160, sheetH: 133 }, // frame: 80×133
  { src: thunder3, sheetW: 106, sheetH: 144 }, // frame: 53×144
];

// Timing: bolt frame shows for first portion, fade frame for the rest
const BOLT_FRACTION = 0.55;

interface Props {
  bolt: LightningBoltData;
  currentTime: number;
}

const LightningBoltEffect = ({ bolt, currentTime }: Props) => {
  const elapsed = currentTime - bolt.startTime;
  const progress = elapsed / bolt.duration;
  if (progress >= 1) return null;

  const variant = VARIANTS[bolt.variant] || VARIANTS[0];
  const frameW = variant.sheetW / 2;
  const frameH = variant.sheetH;

  // Which frame: bolt (0) or fade (1)
  const isFadeFrame = progress > BOLT_FRACTION;
  const frameOffsetX = isFadeFrame ? frameW : 0;

  // Calculate geometry: stretch bolt from source to target
  const dx = bolt.targetX - bolt.sourceX;
  const dy = bolt.targetY - bolt.sourceY;
  const distance = Math.sqrt(dx * dx + dy * dy);
  const angle = Math.atan2(dy, dx); // angle from source to target

  // The sprite's bolt goes from top-left (0,0) to bottom-right (frameW, frameH).
  // Its natural angle from horizontal: atan2(frameH, frameW)
  const naturalAngle = Math.atan2(frameH, frameW);
  const naturalDiagonal = Math.sqrt(frameW * frameW + frameH * frameH);
  const scale = distance / naturalDiagonal;

  // Transform chain (CSS applies right-to-left):
  // 1. rotate(-naturalAngle): align bolt diagonal with local X axis
  // 2. scaleX(scale): stretch along the diagonal direction only
  // 3. rotate(angle): point toward the target
  const transform = `rotate(${angle}rad) scaleX(${scale}) rotate(${-naturalAngle}rad)`;

  // Fade out during the fade frame
  const opacity = isFadeFrame
    ? 1 - (progress - BOLT_FRACTION) / (1 - BOLT_FRACTION)
    : 1;

  return (
    <div
      style={{
        position: "absolute",
        left: bolt.sourceX,
        top: bolt.sourceY,
        width: frameW,
        height: frameH,
        transformOrigin: "0 0",
        transform,
        backgroundImage: `url(${variant.src})`,
        backgroundPosition: `-${frameOffsetX}px 0`,
        backgroundSize: `${variant.sheetW}px ${frameH}px`,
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
