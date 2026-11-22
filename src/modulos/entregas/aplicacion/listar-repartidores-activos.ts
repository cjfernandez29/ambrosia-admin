import type { Repartidor } from "../dominio/entrega";
import type { RepositorioEntregas } from "../dominio/repositorio-entregas";

export async function listarRepartidoresActivos(
  repositorio: RepositorioEntregas,
): Promise<Repartidor[]> {
  return repositorio.repartidoresActivos();
}
