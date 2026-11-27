import type { EntregaResuelta, MisEntregas } from "./entrega";

export interface RepositorioMisEntregas {
  obtener(pagina: number): Promise<MisEntregas>;
  marcarEntregado(pedidoId: string): Promise<EntregaResuelta>;
}
