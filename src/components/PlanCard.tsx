import type { Plan } from "@/domain/types";
import { formatArs, whatsappLink } from "@/config/brand";

export function PlanCard({ plan }: { plan: Plan }) {
  const price =
    plan.monthlyPrice === null ? plan.priceLabel ?? "Consultar" : plan.monthlyPrice === 0 ? "$0" : formatArs(plan.monthlyPrice);
  return (
    <article
      className={`flex flex-col rounded-2xl border p-6 ${
        plan.highlighted ? "border-accent bg-surface-2" : "border-border bg-surface"
      }`}
    >
      {plan.highlighted && (
        <span className="mb-3 w-fit rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-ink">
          Más elegido
        </span>
      )}
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl font-bold italic">{plan.name}</h3>
        <p className="whitespace-nowrap font-semibold">
          {price}
          {plan.monthlyPrice ? <span className="text-sm font-normal text-muted"> / mes</span> : null}
        </p>
      </div>
      <ul className="mt-4 flex-1 space-y-2 text-sm text-muted">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2">
            <span className="text-accent">✓</span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
      <a
        href={whatsappLink(`Hola! Quiero info sobre el plan ${plan.name}.`)}
        target="_blank"
        rel="noopener noreferrer"
        className={`mt-6 rounded-lg px-4 py-2.5 text-center text-sm font-semibold ${
          plan.highlighted ? "bg-accent text-accent-ink" : "border border-border hover:bg-surface-2"
        }`}
      >
        Consultar por WhatsApp
      </a>
    </article>
  );
}
