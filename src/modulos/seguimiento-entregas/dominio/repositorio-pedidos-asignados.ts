import type { FiltroPedidosAsignados, PedidosAsignados } from "./pedido-asignado";

export interface RepositorioPedidosAsignados {
  listar(filtro: FiltroPedidosAsignados): Promise<PedidosAsignados>;
}
