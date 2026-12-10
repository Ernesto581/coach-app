import type { Plan, Student, User } from "@/domain/types";

/**
 * Data access port. The prototype uses an in-memory mock adapter;
 * a Supabase adapter can implement the same interface later.
 */
export interface CoachRepository {
  authenticate(username: string, password: string): User | null;
  getUser(userId: string): User | null;
  listPlans(): Plan[];
  getPlan(planId: string): Plan | null;
  listStudents(): Student[];
  getStudent(studentId: string): Student | null;
  getStudentByUserId(userId: string): Student | null;
}
