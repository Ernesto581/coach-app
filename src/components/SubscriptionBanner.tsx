"use client";

import { useEffect, useState } from "react";
import { product } from "@/config/product";
import { whatsappLink } from "@/domain/space";
import { subscriptionState, type SubscriptionState } from "@/domain/subscription";
import { repository } from "@/lib/repository";

/** Show the trial countdown from this many days left. */
const COUNTDOWN_FROM_DAYS = 7;

function message(state: SubscriptionState): { tone: "info" | "danger"; text: string } | null {
  switch (state.kind) {
    case "trial":
      return state.daysLeft <= COUNTDOWN_FROM_DAYS
        ? { tone: "info", text: `Te ${state.daysLeft === 1 ? "queda 1 día" : `quedan ${state.daysLeft} días`} de prueba.` }
        : null;
    case "trial-ended":
      return { tone: "danger", text: "Tu prueba terminó. Podés ver todo, pero no editar hasta activar tu plan." };
    case "expired":
      return { tone: "danger", text: "Tu suscripción venció. Podés ver todo, pero no editar hasta renovarla." };
    case "canceled":
      return { tone: "danger", text: "Tu suscripción está cancelada. Podés ver todo, pero no editar." };
    case "active":
      return null;
  }
}

/** Trial countdown or read-only notice for the signed-in coach. Renders nothing otherwise. */
export function SubscriptionBanner() {
  const [state, setState] = useState<SubscriptionState | null>(null);
  useEffect(() => {
    repository
      .getMySubscription()
      .then((sub) => setState(sub ? subscriptionState(sub) : null))
      .catch(() => undefined);
  }, []);

  const msg = state && message(state);
  if (!msg) return null;
  const contact = whatsappLink(product.salesWhatsapp, `Hola! Quiero activar mi plan de ${product.name}.`);

  return (
    <div
      role={msg.tone === "danger" ? "alert" : "status"}
      className={`px-4 py-2 text-center text-sm ${msg.tone === "danger" ? "bg-danger/15 text-danger" : "bg-accent/15 text-foreground"}`}
    >
      {msg.text}{" "}
      {contact && (
        <a href={contact} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
          {msg.tone === "danger" ? "Activar ahora" : "Activar plan"}
        </a>
      )}
    </div>
  );
}
