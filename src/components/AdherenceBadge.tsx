import type { Adherence, AdherenceStatus } from "@/domain/adherence";

const styles: Record<AdherenceStatus, string> = {
  "on-track": "bg-success/15 text-success",
  attention: "bg-warning/15 text-warning",
  "at-risk": "bg-danger/15 text-danger",
  "no-data": "bg-surface-2 text-muted",
};

export const adherenceLabel: Record<AdherenceStatus, string> = {
  "on-track": "Al día",
  attention: "Atención",
  "at-risk": "En riesgo",
  "no-data": "Sin registros",
};

export function adherenceDetail(a: Adherence): string {
  if (a.daysSinceLast === null) return "Todavía no registró entrenamientos";
  const last = a.daysSinceLast === 0 ? "entrenó hoy" : a.daysSinceLast === 1 ? "entrenó ayer" : `hace ${a.daysSinceLast} días sin entrenar`;
  return `${last} · ${a.recentSessions} ${a.recentSessions === 1 ? "sesión" : "sesiones"} en 14 días`;
}

export function AdherenceBadge({ value }: { value: Adherence }) {
  return (
    <span title={adherenceDetail(value)} className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[value.status]}`}>
      {adherenceLabel[value.status]}
    </span>
  );
}
