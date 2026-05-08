import { useEffect } from "react";
import "./App.css";
import GameHeader from "./components/GameHeader";
import GameArea from "./components/GameArea";
import GameSidebar from "./components/GameSidebar";
import { useGameStateRef } from "./hooks/useGameStateRef";
import { createInitialGameState } from "./utils/initialState";
import { loadGame, clearSave } from "./utils/saveSystem";
import { createEnemy } from "./utils/gameLogic/enemy";
import { WAVE_BASE_HP, WAVE_GROWTH_RATE } from "./utils/gameLogic/waveGenerator";
import { GAME_DIMENSIONS } from "./constants/gameDimensions";
import { tryUnlockAchievement } from "./utils/achievementUtils";
import type { GameState } from "./types/GameStateSlices";

function App() {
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
      const guardian = createEnemy(GAME_DIMENSIONS.WIDTH, spawnY, hp, 0, {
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
          <GameSidebar stateRef={stateRef} triggerRender={triggerRender} />
        </div>
      </div>
    </div>
  );
}

export default App;
