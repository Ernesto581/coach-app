"use client";

import Link from "next/link";
import { use, useState } from "react";
import { Header } from "@/components/Header";
import { HealthCard } from "@/components/HealthCard";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { StudentOverview } from "@/components/StudentOverview";
import { StudentSettings } from "@/components/StudentSettings";
import { errorMessage, Notice, SecondaryButton } from "@/components/ui";
import type { Student, User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

function ArchiveButton({ student, onChanged }: { student: Student; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function toggle() {
    if (
      !student.archived &&
      !window.confirm(`¿Archivar a ${student.name}? Conserva todo su historial, pero no ve su rutina ni registra hasta que la reactives.`)
    )
      return;
    setBusy(true);
    setError("");
    try {
      await repository.setStudentArchived(student.id, !student.archived);
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <>
      <SecondaryButton disabled={busy} onClick={toggle}>
        {student.archived ? "Reactivar" : "Archivar"}
      </SecondaryButton>
      {error && <Notice kind="error">{error}</Notice>}
    </>
  );
}

function StudentDetail({ user, id }: { user: User; id: string }) {
  const [version, setVersion] = useState(0);
  const state = useQuery(
    async () => {
      const [student, plans] = await Promise.all([repository.getStudent(id), repository.listMyPlans()]);
      return { student, plans };
    },
    `${id}:${version}`,
  );
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link href="/coach" className="text-sm text-muted hover:text-foreground">
          ← Volver a alumnas
        </Link>
        <QueryView state={state}>
          {({ student, plans }) =>
            student ? (
              <>
                <div className="mb-6 mt-2 flex flex-wrap items-center justify-between gap-3">
                  <h1 className="font-display text-4xl font-bold italic">{student.name}</h1>
                  <div className="flex flex-wrap items-center gap-2">
                    <ArchiveButton key={version} student={student} onChanged={() => setVersion((v) => v + 1)} />
                    <Link href={`/coach/students/${student.id}/routine`} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
                      Editar rutina
                    </Link>
                  </div>
                </div>
                {student.archived && (
                  <p role="status" className="mb-4 rounded-xl border border-border bg-surface-2 p-3 text-sm">
                    Está archivada: no cuenta en tu tramo y no ve su rutina.
                  </p>
                )}
                <div className="mb-4">
                  <StudentSettings key={version} student={student} plans={plans} onSaved={() => setVersion((v) => v + 1)} />
                </div>
                <StudentOverview student={student} />
                <HealthCard studentId={student.id} mode="coach" />
              </>
            ) : (
              <p className="mt-6 text-muted">No encontramos esa alumna.</p>
            )
          }
        </QueryView>
      </main>
    </>
  );
}

export default function CoachStudentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RequireRole role="coach">{(user) => <StudentDetail user={user} id={id} />}</RequireRole>;
}
