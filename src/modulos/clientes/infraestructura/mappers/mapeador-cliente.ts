import {
  esquemaClienteFichaDto,
  esquemaClienteResumenDto,
  esquemaComentarioClienteDto,
  esquemaPaginaDe,
  esquemaPedidoHistorialDto,
} from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Pagina } from "@/shared/utils/pagination";
import type {
  ClienteFicha,
  ClienteResumen,
  ComentarioCliente,
  PedidoHistorial,
} from "../../dominio/cliente";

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

const esquemaPaginaClientes = esquemaPaginaDe(esquemaClienteResumenDto);
const esquemaPaginaHistorial = esquemaPaginaDe(esquemaPedidoHistorialDto);
const esquemaPaginaComentarios = esquemaPaginaDe(esquemaComentarioClienteDto);

export function aPaginaClientes(dto: unknown): Pagina<ClienteResumen> {
  return analizar(esquemaPaginaClientes, dto, "La lista de clientes no es válida.");
}

export function aClienteFicha(dto: unknown): ClienteFicha {
  return analizar(esquemaClienteFichaDto, dto, "La ficha del cliente no es válida.");
}

export function aPaginaHistorial(dto: unknown): Pagina<PedidoHistorial> {
  return analizar(esquemaPaginaHistorial, dto, "El historial del cliente no es válido.");
}

export function aPaginaComentarios(dto: unknown): Pagina<ComentarioCliente> {
  return analizar(esquemaPaginaComentarios, dto, "Los comentarios del cliente no son válidos.");
}
