import { esquemaContadoresPorEtapaDto, esquemaPaginaDe, esquemaPedidoAdminDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Pagina } from "@/shared/utils/pagination";
import type { ContadoresPorEtapa, PedidoAdmin } from "../../dominio/pedido";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

function analizar<T>(
  esquema: {
    safeParse: (valor: unknown) => { success: true; data: T } | { success: false; error: unknown };
  },
  dto: unknown,
  mensaje: string,
): T {
  const recibido = esquema.safeParse(dto);
  if (!recibido.success) {
    throw new ErrorAplicacion(CODIGO_RESPUESTA_INVALIDA, mensaje, { cause: recibido.error });
  }
  return recibido.data;
}

const esquemaPaginaPedidos = esquemaPaginaDe(esquemaPedidoAdminDto);

export function aPedidoAdmin(dto: unknown): PedidoAdmin {
  return analizar(esquemaPedidoAdminDto, dto, "El pedido recibido no es válido.");
}

export function aPaginaPedidos(dto: unknown): Pagina<PedidoAdmin> {
  return analizar(esquemaPaginaPedidos, dto, "La lista de pedidos no es válida.");
}

export function aContadoresPorEtapa(dto: unknown): ContadoresPorEtapa {
  return analizar(esquemaContadoresPorEtapaDto, dto, "Los contadores recibidos no son válidos.");
}
