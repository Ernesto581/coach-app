"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Logo } from "@/components/Header";
import { repository } from "@/lib/repository";
import { saveSession } from "@/lib/session";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const user = repository.authenticate(username, password);
    if (!user) {
      setError("Usuario o contraseña incorrectos.");
      return;
    }
    saveSession(user.id);
    router.push(user.role === "coach" ? "/coach" : "/student");
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-border bg-surface p-6">
          <h1 className="font-display text-3xl font-bold italic">Ingresar</h1>
          <label className="block text-sm">
            <span className="text-muted">Usuario</span>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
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
          {error && <p className="text-sm text-danger" role="alert">{error}</p>}
          <button type="submit" className="w-full rounded-lg bg-accent px-4 py-2.5 font-semibold text-accent-ink">
            Entrar
          </button>
        </form>
        <div className="mt-4 rounded-xl border border-dashed border-border p-4 text-xs text-muted">
          <p className="font-semibold text-foreground">Cuentas de demostración</p>
          <p className="mt-1">Entrenador: <code>santiago</code> · Alumnas: <code>lucia</code>, <code>martina</code>, <code>camila</code></p>
          <p>Contraseña para todas: <code>demo123</code></p>
        </div>
      </div>
    </main>
  );
}
