"use client";

import { useEffect, useRef, useState } from "react";
import {
  BUILT_IN_EXERCISES,
  hasExercise,
  isValidExerciseName,
  MUSCLE_GROUPS,
  searchExercises,
  type BankExercise,
  type MuscleGroup,
} from "@/domain/exerciseBank";
import { repository } from "@/lib/repository";
import { errorMessage, inputClass, Notice, PrimaryButton, SecondaryButton } from "./ui";

const GROUPS = Object.entries(MUSCLE_GROUPS) as [MuscleGroup, string][];

/** Dialog to add exercises from the bank to a routine day. Stays open to add several. */
export function ExercisePicker({ dayLabel, onPick, onClose }: { dayLabel: string; onPick: (name: string) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [own, setOwn] = useState<BankExercise[]>([]);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<MuscleGroup | null>(null);
  const [newGroup, setNewGroup] = useState<MuscleGroup>("legs");
  const [added, setAdded] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    dialog.current?.showModal();
    repository
      .listMyExercises()
      .then(setOwn)
      .catch(() => setError("No pudimos cargar tus ejercicios propios."));
  }, []);

  const all = [...own, ...BUILT_IN_EXERCISES];
  const results = searchExercises(all, query, group);
  const canCreate = isValidExerciseName(query) && !hasExercise(all, query);

  function pick(name: string) {
    onPick(name);
    setAdded((a) => [...a, name]);
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const create = () =>
    run(async () => {
      const exercise = await repository.addMyExercise(query.trim(), group ?? newGroup);
      setOwn((o) => [...o, exercise]);
      setQuery("");
      pick(exercise.name);
    });

  const remove = (id: string) =>
    run(async () => {
      await repository.deleteMyExercise(id);
      setOwn((o) => o.filter((e) => e.id !== id));
    });

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="picker-title"
      className="m-auto h-[min(44rem,90dvh)] w-[min(36rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border bg-surface p-0 text-foreground backdrop:bg-black/70"
    >
      <div className="flex h-full flex-col">
        <div className="space-y-3 border-b border-border p-4">
          <h2 id="picker-title" className="font-display text-2xl font-bold italic">
            Banco de ejercicios · {dayLabel}
          </h2>
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar o escribir uno nuevo"
            aria-label="Buscar ejercicio"
            maxLength={80}
            className={inputClass}
          />
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[[null, "Todos"] as const, ...GROUPS].map(([id, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={group === id}
                onClick={() => setGroup(id)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${
                  group === id ? "bg-accent font-semibold text-accent-ink" : "border border-border hover:bg-surface-2"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <ul className="flex-1 divide-y divide-border overflow-y-auto px-4">
          {results.map((e) => {
            const times = added.filter((n) => n === e.name).length;
            return (
              <li key={e.id ?? e.name} className="flex items-center gap-2">
                <button type="button" onClick={() => pick(e.name)} className="flex flex-1 items-center justify-between gap-3 py-3 text-left hover:text-accent">
                  <span>
                    {e.name}
                    <span className="block text-xs text-muted">
                      {MUSCLE_GROUPS[e.group]}
                      {e.id && " · Tuyo"}
                    </span>
                  </span>
                  <span className={`shrink-0 text-sm ${times > 0 ? "text-success" : "text-muted"}`}>{times > 0 ? "✓ Agregado" : "+ Agregar"}</span>
                </button>
                {e.id && (
                  <SecondaryButton disabled={busy} onClick={() => remove(e.id!)} aria-label={`Borrar ${e.name} de tu banco`} className="text-danger">
                    ✕
                  </SecondaryButton>
                )}
              </li>
            );
          })}
          {results.length === 0 && <li className="py-6 text-center text-sm text-muted">No hay ejercicios con esa búsqueda.</li>}
          {canCreate && (
            <li className="flex flex-wrap items-center gap-2 py-4">
              <span className="w-full text-sm">
                ¿No está? Guardá <strong>“{query.trim()}”</strong> en tu banco:
              </span>
              {group === null && (
                <select
                  value={newGroup}
                  onChange={(e) => setNewGroup(e.target.value as MuscleGroup)}
                  aria-label="Grupo del ejercicio nuevo"
                  className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
                >
                  {GROUPS.map(([id, label]) => (
                    <option key={id} value={id}>
                      {label}
                    </option>
                  ))}
                </select>
              )}
              <SecondaryButton disabled={busy} onClick={create}>
                Guardar y agregar
              </SecondaryButton>
            </li>
          )}
        </ul>

        <div className="flex items-center justify-between gap-3 border-t border-border p-4">
          {error ? (
            <Notice kind="error">{error}</Notice>
          ) : (
            <p role="status" className="text-sm text-muted">
              {added.length === 0 ? "Tocá un ejercicio para agregarlo." : `${added.length} ${added.length === 1 ? "agregado" : "agregados"}`}
            </p>
          )}
          <PrimaryButton type="button" onClick={() => dialog.current?.close()}>
            Listo
          </PrimaryButton>
        </div>
      </div>
    </dialog>
  );
}
