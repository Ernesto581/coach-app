import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { RepositoryError, type AdminCoachRow, type CoachRepository } from "@/application/ports";
import { isValidExerciseName } from "@/domain/exerciseBank";
import { CERTIFICATE_MAX_BYTES, CERTIFICATE_TYPES } from "@/domain/health";
import type { SubscriptionStatus } from "@/domain/subscription";
import { LOGO_MAX_BYTES, LOGO_TYPES, spaceUpdateErrors, type Space } from "@/domain/space";
import type { Plan, Role, Student, User, WorkoutLog } from "@/domain/types";

const STUDENT_SELECT = `
  id, profile_id, plan_id, goal, membership_due_date, archived_at,
  plans ( name ),
  profiles!students_profile_id_fkey ( full_name ),
  routines ( title, routine_days ( position, label, focus, exercises ( position, name, sets, reps, weight_kg, notes ) ) ),
  progress_entries ( recorded_on, weight_kg, waist_cm ),
  workout_logs ( performed_on, day_label, exercises, notes )
`;

interface AdminOverviewRow {
  coach_id: string;
  slug: string;
  display_name: string;
  coach_name: string;
  email: string;
  created_at: string;
  students: number | string;
  students_active_14d: number | string;
  last_workout: string | null;
  status: string | null;
  trial_ends_at: string | null;
  current_period_end: string | null;
  student_limit: number | null;
}

/**
 * Coach writes are refused by RLS when the subscription lapsed: inserts fail with
 * 42501 and updates touch zero rows. Both surface as `read_only`.
 */
function coachWriteError(error: { code?: string; message?: string } | null, rows?: unknown[] | null): RepositoryError | null {
  if (error?.message === "student_limit") return new RepositoryError("student_limit");
  if (error) return new RepositoryError(error.code === "42501" ? "read_only" : "save_failed");
  if (rows !== undefined && (!rows || rows.length === 0)) return new RepositoryError("read_only");
  return null;
}

const PLAN_SELECT = "id, name, monthly_price, price_label, features, highlighted, active, sort_order";
const SPACE_SELECT = "coach_id, slug, display_name, trainer_name, tagline, whatsapp, accent_color, logo_url";

interface SpaceRow {
  coach_id: string;
  slug: string;
  display_name: string;
  trainer_name: string;
  tagline: string;
  whatsapp: string;
  accent_color: string;
  logo_url: string | null;
}

function toSpace(row: SpaceRow): Space {
  return {
    coachId: row.coach_id,
    slug: row.slug,
    displayName: row.display_name,
    trainerName: row.trainer_name,
    tagline: row.tagline,
    whatsapp: row.whatsapp,
    accentColor: row.accent_color,
    logoUrl: row.logo_url ?? undefined,
  };
}

interface WorkoutRow {
  performed_on: string;
  day_label: string;
  exercises: { name: string; weightKg?: number; done: boolean }[];
  notes: string | null;
}

interface StudentRow {
  id: string;
  profile_id: string;
  plan_id: string | null;
  goal: string;
  membership_due_date: string | null;
  archived_at: string | null;
  profiles: { full_name: string } | null;
  plans: { name: string } | null;
  routines: {
    title: string;
    routine_days: {
      position: number;
      label: string;
      focus: string;
      exercises: { position: number; name: string; sets: number; reps: string; weight_kg: number | null; notes: string | null }[];
    }[];
  } | null;
  progress_entries: { recorded_on: string; weight_kg: number; waist_cm: number | null }[];
  workout_logs: WorkoutRow[];
}

interface PlanRow {
  id: string;
  name: string;
  monthly_price: number | null;
  price_label: string | null;
  features: string[];
  highlighted: boolean;
  active: boolean;
  sort_order: number;
}

const byPosition = (a: { position: number }, b: { position: number }) => a.position - b.position;

function toPlan(row: PlanRow): Plan {
  return {
    id: row.id,
    name: row.name,
    monthlyPrice: row.monthly_price === null ? null : Number(row.monthly_price),
    priceLabel: row.price_label ?? undefined,
    features: row.features,
    highlighted: row.highlighted,
    active: row.active,
    sortOrder: row.sort_order,
  };
}

