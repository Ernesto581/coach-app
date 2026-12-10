import type { CoachRepository } from "@/application/ports";
import { plans, students, users } from "./data";

export const mockRepository: CoachRepository = {
  authenticate: (username, password) =>
    users.find((u) => u.username === username.trim().toLowerCase() && u.password === password) ?? null,
  getUser: (userId) => users.find((u) => u.id === userId) ?? null,
  listPlans: () => plans,
  getPlan: (planId) => plans.find((p) => p.id === planId) ?? null,
  listStudents: () => students,
  getStudent: (studentId) => students.find((s) => s.id === studentId) ?? null,
  getStudentByUserId: (userId) => students.find((s) => s.userId === userId) ?? null,
};
