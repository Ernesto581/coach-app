export type Role = "coach" | "student" | "admin";

export interface User {
  id: string;
  email: string;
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
  /** Hidden from the public page when false. */
  active?: boolean;
  sortOrder?: number;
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
  planName?: string;
  /** ISO date (YYYY-MM-DD) when the current membership fee expires. */
  membershipDueDate: string;
  routine: Routine;
  progress: ProgressEntry[];
  /** Logged sessions, newest first. */
  workouts: WorkoutLog[];
  /** True when the coach blocks routines for overdue members and this one is overdue. */
  routineLocked?: boolean;
  /** Archived students keep their data but do not count or use the app. */
  archived?: boolean;
}

export interface LoggedExercise {
  name: string;
  weightKg?: number;
  done: boolean;
}

export interface WorkoutLog {
  /** ISO date (YYYY-MM-DD). */
  date: string;
  dayLabel: string;
  exercises: LoggedExercise[];
  notes?: string;
}

export interface CoachSettings {
  blockRoutineWhenOverdue: boolean;
}
