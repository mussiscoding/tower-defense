import { useEffect, useState } from "react";
import type { IntroTooltip as TooltipDef } from "../data/tooltips";
import "./IntroTooltip.css";

interface Props {
  def: TooltipDef;
  onDismiss: () => void;
}

interface Position {
  left: number;
  top: number;
}

const OFFSET = 16;

const computePosition = (def: TooltipDef): Position | null => {
  if (def.placement === "center" || !def.anchorSelector) {
    return {
      left: window.innerWidth / 2,
      top: window.innerHeight / 2,
    };
  }
  const el = document.querySelector(def.anchorSelector) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  switch (def.placement) {
    case "top":
      return { left: r.left + r.width / 2, top: r.top - OFFSET };
    case "bottom":
      return { left: r.left + r.width / 2, top: r.bottom + OFFSET };
    case "left":
      return { left: r.left - OFFSET, top: r.top + r.height / 2 };
    case "right":
      return { left: r.right + OFFSET, top: r.top + r.height / 2 };
  }
};

const IntroTooltip: React.FC<Props> = ({ def, onDismiss }) => {
  const [pos, setPos] = useState<Position | null>(() => computePosition(def));

  useEffect(() => {
    // Anchor may not be in DOM at first mount, or may move (enemies).
    // Poll cheaply.
    const id = window.setInterval(() => {
      setPos(computePosition(def));
    }, 200);
    return () => window.clearInterval(id);
  }, [def]);

  if (!pos) return null;

  return (
    <div
      className={`intro-tooltip intro-tooltip--${def.placement}`}
      style={{ left: pos.left, top: pos.top }}
    >
      <div className="intro-tooltip-text">{def.text}</div>
      <button className="intro-tooltip-dismiss" onClick={onDismiss}>
        {def.reward > 0 ? `Got it (+${def.reward}g)` : "Got it"}
      </button>
    </div>
  );
};

export default IntroTooltip;
