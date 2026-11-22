import type { FiltroPlatos } from "../../dominio/plato";

export const clavesPlatos = {
  todos: ["platos"] as const,
  lista: (filtro: FiltroPlatos) => ["platos", "lista", filtro] as const,
  detalle: (id: string) => ["platos", "detalle", id] as const,
  previa: (datos: unknown) => ["platos", "previa", datos] as const,
};
