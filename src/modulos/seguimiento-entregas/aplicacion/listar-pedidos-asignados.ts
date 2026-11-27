import type { FiltroPedidosAsignados, PedidosAsignados } from "../dominio/pedido-asignado";
import type { RepositorioPedidosAsignados } from "../dominio/repositorio-pedidos-asignados";

export async function listarPedidosAsignados(
  repositorio: RepositorioPedidosAsignados,
  filtro: FiltroPedidosAsignados,
  pagina = 1,
): Promise<PedidosAsignados> {
  return repositorio.listar(filtro, Math.max(1, Math.floor(pagina)));
}
