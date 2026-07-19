import type { SkillVisual } from "../../types/GameState";

export interface SkillVisualRendererProps {
  visual: SkillVisual;
  elapsed: number;
  progress: number;
}
