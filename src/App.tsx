import { useEffect, useState } from "react";
import "./App.css";
import GameHeader from "./components/GameHeader";
import GameArea from "./components/GameArea";
import GameSidebar from "./components/GameSidebar";
import IntroTooltip from "./components/IntroTooltip";
import TinyRpgSpriteDemo from "./components/TinyRpgSpriteDemo";
import { useGameStateRef } from "./hooks/useGameStateRef";
import { createInitialGameState } from "./utils/initialState";
import { loadGame, clearSave } from "./utils/saveSystem";
import { createEnemy } from "./utils/gameLogic/enemy";
import { WAVE_BASE_HP, WAVE_GROWTH_RATE } from "./utils/gameLogic/waveGenerator";
import { GAME_DIMENSIONS } from "./constants/gameDimensions";
import { tryUnlockAchievement } from "./utils/achievementUtils";
import { getNextTooltip, getElementReadyForFirstUpgrade } from "./data/tooltips";
import type { GameState } from "./types/GameStateSlices";
import type { ElementType } from "./data/elements";

function App() {
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const onHash = () => setHash(window.location.hash);
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const { stateRef, triggerRender } = useGameStateRef<GameState>(
    createInitialGameState()
  );

  // Load save on mount
  useEffect(() => {
    const savedGameState = loadGame();
    if (savedGameState) {
      console.log(
        "Loading saved game state, difficulty level:",
        savedGameState.core.difficultyLevel
      );
      stateRef.current = savedGameState;
      triggerRender();
    } else {
      console.log("No saved game found, using default difficulty level: 1");
    }
  }, [stateRef, triggerRender]);

  const togglePause = () => {
    stateRef.current.core.isPaused = !stateRef.current.core.isPaused;
    triggerRender();
  };

  const resetGame = () => {
    clearSave();
    stateRef.current = createInitialGameState();
    triggerRender();
  };

  const addDevGold = () => {
    stateRef.current.core.gold += 1000000;
    triggerRender();
  };

  const handleDifficultyChange = (delta: number) => {
    const state = stateRef.current;
    const oldDifficulty = state.core.difficultyLevel;
    const newDifficulty = Math.max(1, Math.min(10000, oldDifficulty + delta));
    state.core.difficultyLevel = newDifficulty;
    if (newDifficulty !== oldDifficulty) {
      state.core.sameLevelSince = state.core.timeSurvived;
    }

    // Spawn guardians for any new multiples of 5 crossed
    const low = Math.min(oldDifficulty, newDifficulty);
    const high = Math.max(oldDifficulty, newDifficulty);
    const firstMilestone = Math.ceil(low / 5) * 5;
    for (let milestone = firstMilestone; milestone <= high; milestone += 5) {
      if (milestone <= low) continue; // don't re-trigger the old difficulty
      if (state.core.guardianMilestonesDefeated.includes(milestone)) continue;
      // Check if a guardian for this milestone is already alive
      const alreadyExists = [...state.entities.enemies, ...state.entities.pendingEnemies]
        .some(e => e.guardianMilestone === milestone);
      if (alreadyExists) continue;

      const hp = 3 * Math.floor(WAVE_BASE_HP * Math.pow(WAVE_GROWTH_RATE, milestone - 1));
      const spawnY = Math.random() * (GAME_DIMENSIONS.HEIGHT - 200) + 100;
      const guardian = createEnemy(GAME_DIMENSIONS.WIDTH, spawnY, hp, {
        enemyType: "guardian",
        speed: 0.8,
      });
      guardian.guardianMilestone = milestone;
      guardian.spawnTime = Date.now();
      state.entities.pendingEnemies.push(guardian);
      tryUnlockAchievement("guardian_spawned", state);
    }

    triggerRender();
  };

  const activeTooltip = getNextTooltip(stateRef.current);
  let forceElement: ElementType | "general" | null = null;
  if (activeTooltip?.id === "buy_first_mage") {
    forceElement = "fire";
  } else if (activeTooltip?.id === "buy_first_upgrade") {
    forceElement = getElementReadyForFirstUpgrade(stateRef.current);
  }

  const dismissTooltip = (
    id: string,
    reward: number,
    anchorSelector: string | null,
    repeatable: boolean,
  ) => {
    const state = stateRef.current;

    if (repeatable) {
      if (id === "keep_pushing_levels") {
        state.core.sameLevelSince = state.core.timeSurvived;
      }
    } else {
      if (state.core.shownTooltips.includes(id)) return;
      state.core.shownTooltips = [...state.core.shownTooltips, id];
    }

    if (reward > 0) {
      state.core.gold += reward;
      state.core.totalGoldEarned += reward;

      const gameArea = document.querySelector(".game-area") as HTMLElement | null;
      if (gameArea) {
        const gaRect = gameArea.getBoundingClientRect();
        let x = gaRect.width / 2;
        let y = gaRect.height / 2;
        const anchor = anchorSelector
          ? (document.querySelector(anchorSelector) as HTMLElement | null)
          : null;
        if (anchor) {
          const aRect = anchor.getBoundingClientRect();
          const localX = aRect.left + aRect.width / 2 - gaRect.left;
          const localY = aRect.top + aRect.height / 2 - gaRect.top;
          x = Math.max(20, Math.min(gaRect.width - 20, localX));
          y = Math.max(20, Math.min(gaRect.height - 20, localY));
        }
        state.visuals.goldPopups.push({
          id: `tooltip_reward_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          x,
          y,
          amount: reward,
          startTime: Date.now(),
        });
      }
    }

    triggerRender();
  };

  if (hash === "#tiny-rpg-demo") {
    return <TinyRpgSpriteDemo />;
  }

  return (
    <div className="App">
      <div className="game-wrapper">
        <GameHeader
          stateRef={stateRef}
          onPauseToggle={togglePause}
          onReset={resetGame}
          onDevGold={addDevGold}
          onDifficultyChange={handleDifficultyChange}
        />
        <div className="game-container">
          <GameArea stateRef={stateRef} triggerRender={triggerRender} />
          <GameSidebar
            stateRef={stateRef}
            triggerRender={triggerRender}
            forceElement={forceElement}
          />
        </div>
      </div>
      {activeTooltip && (
        <IntroTooltip
          key={activeTooltip.id}
          def={activeTooltip}
          onDismiss={() =>
            dismissTooltip(
              activeTooltip.id,
              activeTooltip.reward,
              activeTooltip.anchorSelector,
              activeTooltip.repeatable ?? false,
            )
          }
        />
      )}
    </div>
  );
}

export default App;
