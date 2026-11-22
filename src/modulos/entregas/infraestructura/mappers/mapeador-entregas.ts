import {
  esquemaEntregaResueltaDto,
  esquemaMisEntregasDto,
  esquemaPedidoListoDto,
  esquemaRepartidorDto,
} from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { EntregaResuelta, MisEntregas, PedidoListo, Repartidor } from "../../dominio/entrega";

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

const esquemaListaListos = esquemaPedidoListoDto.array();
const esquemaListaRepartidores = esquemaRepartidorDto.array();

export function aPedidosListos(dto: unknown): PedidoListo[] {
  return analizar(esquemaListaListos, dto, "Los pedidos listos no son válidos.");
}

export function aRepartidores(dto: unknown): Repartidor[] {
  return analizar(esquemaListaRepartidores, dto, "Los repartidores recibidos no son válidos.");
}

export function aEntregaResuelta(dto: unknown): EntregaResuelta {
  return analizar(esquemaEntregaResueltaDto, dto, "La respuesta de la entrega no es válida.");
}

export function aMisEntregas(dto: unknown): MisEntregas {
  return analizar(esquemaMisEntregasDto, dto, "Tus entregas recibidas no son válidas.");
}
