import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaActivo, esquemaIdUsuario, type UsuarioEquipo } from "../dominio/usuario-equipo";
import type { RepositorioUsuarios } from "../dominio/repositorio-usuarios";

export async function cambiarEstadoUsuario(
  repositorio: RepositorioUsuarios,
  id: unknown,
  activo: unknown,
): Promise<UsuarioEquipo> {
  return repositorio.cambiarEstado(
    validarEntradaDeUsuario(esquemaIdUsuario, id),
    validarEntradaDeUsuario(esquemaActivo, activo),
  );
}
