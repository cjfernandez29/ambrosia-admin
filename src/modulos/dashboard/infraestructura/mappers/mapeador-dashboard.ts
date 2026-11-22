import { esquemaContadoresDto, esquemaResumenDiaDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Contadores, ResumenDia } from "../../dominio/dashboard";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

export function aResumenDia(dto: unknown): ResumenDia {
  const recibido = esquemaResumenDiaDto.safeParse(dto);
  if (!recibido.success) {
    throw new ErrorAplicacion(CODIGO_RESPUESTA_INVALIDA, "El resumen del día no es válido.", {
      cause: recibido.error,
    });
  }
  return recibido.data;
}

export function aContadores(dto: unknown): Contadores {
  const recibido = esquemaContadoresDto.safeParse(dto);
  if (!recibido.success) {
    throw new ErrorAplicacion(
      CODIGO_RESPUESTA_INVALIDA,
      "Los contadores recibidos no son válidos.",
      {
        cause: recibido.error,
      },
    );
  }
  return recibido.data;
}
