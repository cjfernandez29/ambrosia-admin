import { esquemaSesionDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import { esquemaSesion, type Sesion } from "../../dominio/sesion";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

function respuestaInvalida(causa: unknown): ErrorAplicacion {
  return new ErrorAplicacion(CODIGO_RESPUESTA_INVALIDA, "La sesión recibida no es válida.", {
    cause: causa,
  });
}

export function aSesion(dto: unknown): Sesion {
  const recibido = esquemaSesionDto.safeParse(dto);
  if (!recibido.success) throw respuestaInvalida(recibido.error);
  const { usuario, expiraEn } = recibido.data;
  const sesion = esquemaSesion.safeParse({
    usuario: {
      id: usuario.id,
      nombre: usuario.nombre,
      correo: usuario.correo,
      rol: usuario.rol,
      iniciales: usuario.iniciales,
    },
    expiraEn,
  });
  if (!sesion.success) throw respuestaInvalida(sesion.error);
  return sesion.data;
}
