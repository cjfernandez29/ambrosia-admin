import type { Etiqueta, PedidoCocina } from "./pedido-cocina";

export interface RepositorioCocina {
  pedidos(): Promise<PedidoCocina[]>;
  empezar(id: string): Promise<PedidoCocina>;
  marcarListo(id: string): Promise<PedidoCocina>;
  etiqueta(id: string): Promise<Etiqueta>;
}
