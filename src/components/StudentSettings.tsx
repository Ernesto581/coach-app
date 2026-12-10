"use client";

import { useState, type FormEvent } from "react";
import { renewMembership } from "@/domain/membership";
import type { Plan, Student } from "@/domain/types";
import { repository } from "@/lib/repository";
import { errorMessage, Field, inputClass, Notice, PrimaryButton, SecondaryButton } from "./ui";

/** Coach edits a student's goal, plan and membership due date. */
export function StudentSettings({ student, plans, onSaved }: { student: Student; plans: Plan[]; onSaved: () => void }) {
  const [goal, setGoal] = useState(student.goal);
  const [planId, setPlanId] = useState(student.planId);
  const [dueDate, setDueDate] = useState(student.membershipDueDate);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      await repository.updateStudent(student.id, { goal, planId: planId || null, membershipDueDate: dueDate || null });
      setNotice({ kind: "success", text: "Cambios guardados." });
      onSaved();
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-border bg-surface p-5 sm:grid-cols-3">
      <Field label="Objetivo">
        <input value={goal} onChange={(e) => setGoal(e.target.value)} className={inputClass} />
      </Field>
      <Field label="Plan">
        <select value={planId} onChange={(e) => setPlanId(e.target.value)} className={inputClass}>
          <option value="">Sin plan</option>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Vencimiento de la cuota">
        <div className="flex gap-2">
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
          <SecondaryButton className="mt-1 whitespace-nowrap" onClick={() => setDueDate(renewMembership(dueDate || null))}>
            +1 mes
          </SecondaryButton>
        </div>
      </Field>
      <div className="flex items-center gap-4 sm:col-span-3">
        <PrimaryButton type="submit" disabled={saving}>
          {saving ? "Guardando…" : "Guardar cambios"}
        </PrimaryButton>
        {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
      </div>
    </form>
  );
}
