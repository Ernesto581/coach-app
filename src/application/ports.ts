import type { Plan, Student, User } from "@/domain/types";

/**
 * Data access port. The UI depends only on this interface.
 * Adapters: Supabase (real backend) and an in-memory mock (offline demo).
 */
export interface CoachRepository {
  signIn(email: string, password: string): Promise<User | null>;
  signOut(): Promise<void>;
  currentUser(): Promise<User | null>;
  listPlans(): Promise<Plan[]>;
  /** Students of the signed-in coach. */
  listStudents(): Promise<Student[]>;
  getStudent(studentId: string): Promise<Student | null>;
  /** Student record of the signed-in student. */
  getMyStudent(): Promise<Student | null>;
}
