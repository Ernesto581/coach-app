"use client";

import Link from "next/link";
import { useState } from "react";
import type { AdminCoachRow } from "@/application/ports";
import { Header } from "@/components/Header";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { errorMessage, Notice, SecondaryButton } from "@/components/ui";
import { tierLabel } from "@/config/product";
import { STUDENT_LIMITS, studentUsage } from "@/domain/studentLimit";
import { subscriptionState, type SubscriptionState } from "@/domain/subscription";
import type { User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

type Kind = SubscriptionState["kind"] | "none";

const LABELS: Record<Kind, string> = {
  trial: "En prueba",
  "trial-ended": "Prueba vencida",
  active: "Pagando",
  expired: "Pago vencido",
  canceled: "Cancelado",
  none: "Sin suscripción",
};

const TONES: Record<Kind, string> = {
  trial: "bg-accent/15 text-accent",
  "trial-ended": "bg-warning/15 text-warning",
  active: "bg-success/15 text-success",
  expired: "bg-danger/15 text-danger",
  canceled: "bg-surface-2 text-muted",
  none: "bg-surface-2 text-muted",
};

/** Who needs attention first. */
const ORDER: Record<Kind, number> = { "trial-ended": 0, expired: 1, trial: 2, active: 3, canceled: 4, none: 5 };

function stateOf(row: AdminCoachRow): SubscriptionState | null {
  return row.subscription ? subscriptionState(row.subscription) : null;
}

function stateDetail(state: SubscriptionState | null): string {
  if (!state) return "";
  if (state.kind === "trial") return `${state.daysLeft} ${state.daysLeft === 1 ? "día" : "días"} de prueba`;
  if (state.kind === "active") return state.daysLeft === null ? "sin vencimiento" : `vence en ${state.daysLeft} días`;
  return "";
}

function shortDate(iso?: string) {
  if (!iso) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}/${m}/${y.slice(2)}`;
}

function Stat({ label, value, tone = "" }: { label: string; value: number; tone?: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs text-muted sm:text-sm">{label}</p>
      <p className={`mt-1 text-3xl font-semibold ${tone}`}>{value}</p>
    </div>
  );
}

function CoachRow({ row, onChanged }: { row: AdminCoachRow; onChanged: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const state = stateOf(row);
  const kind: Kind = state?.kind ?? "none";

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium">
            {row.displayName}{" "}
            <Link href={`/${row.slug}`} target="_blank" className="text-sm font-normal text-muted hover:text-foreground">
              /{row.slug} ↗
            </Link>
          </p>
          <p className="text-sm text-muted">
            {row.coachName} · {row.email}
          </p>
          <p className="mt-1 text-xs text-muted">
            Alta {shortDate(row.createdAt)} · {row.students} {row.students === 1 ? "alumna activa" : "alumnas activas"} · {row.activeStudents} entrenaron
            en 14 días · último entreno {shortDate(row.lastWorkout)}
          </p>
        </div>
        <div className="text-right">
          <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONES[kind]}`}>{LABELS[kind]}</span>
          <p className="mt-1 text-xs text-muted">{stateDetail(state)}</p>
        </div>
      </div>
      {row.subscription && (
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label={`Tramo de ${row.displayName}`}
            value={row.subscription.studentLimit ?? ""}
            disabled={busy}
            onChange={(e) => {
              const limit = e.target.value === "" ? null : Number(e.target.value);
              run(() => repository.adminSetStudentLimit(row.coachId, limit));
            }}
            className={`rounded-lg border bg-background px-3 py-2 text-sm ${
              studentUsage(row.students, row.subscription.studentLimit) === "ok" ? "border-border" : "border-warning"
            }`}
          >
            {STUDENT_LIMITS.map((limit) => (
              <option key={limit ?? "unlimited"} value={limit ?? ""}>
                {tierLabel(limit)}
              </option>
            ))}
          </select>
          <SecondaryButton disabled={busy} onClick={() => run(() => repository.adminRecordPayment(row.coachId, 1))}>
            Registrar pago (1 mes)
          </SecondaryButton>
          {row.subscription.status !== "active" && (
            <SecondaryButton disabled={busy} onClick={() => run(() => repository.adminExtendTrial(row.coachId, 7))}>
              +7 días de prueba
            </SecondaryButton>
          )}
          {row.subscription.status !== "canceled" && (
            <SecondaryButton
              disabled={busy}
              onClick={() => {
                if (window.confirm(`¿Cancelar la suscripción de ${row.displayName}?`)) {
                  run(() => repository.adminCancelSubscription(row.coachId));
                }
              }}
            >
              Cancelar
            </SecondaryButton>
          )}
          {error && <Notice kind="error">{error}</Notice>}
        </div>
      )}
    </li>
  );
}

function Overview({ rows, onChanged }: { rows: AdminCoachRow[]; onChanged: () => void }) {
  const kinds = rows.map((r): Kind => stateOf(r)?.kind ?? "none");
  const count = (k: Kind) => kinds.filter((x) => x === k).length;
  const sorted = [...rows].sort(
    (a, b) => ORDER[stateOf(a)?.kind ?? "none"] - ORDER[stateOf(b)?.kind ?? "none"] || b.createdAt.localeCompare(a.createdAt),
  );

  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <Stat label="Entrenadores" value={rows.length} />
        <Stat label="Pagando" value={count("active")} tone="text-success" />
        <Stat label="En prueba" value={count("trial")} tone="text-accent" />
        <Stat label="Prueba vencida" value={count("trial-ended")} tone="text-warning" />
        <Stat label="Pago vencido" value={count("expired")} tone="text-danger" />
      </div>
      <p className="mt-3 text-sm text-muted">
        {rows.reduce((n, r) => n + r.students, 0)} alumnas activas en total. Primero aparecen los que necesitan seguimiento.
      </p>
      {sorted.length === 0 ? (
        <p className="mt-6 text-muted">Todavía no hay entrenadores registrados.</p>
      ) : (
        <ul className="mt-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {sorted.map((row) => (
            <CoachRow key={row.coachId} row={row} onChanged={onChanged} />
          ))}
        </ul>
      )}
    </>
  );
}

function AdminHome({ user }: { user: User }) {
  const [version, setVersion] = useState(0);
  const state = useQuery(() => repository.adminOverview(), `${user.id}-${version}`);
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="font-display text-4xl font-bold italic">Clientes</h1>
        <p className="mt-1 text-sm text-muted">
          Hasta tener cobro online, los pagos se registran a mano acá (transferencia, efectivo).
        </p>
        <QueryView state={state}>{(rows) => <Overview rows={rows} onChanged={() => setVersion((v) => v + 1)} />}</QueryView>
      </main>
    </>
  );
}

export default function AdminPage() {
  return <RequireRole role="admin">{(user) => <AdminHome user={user} />}</RequireRole>;
}
