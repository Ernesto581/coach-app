/** Trainer branding. Replace with the client's real name, logo and WhatsApp number. */
export const brand = {
  name: "Santiago Coach",
  tagline: "Entrenamiento personalizado, presencial y online",
  logoInitials: "SC",
  /** International format without "+" or spaces. Placeholder until the client provides it. */
  whatsappNumber: "5490000000000",
};

export function whatsappLink(message: string): string {
  return `https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function formatArs(amount: number): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(amount);
}
