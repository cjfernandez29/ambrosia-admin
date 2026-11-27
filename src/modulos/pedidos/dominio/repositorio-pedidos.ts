import type { Pagina } from "@/shared/utils/pagination";
import type { ContadoresPorEtapa, FiltroPedidos, PedidoAdmin } from "./pedido";

export interface RepositorioPedidos {
  listar(filtro: FiltroPedidos): Promise<Pagina<PedidoAdmin>>;
  obtener(id: string): Promise<PedidoAdmin>;
  contadoresPorEtapa(): Promise<ContadoresPorEtapa>;
}
