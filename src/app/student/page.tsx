"use client";

import { Header } from "@/components/Header";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { StudentOverview } from "@/components/StudentOverview";
import type { User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

function StudentHome({ user }: { user: User }) {
  const state = useQuery(() => repository.getMyStudent(), user.id);
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="mb-6 font-display text-4xl font-bold italic">Hola, {user.name.split(" ")[0]}</h1>
        <QueryView state={state}>
          {(student) =>
            student ? <StudentOverview student={student} /> : <p className="text-muted">Tu entrenador todavía no cargó tu plan.</p>
          }
        </QueryView>
      </main>
    </>
  );
}

export default function StudentPage() {
  return <RequireRole role="student">{(user) => <StudentHome user={user} />}</RequireRole>;
}
