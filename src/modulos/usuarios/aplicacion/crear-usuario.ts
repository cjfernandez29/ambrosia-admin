import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import { esquemaNuevoUsuario, type UsuarioEquipo } from "../dominio/usuario-equipo";
import type { RepositorioUsuarios } from "../dominio/repositorio-usuarios";

export async function crearUsuario(
  repositorio: RepositorioUsuarios,
  entrada: unknown,
): Promise<UsuarioEquipo> {
  return repositorio.crear(validarEntradaDeUsuario(esquemaNuevoUsuario, entrada));
}
