/** Trainer branding. Logo files live in public/brand; app icons in src/app. */
export const brand = {
  name: "Santix",
  trainerName: "Lawrie Santiago",
  tagline: "Entrenamiento personalizado, presencial y online",
  logo: { src: "/brand/santix-logo.png", width: 1200, height: 427 },
  mark: { src: "/brand/santix-mark.png", width: 512, height: 508 },
  /** International format without "+" or spaces. Placeholder until the client provides it. */
  whatsappNumber: "5490000000000",
};

export function whatsappLink(message: string): string {
  return `https://wa.me/${brand.whatsappNumber}?text=${encodeURIComponent(message)}`;
}

export function formatArs(amount: number): string {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(amount);
}
