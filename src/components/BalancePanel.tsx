import React, { useEffect, useState } from "react";
import { allSkills } from "../data/allSkills";
import { recentDps, UNATTRIBUTED } from "../utils/gameLogic/damageLedger";
import { formatNumber } from "../utils/formatNumber";

const nameOf = (source: string) => {
  if (source === UNATTRIBUTED) return "Unattributed (not tracked!)";
  if (source === "click") return "Clicks";
  if (source.endsWith("_arrow")) return `${source[0].toUpperCase()}${source.slice(1, -6)} arrows`;
  return allSkills.find((s) => s.id === source)?.name ?? source;
};

const ELEMENT_TINT: Record<string, string> = { fire: "#ff7a5c", ice: "#6fa8ff", earth: "#8fd16a", air: "#e4eeff" };

/** The element a source belongs to, for its row colour. */
const tintOf = (source: string) => {
  if (source === UNATTRIBUTED) return "#ff60c0";
  const skill = allSkills.find((s) => s.id === source);
  const element = skill ? Object.keys(skill.unlockRequirements)[0] : source.split("_")[0];
  return ELEMENT_TINT[element] ?? "#999";
};

// Balance tracking: the last minute's damage per second by source, toggled with the ` key.
const BalancePanel: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<[string, number][]>([]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "`") setOpen((o) => !o);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const update = () => setRows(Object.entries(recentDps()).sort((a, b) => b[1] - a[1]));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [open]);

  if (!open) return null;
  const total = rows.reduce((sum, [, v]) => sum + v, 0);
  return (
    <div
      style={{
        position: "absolute", left: 85, top: 84, zIndex: 50, padding: "6px 10px",
        background: "rgba(10, 20, 10, 0.88)", color: "#ddd", font: "11px monospace",
        border: "1px solid #3d6b3d", pointerEvents: "none", minWidth: 260,
      }}
    >
      <div style={{ marginBottom: 4, color: "#ffe680" }}>Damage, last minute — {formatNumber(total)}/s</div>
      {rows.map(([source, dps]) => (
        <div key={source} style={{ display: "flex", gap: 10, color: tintOf(source) }}>
          <span style={{ flex: 1 }}>{nameOf(source)}</span>
          <span>{formatNumber(dps)}/s</span>
          <span style={{ width: 44, textAlign: "right" }}>{total > 0 ? ((dps / total) * 100).toFixed(1) : "0.0"}%</span>
        </div>
      ))}
    </div>
  );
};

export default BalancePanel;
