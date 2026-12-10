"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { brand } from "@/config/brand";
import { repository } from "@/lib/repository";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2">
      <span className="grid size-9 place-items-center rounded-lg bg-accent font-display text-lg font-bold italic text-accent-ink">
        {brand.logoInitials}
      </span>
      <span className="font-display text-xl font-bold italic tracking-wide">{brand.name}</span>
    </Link>
  );
}

export function Header({ userName }: { userName?: string }) {
  const router = useRouter();
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3">
        <Logo />
        {userName ? (
          <div className="flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">{userName}</span>
            <button
              onClick={async () => {
                await repository.signOut();
                router.push("/login");
              }}
              className="rounded-lg border border-border px-3 py-1.5 hover:bg-surface-2"
            >
              Salir
            </button>
          </div>
        ) : (
          <Link href="/login" className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-ink">
            Ingresar
          </Link>
        )}
      </div>
    </header>
  );
}
