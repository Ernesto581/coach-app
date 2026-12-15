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
