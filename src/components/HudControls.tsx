import type { ActivePowerUp } from "../types/GameStateSlices";
import PixelIcon from "./PixelIcon";
import ActiveBuffsHUD from "./ActiveBuffsHUD";
import "./GameHeader.css";

interface HudControlsProps {
  isPaused: boolean;
  onPauseToggle: () => void;
  onStats: () => void;
  onReset?: () => void;
  onDevBoost?: () => void;
  activePowerUps: ActivePowerUp[];
}

// Less-used controls, riding on the shop drawer's left edge so they slide with it.
// Active power-ups sit at the front of the row, so they're never under the buttons.
const HudControls: React.FC<HudControlsProps> = ({ isPaused, onPauseToggle, onStats, onReset, onDevBoost, activePowerUps }) => (
  <div className="hud-controls">
    <ActiveBuffsHUD activePowerUps={activePowerUps} />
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
