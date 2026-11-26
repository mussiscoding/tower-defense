import { createRoot } from "react-dom/client";
import Defender from "../src/components/Defender";

const base = { damage: 1, attackSpeed: 1, range: 1, lastAttack: 0, level: 1, mageProgress: { stars: 3, tier: "initiate" as const } };

createRoot(document.getElementById("root")!).render(
  <div className="field">
    {[3, 6, 10].map((n, i) => (
      <Defender key={`e${n}`} id={`e${n}`} type="earth" x={50 + i * 60} y={20} {...base} fissureProgress={{ current: n, max: 10 }} />
    ))}
    {[4, 9, 16].map((n, i) => (
      <Defender key={`a${n}`} id={`a${n}`} type="air" x={50 + i * 60} y={90} {...base} madnessProgress={{ current: n, max: 16 }} />
    ))}
  </div>,
);
