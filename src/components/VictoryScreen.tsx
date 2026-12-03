import React from "react";
import "./VictoryScreen.css";

interface VictoryScreenProps {
  secondsPlayed: number;
  onKeepPlaying: () => void;
}

// Shown once, when the last of level 100's guardians falls. The game is paused under it.
const VictoryScreen: React.FC<VictoryScreenProps> = ({ secondsPlayed, onKeepPlaying }) => {
  const hours = Math.floor(secondsPlayed / 3600);
  const minutes = Math.floor((secondsPlayed % 3600) / 60);
  return (
    <div className="victory-backdrop">
      <div className="victory-card">
        <div className="victory-crown">👑</div>
        <h2>Congratulations, you win!</h2>
        <p>Every guardian of level 100 has fallen.</p>
        <p className="victory-time">
          Played for {hours > 0 ? `${hours}h ` : ""}{minutes}m
        </p>
        <div className="victory-achievement">🏆 Achievement: Completed level 100</div>
        <button className="victory-button" onClick={onKeepPlaying}>
          Keep Playing
        </button>
      </div>
    </div>
  );
};

export default VictoryScreen;
