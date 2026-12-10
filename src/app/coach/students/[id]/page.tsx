"use client";

import Link from "next/link";
import { use } from "react";
import { Header } from "@/components/Header";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { StudentOverview } from "@/components/StudentOverview";
import type { User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

function StudentDetail({ user, id }: { user: User; id: string }) {
  const state = useQuery(() => repository.getStudent(id), id);
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link href="/coach" className="text-sm text-muted hover:text-foreground">
          ← Volver a alumnas
        </Link>
        <QueryView state={state}>
          {(student) =>
            student ? (
              <>
                <h1 className="mb-6 mt-2 font-display text-4xl font-bold italic">{student.name}</h1>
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
