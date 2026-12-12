import Image from "next/image";
import Link from "next/link";
import { Header } from "@/components/Header";
import { PlanCard } from "@/components/PlanCard";
import { brand, whatsappLink } from "@/config/brand";
import { repository } from "@/lib/repository";

/** Re-read plans at most once a minute so price changes show up without a redeploy. */
export const revalidate = 60;

export default async function HomePage() {
  const plans = await repository.listPlans().catch(() => []);
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4">
        <section className="relative py-16 sm:py-24">
          <Image
            src={brand.mark.src}
            width={brand.mark.width}
            height={brand.mark.height}
            alt=""
            aria-hidden
            className="pointer-events-none absolute right-0 top-1/2 hidden w-80 -translate-y-1/2 opacity-15 md:block"
          />
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">
            Entrenador personal · {brand.trainerName}
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-5xl font-bold italic leading-none sm:text-7xl">
            Entrená con un plan hecho para vos
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">{brand.tagline}. Tu rutina y tu progreso, siempre en tu celular.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#planes" className="rounded-lg bg-accent px-5 py-3 font-semibold text-accent-ink">
              Ver planes
            </a>
            <Link href="/login" className="rounded-lg border border-border px-5 py-3 font-semibold hover:bg-surface-2">
              Ya soy alumna
            </Link>
          </div>
        </section>

        <section id="planes" className="scroll-mt-20 pb-20">
          <h2 className="font-display text-4xl font-bold italic">Planes y valores</h2>
          <p className="mt-2 text-muted">Elegí el que mejor se adapte a vos. Valores mensuales en pesos argentinos.</p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => (
              <PlanCard key={plan.id} plan={plan} />
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        <a href={whatsappLink("Hola! Quiero hacer una consulta.")} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
          Consultas por WhatsApp
        </a>
        <span className="mx-2">·</span>© {new Date().getFullYear()} {brand.name}
      </footer>
    </>
  );
}
