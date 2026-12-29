import { RepositoryError, type CoachRepository } from "@/application/ports";
import { adherence } from "@/domain/adherence";
import { hasExercise, isValidExerciseName, type BankExercise } from "@/domain/exerciseBank";
import { CERTIFICATE_MAX_BYTES, CERTIFICATE_TYPES } from "@/domain/health";
import { maxStudents } from "@/domain/studentLimit";
import { subscriptionState } from "@/domain/subscription";
import { membershipStatus } from "@/domain/membership";
import type { CoachSettings, Student } from "@/domain/types";
import { DEMO_COACH_ID, DEMO_PASSWORD, health, plans, spaces, students, subscriptions, users } from "./data";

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
  async signUpCoach(input) {
    if (users.some((u) => u.email === input.email.trim())) throw new RepositoryError("email_taken");
    if (spaces.some((s) => s.slug === input.slug)) throw new RepositoryError("signup_failed");
    const id = `u-coach-${users.length + 1}`;
    users.push({ id, email: input.email.trim(), role: "coach", name: input.fullName.trim() });
    spaces.push({
      coachId: id,
      slug: input.slug,
      displayName: input.displayName.trim(),
      trainerName: input.fullName.trim(),
      tagline: "",
      whatsapp: "",
      accentColor: "#f8dd1b",
    });
    subscriptions[id] = {
      status: "trialing",
      trialEndsAt: new Date(Date.now() + 14 * 86_400_000).toISOString(),
      studentLimit: 25,
    };
    writeSession(id);
    return { needsEmailConfirmation: false };
  },
  async isSlugAvailable(slug) {
    return !spaces.some((s) => s.slug === slug);
  },
  async getSpace(slug) {
    const space = spaces.find((s) => s.slug === slug);
    return space ? { ...space } : null;
  },
  async getMySpace() {
    // The demo has a single coach: every signed-in user belongs to that space.
    const id = readSession();
    const own = spaces.find((s) => s.coachId === id);
    // Demo students all belong to the demo coach; the admin has no space.
    const isStudent = users.find((u) => u.id === id)?.role === "student";
    const space = own ?? (isStudent ? spaces.find((s) => s.coachId === DEMO_COACH_ID) : undefined);
    // Copies, like a real backend, so React sees each load as new data.
    return space ? { ...space } : null;
  },
  async updateMySpace(update) {
    requireLiveCoach();
    const space = spaces.find((x) => x.coachId === readSession());
    if (!space) throw new RepositoryError("unauthorized");
    Object.assign(space, update);
  },
  async uploadLogo(file) {
    requireLiveCoach();
    const space = spaces.find((x) => x.coachId === readSession());
    if (!space) throw new RepositoryError("unauthorized");
    // Demo only: keep the image in memory for this tab.
    space.logoUrl = URL.createObjectURL(file);
    return space.logoUrl;
  },
  async clearLogo() {
    requireLiveCoach();
    const space = spaces.find((x) => x.coachId === readSession());
    if (space) space.logoUrl = undefined;
  },
  async listPublicPlans(coachId) {
    return coachId === DEMO_COACH_ID ? plans.filter((p) => p.active !== false) : [];
  },
  async listMyPlans() {
    if (readSession() !== DEMO_COACH_ID) throw new RepositoryError("unauthorized");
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
    if (!s) return null;
    const locked =
      (settings.blockRoutineWhenOverdue && !!s.membershipDueDate && membershipStatus(s.membershipDueDate) === "overdue");
    return { ...withPlan(s), routineLocked: locked, routine: locked || s.archived ? { title: s.routine.title, days: [] } : s.routine };
  },
  // Mutations only live in memory until the page reloads.
  async savePlan(plan) {
    requireLiveCoach();
    if (plan.id) {
      const i = plans.findIndex((p) => p.id === plan.id);
      if (i >= 0) plans[i] = { ...plan, id: plan.id };
    } else {
      plans.push({ ...plan, id: `plan-${Date.now()}` });
    }
  },
  async createStudent(input) {
    requireLiveCoach();
    if (users.some((u) => u.email === input.email.trim().toLowerCase())) throw new RepositoryError("email_taken");
    requireRoom();
    const userId = `u-${Date.now()}`;
    users.push({ id: userId, email: input.email.trim().toLowerCase(), role: "student", name: input.fullName });
    const id = `s-${Date.now()}`;
    students.push({
      id,
      userId,
      name: input.fullName,
      goal: input.goal,
      planId: input.planId ?? "",
      membershipDueDate: input.membershipDueDate ?? "",
      routine: { title: "Sin rutina asignada", days: [] },
      progress: [],
      workouts: [],
    });
    return id;
  },
  async updateStudent(studentId, update) {
    requireLiveCoach();
    const s = students.find((x) => x.id === studentId);
    if (!s) throw new RepositoryError("not_found");
    Object.assign(s, { goal: update.goal, planId: update.planId ?? "", membershipDueDate: update.membershipDueDate ?? "" });
  },
  async setStudentArchived(studentId, archived) {
    requireLiveCoach();
    const s = students.find((x) => x.id === studentId);
    if (!s) throw new RepositoryError("not_found");
    if (!archived && s.archived) requireRoom();
    s.archived = archived;
  },
  async saveRoutine(studentId, routine) {
    requireLiveCoach();
    const s = students.find((x) => x.id === studentId);
    if (!s) throw new RepositoryError("not_found");
    s.routine = routine;
  },
  async listMyExercises() {
    return [...myExercises];
  },
  async addMyExercise(name, group) {
    requireLiveCoach();
    if (!isValidExerciseName(name)) throw new RepositoryError("invalid_exercise");
    if (hasExercise(myExercises, name)) throw new RepositoryError("exercise_exists");
    const exercise = { id: `e-${Date.now()}`, name: name.trim(), group };
    myExercises.push(exercise);
    return exercise;
  },
  async deleteMyExercise(id) {
    requireLiveCoach();
    myExercises = myExercises.filter((e) => e.id !== id);
  },
  async logProgress(entry) {
    const s = students.find((x) => x.userId === readSession());
    if (!s) throw new RepositoryError("unauthorized");
    if (s.archived) throw new RepositoryError("archived");
    s.progress = [...s.progress.filter((p) => p.date !== entry.date), entry].sort((a, b) => a.date.localeCompare(b.date));
  },
  async logWorkout(log) {
    const s = students.find((x) => x.userId === readSession());
    if (!s) throw new RepositoryError("unauthorized");
    if (s.archived) throw new RepositoryError("archived");
    s.workouts = [log, ...s.workouts.filter((w) => !(w.date === log.date && w.dayLabel === log.dayLabel))].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
  },
  async getStudentHealth(studentId) {
    return { ...(health[studentId] ?? { record: null, certificate: null }) };
  },
  async saveMyHealthRecord(input) {
    const id = myStudentId();
    health[id] = { certificate: health[id]?.certificate ?? null, record: { ...input, updatedAt: new Date().toISOString() } };
  },
  async uploadMyCertificate(file, issuedOn) {
    const id = myStudentId();
    if (!CERTIFICATE_TYPES[file.type] || file.size > CERTIFICATE_MAX_BYTES) throw new RepositoryError("invalid_certificate");
    // Demo only: the file stays in memory for this tab.
    health[id] = { record: health[id]?.record ?? null, certificate: { issuedOn, filePath: URL.createObjectURL(file) } };
  },
  async getCertificateUrl(filePath) {
    return filePath;
  },
  async getMySubscription() {
    const sub = subscriptions[readSession() ?? ""];
    return sub ? { ...sub } : null;
  },
  async adminOverview() {
    requireAdmin();
    return spaces.map((space) => {
      const coach = users.find((u) => u.id === space.coachId);
      const owned = space.coachId === DEMO_COACH_ID ? students.filter((s) => !s.archived) : [];
      const dates = owned.flatMap((s) => s.workouts.map((w) => w.date)).sort();
      const recent = owned.filter((s) => adherence(s.workouts).recentSessions > 0).length;
      const sub = subscriptions[space.coachId];
      return {
        coachId: space.coachId,
        slug: space.slug,
        displayName: space.displayName,
        coachName: coach?.name ?? "",
        email: coach?.email ?? "",
        createdAt: new Date(2026, 11, 1).toISOString(),
        students: owned.length,
        activeStudents: recent,
        lastWorkout: dates[dates.length - 1],
        subscription: sub ? { ...sub } : null,
      };
    });
  },
  async adminExtendTrial(coachId, days) {
    requireAdmin();
    const sub = subscriptions[coachId];
    if (!sub || sub.status === "active") throw new RepositoryError("save_failed");
    const base = Math.max(Date.parse(sub.trialEndsAt), Date.now());
    subscriptions[coachId] = { ...sub, status: "trialing", trialEndsAt: new Date(base + days * 86_400_000).toISOString() };
  },
  async adminRecordPayment(coachId, months) {
    requireAdmin();
    const sub = subscriptions[coachId];
    if (!sub) throw new RepositoryError("save_failed");
    const end = new Date(Math.max(sub.currentPeriodEnd ? Date.parse(sub.currentPeriodEnd) : 0, Date.now()));
    end.setMonth(end.getMonth() + months);
    subscriptions[coachId] = { ...sub, status: "active", currentPeriodEnd: end.toISOString() };
  },
  async adminCancelSubscription(coachId) {
    requireAdmin();
    const sub = subscriptions[coachId];
    if (!sub) throw new RepositoryError("save_failed");
    subscriptions[coachId] = { ...sub, status: "canceled" };
  },
  async adminSetStudentLimit(coachId, limit) {
    requireAdmin();
    const sub = subscriptions[coachId];
    if (!sub) throw new RepositoryError("save_failed");
    subscriptions[coachId] = { ...sub, studentLimit: limit };
  },
  async getCoachSettings() {
    return { ...settings };
  },
  async saveCoachSettings(next) {
    requireLiveCoach();
    settings = { ...next };
  },
};

function myStudentId(): string {
  const s = students.find((x) => x.userId === readSession());
  if (!s) throw new RepositoryError("unauthorized");
  return s.id;
}

/** Mirrors the database lock: a coach with a lapsed subscription is read-only. */
function requireLiveCoach() {
  const sub = subscriptions[readSession() ?? ""];
  if (!sub) return;
  const kind = subscriptionState(sub).kind;
  if (kind !== "trial" && kind !== "active") throw new RepositoryError("read_only");
}

/** Mirrors the database trigger that caps active students. */
function requireRoom() {
  const max = maxStudents(subscriptions[readSession() ?? ""]?.studentLimit ?? null);
  if (max !== null && students.filter((s) => !s.archived).length >= max) throw new RepositoryError("student_limit");
}

function requireAdmin() {
  if (users.find((u) => u.id === readSession())?.role !== "admin") throw new RepositoryError("forbidden");
}

let myExercises: BankExercise[] = [];
let settings: CoachSettings = { blockRoutineWhenOverdue: false };
