"use client";

import { useState, type FormEvent } from "react";
import {
  CERTIFICATE_TYPES,
  certificateExpired,
  healthStatus,
  isComplete,
  PARQ_QUESTIONS,
  positiveAnswers,
  type HealthRecord,
  type HealthStatus,
  type ParqAnswers,
  type StudentHealth,
} from "@/domain/health";
import { todayIso } from "@/domain/membership";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";
import { QueryView } from "./QueryView";
import { errorMessage, Field, inputClass, Notice, PrimaryButton, SecondaryButton } from "./ui";

const BADGES: Record<HealthStatus, { label: string; tone: string }> = {
  missing: { label: "Sin completar", tone: "bg-surface-2 text-muted" },
  "needs-certificate": { label: "Falta apto médico", tone: "bg-danger/15 text-danger" },
  expired: { label: "Apto vencido", tone: "bg-warning/15 text-warning" },
  ok: { label: "Completa", tone: "bg-success/15 text-success" },
};

function longDate(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

function OpenCertificate({ filePath }: { filePath: string }) {
  const [error, setError] = useState("");
  async function open() {
    setError("");
    // Opened before the request so the browser does not block it as a popup.
    const tab = window.open("", "_blank");
    try {
      const url = await repository.getCertificateUrl(filePath);
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      }
    } catch (err) {
      tab?.close();
      setError(errorMessage(err));
    }
  }
  return (
    <>
      <SecondaryButton onClick={open}>Ver apto</SecondaryButton>
      {error && <Notice kind="error">{error}</Notice>}
    </>
  );
}

function Summary({ health }: { health: StudentHealth }) {
  const { record, certificate } = health;
  if (!record) return <p className="text-sm text-muted">La alumna todavía no completó su ficha.</p>;
  const positives = positiveAnswers(record.answers);
  return (
    <div className="space-y-4 text-sm">
      {positives.length === 0 ? (
        <p>Respondió que no a todas las preguntas.</p>
      ) : (
        <div className="rounded-xl border border-danger/40 bg-danger/10 p-3">
          <p className="font-semibold text-danger">Respondió que sí a:</p>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {positives.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ul>
        </div>
      )}
      <dl className="grid gap-3 sm:grid-cols-3">
        {[
          ["Lesiones o condiciones", record.conditions],
          ["Medicación", record.medication],
          ["Contacto de emergencia", [record.emergencyName, record.emergencyPhone].filter(Boolean).join(" · ")],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-muted">{label}</dt>
            <dd className="whitespace-pre-wrap break-words">{value || "—"}</dd>
          </div>
        ))}
      </dl>
      <CertificateLine health={health} />
      {certificate && <OpenCertificate filePath={certificate.filePath} />}
      <p className="text-xs text-muted">Actualizada el {longDate(record.updatedAt)}.</p>
    </div>
  );
}

function CertificateLine({ health: { certificate } }: { health: StudentHealth }) {
  if (!certificate) return <p className="text-sm text-muted">Sin apto médico cargado.</p>;
  const expired = certificateExpired(certificate.issuedOn);
  return (
    <p className="text-sm">
      Apto médico del {longDate(certificate.issuedOn)}
      {expired && <span className="text-warning"> · vencido (dura un año)</span>}
    </p>
  );
}

