"use client";

import { useState, type FormEvent } from "react";
import { todayIso } from "@/domain/membership";
import type { RoutineDay, WorkoutLog } from "@/domain/types";
import { repository } from "@/lib/repository";
import { errorMessage, inputClass, Notice, PrimaryButton, SecondaryButton } from "./ui";

interface Row {
  name: string;
  done: boolean;
  weight: string;
}

/** Student marks a routine day as done, adjusting the weights actually used. */
export function WorkoutLogger({
  day,
  previous,
  onSaved,
  onCancel,
}: {
  day: RoutineDay;
  previous?: WorkoutLog;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [date, setDate] = useState(todayIso);
  const [rows, setRows] = useState<Row[]>(() =>
    day.exercises.map((e) => {
      const last = previous?.exercises.find((p) => p.name === e.name)?.weightKg;
      const weight = last ?? e.weightKg;
      return { name: e.name, done: true, weight: weight === undefined ? "" : String(weight) };
    }),
  );
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await repository.logWorkout({
        date,
        dayLabel: day.label,
        notes: notes || undefined,
        exercises: rows.map((r) => {
          const kg = Number(r.weight.replace(",", "."));
          return { name: r.name, done: r.done, weightKg: r.weight.trim() !== "" && kg > 0 ? kg : undefined };
        }),
      });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-3 rounded-xl border border-accent/40 bg-background/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold">Registrar {day.label}</p>
        <input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} required aria-label="Fecha" className={`${inputClass} mt-0 w-auto`} />
      </div>
      <ul className="space-y-2">
        {rows.map((r, i) => (
          <li key={r.name} className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={r.done}
              onChange={(e) => update(i, { done: e.target.checked })}
              aria-label={`Hice ${r.name}`}
              className="size-5 accent-[var(--accent)]"
            />
            <span className={`flex-1 text-sm ${r.done ? "" : "text-muted line-through"}`}>{r.name}</span>
            <input
              value={r.weight}
              onChange={(e) => update(i, { weight: e.target.value })}
              inputMode="decimal"
              placeholder="kg"
              aria-label={`Kilos en ${r.name}`}
              className={`${inputClass} mt-0 w-20`}
            />
          </li>
        ))}
      </ul>
      <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="¿Cómo te sentiste? (opcional)" aria-label="Notas" className={inputClass} />
      <div className="flex items-center gap-3">
        <PrimaryButton type="submit" disabled={saving}>
          {saving ? "Guardando…" : "Guardar sesión"}
        </PrimaryButton>
        <SecondaryButton onClick={onCancel}>Cancelar</SecondaryButton>
        {error && <Notice kind="error">{error}</Notice>}
      </div>
    </form>
  );
}
