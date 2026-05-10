import React, { useState, useEffect, useRef } from "react";
import iceBlock1 from "../assets/effects/iceBlock1.svg";
import iceBlock2 from "../assets/effects/iceBlock2.svg";
import "./IceBlockEffect.css";

interface IceBlockEffectProps {
  isFrozen: boolean;
}

// Animation: frame1 (300ms) → frame2 (600ms) → repeat
const SEQUENCE = [
  { frame: 1 as const, duration: 300 },
  { frame: 2 as const, duration: 800 },
];

const IceBlockEffect: React.FC<IceBlockEffectProps> = ({ isFrozen }) => {
  const [iceBlockType, setIceBlockType] = useState<1 | 2>(1);
  const stepRef = useRef(0);

  useEffect(() => {
    if (!isFrozen) {
      setIceBlockType(1);
      stepRef.current = 0;
      return;
    }

    let timeout: ReturnType<typeof setTimeout>;
    const tick = () => {
      const step = SEQUENCE[stepRef.current];
      setIceBlockType(step.frame);
      stepRef.current = (stepRef.current + 1) % SEQUENCE.length;
      timeout = setTimeout(tick, step.duration);
    };
    tick();

    return () => clearTimeout(timeout);
  }, [isFrozen]);

  if (!isFrozen) return null;

  return (
    <div className="ice-block-effect">
      <img
        src={iceBlockType === 1 ? iceBlock1 : iceBlock2}
        alt={`Ice Block ${iceBlockType}`}
        className="ice-block-image"
      />
    </div>
  );
};

export default IceBlockEffect;
