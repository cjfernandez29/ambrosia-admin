import type { MisEntregas } from "../dominio/entrega";
import type { RepositorioMisEntregas } from "../dominio/repositorio-mis-entregas";

export async function obtenerMisEntregas(
  repositorio: RepositorioMisEntregas,
  pagina = 1,
): Promise<MisEntregas> {
  return repositorio.obtener(Math.max(1, Math.floor(pagina)));
}
