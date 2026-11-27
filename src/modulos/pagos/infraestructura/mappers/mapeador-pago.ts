import {
  esquemaCapturaPagoDto,
  esquemaPagoConfirmadoDto,
  esquemaPaginaPagosPendientesDto,
  esquemaPagoResueltoDto,
  esquemaPaginaDe,
} from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Pagina } from "@/shared/utils/pagination";
import type { PagoConfirmado, PagoPendiente, PagoResuelto } from "../../dominio/pago";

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

const esquemaPaginaConfirmados = esquemaPaginaDe(esquemaPagoConfirmadoDto);

export function aPaginaPendientes(dto: unknown): Pagina<PagoPendiente> {
  return analizar(esquemaPaginaPagosPendientesDto, dto, "Los pagos por confirmar no son válidos.");
}

export function aCapturaPago(dto: unknown): string {
  return analizar(esquemaCapturaPagoDto, dto, "La captura del pago no es válida.").capturaUrl;
}

export function aPagoResuelto(dto: unknown): PagoResuelto {
  return analizar(esquemaPagoResueltoDto, dto, "La respuesta del pago no es válida.");
}

export function aPaginaConfirmados(dto: unknown): Pagina<PagoConfirmado> {
  return analizar(esquemaPaginaConfirmados, dto, "Los pagos confirmados no son válidos.");
}
