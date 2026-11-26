import { useEffect, useRef } from "react";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import { FIELD_H, FIELD_W, paintField } from "./fieldRenderer";
import "./Castle.css";

// The battlefield backdrop: meadow and the ruined castle wall, painted once.
const Castle: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (ctx) paintField(ctx);
  }, []);
  return (
    <>
      <canvas
        ref={canvasRef}
        className="field-backdrop"
        width={FIELD_W}
        height={FIELD_H}
        style={{ width: GAME_DIMENSIONS.WIDTH, height: GAME_DIMENSIONS.HEIGHT }}
      />
      {/* Invisible castle bounds, for the intro tooltip that points at the castle. */}
      <div className="castle-container" style={{ width: GAME_DIMENSIONS.CASTLE_WIDTH }} />
    </>
  );
};

export default Castle;