function RecordForm({ initial, onSaved, onCancel }: { initial: HealthRecord | null; onSaved: () => void; onCancel?: () => void }) {
  const [answers, setAnswers] = useState<ParqAnswers>(initial?.answers ?? {});
  const [conditions, setConditions] = useState(initial?.conditions ?? "");
  const [medication, setMedication] = useState(initial?.medication ?? "");
  const [emergencyName, setEmergencyName] = useState(initial?.emergencyName ?? "");
  const [emergencyPhone, setEmergencyPhone] = useState(initial?.emergencyPhone ?? "");
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!isComplete(answers)) {
      setError("Respondé todas las preguntas.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await repository.saveMyHealthRecord({ answers, conditions, medication, emergencyName, emergencyPhone });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <ul className="divide-y divide-border">
        {PARQ_QUESTIONS.map((q) => (
          <li key={q.id}>
            <fieldset className="flex flex-wrap items-center justify-between gap-2 py-3">
              <legend className="float-left max-w-xl text-sm">{q.text}</legend>
              <div className="flex gap-2">
                {[
                  { label: "Sí", value: true },
                  { label: "No", value: false },
                ].map((o) => (
                  <label
                    key={o.label}
                    className={`cursor-pointer rounded-lg border px-4 py-2 text-sm focus-within:outline focus-within:outline-2 focus-within:outline-accent ${
                      answers[q.id] === o.value ? "border-accent bg-accent font-semibold text-accent-ink" : "border-border hover:bg-surface-2"
                    }`}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      required
                      checked={answers[q.id] === o.value}
                      onChange={() => setAnswers((a) => ({ ...a, [q.id]: o.value }))}
                      className="sr-only"
                    />
                    {o.label}
                  </label>
                ))}
              </div>
            </fieldset>
          </li>
        ))}
      </ul>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Lesiones, operaciones o condiciones">
          <textarea value={conditions} onChange={(e) => setConditions(e.target.value)} maxLength={1000} rows={3} className={inputClass} />
        </Field>
        <Field label="Medicación que tomás">
          <textarea value={medication} onChange={(e) => setMedication(e.target.value)} maxLength={1000} rows={3} className={inputClass} />
        </Field>
        <Field label="Contacto de emergencia">
          <input value={emergencyName} onChange={(e) => setEmergencyName(e.target.value)} maxLength={80} className={inputClass} />
        </Field>
        <Field label="Teléfono del contacto">
          <input type="tel" value={emergencyPhone} onChange={(e) => setEmergencyPhone(e.target.value)} maxLength={30} className={inputClass} />
        </Field>
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" required checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-5 accent-[var(--accent)]" />
        <span>Mis respuestas son verdaderas y acepto que mi entrenador vea estos datos de salud para adaptar mi entrenamiento.</span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <PrimaryButton type="submit" disabled={saving}>
          {saving ? "Guardando…" : "Guardar ficha"}
        </PrimaryButton>
        {onCancel && <SecondaryButton onClick={onCancel}>Cancelar</SecondaryButton>}
        {error && <Notice kind="error">{error}</Notice>}
      </div>
    </form>
  );
}

function CertificateForm({ onSaved }: { onSaved: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [issuedOn, setIssuedOn] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file) return;
    setSaving(true);
    setError("");
    try {
      await repository.uploadMyCertificate(file, issuedOn);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
      <Field label="Archivo (PDF o foto, hasta 5 MB)">
        <input
          type="file"
          required
          accept={Object.keys(CERTIFICATE_TYPES).join(",")}
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className={inputClass}
        />
      </Field>
      <Field label="Fecha del apto">
        <input type="date" required max={todayIso()} value={issuedOn} onChange={(e) => setIssuedOn(e.target.value)} className={inputClass} />
      </Field>
      <PrimaryButton type="submit" disabled={saving}>
        {saving ? "Subiendo…" : "Subir apto"}
      </PrimaryButton>
      {error && (
        <div className="sm:col-span-3">
          <Notice kind="error">{error}</Notice>
        </div>
      )}
    </form>
  );
}

function StudentHealthEditor({ health, onChanged }: { health: StudentHealth; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  if (!health.record || editing) {
    return (
      <>
        <p className="mb-2 text-sm text-muted">Solo la ven vos y tu entrenador. Si respondés que sí a algo, te vamos a pedir un apto médico.</p>
        <RecordForm initial={health.record} onSaved={onChanged} onCancel={health.record ? () => setEditing(false) : undefined} />
      </>
    );
  }
  const status = healthStatus(health);
  return (
    <div className="space-y-4">
      {status === "needs-certificate" && (
        <p className="text-sm">Por tus respuestas, consultá a tu médico y subí un apto vigente antes de seguir entrenando.</p>
      )}
      {status === "expired" && <p className="text-sm">Tu apto ya tiene más de un año. Subí uno nuevo.</p>}
      <div className="flex flex-wrap items-center gap-3">
        <CertificateLine health={health} />
        {health.certificate && <OpenCertificate filePath={health.certificate.filePath} />}
        <SecondaryButton onClick={() => setEditing(true)}>Editar respuestas</SecondaryButton>
      </div>
      <CertificateForm onSaved={onChanged} />
    </div>
  );
}

/** Health record. The student fills it in; the coach only reads it. */
export function HealthCard({ studentId, mode }: { studentId: string; mode: "student" | "coach" }) {
  const [version, setVersion] = useState(0);
  const state = useQuery(() => repository.getStudentHealth(studentId), `${studentId}:${version}`);
  const badge = state.status === "ready" ? BADGES[healthStatus(state.data)] : null;
  return (
    <section className="mt-4 rounded-2xl border border-border bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-xl font-bold italic">{mode === "student" ? "Mi ficha de salud" : "Ficha de salud"}</h2>
        {badge && <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.tone}`}>{badge.label}</span>}
      </div>
      <QueryView state={state}>
        {(health) =>
          mode === "coach" ? (
            <Summary health={health} />
          ) : (
            <StudentHealthEditor key={version} health={health} onChanged={() => setVersion((v) => v + 1)} />
          )
        }
      </QueryView>
    </section>
  );
}
