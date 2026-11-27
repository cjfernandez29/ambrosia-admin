import type { FiltroPagosConfirmados } from "../../dominio/pago";

export const clavesPagos = {
  todos: ["pedidos", "pagos"] as const,
  todosLosPendientes: ["pedidos", "pagos", "pendientes"] as const,
  pendientes: (pagina: number) => ["pedidos", "pagos", "pendientes", pagina] as const,
  captura: (pedidoId: string) => ["pedidos", "pagos", "captura", pedidoId] as const,
  confirmados: (filtro: FiltroPagosConfirmados) =>
    ["pedidos", "pagos", "confirmados", filtro] as const,
};
