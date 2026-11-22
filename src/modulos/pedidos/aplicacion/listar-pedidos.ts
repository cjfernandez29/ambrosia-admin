import type { Pagina } from "@/shared/utils/pagination";
import type { FiltroPedidos, PedidoAdmin } from "../dominio/pedido";
import type { RepositorioPedidos } from "../dominio/repositorio-pedidos";

export async function listarPedidos(
  repositorio: RepositorioPedidos,
  filtro: FiltroPedidos,
): Promise<Pagina<PedidoAdmin>> {
  return repositorio.listar({ ...filtro, q: filtro.q.trim() });
}
