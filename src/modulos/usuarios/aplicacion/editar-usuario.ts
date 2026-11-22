import { validarEntradaDeUsuario } from "@/shared/utils/validar-entrada";
import {
  esquemaCambiosUsuario,
  esquemaIdUsuario,
  type UsuarioEquipo,
} from "../dominio/usuario-equipo";
import type { RepositorioUsuarios } from "../dominio/repositorio-usuarios";

export async function editarUsuario(
  repositorio: RepositorioUsuarios,
  id: unknown,
  entrada: unknown,
): Promise<UsuarioEquipo> {
  return repositorio.editar(
    validarEntradaDeUsuario(esquemaIdUsuario, id),
    validarEntradaDeUsuario(esquemaCambiosUsuario, entrada),
  );
}
