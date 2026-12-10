export type Role = "coach" | "student";

export interface User {
  id: string;
  username: string;
  /** Demo only. A real backend never stores or exposes plain passwords. */
  password: string;
  role: Role;
  name: string;
}

export interface Plan {
  id: string;
  name: string;
  /** Monthly price in ARS. `null` means "price on request". */
  monthlyPrice: number | null;
  priceLabel?: string;
  features: string[];
  highlighted?: boolean;
}

export interface Exercise {
  name: string;
  sets: number;
  reps: string;
  weightKg?: number;
  notes?: string;
}

export interface RoutineDay {
  label: string;
  focus: string;
  exercises: Exercise[];
}

export interface Routine {
  title: string;
  days: RoutineDay[];
}

export interface ProgressEntry {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  weightKg: number;
  waistCm?: number;
}

export interface Student {
  id: string;
  userId: string;
  name: string;
  goal: string;
  planId: string;
  /** ISO date (YYYY-MM-DD) when the current membership fee expires. */
  membershipDueDate: string;
  routine: Routine;
  progress: ProgressEntry[];
}
