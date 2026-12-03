import { useState, useRef } from "react";
import type { GameState } from "../types/GameStateSlices";
import { formatNumber } from "../utils/formatNumber";
import { WAVE_BASE_HP, WAVE_GROWTH_RATE, FINAL_LEVEL, GUARDIAN_MILESTONES } from "../utils/gameLogic/waveGenerator";
import "./GameHeader.css";
import { GAME_DIMENSIONS } from "../constants/gameDimensions";
import GoldIcon from "./GoldIcon";
import { displayedGold } from "../utils/castleRebuild";
import PixelIcon from "./PixelIcon";

const getWaveStats = (level: number) => {
  const hp = Math.floor(WAVE_BASE_HP * Math.pow(WAVE_GROWTH_RATE, level - 1));
  const gold = Math.ceil(hp / 2);
  return { hp, gold };
};

interface GameHeaderProps {
  stateRef: React.MutableRefObject<GameState>;
  onDifficultyChange: (delta: number) => void;
}

// The stats you watch, floating over the field beside the castle. Pause and
// stats live on the shop drawer's edge instead (HudControls).
const GameHeader: React.FC<GameHeaderProps> = ({ stateRef, onDifficultyChange }) => {
  const core = stateRef.current.core;
  const [tooltipInfo, setTooltipInfo] = useState<{ level: number; x: number; y: number } | null>(null);
  const btnRef = useRef<{ minus: HTMLButtonElement | null; plus: HTMLButtonElement | null }>({ minus: null, plus: null });

  const currentStats = getWaveStats(core.difficultyLevel);
  const atFinal = !core.finalWon && core.difficultyLevel >= FINAL_LEVEL;
  // Whether going up to this level brings a guardian (one not yet beaten, or level 100's set).
  const guardianAt = (level: number) =>
    (GUARDIAN_MILESTONES.includes(level) && !core.guardianMilestonesDefeated.includes(level)) ||
    (level === FINAL_LEVEL && !core.finalWon);
  const guardianNext = !atFinal && guardianAt(core.difficultyLevel + 1);

  const handleMouseEnter = (delta: number, btn: HTMLButtonElement) => {
    const level = Math.max(1, Math.min(10000, core.difficultyLevel + delta));
    const rect = btn.getBoundingClientRect();
    setTooltipInfo({ level, x: rect.left + rect.width / 2, y: rect.bottom + 8 });
  };

  return (
    <header className="game-header" style={{ left: GAME_DIMENSIONS.CASTLE_WIDTH + 12 }}>
      <div className="header-stat">
        <span className="stat-icon"><GoldIcon /></span>
        <span className="stat-value gold-value">{formatNumber(displayedGold(stateRef.current.entities.castleRebuild, core.gold, Date.now()))}</span>
      </div>

      <div className="header-stat">
        <span className="stat-icon"><PixelIcon name="castle" size={22} /></span>
        <span className="stat-value">{formatNumber(core.castleHealth)}/{formatNumber(core.maxCastleHealth)}</span>
      </div>

      <div className="header-stat level-stat">
        <span className="stat-icon"><PixelIcon name="sword" size={22} /></span>
        <button
          className="level-btn"
          ref={(el) => { btnRef.current.minus = el; }}
          onClick={(e) => { onDifficultyChange(-1); handleMouseEnter(-1, e.currentTarget); }}
          onMouseEnter={(e) => handleMouseEnter(-1, e.currentTarget)}
          onMouseLeave={() => setTooltipInfo(null)}
        >
          -
        </button>
        <span className="stat-value">{core.difficultyLevel}</span>
        <button
          className="level-btn"
          ref={(el) => { btnRef.current.plus = el; }}
          disabled={atFinal}
          title={atFinal ? "Beat level 100's guardians to go higher" : undefined}
          onClick={(e) => { onDifficultyChange(1); handleMouseEnter(1, e.currentTarget); }}
          onMouseEnter={(e) => !atFinal && handleMouseEnter(1, e.currentTarget)}
          onMouseLeave={() => setTooltipInfo(null)}
        >
          +
        </button>
        {guardianNext && (
          <span className="guardian-warning" title={`A guardian arrives at level ${core.difficultyLevel + 1}`}>
            <PixelIcon name="skull_crossbones" size={22} />
          </span>
        )}
        <span className="wave-info">
          <GoldIcon /> {formatNumber(currentStats.gold)} / <PixelIcon name="heart" size={22} inline /> {formatNumber(currentStats.hp)}
        </span>
        {tooltipInfo && (
          <div
            className="level-tooltip"
            style={{ left: tooltipInfo.x, top: tooltipInfo.y }}
          >
            <div className="level-tooltip-title">Level {tooltipInfo.level}</div>
            {tooltipInfo.level > core.difficultyLevel && guardianAt(tooltipInfo.level) && (
              <div className="level-tooltip-stat guardian-line">
                <PixelIcon name="skull_crossbones" size={22} inline /> {tooltipInfo.level === FINAL_LEVEL ? "Every guardian at once!" : "Guardian!"}
              </div>
            )}
            <div className="level-tooltip-stat"><GoldIcon /> {formatNumber(getWaveStats(tooltipInfo.level).gold)}</div>
            <div className="level-tooltip-stat"><PixelIcon name="heart" size={22} inline /> {formatNumber(getWaveStats(tooltipInfo.level).hp)}</div>
          </div>
        )}
      </div>

    </header>
  );
};

export default GameHeader;
