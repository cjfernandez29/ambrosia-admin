import type { PlatoCatalogo } from "../dominio/plato";
import type { RepositorioPlatos } from "../dominio/repositorio-platos";

export async function obtenerPlato(
  repositorio: RepositorioPlatos,
  id: string,
): Promise<PlatoCatalogo> {
  return repositorio.obtener(id);
}
