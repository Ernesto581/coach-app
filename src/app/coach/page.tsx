"use client";

import Link from "next/link";
import { useState } from "react";
import { AdherenceBadge, adherenceDetail } from "@/components/AdherenceBadge";
import { Header } from "@/components/Header";
import { MembershipBadge } from "@/components/MembershipBadge";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { errorMessage, Notice } from "@/components/ui";
import { adherence, type AdherenceStatus } from "@/domain/adherence";
import { membershipStatus } from "@/domain/membership";
import type { CoachSettings, Student, User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

/** Who needs the coach first. */
const RISK_ORDER: Record<AdherenceStatus, number> = { "at-risk": 0, attention: 1, "no-data": 2, "on-track": 3 };

function Stat({ label, value, tone = "" }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs text-muted sm:text-sm">{label}</p>
      <p className={`mt-1 text-3xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

function StudentsList({ students }: { students: Student[] }) {
  const rows = students
    .map((s) => ({ student: s, adherence: adherence(s.workouts) }))
    .sort((a, b) => RISK_ORDER[a.adherence.status] - RISK_ORDER[b.adherence.status] || a.student.name.localeCompare(b.student.name));
  const fees = students.filter((s) => s.membershipDueDate).map((s) => membershipStatus(s.membershipDueDate));
  const count = (status: AdherenceStatus) => rows.filter((r) => r.adherence.status === status).length;

  return (
    <>
      <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted">Entrenamiento</h2>
      <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Al día" value={count("on-track")} tone="text-success" />
        <Stat label="Atención" value={count("attention")} tone="text-warning" />
        <Stat label="En riesgo" value={count("at-risk")} tone="text-danger" />
        <Stat label="Sin registros" value={count("no-data")} />
      </div>
      <h2 className="mt-6 text-sm font-semibold uppercase tracking-wide text-muted">Cuotas</h2>
      <div className="mt-2 grid grid-cols-3 gap-3">
        <Stat label="Alumnas" value={students.length} />
        <Stat label="Por vencer" value={fees.filter((s) => s === "due-soon").length} tone="text-warning" />
        <Stat label="Vencidas" value={fees.filter((s) => s === "overdue").length} tone="text-danger" />
      </div>

      <section className="mt-8">
        <h2 className="mb-1 font-display text-2xl font-bold italic">Alumnas</h2>
        <p className="mb-3 text-sm text-muted">Primero las que más necesitan un mensaje tuyo.</p>
        {rows.length === 0 ? (
          <p className="text-muted">Todavía no tenés alumnas cargadas.</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {rows.map(({ student: s, adherence: a }) => (
              <li key={s.id}>
                <Link href={`/coach/students/${s.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-surface-2">
                  <div>
                    <p className="font-medium">{s.name}</p>
                    <p className="text-sm text-muted">
                      {s.planName ?? "Sin plan"} · {adherenceDetail(a)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <AdherenceBadge value={a} />
                    {s.membershipDueDate && <MembershipBadge dueDate={s.membershipDueDate} />}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function SettingsCard({ initial }: { initial: CoachSettings }) {
  const [settings, setSettings] = useState(initial);
  const [error, setError] = useState("");

  async function toggle(value: boolean) {
    const previous = settings;
    setSettings({ ...settings, blockRoutineWhenOverdue: value });
    setError("");
    try {
      await repository.saveCoachSettings({ ...settings, blockRoutineWhenOverdue: value });
    } catch (err) {
      setSettings(previous);
      setError(errorMessage(err));
    }
  }

  return (
    <section className="mt-8 rounded-2xl border border-border bg-surface p-5">
      <h2 className="font-display text-xl font-bold italic">Ajustes</h2>
      <label className="mt-3 flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={settings.blockRoutineWhenOverdue}
          onChange={(e) => toggle(e.target.checked)}
          className="mt-0.5 size-5 accent-[var(--accent)]"
        />
        <span>
          <span className="font-medium">Pausar la rutina cuando la cuota está vencida</span>
          <span className="block text-muted">
            La alumna sigue entrando y ve su progreso, pero no su rutina hasta que renueves la cuota.
          </span>
        </span>
      </label>
      {error && (
        <div className="mt-2">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
    </section>
  );
}

function CoachHome({ user }: { user: User }) {
  const state = useQuery(async () => {
    const [students, settings] = await Promise.all([repository.listStudents(), repository.getCoachSettings()]);
    return { students, settings };
  }, user.id);
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl font-bold italic">Panel del entrenador</h1>
          <div className="flex flex-wrap gap-2">
            <Link href="/coach/brand" className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-2">
              Mi marca
            </Link>
            <Link href="/coach/plans" className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-2">
              Planes y precios
            </Link>
            <Link href="/coach/students/new" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
              + Nueva alumna
            </Link>
          </div>
        </div>
        <QueryView state={state}>
          {({ students, settings }) => (
            <>
              <StudentsList students={students} />
              <SettingsCard initial={settings} />
            </>
          )}
        </QueryView>
      </main>
    </>
  );
}

export default function CoachPage() {
  return <RequireRole role="coach">{(user) => <CoachHome user={user} />}</RequireRole>;
}
