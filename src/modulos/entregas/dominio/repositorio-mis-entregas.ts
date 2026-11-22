import type { EntregaResuelta, MisEntregas } from "./entrega";

export interface RepositorioMisEntregas {
  obtener(): Promise<MisEntregas>;
  marcarEntregado(pedidoId: string): Promise<EntregaResuelta>;
}
