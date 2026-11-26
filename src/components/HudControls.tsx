import PixelIcon from "./PixelIcon";
import "./GameHeader.css";

interface HudControlsProps {
  isPaused: boolean;
  onPauseToggle: () => void;
  onStats: () => void;
  onReset?: () => void;
  onDevBoost?: () => void;
}

// Less-used controls, riding on the shop drawer's left edge so they slide with it.
const HudControls: React.FC<HudControlsProps> = ({ isPaused, onPauseToggle, onStats, onReset, onDevBoost }) => (
  <div className="hud-controls">
    <button className="hud-button" onClick={onPauseToggle} aria-label={isPaused ? "Resume" : "Pause"}>
      <PixelIcon name={isPaused ? "play" : "pause"} size={22} />
    </button>
    <button className="hud-button" onClick={onStats} aria-label="Stats">
      <PixelIcon name="chart" size={22} />
    </button>
    {onReset && (
      <button className="hud-button dev" onClick={onReset} aria-label="Reset save">
        🔄
      </button>
    )}
    {onDevBoost && (
      <button className="hud-button dev" onClick={onDevBoost}>
        💰+100T ⚡L99
      </button>
    )}
  </div>
);

export default HudControls;
