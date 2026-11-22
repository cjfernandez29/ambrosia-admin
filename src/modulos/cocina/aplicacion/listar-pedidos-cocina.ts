import type { PedidoCocina } from "../dominio/pedido-cocina";
import type { RepositorioCocina } from "../dominio/repositorio-cocina";

export async function listarPedidosCocina(repositorio: RepositorioCocina): Promise<PedidoCocina[]> {
  return repositorio.pedidos();
}
