"use client";

import Link from "next/link";
import { use, useState } from "react";
import { Header } from "@/components/Header";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { StudentOverview } from "@/components/StudentOverview";
import { StudentSettings } from "@/components/StudentSettings";
import type { User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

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
                  <Link href={`/coach/students/${student.id}/routine`} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
                    Editar rutina
                  </Link>
                </div>
                <div className="mb-4">
                  <StudentSettings key={version} student={student} plans={plans} onSaved={() => setVersion((v) => v + 1)} />
                </div>
                <StudentOverview student={student} />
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
