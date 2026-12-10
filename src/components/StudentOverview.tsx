"use client";

import { useState } from "react";
import type { Student } from "@/domain/types";
import { MembershipBadge } from "./MembershipBadge";
import { ProgressChart } from "./ProgressChart";

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>
      <h2 className="mb-4 font-display text-xl font-bold italic">{title}</h2>
      {children}
    </section>
  );
}

export function StudentOverview({ student }: { student: Student }) {
  const [dayIndex, setDayIndex] = useState(0);
  const first = student.progress[0];
  const last = student.progress[student.progress.length - 1];
  const delta = first && last ? Math.round((last.weightKg - first.weightKg) * 10) / 10 : 0;
  const day = student.routine.days[dayIndex] ?? { label: "", focus: "", exercises: [] };

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="Mi plan">
        <p className="text-lg font-semibold">{student.planName ?? "Sin plan"}</p>
        <p className="mt-1 text-sm text-muted">Objetivo: {student.goal}</p>
        {student.membershipDueDate && (
          <div className="mt-4">
            <MembershipBadge dueDate={student.membershipDueDate} />
          </div>
        )}
      </Card>

      <Card title="Progreso" className="lg:col-span-2">
        <div className="mb-3 flex flex-wrap gap-6 text-sm">
          <div>
            <p className="text-muted">Peso actual</p>
            <p className="text-2xl font-semibold">{last?.weightKg ?? "—"} kg</p>
          </div>
          <div>
            <p className="text-muted">Desde el inicio</p>
            <p className={`text-2xl font-semibold ${delta === 0 ? "" : "text-accent"}`}>
              {delta > 0 ? "+" : ""}
              {delta} kg
            </p>
          </div>
          {last?.waistCm !== undefined && first?.waistCm !== undefined && (
            <div>
              <p className="text-muted">Cintura</p>
              <p className="text-2xl font-semibold">
                {last.waistCm} cm <span className="text-sm text-accent">({Math.round((last.waistCm - first.waistCm) * 10) / 10})</span>
              </p>
            </div>
          )}
        </div>
        <ProgressChart entries={student.progress} />
      </Card>

      <Card title={student.routine.title} className="lg:col-span-3">
        <div className="mb-4 flex flex-wrap gap-2" role="tablist">
          {student.routine.days.map((d, i) => (
            <button
              key={d.label}
              role="tab"
              aria-selected={i === dayIndex}
              onClick={() => setDayIndex(i)}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                i === dayIndex ? "bg-accent font-semibold text-accent-ink" : "border border-border hover:bg-surface-2"
              }`}
            >
              {d.label} · {d.focus}
            </button>
          ))}
        </div>
        <ul className="divide-y divide-border">
          {day.exercises.map((ex) => (
            <li key={ex.name} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
              <div>
                <p className="font-medium">{ex.name}</p>
                {ex.notes && <p className="text-xs text-muted">{ex.notes}</p>}
              </div>
              <p className="text-sm text-muted">
                {ex.sets} × {ex.reps}
                {ex.weightKg !== undefined && <span className="ml-2 text-foreground">{ex.weightKg} kg</span>}
              </p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
