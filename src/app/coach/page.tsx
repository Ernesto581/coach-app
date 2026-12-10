"use client";

import Link from "next/link";
import { Header } from "@/components/Header";
import { MembershipBadge } from "@/components/MembershipBadge";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { membershipStatus } from "@/domain/membership";
import type { Student, User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

function StudentsList({ students }: { students: Student[] }) {
  const statuses = students.filter((s) => s.membershipDueDate).map((s) => membershipStatus(s.membershipDueDate));
  const stats = [
    { label: "Alumnas activas", value: students.length, tone: "" },
    { label: "Por vencer", value: statuses.filter((s) => s === "due-soon").length, tone: "text-warning" },
    { label: "Vencidas", value: statuses.filter((s) => s === "overdue").length, tone: "text-danger" },
  ];
  return (
    <>
      <div className="mt-6 grid grid-cols-3 gap-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-border bg-surface p-4">
            <p className="text-xs text-muted sm:text-sm">{s.label}</p>
            <p className={`mt-1 text-3xl font-semibold ${s.tone}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-2xl font-bold italic">Alumnas</h2>
        {students.length === 0 ? (
          <p className="text-muted">Todavía no tenés alumnas cargadas.</p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
            {students.map((s) => {
              const last = s.progress[s.progress.length - 1];
              return (
                <li key={s.id}>
                  <Link href={`/coach/students/${s.id}`} className="flex flex-wrap items-center justify-between gap-3 p-4 hover:bg-surface-2">
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-sm text-muted">
                        {s.planName ?? "Sin plan"} · {s.goal}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 text-sm">
                      {last && <span className="text-muted">{last.weightKg} kg</span>}
                      {s.membershipDueDate && <MembershipBadge dueDate={s.membershipDueDate} />}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

function CoachHome({ user }: { user: User }) {
  const state = useQuery(() => repository.listStudents(), user.id);
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-4xl font-bold italic">Panel del entrenador</h1>
          <div className="flex gap-2">
            <Link href="/coach/plans" className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-2">
              Planes y precios
            </Link>
            <Link href="/coach/students/new" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
              + Nueva alumna
            </Link>
          </div>
        </div>
        <QueryView state={state}>{(students) => <StudentsList students={students} />}</QueryView>
      </main>
    </>
  );
}

export default function CoachPage() {
  return <RequireRole role="coach">{(user) => <CoachHome user={user} />}</RequireRole>;
}
