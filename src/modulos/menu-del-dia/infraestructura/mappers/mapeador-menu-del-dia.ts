import { esquemaMenuDelDiaAdminDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { MenuDelDia } from "../../dominio/menu-del-dia";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

export function aMenuDelDia(dto: unknown): MenuDelDia {
  const recibido = esquemaMenuDelDiaAdminDto.safeParse(dto);
  if (!recibido.success) {
    throw new ErrorAplicacion(CODIGO_RESPUESTA_INVALIDA, "El menú recibido no es válido.", {
      cause: recibido.error,
    });
  }
  return recibido.data;
}
