import { daysUntil } from "./membership";
import type { WorkoutLog } from "./types";

export type AdherenceStatus = "on-track" | "attention" | "at-risk" | "no-data";

/** Days without logging a workout before each status kicks in. */
export const ATTENTION_AFTER_DAYS = 5;
export const AT_RISK_AFTER_DAYS = 10;
/** Window used for the "sessions lately" count. */
export const RECENT_WINDOW_DAYS = 14;

export interface Adherence {
  status: AdherenceStatus;
  /** Days since the last logged workout; null when there is none. */
  daysSinceLast: number | null;
  /** Sessions logged in the last RECENT_WINDOW_DAYS days (today included). */
  recentSessions: number;
}

export function adherence(workouts: WorkoutLog[], today: Date = new Date()): Adherence {
  // `0 - x` instead of `-x` avoids returning -0 for today's workouts.
  const past = workouts.map((w) => 0 - daysUntil(w.date, today)).filter((d) => d >= 0);
  if (past.length === 0) return { status: "no-data", daysSinceLast: null, recentSessions: 0 };
  const daysSinceLast = Math.min(...past);
  const recentSessions = past.filter((d) => d < RECENT_WINDOW_DAYS).length;
  const status: AdherenceStatus =
    daysSinceLast >= AT_RISK_AFTER_DAYS ? "at-risk" : daysSinceLast >= ATTENTION_AFTER_DAYS ? "attention" : "on-track";
  return { status, daysSinceLast, recentSessions };
}
