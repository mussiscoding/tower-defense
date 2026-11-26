import { useEffect, useRef } from "react";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import type { GameState } from "../types/GameStateSlices";
import { enemySpriteSize } from "../utils/enemySpriteKey";
import { FIELD_H, FIELD_PX, paintTreeline } from "./fieldRenderer";
import { createTreelineLife } from "./treelineLife";

export const TREELINE_WIDTH = 360;
// How far the trees reach back over the field's edge, hiding where it clips enemies.
const OVERLAP = 40;
const CANVAS_W = TREELINE_WIDTH + OVERLAP;
const LEFT = GAME_DIMENSIONS.WIDTH - OVERLAP;

const canvasStyle: React.CSSProperties = {
  position: "absolute",
  left: LEFT,
  top: 0,
  width: CANVAS_W,
  height: GAME_DIMENSIONS.HEIGHT,
  imageRendering: "pixelated",
  zIndex: 1,
  pointerEvents: "none",
};

// Scenery beyond the field's right edge: the wood the enemies come out of.
// Not part of the play area; the shop drawer slides over it. A second canvas
// on top animates rustling trees and birds.
const Treeline: React.FC<{ stateRef: React.MutableRefObject<GameState> }> = ({ stateRef }) => {
  const woodRef = useRef<HTMLCanvasElement>(null);
  const lifeRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wood = woodRef.current?.getContext("2d");
    const ctx = lifeRef.current?.getContext("2d");
    if (!wood || !ctx) return;
    const life = createTreelineLife(paintTreeline(wood, CANVAS_W / FIELD_PX, OVERLAP / FIELD_PX));
    const seen = new Set<string>();
    let frame = 0;
    const loop = () => {
      const now = Date.now();
      // Each new enemy rustles the tree it pushes out of.
      const live = new Set<string>();
      for (const e of stateRef.current.entities.enemies) {
        live.add(e.id);
        if (seen.has(e.id)) continue;
        seen.add(e.id);
        if (e.x < LEFT) continue;
        const size = enemySpriteSize(e.enemyType, e.guardianMilestone);
        life.rustleAt((e.x + size.w / 2 - LEFT) / FIELD_PX, (e.y + size.h / 2) / FIELD_PX, now);
      }
      for (const id of seen) if (!live.has(id)) seen.delete(id);
      life.draw(ctx, now, CANVAS_W / FIELD_PX, FIELD_H);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stateRef]);

  return (
    <>
      <canvas ref={woodRef} width={CANVAS_W / FIELD_PX} height={FIELD_H} style={canvasStyle} />
      <canvas ref={lifeRef} width={CANVAS_W / FIELD_PX} height={FIELD_H} style={canvasStyle} />
    </>
  );
};

export default Treeline;
