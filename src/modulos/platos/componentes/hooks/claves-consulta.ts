import type { FiltroPlatos } from "../../dominio/plato";

export const clavesPlatos = {
  todos: ["platos"] as const,
  lista: (filtro: FiltroPlatos) => ["platos", "lista", filtro] as const,
  detalle: (id: string) => ["platos", "detalle", id] as const,
  siguienteCodigo: ["platos", "siguiente-codigo"] as const,
  categorias: ["platos", "categorias"] as const,
};
