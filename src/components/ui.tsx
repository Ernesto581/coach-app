import { RepositoryError } from "@/application/ports";

export const inputClass =
  "mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 outline-none focus:border-accent disabled:opacity-60";

export function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block text-sm">
      <span className="text-muted">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function PrimaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={`rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink disabled:opacity-60 ${props.className ?? ""}`}
    />
  );
}

export function SecondaryButton(props: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg border border-border px-3 py-2 text-sm hover:bg-surface-2 disabled:opacity-60 ${props.className ?? ""}`}
    />
  );
}

export function Notice({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  return (
    <p role={kind === "error" ? "alert" : "status"} className={`text-sm ${kind === "error" ? "text-danger" : "text-success"}`}>
      {children}
    </p>
  );
}

const MESSAGES: Record<string, string> = {
  email_taken: "Ya existe una cuenta con ese email.",
  invalid_brand: "Revisá los datos de tu marca.",
  invalid_logo: "El logo tiene que ser PNG, JPG o WebP y pesar menos de 2 MB.",
  invalid_certificate: "El apto tiene que ser PDF, PNG, JPG o WebP y pesar menos de 5 MB.",
  invalid_exercise: "El nombre tiene que tener entre 2 y 80 caracteres.",
  exercise_exists: "Ese ejercicio ya está en tu banco.",
  signup_failed: "No pudimos crear tu cuenta. Probá con otra dirección para tu página.",
  invalid_email: "El email no es válido.",
  weak_password: "La contraseña debe tener al menos 8 caracteres.",
  missing_name: "Falta el nombre.",
  invalid_plan: "El plan elegido no es válido.",
  invalid_date: "La fecha no es válida.",
  unauthorized: "Tu sesión expiró. Volvé a ingresar.",
  load_failed: "No pudimos cargar los datos. Probá de nuevo.",
  read_only: "No se guardó: tu cuenta está en modo solo lectura hasta que renueves tu suscripción.",
  student_limit: "Llegaste al máximo de alumnas de tu plan. Archivá alguna o pasá al siguiente tramo.",
  archived: "Tu cuenta está pausada. Hablá con tu entrenador.",
  forbidden: "No tenés permiso para hacer esto.",
  routine_locked: "Tu rutina está pausada porque la cuota venció.",
};

export function errorMessage(error: unknown): string {
  if (error instanceof RepositoryError && MESSAGES[error.code]) return MESSAGES[error.code];
  return "No se pudo guardar. Probá de nuevo.";
}
