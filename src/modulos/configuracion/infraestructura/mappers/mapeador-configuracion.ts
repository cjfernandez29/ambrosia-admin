import { esquemaConfiguracionDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Configuracion } from "../../dominio/configuracion";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

export function aConfiguracion(dto: unknown): Configuracion {
  const recibido = esquemaConfiguracionDto.safeParse(dto);
  if (!recibido.success) {
    throw new ErrorAplicacion(
      CODIGO_RESPUESTA_INVALIDA,
      "La configuración recibida no es válida.",
      { cause: recibido.error },
    );
  }
  return recibido.data;
}
