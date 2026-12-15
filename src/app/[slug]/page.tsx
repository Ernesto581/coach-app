import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Header } from "@/components/Header";
import { PlanCard } from "@/components/PlanCard";
import { SpaceTheme } from "@/components/SpaceBrand";
import { product } from "@/config/product";
import { whatsappLink } from "@/domain/space";
import { repository } from "@/lib/repository";

/** Re-read the space and plans at most once a minute so changes show up without a redeploy. */
export const revalidate = 60;

const loadSpace = cache((slug: string) => repository.getSpace(slug).catch(() => null));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const space = await loadSpace((await params).slug);
  if (!space) return { title: product.name };
  return { title: space.displayName, description: space.tagline || undefined };
}

export default async function TrainerPage({ params }: { params: Promise<{ slug: string }> }) {
  const space = await loadSpace((await params).slug);
  if (!space) notFound();
  const plans = await repository.listPublicPlans(space.coachId).catch(() => []);
  const contact = whatsappLink(space.whatsapp, "Hola! Quiero hacer una consulta.");

  return (
    <SpaceTheme space={space}>
      <Header space={space} />
      <main className="mx-auto max-w-5xl px-4">
        <section className="py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">
            Entrenador personal{space.trainerName && ` · ${space.trainerName}`}
          </p>
          <h1 className="mt-3 max-w-2xl font-display text-5xl font-bold italic leading-none sm:text-7xl">
            Entrená con un plan hecho para vos
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            {space.tagline && `${space.tagline}. `}Tu rutina y tu progreso, siempre en tu celular.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {plans.length > 0 && (
              <a href="#planes" className="rounded-lg bg-accent px-5 py-3 font-semibold text-accent-ink">
                Ver planes
              </a>
            )}
            <Link
              href={`/login?space=${space.slug}`}
              className="rounded-lg border border-border px-5 py-3 font-semibold hover:bg-surface-2"
            >
              Ya soy alumna
            </Link>
          </div>
        </section>

        {plans.length > 0 && (
          <section id="planes" className="scroll-mt-20 pb-20">
            <h2 className="font-display text-4xl font-bold italic">Planes y valores</h2>
            <p className="mt-2 text-muted">Elegí el que mejor se adapte a vos. Valores mensuales en pesos argentinos.</p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {plans.map((plan) => (
                <PlanCard key={plan.id} plan={plan} whatsapp={space.whatsapp} />
              ))}
            </div>
          </section>
        )}
      </main>
      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        {contact && (
          <>
            <a href={contact} target="_blank" rel="noopener noreferrer" className="hover:text-foreground">
              Consultas por WhatsApp
            </a>
            <span className="mx-2">·</span>
          </>
        )}
        © {new Date().getFullYear()} {space.displayName}
        <span className="mx-2">·</span>
        <Link href="/" className="hover:text-foreground">
          Hecho con {product.name}
        </Link>
      </footer>
    </SpaceTheme>
  );
}
