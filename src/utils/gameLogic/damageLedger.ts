import type { Enemy } from "../../types/GameState";
import type { ElementType } from "../../data/elements";

/**
 * Balance tracking: every bit of damage dealt to an enemy goes through `hurt`,
 * tagged with its source (a skill id, an element's arrows, or "click"), and is
 * counted here as the HP it actually took (no overkill). Transient: GameArea
 * copies snapshots of it into the save (core.balanceLog).
 */

export const UNATTRIBUTED = "unattributed";
const WINDOW_S = 60;

const totals = new Map<string, number>(); // since load
const buckets = new Map<number, Map<string, number>>(); // second -> source -> damage
let sinceCheck = 0; // recorded since the last coverage check

const record = (source: string, amount: number, now: number) => {
  if (amount <= 0) return;
  totals.set(source, (totals.get(source) ?? 0) + amount);
  const second = Math.floor(now / 1000);
  let b = buckets.get(second);
  if (!b) {
    buckets.set(second, (b = new Map()));
    for (const s of buckets.keys()) if (s <= second - WINDOW_S) buckets.delete(s);
  }
  b.set(source, (b.get(source) ?? 0) + amount);
};

/** Record damage already applied (for code that builds a new enemy rather than mutating). */
export const recordDamage = (source: string, dealt: number, now = Date.now()) => {
  record(source, dealt, now);
  sinceCheck += Math.max(0, dealt);
};

const ELEMENTS: ElementType[] = ["fire", "ice", "earth", "air"];

/** Which mage a damage source belongs to: skill ids and arrow sources start with the element ("shatter" is ice's). */
export const elementOfSource = (source: string): ElementType | undefined => {
  if (source === "shatter") return "ice";
  const prefix = source.split("_")[0] as ElementType;
  return ELEMENTS.includes(prefix) ? prefix : undefined;
};

/** Damage an enemy and record it. Returns the HP it actually lost. */
export const hurt = (enemy: Enemy, amount: number, source: string, now = Date.now()): number => {
  const dealt = Math.min(Math.max(0, amount), enemy.health);
  enemy.health -= dealt;
  if (dealt > 0) enemy.lastHitBy = elementOfSource(source) ?? enemy.lastHitBy;
  recordDamage(source, dealt, now);
  return dealt;
};

/**
 * Coverage check, once per tick: `lost` is the HP enemies really lost since the
 * last check (from GameArea's health snapshot). Anything the ledger didn't see
 * is a damage path that isn't going through `hurt`.
 */
export const checkCoverage = (lost: number, now = Date.now()) => {
  if (lost > sinceCheck) record(UNATTRIBUTED, lost - sinceCheck, now);
  sinceCheck = 0;
};

/** Damage per second by source over the last minute (or as much of it as there is). */
export const recentDps = (now = Date.now()): Record<string, number> => {
  const current = Math.floor(now / 1000);
  const seconds = [...buckets.keys()].filter((s) => s > current - WINDOW_S && s < current);
  const span = Math.max(1, Math.min(WINDOW_S - 1, seconds.length ? current - Math.min(...seconds) : 1));
  const out: Record<string, number> = {};
  for (const s of seconds) for (const [src, v] of buckets.get(s)!) out[src] = (out[src] ?? 0) + v / span;
  return out;
};

export const ledgerTotals = (): Record<string, number> => Object.fromEntries(totals);
