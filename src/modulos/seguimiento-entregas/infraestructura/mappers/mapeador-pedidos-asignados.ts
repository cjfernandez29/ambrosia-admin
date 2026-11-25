import { esquemaPedidosAsignadosDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { PedidosAsignados } from "../../dominio/pedido-asignado";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

export function aPedidosAsignados(dto: unknown): PedidosAsignados {
  const recibido = esquemaPedidosAsignadosDto.safeParse(dto);
  if (!recibido.success) {
    throw new ErrorAplicacion(
      CODIGO_RESPUESTA_INVALIDA,
      "Los pedidos asignados recibidos no son válidos.",
      { cause: recibido.error },
    );
  }
  return recibido.data;
}
