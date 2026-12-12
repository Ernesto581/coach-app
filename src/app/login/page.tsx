"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/Header";
import { repository, usingMockData } from "@/lib/repository";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const user = await repository.signIn(email, password);
      if (!user) {
        setError("Email o contraseña incorrectos.");
        return;
      }
      router.push(user.role === "coach" ? "/coach" : "/student");
    } catch {
      setError("No pudimos conectar. Probá de nuevo en unos segundos.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo size="lg" />
        </div>
        <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h1 className="font-display text-3xl font-bold italic">Ingresar</h1>
          <label className="block text-sm">
            <span className="text-muted">Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              autoCapitalize="none"
              required
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 outline-none focus:border-accent"
            />
          </label>
          <label className="block text-sm">
            <span className="text-muted">Contraseña</span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
              className="mt-1 w-full rounded-lg border border-border bg-background px-3 py-2.5 outline-none focus:border-accent"
            />
          </label>
          {error && (
            <p className="text-sm text-danger" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-accent-ink disabled:opacity-60"
          >
            {loading ? "Entrando…" : "Entrar"}
          </button>
        </form>
        {usingMockData && (
          <div className="mt-4 rounded-xl border border-dashed border-border p-4 text-xs text-muted">
            <p className="font-semibold text-foreground">Modo demo sin conexión</p>
            <p className="mt-1">
              Entrenador: <code>santiago@demo.test</code> · Alumnas: <code>lucia@demo.test</code>, <code>martina@demo.test</code>,{" "}
              <code>camila@demo.test</code>
            </p>
            <p>
              Contraseña: <code>demo123</code>
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
