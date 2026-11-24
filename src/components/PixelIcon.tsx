// Pixel-art icons from src/assets/ui-icons/<name>.svg (made by td-sprite/scripts/skill_icons.py).
const ICON_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<{ default: string }>("../assets/ui-icons/*.svg", { eager: true }),
  ).map(([path, mod]) => [path.split("/").pop()!.replace(".svg", ""), mod.default]),
);

interface PixelIconProps {
  name: string;
  size: number; // keep to whole screen px per art pixel: 22 or 33 for 11x11 icons
  className?: string;
  inline?: boolean; // sit in a line of text instead of as a block
}

const PixelIcon: React.FC<PixelIconProps> = ({ name, size, className, inline }) => (
  <img
    className={className}
    src={ICON_URLS[name]}
    alt=""
    width={size}
    height={size}
    style={{
      imageRendering: "pixelated",
      display: inline ? "inline-block" : "block",
      verticalAlign: inline ? "middle" : undefined,
    }}
    draggable={false}
  />
);

export default PixelIcon;
