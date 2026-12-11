import { describe, expect, it } from "vitest";
import { adherence } from "./adherence";
import type { WorkoutLog } from "./types";

const today = new Date(2026, 11, 11); // 11 Dec 2026, local time
const log = (date: string): WorkoutLog => ({ date, dayLabel: "Día 1", exercises: [] });

describe("adherence", () => {
  it("has no data when nothing was logged", () => {
    expect(adherence([], today)).toEqual({ status: "no-data", daysSinceLast: null, recentSessions: 0 });
  });

  it("is on track when the last workout was 4 days ago or less", () => {
    expect(adherence([log("2026-12-07")], today).status).toBe("on-track");
    expect(adherence([log("2026-12-11")], today)).toEqual({ status: "on-track", daysSinceLast: 0, recentSessions: 1 });
  });

  it("needs attention from 5 to 9 days without logging", () => {
    expect(adherence([log("2026-12-06")], today).status).toBe("attention");
    expect(adherence([log("2026-12-02")], today).status).toBe("attention");
  });

  it("is at risk from 10 days without logging", () => {
    expect(adherence([log("2026-12-01")], today)).toEqual({ status: "at-risk", daysSinceLast: 10, recentSessions: 1 });
  });

  it("uses the most recent workout and counts sessions in the last 14 days", () => {
    const result = adherence([log("2026-11-20"), log("2026-11-28"), log("2026-12-09"), log("2026-12-10")], today);
    expect(result).toEqual({ status: "on-track", daysSinceLast: 1, recentSessions: 3 });
  });

  it("ignores logs dated in the future", () => {
    expect(adherence([log("2026-12-20")], today).status).toBe("no-data");
  });
});
