"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Header } from "@/components/Header";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { errorMessage, Field, inputClass, Notice, PrimaryButton, SecondaryButton } from "@/components/ui";
import { renewMembership } from "@/domain/membership";
import type { Plan, User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

/** Readable temporary password: no ambiguous characters. */
function generatePassword(): string {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
}

interface Created {
  studentId: string;
  email: string;
  password: string;
  name: string;
}

function NewStudentForm({ plans }: { plans: Plan[] }) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState(generatePassword);
  const [goal, setGoal] = useState("");
  const [planId, setPlanId] = useState(plans.find((p) => p.active !== false)?.id ?? "");
  const [dueDate, setDueDate] = useState(() => renewMembership(null));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<Created | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const studentId = await repository.createStudent({
        email,
        password,
        fullName,
        goal,
        planId: planId || null,
        membershipDueDate: dueDate || null,
      });
      setCreated({ studentId, email: email.trim().toLowerCase(), password, name: fullName });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (created) {
    const message = `Hola ${created.name.split(" ")[0]}! Ya tenés tu acceso.\nEmail: ${created.email}\nContraseña: ${created.password}`;
    return (
      <div className="space-y-4 rounded-2xl border border-accent bg-surface p-6">
        <h2 className="font-display text-2xl font-bold italic">¡Alumna creada!</h2>
        <p className="text-sm text-muted">Pasale estos datos. La contraseña no se vuelve a mostrar.</p>
        <pre className="whitespace-pre-wrap rounded-lg bg-background p-4 text-sm">{message}</pre>
        <div className="flex flex-wrap gap-3">
          <SecondaryButton onClick={() => navigator.clipboard?.writeText(message)}>Copiar</SecondaryButton>
          <Link href={`/coach/students/${created.studentId}/routine`} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
            Armar su rutina
          </Link>
          <Link href="/coach" className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-surface-2">
            Volver
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-4 rounded-2xl border border-border bg-surface p-6 sm:grid-cols-2">
      <Field label="Nombre y apellido">
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} required className={inputClass} />
      </Field>
      <Field label="Email">
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoCapitalize="none" className={inputClass} />
      </Field>
      <Field label="Contraseña inicial" hint="Generada al azar. Podés cambiarla.">
        <div className="flex gap-2">
          <input value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} className={inputClass} />
          <SecondaryButton className="mt-1" onClick={() => setPassword(generatePassword())} aria-label="Generar otra contraseña">
            ↻
          </SecondaryButton>
        </div>
      </Field>
      <Field label="Objetivo">
        <input value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Ej: bajar grasa, correr 10 km" className={inputClass} />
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
        <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
      </Field>
      <div className="flex items-center gap-4 sm:col-span-2">
        <PrimaryButton type="submit" disabled={saving}>
          {saving ? "Creando…" : "Crear alumna"}
        </PrimaryButton>
        {error && <Notice kind="error">{error}</Notice>}
      </div>
    </form>
  );
}

function NewStudent({ user }: { user: User }) {
  const plans = useQuery(() => repository.listMyPlans(), "plans");
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link href="/coach" className="text-sm text-muted hover:text-foreground">
          ← Volver a alumnas
        </Link>
        <h1 className="mb-6 mt-2 font-display text-4xl font-bold italic">Nueva alumna</h1>
        <QueryView state={plans}>{(data) => <NewStudentForm plans={data} />}</QueryView>
      </main>
    </>
  );
}

export default function NewStudentPage() {
  return <RequireRole role="coach">{(user) => <NewStudent user={user} />}</RequireRole>;
}
