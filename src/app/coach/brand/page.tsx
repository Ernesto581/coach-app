"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent } from "react";
import { Header, SPACE_UPDATED_EVENT } from "@/components/Header";
import { QueryView } from "@/components/QueryView";
import { RequireRole } from "@/components/RequireRole";
import { SpaceLogo, spaceThemeVars } from "@/components/SpaceBrand";
import { errorMessage, Field, inputClass, Notice, PrimaryButton, SecondaryButton } from "@/components/ui";
import {
  accentInk,
  LOGO_MAX_BYTES,
  LOGO_TYPES,
  normalizeWhatsapp,
  spaceUpdateErrors,
  type Space,
  type SpaceUpdate,
} from "@/domain/space";
import type { User } from "@/domain/types";
import { repository } from "@/lib/repository";
import { useQuery } from "@/lib/session";

const PRESETS = ["#f8dd1b", "#ff8a3d", "#f2665a", "#e84393", "#8b5cf6", "#3b82f6", "#22c3a6", "#5ad18a"];

const FIELD_ERRORS: Record<keyof SpaceUpdate, string> = {
  displayName: "Entre 2 y 60 caracteres.",
  trainerName: "Hasta 80 caracteres.",
  tagline: "Hasta 160 caracteres.",
  whatsapp: "Solo números, con código de país (hasta 15).",
  accentColor: "Elegí un color válido.",
};

/** Recolor the whole app right away and let the header reload the brand. */
function applyAccent(color: string) {
  const root = document.documentElement.style;
  root.setProperty("--accent", color);
  root.setProperty("--accent-ink", accentInk(color));
  notifySpaceUpdated();
}

function notifySpaceUpdated() {
  window.dispatchEvent(new Event(SPACE_UPDATED_EVENT));
}

