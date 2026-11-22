import { esquemaPaginaDe, esquemaPlatoCatalogoDto, esquemaPreviaPlatoDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Pagina } from "@/shared/utils/pagination";
import type { PlatoCatalogo, PreviaPlato } from "../../dominio/plato";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

function respuestaInvalida(mensaje: string, causa: unknown): ErrorAplicacion {
  return new ErrorAplicacion(CODIGO_RESPUESTA_INVALIDA, mensaje, { cause: causa });
}

export function aPlatoCatalogo(dto: unknown): PlatoCatalogo {
  const recibido = esquemaPlatoCatalogoDto.safeParse(dto);
  if (!recibido.success) throw respuestaInvalida("El plato recibido no es válido.", recibido.error);
  return recibido.data;
}

const esquemaPaginaPlatos = esquemaPaginaDe(esquemaPlatoCatalogoDto);

export function aPaginaPlatos(dto: unknown): Pagina<PlatoCatalogo> {
  const recibido = esquemaPaginaPlatos.safeParse(dto);
  if (!recibido.success)
    throw respuestaInvalida("La lista de platos no es válida.", recibido.error);
  return recibido.data;
}

export function aPreviaPlato(dto: unknown): PreviaPlato {
  const recibido = esquemaPreviaPlatoDto.safeParse(dto);
  if (!recibido.success)
    throw respuestaInvalida("La vista previa recibida no es válida.", recibido.error);
  return recibido.data;
}
