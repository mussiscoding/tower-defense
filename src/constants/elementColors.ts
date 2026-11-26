import type { ElementType } from "../data/elements";

export const ELEMENT_COLORS: Record<ElementType, string> = {
  fire: "#ff4444", // Red
  ice: "#4444ff", // Blue
  earth: "#8b4513", // Brown
  air: "#cccccc", // Gray
};

// Bright enough to read as text on the grass behind a dark outline.
export const ELEMENT_BRIGHT_COLORS: Record<ElementType, string> = {
  fire: "#ff8a1a",
  ice: "#bfe0ff",
  earth: "#b8d878",
  air: "#f4f4f8",
};

export const getElementColor = (elementType: ElementType): string => {
  return ELEMENT_COLORS[elementType] || "#ffd700"; // Default gold
};
