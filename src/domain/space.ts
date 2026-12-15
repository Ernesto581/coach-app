/** A trainer's branded space: what their students and visitors see. */
export interface Space {
  coachId: string;
  slug: string;
  displayName: string;
  trainerName: string;
  tagline: string;
  /** International format, digits only. Empty when not set. */
  whatsapp: string;
  /** Lowercase #rrggbb. */
  accentColor: string;
  logoUrl?: string;
}

export const SLUG_MIN = 3;
export const SLUG_MAX = 40;

/** Paths used by the app itself; a space can never take them. */
export const RESERVED_SLUGS = new Set([
  "admin", "api", "app", "coach", "help", "login", "logout", "pricing", "signup", "student", "support", "www",
]);

export type SlugError = "length" | "format" | "reserved";

export function slugError(slug: string): SlugError | null {
  if (slug.length < SLUG_MIN || slug.length > SLUG_MAX) return "length";
  if (!/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])$/.test(slug)) return "format";
  if (RESERVED_SLUGS.has(slug)) return "reserved";
  return null;
}

export function slugify(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, SLUG_MAX)
    .replace(/-+$/g, "");
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

const DARK_INK = "#121519";
const LIGHT_INK = "#ffffff";

/** Text color for content placed on the accent, whichever gives more contrast. */
export function accentInk(accent: string): string {
  const l = luminance(accent);
  const onDark = (l + 0.05) / (luminance(DARK_INK) + 0.05);
  const onLight = 1.05 / (l + 0.05);
  return onDark >= onLight ? DARK_INK : LIGHT_INK;
}

export function whatsappLink(number: string, message: string): string | null {
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}

/** Fields a coach can edit on their space. Limits match the database checks. */
export type SpaceUpdate = Pick<Space, "displayName" | "trainerName" | "tagline" | "whatsapp" | "accentColor">;

export type SpaceUpdateErrors = Partial<Record<keyof SpaceUpdate, "length" | "format">>;

export function spaceUpdateErrors(u: SpaceUpdate): SpaceUpdateErrors {
  const errors: SpaceUpdateErrors = {};
  const name = u.displayName.trim();
  if (name.length < 2 || name.length > 60) errors.displayName = "length";
  if (u.trainerName.trim().length > 80) errors.trainerName = "length";
  if (u.tagline.trim().length > 160) errors.tagline = "length";
  if (!/^[0-9]{0,15}$/.test(u.whatsapp)) errors.whatsapp = "format";
  if (!/^#[0-9a-f]{6}$/.test(u.accentColor)) errors.accentColor = "format";
  return errors;
}

export function normalizeWhatsapp(input: string): string {
  return input.replace(/\D/g, "");
}

export const LOGO_MAX_BYTES = 2 * 1024 * 1024;
export const LOGO_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };
