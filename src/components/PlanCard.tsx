import type { Plan } from "@/domain/types";
import { formatArs } from "@/config/product";
import { whatsappLink } from "@/domain/space";

export function PlanCard({ plan, whatsapp }: { plan: Plan; whatsapp: string }) {
  const contact = whatsappLink(whatsapp, `Hola! Quiero info sobre el plan ${plan.name}.`);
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
      <h3 className="font-display text-2xl font-bold italic leading-tight">{plan.name}</h3>
      <p className="mt-2 text-2xl font-semibold">
        {price}
        {plan.monthlyPrice ? <span className="text-sm font-normal text-muted"> / mes</span> : null}
      </p>
      <ul className="mt-4 flex-1 space-y-2 text-sm text-muted">
        {plan.features.map((f) => (
          <li key={f} className="flex gap-2">
            <span className="text-accent">✓</span>
            <span>{f}</span>
          </li>
        ))}
      </ul>
      {contact && (
        <a
          href={contact}
          target="_blank"
          rel="noopener noreferrer"
          className={`mt-6 rounded-lg px-4 py-2.5 text-center text-sm font-semibold ${
            plan.highlighted ? "bg-accent text-accent-ink" : "border border-border hover:bg-surface-2"
          }`}
        >
          Consultar por WhatsApp
        </a>
      )}
    </article>
  );
}
