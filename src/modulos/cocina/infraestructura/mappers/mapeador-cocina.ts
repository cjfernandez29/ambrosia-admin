import { esquemaEtiquetaDto, esquemaPedidoCocinaDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Etiqueta, PedidoCocina } from "../../dominio/pedido-cocina";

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

const esquemaLista = esquemaPedidoCocinaDto.array();

export function aPedidosCocina(dto: unknown): PedidoCocina[] {
  return analizar(esquemaLista, dto, "Los pedidos de cocina no son válidos.");
}

export function aPedidoCocina(dto: unknown): PedidoCocina {
  return analizar(esquemaPedidoCocinaDto, dto, "El pedido de cocina no es válido.");
}

export function aEtiqueta(dto: unknown): Etiqueta {
  return analizar(esquemaEtiquetaDto, dto, "La etiqueta recibida no es válida.");
}
