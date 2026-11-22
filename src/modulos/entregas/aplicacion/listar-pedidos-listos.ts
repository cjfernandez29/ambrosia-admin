import type { PedidoListo } from "../dominio/entrega";
import type { RepositorioEntregas } from "../dominio/repositorio-entregas";

export async function listarPedidosListos(
  repositorio: RepositorioEntregas,
): Promise<PedidoListo[]> {
  return repositorio.pedidosListos();
}
