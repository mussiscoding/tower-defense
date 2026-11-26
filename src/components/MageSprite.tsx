import { useEffect, useRef } from "react";
import type { ElementType } from "../data/elements";
import { MAGE_FRAMES, ParticleSystem } from "./mageParticleEmitters";
import { MAGE_FRAME_LEFT, MAGE_FRAME_TOP, MAGE_SCALE } from "../constants/mageLayout";

// The mage frame and its particles are drawn into one canvas so they share
// coordinates: the 80px sprite plus an 8px margin for particles, in sprite pixels.
const PAD = 8;
const SIZE = 80 + PAD * 2;
// Particle and wind pixels are 2 sprite px: about one screen px at the mage's scale.
const PARTICLE_SCALE = 2;

const images = new Map<string, HTMLImageElement>();
const loadImage = (src: string) => {
  let img = images.get(src);
  if (!img) {
    img = new Image();
    img.src = src;
    images.set(src, img);
  }
  return img;
};

interface MageSpriteProps {
  type: ElementType;
  src: string;
  animationFrame: number;
  windBuff?: boolean; // Attack Speed Buff: wind whipping round the mage
}

// Attack Speed Buff wind: ribbons circling the mage's body in sprite pixels.
// The back of each ring is drawn behind the mage and the front over it.
const BODY_X = PAD + 28;
const RIBBONS = [
  { y: PAD + 32, rx: 30, speed: 9, phase: 0 },
  { y: PAD + 50, rx: 34, speed: 7.5, phase: 2.1 },
  { y: PAD + 68, rx: 28, speed: 10, phase: 4.2 },
];
const ARC = 2.2; // radians of ribbon behind each head
function drawWind(ctx: CanvasRenderingContext2D, t: number, front: boolean) {
  for (const r of RIBBONS) {
    const head = r.phase + t * r.speed;
    for (let s = 0; s < ARC; s += 0.07) {
      const a = head - s;
      const depth = Math.sin(a);
      if (front !== depth > 0) continue;
      const x = Math.round((BODY_X + Math.cos(a) * r.rx) / 2) * 2;
      const y = Math.round((r.y + depth * 7) / 2) * 2;
      // Thick at the head of the ribbon, thinning towards the tail.
      const thick = s < 0.8 ? 4 : 2;
      ctx.globalAlpha = (1 - s / ARC) * (front ? 1 : 0.65);
      ctx.fillStyle = s < 0.4 ? "#ffffff" : s < 1.2 ? "#f4f4f8" : "#bfe0ff";
      ctx.fillRect(x, y, 6, thick);
    }
  }
  ctx.globalAlpha = 1;
}

const MageSprite: React.FC<MageSpriteProps> = ({ type, src, animationFrame, windBuff = false }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ src, animationFrame, windBuff });

  useEffect(() => {
    latest.current = { src, animationFrame, windBuff };
  }, [src, animationFrame, windBuff]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const system = new ParticleSystem(type);
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { src, animationFrame, windBuff } = latest.current;
      system.step(dt, MAGE_FRAMES[animationFrame] ?? "Idle");
      ctx.clearRect(0, 0, SIZE, SIZE);
      if (windBuff) drawWind(ctx, now / 1000, false);
      const img = loadImage(src);
      // Frames vary from 80 to 82px; anchoring the bottom keeps the feet on the same row.
      if (img.complete) ctx.drawImage(img, PAD, PAD + 80 - img.height);
      if (windBuff) drawWind(ctx, now / 1000, true);
      ctx.save();
      ctx.translate(PAD, PAD);
      system.draw(ctx, PARTICLE_SCALE);
      ctx.restore();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [type]);

  return (
    <canvas
      ref={canvasRef}
      className="mage-sprite"
      width={SIZE}
      height={SIZE}
      style={{
        left: MAGE_FRAME_LEFT - PAD * MAGE_SCALE,
        top: MAGE_FRAME_TOP - PAD * MAGE_SCALE,
        width: SIZE * MAGE_SCALE,
        height: SIZE * MAGE_SCALE,
      }}
      aria-label={`${type} mage`}
    />
  );
};

export default MageSprite;