function BrandForm({ initial }: { initial: Space }) {
  const [form, setForm] = useState<SpaceUpdate>({
    displayName: initial.displayName,
    trainerName: initial.trainerName,
    tagline: initial.tagline,
    whatsapp: initial.whatsapp,
    accentColor: initial.accentColor,
  });
  const [logoUrl, setLogoUrl] = useState(initial.logoUrl);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<{ kind: "error" | "success"; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const errors = spaceUpdateErrors(form);
  const preview: Space = { ...initial, ...form, logoUrl };
  const set = (patch: Partial<SpaceUpdate>) => setForm((f) => ({ ...f, ...patch }));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (Object.keys(errors).length > 0) return;
    setSaving(true);
    setNotice(null);
    try {
      await repository.updateMySpace(form);
      applyAccent(form.accentColor);
      setNotice({ kind: "success", text: "Marca guardada." });
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  async function onLogo(file: File | undefined) {
    if (!file) return;
    setNotice(null);
    if (!LOGO_TYPES[file.type] || file.size > LOGO_MAX_BYTES) {
      setNotice({ kind: "error", text: "El logo tiene que ser PNG, JPG o WebP y pesar menos de 2 MB." });
      return;
    }
    setUploading(true);
    try {
      setLogoUrl(await repository.uploadLogo(file));
      notifySpaceUpdated();
      setNotice({ kind: "success", text: "Logo actualizado." });
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    } finally {
      setUploading(false);
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function onClearLogo() {
    setNotice(null);
    try {
      await repository.clearLogo();
      setLogoUrl(undefined);
      notifySpaceUpdated();
    } catch (err) {
      setNotice({ kind: "error", text: errorMessage(err) });
    }
  }

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-5">
      <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-surface p-5 lg:col-span-3">
        <div>
          <p className="text-sm text-muted">Logo</p>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <SecondaryButton onClick={() => fileInput.current?.click()} disabled={uploading}>
              {uploading ? "Subiendo…" : logoUrl ? "Cambiar logo" : "Subir logo"}
            </SecondaryButton>
            {logoUrl && (
              <SecondaryButton onClick={onClearLogo} disabled={uploading}>
                Quitar
              </SecondaryButton>
            )}
            <span className="text-xs text-muted">PNG, JPG o WebP, hasta 2 MB. Mejor con fondo transparente.</span>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept={Object.keys(LOGO_TYPES).join(",")}
            className="hidden"
            aria-label="Archivo de logo"
            onChange={(e) => onLogo(e.target.files?.[0])}
          />
        </div>

        <Field label="Nombre de tu marca" hint={errors.displayName && FIELD_ERRORS.displayName}>
          <input value={form.displayName} onChange={(e) => set({ displayName: e.target.value })} required className={inputClass} />
        </Field>
        <Field label="Tu nombre (opcional)" hint={errors.trainerName && FIELD_ERRORS.trainerName}>
          <input value={form.trainerName} onChange={(e) => set({ trainerName: e.target.value })} className={inputClass} />
        </Field>
        <Field label="Frase corta (opcional)" hint={errors.tagline ? FIELD_ERRORS.tagline : "Ej.: Entrenamiento personalizado, presencial y online"}>
          <input value={form.tagline} onChange={(e) => set({ tagline: e.target.value })} className={inputClass} />
        </Field>
        <Field label="WhatsApp (opcional)" hint={errors.whatsapp ? FIELD_ERRORS.whatsapp : "Con código de país, ej.: 54 9 11 2233 4455"}>
          <input
            value={form.whatsapp}
            onChange={(e) => set({ whatsapp: normalizeWhatsapp(e.target.value) })}
            inputMode="tel"
            className={inputClass}
          />
        </Field>

        <div>
          <p className="text-sm text-muted">Color de tu marca</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => set({ accentColor: c })}
                aria-label={`Color ${c}`}
                aria-pressed={form.accentColor === c}
                className={`size-8 rounded-full border-2 ${form.accentColor === c ? "border-foreground" : "border-transparent"}`}
                style={{ backgroundColor: c }}
              />
            ))}
            <label className="ml-1 flex items-center gap-2 text-xs text-muted">
              Otro
              <input
                type="color"
                value={form.accentColor}
                onChange={(e) => set({ accentColor: e.target.value.toLowerCase() })}
                className="h-8 w-10 cursor-pointer rounded border border-border bg-transparent"
              />
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <PrimaryButton type="submit" disabled={saving || Object.keys(errors).length > 0}>
            {saving ? "Guardando…" : "Guardar"}
          </PrimaryButton>
          <Link href={`/${initial.slug}`} target="_blank" className="text-sm text-muted hover:text-foreground">
            Ver mi página ↗
          </Link>
          {notice && <Notice kind={notice.kind}>{notice.text}</Notice>}
        </div>
      </form>

      <aside className="lg:col-span-2">
        <p className="mb-2 text-sm text-muted">Así lo ven tus alumnas</p>
        <div style={spaceThemeVars(preview)} className="overflow-hidden rounded-2xl border border-border bg-background">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <SpaceLogo space={preview} />
            <span className="rounded-lg bg-accent px-3 py-1.5 text-xs font-semibold text-accent-ink">Ingresar</span>
          </div>
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-widest text-accent">
              Entrenador personal{preview.trainerName.trim() && ` · ${preview.trainerName.trim()}`}
            </p>
            <p className="mt-2 font-display text-3xl font-bold italic leading-none">Entrená con un plan hecho para vos</p>
            {preview.tagline.trim() && <p className="mt-2 text-sm text-muted">{preview.tagline.trim()}</p>}
            <span className="mt-4 inline-block rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">Ver planes</span>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted">
          Tu página: <span className="text-foreground">/{initial.slug}</span>
        </p>
      </aside>
    </div>
  );
}

function BrandPage({ user }: { user: User }) {
  const state = useQuery(() => repository.getMySpace(), user.id);
  return (
    <>
      <Header userName={user.name} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Link href="/coach" className="text-sm text-muted hover:text-foreground">
          ← Panel
        </Link>
        <h1 className="mt-2 font-display text-4xl font-bold italic">Mi marca</h1>
        <QueryView state={state}>
          {(space) => (space ? <BrandForm initial={space} /> : <p className="mt-6 text-muted">No encontramos tu espacio.</p>)}
        </QueryView>
      </main>
    </>
  );
}

export default function Page() {
  return <RequireRole role="coach">{(user) => <BrandPage user={user} />}</RequireRole>;
}
