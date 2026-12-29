"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useState, type FormEvent } from "react";
import { ExercisePicker } from "@/components/ExercisePicker";
import { Header } from "@/components/Header";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { errorMessage, inputClass, Notice, PrimaryButton, SecondaryButton } from "@/components/ui";
import type { Exercise, Routine, RoutineDay, Student, User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

/** Form state keeps numbers as strings so inputs can be empty while typing. */
interface ExerciseDraft {
  name: string;
  sets: string;
  reps: string;
  weightKg: string;
  notes: string;
}
interface DayDraft {
  label: string;
  focus: string;
  exercises: ExerciseDraft[];
}

const emptyExercise = (): ExerciseDraft => ({ name: "", sets: "3", reps: "10", weightKg: "", notes: "" });
const emptyDay = (n: number): DayDraft => ({ label: `Día ${n}`, focus: "", exercises: [emptyExercise()] });

function toDraft(day: RoutineDay): DayDraft {
  return {
    label: day.label,
    focus: day.focus,
    exercises: day.exercises.map((e) => ({
      name: e.name,
      sets: String(e.sets),
      reps: e.reps,
      weightKg: e.weightKg === undefined ? "" : String(e.weightKg),
      notes: e.notes ?? "",
    })),
  };
}

function fromDraft(title: string, days: DayDraft[]): Routine {
  return {
    title,
    days: days.map((d) => ({
      label: d.label,
      focus: d.focus,
      exercises: d.exercises
        .filter((e) => e.name.trim())
        .map(
          (e): Exercise => ({
            name: e.name,
            sets: Math.max(1, parseInt(e.sets, 10) || 1),
            reps: e.reps,
            weightKg: e.weightKg.trim() === "" ? undefined : Number(e.weightKg.replace(",", ".")),
            notes: e.notes || undefined,
          }),
        ),
    })),
  };
}

function RoutineEditor({ student }: { student: Student }) {
  const router = useRouter();
  const hasRoutine = student.routine.days.length > 0;
  const [title, setTitle] = useState(hasRoutine ? student.routine.title : "");
  const [days, setDays] = useState<DayDraft[]>(hasRoutine ? student.routine.days.map(toDraft) : [emptyDay(1)]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  /** Day the exercise bank is open for. */
  const [pickerDay, setPickerDay] = useState<number | null>(null);

  const updateDay = (i: number, patch: Partial<DayDraft>) => setDays((ds) => ds.map((d, j) => (j === i ? { ...d, ...patch } : d)));
  const updateExercise = (di: number, ei: number, patch: Partial<ExerciseDraft>) =>
    setDays((ds) =>
      ds.map((d, j) => (j === di ? { ...d, exercises: d.exercises.map((e, k) => (k === ei ? { ...e, ...patch } : e)) } : d)),
    );
  const moveExercise = (di: number, ei: number, delta: number) =>
    setDays((ds) =>
      ds.map((d, j) => {
        if (j !== di) return d;
        const target = ei + delta;
        if (target < 0 || target >= d.exercises.length) return d;
        const exercises = [...d.exercises];
        [exercises[ei], exercises[target]] = [exercises[target], exercises[ei]];
        return { ...d, exercises };
      }),
    );

  /** Fills the first empty row of the day, or adds a new one. */
  const addFromBank = (di: number, name: string) =>
    setDays((ds) =>
      ds.map((d, j) => {
        if (j !== di) return d;
        const empty = d.exercises.findIndex((e) => !e.name.trim());
        if (empty === -1) return { ...d, exercises: [...d.exercises, { ...emptyExercise(), name }] };
        return { ...d, exercises: d.exercises.map((e, k) => (k === empty ? { ...e, name } : e)) };
      }),
    );

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await repository.saveRoutine(student.id, fromDraft(title, days));
      router.push(`/coach/students/${student.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-4">
        <label className="block">
          <span className="text-sm text-muted">Nombre de la rutina</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} required placeholder="Ej: Fuerza — 3 días" className={inputClass} />
        </label>

        {days.map((day, di) => (
          <section key={di} className="rounded-2xl border border-border bg-surface p-4">
            <div className="mb-3 grid gap-2 sm:grid-cols-[10rem_1fr_auto]">
              <input value={day.label} onChange={(e) => updateDay(di, { label: e.target.value })} aria-label="Nombre del día" className={inputClass} />
              <input
                value={day.focus}
                onChange={(e) => updateDay(di, { focus: e.target.value })}
                placeholder="Enfoque (ej: tren inferior)"
                aria-label="Enfoque del día"
                className={inputClass}
              />
              <SecondaryButton className="mt-1 text-danger" onClick={() => setDays((ds) => ds.filter((_, j) => j !== di))} disabled={days.length === 1}>
                Quitar día
              </SecondaryButton>
            </div>

            <div className="space-y-3">
              {day.exercises.map((ex, ei) => (
                <div key={ei} className="grid grid-cols-6 gap-2 rounded-xl bg-background/60 p-3 sm:grid-cols-[1fr_4rem_6rem_5rem_1fr_auto]">
                  <input
                    value={ex.name}
                    onChange={(e) => updateExercise(di, ei, { name: e.target.value })}
                    placeholder="Ejercicio"
                    aria-label="Ejercicio"
                    className={`${inputClass} col-span-6 sm:col-span-1`}
                  />
                  <input
                    value={ex.sets}
                    onChange={(e) => updateExercise(di, ei, { sets: e.target.value })}
                    inputMode="numeric"
                    aria-label="Series"
                    title="Series"
                    className={`${inputClass} col-span-2 sm:col-span-1`}
                  />
                  <input
                    value={ex.reps}
                    onChange={(e) => updateExercise(di, ei, { reps: e.target.value })}
                    placeholder="Reps"
                    aria-label="Repeticiones"
                    className={`${inputClass} col-span-2 sm:col-span-1`}
                  />
                  <input
                    value={ex.weightKg}
                    onChange={(e) => updateExercise(di, ei, { weightKg: e.target.value })}
                    inputMode="decimal"
                    placeholder="kg"
                    aria-label="Peso en kg"
                    className={`${inputClass} col-span-2 sm:col-span-1`}
                  />
                  <input
                    value={ex.notes}
                    onChange={(e) => updateExercise(di, ei, { notes: e.target.value })}
                    placeholder="Notas"
                    aria-label="Notas"
                    className={`${inputClass} col-span-6 sm:col-span-1`}
                  />
                  <div className="col-span-6 mt-1 flex gap-1 sm:col-span-1">
                    <SecondaryButton onClick={() => moveExercise(di, ei, -1)} aria-label="Subir ejercicio">
                      ↑
                    </SecondaryButton>
                    <SecondaryButton onClick={() => moveExercise(di, ei, 1)} aria-label="Bajar ejercicio">
                      ↓
                    </SecondaryButton>
                    <SecondaryButton
                      onClick={() => updateDay(di, { exercises: day.exercises.filter((_, k) => k !== ei) })}
                      aria-label="Quitar ejercicio"
                      className="text-danger"
                    >
                      ✕
                    </SecondaryButton>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <SecondaryButton onClick={() => setPickerDay(di)}>+ Del banco</SecondaryButton>
              <SecondaryButton onClick={() => updateDay(di, { exercises: [...day.exercises, emptyExercise()] })}>+ Fila vacía</SecondaryButton>
            </div>
          </section>
        ))}

        <SecondaryButton onClick={() => setDays((ds) => [...ds, emptyDay(ds.length + 1)])}>+ Agregar día</SecondaryButton>

        <div className="sticky bottom-0 flex items-center gap-4 border-t border-border bg-background/95 py-4 backdrop-blur">
          <PrimaryButton type="submit" disabled={saving}>
            {saving ? "Guardando…" : "Guardar rutina"}
          </PrimaryButton>
          <Link href={`/coach/students/${student.id}`} className="text-sm text-muted hover:text-foreground">
            Cancelar
          </Link>
          {error && <Notice kind="error">{error}</Notice>}
        </div>
      </form>
      {pickerDay !== null && (
        <ExercisePicker
          dayLabel={days[pickerDay].label}
          onPick={(name) => addFromBank(pickerDay, name)}
          onClose={() => setPickerDay(null)}
        />
      )}
    </>
  );
}

function RoutinePage({ user, id }: { user: User; id: string }) {
  const state = useQuery(() => repository.getStudent(id), id);
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link href={`/coach/students/${id}`} className="text-sm text-muted hover:text-foreground">
          ← Volver a la alumna
        </Link>
        <QueryView state={state}>
          {(student) =>
            student ? (
              <>
                <h1 className="mb-6 mt-2 font-display text-4xl font-bold italic">Rutina de {student.name.split(" ")[0]}</h1>
                <RoutineEditor student={student} />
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

export default function RoutineEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RequireRole role="coach">{(user) => <RoutinePage user={user} id={id} />}</RequireRole>;
}
