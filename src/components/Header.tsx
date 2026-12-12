"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { brand } from "@/config/brand";
import { repository } from "@/lib/repository";

export function Logo({ size = "sm" }: { size?: "sm" | "lg" }) {
  return (
    <Link href="/" aria-label={`${brand.name} — inicio`} className="inline-flex items-center">
      <Image
        src={brand.logo.src}
        width={brand.logo.width}
        height={brand.logo.height}
        alt={`${brand.name} · ${brand.trainerName}`}
        priority
        className={size === "lg" ? "h-auto w-64" : "h-10 w-auto"}
      />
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
