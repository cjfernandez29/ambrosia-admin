import { esquemaPaginaDe, esquemaUsuarioEquipoDto } from "@/api";
import { ErrorAplicacion } from "@/shared/infraestructura/errors";
import type { Pagina } from "@/shared/utils/pagination";
import type { UsuarioEquipo } from "../../dominio/usuario-equipo";

export const CODIGO_RESPUESTA_INVALIDA = "RESPUESTA_INVALIDA";

const esquemaPaginaUsuarios = esquemaPaginaDe(esquemaUsuarioEquipoDto);

function invalida(mensaje: string, causa: unknown): ErrorAplicacion {
  return new ErrorAplicacion(CODIGO_RESPUESTA_INVALIDA, mensaje, { cause: causa });
}

export function aUsuarioEquipo(dto: unknown): UsuarioEquipo {
  const recibido = esquemaUsuarioEquipoDto.safeParse(dto);
  if (!recibido.success) throw invalida("El usuario recibido no es válido.", recibido.error);
  return recibido.data;
}

export function aPaginaUsuarios(dto: unknown): Pagina<UsuarioEquipo> {
  const recibido = esquemaPaginaUsuarios.safeParse(dto);
  if (!recibido.success) throw invalida("La lista de usuarios no es válida.", recibido.error);
  return recibido.data;
}
