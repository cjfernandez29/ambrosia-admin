import type { FiltroPedidosAsignados, PedidosAsignados } from "../dominio/pedido-asignado";
import type { RepositorioPedidosAsignados } from "../dominio/repositorio-pedidos-asignados";

export async function listarPedidosAsignados(
  repositorio: RepositorioPedidosAsignados,
  filtro: FiltroPedidosAsignados,
): Promise<PedidosAsignados> {
  return repositorio.listar(filtro);
}
