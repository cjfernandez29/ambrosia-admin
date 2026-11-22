import type { FiltroPedidos } from "../../dominio/pedido";

export const clavesPedidos = {
  todos: ["pedidos"] as const,
  lista: (filtro: FiltroPedidos) => ["pedidos", "lista", filtro] as const,
  detalle: (id: string) => ["pedidos", "detalle", id] as const,
  contadores: ["pedidos", "contadores"] as const,
};
