import { esquemaProduccionDelDiaDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { ProduccionDelDia } from "../../dominio/produccion";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

export function aProduccionDelDia(dto: unknown): ProduccionDelDia {
  const recibido = esquemaProduccionDelDiaDto.safeParse(dto);
  if (!recibido.success) {
    throw new ErrorAplicacion(CODIGO_RESPUESTA_INVALIDA, "La producción recibida no es válida.", {
      cause: recibido.error,
    });
  }
  return recibido.data;
}
