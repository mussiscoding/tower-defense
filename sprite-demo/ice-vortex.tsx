import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import Enemy from "../src/components/Enemy";
import VortexEffect from "../src/components/VortexEffect";
import { createEnemy } from "../src/utils/gameLogic/enemy";

const enemies = (["skeleton", "orc", "knight"] as const).map((type, i) =>
  Object.assign(createEnemy(40 + i * 45, 70, 100, { enemyType: type }), { id: `e${i}` }),
);
// A giant guardian (drawn at 4× scale) and a mounted orc, to check the block on big enemies.
const bigOnes = [
  Object.assign(createEnemy(150, 300, 100, { enemyType: "guardian" }), { id: "g", guardianMilestone: 7 }),
  Object.assign(createEnemy(330, 330, 100, { enemyType: "mounted_orc" }), { id: "m" }),
];

function Demo() {
  const [now, setNow] = useState(Date.now());
  const [vortexStart, setVortexStart] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(id);
  }, []);
  [...enemies, ...bigOnes].forEach((e, i) => {
    const cycle = Math.floor((now + i * 400) / 3000);
    const freezeAt = cycle * 3000 - i * 400;
    e.freezeUntil = freezeAt + 2000;
  });
  if (now > vortexStart + 4500) setVortexStart(now);
  const vortex = { id: `v${vortexStart}`, centerX: 360, centerY: 140, radius: 80, pullStrength: 1, startTime: vortexStart, duration: 4000, affectedEnemyIds: new Set<string>() };

  return (
    <>
      <VortexEffect key={vortex.id} vortex={vortex} />
      {enemies.map((e) => (
        <Enemy key={e.id} enemy={{ ...e }} onClick={() => {}} isPaused={false} />
      ))}
      {bigOnes.map((e) => (
        <Enemy key={e.id} enemy={{ ...e }} onClick={() => {}} isPaused={false} />
      ))}

    </>
  );
}

createRoot(document.getElementById("root")!).render(<Demo />);