function toStudent(row: StudentRow): Student {
  const routine = row.routines;
  return {
    id: row.id,
    userId: row.profile_id,
    name: row.profiles?.full_name ?? "",
    goal: row.goal,
    planId: row.plan_id ?? "",
    planName: row.plans?.name,
    membershipDueDate: row.membership_due_date ?? "",
    archived: row.archived_at !== null,
    routine: {
      title: routine?.title ?? "Sin rutina asignada",
      days: [...(routine?.routine_days ?? [])].sort(byPosition).map((d) => ({
        label: d.label,
        focus: d.focus,
        exercises: [...d.exercises].sort(byPosition).map((e) => ({
          name: e.name,
          sets: e.sets,
          reps: e.reps,
          weightKg: e.weight_kg === null ? undefined : Number(e.weight_kg),
          notes: e.notes ?? undefined,
        })),
      })),
    },
    progress: [...row.progress_entries]
      .sort((a, b) => a.recorded_on.localeCompare(b.recorded_on))
      .map((p) => ({
        date: p.recorded_on,
        weightKg: Number(p.weight_kg),
        waistCm: p.waist_cm === null ? undefined : Number(p.waist_cm),
      })),
    workouts: [...(row.workout_logs ?? [])]
      .sort((a, b) => b.performed_on.localeCompare(a.performed_on))
      .map(
        (w): WorkoutLog => ({
          date: w.performed_on,
          dayLabel: w.day_label,
          exercises: Array.isArray(w.exercises) ? w.exercises : [],
          notes: w.notes ?? undefined,
        }),
      ),
  };
}

