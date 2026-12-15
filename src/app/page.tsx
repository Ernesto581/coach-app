import Link from "next/link";
import { Header } from "@/components/Header";
import { product } from "@/config/product";

const features = [
  { title: "Tu marca", text: "Tu logo, tus colores y tu propia página con planes y precios." },
  { title: "Rutinas", text: "Armá la rutina de cada alumna por días y ejercicios. La ve en su celular." },
  { title: "Progreso", text: "Peso, medidas y un gráfico que muestra cómo avanza." },
  { title: "Sesiones", text: "Cada alumna marca lo que entrenó y con qué peso." },
  { title: "Adherencia", text: "Sabé quién está al día y a quién escribirle antes de que abandone." },
  { title: "Cuotas", text: "Vencimientos a la vista y la opción de pausar la rutina si no pagó." },
];

export default function ProductPage() {
  return (
    <>
      <Header />
      <main className="mx-auto max-w-5xl px-4">
        <section className="py-16 sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-widest text-accent">Para entrenadores personales</p>
          <h1 className="mt-3 max-w-3xl font-display text-5xl font-bold italic leading-none sm:text-7xl">
            {product.tagline}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-muted">
            Cada alumna entra con su usuario y ve su rutina y su progreso. Vos manejás todo desde un panel. Sin descargar
            nada: funciona en el navegador.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/signup" className="rounded-lg bg-accent px-5 py-3 font-semibold text-accent-ink">
              Probar gratis {product.trialDays} días
            </Link>
            <Link href="/santix" className="rounded-lg border border-border px-5 py-3 font-semibold hover:bg-surface-2">
              Ver un ejemplo
            </Link>
          </div>
        </section>

        <section className="pb-20">
          <h2 className="font-display text-4xl font-bold italic">Todo lo que necesitás</h2>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <article key={f.title} className="rounded-2xl border border-border bg-surface p-6">
                <h3 className="font-display text-2xl font-bold italic">{f.title}</h3>
                <p className="mt-2 text-sm text-muted">{f.text}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
      <footer className="border-t border-border py-8 text-center text-sm text-muted">
        © {new Date().getFullYear()} {product.name}
      </footer>
    </>
  );
}
