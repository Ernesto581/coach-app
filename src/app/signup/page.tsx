"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { ProductLogo } from "@/components/Header";
import { errorMessage, Field, inputClass, Notice, PrimaryButton } from "@/components/ui";
import { product } from "@/config/product";
import { slugError, slugify } from "@/domain/space";
import { repository } from "@/lib/repository";

const SLUG_HINTS = {
  length: "Entre 3 y 40 caracteres.",
  format: "Solo minúsculas, números y guiones, sin guion al principio ni al final.",
  reserved: "Esa dirección está reservada.",
} as const;

type SlugState = "idle" | "checking" | "available" | "taken";

export default function SignupPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [slugState, setSlugState] = useState<SlugState>("idle");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState("");

  const shapeError = slug ? slugError(slug) : null;

  useEffect(() => {
    if (!slug || shapeError) {
      setSlugState("idle");
      return;
    }
    setSlugState("checking");
    const timer = setTimeout(() => {
      repository
        .isSlugAvailable(slug)
        .then((ok) => setSlugState(ok ? "available" : "taken"))
        .catch(() => setSlugState("idle"));
    }, 400);
    return () => clearTimeout(timer);
  }, [slug, shapeError]);

  function onBrandChange(value: string) {
    setDisplayName(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (shapeError || slugState === "taken") return;
    setSaving(true);
    setError("");
    try {
      const result = await repository.signUpCoach({ email, password, fullName, displayName, slug });
      if (result.needsEmailConfirmation) setSentTo(email.trim());
      else router.push("/coach");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const slugHint = shapeError
    ? SLUG_HINTS[shapeError]
    : slugState === "checking"
      ? "Revisando…"
      : slugState === "taken"
        ? "Esa dirección ya está en uso."
        : slugState === "available"
          ? "¡Disponible!"
          : "Es la dirección de tu página pública.";

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Link href="/" aria-label="Inicio">
            <ProductLogo size="lg" />
          </Link>
        </div>
        {sentTo ? (
          <div className="space-y-3 rounded-2xl border border-border bg-surface p-6">
            <h1 className="font-display text-3xl font-bold italic">Revisá tu email</h1>
            <p className="text-sm text-muted">
              Te mandamos un enlace a <span className="text-foreground">{sentTo}</span> para confirmar tu cuenta. Después
              ingresá con tu email y contraseña.
            </p>
            <Link href="/login" className="inline-block text-sm font-semibold text-accent">
              Ir a ingresar →
            </Link>
          </div>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-surface p-6">
            <div>
              <h1 className="font-display text-3xl font-bold italic">Creá tu espacio</h1>
              <p className="mt-1 text-sm text-muted">{product.trialDays} días gratis. Sin tarjeta.</p>
            </div>
            <Field label="Tu nombre">
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" className={inputClass} />
            </Field>
            <Field label="Nombre de tu marca" hint="Lo ven tus alumnas. Podés cambiarlo después.">
              <input value={displayName} onChange={(e) => onBrandChange(e.target.value)} required minLength={2} maxLength={60} className={inputClass} />
            </Field>
            <label className="block text-sm">
              <span className="text-muted">Dirección de tu página</span>
              <div className="mt-1 flex items-center rounded-lg border border-border bg-background focus-within:border-accent">
                <span className="pl-3 text-muted">/</span>
                <input
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase());
                  }}
                  required
                  autoCapitalize="none"
                  aria-describedby="slug-hint"
                  className="w-full bg-transparent px-1 py-2.5 outline-none"
                />
              </div>
              <span
                id="slug-hint"
                className={`mt-1 block text-xs ${
                  shapeError || slugState === "taken" ? "text-danger" : slugState === "available" ? "text-success" : "text-muted"
                }`}
              >
                {slugHint}
              </span>
            </label>
            <Field label="Email">
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" autoCapitalize="none" className={inputClass} />
            </Field>
            <Field label="Contraseña" hint="Al menos 8 caracteres.">
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete="new-password" className={inputClass} />
            </Field>
            {error && <Notice kind="error">{error}</Notice>}
            <PrimaryButton type="submit" disabled={saving || !!shapeError || slugState === "taken"} className="w-full">
              {saving ? "Creando…" : "Empezar prueba gratis"}
            </PrimaryButton>
            <p className="text-center text-sm text-muted">
              ¿Ya tenés cuenta?{" "}
              <Link href="/login" className="font-semibold text-accent">
                Ingresar
              </Link>
            </p>
          </form>
        )}
      </div>
    </main>
  );
}
