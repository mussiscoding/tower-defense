import React from "react";
import type { SkillVisual } from "../types/GameState";
import type { SkillVisualRendererProps } from "./skillVisuals/types";
import EarthRocks from "./skillVisuals/EarthRocks";
import IceShatter from "./skillVisuals/IceShatter";
import Fissure from "./skillVisuals/Fissure";
import Earthquake from "./skillVisuals/Earthquake";
import Mortar from "./skillVisuals/Mortar";
import FlameColumn from "./skillVisuals/FlameColumn";
import Blizzard from "./skillVisuals/Blizzard";
import Firestorm from "./skillVisuals/Firestorm";
import RingOfFire from "./skillVisuals/RingOfFire";

const DEFAULT_STYLE: NonNullable<SkillVisual["style"]> = "earth";

const RENDERERS: Record<NonNullable<SkillVisual["style"]>, React.FC<SkillVisualRendererProps>> = {
  earth: EarthRocks,
  ice: IceShatter,
  fissure: Fissure,
  earthquake: Earthquake,
  mortar: Mortar,
  flame_column: FlameColumn,
  blizzard: Blizzard,
  firestorm: Firestorm,
  ring_of_fire: RingOfFire,
};

interface Props {
  visual: SkillVisual;
  currentTime: number;
}

const SkillVisualComponent: React.FC<Props> = ({ visual, currentTime }) => {
  const elapsed = currentTime - visual.startTime;
  if (elapsed < 0) return null; // Not started yet (staggered visuals)
  const progress = Math.min(elapsed / visual.duration, 1);

  const Renderer = RENDERERS[visual.style ?? DEFAULT_STYLE];
  return <Renderer visual={visual} elapsed={elapsed} progress={progress} />;
};

export default SkillVisualComponent;
