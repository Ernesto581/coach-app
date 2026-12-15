"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { product } from "@/config/product";
import { accentInk, type Space } from "@/domain/space";
import { repository } from "@/lib/repository";
import { SpaceLogo } from "./SpaceBrand";

export function ProductLogo({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <span className={`font-display font-bold italic tracking-wide ${size === "lg" ? "text-5xl" : "text-2xl"}`}>
      {product.name}
      <span className="text-accent">.</span>
    </span>
  );
}

/** Fired after the coach edits their brand so the header reloads it. */
export const SPACE_UPDATED_EVENT = "space-updated";

/** Space of the signed-in user; also recolors the whole app with its accent. */
function useMySpace(enabled: boolean): Space | null {
  const [space, setSpace] = useState<Space | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    const load = () =>
      repository
        .getMySpace()
        .then((s) => alive && setSpace(s))
        .catch(() => undefined);
    load();
    window.addEventListener(SPACE_UPDATED_EVENT, load);
    return () => {
      alive = false;
      window.removeEventListener(SPACE_UPDATED_EVENT, load);
    };
  }, [enabled]);
  useEffect(() => {
    if (!space) return;
    const root = document.documentElement.style;
    root.setProperty("--accent", space.accentColor);
    root.setProperty("--accent-ink", accentInk(space.accentColor));
  }, [space]);
  return space;
}

/**
 * App header. Public pages pass the space they show; signed-in pages pass
 * `userName` and the header loads the user's own space.
 */
export function Header({ userName, space: shown }: { userName?: string; space?: Space | null }) {
  const router = useRouter();
  const mine = useMySpace(!!userName && shown === undefined);
  const space = shown ?? mine;
  const home = space ? `/${space.slug}` : "/";
  const loginHref = space ? `/login?space=${space.slug}` : "/login";

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Link href={home} aria-label="Inicio" className="inline-flex items-center">
          {space ? <SpaceLogo space={space} /> : <ProductLogo />}
        </Link>
        {userName ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">{userName}</span>
            <button
              onClick={async () => {
                await repository.signOut();
                router.push(loginHref);
              }}
              className="rounded-lg border border-border px-3 py-1.5 hover:bg-surface-2"
            >
              Salir
            </button>
          </div>
        ) : (
          <Link href={loginHref} className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
            Ingresar
          </Link>
        )}
      </div>
    </header>
  );
}
