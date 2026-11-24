import { useEffect, useRef } from "react";
import type { ElementType } from "../data/elements";
import { MAGE_FRAMES, ParticleSystem } from "./mageParticleEmitters";

// The mage frame and its particles are drawn into one canvas so they share
// coordinates: the 80px sprite plus an 8px margin for particles, in sprite pixels.
const PAD = 8;
const SIZE = 80 + PAD * 2;
// The game shrinks the 80px sprite to 30px, so 3 sprite px ≈ 1 screen px.
const PARTICLE_SCALE = 3;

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
}

const MageSprite: React.FC<MageSpriteProps> = ({ type, src, animationFrame }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const latest = useRef({ src, animationFrame });

  useEffect(() => {
    latest.current = { src, animationFrame };
  }, [src, animationFrame]);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const system = new ParticleSystem(type);
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const { src, animationFrame } = latest.current;
      system.step(dt, MAGE_FRAMES[animationFrame] ?? "Idle");
      ctx.clearRect(0, 0, SIZE, SIZE);
      const img = loadImage(src);
      // Frames vary from 80 to 82px; anchoring the bottom keeps the feet on the same row.
      if (img.complete) ctx.drawImage(img, PAD, PAD + 80 - img.height);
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
      aria-label={`${type} mage`}
    />
  );
};

export default MageSprite;
