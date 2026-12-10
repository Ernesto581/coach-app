"use client";

import { Header } from "@/components/Header";
import { RequireRole } from "@/components/RequireRole";
import { StudentOverview } from "@/components/StudentOverview";
import { repository } from "@/lib/repository";

export default function StudentPage() {
  return (
    <RequireRole role="student">
      {(user) => {
        const student = repository.getStudentByUserId(user.id);
        return (
          <>
            <Header userName={user.name} />
            <main className="mx-auto max-w-5xl px-4 py-8">
              <h1 className="mb-6 font-display text-4xl font-bold italic">Hola, {user.name.split(" ")[0]}</h1>
              {student ? <StudentOverview student={student} /> : <p className="text-muted">Tu entrenador todavía no cargó tu plan.</p>}
            </main>
          </>
        );
      }}
    </RequireRole>
  );
}
