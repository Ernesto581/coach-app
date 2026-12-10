import type { CoachRepository } from "@/application/ports";
import type { Student } from "@/domain/types";
import { DEMO_PASSWORD, plans, students, users } from "./data";

/** Offline demo adapter. Session kept in localStorage; NOT secure. */
const KEY = "coach-app:mock-session";

const withPlan = (s: Student): Student => ({ ...s, planName: plans.find((p) => p.id === s.planId)?.name });

function readSession(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

function writeSession(userId: string | null) {
  try {
    if (userId) localStorage.setItem(KEY, userId);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}

export const mockRepository: CoachRepository = {
  async signIn(email, password) {
    const user = users.find((u) => u.email === email.trim().toLowerCase());
    if (!user || password !== DEMO_PASSWORD) return null;
    writeSession(user.id);
    return user;
  },
  async signOut() {
    writeSession(null);
  },
  async currentUser() {
    const id = readSession();
    return users.find((u) => u.id === id) ?? null;
  },
  async listPlans() {
    return plans;
  },
  async listStudents() {
    return students.map(withPlan);
  },
  async getStudent(studentId) {
    const s = students.find((x) => x.id === studentId);
    return s ? withPlan(s) : null;
  },
  async getMyStudent() {
    const id = readSession();
    const s = students.find((x) => x.userId === id);
    return s ? withPlan(s) : null;
  },
};
