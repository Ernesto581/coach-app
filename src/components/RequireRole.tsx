"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Role, User } from "@/domain/types";
import { useSession } from "@/lib/session";

/** Client-side guard for the demo. Real access control must live on the backend. */
export function RequireRole({ role, children }: { role: Role; children: (user: User) => React.ReactNode }) {
  const user = useSession();
  const router = useRouter();
  useEffect(() => {
    if (user === null || (user && user.role !== role)) router.replace("/login");
  }, [user, role, router]);

  if (!user || user.role !== role) return <p className="p-8 text-center text-muted">Cargando…</p>;
  return <>{children(user)}</>;
}
