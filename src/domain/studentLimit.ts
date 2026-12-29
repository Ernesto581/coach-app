/** Active-student tiers a trainer can subscribe to. `null` = unlimited. Mirrors the database check. */
export const STUDENT_LIMITS = [10, 25, 50, null] as const;

export type StudentLimit = (typeof STUDENT_LIMITS)[number];

/** Active students really allowed: the tier plus a 10% margin. Same rule as private.enforce_student_limit. */
export function maxStudents(limit: number | null): number | null {
  return limit === null ? null : Math.ceil((limit * 11) / 10);
}

/** `margin`: over the tier but still inside the 10%. `full`: no more students can be added. */
export type StudentUsage = "ok" | "margin" | "full";

export function studentUsage(active: number, limit: number | null): StudentUsage {
  const max = maxStudents(limit);
  if (limit === null || max === null) return "ok";
  if (active >= max) return "full";
  return active > limit ? "margin" : "ok";
}
