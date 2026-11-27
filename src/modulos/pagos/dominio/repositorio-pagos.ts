import type { Pagina } from "@/shared/utils/pagination";
import type { FiltroPagosConfirmados, PagoConfirmado, PagoPendiente, PagoResuelto } from "./pago";

export interface RepositorioPagos {
  pendientes(pagina: number): Promise<Pagina<PagoPendiente>>;
  captura(pedidoId: string): Promise<string>;
  confirmar(pedidoId: string): Promise<PagoResuelto>;
  rechazar(pedidoId: string, motivo?: string): Promise<PagoResuelto>;
  confirmados(filtro: FiltroPagosConfirmados): Promise<Pagina<PagoConfirmado>>;
}
