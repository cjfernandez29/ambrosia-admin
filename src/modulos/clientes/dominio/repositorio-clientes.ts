import type { Pagina } from "@/shared/utils/pagination";
import type {
  ClienteFicha,
  ClienteResumen,
  ComentarioCliente,
  FiltroClientes,
  PedidoHistorial,
} from "./cliente";

export interface RepositorioClientes {
  listar(filtro: FiltroClientes): Promise<Pagina<ClienteResumen>>;
  obtener(id: string): Promise<ClienteFicha>;
  historial(id: string, pagina: number): Promise<Pagina<PedidoHistorial>>;
  comentarios(id: string, pagina: number): Promise<Pagina<ComentarioCliente>>;
}
