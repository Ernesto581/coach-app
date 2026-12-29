"use client";

import Link from "next/link";
import { useState } from "react";
import { AdherenceBadge, adherenceDetail } from "@/components/AdherenceBadge";
import { Header } from "@/components/Header";
import { MembershipBadge } from "@/components/MembershipBadge";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { errorMessage, Notice } from "@/components/ui";
import { product } from "@/config/product";
import { adherence, type AdherenceStatus } from "@/domain/adherence";
import { maxStudents, studentUsage } from "@/domain/studentLimit";
import type { Subscription } from "@/domain/subscription";
import { membershipStatus } from "@/domain/membership";
import { whatsappLink } from "@/domain/space";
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

/** How much of the paid tier is in use. Hidden when unlimited. */
function UsageCard({ active, subscription }: { active: number; subscription: Subscription | null }) {
  const limit = subscription?.studentLimit ?? null;
  if (limit === null) return null;
  const usage = studentUsage(active, limit);
  const contact = whatsappLink(product.salesWhatsapp, `Hola! Quiero cambiar de tramo en ${product.name}.`);
  const text = {
    ok: "Las archivadas no cuentan.",
    margin: `Estás usando el margen: podés llegar a ${maxStudents(limit)}.`,
    full: "Llegaste al máximo. No perdés nada, pero para sumar otra alumna archivá alguna o cambiá de tramo.",
  }[usage];
  return (
    <section className={`mt-6 rounded-2xl border bg-surface p-4 ${usage === "ok" ? "border-border" : "border-warning"}`}>
      <p className="text-sm font-medium">
        Usás {active} de {limit} alumnas
      </p>
      <div
        role="progressbar"
        aria-label="Alumnas activas de tu tramo"
        aria-valuenow={Math.min(active, limit)}
        aria-valuemin={0}
        aria-valuemax={limit}
        className="mt-2 h-2 overflow-hidden rounded-full bg-surface-2"
      >
        <div
          className={`h-full ${usage === "ok" ? "bg-accent" : "bg-warning"}`}
          style={{ width: `${Math.min(100, (active / limit) * 100)}%` }}
        />
      </div>
      <p className="mt-2 text-xs text-muted">
        {text}{" "}
        {usage !== "ok" && contact && (
          <a href={contact} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
            Cambiar de tramo
          </a>
        )}
      </p>
    </section>
  );
}

function ArchivedList({ students }: { students: Student[] }) {
  if (students.length === 0) return null;
  return (
    <details className="mt-6 rounded-2xl border border-border bg-surface p-4">
      <summary className="cursor-pointer text-sm font-medium">Archivadas ({students.length})</summary>
      <ul className="mt-3 divide-y divide-border">
        {students.map((s) => (
          <li key={s.id}>
            <Link href={`/coach/students/${s.id}`} className="block py-2 text-sm text-muted hover:text-foreground">
              {s.name}
            </Link>
          </li>
        ))}
      </ul>
    </details>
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
    const [students, settings, subscription] = await Promise.all([
      repository.listStudents(),
      repository.getCoachSettings(),
      repository.getMySubscription(),
    ]);
    return { active: students.filter((s) => !s.archived), archived: students.filter((s) => s.archived), settings, subscription };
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
          {({ active, archived, settings, subscription }) => (
            <>
              <UsageCard active={active.length} subscription={subscription} />
              <StudentsList students={active} />
              <ArchivedList students={archived} />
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
