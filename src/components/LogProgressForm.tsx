"use client";

import { useState, type FormEvent } from "react";
import { todayIso } from "@/domain/membership";
import { repository } from "@/lib/repository";
import { errorMessage, Field, inputClass, Notice, PrimaryButton } from "./ui";

const parseDecimal = (v: string) => (v.trim() === "" ? undefined : Number(v.replace(",", ".")));

/** Student logs today's weight (and optionally waist). Same date overwrites. */
export function LogProgressForm({ onSaved }: { onSaved: () => void }) {
  const [date, setDate] = useState(todayIso);
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const weightKg = parseDecimal(weight);
    const waistCm = parseDecimal(waist);
    if (!weightKg || weightKg <= 0 || (waistCm !== undefined && !(waistCm > 0))) {
      setError("Revisá los valores ingresados.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await repository.logProgress({ date, weightKg, waistCm });
      setWeight("");
      setWaist("");
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mb-4 grid grid-cols-2 gap-3 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
      <p className="col-span-2 font-display text-xl font-bold italic sm:col-span-4">Registrar mi peso</p>
      <Field label="Fecha">
        <input type="date" value={date} max={todayIso()} onChange={(e) => setDate(e.target.value)} required className={inputClass} />
      </Field>
      <Field label="Peso (kg)">
        <input value={weight} onChange={(e) => setWeight(e.target.value)} inputMode="decimal" required placeholder="Ej: 62,5" className={inputClass} />
      </Field>
      <Field label="Cintura (cm, opcional)">
        <input value={waist} onChange={(e) => setWaist(e.target.value)} inputMode="decimal" className={inputClass} />
      </Field>
      <PrimaryButton type="submit" disabled={saving} className="col-span-2 sm:col-span-1">
        {saving ? "Guardando…" : "Guardar"}
      </PrimaryButton>
      {error && (
        <div className="col-span-2 sm:col-span-4">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
    </form>
  );
}
