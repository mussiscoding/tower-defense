import React from "react";
import type { SkillVisualRendererProps } from "./types";
import "../SkillVisual.css";

const Earthquake: React.FC<SkillVisualRendererProps> = ({ progress }) => (
  <div
    className="splash-earthquake-overlay"
    style={{ opacity: (1 - progress) * 0.4 }}
  />
);

export default Earthquake;
