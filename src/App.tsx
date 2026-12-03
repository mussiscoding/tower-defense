import { useEffect, useRef, useState } from "react";
import "./App.css";
import GameHeader from "./components/GameHeader";
import GameArea from "./components/GameArea";
import GameSidebar, { type SidebarTab } from "./components/GameSidebar";
import HudControls from "./components/HudControls";
import Treeline from "./components/Treeline";
import IntroTooltip from "./components/IntroTooltip";
import TinyRpgSpriteDemo from "./components/TinyRpgSpriteDemo";
import { useGameStateRef } from "./hooks/useGameStateRef";
import { createInitialGameState } from "./utils/initialState";
import { loadGame, clearSave } from "./utils/saveSystem";
import { createEnemy } from "./utils/gameLogic/enemy";
import { WAVE_BASE_HP, WAVE_GROWTH_RATE, GUARDIAN_MILESTONES, FINAL_LEVEL } from "./utils/gameLogic/waveGenerator";
import VictoryScreen from "./components/VictoryScreen";
import { GAME_DIMENSIONS } from "./constants/gameDimensions";
import { tryUnlockAchievement } from "./utils/achievementUtils";
import { getNextTooltip, getElementReadyForFirstUpgrade, type IntroTooltip as TooltipDef } from "./data/tooltips";
import type { GameState } from "./types/GameStateSlices";
import type { ElementType } from "./data/elements";
import { elements as ELEMENT_DEFS, getXPForLevel, MAX_LEVEL } from "./data/elements";
import { recalculateElementDamage } from "./utils/gameLogic/mutations";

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

  const addDevBoost = () => {
    const state = stateRef.current;
    state.core.gold += 100_000_000_000_000;
    const l99Xp = getXPForLevel(MAX_LEVEL);
    for (const type of Object.keys(ELEMENT_DEFS) as ElementType[]) {
      const element = state.core.elements[type];
      if (element.level < MAX_LEVEL) {
        element.xp = Math.max(element.xp, l99Xp);
        element.level = MAX_LEVEL;
        recalculateElementDamage(state.core.elements, type, state.core.mageProgress[type]);
      }
    }
    triggerRender();
  };

  const handleDifficultyChange = (delta: number) => {
    const state = stateRef.current;
    const oldDifficulty = state.core.difficultyLevel;
    // Level 100 is the final level: no higher until its guardians are beaten.
    const newDifficulty = Math.max(1, Math.min(state.core.finalWon ? 10000 : FINAL_LEVEL, oldDifficulty + delta));
    state.core.difficultyLevel = newDifficulty;
    if (newDifficulty !== oldDifficulty) {
      state.core.sameLevelSince = state.core.timeSurvived;
    }

    // Spawn guardians for any tier-aligned milestones crossed
    const low = Math.min(oldDifficulty, newDifficulty);
    const high = Math.max(oldDifficulty, newDifficulty);
    for (const milestone of GUARDIAN_MILESTONES) {
      if (milestone <= low || milestone > high) continue;
      if (state.core.guardianMilestonesDefeated.includes(milestone)) continue;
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
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("mages");
  const [clickedMage, setClickedMage] = useState<{ element: ElementType; key: number } | null>(null);
  const openMage = (element: ElementType) => {
    setClickedMage({ element, key: (clickedMage?.key ?? 0) + 1 });
    setDrawerOpen(true);
  };
  const openStats = () => {
    setSidebarTab("stats");
    setDrawerOpen(true);
  };

  let forceElement: ElementType | "general" | null = clickedMage?.element ?? null;
  if (activeTooltip?.id === "buy_first_mage") {
    forceElement = "fire";
  } else if (activeTooltip?.id === "buy_first_upgrade") {
    forceElement = getElementReadyForFirstUpgrade(stateRef.current);
  }
  const forceKey = clickedMage?.key ?? 0;
  // Tooltips that point into the shop need the drawer open.
  const tooltipAnchor = activeTooltip?.anchorSelector;
  useEffect(() => {
    if (tooltipAnchor && document.querySelector(`.shop-drawer :is(${tooltipAnchor})`)) setDrawerOpen(true);
  }, [tooltipAnchor]);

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

  const prevTooltipRef = useRef<TooltipDef | null>(null);
  useEffect(() => {
    const prev = prevTooltipRef.current;
    if (
      prev &&
      !prev.repeatable &&
      (!activeTooltip || activeTooltip.id !== prev.id) &&
      !stateRef.current.core.shownTooltips.includes(prev.id)
    ) {
      dismissTooltip(prev.id, prev.reward, prev.anchorSelector, false);
    }
    prevTooltipRef.current = activeTooltip;
  });

  if (hash === "#tiny-rpg-demo") {
    return <TinyRpgSpriteDemo />;
  }

  return (
    <div className="App">
      <div className="game-stage">
        <GameArea stateRef={stateRef} triggerRender={triggerRender} onMageClick={openMage} />
        <Treeline stateRef={stateRef} />
        <GameHeader stateRef={stateRef} onDifficultyChange={handleDifficultyChange} />
        <div className={`shop-drawer${drawerOpen ? " open" : ""}`}>
          <HudControls
            isPaused={stateRef.current.core.isPaused}
            onPauseToggle={togglePause}
            onStats={openStats}
            // Testing tools: only in `npm run dev`, never in the deployed build.
            onReset={import.meta.env.DEV ? resetGame : undefined}
            onDevBoost={import.meta.env.DEV ? addDevBoost : undefined}
            activePowerUps={stateRef.current.core.activePowerUps}
          />
          <button className="drawer-handle" onClick={() => setDrawerOpen(!drawerOpen)}>
            {drawerOpen ? "▸" : "◂"} Shop
          </button>
          <GameSidebar
            stateRef={stateRef}
            triggerRender={triggerRender}
            forceElement={forceElement}
            forceKey={forceKey}
            activeTab={sidebarTab}
            onTabChange={setSidebarTab}
            onReset={resetGame}
          />
        </div>
      </div>
      {stateRef.current.visuals.victory && (
        <VictoryScreen
          secondsPlayed={stateRef.current.core.timeSurvived}
          onKeepPlaying={() => {
            stateRef.current.visuals.victory = false;
            stateRef.current.core.isPaused = false;
            triggerRender();
          }}
        />
      )}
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
