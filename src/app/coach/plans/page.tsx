"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { PlanInput } from "@/application/ports";
import { Header } from "@/components/Header";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { errorMessage, Field, inputClass, Notice, PrimaryButton } from "@/components/ui";
import type { Plan, User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

function PlanForm({ plan, nextOrder, onSaved }: { plan?: Plan; nextOrder: number; onSaved: () => void }) {
  const [name, setName] = useState(plan?.name ?? "");
  const [price, setPrice] = useState(plan?.monthlyPrice == null ? "" : String(plan.monthlyPrice));
  const [priceLabel, setPriceLabel] = useState(plan?.priceLabel ?? "");
  const [features, setFeatures] = useState((plan?.features ?? []).join("\n"));
  const [highlighted, setHighlighted] = useState(plan?.highlighted ?? false);
  const [active, setActive] = useState(plan?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: "error" | "success"; text: string } | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    const digits = price.replace(/[^\d]/g, "");
    const input: PlanInput = {
      id: plan?.id,
      name,
      monthlyPrice: digits === "" ? null : Number(digits),
      priceLabel: priceLabel || undefined,
      features: features.split("\n"),
      highlighted,
      active,
      sortOrder: plan?.sortOrder ?? nextOrder,
    };
    try {
      await repository.savePlan(input);
      setNotice({ kind: "success", text: "Guardado." });
      onSaved();
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className={`grid gap-3 rounded-2xl border p-5 sm:grid-cols-2 ${active ? "border-border bg-surface" : "border-dashed border-border opacity-70"}`}>
      <Field label="Nombre del plan">
        <input value={name} onChange={(e) => setName(e.target.value)} required className={inputClass} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Precio por mes ($)" hint="Vacío = a consultar">
          <input value={price} onChange={(e) => setPrice(e.target.value)} inputMode="numeric" className={inputClass} />
        </Field>
        <Field label="Texto si no hay precio">
          <input value={priceLabel} onChange={(e) => setPriceLabel(e.target.value)} placeholder="Consultar" className={inputClass} />
        </Field>
      </div>
      <Field label="Qué incluye (uno por línea)">
        <textarea value={features} onChange={(e) => setFeatures(e.target.value)} rows={4} className={inputClass} />
      </Field>
      <div className="flex flex-col justify-between gap-3">
        <div className="space-y-2 pt-6 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={highlighted} onChange={(e) => setHighlighted(e.target.checked)} className="accent-[var(--accent)]" />
            Destacar como &quot;Más elegido&quot;
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} className="accent-[var(--accent)]" />
            Mostrar en la página pública
          </label>
        </div>
        <div className="flex items-center gap-3">
          <PrimaryButton type="submit" disabled={saving}>
            {saving ? "Guardando…" : plan ? "Guardar" : "Crear plan"}
          </PrimaryButton>
          {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
        </div>
      </div>
    </form>
  );
}

function PlansPage({ user }: { user: User }) {
  const [version, setVersion] = useState(0);
  const state = useQuery(() => repository.listMyPlans(), String(version));
  const reload = () => setVersion((v) => v + 1);
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-4xl px-4 py-8">
        <Link href="/coach" className="text-sm text-muted hover:text-foreground">
          ← Volver al panel
        </Link>
        <h1 className="mt-2 font-display text-4xl font-bold italic">Planes y precios</h1>
        <p className="mb-6 mt-1 text-sm text-muted">Lo que cambies acá aparece en la página pública en menos de un minuto.</p>
        <QueryView state={state}>
          {(plans) => (
            <div className="space-y-4">
              {plans.map((p) => (
                <PlanForm key={`${p.id}:${version}`} plan={p} nextOrder={plans.length + 1} onSaved={reload} />
              ))}
              <h2 className="pt-4 font-display text-2xl font-bold italic">Nuevo plan</h2>
              <PlanForm key={`new:${version}`} nextOrder={plans.length + 1} onSaved={reload} />
            </div>
          )}
        </QueryView>
      </main>
    </>
  );
}

export default function CoachPlansPage() {
  return <RequireRole role="coach">{(user) => <PlansPage user={user} />}</RequireRole>;
}
