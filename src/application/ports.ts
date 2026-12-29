import type { BankExercise, MuscleGroup } from "@/domain/exerciseBank";
import type { HealthRecordInput, StudentHealth } from "@/domain/health";
import type { Space, SpaceUpdate } from "@/domain/space";
import type { Subscription } from "@/domain/subscription";
import type { CoachSettings, Plan, ProgressEntry, Routine, Student, User, WorkoutLog } from "@/domain/types";

export interface NewStudentInput {
  email: string;
  /** Initial password the coach hands to the student. */
  password: string;
  fullName: string;
  goal: string;
  planId: string | null;
  membershipDueDate: string | null;
}

export interface StudentUpdate {
  goal: string;
  planId: string | null;
  membershipDueDate: string | null;
}

/** Plan fields the coach edits. `id` absent means "create". */
export type PlanInput = Omit<Plan, "id"> & { id?: string };

/** Error with a stable code the UI maps to a message. */
export class RepositoryError extends Error {
  constructor(public readonly code: string) {
    super(code);
  }
}

/**
 * Data access port. The UI depends only on this interface.
 * Adapters: Supabase (real backend) and an in-memory mock (offline demo).
 */
export interface CoachSignupInput {
  email: string;
  password: string;
  fullName: string;
  /** Brand shown to students, e.g. "Santix". */
  displayName: string;
  slug: string;
}

export interface CoachSignupResult {
  /** True when the account must be confirmed by email before signing in. */
  needsEmailConfirmation: boolean;
}

/** One trainer as the platform admin sees it. */
export interface AdminCoachRow {
  coachId: string;
  slug: string;
  displayName: string;
  coachName: string;
  email: string;
  createdAt: string;
  /** Active (not archived) students. */
  students: number;
  /** Active students who logged a workout in the last 14 days. */
  activeStudents: number;
  lastWorkout?: string;
  subscription: Subscription | null;
}

export interface CoachRepository {
  signIn(email: string, password: string): Promise<User | null>;
  signOut(): Promise<void>;
  currentUser(): Promise<User | null>;

  /** Trainer signup: creates the account, its space and a free trial. */
  signUpCoach(input: CoachSignupInput): Promise<CoachSignupResult>;
  isSlugAvailable(slug: string): Promise<boolean>;

  /** Public page of a trainer, by slug. */
  getSpace(slug: string): Promise<Space | null>;
  /** Space of the signed-in coach, or of the signed-in student's coach. */
  getMySpace(): Promise<Space | null>;

  /** Signed-in coach edits their brand. */
  updateMySpace(update: SpaceUpdate): Promise<void>;
  /** Signed-in coach uploads a new logo (PNG, JPG or WebP, max 2 MB); returns its URL. */
  uploadLogo(file: File): Promise<string>;
  /** Signed-in coach goes back to showing their brand name as text. */
  clearLogo(): Promise<void>;

  /** Active plans of a trainer (public page). */
  listPublicPlans(coachId: string): Promise<Plan[]>;
  /** Every plan of the signed-in coach, inactive included. */
  listMyPlans(): Promise<Plan[]>;
  savePlan(plan: PlanInput): Promise<void>;

  /** Students of the signed-in coach, archived included. */
  listStudents(): Promise<Student[]>;
  getStudent(studentId: string): Promise<Student | null>;
  createStudent(input: NewStudentInput): Promise<string>;
  updateStudent(studentId: string, update: StudentUpdate): Promise<void>;
  /** Restoring a student fails with `student_limit` when the tier is full. */
  setStudentArchived(studentId: string, archived: boolean): Promise<void>;
  saveRoutine(studentId: string, routine: Routine): Promise<void>;

  /** Exercises the signed-in coach added to their bank. */
  listMyExercises(): Promise<BankExercise[]>;
  addMyExercise(name: string, group: MuscleGroup): Promise<BankExercise>;
  /** Routines that already use the exercise keep it. */
  deleteMyExercise(id: string): Promise<void>;

  /** Student record of the signed-in student. */
  getMyStudent(): Promise<Student | null>;
  /** Signed-in student logs (or corrects) the entry for a date. */
  logProgress(entry: ProgressEntry): Promise<void>;
  /** Signed-in student logs (or corrects) a completed session. */
  logWorkout(log: WorkoutLog): Promise<void>;

  /** Health data; readable by the student and their coach only. */
  getStudentHealth(studentId: string): Promise<StudentHealth>;
  /** Signed-in student saves their questionnaire. Calling it records their consent. */
  saveMyHealthRecord(input: HealthRecordInput): Promise<void>;
  /** Signed-in student uploads a certificate (PDF, PNG, JPG or WebP, max 5 MB), replacing the previous one. */
  uploadMyCertificate(file: File, issuedOn: string): Promise<void>;
  /** Short-lived link to a certificate file. */
  getCertificateUrl(filePath: string): Promise<string>;

  /** Subscription of the signed-in coach; null for anyone else. */
  getMySubscription(): Promise<Subscription | null>;

  /** Platform admin only. */
  adminOverview(): Promise<AdminCoachRow[]>;
  adminExtendTrial(coachId: string, days: number): Promise<void>;
  /** Records a manual payment for whole months and activates the subscription. */
  adminRecordPayment(coachId: string, months: number): Promise<void>;
  adminCancelSubscription(coachId: string): Promise<void>;
  /** Changes the active-student tier; `null` = unlimited. */
  adminSetStudentLimit(coachId: string, limit: number | null): Promise<void>;

  getCoachSettings(): Promise<CoachSettings>;
  saveCoachSettings(settings: CoachSettings): Promise<void>;
}
