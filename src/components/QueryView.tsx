import type { AsyncState } from "@/lib/session";

/** Renders loading / error states and delegates the ready state. */
export function QueryView<T>({ state, children }: { state: AsyncState<T>; children: (data: T) => React.ReactNode }) {
  if (state.status === "loading") return <p className="py-8 text-center text-muted">Cargando…</p>;
  if (state.status === "error")
    return <p className="py-8 text-center text-danger">No pudimos cargar los datos. Recargá la página.</p>;
  return <>{children(state.data)}</>;
}
