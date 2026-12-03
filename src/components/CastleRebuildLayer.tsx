import React, { useEffect, useRef } from "react";
import type { CastleRebuild } from "../types/GameState";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { drawCastleWall, drawRebuildCoins, REBUILD_H, REBUILD_W } from "./castleRebuildRenderer";

// The castle crumbling and being rebuilt with gold: the wall under the mages,
// the coins over everything. Redrawn each frame.
const CastleRebuildLayer: React.FC<{ rebuild: CastleRebuild }> = ({ rebuild }) => {
  const wallRef = useRef<HTMLCanvasElement>(null);
  const coinRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wall = wallRef.current?.getContext("2d");
    const coin = coinRef.current?.getContext("2d");
    if (!wall || !coin) return;
    let raf = 0;
    const tick = () => {
      const now = Date.now();
      drawCastleWall(wall, rebuild, now);
      drawRebuildCoins(coin, rebuild, now);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [rebuild]);

  const style = (zIndex: number): React.CSSProperties => ({
    position: "absolute",
    left: 0,
    top: 0,
    width: GAME_DIMENSIONS.WIDTH,
    height: GAME_DIMENSIONS.HEIGHT,
    imageRendering: "pixelated",
    pointerEvents: "none",
    zIndex,
  });
  return (
    <>
      <canvas ref={wallRef} width={REBUILD_W} height={REBUILD_H} style={style(1)} />
      <canvas ref={coinRef} width={REBUILD_W} height={REBUILD_H} style={style(95)} />
    </>
  );
};

export default CastleRebuildLayer;
