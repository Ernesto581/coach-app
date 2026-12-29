// Creates a student account. Only a signed-in coach may call it.
// Runs with the service role so it can create the auth user; every other
// write is scoped to the calling coach.
import { createClient } from "npm:@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  if (!token) return json(401, { error: "unauthorized" });
  const { data: caller, error: callerError } = await admin.auth.getUser(token);
  if (callerError || !caller.user) return json(401, { error: "unauthorized" });
  const coachId = caller.user.id;

  const { data: profile } = await admin.from("profiles").select("role").eq("id", coachId).maybeSingle();
  if (profile?.role !== "coach") return json(403, { error: "forbidden" });

  // The service role skips RLS, so apply the subscription lock here too
  // (same rule as private.coach_subscription_ok and src/domain/subscription.ts).
  const { data: sub } = await admin
    .from("subscriptions")
    .select("status, trial_ends_at, current_period_end")
    .eq("coach_id", coachId)
    .maybeSingle();
  const now = Date.now();
  const live =
    (sub?.status === "trialing" && Date.parse(sub.trial_ends_at) > now) ||
    (sub?.status === "active" && (!sub.current_period_end || Date.parse(sub.current_period_end) > now));
  if (!live) return json(402, { error: "read_only" });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: "invalid_json" });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  const password = String(body.password ?? "");
  const fullName = String(body.fullName ?? "").trim();
  const goal = String(body.goal ?? "").trim();
  const planId = body.planId ? String(body.planId) : null;
  const dueDate = body.membershipDueDate ? String(body.membershipDueDate) : null;

  if (!EMAIL_RE.test(email)) return json(400, { error: "invalid_email" });
  if (password.length < 8) return json(400, { error: "weak_password" });
  if (!fullName) return json(400, { error: "missing_name" });
  if (dueDate && !DATE_RE.test(dueDate)) return json(400, { error: "invalid_date" });

  if (planId) {
    const { data: plan } = await admin.from("plans").select("id").eq("id", planId).eq("coach_id", coachId).maybeSingle();
    if (!plan) return json(400, { error: "invalid_plan" });
  }

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (createError || !created.user) {
    const taken = createError?.message?.toLowerCase().includes("already");
    return json(taken ? 409 : 400, { error: taken ? "email_taken" : "create_failed" });
  }
  const userId = created.user.id;

  const { error: profileError } = await admin.from("profiles").insert({ id: userId, role: "student", full_name: fullName });
  const { data: student, error: studentError } = profileError
    ? { data: null, error: profileError }
    : await admin
        .from("students")
        .insert({ profile_id: userId, coach_id: coachId, plan_id: planId, goal, membership_due_date: dueDate })
        .select("id")
        .single();

  if (studentError || !student) {
    await admin.auth.admin.deleteUser(userId);
    // Raised by the students_enforce_limit trigger when the coach's tier is full.
    if (studentError?.message === "student_limit") return json(409, { error: "student_limit" });
    return json(500, { error: "create_failed" });
  }

  return json(201, { studentId: student.id });
});
