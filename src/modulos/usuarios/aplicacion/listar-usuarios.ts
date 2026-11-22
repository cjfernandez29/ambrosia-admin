import type { Pagina } from "@/shared/utils/pagination";
import type { FiltroUsuarios, UsuarioEquipo } from "../dominio/usuario-equipo";
import type { RepositorioUsuarios } from "../dominio/repositorio-usuarios";

export async function listarUsuarios(
  repositorio: RepositorioUsuarios,
  filtro: FiltroUsuarios,
): Promise<Pagina<UsuarioEquipo>> {
  return repositorio.listar({ ...filtro, q: filtro.q?.trim() || undefined });
}
