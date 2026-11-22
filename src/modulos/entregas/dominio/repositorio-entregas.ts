import type { EntregaResuelta, PedidoListo, Repartidor } from "./entrega";

export interface RepositorioEntregas {
  pedidosListos(): Promise<PedidoListo[]>;
  repartidoresActivos(): Promise<Repartidor[]>;
  entregaDirecta(pedidoId: string): Promise<EntregaResuelta>;
  asignar(pedidoId: string, repartidorId: string): Promise<EntregaResuelta>;
}
