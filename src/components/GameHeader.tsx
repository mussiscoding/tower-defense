import { useState, useRef } from "react";
import type { GameState } from "../types/GameStateSlices";
import { formatNumber } from "../utils/formatNumber";
import { WAVE_BASE_HP, WAVE_GROWTH_RATE } from "../utils/gameLogic/waveGenerator";
import "./GameHeader.css";
import GoldIcon from "./GoldIcon";

const getWaveStats = (level: number) => {
  const hp = Math.floor(WAVE_BASE_HP * Math.pow(WAVE_GROWTH_RATE, level - 1));
  const gold = Math.ceil(hp / 2);
  return { hp, gold };
};

interface GameHeaderProps {
  stateRef: React.MutableRefObject<GameState>;
  onPauseToggle: () => void;
  onReset: () => void;
  onDevBoost?: () => void;
  onDifficultyChange: (delta: number) => void;
}

const GameHeader: React.FC<GameHeaderProps> = ({
  stateRef,
  onPauseToggle,
  onReset,
  onDevBoost,
  onDifficultyChange,
}) => {
  const core = stateRef.current.core;
  const [tooltipInfo, setTooltipInfo] = useState<{ level: number; x: number; y: number } | null>(null);
  const btnRef = useRef<{ minus: HTMLButtonElement | null; plus: HTMLButtonElement | null }>({ minus: null, plus: null });

  const currentStats = getWaveStats(core.difficultyLevel);

  const handleMouseEnter = (delta: number, btn: HTMLButtonElement) => {
    const level = Math.max(1, Math.min(10000, core.difficultyLevel + delta));
    const rect = btn.getBoundingClientRect();
    setTooltipInfo({ level, x: rect.left + rect.width / 2, y: rect.bottom + 8 });
  };

  return (
    <header className="game-header">
      <div className="header-stat">
        <span className="stat-icon"><GoldIcon /></span>
        <span className="stat-label">Gold:</span>
        <span className="stat-value gold-value">{formatNumber(core.gold)}</span>
      </div>

      <div className="header-stat">
        <span className="stat-icon">🏰</span>
        <span className="stat-label">Castle:</span>
        <span className="stat-value">{formatNumber(core.castleHealth)}/{formatNumber(core.maxCastleHealth)}</span>
      </div>

      <div className="header-stat level-stat">
        <span className="stat-icon">⚔️</span>
        <span className="stat-label">Level:</span>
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
          onClick={(e) => { onDifficultyChange(1); handleMouseEnter(1, e.currentTarget); }}
          onMouseEnter={(e) => handleMouseEnter(1, e.currentTarget)}
          onMouseLeave={() => setTooltipInfo(null)}
        >
          +
        </button>
        <span className="wave-info">
          <GoldIcon /> {formatNumber(currentStats.gold)} / ❤️ {formatNumber(currentStats.hp)}
        </span>
        {tooltipInfo && (
          <div
            className="level-tooltip"
            style={{ left: tooltipInfo.x, top: tooltipInfo.y }}
          >
            <div className="level-tooltip-title">Level {tooltipInfo.level}</div>
            <div className="level-tooltip-stat"><GoldIcon /> {formatNumber(getWaveStats(tooltipInfo.level).gold)}</div>
            <div className="level-tooltip-stat">❤️ {formatNumber(getWaveStats(tooltipInfo.level).hp)}</div>
          </div>
        )}
      </div>

      <button className="pause-button" onClick={onPauseToggle}>
        {core.isPaused ? "▶️" : "⏸️"}
      </button>

      <button className="reset-button" onClick={onReset}>
        🔄
      </button>

      {onDevBoost && (
        <button className="dev-boost-button" onClick={onDevBoost}>
          💰+1T ⚡L99
        </button>
      )}
    </header>
  );
};

export default GameHeader;
