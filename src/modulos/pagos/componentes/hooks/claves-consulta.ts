import type { FiltroPagosConfirmados } from "../../dominio/pago";

export const clavesPagos = {
  pendientes: ["pedidos", "pagos", "pendientes"] as const,
  confirmados: (filtro: FiltroPagosConfirmados) =>
    ["pedidos", "pagos", "confirmados", filtro] as const,
};
