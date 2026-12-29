import type { StudentLimit } from "@/domain/studentLimit";

export interface PriceTier {
  /** Active students included; one of STUDENT_LIMITS (`null` = unlimited). */
  limit: StudentLimit;
  /** Monthly price in ARS. `null` shows "A consultar". */
  monthlyPrice: number | null;
  highlighted?: boolean;
}

/** Tiers on the landing page. Every tier includes every feature. Set the prices here. */
export const priceTiers: PriceTier[] = [
  { limit: 10, monthlyPrice: null },
  { limit: 25, monthlyPrice: null, highlighted: true },
  { limit: 50, monthlyPrice: null },
  { limit: null, monthlyPrice: null },
];

export function tierLabel(limit: number | null): string {
  return limit === null ? "Más de 50 alumnas" : `Hasta ${limit} alumnas`;
}

/** The product sold to trainers. Placeholder name until the final brand is chosen. */
export const product = {
  name: "Entreno",
  tagline: "La app para tus alumnas, con tu marca",
  trialDays: 14,
  /** Where trainers write to activate or renew. Digits only; empty until set. */
  salesWhatsapp: "",
};

export function formatArs(amount: number): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(amount);
}
