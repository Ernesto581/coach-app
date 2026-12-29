"use client";

import { useState } from "react";
import { adherence } from "@/domain/adherence";
import type { Student } from "@/domain/types";
import { AdherenceBadge, adherenceDetail } from "./AdherenceBadge";
import { MembershipBadge } from "./MembershipBadge";
import { ProgressChart } from "./ProgressChart";
import { WorkoutLogger } from "./WorkoutLogger";

function Card({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-border bg-surface p-5 ${className}`}>
      <h2 className="mb-4 font-display text-xl font-bold italic">{title}</h2>
      {children}
    </section>
  );
}

function shortDate(iso: string) {
  const [, m, d] = iso.split("-");
  return `${d}/${m}`;
}

/**
 * Student summary. `mode="student"` lets the signed-in student log sessions;
 * `mode="coach"` is read-only and adds the adherence badge.
 */
export function StudentOverview({
  student,
  mode = "coach",
  onChanged,
}: {
  student: Student;
  mode?: "student" | "coach";
  onChanged?: () => void;
}) {
  const [dayIndex, setDayIndex] = useState(0);
  const [logging, setLogging] = useState(false);
  const first = student.progress[0];
  const last = student.progress[student.progress.length - 1];
  const delta = first && last ? Math.round((last.weightKg - first.weightKg) * 10) / 10 : 0;
  const day = student.routine.days[dayIndex];
  const lastForDay = day ? student.workouts.find((w) => w.dayLabel === day.label) : undefined;
  const stats = adherence(student.workouts);

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title={mode === "student" ? "Mi plan" : "Plan"}>
        <p className="text-lg font-semibold">{student.planName ?? "Sin plan"}</p>
        <p className="mt-1 text-sm text-muted">Objetivo: {student.goal}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {student.membershipDueDate && <MembershipBadge dueDate={student.membershipDueDate} />}
          {mode === "coach" && <AdherenceBadge value={stats} />}
        </div>
        <p className="mt-3 text-xs text-muted">{adherenceDetail(stats)}</p>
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

      <Card title={student.routine.title} className="lg:col-span-2">
        {student.archived && mode === "student" ? (
          <div className="rounded-xl border border-border bg-surface-2 p-4 text-sm">
            <p className="font-semibold">Tu cuenta está pausada</p>
            <p className="mt-1 text-muted">Tu historial sigue guardado. Hablá con tu entrenador para volver a entrenar.</p>
          </div>
        ) : student.routineLocked ? (
          <div className="rounded-xl border border-danger/40 bg-danger/10 p-4 text-sm">
            <p className="font-semibold text-danger">Tu rutina está pausada</p>
            <p className="mt-1 text-muted">La cuota está vencida. Cuando la renueves con tu entrenador, vuelve a aparecer acá.</p>
          </div>
        ) : !day ? (
          <p className="text-sm text-muted">Todavía no hay una rutina asignada.</p>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap gap-2" role="tablist">
              {student.routine.days.map((d, i) => (
                <button
                  key={d.label}
                  role="tab"
                  aria-selected={i === dayIndex}
                  onClick={() => {
                    setDayIndex(i);
                    setLogging(false);
                  }}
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
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="text-muted">{lastForDay ? `Última vez: ${shortDate(lastForDay.date)}` : "Todavía no registrada"}</span>
              {mode === "student" && !logging && (
                <button onClick={() => setLogging(true)} className="rounded-lg bg-accent px-4 py-2 font-semibold text-accent-ink">
                  ✓ Registrar sesión
                </button>
              )}
            </div>
            {mode === "student" && logging && (
              <WorkoutLogger
                key={day.label}
                day={day}
                previous={lastForDay}
                onCancel={() => setLogging(false)}
                onSaved={() => {
                  setLogging(false);
                  onChanged?.();
                }}
              />
            )}
          </>
        )}
      </Card>

      <Card title="Historial">
        {student.workouts.length === 0 ? (
          <p className="text-sm text-muted">Sin sesiones registradas.</p>
        ) : (
          <ul className="space-y-2 text-sm">
            {student.workouts.slice(0, 8).map((w) => {
              const done = w.exercises.filter((e) => e.done).length;
              return (
                <li key={`${w.date}-${w.dayLabel}`} className="flex items-baseline justify-between gap-2">
                  <span>
                    <span className="font-medium">{shortDate(w.date)}</span> · {w.dayLabel}
                    {w.notes && <span className="block text-xs text-muted">“{w.notes}”</span>}
                  </span>
                  {w.exercises.length > 0 && (
                    <span className="whitespace-nowrap text-xs text-muted">
                      {done}/{w.exercises.length}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