export function createSupabaseRepository(url: string, key: string): CoachRepository {
  const client: SupabaseClient = createClient(url, key, {
    auth: { persistSession: typeof window !== "undefined" },
  });

  async function sessionUserId(): Promise<string | null> {
    const { data } = await client.auth.getSession();
    return data.session?.user.id ?? null;
  }

  async function myStudentId(): Promise<string> {
    const userId = await sessionUserId();
    if (!userId) throw new RepositoryError("unauthorized");
    const { data, error } = await client.from("students").select("id").eq("profile_id", userId).maybeSingle();
    if (error || !data) throw new RepositoryError("unauthorized");
    return data.id;
  }

  async function profileFor(userId: string, email: string): Promise<User | null> {
    const { data, error } = await client.from("profiles").select("id, role, full_name").eq("id", userId).maybeSingle();
    if (error || !data) return null;
    return { id: data.id, email, role: data.role as Role, name: data.full_name };
  }

  return {
    async signIn(email, password) {
      const { data, error } = await client.auth.signInWithPassword({ email: email.trim(), password });
      if (error || !data.user) return null;
      const user = await profileFor(data.user.id, data.user.email ?? email);
      if (!user) await client.auth.signOut();
      return user;
    },
    async signOut() {
      await client.auth.signOut();
    },
    async currentUser() {
      const { data } = await client.auth.getSession();
      const authUser = data.session?.user;
      return authUser ? profileFor(authUser.id, authUser.email ?? "") : null;
    },
    async signUpCoach(input) {
      const { data, error } = await client.auth.signUp({
        email: input.email.trim(),
        password: input.password,
        options: {
          emailRedirectTo: typeof window === "undefined" ? undefined : `${window.location.origin}/login`,
          data: { signup: "coach", full_name: input.fullName.trim(), display_name: input.displayName.trim(), slug: input.slug },
        },
      });
      if (error) {
        if (/already registered/i.test(error.message)) throw new RepositoryError("email_taken");
        if (/password/i.test(error.message)) throw new RepositoryError("weak_password");
        // The signup trigger rejected the data, most likely a slug taken in the meantime.
        throw new RepositoryError("signup_failed");
      }
      // With email confirmation on, an existing email returns a user without identities.
      if (data.user && data.user.identities?.length === 0) throw new RepositoryError("email_taken");
      return { needsEmailConfirmation: !data.session };
    },
    async isSlugAvailable(slug) {
      const { data, error } = await client.rpc("slug_available", { p_slug: slug });
      if (error) throw error;
      return data === true;
    },
    async getSpace(slug) {
      const { data, error } = await client.from("spaces").select(SPACE_SELECT).eq("slug", slug).maybeSingle();
      if (error) throw error;
      return data ? toSpace(data as SpaceRow) : null;
    },
    async getMySpace() {
      const userId = await sessionUserId();
      if (!userId) return null;
      // A coach owns a space; a student belongs to her coach's space.
      const { data: own } = await client.from("students").select("coach_id").eq("profile_id", userId).maybeSingle();
      const coachId = (own as { coach_id: string } | null)?.coach_id ?? userId;
      const { data, error } = await client.from("spaces").select(SPACE_SELECT).eq("coach_id", coachId).maybeSingle();
      if (error) throw error;
      return data ? toSpace(data as SpaceRow) : null;
    },
    async updateMySpace(update) {
      const userId = await sessionUserId();
      if (!userId) throw new RepositoryError("unauthorized");
      if (Object.keys(spaceUpdateErrors(update)).length > 0) throw new RepositoryError("invalid_brand");
      const { data, error } = await client
        .from("spaces")
        .update({
          display_name: update.displayName.trim(),
          trainer_name: update.trainerName.trim(),
          tagline: update.tagline.trim(),
          whatsapp: update.whatsapp,
          accent_color: update.accentColor,
        })
        .eq("coach_id", userId)
        .select("coach_id");
      const failure = coachWriteError(error, data);
      if (failure) throw failure;
    },
    async uploadLogo(file) {
      const userId = await sessionUserId();
      if (!userId) throw new RepositoryError("unauthorized");
      const ext = LOGO_TYPES[file.type];
      if (!ext || file.size > LOGO_MAX_BYTES) throw new RepositoryError("invalid_logo");
      // A new name per upload avoids stale caches and needs no update rights on old files.
      const path = `${userId}/logo-${Date.now()}.${ext}`;
      const { error: uploadError } = await client.storage.from("logos").upload(path, file, { contentType: file.type });
      // Storage reports RLS refusals as 403 with a policy message.
      if (uploadError) throw new RepositoryError(/row-level security|403/i.test(uploadError.message) ? "read_only" : "save_failed");
      const url = client.storage.from("logos").getPublicUrl(path).data.publicUrl;
      const { data, error } = await client.from("spaces").update({ logo_url: url }).eq("coach_id", userId).select("coach_id");
      const failure = coachWriteError(error, data);
      if (failure) throw failure;
      return url;
    },
    async clearLogo() {
      const userId = await sessionUserId();
      if (!userId) throw new RepositoryError("unauthorized");
      const { data, error } = await client.from("spaces").update({ logo_url: null }).eq("coach_id", userId).select("coach_id");
      const failure = coachWriteError(error, data);
      if (failure) throw failure;
    },
    async listPublicPlans(coachId) {
      const { data, error } = await client
        .from("plans")
        .select(PLAN_SELECT)
        .eq("coach_id", coachId)
        .eq("active", true)
        .order("sort_order");
      if (error) throw error;
      return (data as PlanRow[]).map(toPlan);
    },
    async listMyPlans() {
      const userId = await sessionUserId();
      if (!userId) throw new RepositoryError("unauthorized");
      const { data, error } = await client.from("plans").select(PLAN_SELECT).eq("coach_id", userId).order("sort_order");
      if (error) throw error;
      return (data as PlanRow[]).map(toPlan);
    },
    async savePlan(plan) {
      const userId = await sessionUserId();
      if (!userId) throw new RepositoryError("unauthorized");
      const row = {
        coach_id: userId,
        name: plan.name.trim(),
        monthly_price: plan.monthlyPrice,
        price_label: plan.priceLabel?.trim() || null,
        features: plan.features.map((f) => f.trim()).filter(Boolean),
        highlighted: plan.highlighted ?? false,
        active: plan.active ?? true,
        sort_order: plan.sortOrder ?? 0,
      };
      const { data, error } = plan.id
        ? await client.from("plans").update(row).eq("id", plan.id).select("id")
        : await client.from("plans").insert(row).select("id");
      const failure = coachWriteError(error, data);
      if (failure) throw failure;
    },
    async createStudent(input) {
      const { data, error } = await client.functions.invoke<{ studentId: string }>("create-student", { body: input });
      if (error) {
        let code = "create_failed";
        try {
          const body = await (error as { context?: Response }).context?.json();
          if (body?.error) code = body.error;
        } catch {
          /* keep generic code */
        }
        throw new RepositoryError(code);
      }
      if (!data?.studentId) throw new RepositoryError("create_failed");
      return data.studentId;
    },
    async updateStudent(studentId, update) {
      const { data, error } = await client
        .from("students")
        .update({ goal: update.goal.trim(), plan_id: update.planId, membership_due_date: update.membershipDueDate })
        .eq("id", studentId)
        .select("id");
      const failure = coachWriteError(error, data);
      if (failure) throw failure;
    },
    async setStudentArchived(studentId, archived) {
      const { data, error } = await client
        .from("students")
        .update({ archived_at: archived ? new Date().toISOString() : null })
        .eq("id", studentId)
        .select("id");
      const failure = coachWriteError(error, data);
      if (failure) throw failure;
    },
    async saveRoutine(studentId, routine) {
      const { error } = await client.rpc("save_routine", {
        p_student_id: studentId,
        p_title: routine.title,
        p_days: routine.days,
      });
      const failure = coachWriteError(error);
      if (failure) throw failure;
    },
    async listMyExercises() {
      const { data, error } = await client.from("coach_exercises").select("id, name, muscle_group").order("name");
      if (error) throw new RepositoryError("load_failed");
      return data.map((e) => ({ id: e.id, name: e.name, group: e.muscle_group }));
    },
    async addMyExercise(name, group) {
      const userId = await sessionUserId();
      if (!userId) throw new RepositoryError("unauthorized");
      if (!isValidExerciseName(name)) throw new RepositoryError("invalid_exercise");
      const { data, error } = await client
        .from("coach_exercises")
        .insert({ coach_id: userId, name: name.trim(), muscle_group: group })
        .select("id, name, muscle_group")
        .single();
      if (error?.code === "23505") throw new RepositoryError("exercise_exists");
      const failure = coachWriteError(error);
      if (failure || !data) throw failure ?? new RepositoryError("save_failed");
      return { id: data.id, name: data.name, group: data.muscle_group };
    },
    async deleteMyExercise(id) {
      const { data, error } = await client.from("coach_exercises").delete().eq("id", id).select("id");
      const failure = coachWriteError(error, data);
      if (failure) throw failure;
    },
    async logProgress(entry) {
      const student = await this.getMyStudent();
      if (!student) throw new RepositoryError("unauthorized");
      if (student.archived) throw new RepositoryError("archived");
      const { error } = await client.from("progress_entries").upsert(
        { student_id: student.id, recorded_on: entry.date, weight_kg: entry.weightKg, waist_cm: entry.waistCm ?? null },
        { onConflict: "student_id,recorded_on" },
      );
      if (error) throw new RepositoryError("save_failed");
    },
    async listStudents() {
      const { data: session } = await client.auth.getSession();
      const coachId = session.session?.user.id;
      if (!coachId) return [];
      const { data, error } = await client.from("students").select(STUDENT_SELECT).eq("coach_id", coachId).order("created_at");
      if (error) throw error;
      return (data as unknown as StudentRow[]).map(toStudent);
    },
    async getStudent(studentId) {
      const { data, error } = await client.from("students").select(STUDENT_SELECT).eq("id", studentId).maybeSingle();
      if (error) throw error;
      return data ? toStudent(data as unknown as StudentRow) : null;
    },
    async getMyStudent() {
      const { data: session } = await client.auth.getSession();
      const userId = session.session?.user.id;
      if (!userId) return null;
      const [{ data, error }, locked] = await Promise.all([
        client.from("students").select(STUDENT_SELECT).eq("profile_id", userId).maybeSingle(),
        client.rpc("my_routine_locked"),
      ]);
      if (error) throw error;
      if (!data) return null;
      return { ...toStudent(data as unknown as StudentRow), routineLocked: locked.data === true };
    },
    async logWorkout(log) {
      const student = await this.getMyStudent();
      if (!student) throw new RepositoryError("unauthorized");
      if (student.archived) throw new RepositoryError("archived");
      if (student.routineLocked) throw new RepositoryError("routine_locked");
      const { error } = await client.from("workout_logs").upsert(
        {
          student_id: student.id,
          performed_on: log.date,
          day_label: log.dayLabel,
          exercises: log.exercises,
          notes: log.notes?.trim() || null,
        },
        { onConflict: "student_id,performed_on,day_label" },
      );
      if (error) throw new RepositoryError("save_failed");
    },
    async getStudentHealth(studentId) {
      const [record, certificate] = await Promise.all([
        client
          .from("health_records")
          .select("answers, conditions, medication, emergency_name, emergency_phone, updated_at")
          .eq("student_id", studentId)
          .maybeSingle(),
        client.from("medical_certificates").select("file_path, issued_on").eq("student_id", studentId).maybeSingle(),
      ]);
      if (record.error || certificate.error) throw new RepositoryError("load_failed");
      const r = record.data;
      const c = certificate.data;
      return {
        record: r && {
          answers: r.answers,
          conditions: r.conditions,
          medication: r.medication,
          emergencyName: r.emergency_name,
          emergencyPhone: r.emergency_phone,
          updatedAt: r.updated_at,
        },
        certificate: c && { filePath: c.file_path, issuedOn: c.issued_on },
      };
    },
    async saveMyHealthRecord(input) {
      const now = new Date().toISOString();
      const { error } = await client.from("health_records").upsert({
        student_id: await myStudentId(),
        answers: input.answers,
        conditions: input.conditions.trim(),
        medication: input.medication.trim(),
        emergency_name: input.emergencyName.trim(),
        emergency_phone: input.emergencyPhone.trim(),
        consented_at: now,
        updated_at: now,
      });
      if (error) throw new RepositoryError("save_failed");
    },
    async uploadMyCertificate(file, issuedOn) {
      const ext = CERTIFICATE_TYPES[file.type];
      if (!ext || file.size > CERTIFICATE_MAX_BYTES) throw new RepositoryError("invalid_certificate");
      const studentId = await myStudentId();
      const bucket = client.storage.from("medical");
      const { data: previous } = await client
        .from("medical_certificates")
        .select("file_path")
        .eq("student_id", studentId)
        .maybeSingle();
      const path = `${studentId}/apto-${Date.now()}.${ext}`;
      const { error: uploadError } = await bucket.upload(path, file, { contentType: file.type });
      if (uploadError) throw new RepositoryError("save_failed");
      const { error } = await client
        .from("medical_certificates")
        .upsert({ student_id: studentId, file_path: path, issued_on: issuedOn, uploaded_at: new Date().toISOString() });
      if (error) {
        await bucket.remove([path]);
        throw new RepositoryError("save_failed");
      }
      // Sensitive file: do not keep the replaced one.
      if (previous) await bucket.remove([previous.file_path]);
    },
    async getCertificateUrl(filePath) {
      const { data, error } = await client.storage.from("medical").createSignedUrl(filePath, 60);
      if (error || !data) throw new RepositoryError("load_failed");
      return data.signedUrl;
    },
    async getMySubscription() {
      const userId = await sessionUserId();
      if (!userId) return null;
      const { data, error } = await client
        .from("subscriptions")
        .select("status, trial_ends_at, current_period_end, student_limit")
        .eq("coach_id", userId)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      return {
        status: data.status as SubscriptionStatus,
        trialEndsAt: data.trial_ends_at,
        currentPeriodEnd: data.current_period_end ?? undefined,
        studentLimit: data.student_limit,
      };
    },
    async adminOverview() {
      const { data, error } = await client.rpc("admin_overview");
      if (error) throw new RepositoryError(error.code === "42501" ? "forbidden" : "load_failed");
      return (data as AdminOverviewRow[]).map(
        (r): AdminCoachRow => ({
          coachId: r.coach_id,
          slug: r.slug,
          displayName: r.display_name,
          coachName: r.coach_name,
          email: r.email,
          createdAt: r.created_at,
          students: Number(r.students),
          activeStudents: Number(r.students_active_14d),
          lastWorkout: r.last_workout ?? undefined,
          subscription: r.status
            ? {
                status: r.status as SubscriptionStatus,
                trialEndsAt: r.trial_ends_at ?? new Date(0).toISOString(),
                currentPeriodEnd: r.current_period_end ?? undefined,
                studentLimit: r.student_limit,
              }
            : null,
        }),
      );
    },
    async adminExtendTrial(coachId, days) {
      const { error } = await client.rpc("admin_extend_trial", { p_coach_id: coachId, p_days: days });
      if (error) throw new RepositoryError(error.code === "42501" ? "forbidden" : "save_failed");
    },
    async adminRecordPayment(coachId, months) {
      const { error } = await client.rpc("admin_record_payment", { p_coach_id: coachId, p_months: months });
      if (error) throw new RepositoryError(error.code === "42501" ? "forbidden" : "save_failed");
    },
    async adminCancelSubscription(coachId) {
      const { error } = await client.rpc("admin_cancel_subscription", { p_coach_id: coachId });
      if (error) throw new RepositoryError(error.code === "42501" ? "forbidden" : "save_failed");
    },
    async adminSetStudentLimit(coachId, limit) {
      const { error } = await client.rpc("admin_set_student_limit", { p_coach_id: coachId, p_limit: limit });
      if (error) throw new RepositoryError(error.code === "42501" ? "forbidden" : "save_failed");
    },
    async getCoachSettings() {
      const userId = await sessionUserId();
      if (!userId) throw new RepositoryError("unauthorized");
      const { data, error } = await client
        .from("coach_settings")
        .select("block_routine_when_overdue")
        .eq("coach_id", userId)
        .maybeSingle();
      if (error) throw error;
      return { blockRoutineWhenOverdue: data?.block_routine_when_overdue ?? false };
    },
    async saveCoachSettings(settings) {
      const userId = await sessionUserId();
      if (!userId) throw new RepositoryError("unauthorized");
      const { error } = await client.from("coach_settings").upsert({
        coach_id: userId,
        block_routine_when_overdue: settings.blockRoutineWhenOverdue,
        updated_at: new Date().toISOString(),
      });
      const failure = coachWriteError(error);
      if (failure) throw failure;
    },
  };
}
